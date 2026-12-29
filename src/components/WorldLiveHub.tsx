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
  Trees
} from 'lucide-react';
import {
  LIVE_SDR_NODES,
  RECEIVERBOOK_MAP_URL,
  buildOpenWebRxUrl,
  buildTwenteTuneUrl
} from '../lib/liveReceivers';
import { LiveActivityPayload, LiveSpot } from './LiveWorldTicker';

type HubTab = 'spots' | 'rx' | 'prop' | 'web';
type SourceFilter = 'ALL' | 'DX' | 'POTA' | 'SOTA';
type EmbedSiteId = 'psk' | 'dxsummit' | 'dxheat';
type PropMapId = 'muf' | 'drap';

interface WorldLiveHubProps {
  myCall: string;
  activeFreqHz: number;
  activeFreqMhz: string;
  activeMode: string;
  rxSyncSeq: number;
  data: LiveActivityPayload | null;
  loading: boolean;
  errorMsg: string;
  onRefresh: () => void;
  onTuneSpot: (freqMhz: string, mode: string) => void;
  onOpenFullModal: (tab: 'dx' | 'pota' | 'sota' | 'listen') => void;
}

const BAND_ORDER = ['160m', '80m', '40m', '30m', '20m', '17m', '15m', '12m', '10m'];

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

export const WorldLiveHub: React.FC<WorldLiveHubProps> = ({
  myCall,
  activeFreqHz,
  activeFreqMhz,
  activeMode,
  rxSyncSeq,
  data,
  loading,
  errorMsg,
  onRefresh,
  onTuneSpot,
  onOpenFullModal
}) => {
  const [hubTab, setHubTab] = useState<HubTab>('rx');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('ALL');
  const [bandFilter, setBandFilter] = useState<string>('ALL');
  const [onlyIndonesia, setOnlyIndonesia] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [propMap, setPropMap] = useState<PropMapId>('muf');
  const [propImgFailed, setPropImgFailed] = useState(false);
  const [embedSite, setEmbedSite] = useState<EmbedSiteId>('psk');

  // Live HTTPS worldwide HF SDR receiver state (default: VK4DL/SDR2 Australia 160m-10m)
  const [selectedRxId, setSelectedRxId] = useState<string>('au-vk4dl');
  const [showAllMap, setShowAllMap] = useState(false);
  const [rxTarget, setRxTarget] = useState<{ freqHz: number; mode: string; nonce: number }>({
    freqHz: activeFreqHz,
    mode: activeMode,
    nonce: 0
  });

  useEffect(() => {
    if (rxSyncSeq === 0) return;
    setShowAllMap(false);
    setRxTarget({
      freqHz: activeFreqHz,
      mode: activeMode,
      nonce: Date.now()
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rxSyncSeq]);

  const cleanCall = myCall.trim().toUpperCase();

  const selectedRxNode = useMemo(
    () => LIVE_SDR_NODES.find((n) => n.id === selectedRxId) || LIVE_SDR_NODES[0],
    [selectedRxId]
  );

  const rxIframeUrl = useMemo(() => {
    if (showAllMap) return RECEIVERBOOK_MAP_URL;
    return buildOpenWebRxUrl(selectedRxNode.url, rxTarget.freqHz, rxTarget.mode);
  }, [rxTarget, selectedRxNode.url, showAllMap]);

  const activeTwenteUrl = useMemo(
    () => buildTwenteTuneUrl(activeFreqHz / 1000, activeMode),
    [activeFreqHz, activeMode]
  );

  const allCombinedSpots: LiveSpot[] = useMemo(() => {
    if (!data) return [];
    const mixed: LiveSpot[] = [];
    const dx = data.dx || [];
    const pota = data.pota || [];
    const sota = data.sota || [];
    const maxLen = Math.max(dx.length, pota.length, sota.length, 0);
    for (let i = 0; i < maxLen; i++) {
      if (dx[i]) mixed.push({ ...dx[i], sourceTag: dx[i].sourceTag || 'DX' });
      if (pota[i]) mixed.push({ ...pota[i], sourceTag: pota[i].sourceTag || 'POTA' });
      if (sota[i]) mixed.push({ ...sota[i], sourceTag: sota[i].sourceTag || 'SOTA' });
    }
    return mixed;
  }, [data]);

  const sourceList: LiveSpot[] = useMemo(() => {
    if (!data) return [];
    if (sourceFilter === 'DX') return data.dx || [];
    if (sourceFilter === 'POTA') return data.pota || [];
    if (sourceFilter === 'SOTA') return data.sota || [];
    return allCombinedSpots;
  }, [allCombinedSpots, data, sourceFilter]);

  const bandCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of BAND_ORDER) counts[b] = 0;
    for (const s of sourceList) {
      if (counts[s.band] !== undefined) counts[s.band] += 1;
    }
    return counts;
  }, [sourceList]);

  const maxBandCount = useMemo(() => Math.max(1, ...Object.values(bandCounts)), [bandCounts]);

  const idCount = useMemo(() => sourceList.filter((s) => s.isIndonesia).length, [sourceList]);

  const filteredSpots = useMemo(() => {
    const q = searchText.trim().toUpperCase();
    return sourceList.filter((s) => {
      if (onlyIndonesia && !s.isIndonesia) return false;
      if (bandFilter !== 'ALL' && s.band !== bandFilter) return false;
      if (
        q &&
        !s.dxCall.includes(q) &&
        !(s.deCall || '').includes(q) &&
        !(s.country || '').toUpperCase().includes(q) &&
        !(s.ref || '').toUpperCase().includes(q) &&
        !(s.info || '').toUpperCase().includes(q) &&
        !s.freqMhz.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sourceList, onlyIndonesia, bandFilter, searchText]);

  const updatedLabel = useMemo(() => {
    if (!data?.updatedAt) return '';
    const d = new Date(data.updatedAt);
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}Z`;
  }, [data?.updatedAt]);

  const pskUrl = cleanCall
    ? `https://pskreporter.info/pskmap.html?preset&callsign=${encodeURIComponent(cleanCall)}&timerange=3600&hideunactive=1`
    : 'https://pskreporter.info/pskmap.html';

  const embedSites: Record<EmbedSiteId, { label: string; url: string; note: string }> = {
    psk: {
      label: 'PSK Reporter',
      url: pskUrl,
      note: 'Peta propagasi langsung FT8 / CW / WSPR seluruh dunia'
    },
    dxsummit: {
      label: 'DXSummit.fi',
      url: 'https://www.dxsummit.fi/',
      note: 'Halaman live DX Cluster dunia'
    },
    dxheat: {
      label: 'DXHeat.com',
      url: 'https://dxheat.com/',
      note: 'Tabel aktivitas HF & propagasi dunia'
    }
  };

  const activePropUrl =
    propMap === 'muf'
      ? 'https://prop.kc2g.com/renders/current/mufd-normal-now.svg'
      : 'https://services.swpc.noaa.gov/images/animations/d-rap/global/latest.png';

  const solarColor =
    data?.solar.condition === 'BAIK'
      ? 'text-emerald-300'
      : data?.solar.condition === 'TERGANGGU'
        ? 'text-rose-300'
        : 'text-amber-300';

  const listenSpotInside = (s: LiveSpot) => {
    const vfoMode = mapModeToVfo(s.mode, s.freqKhz);
    onTuneSpot(s.freqMhz, vfoMode);
    setShowAllMap(false);
    setRxTarget({
      freqHz: Math.round(s.freqKhz * 1000),
      mode: s.mode,
      nonce: Date.now()
    });
    setHubTab('rx');
  };

  const tuneRxToActiveVfo = () => {
    setShowAllMap(false);
    setRxTarget({
      freqHz: activeFreqHz,
      mode: activeMode,
      nonce: Date.now()
    });
  };

  return (
    <section
      aria-label="Dunia HF Live dan Receiver Internet Global"
      className="flex w-full flex-col overflow-hidden rounded-[22px] border border-slate-700/80 bg-[#0b1322]/95 shadow-[0_24px_60px_rgba(0,0,0,0.62)] lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 px-4 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold leading-none tracking-[0.04em] text-sky-300">
              Dunia HF Live
            </h2>
            <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
              {data ? `${data.counts.total} stasiun aktif` : 'Memuat…'}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-400">
            <span>{data?.dxSource || 'DXSummit.fi'} · POTA · SOTA · OpenWebRX+</span>
            {updatedLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Update {updatedLabel}</span>
              </>
            )}
            {data && (data.solar.sfi !== null || data.solar.kp !== null) && (
              <>
                <span aria-hidden="true">·</span>
                <span className={`font-mono font-semibold tabular-nums ${solarColor}`}>
                  {data.solar.sfi !== null ? `SFI ${data.solar.sfi}` : ''}
                  {data.solar.sfi !== null && data.solar.kp !== null ? ' · ' : ''}
                  {data.solar.kp !== null ? `Kp ${data.solar.kp}` : ''}
                  {data.solar.condition !== 'UNKNOWN' ? ` · ${data.solar.condition}` : ''}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Segarkan data dunia"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-sky-300 transition hover:border-sky-400 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onOpenFullModal('dx')}
            className="min-h-[36px] whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400"
          >
            Layar Penuh
          </button>
        </div>
      </div>

      {/* 4 Segmented Tabs (RX Dunia first so overseas live HF radio greets visitors immediately) */}
      <div className="grid grid-cols-4 gap-1 border-b border-slate-800/80 bg-[#080f1c] p-2">
        <button
          type="button"
          onClick={() => setHubTab('rx')}
          className={`flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 text-[11.5px] font-semibold transition ${
            hubTab === 'rx'
              ? 'bg-emerald-500/20 text-emerald-200 shadow-[inset_0_0_0_1px_rgba(52,211,153,0.55)]'
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
          }`}
        >
          <Headphones className="h-3.5 w-3.5 shrink-0" />
          <span>RX Dunia</span>
        </button>
        <button
          type="button"
          onClick={() => setHubTab('spots')}
          className={`flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 text-[11.5px] font-semibold transition ${
            hubTab === 'spots'
              ? 'bg-sky-500/20 text-sky-200 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.55)]'
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
          }`}
        >
          <Radio className="h-3.5 w-3.5 shrink-0" />
          <span>On Air ({data?.counts.total ?? 0})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPropImgFailed(false);
            setHubTab('prop');
          }}
          className={`flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 text-[11.5px] font-semibold transition ${
            hubTab === 'prop'
              ? 'bg-amber-500/20 text-amber-200 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.55)]'
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
          }`}
        >
          <Sun className="h-3.5 w-3.5 shrink-0" />
          <span>Peta HF</span>
        </button>
        <button
          type="button"
          onClick={() => setHubTab('web')}
          className={`flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 text-[11.5px] font-semibold transition ${
            hubTab === 'web'
              ? 'bg-indigo-500/20 text-indigo-200 shadow-[inset_0_0_0_1px_rgba(129,140,248,0.55)]'
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
          }`}
        >
          <Globe2 className="h-3.5 w-3.5 shrink-0" />
          <span>Web Dunia</span>
        </button>
      </div>

      {/* TAB 1: LIVE ON-AIR SPOTS */}
      {hubTab === 'spots' && (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3">
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'ALL', label: 'Semua', count: data?.counts.total ?? 0 },
                { id: 'DX', label: 'DX', count: data?.counts.dx ?? 0 },
                { id: 'POTA', label: 'POTA', count: data?.counts.pota ?? 0 },
                { id: 'SOTA', label: 'SOTA', count: data?.counts.sota ?? 0 }
              ] as Array<{ id: SourceFilter; label: string; count: number }>
            ).map((src) => (
              <button
                key={src.id}
                type="button"
                onClick={() => setSourceFilter(src.id)}
                className={`flex min-h-[36px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border px-2 text-[11px] font-semibold transition ${
                  sourceFilter === src.id
                    ? 'border-sky-400/70 bg-sky-500/15 text-sky-200'
                    : 'border-slate-800 bg-[#080f1c] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {src.id === 'POTA' && <Trees className="h-3 w-3 shrink-0 text-emerald-400" />}
                {src.id === 'SOTA' && <Mountain className="h-3 w-3 shrink-0 text-amber-400" />}
                <span>{src.label}</span>
                <span className="font-mono text-[10.5px] opacity-80 tabular-nums">{src.count}</span>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#080f1c] p-2">
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">Aktivitas per band saat ini</span>
              {bandFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setBandFilter('ALL')}
                  className="font-medium text-sky-300 hover:underline"
                >
                  Tampilkan semua band
                </button>
              )}
            </div>
            <div className="grid grid-cols-9 gap-1">
              {BAND_ORDER.map((band) => {
                const cnt = bandCounts[band] || 0;
                const pct = cnt ? Math.max(18, Math.round((cnt / maxBandCount) * 100)) : 4;
                const active = bandFilter === band;
                return (
                  <button
                    key={band}
                    type="button"
                    onClick={() => setBandFilter(active ? 'ALL' : band)}
                    className={`flex flex-col items-center gap-1 rounded-md px-0.5 py-1 transition ${
                      active ? 'bg-sky-500/20 ring-1 ring-sky-400/70' : 'hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex h-7 w-full items-end justify-center px-1">
                      <div
                        className={`w-full rounded-t-[2px] transition-all ${
                          cnt === 0
                            ? 'bg-slate-800'
                            : active
                              ? 'bg-sky-400'
                              : cnt >= maxBandCount * 0.6
                                ? 'bg-emerald-400/80'
                                : 'bg-sky-500/60'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[9.5px] font-semibold leading-none text-slate-300">
                      {band.replace('m', '')}
                    </span>
                    <span className="font-mono text-[9px] leading-none text-slate-500 tabular-nums">
                      {cnt}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Cari callsign, negara, taman, puncak, atau frekuensi…"
                className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#080f1c] pl-8 pr-2.5 text-xs text-white outline-none focus:border-sky-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyIndonesia((v) => !v)}
              className={`min-h-[38px] whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition ${
                onlyIndonesia
                  ? 'border-rose-400/80 bg-rose-500/20 text-rose-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              ID ({idCount})
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="min-h-[260px] flex-1 space-y-1.5 overflow-y-auto pr-0.5 lg:min-h-0">
            {loading && !allCombinedSpots.length ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Mengambil data langsung dari DXSummit, POTA, SOTA, dan NOAA…
              </div>
            ) : !filteredSpots.length ? (
              <div className="rounded-xl border border-slate-800 bg-[#080f1c] px-4 py-10 text-center text-xs text-slate-400">
                {searchText.trim()
                  ? `Belum ada stasiun untuk "${searchText.trim().toUpperCase()}".`
                  : 'Belum ada spot aktif yang cocok dengan filter ini.'}
              </div>
            ) : (
              filteredSpots.slice(0, 60).map((s) => (
                <article
                  key={`${s.sourceTag || 'DX'}-${s.id}`}
                  className={`flex items-start justify-between gap-2.5 rounded-xl border px-3 py-2 transition ${
                    s.isIndonesia
                      ? 'border-rose-400/50 bg-rose-950/20'
                      : 'border-slate-800/90 bg-[#080f1c] hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-mono text-sm font-bold text-amber-300">
                        {s.dxCall}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {s.sourceTag || 'DX'}
                        {s.isIndonesia ? ' · ID' : ''}
                        {s.ref ? ` · ${s.ref}` : ''}
                      </span>
                      {s.timeUtc && (
                        <span className="font-mono text-[10.5px] text-slate-500 tabular-nums">
                          {s.timeUtc}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-slate-300">
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {s.freqMhz} MHz
                      </span>
                      <span className="text-sky-300">
                        {s.band} · {s.mode}
                      </span>
                      {s.country && <span className="text-slate-400">{s.country}</span>}
                    </div>
                    {(s.info || s.deCall) && (
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {s.info ? `${s.info} · ` : ''}
                        de {s.deCall}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => listenSpotInside(s)}
                      className="inline-flex min-h-[30px] items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-emerald-400/55 bg-emerald-500/15 px-2.5 text-[10.5px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                    >
                      <Headphones className="h-3 w-3" />
                      <span>RX Live</span>
                    </button>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => onTuneSpot(s.freqMhz, mapModeToVfo(s.mode, s.freqKhz))}
                        className="min-h-[26px] whitespace-nowrap rounded-md border border-sky-400/45 bg-sky-500/10 px-2 text-[10px] font-semibold text-sky-200 transition hover:bg-sky-500/20"
                      >
                        VFO
                      </button>
                      <a
                        href={buildTwenteTuneUrl(s.freqKhz, s.mode)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Buka di WebSDR Twente"
                        className="inline-flex min-h-[26px] items-center gap-0.5 whitespace-nowrap rounded-md border border-slate-700 bg-slate-900 px-1.5 text-[10px] font-medium text-slate-300 transition hover:border-sky-400 hover:text-sky-200"
                      >
                        <span>Twente</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LIVE EMBEDDED HTTPS WORLDWIDE SDR RECEIVERS */}
      {hubTab === 'rx' && (
        <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
          {/* Station Picker */}
          <div className="flex flex-wrap items-center gap-1">
            {LIVE_SDR_NODES.map((node) => {
              const active = !showAllMap && selectedRxId === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => {
                    setShowAllMap(false);
                    setSelectedRxId(node.id);
                    setRxTarget((prev) => ({ ...prev, nonce: Date.now() }));
                  }}
                  className={`min-h-[30px] whitespace-nowrap rounded-lg border px-2 text-[10.5px] font-semibold transition ${
                    active
                      ? 'border-emerald-400/75 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-800 bg-[#080f1c] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {node.region} · {node.label}
                  <span className="ml-1 font-mono text-[9.5px] font-normal opacity-75">
                    {node.bands}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowAllMap(true)}
              className={`min-h-[30px] whitespace-nowrap rounded-lg border px-2 text-[10.5px] font-semibold transition ${
                showAllMap
                  ? 'border-sky-400/75 bg-sky-500/20 text-sky-200'
                  : 'border-slate-800 bg-[#080f1c] text-sky-300 hover:border-sky-500/60'
              }`}
            >
              Peta Semua SDR
            </button>
          </div>

          {/* Active VFO Tune Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#080f1c] px-2.5 py-2 text-[11px]">
            <div className="min-w-0">
              <div className="font-semibold text-white">
                {showAllMap
                  ? 'Direktori Peta SDR Seluruh Dunia (ReceiverBook)'
                  : `${selectedRxNode.label} — ${selectedRxNode.country}`}
              </div>
              <div className="text-[10.5px] text-slate-400">
                {showAllMap
                  ? 'Pilih titik di peta untuk mencari stasiun RX HTTPS lain di seluruh dunia.'
                  : `Target frekuensi: ${(rxTarget.freqHz / 1_000_000).toFixed(3)} MHz (${rxTarget.mode}) · Tekan Play di dalam receiver untuk mendengar audio.`}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {!showAllMap && (
                <button
                  type="button"
                  onClick={tuneRxToActiveVfo}
                  className="min-h-[30px] whitespace-nowrap rounded-lg border border-sky-400/60 bg-sky-500/15 px-2.5 text-[10.5px] font-semibold text-sky-200 transition hover:bg-sky-500/25"
                >
                  Tune ke {activeFreqMhz} {activeMode}
                </button>
              )}
              <a
                href={activeTwenteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[30px] items-center gap-1 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-2 text-[10.5px] font-medium text-emerald-200 hover:border-emerald-400"
              >
                <span>Twente</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={rxIframeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[30px] items-center gap-1 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-2 text-[10.5px] font-medium text-slate-200 hover:border-sky-400"
              >
                <span>Tab Baru</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Embedded HTTPS Live SDR Receiver */}
          <div className="min-h-[500px] flex-1 overflow-hidden rounded-xl border border-slate-700/80 bg-[#050a14] lg:min-h-[560px]">
            <iframe
              key={`${selectedRxId}-${showAllMap}-${rxTarget.nonce}`}
              src={rxIframeUrl}
              title={showAllMap ? 'Peta SDR Dunia ReceiverBook' : `Receiver ${selectedRxNode.label}`}
              allow="autoplay"
              referrerPolicy="no-referrer"
              className="h-full min-h-[500px] w-full border-0 bg-[#06101f] lg:min-h-[560px]"
            />
          </div>

          <p className="text-[10.5px] text-slate-400">
            Seluruh stasiun di atas adalah receiver <b>HF asli via HTTPS</b> (bukan simulasi).
            Cukup klik tombol <b>Play / Audio</b> di dalam layar receiver untuk langsung mendengar
            sinyal HF dunia dengan Wi-Fi dan laptop saja. Klik tombol band (80m–10m) di radio kiri
            untuk ikut menyetel frekuensi receiver.
          </p>
        </div>
      )}

      {/* TAB 3: LIVE PROPAGATION MAPS */}
      {hubTab === 'prop' && (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 rounded-lg bg-[#080f1c] p-1">
              <button
                type="button"
                onClick={() => {
                  setPropImgFailed(false);
                  setPropMap('muf');
                }}
                className={`min-h-[34px] whitespace-nowrap rounded-md px-3 text-xs font-semibold transition ${
                  propMap === 'muf'
                    ? 'bg-sky-500/25 text-sky-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Peta MUF Dunia (KC2G)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPropImgFailed(false);
                  setPropMap('drap');
                }}
                className={`min-h-[34px] whitespace-nowrap rounded-md px-3 text-xs font-semibold transition ${
                  propMap === 'drap'
                    ? 'bg-amber-500/25 text-amber-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Penyerapan D-RAP (NOAA)
              </button>
            </div>
            <a
              href={activePropUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-sky-200 hover:border-sky-400"
            >
              <span>Ukuran Penuh</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#050b16]">
            {!propImgFailed ? (
              <img
                key={activePropUrl}
                src={activePropUrl}
                alt={
                  propMap === 'muf'
                    ? 'Peta MUF propagasi HF dunia langsung dari KC2G'
                    : 'Peta penyerapan sinyal HF D-RAP global langsung dari NOAA'
                }
                referrerPolicy="no-referrer"
                onError={() => setPropImgFailed(true)}
                className="block h-auto min-h-[220px] w-full bg-[#06101f] object-contain"
              />
            ) : (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 p-6 text-center text-xs text-slate-400">
                <Globe2 className="h-7 w-7 text-slate-500" />
                <p>Peta propagasi sementara tidak bisa dimuat langsung di halaman ini.</p>
                <a
                  href={activePropUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-300 underline"
                >
                  Buka peta langsung di tab baru
                </a>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-slate-800 bg-[#080f1c] p-2.5">
              <div className="text-[11px] text-slate-400">Solar Flux (SFI)</div>
              <div className="mt-1 font-mono text-lg font-bold text-amber-300 tabular-nums">
                {data?.solar.sfi ?? '—'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#080f1c] p-2.5">
              <div className="text-[11px] text-slate-400">Indeks Kp</div>
              <div className="mt-1 font-mono text-lg font-bold text-sky-300 tabular-nums">
                {data?.solar.kp ?? '—'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#080f1c] p-2.5">
              <div className="text-[11px] text-slate-400">Kondisi HF</div>
              <div className={`mt-1 font-mono text-sm font-bold leading-7 ${solarColor}`}>
                {data?.solar.condition === 'UNKNOWN' || !data?.solar.condition
                  ? '—'
                  : data.solar.condition}
              </div>
            </div>
          </div>

          <p className="rounded-xl border border-slate-800 bg-[#080f1c] p-3 text-xs leading-relaxed text-slate-300">
            Data diambil langsung dari jaringan <b>KC2G Ionosonde</b> dan <b>NOAA SWPC</b>. Semakin
            tinggi nilai MUF di atas Indonesia, semakin tinggi band HF (20m, 15m, 10m) yang terbuka
            untuk DX jarak jauh; nilai Kp di bawah 3 menandakan badai geomagnetik rendah sehingga
            sinyal lebih bersih.
          </p>
        </div>
      )}

      {/* TAB 4: EMBEDDED WORLDWIDE HAM RADIO WEB PAGES */}
      {hubTab === 'web' && (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1 rounded-lg bg-[#080f1c] p-1">
              {(Object.keys(embedSites) as EmbedSiteId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEmbedSite(id)}
                  className={`min-h-[34px] whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition ${
                    embedSite === id
                      ? 'bg-emerald-500/25 text-emerald-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {embedSites[id].label}
                </button>
              ))}
            </div>
            <a
              href={embedSites[embedSite].url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-sky-200 hover:border-sky-400"
            >
              <span>Buka Tab Baru</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <p className="text-[11px] text-slate-400">
            {embedSites[embedSite].note}. Bila tampilan kosong karena aturan browser, klik{' '}
            <a
              href={embedSites[embedSite].url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-300 underline"
            >
              Buka Tab Baru
            </a>
            .
          </p>

          <div className="min-h-[360px] flex-1 overflow-hidden rounded-xl border border-slate-700/80 bg-[#050a14]">
            <iframe
              key={embedSites[embedSite].url}
              src={embedSites[embedSite].url}
              title={embedSites[embedSite].label}
              loading="lazy"
              referrerPolicy="no-referrer"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              className="h-full min-h-[360px] w-full border-0 bg-[#0b1322]"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {[
              { label: 'WebSDR Twente', href: 'http://websdr.ewi.utwente.nl:8901/' },
              { label: 'KiwiSDR Global', href: 'http://rx.kiwisdr.com/' },
              { label: 'POTA.app', href: 'https://pota.app/' },
              { label: 'SOTAwatch', href: 'https://sotawatch.sota.org.uk/' },
              { label: 'ReceiverBook', href: 'https://www.receiverbook.de/' },
              { label: 'WebSDR.org', href: 'http://www.websdr.org/' }
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[36px] items-center justify-between gap-1 rounded-lg border border-slate-800 bg-[#080f1c] px-2.5 text-[11.5px] font-medium text-slate-200 transition hover:border-sky-400/70 hover:text-sky-200"
              >
                <span className="truncate">{item.label}</span>
                <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
