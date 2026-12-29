import React from 'react';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { QsoAudioEngine } from '../lib/audioEngine';
import { SpectrumVisualizer } from './SpectrumVisualizer';

interface FrequencyPanelProps {
  ch: string;
  band: string;
  callsign: string;
  joined: boolean;
  reconnecting: boolean;
  userCount: number;
  talker: string | null;
  isTx: boolean;
  isRequesting: boolean;
  txRemainingSec: number;
  micMuted: boolean;
  audioEngine: QsoAudioEngine;
  onTuneStep: (deltaHz: number) => void;
  onOpenChannelPicker: () => void;
  onOpenRoster: () => void;
}

export const FrequencyPanel: React.FC<FrequencyPanelProps> = ({
  ch,
  band,
  callsign,
  joined,
  reconnecting,
  userCount,
  talker,
  isTx,
  isRequesting,
  txRemainingSec,
  micMuted,
  audioEngine,
  onTuneStep,
  onOpenChannelPicker,
  onOpenRoster
}) => {
  const isRx = Boolean(talker && !isTx && !isRequesting);
  const statusLabel = !joined
    ? reconnecting
      ? 'MENYAMBUNG ULANG…'
      : 'OFFLINE'
    : isTx
      ? `${callsign} · ON AIR`
      : isRequesting
        ? 'MEMINTA KANAL…'
        : isRx
          ? `${talker} · RX`
          : `${callsign} · QRV`;

  const statusClass = isTx
    ? 'text-rose-300'
    : isRequesting
      ? 'text-amber-300'
      : isRx
        ? 'text-amber-300'
        : joined
          ? 'text-emerald-300'
          : 'text-slate-400';

  return (
    <div className="rounded-2xl border border-sky-400/20 bg-gradient-to-b from-[#070d18] to-[#0b1526] p-3.5 shadow-[inset_0_2px_20px_rgba(0,0,0,0.65)]">
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="font-mono tracking-wider">VFO A · DIGITAL SSB</span>
        <button
          type="button"
          onClick={onOpenRoster}
          className="flex min-h-[28px] items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/80 px-2 font-mono text-[11px] text-slate-200 transition hover:border-sky-400/40 hover:text-sky-200"
        >
          <Users className="h-3.5 w-3.5 text-sky-400" />
          <span className="tabular-nums">{userCount} ONLINE</span>
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onTuneStep(-5000)}
          aria-label="Turunkan frekuensi 5 kHz"
          className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/80 text-slate-300 transition hover:border-sky-400/45 hover:text-white active:scale-95"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onOpenChannelPicker}
          className="min-w-0 flex-1 rounded-xl px-2 py-1 text-center transition hover:bg-sky-500/5"
          aria-label="Ketuk untuk memilih kanal frekuensi"
        >
          <div className="font-mono text-[clamp(1.75rem,7.2vw,2.6rem)] font-bold leading-none tracking-tight text-sky-400 tabular-nums drop-shadow-[0_0_18px_rgba(56,189,248,0.3)]">
            {ch}
          </div>
          <div className="mt-1 font-mono text-xs font-semibold tracking-wider text-sky-200/90">
            MHz · {band}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onTuneStep(5000)}
          aria-label="Naikkan frekuensi 5 kHz"
          className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/80 text-slate-300 transition hover:border-sky-400/45 hover:text-white active:scale-95"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs">
        <span className={`font-mono font-bold tracking-wide ${statusClass}`}>{statusLabel}</span>
        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
          {isTx ? `SISA TX ${txRemainingSec}s` : 'BATAS 60s'}
        </span>
      </div>

      <SpectrumVisualizer
        audioEngine={audioEngine}
        isTx={isTx}
        isRx={isRx}
        micMuted={micMuted}
      />
    </div>
  );
};
