import React, { useMemo } from 'react';
import { Radio, Sun } from 'lucide-react';

export interface LiveSpot {
  id: string;
  sourceTag?: 'DX' | 'POTA' | 'SOTA';
  ref?: string;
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

export interface SolarData {
  sfi: number | null;
  kp: number | null;
  condition: 'BAIK' | 'SEDANG' | 'TERGANGGU' | 'UNKNOWN';
  updatedAt: string;
}

export interface LiveActivityPayload {
  ok: boolean;
  updatedAt: string;
  dxSource: string;
  counts: {
    dx: number;
    pota: number;
    sota: number;
    total: number;
    indonesia: number;
  };
  solar: SolarData;
  dx: LiveSpot[];
  pota: LiveSpot[];
  sota: LiveSpot[];
}

interface LiveWorldTickerProps {
  data: LiveActivityPayload | null;
  onOpenMonitor: (tab: 'dx' | 'pota' | 'sota') => void;
}

export const LiveWorldTicker: React.FC<LiveWorldTickerProps> = ({ data, onOpenMonitor }) => {
  const tickerItems = useMemo(() => {
    if (!data) return [];
    const mixed: LiveSpot[] = [];
    const maxLen = Math.max(data.dx.length, data.pota.length, data.sota.length, 0);
    for (let i = 0; i < Math.min(maxLen, 12); i++) {
      if (data.dx[i]) mixed.push(data.dx[i]);
      if (data.pota[i]) mixed.push(data.pota[i]);
      if (data.sota[i]) mixed.push(data.sota[i]);
    }
    return mixed.slice(0, 18);
  }, [data]);

  const condStyle =
    data?.solar.condition === 'BAIK'
      ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-300'
      : data?.solar.condition === 'TERGANGGU'
        ? 'border-rose-400/50 bg-rose-950/60 text-rose-300'
        : 'border-amber-400/50 bg-amber-950/50 text-amber-300';

  return (
    <section
      aria-label="Aktivitas Radio Amatir Dunia Live"
      className="mx-auto mt-2.5 w-full max-w-[540px] rounded-2xl border border-slate-700/75 bg-[#0b1322]/95 p-2.5 shadow-xl"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] font-bold">
        <div className="flex items-center gap-1.5 text-sky-300">
          <Radio className="h-3.5 w-3.5 text-emerald-400" />
          <span>DUNIA HF LIVE</span>
          {data && (
            <span className="font-mono text-slate-300 tabular-nums">
              · {data.counts.total} AKTIF
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {data && (data.solar.sfi !== null || data.solar.kp !== null) && (
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${condStyle}`}
            >
              <Sun className="h-3 w-3" />
              {data.solar.sfi !== null ? `SFI ${data.solar.sfi}` : ''}
              {data.solar.sfi !== null && data.solar.kp !== null ? ' · ' : ''}
              {data.solar.kp !== null ? `Kp ${data.solar.kp}` : ''}
              {data.solar.condition !== 'UNKNOWN' ? ` · ${data.solar.condition}` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Quick counts */}
      <div className="mb-2 grid grid-cols-3 gap-1.5 text-[10.5px] font-bold">
        <button
          type="button"
          onClick={() => onOpenMonitor('dx')}
          className="rounded-lg border border-sky-400/40 bg-sky-950/45 px-2 py-1.5 text-left transition hover:border-sky-300"
        >
          <span className="block text-[9.5px] text-sky-300/80">DX CLUSTER</span>
          <span className="font-mono text-xs text-white tabular-nums">
            {data ? `${data.counts.dx} spot` : 'Memuat…'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onOpenMonitor('pota')}
          className="rounded-lg border border-emerald-400/40 bg-emerald-950/45 px-2 py-1.5 text-left transition hover:border-emerald-300"
        >
          <span className="block text-[9.5px] text-emerald-300/80">POTA TAMAN</span>
          <span className="font-mono text-xs text-white tabular-nums">
            {data ? `${data.counts.pota} aktif` : 'Memuat…'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onOpenMonitor('sota')}
          className="rounded-lg border border-amber-400/40 bg-amber-950/40 px-2 py-1.5 text-left transition hover:border-amber-300"
        >
          <span className="block text-[9.5px] text-amber-300/80">SOTA PUNCAK</span>
          <span className="font-mono text-xs text-white tabular-nums">
            {data ? `${data.counts.sota} aktif` : 'Memuat…'}
          </span>
        </button>
      </div>

      {/* Live clickable recent world spots strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {tickerItems.length ? (
          tickerItems.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() =>
                onOpenMonitor(s.sourceTag === 'POTA' ? 'pota' : s.sourceTag === 'SOTA' ? 'sota' : 'dx')
              }
              className={`shrink-0 rounded-lg border px-2 py-1 text-left transition hover:brightness-125 ${
                s.isIndonesia
                  ? 'border-rose-400/55 bg-rose-950/40'
                  : s.sourceTag === 'POTA'
                    ? 'border-emerald-500/35 bg-[#08171c]'
                    : s.sourceTag === 'SOTA'
                      ? 'border-amber-500/35 bg-[#191409]'
                      : 'border-slate-700/80 bg-[#08101e]'
              }`}
            >
              <div className="flex items-center gap-1">
                <span className="font-mono text-[11px] font-bold text-amber-300">
                  {s.dxCall}
                </span>
                <span className="rounded bg-slate-800 px-1 font-mono text-[9.5px] font-bold text-sky-200">
                  {s.sourceTag || 'DX'}
                </span>
              </div>
              <div className="font-mono text-[10px] text-slate-300 tabular-nums">
                {s.freqMhz} · {s.mode}
              </div>
            </button>
          ))
        ) : (
          <div className="w-full py-1 text-center text-[11px] text-slate-400">
            Menghubungkan data langsung DXSummit · POTA · SOTA · NOAA…
          </div>
        )}
      </div>
    </section>
  );
};
