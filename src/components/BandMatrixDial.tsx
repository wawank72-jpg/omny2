import React from 'react';
import { BAND_PRESETS, BandPreset } from '../lib/bands';

interface BandMatrixDialProps {
  currentCh: string;
  onSelectPreset: (preset: BandPreset) => void;
}

export const BandMatrixDial: React.FC<BandMatrixDialProps> = ({
  currentCh,
  onSelectPreset
}) => {
  return (
    <div className="mt-3">
      <div className="mb-2 flex items-center justify-between px-0.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Preset Band HF
        </span>
        <span className="text-[11px] text-slate-500">Pindah cepat tanpa putus</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
        {BAND_PRESETS.slice(0, 6).map((p) => {
          const active = currentCh === p.ch;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPreset(p)}
              className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3 py-1.5 text-left transition active:scale-[0.98] ${
                active
                  ? 'border-sky-400/55 bg-sky-500/15 text-sky-100'
                  : 'border-slate-700/60 bg-[#101929] text-slate-300 hover:border-slate-600 hover:bg-[#152136]'
              }`}
            >
              <div>
                <div className="font-mono text-xs font-bold tabular-nums">{p.ch}</div>
                <div className="text-[10px] text-slate-400">{p.note}</div>
              </div>
              <span
                className={`font-mono text-[10px] font-semibold ${
                  active ? 'text-sky-300' : 'text-slate-400'
                }`}
              >
                {p.band}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
