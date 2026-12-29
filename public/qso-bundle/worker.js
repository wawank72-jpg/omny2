// QSO.MY.ID — Cloudflare Worker + Durable Object (Audited & Hardened)
// Arsitektur: satu Durable Object 'utama' menampung seluruh kanal PTT secara real-time.
import { DurableObject } from 'cloudflare:workers';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'microphone=(self), geolocation=(self)',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://prop.kc2g.com https://services.swpc.noaa.gov; connect-src 'self' wss: ws:; worker-src 'self'; media-src 'self' blob:; frame-src 'self' https://pskreporter.info https://www.dxsummit.fi https://dxheat.com https://www.receiverbook.de https://sdr2.vk4dl.com https://fullerton.w6mfb.com https://sdr.maytinhvietanh.id.vn https://yd1ggq.my.id https://sdr.v4.si https://hasenberg01.openwebrx.ch; frame-ancestors 'self';"
};

function withSecurityHeaders(res) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers
  });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff'
        }
      });
    }

    if (url.pathname === '/api/dx-spots') {
      return handleDxSpots(url);
    }

    if (url.pathname === '/api/live-activity') {
      return handleLiveActivity();
    }

    if (url.pathname !== '/ws') {
      const assetRes = await env.ASSETS.fetch(req);
      return withSecurityHeaders(assetRes);
    }

    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') {
      return new Response('Harus WebSocket', { status: 426 });
    }

    // Validasi Origin agar mencegah Cross-Site WebSocket Hijacking
    const origin = req.headers.get('Origin');
    if (origin) {
      try {
        const originUrl = new URL(origin);
        if (originUrl.host !== url.host) {
          return new Response('Origin tidak diizinkan', { status: 403 });
        }
      } catch {
        return new Response('Origin tidak valid', { status: 403 });
      }
    }

    if (!env.KODE || env.KODE.length < 8) {
      return new Response('Secret KODE belum diatur (minimal 8 karakter)', { status: 500 });
    }

    return env.RUANG.get(env.RUANG.idFromName('utama')).fetch(req);
  }
};

const MAX_FAIL_IPS = 2000;
const LOCK_DURATION_MS = 10 * 60 * 1000;
const MAX_FAIL_ATTEMPTS = 5;
const TX_TIMEOUT_MS = 60 * 1000;
const AUTH_TIMEOUT_MS = 12 * 1000;
const STALE_CLIENT_MS = 75 * 1000;
const MAX_BUFFERED_AUDIO = 65536;
const MAX_AUDIO_BYTES = 1280;
const MAX_CTRL_BYTES = 1200;
const MAX_CHAT_LEN = 280;
const MAX_CHAT_HISTORY = 30;

const CALL_RE = /^[A-Z0-9 .\/-]{2,16}$/;
const CH_RE = /^[0-9.]{1,12}$/;
const BAND_RE = /^[A-Za-z0-9 .\/-]{0,16}$/;

const send = (ws, o) => {
  try {
    ws.send(JSON.stringify(o));
  } catch {}
};

const hashBytes = async (s) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))));

const sanitizePos = (p) => {
  if (
    Array.isArray(p) &&
    p.length === 2 &&
    Number.isFinite(p[0]) &&
    Number.isFinite(p[1]) &&
    Math.abs(p[0]) <= 90 &&
    Math.abs(p[1]) <= 180
  ) {
    return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
  }
  return null;
};

const inferBand = (ch) => {
  const f = parseFloat(ch);
  if (!Number.isFinite(f)) return 'HF SSB';
  if (f >= 1.8 && f < 2.0) return '160m LSB';
  if (f >= 3.5 && f < 4.0) return '80m LSB';
  if (f >= 7.0 && f < 7.3) return '40m LSB';
  if (f >= 10.1 && f < 10.15) return '30m USB';
  if (f >= 14.0 && f < 14.35) return '20m USB';
  if (f >= 18.068 && f < 18.168) return '17m USB';
  if (f >= 21.0 && f < 21.45) return '15m USB';
  if (f >= 24.89 && f < 24.99) return '12m USB';
  if (f >= 28.0 && f < 29.7) return '10m USB';
  return 'HF SSB';
};

// Live DX Cluster proxy (DXSummit primary, HamQTH CSV fallback) with 25s isolate cache
let dxCache = null;
const DX_CACHE_MS = 25000;
const ID_CALL_RE = /^(YB|YC|YD|YE|YF|YG|YH|7A|7B|7C|7D|7E|7F|7G|7H|7I|8A|8B|8C|8D|8E|8F|8G|8H|8I)\d/i;

function inferBandFromKhz(khz) {
  if (khz >= 1800 && khz <= 2000) return '160m';
  if (khz >= 3500 && khz <= 4000) return '80m';
  if (khz >= 7000 && khz <= 7300) return '40m';
  if (khz >= 10100 && khz <= 10150) return '30m';
  if (khz >= 14000 && khz <= 14350) return '20m';
  if (khz >= 18068 && khz <= 18168) return '17m';
  if (khz >= 21000 && khz <= 21450) return '15m';
  if (khz >= 24890 && khz <= 24990) return '12m';
  if (khz >= 28000 && khz <= 29700) return '10m';
  if (khz >= 50000 && khz <= 54000) return '6m';
  if (khz >= 144000 && khz <= 148000) return '2m';
  return 'OTHER';
}

function formatKhzToMhzDot(khz) {
  const hz = Math.round(khz * 1000);
  const m = Math.floor(hz / 1000000);
  const k = Math.floor((hz % 1000000) / 1000);
  const h = hz % 1000;
  return `${m}.${String(k).padStart(3, '0')}.${String(h).padStart(3, '0')}`;
}

function inferSpotMode(khz, info) {
  const s = String(info || '').toUpperCase();
  if (/\bFT8\b/.test(s)) return 'FT8';
  if (/\bFT4\b/.test(s)) return 'FT4';
  if (/\bRTTY\b/.test(s)) return 'RTTY';
  if (/\bPSK\d*\b/.test(s)) return 'PSK';
  if (/\bJT65\b|\bWSPR\b|\bJS8\b|\bDIGI\b/.test(s)) return 'DIGI';
  if (/\bCW\b/.test(s)) return 'CW';
  if (/\bLSB\b/.test(s)) return 'LSB';
  if (/\bUSB\b/.test(s)) return 'USB';
  if (/\bSSB\b/.test(s)) return khz < 10000 ? 'LSB' : 'USB';
  if (/\bAM\b/.test(s)) return 'AM';
  if (/\bFM\b/.test(s)) return 'FM';
  if ((khz >= 1840 && khz < 1845) || (khz >= 3572 && khz < 3577) || (khz >= 7073 && khz < 7078) || (khz >= 10135 && khz < 10140) || (khz >= 14073 && khz < 14078) || (khz >= 18099 && khz < 18104) || (khz >= 21073 && khz < 21078) || (khz >= 24914 && khz < 24919) || (khz >= 28073 && khz < 28078)) return 'FT8';
  if ((khz >= 1800 && khz < 1840) || (khz >= 3500 && khz < 3570) || (khz >= 7000 && khz < 7040) || (khz >= 10100 && khz < 10130) || (khz >= 14000 && khz < 14070) || (khz >= 18068 && khz < 18095) || (khz >= 21000 && khz < 21070) || (khz >= 24890 && khz < 24914) || (khz >= 28000 && khz < 28070)) return 'CW';
  return khz < 10000 ? 'LSB' : 'USB';
}

function isIndonesiaSpot(dxCall, country) {
  return ID_CALL_RE.test(dxCall) || /indonesia/i.test(country || '');
}

async function fetchLiveDxSpots() {
  const now = Date.now();
  if (dxCache && now - dxCache.ts < DX_CACHE_MS) return dxCache;

  try {
    const r = await fetch('https://www.dxsummit.fi/api/v1/spots?limit=80', {
      headers: { 'User-Agent': 'QSO.MY.ID/1.0' }
    });
    if (r.ok) {
      const raw = await r.json();
      if (Array.isArray(raw) && raw.length) {
        const spots = raw
          .map((item, idx) => {
            const freqKhz = Number(item.frequency) || 0;
            const dxCall = String(item.dx_call || '').trim().toUpperCase();
            const deCall = String(item.de_call || '').trim().toUpperCase();
            const country = String(item.dx_country || '').trim();
            const info = String(item.info || '').trim();
            const rawTime = String(item.time || '');
            const tMatch = rawTime.match(/T(\d{2}:\d{2})/);
            const timeUtc = tMatch ? `${tMatch[1]}Z` : rawTime.slice(11, 16) || '';
            return {
              id: String(item.id || `${dxCall}-${freqKhz}-${idx}`),
              timeUtc,
              freqKhz,
              freqMhz: formatKhzToMhzDot(freqKhz),
              band: inferBandFromKhz(freqKhz),
              mode: inferSpotMode(freqKhz, info),
              dxCall,
              deCall,
              country,
              info,
              isIndonesia: isIndonesiaSpot(dxCall, country)
            };
          })
          .filter((s) => s.freqKhz >= 1000 && s.dxCall);
        dxCache = { ts: now, source: 'DXSummit.fi', spots };
        return dxCache;
      }
    }
  } catch {}

  const r2 = await fetch('https://www.hamqth.com/dxc_csv.php?limit=80', {
    headers: { 'User-Agent': 'QSO.MY.ID/1.0' }
  });
  if (!r2.ok) throw new Error('Feed DX tidak merespons');
  const txt = await r2.text();
  const spots = txt
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line, idx) => {
      const parts = line.split('^');
      const deCall = String(parts[0] || '').trim().toUpperCase();
      const freqKhz = Number(parts[1]) || 0;
      const dxCall = String(parts[2] || '').trim().toUpperCase();
      const info = String(parts[3] || '').trim();
      const rawTime = String(parts[4] || '').trim();
      const timeUtc = rawTime.length >= 4 ? `${rawTime.slice(0, 2)}:${rawTime.slice(2, 4)}Z` : '';
      const country = String(parts[9] || '').trim();
      return {
        id: `hq-${dxCall}-${freqKhz}-${idx}`,
        timeUtc,
        freqKhz,
        freqMhz: formatKhzToMhzDot(freqKhz),
        band: inferBandFromKhz(freqKhz),
        mode: inferSpotMode(freqKhz, info),
        dxCall,
        deCall,
        country,
        info,
        isIndonesia: isIndonesiaSpot(dxCall, country)
      };
    })
    .filter((s) => s.freqKhz >= 1000 && s.dxCall);
  dxCache = { ts: now, source: 'HamQTH', spots };
  return dxCache;
}

async function handleDxSpots(url) {
  const hdrs = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  };
  try {
    const data = await fetchLiveDxSpots();
    const q = (url.searchParams.get('q') || '').trim().toUpperCase();
    const band = (url.searchParams.get('band') || '').trim();
    const onlyId = url.searchParams.get('id') === '1';
    let filtered = data.spots;
    if (onlyId) filtered = filtered.filter((s) => s.isIndonesia);
    if (band && band !== 'ALL') filtered = filtered.filter((s) => s.band === band);
    if (q) {
      filtered = filtered.filter(
        (s) =>
          s.dxCall.includes(q) ||
          s.deCall.includes(q) ||
          s.country.toUpperCase().includes(q) ||
          s.info.toUpperCase().includes(q) ||
          s.freqMhz.includes(q)
      );
    }
    return new Response(
      JSON.stringify({
        ok: true,
        source: data.source,
        updatedAt: new Date(data.ts).toISOString(),
        total: data.spots.length,
        indonesiaCount: data.spots.filter((s) => s.isIndonesia).length,
        spots: filtered
      }),
      { status: 200, headers: hdrs }
    );
  } catch (err) {
    if (dxCache) {
      return new Response(
        JSON.stringify({
          ok: true,
          stale: true,
          source: dxCache.source,
          updatedAt: new Date(dxCache.ts).toISOString(),
          total: dxCache.spots.length,
          indonesiaCount: dxCache.spots.filter((s) => s.isIndonesia).length,
          spots: dxCache.spots
        }),
        { status: 200, headers: hdrs }
      );
    }
    return new Response(
      JSON.stringify({ ok: false, error: err && err.message ? err.message : 'Gagal memuat DX cluster.' }),
      { status: 502, headers: hdrs }
    );
  }
}

// Combined live world amateur radio feed (DX + POTA + SOTA + NOAA Solar)
let liveCache = null;
const LIVE_CACHE_MS = 30000;

async function fetchLivePota() {
  const r = await fetch('https://api.pota.app/spot/activator', { headers: { 'User-Agent': 'QSO.MY.ID/1.0' } });
  if (!r.ok) return [];
  const arr = await r.json();
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 45).map((item, idx) => {
    const freqKhz = Number(item.frequency) || 0;
    const dxCall = String(item.activator || '').trim().toUpperCase();
    const ref = String(item.reference || '').trim();
    const loc = String(item.locationDesc || '').trim();
    const name = String(item.name || item.parkName || '').trim();
    const rawTime = String(item.spotTime || '');
    const tMatch = rawTime.match(/T(\d{2}:\d{2})/);
    return {
      id: `pota-${item.spotId || `${dxCall}-${idx}`}`,
      sourceTag: 'POTA',
      ref,
      timeUtc: tMatch ? `${tMatch[1]}Z` : '',
      freqKhz,
      freqMhz: formatKhzToMhzDot(freqKhz),
      band: inferBandFromKhz(freqKhz),
      mode: String(item.mode || '').trim().toUpperCase() || inferSpotMode(freqKhz, ''),
      dxCall,
      deCall: String(item.spotter || '').trim().toUpperCase(),
      country: name ? `${loc ? loc + ' · ' : ''}${name}` : loc,
      info: String(item.comments || '').trim(),
      isIndonesia: isIndonesiaSpot(dxCall, loc) || /^ID-/i.test(ref) || /^YB/i.test(loc)
    };
  }).filter((s) => s.freqKhz >= 1000 && s.dxCall);
}

async function fetchLiveSota() {
  const r = await fetch('https://api-db2.sota.org.uk/api/spots/30/all/all', { headers: { 'User-Agent': 'QSO.MY.ID/1.0' } });
  if (!r.ok) return [];
  const arr = await r.json();
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 30).map((item, idx) => {
    const freqKhz = Math.round((Number(item.frequency) || 0) * 10000) / 10;
    const dxCall = String(item.activatorCallsign || '').trim().toUpperCase();
    const ref = String(item.summitCode || '').trim();
    const summitName = String(item.summitName || '').trim();
    const rawTime = String(item.timeStamp || '');
    const tMatch = rawTime.match(/T(\d{2}:\d{2})/);
    return {
      id: `sota-${item.id || `${dxCall}-${idx}`}`,
      sourceTag: 'SOTA',
      ref,
      timeUtc: tMatch ? `${tMatch[1]}Z` : '',
      freqKhz,
      freqMhz: formatKhzToMhzDot(freqKhz),
      band: inferBandFromKhz(freqKhz),
      mode: String(item.mode || '').trim().toUpperCase() || inferSpotMode(freqKhz, ''),
      dxCall,
      deCall: String(item.callsign || '').trim().toUpperCase(),
      country: summitName || ref,
      info: String(item.comments || '').trim(),
      isIndonesia: isIndonesiaSpot(dxCall, summitName) || /^YB\//i.test(ref)
    };
  }).filter((s) => s.freqKhz >= 1000 && s.dxCall);
}

async function fetchSolarSummary() {
  let sfi = null, kp = null;
  const [fluxRes, kpRes] = await Promise.allSettled([
    fetch('https://services.swpc.noaa.gov/products/summary/10cm-flux.json'),
    fetch('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json')
  ]);
  if (fluxRes.status === 'fulfilled' && fluxRes.value.ok) {
    try {
      const j = await fluxRes.value.json();
      const last = Array.isArray(j) ? j[j.length - 1] : null;
      if (last && Number.isFinite(Number(last.flux))) sfi = Math.round(Number(last.flux));
    } catch {}
  }
  if (kpRes.status === 'fulfilled' && kpRes.value.ok) {
    try {
      const j = await kpRes.value.json();
      const last = Array.isArray(j) ? j[j.length - 1] : null;
      const val = last ? (last.kp_index ?? last.estimated_kp) : undefined;
      if (typeof val === 'number' && Number.isFinite(val)) kp = Math.round(val * 10) / 10;
    } catch {}
  }
  let condition = 'UNKNOWN';
  if (kp !== null) condition = kp >= 5 ? 'TERGANGGU' : kp >= 3.5 ? 'SEDANG' : 'BAIK';
  else if (sfi !== null) condition = sfi >= 120 ? 'BAIK' : sfi >= 85 ? 'SEDANG' : 'TERGANGGU';
  return { sfi, kp, condition, updatedAt: new Date().toISOString() };
}

async function handleLiveActivity() {
  const hdrs = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  };
  const now = Date.now();
  if (liveCache && now - liveCache.ts < LIVE_CACHE_MS) {
    return new Response(JSON.stringify({ ok: true, cached: true, ...liveCache }), { status: 200, headers: hdrs });
  }
  const [dxR, potaR, sotaR, solarR] = await Promise.allSettled([
    fetchLiveDxSpots(),
    fetchLivePota(),
    fetchLiveSota(),
    fetchSolarSummary()
  ]);
  const dxSource = dxR.status === 'fulfilled' ? dxR.value.source : (liveCache ? liveCache.dxSource : 'DXSummit.fi');
  const dx = dxR.status === 'fulfilled' ? dxR.value.spots.map((s) => ({ ...s, sourceTag: 'DX' })) : (liveCache ? liveCache.dx : []);
  const pota = potaR.status === 'fulfilled' ? potaR.value : (liveCache ? liveCache.pota : []);
  const sota = sotaR.status === 'fulfilled' ? sotaR.value : (liveCache ? liveCache.sota : []);
  const solar = solarR.status === 'fulfilled' ? solarR.value : (liveCache ? liveCache.solar : { sfi: null, kp: null, condition: 'UNKNOWN', updatedAt: new Date().toISOString() });
  const counts = {
    dx: dx.length,
    pota: pota.length,
    sota: sota.length,
    total: dx.length + pota.length + sota.length,
    indonesia: dx.filter((s) => s.isIndonesia).length + pota.filter((s) => s.isIndonesia).length + sota.filter((s) => s.isIndonesia).length
  };
  liveCache = { ts: now, updatedAt: new Date(now).toISOString(), dxSource, counts, solar, dx, pota, sota };
  return new Response(JSON.stringify({ ok: true, ...liveCache }), { status: 200, headers: hdrs });
}

export class Ruang extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.orang = new Map();  // ws -> state
    this.bicara = new Map(); // ch -> { ws, timer, startedAt }
    this.gagal = new Map();  // ip -> { n, sampai }
    this.chatHistory = new Map(); // ch -> [{call, ch, band, text, ts}]
    this.lastPrune = Date.now();
  }

  pruneFailedLogins() {
    const now = Date.now();
    if (now - this.lastPrune < 60000 && this.gagal.size < MAX_FAIL_IPS) return;
    this.lastPrune = now;
    for (const [ip, rec] of this.gagal) {
      if (now >= rec.sampai) this.gagal.delete(ip);
    }
    while (this.gagal.size > MAX_FAIL_IPS) {
      const oldestKey = this.gagal.keys().next().value;
      if (oldestKey === undefined) break;
      this.gagal.delete(oldestKey);
    }
  }

  pruneStaleClients() {
    const now = Date.now();
    for (const [ws, u] of [...this.orang]) {
      if (u.call && now - u.lastSeen > STALE_CLIENT_MS) {
        this.tutup(ws, 1001, 'Koneksi tidak merespons');
      }
    }
  }

  async fetch(req) {
    const [klien, ws] = Object.values(new WebSocketPair());
    ws.accept();
    ws.binaryType = 'arraybuffer';

    const now = Date.now();
    const u = {
      ip: req.headers.get('CF-Connecting-IP') || '-',
      id: '',
      call: '',
      ch: '',
      band: '',
      pos: null,
      lastSeen: now,
      // Rate limit terpisah: kontrol vs audio agar perintah 'release' tidak pernah tertahan
      ctrlT0: now,
      ctrlN: 0,
      audioT0: now,
      audioN: 0,
      batasMasuk: null
    };

    this.orang.set(ws, u);
    u.batasMasuk = setTimeout(() => {
      if (!u.call) this.tutup(ws, 1000, 'Batas waktu masuk habis');
    }, AUTH_TIMEOUT_MS);

    ws.addEventListener('message', (e) => {
      this.pesan(ws, u, e.data).catch(() => {});
    });
    ws.addEventListener('close', () => this.keluar(ws));
    ws.addEventListener('error', () => this.keluar(ws));

    return new Response(null, { status: 101, webSocket: klien });
  }

  anggota(ch) {
    return [...this.orang].filter(([, u]) => u.call && u.ch === ch);
  }

  siar(ch) {
    const list = this.anggota(ch);
    const b = this.bicara.get(ch);
    const talkerObj = b ? this.orang.get(b.ws) : null;
    if (b && !talkerObj) {
      clearTimeout(b.timer);
      this.bicara.delete(ch);
    }
    const payload = {
      t: 'state',
      ch,
      users: list.map(([, u]) => ({ call: u.call, band: u.band, pos: u.pos })),
      talker: talkerObj ? talkerObj.call : null,
      txStartedAt: b && talkerObj ? b.startedAt : null
    };
    for (const [w] of list) send(w, payload);
  }

  lepas(ws, reasonCh) {
    const u = this.orang.get(ws);
    const ch = reasonCh || (u ? u.ch : null);
    if (!ch) return;
    const b = this.bicara.get(ch);
    if (!b || b.ws !== ws) return;
    clearTimeout(b.timer);
    this.bicara.delete(ch);
    this.siar(ch);
  }

  keluar(ws) {
    const u = this.orang.get(ws);
    if (!u) return;
    clearTimeout(u.batasMasuk);
    const oldCh = u.ch;
    this.lepas(ws, oldCh);
    this.orang.delete(ws);
    if (u.call && oldCh) this.siar(oldCh);
  }

  tutup(ws, code = 1000, reason = '') {
    this.keluar(ws);
    try {
      ws.close(code, reason);
    } catch {}
  }

  async pesan(ws, u, data) {
    const now = Date.now();
    u.lastSeen = now;

    // 1. Jalur paket suara biner (mu-law 16 kHz)
    if (typeof data !== 'string') {
      if (now - u.audioT0 > 1000) {
        u.audioT0 = now;
        u.audioN = 0;
      }
      if (++u.audioN > 90) return;

      let buf = data;
      if (ArrayBuffer.isView(data)) {
        buf = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
      } else if (!(data instanceof ArrayBuffer)) {
        return;
      }

      if (!u.call || buf.byteLength === 0 || buf.byteLength > MAX_AUDIO_BYTES) return;
      const b = this.bicara.get(u.ch);
      if (!b || b.ws !== ws) return;

      for (const [w] of this.anggota(u.ch)) {
        if (w === ws) continue;
        // Backpressure guard agar klien lambat tidak menumpuk memori / delay tinggi
        if (typeof w.bufferedAmount === 'number' && w.bufferedAmount > MAX_BUFFERED_AUDIO) continue;
        try {
          w.send(buf);
        } catch {}
      }
      return;
    }

    // 2. Jalur pesan kontrol JSON
    if (data.length > MAX_CTRL_BYTES) return;
    let m;
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    if (!m || typeof m.t !== 'string') return;

    // Release tidak pernah diblokir oleh rate limit
    if (u.call && m.t === 'release') {
      this.lepas(ws);
      return;
    }

    if (now - u.ctrlT0 > 1000) {
      u.ctrlT0 = now;
      u.ctrlN = 0;
    }
    if (++u.ctrlN > 25) return;

    if (m.t === 'ping') {
      send(ws, { t: 'pong', ts: now });
      return;
    }

    if (m.t === 'join' && !u.call) {
      this.pruneFailedLogins();
      this.pruneStaleClients();

      const g = this.gagal.get(u.ip) || { n: 0, sampai: 0 };
      if (g.n >= MAX_FAIL_ATTEMPTS && now < g.sampai) {
        const sisaMenit = Math.max(1, Math.ceil((g.sampai - now) / 60000));
        send(ws, {
          t: 'error',
          msg: `Terlalu banyak percobaan salah. Coba lagi ${sisaMenit} menit lagi.`
        });
        return this.tutup(ws);
      }

      const [a, k] = await Promise.all([hashBytes(m.code ?? ''), hashBytes(this.env.KODE)]);
      if (!crypto.subtle.timingSafeEqual(a, k)) {
        const prev = now < g.sampai ? g.n : 0;
        this.gagal.set(u.ip, { n: prev + 1, sampai: now + LOCK_DURATION_MS });
        send(ws, { t: 'error', msg: 'Kode akses tidak cocok.' });
        return this.tutup(ws);
      }

      // Reset catatan gagal IP setelah login berhasil
      this.gagal.delete(u.ip);

      const call = String(m.call || '').trim().toUpperCase();
      const ch = String(m.ch || '').trim();
      const rawBand = String(m.band || '').trim();
      if (!CALL_RE.test(call) || !CH_RE.test(ch)) {
        send(ws, { t: 'error', msg: 'Format callsign atau frekuensi tidak valid.' });
        return this.tutup(ws);
      }

      u.id = String(m.id || '').slice(0, 48);

      // Tutup sesi lama dari perangkat/id yang sama (reconnect/tab baru)
      for (const [w, o] of [...this.orang]) {
        if (w !== ws && u.id && o.id === u.id) {
          send(w, { t: 'error', ulang: true, msg: 'Sesi dipindahkan ke tab atau perangkat baru.' });
          this.tutup(w);
        }
      }

      // Cegah dua perangkat berbeda memakai callsign yang sama secara bersamaan
      for (const [w, o] of [...this.orang]) {
        if (w !== ws && o.call === call) {
          if (now - o.lastSeen > 25000) {
            this.tutup(w);
          } else {
            send(ws, { t: 'error', msg: `Callsign ${call} sedang aktif di perangkat lain.` });
            return this.tutup(ws);
          }
        }
      }

      if (!this.orang.has(ws)) return;

      clearTimeout(u.batasMasuk);
      u.call = call;
      u.ch = ch;
      u.band = rawBand && BAND_RE.test(rawBand) ? rawBand : inferBand(ch);
      u.pos = sanitizePos(m.pos);

      send(ws, {
        t: 'joined',
        call: u.call,
        ch: u.ch,
        band: u.band,
        chatHistory: this.chatHistory.get(ch) || []
      });
      this.siar(ch);
      return;
    }

    if (!u.call) return;

    if (m.t === 'chat') {
      const rawText = typeof m.text === 'string' ? m.text.trim() : '';
      const text = rawText.replace(/\s+/g, ' ').slice(0, MAX_CHAT_LEN);
      if (!text) return;
      const entry = { call: u.call, ch: u.ch, band: u.band, text, ts: now };
      const hist = this.chatHistory.get(u.ch) || [];
      hist.push(entry);
      if (hist.length > MAX_CHAT_HISTORY) hist.shift();
      this.chatHistory.set(u.ch, hist);
      for (const [w] of this.anggota(u.ch)) send(w, { t: 'chat', ...entry });
      return;
    }

    if (m.t === 'switch') {
      const ch = String(m.ch || '').trim();
      const rawBand = String(m.band || '').trim();
      if (!CH_RE.test(ch)) {
        send(ws, { t: 'error', msg: 'Frekuensi tujuan tidak valid.' });
        return;
      }
      const oldCh = u.ch;
      const nextBand = rawBand && BAND_RE.test(rawBand) ? rawBand : inferBand(ch);
      if (oldCh === ch && u.band === nextBand) {
        send(ws, { t: 'switched', ch: u.ch, band: u.band, chatHistory: this.chatHistory.get(ch) || [] });
        return;
      }
      this.lepas(ws, oldCh);
      u.ch = ch;
      u.band = nextBand;
      send(ws, { t: 'switched', ch: u.ch, band: u.band, chatHistory: this.chatHistory.get(ch) || [] });
      if (oldCh !== ch) this.siar(oldCh);
      this.siar(ch);
      return;
    }

    if (m.t === 'pos') {
      u.pos = sanitizePos(m.pos);
      this.siar(u.ch);
      return;
    }

    if (m.t === 'list') {
      const semua = {};
      for (const [w, o] of this.orang) {
        if (!o.call) continue;
        if (!semua[o.ch]) semua[o.ch] = [];
        semua[o.ch].push({
          call: o.call,
          band: o.band,
          talk: this.bicara.get(o.ch)?.ws === w
        });
      }
      send(ws, { t: 'list', kanal: semua });
      return;
    }

    if (m.t === 'ptt') {
      const b = this.bicara.get(u.ch);
      if (b) {
        if (b.ws !== ws) {
          const holder = this.orang.get(b.ws);
          send(ws, { t: 'busy', by: holder ? holder.call : null });
        } else {
          send(ws, { t: 'granted', maxMs: TX_TIMEOUT_MS });
        }
        return;
      }
      const timer = setTimeout(() => {
        send(ws, { t: 'timeout' });
        this.lepas(ws);
      }, TX_TIMEOUT_MS);
      this.bicara.set(u.ch, { ws, timer, startedAt: now });
      send(ws, { t: 'granted', maxMs: TX_TIMEOUT_MS });
      this.siar(u.ch);
      return;
    }
  }
}
