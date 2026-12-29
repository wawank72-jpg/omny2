import React from 'react';
import { Radio, X } from 'lucide-react';
import { BAND_PRESETS, BandPreset } from '../lib/bands';

interface ChannelPickerModalProps {
  open: boolean;
  currentCh: string;
  onClose: () => void;
  onSelect: (preset: BandPreset) => void;
  onOpenCustom: () => void;
}

export const ChannelPickerModal: React.FC<ChannelPickerModalProps> = ({
  open,
  currentCh,
  onClose,
  onSelect,
  onOpenCustom
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Pilih kanal frekuensi"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-slate-700/80 bg-[#101929] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-bold text-white">Pilih Kanal HF</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemilih kanal"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-2 overflow-y-auto p-4">
          {BAND_PRESETS.map((p) => {
            const active = p.ch === currentCh;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelect(p);
                  onClose();
                }}
                className={`flex min-h-[50px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-left transition ${
                  active
                    ? 'border-sky-400/60 bg-sky-500/15 text-sky-100'
                    : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="font-mono text-sm font-bold tabular-nums">{p.ch} MHz</div>
                  <div className="text-[11px] text-slate-400">{p.note}</div>
                </div>
                <span className="font-mono text-xs font-semibold text-sky-300">{p.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCustom();
            }}
            className="mt-2 min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-800/80 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            Masukkan Frekuensi Lain…
          </button>
        </div>
      </div>
    </div>
  );
};
