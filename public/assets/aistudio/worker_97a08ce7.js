// QSO.MY.ID di Cloudflare: satu Durable Object menampung semua kanal.
import { DurableObject } from 'cloudflare:workers';

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/ws') return env.ASSETS.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Harus WebSocket', { status: 426 });
    if (!env.KODE || env.KODE.length < 8) return new Response('Secret KODE belum diatur', { status: 500 });
    return env.RUANG.get(env.RUANG.idFromName('utama')).fetch(req);
  }
};

const send = (ws, o) => { try { ws.send(JSON.stringify(o)); } catch {} };
const hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export class Ruang extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.orang = new Map();   // ws -> {ip, call, ch, pos}
    this.bicara = new Map();  // kanal -> {ws, timer}
    this.gagal = new Map();   // ip -> {n, sampai}
  }
  async fetch(req) {
    const [klien, ws] = Object.values(new WebSocketPair());
    ws.accept();
    ws.binaryType = 'arraybuffer';
    const u = { ip: req.headers.get('CF-Connecting-IP') || '-', n: 0, t0: 0 };
    this.orang.set(ws, u);
    u.batasMasuk = setTimeout(() => { if (!u.call) this.tutup(ws); }, 10000);
    ws.addEventListener('message', e => this.pesan(ws, u, e.data).catch(() => {}));
    ws.addEventListener('close', () => this.keluar(ws));
    ws.addEventListener('error', () => this.keluar(ws));
    return new Response(null, { status: 101, webSocket: klien });
  }
  anggota(ch) { return [...this.orang].filter(([, u]) => u.call && u.ch === ch); }
  siar(ch) {
    const list = this.anggota(ch), b = this.bicara.get(ch);
    const o = { t: 'state', users: list.map(([, u]) => ({ call: u.call, pos: u.pos })), talker: b ? this.orang.get(b.ws).call : null };
    for (const [ws] of list) send(ws, o);
  }
  lepas(ws) {
    const u = this.orang.get(ws), b = u && this.bicara.get(u.ch);
    if (!b || b.ws !== ws) return;
    clearTimeout(b.timer); this.bicara.delete(u.ch); this.siar(u.ch);
  }
  keluar(ws) {
    const u = this.orang.get(ws);
    if (!u) return;
    clearTimeout(u.batasMasuk); this.lepas(ws); this.orang.delete(ws);
    if (u.call) this.siar(u.ch);
  }
  tutup(ws) { this.keluar(ws); try { ws.close(1000); } catch {} }
  async pesan(ws, u, data) {
    if (Date.now() - u.t0 > 1000) { u.t0 = Date.now(); u.n = 0; }
    if (++u.n > 80) return;
    if (typeof data !== 'string') {
      const b = u.call && this.bicara.get(u.ch);
      if (b && b.ws === ws && data.byteLength <= 1280)
        for (const [w] of this.anggota(u.ch)) if (w !== ws) try { w.send(data); } catch {}
      return;
    }
    if (data.length > 1000) return;
    let m; try { m = JSON.parse(data); } catch { return; }
    if (!m) return;
    if (m.t === 'join' && !u.call) {
      const g = this.gagal.get(u.ip) || { n: 0, sampai: 0 };
      if (g.n >= 5 && Date.now() < g.sampai) return send(ws, { t: 'error', msg: 'Terlalu banyak percobaan. Coba lagi 10 menit lagi.' });
      const [a, k] = await Promise.all([hash(String(m.code)), hash(this.env.KODE)]);
      if (!crypto.subtle.timingSafeEqual(a, k)) {
        this.gagal.set(u.ip, { n: (Date.now() < g.sampai ? g.n : 0) + 1, sampai: Date.now() + 600000 });
        send(ws, { t: 'error', msg: 'Kode akses salah.' }); return this.tutup(ws);
      }
      const call = String(m.call).trim().toUpperCase(), ch = String(m.ch);
      if (!/^[A-Z0-9 .\/-]{2,16}$/.test(call) || !/^[0-9.]{1,12}$/.test(ch)) return send(ws, { t: 'error', msg: 'Callsign atau kanal tidak valid.' });
      // Sambungan lama dari HP yang sama (ganti kanal atau sinyal putus) ditutup
      u.id = String(m.id || '').slice(0, 40);
      for (const [w, o] of [...this.orang]) if (w !== ws && u.id && o.id === u.id) { send(w, { t: 'error', msg: 'Aplikasi dibuka di tab lain.' }); this.tutup(w); }
      if (!this.orang.has(ws)) return;
      const p = m.pos;
      u.pos = Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 ? p.map(v => Math.round(v * 10) / 10) : null;
      u.call = call; u.ch = ch;
      send(ws, { t: 'joined' }); this.siar(ch);
    } else if (u.call && m.t === 'pos') {
      const p = m.pos;
      if (Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180) { u.pos = p.map(v => Math.round(v * 10) / 10); this.siar(u.ch); }
    } else if (u.call && m.t === 'list') {
      const semua = {};
      for (const [w, o] of this.orang) if (o.call) (semua[o.ch] ||= []).push({ call: o.call, talk: this.bicara.get(o.ch)?.ws === w });
      send(ws, { t: 'list', kanal: semua });
    } else if (u.call && m.t === 'ptt') {
      const b = this.bicara.get(u.ch);
      if (b) { if (b.ws !== ws) send(ws, { t: 'busy' }); return; }
      this.bicara.set(u.ch, { ws, timer: setTimeout(() => { send(ws, { t: 'timeout' }); this.lepas(ws); }, 60000) });
      send(ws, { t: 'granted' }); this.siar(u.ch);
    } else if (u.call && m.t === 'release') this.lepas(ws);
  }
}
