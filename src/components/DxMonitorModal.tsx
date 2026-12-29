import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Globe2,
  Headphones,
  Mountain,
  Radio,
  RefreshCw,
  Search,
  Sun,
  Trees,
  X
} from 'lucide-react';
import { LiveActivityPayload, LiveSpot } from './LiveWorldTicker';

export type DxMonitorTab = 'dx' | 'pota' | 'sota' | 'listen';

interface DxMonitorModalProps {
  open: boolean;
  initialTab: DxMonitorTab;
  myCall: string;
  activity: LiveActivityPayload | null;
  loading: boolean;
  errorMsg: string;
  onRefresh: () => void;
  onClose: () => void;
  onTuneSpot: (freqMhz: string, mode: string) => void;
}

const BAND_FILTERS = ['ALL', '160m', '80m', '40m', '30m', '20m', '17m', '15m', '12m', '10m'];
const MODE_FILTERS = ['ALL', 'SSB', 'CW', 'DIGI'];

function buildTwenteUrl(freqKhz: number, mode: string): string {
  const m = mode.toUpperCase();
  const sdrMode =
    m === 'CW' ? 'cw' : m === 'AM' ? 'am' : m === 'FM' ? 'fm' : freqKhz < 10000 ? 'lsb' : 'usb';
  return `http://websdr.ewi.utwente.nl:8901/?tune=${freqKhz.toFixed(1)}${sdrMode}`;
}

function mapModeToVfo(mode: string, freqKhz: number): string {
  const m = mode.toUpperCase();
  if (m === 'CW') return 'CW';
  if (m === 'AM') return 'AM';
  if (m === 'LSB') return 'LSB';
  if (m === 'USB' || m === 'FT8' || m === 'FT4' || m === 'RTTY' || m === 'PSK' || m === 'DIGI') {
    return 'USB';
  }
  return freqKhz < 10000 ? 'LSB' : 'USB';
}

export const DxMonitorModal: React.FC<DxMonitorModalProps> = ({
  open,
  initialTab,
  myCall,
  activity,
  loading,
  errorMsg,
  onRefresh,
  onClose,
  onTuneSpot
}) => {
  const [tab, setTab] = useState<DxMonitorTab>(initialTab);
  const [bandFilter, setBandFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [onlyIndonesia, setOnlyIndonesia] = useState(false);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const activeList: LiveSpot[] = useMemo(() => {
    if (!activity) return [];
    if (tab === 'pota') return activity.pota || [];
    if (tab === 'sota') return activity.sota || [];
    return activity.dx || [];
  }, [activity, tab]);

  const idCountInTab = useMemo(
    () => activeList.filter((s) => s.isIndonesia).length,
    [activeList]
  );

  const filteredSpots = useMemo(() => {
    const q = searchText.trim().toUpperCase();
    return activeList.filter((s) => {
      if (onlyIndonesia && !s.isIndonesia) return false;
      if (bandFilter !== 'ALL' && s.band !== bandFilter) return false;
      if (modeFilter === 'SSB' && s.mode !== 'LSB' && s.mode !== 'USB' && s.mode !== 'SSB') {
        return false;
      }
      if (modeFilter === 'CW' && s.mode !== 'CW') return false;
      if (
        modeFilter === 'DIGI' &&
        !['FT8', 'FT4', 'RTTY', 'PSK', 'DIGI'].includes(s.mode)
      ) {
        return false;
      }
      if (
        q &&
        !s.dxCall.includes(q) &&
        !s.deCall.includes(q) &&
        !(s.country || '').toUpperCase().includes(q) &&
        !(s.ref || '').toUpperCase().includes(q) &&
        !(s.info || '').toUpperCase().includes(q) &&
        !s.freqMhz.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeList, onlyIndonesia, bandFilter, modeFilter, searchText]);

  if (!open) return null;

  const cleanCall = myCall.trim().toUpperCase();
  const pskUrl = cleanCall
    ? `https://pskreporter.info/pskmap.html?preset&callsign=${encodeURIComponent(cleanCall)}&timerange=3600&hideunactive=1`
    : 'https://pskreporter.info/pskmap.html';
  const updatedLabel = activity?.updatedAt
    ? (() => {
        const d = new Date(activity.updatedAt);
        return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')}Z`;
      })()
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Monitor Dunia HF Live"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-700/80 bg-[#101929] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-sm font-bold tracking-wide text-sky-300">
              <Radio className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>MONITOR RADIO AMATIR DUNIA (LIVE)</span>
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-400">
              <span>
                {activity?.dxSource || 'DXSummit.fi'} · POTA · SOTA
                {updatedLabel ? ` · ${updatedLabel}` : ''}
              </span>
              {activity && (activity.solar.sfi !== null || activity.solar.kp !== null) && (
                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-300">
                  <Sun className="h-3 w-3" />
                  {activity.solar.sfi !== null ? `SFI ${activity.solar.sfi}` : ''}
                  {activity.solar.kp !== null ? ` Kp ${activity.solar.kp}` : ''}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Muat ulang aktivitas dunia"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-sky-300 transition hover:border-sky-400 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup monitor dunia"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 transition hover:border-slate-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 Source Tabs */}
        <div className="grid grid-cols-4 gap-1 border-b border-slate-800/80 bg-[#0b1322] p-2">
          <button
            type="button"
            onClick={() => setTab('dx')}
            className={`flex min-h-[38px] items-center justify-center gap-1 rounded-xl border text-[11px] font-bold transition ${
              tab === 'dx'
                ? 'border-sky-400/80 bg-sky-500/20 text-sky-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio className="h-3.5 w-3.5 shrink-0" />
            <span>DX ({activity?.counts.dx ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('pota')}
            className={`flex min-h-[38px] items-center justify-center gap-1 rounded-xl border text-[11px] font-bold transition ${
              tab === 'pota'
                ? 'border-emerald-400/80 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trees className="h-3.5 w-3.5 shrink-0" />
            <span>POTA ({activity?.counts.pota ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('sota')}
            className={`flex min-h-[38px] items-center justify-center gap-1 rounded-xl border text-[11px] font-bold transition ${
              tab === 'sota'
                ? 'border-amber-400/80 bg-amber-500/20 text-amber-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Mountain className="h-3.5 w-3.5 shrink-0" />
            <span>SOTA ({activity?.counts.sota ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('listen')}
            className={`flex min-h-[38px] items-center justify-center gap-1 rounded-xl border text-[11px] font-bold transition ${
              tab === 'listen'
                ? 'border-indigo-400/80 bg-indigo-500/20 text-indigo-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Headphones className="h-3.5 w-3.5 shrink-0" />
            <span>DENGAR</span>
          </button>
        </div>

        {tab !== 'listen' ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
            {/* Search & quick chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative min-w-[160px] flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari callsign / negara / referensi / freq…"
                  className="min-h-[36px] w-full rounded-lg border border-slate-700 bg-[#080f1c] pl-8 pr-2 text-xs text-white outline-none focus:border-sky-400"
                />
              </div>
              <button
                type="button"
                onClick={() => setOnlyIndonesia((v) => !v)}
                className={`min-h-[36px] rounded-lg border px-2.5 text-[11px] font-bold transition ${
                  onlyIndonesia
                    ? 'border-rose-400/80 bg-rose-500/25 text-rose-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                ID ({idCountInTab})
              </button>
              {cleanCall && (
                <button
                  type="button"
                  onClick={() => {
                    setOnlyIndonesia(false);
                    setBandFilter('ALL');
                    setModeFilter('ALL');
                    setSearchText((prev) => (prev.toUpperCase() === cleanCall ? '' : cleanCall));
                  }}
                  className={`min-h-[36px] rounded-lg border px-2.5 font-mono text-[11px] font-bold transition ${
                    searchText.toUpperCase() === cleanCall
                      ? 'border-amber-400/80 bg-amber-500/25 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-amber-300 hover:border-amber-400/60'
                  }`}
                >
                  CARI {cleanCall}
                </button>
              )}
            </div>

            {/* Band & Mode filters */}
            <div className="flex flex-wrap gap-1">
              {BAND_FILTERS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBandFilter(b)}
                  className={`rounded-md border px-2 py-1 text-[10.5px] font-bold transition ${
                    bandFilter === b
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 bg-[#0b1322] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {b === 'ALL' ? 'SEMUA BAND' : b}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <div className="flex flex-wrap gap-1">
                {MODE_FILTERS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModeFilter(m)}
                    className={`rounded-md border px-2 py-0.5 text-[10.5px] font-bold transition ${
                      modeFilter === m
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-800 bg-[#0b1322] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m === 'ALL' ? 'SEMUA MODE' : m === 'DIGI' ? 'FT8/DIGI' : m}
                  </button>
                ))}
              </div>
              <span className="text-[10.5px] text-slate-400 tabular-nums">
                {filteredSpots.length} spot aktif
              </span>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}

            {/* Spot list */}
            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
              {loading && !activeList.length ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Mengambil aktivitas radio amatir dunia…
                </div>
              ) : !filteredSpots.length ? (
                <div className="rounded-xl border border-slate-800 bg-[#09111f] px-4 py-8 text-center text-xs text-slate-400">
                  {searchText.trim()
                    ? `Belum ada laporan untuk "${searchText.trim().toUpperCase()}" di tab ini.`
                    : 'Tidak ada spot yang cocok dengan filter ini.'}
                </div>
              ) : (
                filteredSpots.map((s) => (
                  <div
                    key={s.id}
                    className={`rounded-xl border p-2.5 transition ${
                      s.isIndonesia
                        ? 'border-rose-400/55 bg-rose-950/20'
                        : 'border-slate-800 bg-[#09101d] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-sm font-extrabold text-amber-300">
                            {s.dxCall}
                          </span>
                          {s.isIndonesia && (
                            <span className="rounded bg-rose-500/30 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                              ID
                            </span>
                          )}
                          {s.ref && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                              {s.ref}
                            </span>
                          )}
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-sky-200">
                            {s.band} · {s.mode}
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-400 tabular-nums">
                            {s.timeUtc}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-300">
                          <span className="font-mono font-bold text-white tabular-nums">
                            {s.freqMhz} MHz
                          </span>
                          {s.country && <span className="text-slate-400">{s.country}</span>}
                          <span className="text-slate-500">de {s.deCall}</span>
                        </div>
                        {s.info && (
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">{s.info}</p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onTuneSpot(s.freqMhz, mapModeToVfo(s.mode, s.freqKhz));
                            onClose();
                          }}
                          className="rounded-lg border border-sky-400/50 bg-sky-500/15 px-2.5 py-1 text-[10.5px] font-bold text-sky-200 transition hover:bg-sky-500/25"
                        >
                          SET VFO
                        </button>
                        <a
                          href={buildTwenteUrl(s.freqKhz, s.mode)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-200 transition hover:bg-emerald-500/25"
                        >
                          <span>DENGAR</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 overflow-y-auto p-3 text-xs">
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-[11.5px] leading-relaxed text-amber-100">
              Seluruh data diambil langsung dari jaringan radio amatir dunia (DXSummit/HamQTH, POTA, SOTA, dan cuaca surya NOAA). Callsign Anda muncul di DXHeat/DXSummit/PSKReporter <b>hanya saat Anda memancar lewat radio HF asli ke udara</b>.
            </div>

            <a
              href="http://websdr.ewi.utwente.nl:8901/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-emerald-400/45 bg-[#091221] p-3 transition hover:border-emerald-300"
            >
              <div>
                <div className="font-bold text-emerald-300">WebSDR University of Twente (Belanda)</div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  Dengar band HF asli 160m–10m langsung di browser, kapasitas banyak pendengar.
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-emerald-300" />
            </a>

            <a
              href="http://rx.kiwisdr.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-sky-400/45 bg-[#091221] p-3 transition hover:border-sky-300"
            >
              <div>
                <div className="font-bold text-sky-300">Peta KiwiSDR Global (Indonesia &amp; ASEAN)</div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  Cari Bandung/Jakarta, Thailand, Filipina, atau Jepang (maks. 4 pendengar/server).
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-sky-300" />
            </a>

            <a
              href={pskUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-indigo-400/45 bg-[#091221] p-3 transition hover:border-indigo-300"
            >
              <div>
                <div className="font-bold text-indigo-300">
                  PSK Reporter {cleanCall ? `— Lacak ${cleanCall}` : '— Peta Propagasi'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  Lihat jalur propagasi FT8/FT4/WSPR dunia secara langsung di peta.
                </div>
              </div>
              <Globe2 className="h-4 w-4 shrink-0 text-indigo-300" />
            </a>

            <div className="grid grid-cols-2 gap-2">
              <a
                href="https://pota.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#091221] p-2.5 text-[11.5px] font-semibold text-emerald-200 transition hover:border-emerald-400"
              >
                <span>POTA.app</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://sotawatch.sota.org.uk/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#091221] p-2.5 text-[11.5px] font-semibold text-amber-200 transition hover:border-amber-400"
              >
                <span>SOTAwatch</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://dxheat.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#091221] p-2.5 text-[11.5px] font-semibold text-amber-200 transition hover:border-amber-400"
              >
                <span>DXHeat.com</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.dxsummit.fi/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#091221] p-2.5 text-[11.5px] font-semibold text-amber-200 transition hover:border-amber-400"
              >
                <span>DXSummit.fi</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.receiverbook.de/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#091221] p-2.5 text-[11.5px] font-semibold text-slate-200 transition hover:border-sky-400"
              >
                <span>ReceiverBook</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="http://www.websdr.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#091221] p-2.5 text-[11.5px] font-semibold text-slate-200 transition hover:border-sky-400"
              >
                <span>Direktori WebSDR</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
