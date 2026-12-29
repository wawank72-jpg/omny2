import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Download,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  X
} from 'lucide-react';
import { ChatMessage } from '../lib/wsClient';

interface LogEntry {
  id: string;
  utc: string;
  call: string;
  freq: string;
  mode: string;
  rstSent: string;
  rstRcvd: string;
  notes: string;
}

export type LogModalTab = 'log' | 'qsl' | 'chat';

interface LogbookModalProps {
  open: boolean;
  initialTab: LogModalTab;
  myCall: string;
  currentFreq: string;
  currentMode: string;
  joined: boolean;
  suggestedCall?: string;
  chatMessages: ChatMessage[];
  onSendChat: (text: string) => void;
  onTabViewed: (tab: LogModalTab) => void;
  onClose: () => void;
}

const LOG_KEY = 'qso_logbook_entries_v1';

function utcStamp() {
  return new Date().toISOString().replace('T', ' ').slice(0, 16) + 'Z';
}

function formatChatTime(ts: number) {
  const d = new Date(ts);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}Z`;
}

function drawQslCard(
  canvas: HTMLCanvasElement,
  data: {
    de: string;
    to: string;
    freq: string;
    mode: string;
    utc: string;
    rstSent: string;
    rstRcvd: string;
    notes: string;
  }
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  // Background gradient (midnight navy + gold accents)
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#071326');
  bg.addColorStop(0.55, '#0d2240');
  bg.addColorStop(1, '#081529');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle HF radio wave arcs in background
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 2;
  for (let r = 80; r <= 520; r += 68) {
    ctx.beginPath();
    ctx.arc(W - 140, 120, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Outer metallic gold border
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Header strip
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.fillText('QSO.MY.ID  ·  e-QSL CONFIRMATION CARD', 68, 96);

  // Badge on right
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.fillRect(W - 250, 62, 182, 46);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.strokeRect(W - 250, 62, 182, 46);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CONFIRMED', W - 159, 93);
  ctx.textAlign = 'left';

  // Divider
  ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
  ctx.fillRect(68, 122, W - 136, 2);

  // Large TO / DE callsigns
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('CONFIRMING QSO WITH (TO)', 68, 174);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 74px "JetBrains Mono", monospace';
  ctx.fillText(data.to || 'STATION', 68, 250);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('FROM STATION (DE)', W - 410, 174);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 48px "JetBrains Mono", monospace';
  ctx.fillText(data.de || 'QSO.MY.ID', W - 410, 232);

  // Info table boxes
  const cells = [
    { label: 'DATE / TIME UTC', val: data.utc, x: 68, w: 300 },
    { label: 'FREQUENCY (MHz)', val: data.freq, x: 386, w: 230 },
    { label: 'MODE', val: data.mode, x: 634, w: 140 },
    { label: 'RST S / R', val: `${data.rstSent} / ${data.rstRcvd}`, x: 792, w: 180 }
  ];

  for (const c of cells) {
    ctx.fillStyle = 'rgba(7, 15, 30, 0.72)';
    ctx.fillRect(c.x, 294, c.w, 86);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(c.x, 294, c.w, 86);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText(c.label, c.x + 14, 322);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillText(c.val, c.x + 14, 360);
  }

  // Notes area
  ctx.fillStyle = 'rgba(7, 15, 30, 0.55)';
  ctx.fillRect(68, 404, W - 136, 92);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.strokeRect(68, 404, W - 136, 92);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('REMARKS / QTH:', 86, 434);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '24px sans-serif';
  ctx.fillText((data.notes || 'Terima kasih atas QSO yang lancar — 73!').slice(0, 56), 86, 472);

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '16px sans-serif';
  ctx.fillText('Aplikasi komunikasi, bukan aplikasi resmi ORARI · Digital HF Transceiver', 68, H - 56);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('73 DE ' + (data.de || 'QSO.MY.ID'), W - 68, H - 56);
  ctx.textAlign = 'left';
}

export const LogbookModal: React.FC<LogbookModalProps> = ({
  open,
  initialTab,
  myCall,
  currentFreq,
  currentMode,
  joined,
  suggestedCall = '',
  chatMessages,
  onSendChat,
  onTabViewed,
  onClose
}) => {
  const [tab, setTab] = useState<LogModalTab>(initialTab);
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [call, setCall] = useState('');
  const [rstSent, setRstSent] = useState('59');
  const [rstRcvd, setRstRcvd] = useState('59');
  const [notes, setNotes] = useState('');

  // e-QSL card editor state
  const [qslTo, setQslTo] = useState('');
  const [qslFreq, setQslFreq] = useState(currentFreq);
  const [qslMode, setQslMode] = useState(currentMode);
  const [qslUtc, setQslUtc] = useState(utcStamp());
  const [qslRstS, setQslRstS] = useState('59');
  const [qslRstR, setQslRstR] = useState('59');
  const [qslNotes, setQslNotes] = useState('Terima kasih atas QSO — 73!');
  const qslCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Chat state
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
      if (Array.isArray(saved)) setEntries(saved);
    } catch {}
  }, []);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      onTabViewed(initialTab);
      setQslFreq(currentFreq);
      setQslMode(currentMode);
      setQslUtc(utcStamp());
      if (suggestedCall) {
        if (!call) setCall(suggestedCall);
        if (!qslTo) setQslTo(suggestedCall);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, suggestedCall]);

  useEffect(() => {
    if (open && tab === 'qsl' && qslCanvasRef.current) {
      drawQslCard(qslCanvasRef.current, {
        de: myCall || 'QSO.MY.ID',
        to: qslTo.trim().toUpperCase() || 'STATION',
        freq: qslFreq,
        mode: qslMode,
        utc: qslUtc,
        rstSent: qslRstS,
        rstRcvd: qslRstR,
        notes: qslNotes
      });
    }
  }, [open, tab, myCall, qslTo, qslFreq, qslMode, qslUtc, qslRstS, qslRstR, qslNotes]);

  useEffect(() => {
    if (open && tab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, tab, chatMessages]);

  if (!open) return null;

  const switchTab = (next: LogModalTab) => {
    setTab(next);
    onTabViewed(next);
  };

  const saveEntries = (next: LogEntry[]) => {
    setEntries(next);
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = call.trim().toUpperCase();
    if (!clean) return;
    const item: LogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      utc: utcStamp(),
      call: clean,
      freq: currentFreq,
      mode: currentMode,
      rstSent: rstSent.trim() || '59',
      rstRcvd: rstRcvd.trim() || '59',
      notes: notes.trim()
    };
    saveEntries([item, ...entries]);
    setQslTo(clean);
    setQslFreq(item.freq);
    setQslMode(item.mode);
    setQslUtc(item.utc);
    setQslRstS(item.rstSent);
    setQslRstR(item.rstRcvd);
    if (item.notes) setQslNotes(item.notes);
    setCall('');
    setNotes('');
  };

  const openQslFromEntry = (item: LogEntry) => {
    setQslTo(item.call);
    setQslFreq(item.freq);
    setQslMode(item.mode);
    setQslUtc(item.utc);
    setQslRstS(item.rstSent);
    setQslRstR(item.rstRcvd);
    setQslNotes(item.notes || 'Terima kasih atas QSO — 73!');
    switchTab('qsl');
  };

  const handleExportCsv = () => {
    const header = 'UTC,Callsign,Frequency_MHz,Mode,RST_Sent,RST_Rcvd,Notes\n';
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = entries
      .map((r) => [r.utc, r.call, r.freq, r.mode, r.rstSent, r.rstRcvd, r.notes].map(esc).join(','))
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qso-logbook-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadQsl = () => {
    const canvas = qslCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    const safeTo = (qslTo.trim().toUpperCase() || 'STATION').replace(/[^A-Z0-9_-]/g, '_');
    a.href = url;
    a.download = `eQSL-${safeTo}-${currentFreq.replace(/\./g, '')}.png`;
    a.click();
  };

  const handleSendChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    onSendChat(text);
    setChatInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Logbook, Kartu QSL, dan Pesan Kanal"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-amber-400/45 bg-[#101929] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-sm font-bold text-amber-200">LOG · KARTU QSL · PESAN</h2>
              <p className="font-mono text-[11px] text-slate-400">
                {currentFreq} MHz · {currentMode}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {tab === 'log' && (
              <button
                type="button"
                disabled={!entries.length}
                onClick={handleExportCsv}
                className="flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-[11px] font-semibold text-slate-200 hover:border-sky-400 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3-TAB BAR */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-slate-800 bg-[#0b1322] p-2">
          <button
            type="button"
            onClick={() => switchTab('log')}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border text-[11px] font-bold transition ${
              tab === 'log'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>LOGBOOK</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('qsl')}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border text-[11px] font-bold transition ${
              tab === 'qsl'
                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>KARTU QSL</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('chat')}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border text-[11px] font-bold transition ${
              tab === 'chat'
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>PESAN</span>
          </button>
        </div>

        {/* TAB 1: LOGBOOK */}
        {tab === 'log' && (
          <>
            <form onSubmit={handleAddLog} className="grid gap-2 border-b border-slate-800 bg-[#0c1422] p-3.5">
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Callsign lawan"
                  value={call}
                  onChange={(e) => setCall(e.target.value.toUpperCase())}
                  className="col-span-1 min-h-[42px] rounded-lg border border-slate-700 bg-[#070d18] px-2.5 font-mono text-xs uppercase text-white outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  placeholder="RST S"
                  value={rstSent}
                  onChange={(e) => setRstSent(e.target.value)}
                  className="min-h-[42px] rounded-lg border border-slate-700 bg-[#070d18] px-2.5 font-mono text-xs text-white outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  placeholder="RST R"
                  value={rstRcvd}
                  onChange={(e) => setRstRcvd(e.target.value)}
                  className="min-h-[42px] rounded-lg border border-slate-700 bg-[#070d18] px-2.5 font-mono text-xs text-white outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Catatan singkat (nama / QTH)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-lg border border-slate-700 bg-[#070d18] px-2.5 text-xs text-white outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="flex min-h-[42px] items-center gap-1 rounded-lg bg-amber-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  <Plus className="h-4 w-4" />
                  <span>Simpan</span>
                </button>
              </div>
            </form>

            <div className="flex-1 space-y-2 overflow-y-auto p-3.5">
              {entries.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Belum ada catatan QSO tersimpan di perangkat ini.
                </div>
              ) : (
                entries.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-amber-200">{item.call}</span>
                        <span className="font-mono text-[11px] text-sky-300">
                          {item.freq} {item.mode}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {item.rstSent}/{item.rstRcvd}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10.5px] text-slate-400">{item.utc}</div>
                      {item.notes && <div className="mt-1 text-[11px] text-slate-300">{item.notes}</div>}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openQslFromEntry(item)}
                        className="min-h-[32px] rounded-lg border border-sky-400/45 bg-sky-500/15 px-2 text-[10.5px] font-bold text-sky-200 hover:bg-sky-500/25"
                      >
                        QSL
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEntries(entries.filter((x) => x.id !== item.id))}
                        aria-label={`Hapus catatan ${item.call}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-950/60 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* TAB 2: e-QSL CARD */}
        {tab === 'qsl' && (
          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            <div className="overflow-hidden rounded-xl border border-amber-400/45 bg-[#071326] shadow-lg">
              <canvas
                ref={qslCanvasRef}
                width={1040}
                height={600}
                className="block h-auto w-full"
                aria-label="Pratinjau Kartu e-QSL"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Callsign penerima (TO)"
                value={qslTo}
                onChange={(e) => setQslTo(e.target.value.toUpperCase())}
                className="min-h-[40px] rounded-lg border border-slate-700 bg-[#070d18] px-2.5 font-mono text-xs uppercase text-white outline-none focus:border-sky-400"
              />
              <input
                type="text"
                placeholder="Frekuensi MHz"
                value={qslFreq}
                onChange={(e) => setQslFreq(e.target.value)}
                className="min-h-[40px] rounded-lg border border-slate-700 bg-[#070d18] px-2.5 font-mono text-xs text-white outline-none focus:border-sky-400"
              />
              <input
                type="text"
                placeholder="Mode (LSB/USB/CW)"
                value={qslMode}
                onChange={(e) => setQslMode(e.target.value.toUpperCase())}
                className="min-h-[40px] rounded-lg border border-slate-700 bg-[#070d18] px-2.5 font-mono text-xs uppercase text-white outline-none focus:border-sky-400"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="RST S"
                  value={qslRstS}
                  onChange={(e) => setQslRstS(e.target.value)}
                  className="min-h-[40px] rounded-lg border border-slate-700 bg-[#070d18] px-2 font-mono text-xs text-white outline-none focus:border-sky-400"
                />
                <input
                  type="text"
                  placeholder="RST R"
                  value={qslRstR}
                  onChange={(e) => setQslRstR(e.target.value)}
                  className="min-h-[40px] rounded-lg border border-slate-700 bg-[#070d18] px-2 font-mono text-xs text-white outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <input
              type="text"
              placeholder="Catatan / QTH pada kartu QSL"
              value={qslNotes}
              onChange={(e) => setQslNotes(e.target.value)}
              className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-[#070d18] px-2.5 text-xs text-white outline-none focus:border-sky-400"
            />

            <button
              type="button"
              onClick={handleDownloadQsl}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-sky-500 to-sky-600 text-sm font-bold text-white shadow-lg transition hover:from-sky-400 hover:to-sky-500"
            >
              <Download className="h-4 w-4" />
              <span>Unduh Kartu e-QSL (PNG)</span>
            </button>
          </div>
        )}

        {/* TAB 3: LIVE CHANNEL CHAT */}
        {tab === 'chat' && (
          <div className="flex min-h-[300px] flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-2 overflow-y-auto bg-[#080f1c] p-3.5">
              {!joined ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Sambungkan ke server untuk mengirim dan menerima pesan di kanal ini.
                </div>
              ) : chatMessages.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Belum ada pesan di kanal {currentFreq} MHz. Mulai sapa operator lain!
                </div>
              ) : (
                chatMessages.map((msg, i) => {
                  const mine = msg.call === myCall;
                  return (
                    <div
                      key={`${msg.ts}-${i}`}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl border px-3 py-2 text-xs ${
                          mine
                            ? 'border-sky-400/45 bg-sky-500/20 text-sky-50'
                            : 'border-slate-700 bg-[#131d2e] text-slate-100'
                        }`}
                      >
                        <div className="mb-0.5 flex items-center gap-2 font-mono text-[10px] font-bold">
                          <span className={mine ? 'text-sky-300' : 'text-amber-300'}>{msg.call}</span>
                          <span className="text-slate-400">{formatChatTime(msg.ts)}</span>
                        </div>
                        <p className="break-words leading-relaxed">{msg.text}</p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleSendChatSubmit}
              className="flex items-center gap-2 border-t border-slate-800 bg-[#0d1626] p-3"
            >
              <input
                type="text"
                disabled={!joined}
                maxLength={280}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={joined ? `Kirim pesan ke ${currentFreq} MHz…` : 'Masuk ke server dulu'}
                className="min-h-[42px] flex-1 rounded-xl border border-slate-700 bg-[#070d18] px-3 text-xs text-white outline-none focus:border-emerald-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!joined || !chatInput.trim()}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
                <span>Kirim</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
