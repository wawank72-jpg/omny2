import 'dotenv/config';
import express from 'express';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Server-side passcode configuration (environment secret preferred; optional one-time setup in preview)
const envAccessCode = (process.env.QSO_ACCESS_CODE || '').trim();
let setupCodeHash: Buffer | null = null;
let setupCodeSalt: Buffer | null = null;

function isAccessConfigured(): boolean {
  return envAccessCode.length >= 8 || (setupCodeHash !== null && setupCodeSalt !== null);
}

function hashSha256(input: string): Buffer {
  return crypto.createHash('sha256').update(input, 'utf8').digest();
}

function verifyAccessCode(candidate: string): boolean {
  if (!candidate) return false;
  if (envAccessCode.length >= 8) {
    return crypto.timingSafeEqual(hashSha256(candidate), hashSha256(envAccessCode));
  }
  if (setupCodeHash && setupCodeSalt) {
    const derived = crypto.scryptSync(candidate, setupCodeSalt, 32);
    return crypto.timingSafeEqual(derived, setupCodeHash);
  }
  return false;
}

// Strict allowlist for downloadable Cloudflare Worker bundle
const BUNDLE_ROOT_FILES: Record<string, string> = {
  'worker.js': path.join(__dirname, 'public', 'qso-bundle', 'worker.js'),
  'wrangler.toml': path.join(__dirname, 'public', 'qso-bundle', 'wrangler.toml'),
  'README_DEPLOY.txt': path.join(__dirname, 'public', 'qso-bundle', 'README_DEPLOY.txt')
};

const BUNDLE_PUBLIC_FILES: Record<string, string> = {
  'index.html': path.join(__dirname, 'public', 'qso-bundle', 'index.html'),
  'app.js': path.join(__dirname, 'public', 'qso-bundle', 'app.js'),
  'world-map.js': path.join(__dirname, 'public', 'qso-bundle', 'world-map.js'),
  'mic-worklet.js': path.join(__dirname, 'public', 'qso-bundle', 'mic-worklet.js'),
  'manifest.json': path.join(__dirname, 'public', 'qso-bundle', 'manifest.json'),
  'sw.js': path.join(__dirname, 'public', 'qso-bundle', 'sw.js'),
  'foto.jpg': path.join(__dirname, 'public', 'assets', 'aistudio', 'foto_66aa8a6c.jpg'),
  'icon-192.png': path.join(__dirname, 'public', 'assets', 'aistudio', 'icon-192_7172769c.png'),
  'icon-512.png': path.join(__dirname, 'public', 'assets', 'aistudio', 'icon-512_6507baa1.png'),
  'icon-maskable.png': path.join(__dirname, 'public', 'assets', 'aistudio', 'icon-maskable_a3b8b2c8.png')
};

const ALL_BUNDLE_FILES: Record<string, string> = {
  ...BUNDLE_ROOT_FILES,
  ...BUNDLE_PUBLIC_FILES
};

const MIME_MAP: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.toml': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png'
};

interface ClientState {
  ip: string;
  id: string;
  call: string;
  ch: string;
  band: string;
  pos: [number, number] | null;
  lastSeen: number;
  ctrlT0: number;
  ctrlN: number;
  audioT0: number;
  audioN: number;
  authTimer: ReturnType<typeof setTimeout> | null;
}

interface TalkerState {
  ws: WebSocket;
  timer: ReturnType<typeof setTimeout>;
  startedAt: number;
}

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

function sanitizePos(p: unknown): [number, number] | null {
  if (
    Array.isArray(p) &&
    p.length === 2 &&
    typeof p[0] === 'number' &&
    typeof p[1] === 'number' &&
    Number.isFinite(p[0]) &&
    Number.isFinite(p[1]) &&
    Math.abs(p[0]) <= 90 &&
    Math.abs(p[1]) <= 180
  ) {
    return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
  }
  return null;
}

function inferBand(ch: string): string {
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
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {}
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.get('/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  // Persistent UNAR visitor statistics & real-time online presence tracker
  const STATS_DIR = path.join(__dirname, '.data');
  const STATS_FILE = path.join(STATS_DIR, 'unar_stats.json');
  const VISITOR_TTL_MS = 45_000;
  const MAX_ACTIVE_VISITORS = 10_000;
  const VISITOR_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

  interface VisitorStatsDisk {
    totalVisits: number;
    todayDate: string;
    todayVisits: number;
  }

  function getWibDateKey(): string {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function loadVisitorStats(): VisitorStatsDisk {
    const today = getWibDateKey();
    try {
      if (fs.existsSync(STATS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(STATS_FILE, 'utf8')) as Partial<VisitorStatsDisk>;
        const total =
          typeof parsed.totalVisits === 'number' && Number.isFinite(parsed.totalVisits) && parsed.totalVisits >= 0
            ? Math.floor(parsed.totalVisits)
            : 0;
        const sameDay = parsed.todayDate === today;
        const dayCount =
          sameDay && typeof parsed.todayVisits === 'number' && Number.isFinite(parsed.todayVisits) && parsed.todayVisits >= 0
            ? Math.floor(parsed.todayVisits)
            : 0;
        return { totalVisits: total, todayDate: today, todayVisits: dayCount };
      }
    } catch {}
    return { totalVisits: 0, todayDate: today, todayVisits: 0 };
  }

  function saveVisitorStats(stats: VisitorStatsDisk) {
    try {
      if (!fs.existsSync(STATS_DIR)) {
        fs.mkdirSync(STATS_DIR, { recursive: true });
      }
      const tmp = `${STATS_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(stats, null, 2), 'utf8');
      fs.renameSync(tmp, STATS_FILE);
    } catch {}
  }

  function ensureCurrentDay(stats: VisitorStatsDisk): boolean {
    const today = getWibDateKey();
    if (stats.todayDate !== today) {
      stats.todayDate = today;
      stats.todayVisits = 0;
      return true;
    }
    return false;
  }

  const visitorStats: VisitorStatsDisk = loadVisitorStats();
  const activeVisitors = new Map<string, number>();

  function pruneActiveVisitors(now: number) {
    for (const [id, lastSeen] of activeVisitors) {
      if (now - lastSeen > VISITOR_TTL_MS) {
        activeVisitors.delete(id);
      }
    }
  }

  function buildStatsResponse() {
    const now = Date.now();
    pruneActiveVisitors(now);
    const rolledOver = ensureCurrentDay(visitorStats);
    if (rolledOver) saveVisitorStats(visitorStats);
    return {
      ok: true,
      online: activeVisitors.size,
      todayVisits: visitorStats.todayVisits,
      totalVisits: visitorStats.totalVisits,
      todayDate: visitorStats.todayDate,
      updatedAt: new Date(now).toISOString()
    };
  }

  function parseClientId(raw: unknown): string | null {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    return VISITOR_ID_RE.test(trimmed) ? trimmed : null;
  }

  function touchVisitor(clientId: string) {
    const now = Date.now();
    pruneActiveVisitors(now);
    if (!activeVisitors.has(clientId) && activeVisitors.size >= MAX_ACTIVE_VISITORS) {
      const oldestKey = activeVisitors.keys().next().value;
      if (oldestKey) activeVisitors.delete(oldestKey);
    }
    activeVisitors.set(clientId, now);
  }

  app.get('/api/stats', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(buildStatsResponse());
  });

  app.post('/api/stats/visit', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      clientId?: unknown;
      countVisit?: unknown;
    };
    const clientId = parseClientId(body.clientId);
    if (!clientId) {
      res.status(400).json({ ok: false, error: 'Invalid clientId' });
      return;
    }

    ensureCurrentDay(visitorStats);
    touchVisitor(clientId);

    if (body.countVisit === true) {
      visitorStats.totalVisits += 1;
      visitorStats.todayVisits += 1;
      saveVisitorStats(visitorStats);
    }

    res.json(buildStatsResponse());
  });

  app.post('/api/stats/heartbeat', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      clientId?: unknown;
    };
    const clientId = parseClientId(body.clientId);
    if (!clientId) {
      res.status(400).json({ ok: false, error: 'Invalid clientId' });
      return;
    }
    touchVisitor(clientId);
    res.json(buildStatsResponse());
  });

  app.post('/api/stats/leave', express.text({ type: 'text/plain', limit: '1kb' }), (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    let clientId: string | null = null;
    if (typeof req.body === 'string' && req.body.trim()) {
      try {
        const parsed = JSON.parse(req.body) as { clientId?: unknown };
        clientId = parseClientId(parsed.clientId);
      } catch {}
    } else if (req.body && typeof req.body === 'object') {
      clientId = parseClientId((req.body as { clientId?: unknown }).clientId);
    }
    if (clientId) {
      activeVisitors.delete(clientId);
    }
    res.json({ ok: true });
  });

  // Live DX Cluster spot proxy (DXSummit primary, HamQTH CSV fallback) with 25s cache
  interface NormalizedSpot {
    id: string;
    timeUtc: string;
    freqKhz: number;
    freqMhz: string;
    band: string;
    mode: string;
    dxCall: string;
    deCall: string;
    country: string;
    info: string;
    isIndonesia: boolean;
  }

  let dxCache: { ts: number; source: string; spots: NormalizedSpot[] } | null = null;
  const DX_CACHE_MS = 25_000;
  const ID_CALL_RE = /^(YB|YC|YD|YE|YF|YG|YH|7A|7B|7C|7D|7E|7F|7G|7H|7I|8A|8B|8C|8D|8E|8F|8G|8H|8I)\d/i;

  function inferBandFromKhz(khz: number): string {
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

  function formatKhzToMhzDot(khz: number): string {
    const hz = Math.round(khz * 1000);
    const m = Math.floor(hz / 1_000_000);
    const k = Math.floor((hz % 1_000_000) / 1000);
    const h = hz % 1000;
    return `${m}.${String(k).padStart(3, '0')}.${String(h).padStart(3, '0')}`;
  }

  function inferSpotMode(khz: number, info: string): string {
    const s = (info || '').toUpperCase();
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
    if ((khz >= 1840 && khz < 1845) || (khz >= 3572 && khz < 3577) || (khz >= 7073 && khz < 7078) || (khz >= 10135 && khz < 10140) || (khz >= 14073 && khz < 14078) || (khz >= 18099 && khz < 18104) || (khz >= 21073 && khz < 21078) || (khz >= 24914 && khz < 24919) || (khz >= 28073 && khz < 28078)) {
      return 'FT8';
    }
    if ((khz >= 1800 && khz < 1840) || (khz >= 3500 && khz < 3570) || (khz >= 7000 && khz < 7040) || (khz >= 10100 && khz < 10130) || (khz >= 14000 && khz < 14070) || (khz >= 18068 && khz < 18095) || (khz >= 21000 && khz < 21070) || (khz >= 24890 && khz < 24914) || (khz >= 28000 && khz < 28070)) {
      return 'CW';
    }
    return khz < 10000 ? 'LSB' : 'USB';
  }

  function isIndonesiaSpot(dxCall: string, country: string): boolean {
    return ID_CALL_RE.test(dxCall) || /indonesia/i.test(country || '');
  }

  async function fetchLiveDxSpots(): Promise<{ source: string; spots: NormalizedSpot[] }> {
    const now = Date.now();
    if (dxCache && now - dxCache.ts < DX_CACHE_MS) {
      return { source: dxCache.source, spots: dxCache.spots };
    }

    try {
      const r = await fetch('https://www.dxsummit.fi/api/v1/spots?limit=80', {
        headers: { 'User-Agent': 'QSO.MY.ID/1.0' },
        signal: AbortSignal.timeout(7000)
      });
      if (r.ok) {
        const raw = (await r.json()) as Array<Record<string, unknown>>;
        if (Array.isArray(raw) && raw.length) {
          const spots: NormalizedSpot[] = raw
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
          return { source: dxCache.source, spots };
        }
      }
    } catch {}

    // Fallback: HamQTH CSV
    const r2 = await fetch('https://www.hamqth.com/dxc_csv.php?limit=80', {
      headers: { 'User-Agent': 'QSO.MY.ID/1.0' },
      signal: AbortSignal.timeout(7000)
    });
    if (!r2.ok) throw new Error('Feed DX tidak merespons');
    const txt = await r2.text();
    const spots: NormalizedSpot[] = txt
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
    return { source: dxCache.source, spots };
  }

  app.get('/api/dx-spots', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const { source, spots } = await fetchLiveDxSpots();
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toUpperCase() : '';
      const band = typeof req.query.band === 'string' ? req.query.band.trim() : '';
      const onlyId = req.query.id === '1';

      let filtered = spots;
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

      res.json({
        ok: true,
        source,
        updatedAt: dxCache ? new Date(dxCache.ts).toISOString() : new Date().toISOString(),
        total: spots.length,
        indonesiaCount: spots.filter((s) => s.isIndonesia).length,
        spots: filtered
      });
    } catch (err) {
      if (dxCache) {
        res.json({
          ok: true,
          stale: true,
          source: dxCache.source,
          updatedAt: new Date(dxCache.ts).toISOString(),
          total: dxCache.spots.length,
          indonesiaCount: dxCache.spots.filter((s) => s.isIndonesia).length,
          spots: dxCache.spots
        });
        return;
      }
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal mengambil data DX cluster.'
      });
    }
  });

  // Combined live world amateur radio activity feed: DX Cluster + POTA + SOTA + NOAA Solar
  interface ActivitySpot extends NormalizedSpot {
    sourceTag: 'DX' | 'POTA' | 'SOTA';
    ref?: string;
  }
  interface SolarSummary {
    sfi: number | null;
    kp: number | null;
    condition: 'BAIK' | 'SEDANG' | 'TERGANGGU' | 'UNKNOWN';
    updatedAt: string;
  }
  let liveCache: {
    ts: number;
    dxSource: string;
    dx: ActivitySpot[];
    pota: ActivitySpot[];
    sota: ActivitySpot[];
    solar: SolarSummary;
  } | null = null;
  const LIVE_CACHE_MS = 30_000;

  async function fetchLivePota(): Promise<ActivitySpot[]> {
    const r = await fetch('https://api.pota.app/spot/activator', {
      headers: { 'User-Agent': 'QSO.MY.ID/1.0' },
      signal: AbortSignal.timeout(7000)
    });
    if (!r.ok) return [];
    const arr = (await r.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(arr)) return [];
    return arr
      .slice(0, 45)
      .map((item, idx) => {
        const freqKhz = Number(item.frequency) || 0;
        const dxCall = String(item.activator || '').trim().toUpperCase();
        const mode = String(item.mode || '').trim().toUpperCase() || inferSpotMode(freqKhz, '');
        const ref = String(item.reference || '').trim();
        const name = String(item.name || item.parkName || '').trim();
        const loc = String(item.locationDesc || '').trim();
        const rawTime = String(item.spotTime || '');
        const tMatch = rawTime.match(/T(\d{2}:\d{2})/);
        const timeUtc = tMatch ? `${tMatch[1]}Z` : '';
        const country = loc || '';
        return {
          id: `pota-${item.spotId || `${dxCall}-${idx}`}`,
          sourceTag: 'POTA' as const,
          ref,
          timeUtc,
          freqKhz,
          freqMhz: formatKhzToMhzDot(freqKhz),
          band: inferBandFromKhz(freqKhz),
          mode,
          dxCall,
          deCall: String(item.spotter || '').trim().toUpperCase(),
          country: name ? `${loc ? loc + ' · ' : ''}${name}` : loc,
          info: String(item.comments || '').trim(),
          isIndonesia: isIndonesiaSpot(dxCall, country) || /^ID-/i.test(ref) || /^YB/i.test(loc)
        };
      })
      .filter((s) => s.freqKhz >= 1000 && s.dxCall);
  }

  async function fetchLiveSota(): Promise<ActivitySpot[]> {
    const r = await fetch('https://api-db2.sota.org.uk/api/spots/30/all/all', {
      headers: { 'User-Agent': 'QSO.MY.ID/1.0' },
      signal: AbortSignal.timeout(7000)
    });
    if (!r.ok) return [];
    const arr = (await r.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(arr)) return [];
    return arr
      .slice(0, 30)
      .map((item, idx) => {
        const freqMhzNum = Number(item.frequency) || 0;
        const freqKhz = Math.round(freqMhzNum * 10000) / 10;
        const dxCall = String(item.activatorCallsign || '').trim().toUpperCase();
        const mode = String(item.mode || '').trim().toUpperCase() || inferSpotMode(freqKhz, '');
        const ref = String(item.summitCode || '').trim();
        const summitName = String(item.summitName || '').trim();
        const rawTime = String(item.timeStamp || '');
        const tMatch = rawTime.match(/T(\d{2}:\d{2})/);
        const timeUtc = tMatch ? `${tMatch[1]}Z` : '';
        return {
          id: `sota-${item.id || `${dxCall}-${idx}`}`,
          sourceTag: 'SOTA' as const,
          ref,
          timeUtc,
          freqKhz,
          freqMhz: formatKhzToMhzDot(freqKhz),
          band: inferBandFromKhz(freqKhz),
          mode,
          dxCall,
          deCall: String(item.callsign || '').trim().toUpperCase(),
          country: summitName || ref,
          info: String(item.comments || '').trim(),
          isIndonesia: isIndonesiaSpot(dxCall, summitName) || /^YB\//i.test(ref)
        };
      })
      .filter((s) => s.freqKhz >= 1000 && s.dxCall);
  }

  async function fetchSolarSummary(): Promise<SolarSummary> {
    let sfi: number | null = null;
    let kp: number | null = null;
    const [fluxRes, kpRes] = await Promise.allSettled([
      fetch('https://services.swpc.noaa.gov/products/summary/10cm-flux.json', {
        signal: AbortSignal.timeout(5000)
      }),
      fetch('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json', {
        signal: AbortSignal.timeout(5000)
      })
    ]);
    if (fluxRes.status === 'fulfilled' && fluxRes.value.ok) {
      try {
        const j = (await fluxRes.value.json()) as Array<{ flux?: number | string }>;
        const last = Array.isArray(j) ? j[j.length - 1] : null;
        if (last && Number.isFinite(Number(last.flux))) sfi = Math.round(Number(last.flux));
      } catch {}
    }
    if (kpRes.status === 'fulfilled' && kpRes.value.ok) {
      try {
        const j = (await kpRes.value.json()) as Array<{ kp_index?: number; estimated_kp?: number }>;
        const last = Array.isArray(j) ? j[j.length - 1] : null;
        const val = last ? (last.kp_index ?? last.estimated_kp) : undefined;
        if (typeof val === 'number' && Number.isFinite(val)) kp = Math.round(val * 10) / 10;
      } catch {}
    }
    let condition: SolarSummary['condition'] = 'UNKNOWN';
    if (kp !== null) {
      condition = kp >= 5 ? 'TERGANGGU' : kp >= 3.5 ? 'SEDANG' : 'BAIK';
    } else if (sfi !== null) {
      condition = sfi >= 120 ? 'BAIK' : sfi >= 85 ? 'SEDANG' : 'TERGANGGU';
    }
    return { sfi, kp, condition, updatedAt: new Date().toISOString() };
  }

  app.get('/api/live-activity', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    if (liveCache && now - liveCache.ts < LIVE_CACHE_MS) {
      res.json({
        ok: true,
        cached: true,
        updatedAt: new Date(liveCache.ts).toISOString(),
        dxSource: liveCache.dxSource,
        counts: {
          dx: liveCache.dx.length,
          pota: liveCache.pota.length,
          sota: liveCache.sota.length,
          total: liveCache.dx.length + liveCache.pota.length + liveCache.sota.length,
          indonesia:
            liveCache.dx.filter((s) => s.isIndonesia).length +
            liveCache.pota.filter((s) => s.isIndonesia).length +
            liveCache.sota.filter((s) => s.isIndonesia).length
        },
        solar: liveCache.solar,
        dx: liveCache.dx,
        pota: liveCache.pota,
        sota: liveCache.sota
      });
      return;
    }

    const [dxR, potaR, sotaR, solarR] = await Promise.allSettled([
      fetchLiveDxSpots(),
      fetchLivePota(),
      fetchLiveSota(),
      fetchSolarSummary()
    ]);

    const dxSource = dxR.status === 'fulfilled' ? dxR.value.source : liveCache?.dxSource || 'DXSummit.fi';
    const dx: ActivitySpot[] =
      dxR.status === 'fulfilled'
        ? dxR.value.spots.map((s) => ({ ...s, sourceTag: 'DX' as const }))
        : liveCache?.dx || [];
    const pota = potaR.status === 'fulfilled' ? potaR.value : liveCache?.pota || [];
    const sota = sotaR.status === 'fulfilled' ? sotaR.value : liveCache?.sota || [];
    const solar =
      solarR.status === 'fulfilled'
        ? solarR.value
        : liveCache?.solar || { sfi: null, kp: null, condition: 'UNKNOWN' as const, updatedAt: new Date().toISOString() };

    liveCache = { ts: now, dxSource, dx, pota, sota, solar };
    res.json({
      ok: true,
      updatedAt: new Date(now).toISOString(),
      dxSource,
      counts: {
        dx: dx.length,
        pota: pota.length,
        sota: sota.length,
        total: dx.length + pota.length + sota.length,
        indonesia:
          dx.filter((s) => s.isIndonesia).length +
          pota.filter((s) => s.isIndonesia).length +
          sota.filter((s) => s.isIndonesia).length
      },
      solar,
      dx,
      pota,
      sota
    });
  });

  app.get('/api/auth-status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const source = envAccessCode.length >= 8 ? 'env' : setupCodeHash ? 'setup' : 'none';
    res.json({ configured: source !== 'none', source });
  });

  // One-time setup when QSO_ACCESS_CODE environment secret is unset (never overwrites)
  app.post('/api/setup-code', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (isAccessConfigured()) {
      res.status(403).json({ error: 'Kode akses server sudah ditetapkan.' });
      return;
    }
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (rawCode.length < 8 || rawCode.length > 64) {
      res.status(400).json({ error: 'Kode akses harus 8 sampai 64 karakter.' });
      return;
    }
    setupCodeSalt = crypto.randomBytes(16);
    setupCodeHash = crypto.scryptSync(rawCode, setupCodeSalt, 32);
    res.status(201).json({ ok: true, configured: true });
  });

  app.get('/api/bundle-list', (_req, res) => {
    const rootList = Object.keys(BUNDLE_ROOT_FILES).map((name) => ({
      name,
      folder: 'root',
      size: fs.existsSync(BUNDLE_ROOT_FILES[name]) ? fs.statSync(BUNDLE_ROOT_FILES[name]).size : 0
    }));
    const pubList = Object.keys(BUNDLE_PUBLIC_FILES).map((name) => ({
      name,
      folder: 'public',
      size: fs.existsSync(BUNDLE_PUBLIC_FILES[name]) ? fs.statSync(BUNDLE_PUBLIC_FILES[name]).size : 0
    }));
    res.json({ files: [...rootList, ...pubList] });
  });

  app.get('/api/bundle-file/:name', (req, res) => {
    const name = req.params.name;
    if (!Object.prototype.hasOwnProperty.call(ALL_BUNDLE_FILES, name)) {
      res.status(404).json({ error: 'File tidak ditemukan.' });
      return;
    }
    const filePath = ALL_BUNDLE_FILES[name];
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File belum tersedia.' });
      return;
    }
    const ext = path.extname(name).toLowerCase();
    res.setHeader('Content-Type', MIME_MAP[ext] || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.sendFile(filePath);
  });

  app.get('/api/bundle.zip', async (_req, res) => {
    try {
      const zip = new JSZip();
      for (const [name, filePath] of Object.entries(BUNDLE_ROOT_FILES)) {
        if (fs.existsSync(filePath)) {
          zip.file(name, fs.readFileSync(filePath));
        }
      }
      const pubFolder = zip.folder('public');
      if (pubFolder) {
        for (const [name, filePath] of Object.entries(BUNDLE_PUBLIC_FILES)) {
          if (fs.existsSync(filePath)) {
            pubFolder.file(name, fs.readFileSync(filePath));
          }
        }
      }
      const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="qso-my-id-cloudflare-bundle.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(buf);
    } catch {
      res.status(500).json({ error: 'Gagal membuat paket ZIP.' });
    }
  });

  const buildFlatBundle = async (workerName: string) => {
    const zip = new JSZip();
    const workerPath = BUNDLE_ROOT_FILES['worker.js'];
    if (workerPath && fs.existsSync(workerPath)) {
      zip.file('worker.js', fs.readFileSync(workerPath));
    }
    const flatWrangler = [
      `name = "${workerName}"`,
      'main = "worker.js"',
      'compatibility_date = "2025-01-01"',
      '',
      '[assets]',
      'directory = "."',
      'binding = "ASSETS"',
      'run_worker_first = true',
      '',
      '[[durable_objects.bindings]]',
      'name = "RUANG"',
      'class_name = "Ruang"',
      '',
      '[[migrations]]',
      'tag = "v1"',
      'new_sqlite_classes = ["Ruang"]',
      ''
    ].join('\n');
    zip.file('wrangler.toml', flatWrangler);
    const assetsIgnore = [
      '.git',
      '.github/',
      '.wrangler/',
      'node_modules/',
      'worker.js',
      'wrangler.toml',
      'README_DEPLOY.txt',
      '.assetsignore',
      '.env',
      '.env.*',
      '.DS_Store',
      'Thumbs.db',
      ''
    ].join('\n');
    zip.file('.assetsignore', assetsIgnore);
    const readmePath = BUNDLE_ROOT_FILES['README_DEPLOY.txt'];
    if (readmePath && fs.existsSync(readmePath)) {
      zip.file('README_DEPLOY.txt', fs.readFileSync(readmePath));
    }
    for (const [name, filePath] of Object.entries(BUNDLE_PUBLIC_FILES)) {
      if (fs.existsSync(filePath)) {
        zip.file(name, fs.readFileSync(filePath));
      }
    }
    return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  };

  app.get('/api/bundle-flat.zip', async (req, res) => {
    try {
      const rawName = typeof req.query.name === 'string' ? req.query.name.trim() : '';
      const workerName = /^[a-z0-9][a-z0-9-]{0,62}$/.test(rawName) ? rawName : 'qso3my-id';
      const buf = await buildFlatBundle(workerName);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${workerName}-flat-bundle.zip"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(buf);
    } catch {
      res.status(500).json({ error: 'Gagal membuat paket ZIP.' });
    }
  });

  app.get('/api/bundle-live.zip', async (_req, res) => {
    try {
      const buf = await buildFlatBundle('live-qso-my-id');
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="live-qso-my-id-flat-bundle.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(buf);
    } catch {
      res.status(500).json({ error: 'Gagal membuat paket ZIP.' });
    }
  });

  // Direct download for the audited UNAR question bank JSON
  app.get('/api/unar-bank.json', (_req, res) => {
    const filePath = path.join(__dirname, 'public', 'data', 'bank_soal_unar_audited.json');
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File bank soal hasil audit tidak ditemukan.' });
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bank_soal_unar_audited.json"');
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(filePath);
  });

  // Direct download for clean static UNAR.QSO.MY.ID build ZIP (ready for Cloudflare Pages Direct Upload)
  const SKIP_DIST_FILES = new Set([
    'assets/aistudio/index_05f3503a.html',
    'assets/aistudio/bank_soal_unar_90_tingkat_2026-12-07_b1e764d4.json'
  ]);

  function addDirToZip(zip: JSZip, absDir: string, relBase: string) {
    const entries = fs.readdirSync(absDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(absDir, entry.name);
      const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        addDirToZip(zip, fullPath, relPath);
      } else if (entry.isFile() && !SKIP_DIST_FILES.has(relPath)) {
        zip.file(relPath, fs.readFileSync(fullPath));
      }
    }
  }

  app.get('/api/unar-bundle.zip', async (_req, res) => {
    const distDir = path.join(__dirname, 'dist');
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      res.status(503).json({
        error: 'Folder hasil build (dist) belum tersedia. Jalankan npm run build terlebih dahulu.'
      });
      return;
    }
    try {
      const zip = new JSZip();
      addDirToZip(zip, distDir, '');
      const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="unar-qso-my-id-cloudflare.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(buf);
    } catch {
      res.status(500).json({ error: 'Gagal membuat paket ZIP UNAR.' });
    }
  });

  const server = http.createServer(app);

  // Mirror exact Cloudflare Durable Object 'Ruang' WebSocket server
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
  const orang = new Map<WebSocket, ClientState>();
  const bicara = new Map<string, TalkerState>();
  const gagal = new Map<string, { n: number; sampai: number }>();
  const chatHistory = new Map<string, Array<{ call: string; ch: string; band: string; text: string; ts: number }>>();
  let lastPrune = Date.now();

  function pruneFailedLogins() {
    const now = Date.now();
    if (now - lastPrune < 60000 && gagal.size < MAX_FAIL_IPS) return;
    lastPrune = now;
    for (const [ip, rec] of gagal) {
      if (now >= rec.sampai) gagal.delete(ip);
    }
    while (gagal.size > MAX_FAIL_IPS) {
      const oldest = gagal.keys().next().value;
      if (oldest === undefined) break;
      gagal.delete(oldest);
    }
  }

  function anggota(ch: string): Array<[WebSocket, ClientState]> {
    const out: Array<[WebSocket, ClientState]> = [];
    for (const entry of orang.entries()) {
      if (entry[1].call && entry[1].ch === ch) out.push(entry);
    }
    return out;
  }

  function siar(ch: string) {
    const list = anggota(ch);
    const b = bicara.get(ch);
    const talkerObj = b ? orang.get(b.ws) : null;
    if (b && !talkerObj) {
      clearTimeout(b.timer);
      bicara.delete(ch);
    }
    const payload = {
      t: 'state',
      ch,
      users: list.map(([, u]) => ({ call: u.call, band: u.band, pos: u.pos })),
      talker: talkerObj ? talkerObj.call : null,
      txStartedAt: b && talkerObj ? b.startedAt : null
    };
    for (const [w] of list) sendJson(w, payload);
  }

  function lepas(ws: WebSocket, reasonCh?: string) {
    const u = orang.get(ws);
    const ch = reasonCh || (u ? u.ch : '');
    if (!ch) return;
    const b = bicara.get(ch);
    if (!b || b.ws !== ws) return;
    clearTimeout(b.timer);
    bicara.delete(ch);
    siar(ch);
  }

  function keluar(ws: WebSocket) {
    const u = orang.get(ws);
    if (!u) return;
    if (u.authTimer) clearTimeout(u.authTimer);
    const oldCh = u.ch;
    lepas(ws, oldCh);
    orang.delete(ws);
    if (u.call && oldCh) siar(oldCh);
  }

  function tutup(ws: WebSocket, code = 1000, reason = '') {
    keluar(ws);
    try {
      ws.close(code, reason);
    } catch {}
  }

  setInterval(() => {
    const now = Date.now();
    for (const [ws, u] of [...orang]) {
      if (u.call && now - u.lastSeen > STALE_CLIENT_MS) {
        tutup(ws, 1001, 'Koneksi tidak merespons');
      }
    }
  }, 15000).unref();

  wss.on('connection', (ws, req) => {
    const now = Date.now();
    const rawIp = (req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '-');
    const ip = Array.isArray(rawIp) ? rawIp[0] : String(rawIp).split(',')[0].trim();

    const u: ClientState = {
      ip,
      id: '',
      call: '',
      ch: '',
      band: '',
      pos: null,
      lastSeen: now,
      ctrlT0: now,
      ctrlN: 0,
      audioT0: now,
      audioN: 0,
      authTimer: null
    };

    orang.set(ws, u);
    u.authTimer = setTimeout(() => {
      if (!u.call) tutup(ws, 1000, 'Batas waktu masuk habis');
    }, AUTH_TIMEOUT_MS);

    ws.on('close', () => keluar(ws));
    ws.on('error', () => keluar(ws));

    ws.on('message', (data, isBinary) => {
      const ts = Date.now();
      u.lastSeen = ts;

      if (isBinary) {
        if (ts - u.audioT0 > 1000) {
          u.audioT0 = ts;
          u.audioN = 0;
        }
        if (++u.audioN > 90) return;

        const buf = Buffer.isBuffer(data)
          ? data
          : Array.isArray(data)
            ? Buffer.concat(data)
            : Buffer.from(data as ArrayBuffer);

        if (!u.call || buf.byteLength === 0 || buf.byteLength > MAX_AUDIO_BYTES) return;
        const b = bicara.get(u.ch);
        if (!b || b.ws !== ws) return;

        for (const [w] of anggota(u.ch)) {
          if (w === ws || w.readyState !== WebSocket.OPEN) continue;
          if (w.bufferedAmount > MAX_BUFFERED_AUDIO) continue;
          try {
            w.send(buf, { binary: true });
          } catch {}
        }
        return;
      }

      const str = data.toString();
      if (str.length > MAX_CTRL_BYTES) return;
      let m: Record<string, unknown>;
      try {
        m = JSON.parse(str);
      } catch {
        return;
      }
      if (!m || typeof m.t !== 'string') return;

      if (u.call && m.t === 'release') {
        lepas(ws);
        return;
      }

      if (ts - u.ctrlT0 > 1000) {
        u.ctrlT0 = ts;
        u.ctrlN = 0;
      }
      if (++u.ctrlN > 25) return;

      if (m.t === 'ping') {
        sendJson(ws, { t: 'pong', ts });
        return;
      }

      if (m.t === 'join' && !u.call) {
        pruneFailedLogins();

        if (!isAccessConfigured()) {
          sendJson(ws, { t: 'error', msg: 'Kode akses server belum diatur.' });
          tutup(ws);
          return;
        }

        const g = gagal.get(u.ip) || { n: 0, sampai: 0 };
        if (g.n >= MAX_FAIL_ATTEMPTS && ts < g.sampai) {
          const sisaMenit = Math.max(1, Math.ceil((g.sampai - ts) / 60000));
          sendJson(ws, {
            t: 'error',
            msg: `Terlalu banyak percobaan salah. Coba lagi ${sisaMenit} menit lagi.`
          });
          tutup(ws);
          return;
        }

        const code = typeof m.code === 'string' ? m.code : '';
        if (!verifyAccessCode(code)) {
          const prev = ts < g.sampai ? g.n : 0;
          gagal.set(u.ip, { n: prev + 1, sampai: ts + LOCK_DURATION_MS });
          sendJson(ws, { t: 'error', msg: 'Kode akses tidak cocok.' });
          tutup(ws);
          return;
        }

        gagal.delete(u.ip);

        const call = typeof m.call === 'string' ? m.call.trim().toUpperCase() : '';
        const ch = typeof m.ch === 'string' ? m.ch.trim() : '';
        const rawBand = typeof m.band === 'string' ? m.band.trim() : '';
        if (!CALL_RE.test(call) || !CH_RE.test(ch)) {
          sendJson(ws, { t: 'error', msg: 'Format callsign atau frekuensi tidak valid.' });
          tutup(ws);
          return;
        }

        u.id = typeof m.id === 'string' ? m.id.slice(0, 48) : '';

        for (const [w, o] of [...orang]) {
          if (w !== ws && u.id && o.id === u.id) {
            sendJson(w, { t: 'error', ulang: true, msg: 'Sesi dipindahkan ke tab atau perangkat baru.' });
            tutup(w);
          }
        }

        for (const [w, o] of [...orang]) {
          if (w !== ws && o.call === call) {
            if (ts - o.lastSeen > 25000) {
              tutup(w);
            } else {
              sendJson(ws, { t: 'error', msg: `Callsign ${call} sedang aktif di perangkat lain.` });
              tutup(ws);
              return;
            }
          }
        }

        if (!orang.has(ws)) return;

        if (u.authTimer) {
          clearTimeout(u.authTimer);
          u.authTimer = null;
        }
        u.call = call;
        u.ch = ch;
        u.band = rawBand && BAND_RE.test(rawBand) ? rawBand : inferBand(ch);
        u.pos = sanitizePos(m.pos);

        sendJson(ws, {
          t: 'joined',
          call: u.call,
          ch: u.ch,
          band: u.band,
          chatHistory: chatHistory.get(ch) || []
        });
        siar(ch);
        return;
      }

      if (!u.call) return;

      if (m.t === 'chat') {
        const rawText = typeof m.text === 'string' ? m.text.trim() : '';
        const text = rawText.replace(/\s+/g, ' ').slice(0, MAX_CHAT_LEN);
        if (!text) return;
        const entry = { call: u.call, ch: u.ch, band: u.band, text, ts };
        const hist = chatHistory.get(u.ch) || [];
        hist.push(entry);
        if (hist.length > MAX_CHAT_HISTORY) hist.shift();
        chatHistory.set(u.ch, hist);
        for (const [w] of anggota(u.ch)) {
          sendJson(w, { t: 'chat', ...entry });
        }
        return;
      }

      if (m.t === 'switch') {
        const ch = typeof m.ch === 'string' ? m.ch.trim() : '';
        const rawBand = typeof m.band === 'string' ? m.band.trim() : '';
        if (!CH_RE.test(ch)) {
          sendJson(ws, { t: 'error', msg: 'Frekuensi tujuan tidak valid.' });
          return;
        }
        const oldCh = u.ch;
        const nextBand = rawBand && BAND_RE.test(rawBand) ? rawBand : inferBand(ch);
        if (oldCh === ch && u.band === nextBand) {
          sendJson(ws, { t: 'switched', ch: u.ch, band: u.band, chatHistory: chatHistory.get(ch) || [] });
          return;
        }
        lepas(ws, oldCh);
        u.ch = ch;
        u.band = nextBand;
        sendJson(ws, { t: 'switched', ch: u.ch, band: u.band, chatHistory: chatHistory.get(ch) || [] });
        if (oldCh !== ch) siar(oldCh);
        siar(ch);
        return;
      }

      if (m.t === 'pos') {
        u.pos = sanitizePos(m.pos);
        siar(u.ch);
        return;
      }

      if (m.t === 'list') {
        const semua: Record<string, Array<{ call: string; band: string; talk: boolean }>> = {};
        for (const [w, o] of orang) {
          if (!o.call) continue;
          if (!semua[o.ch]) semua[o.ch] = [];
          semua[o.ch].push({
            call: o.call,
            band: o.band,
            talk: bicara.get(o.ch)?.ws === w
          });
        }
        sendJson(ws, { t: 'list', kanal: semua });
        return;
      }

      if (m.t === 'ptt') {
        const b = bicara.get(u.ch);
        if (b) {
          if (b.ws !== ws) {
            const holder = orang.get(b.ws);
            sendJson(ws, { t: 'busy', by: holder ? holder.call : null });
          } else {
            sendJson(ws, { t: 'granted', maxMs: TX_TIMEOUT_MS });
          }
          return;
        }
        const timer = setTimeout(() => {
          sendJson(ws, { t: 'timeout' });
          lepas(ws);
        }, TX_TIMEOUT_MS);
        bicara.set(u.ch, { ws, timer, startedAt: ts });
        sendJson(ws, { t: 'granted', maxMs: TX_TIMEOUT_MS });
        siar(u.ch);
      }
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`QSO.MY.ID server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
