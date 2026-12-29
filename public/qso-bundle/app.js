'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';

  const BANDS = [
    { short: '1.8', band: '160m', mode: 'LSB', ch: '1.850.000' },
    { short: '3.5', band: '80m', mode: 'LSB', ch: '3.860.000' },
    { short: '7', band: '40m', mode: 'LSB', ch: '7.070.000' },
    { short: '10', band: '30m', mode: 'CW', ch: '10.120.000' },
    { short: '14', band: '20m', mode: 'USB', ch: '14.195.000' },
    { short: '18', band: '17m', mode: 'USB', ch: '18.140.000' },
    { short: '21', band: '15m', mode: 'USB', ch: '21.300.000' },
    { short: '24', band: '12m', mode: 'USB', ch: '24.950.000' },
    { short: '28', band: '10m', mode: 'USB', ch: '28.500.000' }
  ];
  const MODES = ['LSB', 'USB', 'CW', 'AM'];
  const FILS = ['FIL1 3.0k', 'FIL2 2.4k', 'FIL3 1.8k', 'FIL4 0.5k'];
  const STEPS = [100, 1000, 5000, 10000];
  const SPANS = [25, 50, 100, 250];
  const DSP_KEYS = ['NB', 'NR', 'ANF', 'PRE', 'ATT', 'AGC', 'COMP', 'VOX', 'ROGER', 'KEYLCK', 'DUAL-W', 'SPLIT'];

  const parseHz = (s) => {
    const p = String(s || '7.070.000').replace(/,/g, '.').replace(/[^0-9.]/g, '').split('.');
    return (Number(p[0] || 0) * 1e6) + (Number((p[1] || '0').padEnd(3, '0').slice(0, 3)) * 1e3) + Number((p[2] || '0').padEnd(3, '0').slice(0, 3));
  };
  const fmtMhz = (hz) => {
    const c = Math.max(1e6, Math.min(3e7, Math.round(hz)));
    return `${Math.floor(c / 1e6)}.${String(Math.floor((c % 1e6) / 1e3)).padStart(3, '0')}.${String(c % 1e3).padStart(3, '0')}`;
  };
  const inferBand = (ch) => {
    const f = parseFloat(ch);
    if (f >= 1.8 && f < 2.0) return '160m';
    if (f >= 3.5 && f < 4.0) return '80m';
    if (f >= 7.0 && f < 7.3) return '40m';
    if (f >= 10.1 && f < 10.15) return '30m';
    if (f >= 14.0 && f < 14.35) return '20m';
    if (f >= 18.068 && f < 18.168) return '17m';
    if (f >= 21.0 && f < 21.45) return '15m';
    if (f >= 24.89 && f < 24.99) return '12m';
    if (f >= 28.0 && f < 29.7) return '10m';
    return 'HF';
  };
  const sLabel = (lv) => {
    if (lv < 0.03) return 'S0';
    return ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', '+10', '+20', '+40', '+60'][Math.min(12, Math.round(lv * 12))];
  };

  // Prefs (kode akses TIDAK disimpan di localStorage)
  const prefs = { call: '', ch: '7.070.000', band: '40m LSB', loc: false, id: '' };
  let sessionCode = '';
  let myPos = null;
  try {
    const s = JSON.parse(localStorage.getItem('qso_yc1acd_cf_v2') || '{}');
    if (s.call) prefs.call = s.call;
    if (s.ch) prefs.ch = s.ch;
    if (s.band) prefs.band = s.band;
    if (typeof s.loc === 'boolean') prefs.loc = s.loc;
    if (s.id) prefs.id = s.id;
  } catch {}
  if (!prefs.id) prefs.id = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const savePrefs = () => { try { localStorage.setItem('qso_yc1acd_cf_v2', JSON.stringify(prefs)); } catch {} };

  if (window.QSO_WORLD_MAP_PATH) $('worldPath').setAttribute('d', window.QSO_WORLD_MAP_PATH);

  // VFO & UI state
  const vfoA = { hz: parseHz(prefs.ch), mode: 0, fil: 1 };
  const vfoB = { hz: 14195000, mode: 1, fil: 0 };
  let active = 'A', stepIdx = 1, spanIdx = 2, hold = false, fix = true, dual = true;
  let rogerOn = true, afGain = 1, micGain = 1, moniLvl = 0.2, squelch = 0;
  let spkOff = false, micOff = false, moniOn = false;
  const dspOn = { NR: true, AGC: true, COMP: true, ROGER: true, 'DUAL-W': true };

  const activeVfo = () => (active === 'A' ? vfoA : vfoB);
  const curCh = () => fmtMhz(activeVfo().hz);
  const curBandLabel = () => `${inferBand(curCh())} ${MODES[activeVfo().mode]}`;

  let toastT = null;
  const toast = (m) => {
    const t = $('toast');
    (document.querySelector('dialog[open]') || document.body).appendChild(t);
    t.textContent = m;
    t.classList.remove('hidden');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.add('hidden'), 3600);
  };

  // UTC clock
  const tickUtc = () => {
    const d = new Date();
    $('utcTxt').textContent = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')}Z`;
  };
  tickUtc(); setInterval(tickUtc, 1000);

  // mu-law codec
  const L256 = Math.log(256);
  const enc = (f) => { const u = new Uint8Array(f.length); for (let i = 0; i < f.length; i++) { const v = Math.max(-1, Math.min(1, f[i])); u[i] = Math.round((Math.sign(v) * Math.log1p(255 * Math.abs(v)) / L256 + 1) * 127.5); } return u; };
  const dec = (b) => { const f = new Float32Array(b.length); for (let i = 0; i < b.length; i++) { const y = b[i] / 127.5 - 1; f[i] = Math.sign(y) * Math.expm1(Math.abs(y) * L256) / 255; } return f; };

  let ctx = null, outG = null, micG = null, monG = null, anaTx = null, anaRx = null, micStream = null, micReady = false, playAt = 0;
  const applyGains = () => {
    if (outG) outG.gain.value = spkOff ? 0 : afGain;
    if (micG) micG.gain.value = micOff ? 0 : micGain;
    if (monG) monG.gain.value = moniOn && tx && !micOff && !spkOff ? moniLvl * afGain : 0;
  };
  const beep = (fr, dur, vol = 0.06, d = 0) => {
    if (!ctx || spkOff) return;
    try {
      const t = ctx.currentTime + d, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(fr, t); g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch {}
  };
  const cueGranted = () => { beep(880, 0.065, 0.065); beep(1180, 0.075, 0.065, 0.06); };
  const cueRoger = () => { if (!rogerOn) return; beep(1040, 0.05, 0.045); beep(740, 0.065, 0.045, 0.048); };
  const cueBusy = () => { beep(340, 0.1, 0.065); beep(270, 0.12, 0.065, 0.11); };

  async function initAudio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC(); outG = ctx.createGain(); anaRx = ctx.createAnalyser(); anaRx.fftSize = 256;
      anaRx.connect(outG); outG.connect(ctx.destination); applyGains();
    }
    if (ctx.state === 'suspended') try { await ctx.resume(); } catch {}
    if (micReady && micStream) return true;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const src = ctx.createMediaStreamSource(micStream);
      micG = ctx.createGain(); src.connect(micG);
      anaTx = ctx.createAnalyser(); anaTx.fftSize = 256; micG.connect(anaTx);
      monG = ctx.createGain(); micG.connect(monG); monG.connect(ctx.destination);
      const mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination); applyGains();
      if (ctx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
        try {
          await ctx.audioWorklet.addModule('mic-worklet.js');
          const node = new AudioWorkletNode(ctx, 'mic');
          micG.connect(node); node.connect(mute);
          node.port.onmessage = (e) => { if (tx && !micOff && ws?.readyState === 1) ws.send(enc(e.data)); };
          micReady = true; return true;
        } catch {}
      }
      const ratio = ctx.sampleRate / 16000, sp = ctx.createScriptProcessor(2048, 1, 1);
      let pos = 0, acc = 0, cnt = 0, idx = 0; const buf = new Float32Array(320);
      sp.onaudioprocess = (ev) => {
        if (!tx || micOff || !ws || ws.readyState !== 1) return;
        const d = ev.inputBuffer.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
          acc += d[i]; cnt++; pos++;
          if (pos >= ratio) { pos -= ratio; buf[idx++] = cnt ? acc / cnt : 0; acc = 0; cnt = 0; if (idx >= 320) { ws.send(enc(buf)); idx = 0; } }
        }
      };
      micG.connect(sp); sp.connect(mute); micReady = true; return true;
    } catch { toast('Mic tidak diizinkan. Anda tetap dapat mendengarkan.'); return false; }
  }

  function playBuf(ab) {
    if (!ctx || spkOff) return;
    const pcm = dec(new Uint8Array(ab)); if (!pcm.length) return;
    if (squelch > 0.02) { let s = 0; for (let i = 0; i < pcm.length; i++) s += pcm[i] * pcm[i]; if (Math.sqrt(s / pcm.length) < squelch * 0.09) return; }
    const b = ctx.createBuffer(1, pcm.length, 16000); b.copyToChannel(pcm, 0);
    const src = ctx.createBufferSource(); src.buffer = b; src.connect(anaRx);
    const now = ctx.currentTime; if (playAt < now || playAt > now + 0.85) playAt = now + 0.14;
    src.start(playAt); playAt += b.duration;
  }

  // WebSocket
  let ws = null, joined = false, want = false, ever = false, tx = false, req = false, holdPtt = false, locked = false;
  let users = [], talker = null, lastTalker = '', txStart = 0, totWarned = false, ritKhz = 0, mapScope = 'id';
  let chatMsgs = [], unreadChat = 0, activeLogTab = 'log';
  let reconnT = null, pingT = null, listT = null;
  const send = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };

  function renderRig() {
    $('rigTitle').textContent = prefs.call ? `RADIO ${prefs.call}` : 'QSO.MY.ID';
    $('rigOp').textContent = `OP: ${prefs.call || 'BELUM MASUK'}`;
    $('pwrTxt').textContent = joined ? 'ON' : 'OFF';
    $('pwrDot').className = 'dot' + (joined ? ' g' : '');
    $('btnPwr').classList.toggle('on', joined);
    $('liveDot').className = 'dot' + (joined ? ' g' : '');
    $('ftDot').className = 'dot' + (joined ? ' g' : '');
    $('qrvCount').textContent = `QRV:${users.length}`;
    $('freqA').textContent = fmtMhz(vfoA.hz);
    $('freqB').textContent = fmtMhz(vfoB.hz);
    $('btnModeA').textContent = MODES[vfoA.mode];
    $('btnModeB').textContent = MODES[vfoB.mode];
    $('btnFilA').textContent = FILS[vfoA.fil];
    $('btnStep').textContent = STEPS[stepIdx] >= 1000 ? `${STEPS[stepIdx] / 1000}kHz` : `${STEPS[stepIdx]}Hz`;
    $('subA').textContent = `${inferBand(fmtMhz(vfoA.hz))} VFO-A (${MODES[vfoA.mode]})`;
    $('subB').textContent = `${inferBand(fmtMhz(vfoB.hz))} VFO-B (${MODES[vfoB.mode]})`;
    $('vfoACard').className = 'vfo' + (active === 'A' ? ' act-a' : '');
    $('vfoBCard').className = 'vfo' + (active === 'B' ? ' act-b' : '');
    $('boxA').className = 'scope-box' + (active === 'A' ? ' a' : '');
    $('boxB').className = 'scope-box' + (active === 'B' ? ' b' : '');
    $('badgeVfo').textContent = active === 'A' ? 'MAIN' : 'SUB';
    $('badgeFix').textContent = fix ? 'FIX' : 'CTR';
    $('spanTxt').textContent = `AF 16kHz · ±${SPANS[spanIdx]}kHz`;
    $('ritTxt').textContent = `RIT ${ritKhz >= 0 ? '+' + ritKhz.toFixed(2) : ritKhz.toFixed(2)}`;
    $('aL').textContent = ((vfoA.hz - SPANS[spanIdx] * 1e3) / 1e6).toFixed(3);
    $('aR').textContent = ((vfoA.hz + SPANS[spanIdx] * 1e3) / 1e6).toFixed(3);
    $('bL').textContent = ((vfoB.hz - SPANS[spanIdx] * 1e3) / 1e6).toFixed(3);
    $('bR').textContent = ((vfoB.hz + SPANS[spanIdx] * 1e3) / 1e6).toFixed(3);
    $('boxB').classList.toggle('hidden', !dual);
    $('scopeGrid').style.gridTemplateColumns = dual ? '1fr 1fr' : '1fr';
    $('btnDual').classList.toggle('on', dual);
    $('btnAB').classList.toggle('on', !dual);
    $('btnHold').classList.toggle('hold', hold);

    const rx = Boolean(talker && !tx && !req);
    const b = $('banner');
    b.className = 'banner mono' + (tx ? ' tx' : rx ? ' rx' : '');
    b.textContent = !joined ? 'OFFLINE · TEKAN ON UNTUK MASUK' : tx ? `ON AIR TX: ${prefs.call} @ ${curCh()} MHZ` : rx ? `RX ACTIVE: ${talker} @ ${curCh()} MHZ` : `ONLINE QRV: ${prefs.call} @ ${curCh()} MHZ`;

    const ptt = $('ptt');
    ptt.className = 'ptt' + (tx ? ' tx' : req ? ' wait' : '');
    $('pttDot').className = 'dot ' + (tx ? 'r' : req ? 'a' : 'g');
    const rem = tx && txStart ? Math.max(0, 60 - Math.floor((Date.now() - txStart) / 1000)) : 60;
    $('pttTxt').textContent = tx ? `TX ON AIR (${rem}s)` : req ? 'TUNGGU…' : 'PTT RX STANDBY';
    $('btnLock').classList.toggle('lock', locked);
    $('chipRxA').textContent = tx && active === 'A' ? 'TX' : 'RX';
    $('chipRxA').className = 'chip ' + (tx && active === 'A' ? 'tx' : 'rx');
    $('mLbl').textContent = tx ? 'Po' : 'S-MTR';

    const curB = inferBand(curCh());
    [...$('bandGrid').children].forEach((el) => el.classList.toggle('on', el.dataset.band === curB));
  }

  function renderBands() {
    $('bandGrid').textContent = '';
    for (const p of BANDS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'band'; b.dataset.band = p.band;
      const t = document.createElement('b'); t.className = 'mono'; t.textContent = p.short;
      const s = document.createElement('small'); s.textContent = `${p.band} ${p.mode}`;
      b.append(t, s);
      b.addEventListener('click', () => {
        if (dspOn.KEYLCK) return toast('KEY LOCK aktif.');
        const v = activeVfo(); v.hz = parseHz(p.ch); v.mode = Math.max(0, MODES.indexOf(p.mode));
        prefs.ch = curCh(); prefs.band = curBandLabel(); savePrefs();
        if (joined) { stopTx(false); send({ t: 'switch', ch: prefs.ch, band: prefs.band }); }
        renderRig(); syncRxToActiveVfo(); toast(`Pindah ke ${prefs.ch} MHz (${prefs.band})`);
      });
      $('bandGrid').appendChild(b);
    }
  }

  function renderDsp() {
    $('paneDsp').textContent = '';
    for (const k of DSP_KEYS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sbtn mono' + (dspOn[k] ? ' on' : ''); b.textContent = k;
      b.addEventListener('click', () => {
        dspOn[k] = !dspOn[k];
        if (k === 'ROGER') rogerOn = dspOn[k];
        b.classList.toggle('on', dspOn[k]);
      });
      $('paneDsp').appendChild(b);
    }
  }

  function connect() {
    clearTimeout(reconnT);
    const sock = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    sock.binaryType = 'arraybuffer';
    $('btnGo').textContent = 'Menyambungkan…';
    sock.onopen = () => {
      send({ t: 'join', call: prefs.call, code: sessionCode, id: prefs.id, ch: curCh(), band: curBandLabel(), pos: myPos });
      clearInterval(pingT); pingT = setInterval(() => send({ t: 'ping' }), 20000);
    };
    sock.onmessage = (e) => {
      if (sock !== ws) return;
      if (typeof e.data !== 'string') return playBuf(e.data);
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'joined') {
        joined = true; ever = true; $('btnGo').textContent = 'Sambungkan'; $('btnDisc').classList.remove('hidden'); $('dlgSet').close();
        if (Array.isArray(m.chatHistory)) { chatMsgs = m.chatHistory; unreadChat = 0; renderChat(); updateChatBadge(); }
        clearInterval(listT); listT = setInterval(() => { if (joined) send({ t: 'list' }); }, 5000);
        send({ t: 'list' }); renderRig(); toast(`QRV di ${curCh()} MHz`);
      } else if (m.t === 'switched') {
        if (Array.isArray(m.chatHistory)) { chatMsgs = m.chatHistory; unreadChat = 0; renderChat(); updateChatBadge(); }
        send({ t: 'list' });
      } else if (m.t === 'chat') {
        const text = String(m.text || '').trim();
        if (text) {
          chatMsgs.push({ call: m.call || '', ch: m.ch || curCh(), band: m.band, text, ts: Number(m.ts) || Date.now() });
          if (chatMsgs.length > 60) chatMsgs = chatMsgs.slice(-60);
          renderChat();
          if (!($('dlgLog').open && activeLogTab === 'chat')) { unreadChat++; updateChatBadge(); beep(980, 0.03, 0.03); }
        }
      } else if (m.t === 'state') {
        users = m.users || []; talker = m.talker || null;
        if (talker && talker !== prefs.call) lastTalker = talker;
        txStart = m.txStartedAt || 0; renderRig(); renderMap();
      } else if (m.t === 'list') renderRoster(m.kanal || {});
      else if (m.t === 'granted') {
        req = false; if (!holdPtt && !locked) return send({ t: 'release' });
        tx = true; totWarned = false; txStart = Date.now(); applyGains(); cueGranted(); renderRig();
      } else if (m.t === 'busy') { req = false; holdPtt = false; locked = false; cueBusy(); toast(m.by ? `Dipakai oleh ${m.by}.` : 'Kanal sedang dipakai.'); renderRig(); }
      else if (m.t === 'timeout') { tx = false; req = false; holdPtt = false; locked = false; applyGains(); cueRoger(); toast('Batas waktu bicara 60 detik.'); renderRig(); }
      else if (m.t === 'error') {
        if (m.ulang && ever) { want = false; sock.close(); return; }
        want = false; $('btnGo').textContent = 'Sambungkan'; openSet(); toast(m.msg || 'Koneksi gagal.');
      }
    };
    sock.onclose = () => {
      if (sock !== ws) return;
      clearInterval(pingT); clearInterval(listT);
      joined = false; tx = false; req = false; holdPtt = false; locked = false; users = []; talker = null; applyGains(); renderRig();
      if (want) reconnT = setTimeout(connect, 2500);
    };
  }

  async function startTx() {
    if (tx || req) return;
    if (!joined) return openSet();
    if (micOff) return toast('Mic sedang dimatikan.');
    holdPtt = true; req = true; renderRig();
    const ok = await initAudio();
    if (!holdPtt && !locked) { req = false; return renderRig(); }
    if (!ok) { holdPtt = false; req = false; locked = false; return renderRig(); }
    send({ t: 'ptt' });
  }
  function stopTx(cue = true) {
    const was = tx; holdPtt = false; req = false; tx = false; locked = false; applyGains(); send({ t: 'release' });
    if (was && cue) cueRoger(); renderRig();
  }

  // Real-audio waterfall + analog needles loop
  const wfA = [], wfB = [];
  function drawScope(canvas, wf, bins, markCol) {
    const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height, sp = Math.round(h * 0.42);
    c.fillStyle = '#030c22'; c.fillRect(0, 0, w, sp);
    const cols = 80, row = new Uint8Array(cols);
    if (bins) for (let i = 0; i < cols; i++) row[i] = bins[Math.min(bins.length - 1, Math.floor((Math.abs(i - cols / 2) / (cols / 2)) * bins.length * 0.65))];
    if (!hold) { wf.unshift(row); if (wf.length > 42) wf.pop(); }
    const top = wf[0] || row;
    c.beginPath(); c.moveTo(0, sp - 3);
    for (let i = 0; i < cols; i++) c.lineTo((i / (cols - 1)) * w, sp - 4 - (top[i] / 255) * (sp - 10));
    c.strokeStyle = '#e2e8f0'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = markCol; c.beginPath(); c.moveTo(w / 2 - 5, 2); c.lineTo(w / 2 + 5, 2); c.lineTo(w / 2, 9); c.fill();
    c.fillStyle = '#041f5c'; c.fillRect(0, sp + 1, w, h - sp);
    const rh = (h - sp) / 42, cw = w / cols;
    for (let r = 0; r < wf.length; r++) for (let x = 0; x < cols; x++) {
      const v = wf[r][x] / 255; if (v < 0.05) continue;
      c.fillStyle = v > 0.7 ? `rgba(250,204,21,${0.4 + v * 0.5})` : v > 0.4 ? `rgba(56,189,248,${0.35 + v * 0.5})` : `rgba(29,78,216,${0.3 + v * 0.6})`;
      c.fillRect(x * cw, sp + 1 + r * rh, cw + 0.5, rh + 0.5);
    }
  }
  function setNeedle(id, lv) {
    const ang = ((-48 + Math.max(0, Math.min(1, lv)) * 96 - 90) * Math.PI) / 180;
    const el = $(id); el.setAttribute('x2', (110 + 56 * Math.cos(ang)).toFixed(1)); el.setAttribute('y2', (78 + 56 * Math.sin(ang)).toFixed(1));
  }
  function frame() {
    const ana = tx && !micOff ? anaTx : talker && !tx && !req ? anaRx : null;
    let lv = 0, bins = null;
    if (ana) {
      const wv = new Uint8Array(ana.fftSize); ana.getByteTimeDomainData(wv);
      let s = 0; for (let i = 0; i < wv.length; i++) { const d = wv[i] - 128; s += d * d; }
      lv = Math.min(1, Math.sqrt(s / wv.length) / 36);
      bins = new Uint8Array(ana.frequencyBinCount); ana.getByteFrequencyData(bins);
    }
    setNeedle('needleM', lv); setNeedle('needleS', tx ? Math.min(1, lv * 0.42 + 0.08) : lv * 0.55);
    $('mVal').textContent = sLabel(lv); $('sVal').textContent = `${sLabel(tx ? lv * 0.42 : lv * 0.55)} · ${tx ? '1.2' : '1.1'}`;
    $('vuFill').style.width = `${Math.round(lv * 100)}%`; $('vuPct').textContent = `${Math.round(lv * 100)}%`;
    drawScope($('scA'), wfA, active === 'A' ? bins : null, '#fbbf24');
    if (dual) drawScope($('scB'), wfB, active === 'B' ? bins : null, '#34d399');
    if (tx && txStart) {
      const rem = Math.max(0, 60 - Math.floor((Date.now() - txStart) / 1000));
      $('pttTxt').textContent = `TX ON AIR (${rem}s)`;
      if (rem <= 10 && rem > 0 && !totWarned) {
        totWarned = true; beep(1320, 0.04, 0.04); toast('Sisa waktu bicara 10 detik (TOT 60s).');
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Map & Roster (default zoom Indonesia Sabang-Merauke)
  const xy = ([la, lo]) => [520 + (lo - 10) * 2.6, 1649 + (70 - Math.max(-45, Math.min(68, la))) * 2.58];
  const ID_REGIONS = [
    ['SUMATERA', [-0.2, 101.2]], ['JAWA', [-7.2, 109.8]], ['KALIMANTAN', [0.5, 114.2]],
    ['SULAWESI', [-1.8, 120.5]], ['BALI/NT', [-8.7, 118.8]], ['MALUKU', [-2.8, 129.0]], ['PAPUA', [-4.2, 136.5]]
  ];
  function renderMap() {
    const isId = mapScope === 'id';
    $('btnMapId').classList.toggle('on', isId);
    $('btnMapWorld').classList.toggle('on', !isId);
    $('mapSvg').setAttribute('viewBox', isId ? '718 1784 176 96' : '26 1614 936 357');
    $('mapBg').setAttribute('x', isId ? '718' : '26'); $('mapBg').setAttribute('y', isId ? '1784' : '1614');
    $('mapBg').setAttribute('width', isId ? '176' : '936'); $('mapBg').setAttribute('height', isId ? '96' : '357');
    $('worldPath').setAttribute('stroke-width', isId ? '0.45' : '1');
    $('eqLine').setAttribute('x1', isId ? '718' : '26'); $('eqLine').setAttribute('x2', isId ? '894' : '962');
    $('eqLine').setAttribute('stroke-width', isId ? '0.3' : '1');
    $('eqLine').setAttribute('stroke-dasharray', isId ? '2 2' : '8 8');

    const lblG = $('mapLabels'); lblG.textContent = '';
    if (isId) {
      for (const [nm, pos] of ID_REGIONS) {
        const [rx, ry] = xy(pos);
        const rt = document.createElementNS(NS, 'text');
        rt.setAttribute('x', rx); rt.setAttribute('y', ry); rt.setAttribute('text-anchor', 'middle');
        rt.setAttribute('font-size', '3.4'); rt.setAttribute('font-weight', '600');
        rt.setAttribute('fill', '#93c5fd'); rt.setAttribute('opacity', '0.55'); rt.textContent = nm;
        lblG.appendChild(rt);
      }
    }

    const g = $('mapPins'); g.textContent = '';
    const activeSt = users.find((u) => u.call === talker && Array.isArray(u.pos));
    for (const u of users) {
      if (!Array.isArray(u.pos)) continue;
      const [x, y] = xy(u.pos);
      if (activeSt && u !== activeSt) {
        const [ax, ay] = xy(activeSt.pos);
        const arc = document.createElementNS(NS, 'path');
        arc.setAttribute('d', `M${ax} ${ay} Q${(ax + x) / 2} ${Math.min(ay, y) - (isId ? 14 : 65)} ${x} ${y}`);
        arc.setAttribute('fill', 'none'); arc.setAttribute('stroke', '#fbbf24');
        arc.setAttribute('stroke-width', isId ? '0.85' : '2.5');
        arc.setAttribute('stroke-dasharray', isId ? '2.2 1.6' : '6 5');
        g.appendChild(arc);
      }
      const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y);
      c.setAttribute('r', u.call === talker ? (isId ? '4.8' : '17') : (isId ? '3.4' : '12'));
      c.setAttribute('fill', u.call === talker ? '#f59e0b' : '#38bdf8'); c.setAttribute('opacity', '.45');
      const d = document.createElementNS(NS, 'circle'); d.setAttribute('cx', x); d.setAttribute('cy', y);
      d.setAttribute('r', isId ? '1.5' : '5.5'); d.setAttribute('fill', '#f8fafc');
      const t = document.createElementNS(NS, 'text'); t.setAttribute('x', x); t.setAttribute('y', y - (isId ? 5.4 : 16));
      t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', isId ? '5.2' : '20');
      t.setAttribute('font-weight', '700'); t.setAttribute('fill', '#fef08a'); t.textContent = u.call;
      g.append(c, d, t);
    }
  }
  function renderRoster(kanal) {
    const box = $('rosterBox'); box.textContent = ''; let tot = 0;
    for (const ch of Object.keys(kanal).sort((a, b) => parseFloat(a) - parseFloat(b))) {
      const list = kanal[ch] || []; tot += list.length;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btns'; b.style.marginTop = '0'; b.style.textAlign = 'left'; b.style.padding = '8px 10px';
      b.textContent = `${ch} MHz · ${list.map((u) => u.call + (u.talk ? ' (TX)' : '')).join(', ')}`;
      b.addEventListener('click', () => {
        activeVfo().hz = parseHz(ch); send({ t: 'switch', ch, band: list[0]?.band || curBandLabel() });
        $('dlgQrv').close(); renderRig();
      });
      box.appendChild(b);
    }
    $('qrvTitle').textContent = `Stasiun QRV (${tot})`;
  }

  // Logbook + e-QSL Card PNG + Live Chat (PESAN)
  const LOG_KEY = 'qso_log_cf_v2';
  const loadLogs = () => { try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch { return []; } };
  const saveLogs = (list) => { try { localStorage.setItem(LOG_KEY, JSON.stringify(list)); } catch {} };
  const utcNowStamp = () => new Date().toISOString().replace('T', ' ').slice(0, 16) + 'Z';
  const fmtChatTime = (ts) => { const d = new Date(ts); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}Z`; };

  function updateChatBadge() {
    const lbl = unreadChat > 99 ? '99+' : String(unreadChat);
    ['chatBadge', 'chatTabBadge'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.textContent = lbl;
      el.classList.toggle('hidden', unreadChat <= 0);
    });
  }

  function renderChat() {
    $('chatChLbl').textContent = curCh();
    const box = $('chatList'); box.textContent = '';
    if (!chatMsgs.length) {
      const empty = document.createElement('div');
      empty.style.cssText = 'margin:auto;text-align:center;color:#94a3b8;font-size:12px;padding:18px';
      empty.textContent = joined ? 'Belum ada pesan di kanal ini. Sapa rekan Anda!' : 'Masuk (tekan ON) terlebih dahulu untuk mengirim pesan.';
      box.appendChild(empty);
      return;
    }
    chatMsgs.forEach((m) => {
      const mine = prefs.call && m.call === prefs.call;
      const item = document.createElement('div');
      item.className = 'chatmsg' + (mine ? ' me' : '');
      const meta = document.createElement('div');
      meta.className = 'chatmeta';
      const who = document.createElement('span');
      who.style.color = mine ? '#7dd3fc' : '#fcd34d';
      who.textContent = m.call || 'STASIUN';
      const tm = document.createElement('span');
      tm.className = 'mono'; tm.style.color = '#94a3b8';
      tm.textContent = fmtChatTime(m.ts || Date.now());
      meta.append(who, tm);
      const body = document.createElement('div');
      body.style.cssText = 'color:#f1f5f9;word-break:break-word';
      body.textContent = m.text || '';
      item.append(meta, body);
      box.appendChild(item);
    });
    box.scrollTop = box.scrollHeight;
  }

  function drawQslCard() {
    const cv = $('qslCanvas'); if (!cv) return;
    const c = cv.getContext('2d'), W = cv.width, H = cv.height;
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#071326'); bg.addColorStop(0.55, '#0d2240'); bg.addColorStop(1, '#08111f');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(56,189,248,0.08)'; c.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 0; y <= H; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.strokeStyle = 'rgba(251,191,36,0.75)'; c.lineWidth = 4; c.strokeRect(18, 18, W - 36, H - 36);
    c.strokeStyle = 'rgba(56,189,248,0.35)'; c.lineWidth = 1.5; c.strokeRect(30, 30, W - 60, H - 60);
    c.fillStyle = '#fbbf24'; c.font = '700 22px system-ui,sans-serif'; c.fillText('QSO.MY.ID · DIGITAL e-QSL CARD', 54, 78);
    c.fillStyle = '#94a3b8'; c.font = '600 15px monospace'; c.fillText('CONFIRMING 2-WAY DIGITAL HF VOICE QSO', 54, 104);
    c.fillStyle = '#38bdf8'; c.font = '700 18px monospace'; c.textAlign = 'right'; c.fillText('DE (FROM)', W - 54, 76);
    c.fillStyle = '#ffffff'; c.font = '800 38px monospace'; c.fillText(($('qslFrom').value.trim() || prefs.call || 'STASIUN').toUpperCase(), W - 54, 118);
    c.textAlign = 'left';
    c.fillStyle = 'rgba(251,191,36,0.85)'; c.font = '700 18px monospace'; c.fillText('TO STATION / CALLSIGN', 54, 184);
    c.fillStyle = '#fde68a'; c.font = '800 72px monospace'; c.fillText(($('qslTo').value.trim() || 'YC1XXX').toUpperCase(), 54, 256);
    c.fillStyle = 'rgba(6,16,32,0.86)'; c.fillRect(54, 294, W - 108, 152);
    c.strokeStyle = 'rgba(148,163,184,0.35)'; c.lineWidth = 1.5; c.strokeRect(54, 294, W - 108, 152);
    const cols = [
      ['DATE / TIME UTC', $('qslUtc').value.trim() || utcNowStamp(), 76, 336],
      ['FREQUENCY', `${$('qslFreq').value.trim() || curCh()} MHz`, 440, 336],
      ['MODE', ($('qslMode').value.trim() || MODES[activeVfo().mode]).toUpperCase(), 760, 336],
      ['RST SENT', $('qslRs').value.trim() || '59', 76, 408],
      ['RST RCVD', $('qslRr').value.trim() || '59', 440, 408],
      ['VERIFIED VIA', 'WSS 16kHz', 760, 408]
    ];
    cols.forEach(([lbl, val, x, y]) => {
      c.fillStyle = '#7dd3fc'; c.font = '700 14px monospace'; c.fillText(lbl, x, y);
      c.fillStyle = '#f8fafc'; c.font = '700 24px monospace'; c.fillText(val, x, y + 28);
    });
    c.fillStyle = '#cbd5e1'; c.font = '600 18px system-ui,sans-serif';
    c.fillText(`Remarks: ${$('qslNote').value.trim() || 'Terima kasih atas QSO — 73!'}`, 54, 496);
    c.fillStyle = '#94a3b8'; c.font = '500 14px system-ui,sans-serif';
    c.fillText('Aplikasi komunikasi, bukan aplikasi resmi ORARI', 54, H - 46);
    c.textAlign = 'right'; c.fillStyle = '#34d399'; c.font = '700 16px monospace'; c.fillText('73 DE QSO.MY.ID', W - 54, H - 46);
    c.textAlign = 'left';
  }

  function setLogTab(t) {
    activeLogTab = t;
    $('ltabLog').classList.toggle('on', t === 'log');
    $('ltabQsl').classList.toggle('on', t === 'qsl');
    $('ltabChat').classList.toggle('on', t === 'chat');
    $('paneLog').classList.toggle('hidden', t !== 'log');
    $('paneQsl').classList.toggle('hidden', t !== 'qsl');
    $('paneChat').classList.toggle('hidden', t !== 'chat');
    if (t === 'qsl') drawQslCard();
    if (t === 'chat') { unreadChat = 0; updateChatBadge(); renderChat(); }
  }

  function fillQslForm(data) {
    $('qslFrom').value = (data.from || prefs.call || '').toUpperCase();
    $('qslTo').value = (data.to || lastTalker || '').toUpperCase();
    $('qslFreq').value = data.freq || curCh();
    $('qslMode').value = data.mode || MODES[activeVfo().mode];
    $('qslUtc').value = data.utc || utcNowStamp();
    $('qslRs').value = data.rs || '59';
    $('qslRr').value = data.rr || '59';
    $('qslNote').value = data.note || 'Terima kasih atas QSO — 73!';
    drawQslCard();
  }

  function openLogModal(tab = 'log') {
    if (lastTalker && !$('logCall').value) $('logCall').value = lastTalker;
    if (!$('qslFrom').value) fillQslForm({});
    renderLogs();
    setLogTab(tab);
    if (!$('dlgLog').open) $('dlgLog').showModal();
  }

  const renderLogs = () => {
    const list = loadLogs(), box = $('logList'); box.textContent = '';
    if (!list.length) {
      const empty = document.createElement('div'); empty.style.cssText = 'text-align:center;color:#94a3b8;font-size:12px;padding:14px';
      empty.textContent = 'Belum ada catatan QSO tersimpan.'; box.appendChild(empty); return;
    }
    list.forEach((r, idx) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;border:1px solid #334155;border-radius:10px;padding:8px;font-size:11.5px;background:#09101d';
      const txt = document.createElement('div');
      txt.textContent = `${r.utc} · ${r.call} · ${r.freq} ${r.mode} (${r.rs}/${r.rr}) ${r.note || ''}`;
      const acts = document.createElement('div');
      acts.style.cssText = 'display:flex;gap:4px;flex-shrink:0';
      const qbtn = document.createElement('button');
      qbtn.type = 'button'; qbtn.className = 'sbtn'; qbtn.style.cssText = 'min-height:30px;padding:0 8px;color:#fde68a;border-color:rgba(251,191,36,.5)'; qbtn.textContent = 'QSL';
      qbtn.addEventListener('click', () => { fillQslForm({ to: r.call, freq: r.freq, mode: r.mode, utc: r.utc, rs: r.rs, rr: r.rr, note: r.note }); setLogTab('qsl'); });
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'sbtn'; del.style.cssText = 'min-height:30px;padding:0 8px;color:#fda4af'; del.textContent = 'Hapus';
      del.addEventListener('click', () => { const next = loadLogs(); next.splice(idx, 1); saveLogs(next); renderLogs(); });
      acts.append(qbtn, del);
      row.append(txt, acts); box.appendChild(row);
    });
  };

  // Wire buttons
  const openSet = () => { $('inCall').value = prefs.call; $('inCode').value = sessionCode; $('inFreq').value = curCh(); $('inBand').value = curBandLabel(); $('inLoc').checked = prefs.loc; if (!$('dlgSet').open) $('dlgSet').showModal(); };
  $('btnPwr').addEventListener('click', openSet);
  $('btnCloseSet').addEventListener('click', () => $('dlgSet').close());
  $('btnDisc').addEventListener('click', () => { want = false; ws?.close(); $('btnDisc').classList.add('hidden'); $('dlgSet').close(); });
  $('frmLogin').addEventListener('submit', (e) => {
    e.preventDefault();
    const ch = $('inFreq').value.replace(/,/g, '.').replace(/[^0-9.]/g, '');
    if (!ch) return toast('Isi frekuensi dengan angka.');
    prefs.call = $('inCall').value.trim().toUpperCase(); prefs.ch = ch; prefs.band = $('inBand').value.trim() || '40m LSB'; prefs.loc = $('inLoc').checked;
    sessionCode = $('inCode').value.trim(); vfoA.hz = parseHz(ch); active = 'A'; savePrefs();
    if (prefs.loc && navigator.geolocation) navigator.geolocation.getCurrentPosition((p) => { myPos = [Math.round(p.coords.latitude * 10) / 10, Math.round(p.coords.longitude * 10) / 10]; if (joined) send({ t: 'pos', pos: myPos }); }, () => {}, { timeout: 15000 });
    want = true; initAudio(); connect();
  });

  $('vfoACard').addEventListener('click', () => { active = 'A'; if (joined) send({ t: 'switch', ch: curCh(), band: curBandLabel() }); renderRig(); syncRxToActiveVfo(); });
  $('vfoBCard').addEventListener('click', () => { active = 'B'; if (joined) send({ t: 'switch', ch: curCh(), band: curBandLabel() }); renderRig(); syncRxToActiveVfo(); });
  $('boxA').addEventListener('click', () => { active = 'A'; if (joined) send({ t: 'switch', ch: curCh(), band: curBandLabel() }); renderRig(); syncRxToActiveVfo(); });
  $('boxB').addEventListener('click', () => { active = 'B'; if (joined) send({ t: 'switch', ch: curCh(), band: curBandLabel() }); renderRig(); syncRxToActiveVfo(); });
  $('btnModeA').addEventListener('click', (e) => { e.stopPropagation(); vfoA.mode = (vfoA.mode + 1) % MODES.length; if (joined && active === 'A') send({ t: 'switch', ch: curCh(), band: curBandLabel() }); renderRig(); });
  $('btnModeB').addEventListener('click', (e) => { e.stopPropagation(); vfoB.mode = (vfoB.mode + 1) % MODES.length; if (joined && active === 'B') send({ t: 'switch', ch: curCh(), band: curBandLabel() }); renderRig(); });
  $('ritTxt').addEventListener('click', (e) => { e.stopPropagation(); ritKhz = ritKhz >= 2 ? -2 : Math.round((ritKhz + 0.5) * 10) / 10; renderRig(); });
  $('btnFilA').addEventListener('click', (e) => { e.stopPropagation(); vfoA.fil = (vfoA.fil + 1) % FILS.length; renderRig(); });
  $('btnStep').addEventListener('click', (e) => { e.stopPropagation(); stepIdx = (stepIdx + 1) % STEPS.length; renderRig(); });
  $('btnSpan').addEventListener('click', () => { spanIdx = (spanIdx + 1) % SPANS.length; renderRig(); });
  $('btnHold').addEventListener('click', () => { hold = !hold; renderRig(); });
  $('btnFix').addEventListener('click', () => { fix = !fix; renderRig(); });
  $('btnAB').addEventListener('click', () => { dual = false; renderRig(); });
  $('btnDual').addEventListener('click', () => { dual = true; renderRig(); });

  const setTab = (t) => {
    $('tabAudio').classList.toggle('on', t === 'audio'); $('tabPot').classList.toggle('on', t === 'pot'); $('tabDsp').classList.toggle('on', t === 'dsp');
    $('paneAudio').classList.toggle('hidden', t !== 'audio'); $('panePot').classList.toggle('hidden', t !== 'pot'); $('paneDsp').classList.toggle('hidden', t !== 'dsp');
  };
  $('tabAudio').addEventListener('click', () => setTab('audio'));
  $('tabPot').addEventListener('click', () => setTab('pot'));
  $('tabDsp').addEventListener('click', () => setTab('dsp'));

  $('rngAf').addEventListener('input', (e) => { afGain = e.target.value / 100; $('lblAf').textContent = `${e.target.value}%`; applyGains(); });
  $('rngMic').addEventListener('input', (e) => { micGain = e.target.value / 100; $('lblMic').textContent = `${e.target.value}%`; applyGains(); });
  $('rngSq').addEventListener('input', (e) => { squelch = e.target.value / 100; $('lblSq').textContent = `${e.target.value}%`; });
  $('rngMon').addEventListener('input', (e) => { moniLvl = e.target.value / 100; $('lblMon').textContent = `${e.target.value}%`; applyGains(); });

  $('btnSpk').addEventListener('click', () => { spkOff = !spkOff; applyGains(); $('btnSpk').textContent = spkOff ? 'SPK OFF' : 'SPK'; $('btnSpk').classList.toggle('off', spkOff); });
  $('btnMic').addEventListener('click', () => { micOff = !micOff; if (micOff) stopTx(false); applyGains(); $('btnMic').textContent = micOff ? 'MIC OFF' : 'MIC ON'; $('btnMic').className = 'abtn ' + (micOff ? 'off' : 'mic'); });
  $('btnMoni').addEventListener('click', () => { moniOn = !moniOn; applyGains(); $('btnMoni').classList.toggle('mon', moniOn); });

  const ptt = $('ptt');
  ptt.addEventListener('pointerdown', (e) => { e.preventDefault(); if (locked) return stopTx(); try { ptt.setPointerCapture(e.pointerId); } catch {} startTx(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => ptt.addEventListener(n, () => { if (!locked) stopTx(); }));
  $('btnLock').addEventListener('click', () => { if (!joined) return openSet(); if (locked || tx) stopTx(); else { locked = true; startTx(); } });
  const openQrv = () => { if (joined) send({ t: 'list' }); renderMap(); $('dlgQrv').showModal(); };
  $('btnMapId').addEventListener('click', () => { mapScope = 'id'; renderMap(); });
  $('btnMapWorld').addEventListener('click', () => { mapScope = 'world'; renderMap(); });
  $('btnQrv').addEventListener('click', openQrv); $('btnQrvTop').addEventListener('click', openQrv); $('btnCloseQrv').addEventListener('click', () => $('dlgQrv').close());
  $('btnLog').addEventListener('click', () => openLogModal('log'));
  $('btnChatTop').addEventListener('click', () => openLogModal('chat'));
  $('ltabLog').addEventListener('click', () => setLogTab('log'));
  $('ltabQsl').addEventListener('click', () => setLogTab('qsl'));
  $('ltabChat').addEventListener('click', () => setLogTab('chat'));
  $('btnCloseLog').addEventListener('click', () => $('dlgLog').close());
  ['qslFrom', 'qslTo', 'qslFreq', 'qslMode', 'qslUtc', 'qslRs', 'qslRr', 'qslNote'].forEach((id) => {
    $(id).addEventListener('input', drawQslCard);
  });
  $('btnQslDl').addEventListener('click', () => {
    drawQslCard();
    const to = ($('qslTo').value.trim() || 'QSO').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const a = document.createElement('a');
    a.href = $('qslCanvas').toDataURL('image/png');
    a.download = `eQSL-${to}-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
    toast('Kartu e-QSL berhasil diunduh.');
  });
  $('frmChat').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!joined) return toast('Masuk (tekan ON) terlebih dahulu untuk mengirim pesan.');
    const text = $('chatInput').value.trim();
    if (!text) return;
    send({ t: 'chat', text });
    $('chatInput').value = '';
  });
  $('btnLogCsv').addEventListener('click', () => {
    const list = loadLogs(); if (!list.length) return toast('Logbook masih kosong.');
    const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
    const csv = 'UTC,Callsign,Freq_MHz,Mode,RST_S,RST_R,Notes\n' + list.map((r) => [r.utc, r.call, r.freq, r.mode, r.rs, r.rr, r.note].map(esc).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `qso-logbook-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url);
  });
  $('frmLog').addEventListener('submit', (e) => {
    e.preventDefault();
    const list = loadLogs();
    list.unshift({ utc: utcNowStamp(), call: $('logCall').value.trim().toUpperCase(), freq: curCh(), mode: MODES[activeVfo().mode], rs: $('logRstS').value, rr: $('logRstR').value, note: $('logNote').value });
    saveLogs(list);
    $('logCall').value = ''; $('logNote').value = ''; renderLogs(); toast('QSO disimpan.');
  });

  // Rotary Dial
  let dialDeg = 0, drag = false, lastA = 0, acc = 0;
  const stepTune = (dir) => {
    if (dspOn.KEYLCK) return;
    const v = activeVfo(); v.hz = Math.max(1e6, Math.min(3e7, v.hz + dir * STEPS[stepIdx]));
    dialDeg += dir * 20; $('knobIn').style.transform = `rotate(${dialDeg}deg)`;
    if (joined) send({ t: 'switch', ch: curCh(), band: curBandLabel() });
    renderRig();
  };
  $('dialMinus').addEventListener('click', () => stepTune(-1));
  $('dialPlus').addEventListener('click', () => stepTune(1));
  $('btnSwap').addEventListener('click', () => { active = active === 'A' ? 'B' : 'A'; if (joined) send({ t: 'switch', ch: curCh(), band: curBandLabel() }); renderRig(); syncRxToActiveVfo(); });
  $('btnEq').addEventListener('click', () => { if (active === 'A') Object.assign(vfoB, vfoA); else Object.assign(vfoA, vfoB); renderRig(); toast('VFO disamakan.'); });
  const angOf = (x, y) => { const r = $('knob').getBoundingClientRect(); return Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2)) * 180 / Math.PI; };
  $('knob').addEventListener('pointerdown', (e) => { e.preventDefault(); try { $('knob').setPointerCapture(e.pointerId); } catch {} drag = true; lastA = angOf(e.clientX, e.clientY); acc = 0; });
  $('knob').addEventListener('pointermove', (e) => { if (!drag) return; const c = angOf(e.clientX, e.clientY); let d = c - lastA; if (d > 180) d -= 360; if (d < -180) d += 360; lastA = c; acc += d; while (acc >= 22) { acc -= 22; stepTune(1); } while (acc <= -22) { acc += 22; stepTune(-1); } });
  $('knob').addEventListener('pointerup', () => { drag = false; });

  window.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || e.repeat) return; if (e.code === 'Space') { e.preventDefault(); if (locked) stopTx(); else startTx(); } });
  window.addEventListener('keyup', (e) => { if (e.target.tagName === 'INPUT') return; if (e.code === 'Space' && !locked) stopTx(); });

  // Live World Amateur Radio Hub (/api/live-activity -> DXSummit/HamQTH + POTA + SOTA + NOAA + KC2G + HTTPS OpenWebRX+)
  const DX_BANDS = ['ALL', '160m', '80m', '40m', '30m', '20m', '17m', '15m', '12m', '10m'];
  const HUB_BAND_ORDER = ['160m', '80m', '40m', '30m', '20m', '17m', '15m', '12m', '10m'];
  const RX_NODES = [
    { id: 'au-vk4dl', region: 'AU', label: 'VK4DL/SDR2', country: 'Australia', bands: '160m–10m', note: '13 profil HF amatir lengkap (Queensland, Australia)', url: 'https://sdr2.vk4dl.com/' },
    { id: 'us-w6mfb', region: 'US', label: 'W6MFB', country: 'Amerika', bands: '160m–10m', note: '16 profil HF lengkap + broadcast SW (California, AS)', url: 'https://fullerton.w6mfb.com/' },
    { id: 'vn-vietanh', region: 'VN', label: 'Vietanh SDR', country: 'Vietnam', bands: '160m–10m', note: '13 profil HF + marine (Hanoi, Vietnam)', url: 'https://sdr.maytinhvietanh.id.vn/' },
    { id: 'id-bandung', region: 'ID', label: 'YD1GGQ', country: 'Indonesia', bands: '1–30 MHz', note: '28 profil 1–30 MHz (Bandung; antena HF sedang disempurnakan)', url: 'https://yd1ggq.my.id/' },
    { id: 'si-s52mp', region: 'SI', label: 'S52MP', country: 'Slovenia', bands: '20m & 10m', note: 'OpenWebRX+ Eropa Tengah (14 MHz & 28 MHz)', url: 'https://sdr.v4.si/' },
    { id: 'ch-hb9heh', region: 'CH', label: 'HB9HEH', country: 'Swiss', bands: '10m', note: 'OpenWebRX+ Hasenberg 700m (26.5–28.9 MHz)', url: 'https://hasenberg01.openwebrx.ch/' }
  ];
  const RX_MAP_URL = 'https://www.receiverbook.de/map';
  let liveData = null, dxTab = 'dx', dxBand = 'ALL', dxOnlyId = false;
  let hubTab = 'rx', hubSrc = 'ALL', hubBand = 'ALL', hubOnlyId = false;
  let hubPropMap = 'muf', hubWebSite = 'psk', hubFrameLoadedUrl = '';
  let rxNodeId = 'au-vk4dl', rxAllMap = false, rxFreqHz = activeVfo().hz, rxMode = MODES[activeVfo().mode], rxFrameUrl = '';

  function syncRxToActiveVfo() {
    const v = activeVfo();
    rxAllMap = false;
    rxFreqHz = v.hz;
    rxMode = MODES[v.mode];
    if (hubTab === 'rx') updateHubRx(true);
    else renderRxNodes();
  }

  function normRxMode(mode, hz) {
    const m = String(mode || '').toUpperCase();
    if (m === 'CW') return 'cw';
    if (m === 'AM') return 'am';
    if (m === 'FM' || m === 'NFM') return 'nfm';
    if (m === 'LSB') return 'lsb';
    if (m === 'USB' || m === 'FT8' || m === 'FT4' || m === 'RTTY' || m === 'PSK' || m === 'DIGI') return 'usb';
    return hz < 10000000 ? 'lsb' : 'usb';
  }

  function buildOpenWebRxUrl(baseUrl, hz, mode) {
    const b = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
    return `${b}#freq=${Math.round(hz)},mod=${normRxMode(mode, hz)}`;
  }

  function buildTwenteUrl(freqKhz, mode) {
    const m = String(mode || '').toUpperCase();
    const sm = m === 'CW' ? 'cw' : m === 'AM' ? 'am' : m === 'FM' ? 'fm' : freqKhz < 10000 ? 'lsb' : 'usb';
    return `http://websdr.ewi.utwente.nl:8901/?tune=${Number(freqKhz).toFixed(1)}${sm}`;
  }

  function renderRxNodes() {
    const wrap = $('wRxNodes'); wrap.textContent = '';
    RX_NODES.forEach((n) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sbtn' + (!rxAllMap && rxNodeId === n.id ? ' on' : '');
      btn.style.cssText = 'min-height:28px;padding:0 8px;font-size:10.5px;display:inline-flex;align-items:center;gap:4px';
      btn.title = n.note;
      const lbl = document.createElement('span');
      lbl.textContent = `${n.region} · ${n.label}`;
      const bd = document.createElement('span');
      bd.className = 'mono';
      bd.style.cssText = 'font-size:9px;opacity:.75';
      bd.textContent = n.bands;
      btn.append(lbl, bd);
      btn.addEventListener('click', () => {
        rxAllMap = false; rxNodeId = n.id; updateHubRx(true);
      });
      wrap.appendChild(btn);
    });
    const mapBtn = document.createElement('button');
    mapBtn.type = 'button';
    mapBtn.className = 'sbtn' + (rxAllMap ? ' on' : '');
    mapBtn.style.cssText = 'min-height:28px;padding:0 8px;font-size:10.5px;color:#7dd3fc';
    mapBtn.textContent = 'Peta Semua SDR';
    mapBtn.addEventListener('click', () => { rxAllMap = true; updateHubRx(true); });
    wrap.appendChild(mapBtn);
  }

  function updateHubRx(forceReload) {
    renderRxNodes();
    const v = activeVfo();
    const curMode = MODES[v.mode];
    $('wRxTuneVfo').textContent = `Tune ke ${curCh()} ${curMode}`;
    $('wRxTuneVfo').classList.toggle('hidden', rxAllMap);
    $('wRxTwente').href = buildTwenteUrl(v.hz / 1000, curMode);
    const node = RX_NODES.find((n) => n.id === rxNodeId) || RX_NODES[0];
    const targetUrl = rxAllMap ? RX_MAP_URL : buildOpenWebRxUrl(node.url, rxFreqHz, rxMode);
    $('wRxExt').href = targetUrl;
    $('wRxTitle').textContent = rxAllMap ? 'Direktori Peta SDR Seluruh Dunia' : `${node.label} — ${node.country}`;
    $('wRxSub').textContent = rxAllMap
      ? 'Pilih titik di peta untuk mencari stasiun RX HTTPS lain di seluruh dunia.'
      : `${node.note} · Target: ${(rxFreqHz / 1e6).toFixed(3)} MHz (${rxMode})`;
    if (hubTab === 'rx' && (forceReload || rxFrameUrl !== targetUrl)) {
      rxFrameUrl = targetUrl;
      $('wRxFrame').src = 'about:blank';
      setTimeout(() => { $('wRxFrame').src = targetUrl; }, 40);
    }
  }

  function getPskUrl() {
    const clean = (prefs.call || '').trim().toUpperCase();
    return clean
      ? `https://pskreporter.info/pskmap.html?preset&callsign=${encodeURIComponent(clean)}&timerange=3600&hideunactive=1`
      : 'https://pskreporter.info/pskmap.html';
  }

  function tuneSpotToVfo(s, closeModal) {
    const v = activeVfo();
    v.hz = parseHz(s.freqMhz);
    const targetMode = s.mode === 'CW' ? 'CW' : s.mode === 'AM' ? 'AM' : s.mode === 'LSB' ? 'LSB' : s.freqKhz < 10000 && s.mode === 'SSB' ? 'LSB' : 'USB';
    v.mode = Math.max(0, MODES.indexOf(targetMode));
    if (joined) send({ t: 'switch', ch: curCh(), band: curBandLabel() });
    renderRig();
    if (closeModal && $('dlgDx').open) $('dlgDx').close();
    toast(`VFO disetel ke ${s.freqMhz} MHz (${MODES[v.mode]})`);
  }

  function listenSpotInside(s, closeModal) {
    tuneSpotToVfo(s, closeModal);
    rxAllMap = false;
    rxFreqHz = Math.round(Number(s.freqKhz) * 1000);
    rxMode = s.mode || 'USB';
    setHubTab('rx', true);
  }

  function createSpotCard(s, closeModal) {
    const card = document.createElement('div');
    card.className = 'dxcard' + (s.isIndonesia ? ' id' : '');
    const left = document.createElement('div'); left.style.minWidth = '0';
    const top = document.createElement('div');
    top.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:baseline';
    const call = document.createElement('b'); call.className = 'mono'; call.style.cssText = 'color:#fcd34d;font-size:13.5px'; call.textContent = s.dxCall;
    const meta = document.createElement('span'); meta.className = 'mono'; meta.style.cssText = 'font-size:10.5px;color:#94a3b8';
    meta.textContent = (s.sourceTag || 'DX') + (s.isIndonesia ? ' · ID' : '') + (s.ref ? ` · ${s.ref}` : '');
    const tm = document.createElement('span'); tm.className = 'mono'; tm.style.cssText = 'font-size:10px;color:#64748b'; tm.textContent = s.timeUtc || '';
    top.append(call, meta, tm);
    const mid = document.createElement('div'); mid.style.cssText = 'font-size:11.5px;color:#cbd5e1;margin-top:3px';
    const fr = document.createElement('b'); fr.className = 'mono'; fr.style.color = '#fff'; fr.textContent = `${s.freqMhz} MHz `;
    const bm = document.createElement('span'); bm.style.color = '#7dd3fc'; bm.textContent = `${s.band} · ${s.mode}`;
    mid.append(fr, bm, s.country ? document.createTextNode(` · ${s.country}`) : document.createTextNode(''));
    left.append(top, mid);
    if (s.info || s.deCall) {
      const inf = document.createElement('div'); inf.style.cssText = 'font-size:10.5px;color:#94a3b8;margin-top:2px;word-break:break-word';
      inf.textContent = `${s.info ? s.info + ' · ' : ''}de ${s.deCall || ''}`;
      left.appendChild(inf);
    }
    const right = document.createElement('div'); right.style.cssText = 'display:grid;gap:4px;flex-shrink:0';
    const rxLive = document.createElement('button'); rxLive.type = 'button'; rxLive.className = 'sbtn'; rxLive.style.cssText = 'min-height:28px;padding:0 9px;font-size:10.5px;color:#6ee7b7;border-color:rgba(52,211,153,.55);background:rgba(6,78,59,.35)'; rxLive.textContent = 'RX Live';
    rxLive.addEventListener('click', () => listenSpotInside(s, closeModal));
    const subRow = document.createElement('div'); subRow.style.cssText = 'display:flex;gap:4px';
    const tune = document.createElement('button'); tune.type = 'button'; tune.className = 'sbtn'; tune.style.cssText = 'min-height:24px;padding:0 7px;font-size:10px;color:#7dd3fc'; tune.textContent = 'VFO';
    tune.addEventListener('click', () => tuneSpotToVfo(s, closeModal));
    const sdr = document.createElement('a');
    sdr.href = buildTwenteUrl(s.freqKhz, s.mode);
    sdr.target = '_blank'; sdr.rel = 'noopener noreferrer';
    sdr.className = 'sbtn'; sdr.style.cssText = 'min-height:24px;padding:0 6px;font-size:10px;color:#cbd5e1;text-decoration:none;display:flex;align-items:center;justify-content:center';
    sdr.textContent = 'Twente ↗';
    subRow.append(tune, sdr);
    right.append(rxLive, subRow);
    card.append(left, right);
    return card;
  }

  function hubSourceSpots() {
    if (!liveData) return [];
    if (hubSrc === 'DX') return liveData.dx || [];
    if (hubSrc === 'POTA') return liveData.pota || [];
    if (hubSrc === 'SOTA') return liveData.sota || [];
    const mixed = [];
    const dx = liveData.dx || [], pota = liveData.pota || [], sota = liveData.sota || [];
    const maxLen = Math.max(dx.length, pota.length, sota.length, 0);
    for (let i = 0; i < maxLen; i++) {
      if (dx[i]) mixed.push(dx[i]);
      if (pota[i]) mixed.push(pota[i]);
      if (sota[i]) mixed.push(sota[i]);
    }
    return mixed;
  }

  function renderHubBandBars(srcList) {
    const counts = {};
    HUB_BAND_ORDER.forEach((b) => { counts[b] = 0; });
    srcList.forEach((s) => { if (counts[s.band] !== undefined) counts[s.band] += 1; });
    const maxCnt = Math.max(1, ...Object.values(counts));
    const wrap = $('wBandBars'); wrap.textContent = '';
    $('wBandReset').classList.toggle('hidden', hubBand === 'ALL');
    HUB_BAND_ORDER.forEach((band) => {
      const cnt = counts[band] || 0;
      const pct = cnt ? Math.max(18, Math.round((cnt / maxCnt) * 100)) : 4;
      const active = hubBand === band;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wbar' + (active ? ' on' : '');
      const track = document.createElement('div'); track.className = 'wbar-track';
      const fill = document.createElement('div'); fill.className = 'wbar-fill';
      fill.style.height = `${pct}%`;
      fill.style.background = cnt === 0 ? '#1e293b' : active ? '#38bdf8' : cnt >= maxCnt * 0.6 ? 'rgba(52,211,153,.8)' : 'rgba(56,189,248,.6)';
      track.appendChild(fill);
      const lbl = document.createElement('span'); lbl.className = 'mono'; lbl.style.cssText = 'font-size:9.5px;font-weight:700;line-height:1'; lbl.textContent = band.replace('m', '');
      const num = document.createElement('span'); num.className = 'mono'; num.style.cssText = 'font-size:9px;color:#64748b;line-height:1'; num.textContent = String(cnt);
      btn.append(track, lbl, num);
      btn.addEventListener('click', () => { hubBand = active ? 'ALL' : band; renderWorldHub(); });
      wrap.appendChild(btn);
    });
  }

  function renderWorldHub() {
    if (!liveData) return;
    $('wTotal').textContent = `${liveData.counts.total} stasiun aktif`;
    const d = liveData.updatedAt ? new Date(liveData.updatedAt) : new Date();
    const ts = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}Z`;
    $('wMeta').textContent = `${liveData.dxSource || 'DXSummit.fi'} · POTA · SOTA · OpenWebRX+ · Update ${ts}`;
    const sol = liveData.solar || {};
    const parts = [];
    if (sol.sfi !== null && sol.sfi !== undefined) parts.push(`SFI ${sol.sfi}`);
    if (sol.kp !== null && sol.kp !== undefined) parts.push(`Kp ${sol.kp}`);
    if (sol.condition && sol.condition !== 'UNKNOWN') parts.push(sol.condition);
    $('wSolar').textContent = parts.length ? parts.join(' · ') : 'NOAA: —';
    $('wSolar').style.color = sol.condition === 'BAIK' ? '#6ee7b7' : sol.condition === 'TERGANGGU' ? '#fda4af' : '#fde68a';
    $('wSfiVal').textContent = sol.sfi ?? '—';
    $('wKpVal').textContent = sol.kp ?? '—';
    $('wCondVal').textContent = sol.condition && sol.condition !== 'UNKNOWN' ? sol.condition : '—';
    $('wCondVal').style.color = sol.condition === 'BAIK' ? '#6ee7b7' : sol.condition === 'TERGANGGU' ? '#fda4af' : '#fde68a';

    $('wTabSpots').textContent = `On Air (${liveData.counts.total})`;
    $('wSrcAll').textContent = `Semua ${liveData.counts.total}`;
    $('wSrcDx').textContent = `DX ${liveData.counts.dx}`;
    $('wSrcPota').textContent = `POTA ${liveData.counts.pota}`;
    $('wSrcSota').textContent = `SOTA ${liveData.counts.sota}`;
    $('wSrcAll').classList.toggle('on', hubSrc === 'ALL');
    $('wSrcDx').classList.toggle('on', hubSrc === 'DX');
    $('wSrcPota').classList.toggle('on', hubSrc === 'POTA');
    $('wSrcSota').classList.toggle('on', hubSrc === 'SOTA');

    const src = hubSourceSpots();
    renderHubBandBars(src);
    const idTotal = src.filter((s) => s.isIndonesia).length;
    $('wBtnId').textContent = `ID (${idTotal})`;
    $('wBtnId').classList.toggle('on', hubOnlyId);

    const q = $('wSearch').value.trim().toUpperCase();
    const list = src.filter((s) => {
      if (hubOnlyId && !s.isIndonesia) return false;
      if (hubBand !== 'ALL' && s.band !== hubBand) return false;
      if (q && !(s.dxCall.includes(q) || (s.deCall || '').includes(q) || (s.country || '').toUpperCase().includes(q) || (s.ref || '').toUpperCase().includes(q) || (s.info || '').toUpperCase().includes(q) || s.freqMhz.includes(q))) return false;
      return true;
    });

    const box = $('wList'); box.textContent = '';
    if (!list.length) {
      const em = document.createElement('div');
      em.style.cssText = 'text-align:center;color:#94a3b8;font-size:12px;padding:28px 12px;border:1px solid #1e293b;border-radius:10px;background:#080f1c';
      em.textContent = q ? `Belum ada stasiun untuk "${q}".` : 'Tidak ada spot yang cocok dengan filter ini.';
      box.appendChild(em);
      return;
    }
    list.slice(0, 60).forEach((s) => box.appendChild(createSpotCard(s, false)));
  }

  function updateHubProp() {
    const url = hubPropMap === 'muf'
      ? 'https://prop.kc2g.com/renders/current/mufd-normal-now.svg'
      : 'https://services.swpc.noaa.gov/images/animations/d-rap/global/latest.png';
    $('wPropMuf').classList.toggle('on', hubPropMap === 'muf');
    $('wPropDrap').classList.toggle('on', hubPropMap === 'drap');
    $('wPropLink').href = url;
    $('wPropFbLink').href = url;
    $('wPropFallback').classList.add('hidden');
    $('wPropImg').classList.remove('hidden');
    $('wPropImg').src = url;
    $('wPropImg').alt = hubPropMap === 'muf'
      ? 'Peta MUF propagasi HF dunia langsung dari KC2G'
      : 'Peta penyerapan sinyal HF D-RAP global langsung dari NOAA';
  }

  function updateHubWeb() {
    const map = {
      psk: { url: getPskUrl(), note: 'Peta propagasi langsung FT8 / CW / WSPR seluruh dunia. Jika kosong karena aturan browser, klik Buka Tab Baru.' },
      dxsummit: { url: 'https://www.dxsummit.fi/', note: 'Halaman live DX Cluster dunia. Jika kosong karena aturan browser, klik Buka Tab Baru.' },
      dxheat: { url: 'https://dxheat.com/', note: 'Tabel aktivitas HF & propagasi dunia. Jika kosong karena aturan browser, klik Buka Tab Baru.' }
    };
    const sel = map[hubWebSite] || map.psk;
    $('wWebPsk').classList.toggle('on', hubWebSite === 'psk');
    $('wWebDxSum').classList.toggle('on', hubWebSite === 'dxsummit');
    $('wWebDxHeat').classList.toggle('on', hubWebSite === 'dxheat');
    $('wWebExt').href = sel.url;
    $('wWebNote').textContent = sel.note;
    if (hubTab === 'web' && hubFrameLoadedUrl !== sel.url) {
      $('wWebFrame').src = sel.url;
      hubFrameLoadedUrl = sel.url;
    }
  }

  function setHubTab(t, forceRxReload) {
    hubTab = t;
    $('wTabSpots').className = 'wtab' + (t === 'spots' ? ' on' : '');
    $('wTabRx').className = 'wtab' + (t === 'rx' ? ' on em' : '');
    $('wTabProp').className = 'wtab' + (t === 'prop' ? ' on amb' : '');
    $('wTabWeb').className = 'wtab' + (t === 'web' ? ' on ind' : '');
    $('wPaneSpots').classList.toggle('hidden', t !== 'spots');
    $('wPaneRx').classList.toggle('hidden', t !== 'rx');
    $('wPaneProp').classList.toggle('hidden', t !== 'prop');
    $('wPaneWeb').classList.toggle('hidden', t !== 'web');
    if (t === 'rx') updateHubRx(Boolean(forceRxReload));
    if (t === 'web') updateHubWeb();
  }

  function renderDxBands() {
    const wrap = $('dxBands'); wrap.textContent = '';
    DX_BANDS.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'sbtn' + (dxBand === b ? ' on' : '');
      btn.style.cssText = 'min-height:26px;padding:0 7px;font-size:10.5px';
      btn.textContent = b === 'ALL' ? 'SEMUA' : b;
      btn.addEventListener('click', () => { dxBand = b; renderDxBands(); renderDxList(); });
      wrap.appendChild(btn);
    });
  }

  function currentTabSpots() {
    if (!liveData) return [];
    if (dxTab === 'pota') return liveData.pota || [];
    if (dxTab === 'sota') return liveData.sota || [];
    return liveData.dx || [];
  }

  function renderDxList() {
    const src = currentTabSpots();
    const idTotal = src.filter((s) => s.isIndonesia).length;
    $('btnDxId').textContent = `ID (${idTotal})`;
    const box = $('dxList'); box.textContent = '';
    const q = $('dxSearch').value.trim().toUpperCase();
    const list = src.filter((s) => {
      if (dxOnlyId && !s.isIndonesia) return false;
      if (dxBand !== 'ALL' && s.band !== dxBand) return false;
      if (q && !(s.dxCall.includes(q) || (s.deCall || '').includes(q) || (s.country || '').toUpperCase().includes(q) || (s.ref || '').toUpperCase().includes(q) || (s.info || '').toUpperCase().includes(q) || s.freqMhz.includes(q))) return false;
      return true;
    });
    if (!list.length) {
      const em = document.createElement('div');
      em.style.cssText = 'text-align:center;color:#94a3b8;font-size:12px;padding:24px';
      em.textContent = q ? `Belum ada laporan untuk "${q}" di tab ini.` : 'Tidak ada spot sesuai filter.';
      box.appendChild(em); return;
    }
    list.forEach((s) => box.appendChild(createSpotCard(s, true)));
  }

  async function loadLiveActivity() {
    try {
      const r = await fetch('/api/live-activity', { cache: 'no-store' });
      const data = await r.json();
      if (!r.ok || !data.ok) throw new Error('Feed dunia tidak merespons');
      liveData = data;
      const d = data.updatedAt ? new Date(data.updatedAt) : new Date();
      const ts = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}Z`;
      $('dxMeta').textContent = `${data.dxSource || 'DXSummit.fi'} · POTA · SOTA · Update ${ts}`;
      $('dtabDx').textContent = `DX (${data.counts.dx})`;
      $('dtabPota').textContent = `POTA (${data.counts.pota})`;
      $('dtabSota').textContent = `SOTA (${data.counts.sota})`;
      renderWorldHub();
      if ($('dlgDx').open && dxTab !== 'listen') renderDxList();
    } catch {
      $('wTotal').textContent = 'Offline';
      $('dxMeta').textContent = 'Gagal memuat data aktivitas dunia.';
    }
  }

  const setDxTab = (t) => {
    dxTab = t;
    $('dtabDx').classList.toggle('on', t === 'dx');
    $('dtabPota').classList.toggle('on', t === 'pota');
    $('dtabSota').classList.toggle('on', t === 'sota');
    $('dtabListen').classList.toggle('on', t === 'listen');
    $('paneDxSpots').classList.toggle('hidden', t === 'listen');
    $('paneDxListen').classList.toggle('hidden', t !== 'listen');
    if (t !== 'listen') renderDxList();
  };

  function openDxModal(tab = 'dx') {
    const clean = (prefs.call || '').trim().toUpperCase();
    $('dxPskLink').href = getPskUrl();
    $('btnDxMe').textContent = clean ? `CARI ${clean}` : 'CARI SAYA';
    renderDxBands(); setDxTab(tab);
    if (!$('dlgDx').open) $('dlgDx').showModal();
    loadLiveActivity();
  }

  $('wPropImg').addEventListener('error', () => {
    $('wPropImg').classList.add('hidden');
    $('wPropFallback').classList.remove('hidden');
  });
  $('wTabSpots').addEventListener('click', () => setHubTab('spots'));
  $('wTabRx').addEventListener('click', () => setHubTab('rx'));
  $('wTabProp').addEventListener('click', () => setHubTab('prop'));
  $('wTabWeb').addEventListener('click', () => setHubTab('web'));
  $('wRxTuneVfo').addEventListener('click', () => {
    const v = activeVfo();
    rxAllMap = false; rxFreqHz = v.hz; rxMode = MODES[v.mode];
    updateHubRx(true);
  });
  $('wSrcAll').addEventListener('click', () => { hubSrc = 'ALL'; renderWorldHub(); });
  $('wSrcDx').addEventListener('click', () => { hubSrc = 'DX'; renderWorldHub(); });
  $('wSrcPota').addEventListener('click', () => { hubSrc = 'POTA'; renderWorldHub(); });
  $('wSrcSota').addEventListener('click', () => { hubSrc = 'SOTA'; renderWorldHub(); });
  $('wBandReset').addEventListener('click', () => { hubBand = 'ALL'; renderWorldHub(); });
  $('wSearch').addEventListener('input', renderWorldHub);
  $('wBtnId').addEventListener('click', () => { hubOnlyId = !hubOnlyId; renderWorldHub(); });
  $('wBtnRefresh').addEventListener('click', loadLiveActivity);
  $('wBtnFull').addEventListener('click', () => openDxModal('dx'));
  $('wPropMuf').addEventListener('click', () => { hubPropMap = 'muf'; updateHubProp(); });
  $('wPropDrap').addEventListener('click', () => { hubPropMap = 'drap'; updateHubProp(); });
  $('wWebPsk').addEventListener('click', () => { hubWebSite = 'psk'; updateHubWeb(); });
  $('wWebDxSum').addEventListener('click', () => { hubWebSite = 'dxsummit'; updateHubWeb(); });
  $('wWebDxHeat').addEventListener('click', () => { hubWebSite = 'dxheat'; updateHubWeb(); });

  $('btnDxTop').addEventListener('click', () => openDxModal('dx'));
  $('btnCloseDx').addEventListener('click', () => $('dlgDx').close());
  $('btnDxRefresh').addEventListener('click', loadLiveActivity);
  $('dtabDx').addEventListener('click', () => setDxTab('dx'));
  $('dtabPota').addEventListener('click', () => setDxTab('pota'));
  $('dtabSota').addEventListener('click', () => setDxTab('sota'));
  $('dtabListen').addEventListener('click', () => setDxTab('listen'));
  $('dxSearch').addEventListener('input', renderDxList);
  $('btnDxId').addEventListener('click', () => { dxOnlyId = !dxOnlyId; $('btnDxId').classList.toggle('on', dxOnlyId); renderDxList(); });
  $('btnDxMe').addEventListener('click', () => {
    const clean = (prefs.call || '').trim().toUpperCase();
    if (!clean) return toast('Masukkan callsign dulu.');
    dxOnlyId = false; $('btnDxId').classList.remove('on'); dxBand = 'ALL'; renderDxBands();
    $('dxSearch').value = $('dxSearch').value.toUpperCase() === clean ? '' : clean; renderDxList();
  });

  renderBands(); renderDsp(); renderRig();
  setHubTab('rx', true);
  loadLiveActivity();
  setInterval(loadLiveActivity, 45000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
