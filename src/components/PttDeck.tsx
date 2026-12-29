import React from 'react';
import { Lock, Mic, MicOff, Radio, Unlock, Volume2, VolumeX } from 'lucide-react';

interface PttDeckProps {
  joined: boolean;
  isTx: boolean;
  isRequesting: boolean;
  talker: string | null;
  spkMuted: boolean;
  micMuted: boolean;
  txLocked: boolean;
  onPttDown: () => void;
  onPttUp: () => void;
  onToggleSpeaker: () => void;
  onToggleMic: () => void;
  onToggleLock: () => void;
}

export const PttDeck: React.FC<PttDeckProps> = ({
  joined,
  isTx,
  isRequesting,
  talker,
  spkMuted,
  micMuted,
  txLocked,
  onPttDown,
  onPttUp,
  onToggleSpeaker,
  onToggleMic,
  onToggleLock
}) => {
  const isRx = Boolean(talker && !isTx && !isRequesting);

  const pttStyle = isTx
    ? 'border-rose-400/90 bg-gradient-to-b from-rose-600 to-rose-800 text-white shadow-[0_0_32px_rgba(244,63,94,0.45)]'
    : isRequesting
      ? 'border-amber-400/80 bg-gradient-to-b from-amber-600 to-amber-800 text-white shadow-[0_0_24px_rgba(245,158,11,0.35)]'
      : isRx
        ? 'border-amber-400/35 bg-gradient-to-b from-slate-700 to-slate-800 text-amber-100'
        : 'border-sky-400/35 bg-gradient-to-b from-[#173657] to-[#0d2036] text-slate-50 hover:border-sky-400/55 shadow-[0_12px_28px_rgba(0,0,0,0.45)]';

  return (
    <div className="mt-3 space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onToggleSpeaker}
          className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition active:scale-[0.98] ${
            spkMuted
              ? 'border-rose-500/45 bg-rose-950/50 text-rose-200'
              : 'border-slate-700/70 bg-[#121c2e] text-slate-200 hover:border-slate-600'
          }`}
        >
          {spkMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-sky-400" />}
          <span>{spkMuted ? 'Spk OFF' : 'Speaker'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleMic}
          className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition active:scale-[0.98] ${
            micMuted
              ? 'border-rose-500/45 bg-rose-950/50 text-rose-200'
              : 'border-slate-700/70 bg-[#121c2e] text-slate-200 hover:border-slate-600'
          }`}
        >
          {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-emerald-400" />}
          <span>{micMuted ? 'Mic OFF' : 'Mic ON'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleLock}
          className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition active:scale-[0.98] ${
            txLocked
              ? 'border-amber-400/60 bg-amber-950/55 text-amber-200'
              : 'border-slate-700/70 bg-[#121c2e] text-slate-200 hover:border-slate-600'
          }`}
        >
          {txLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4 text-slate-400" />}
          <span>{txLocked ? 'TX Kunci' : 'Kunci TX'}</span>
        </button>
      </div>

      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
          onPttDown();
        }}
        onPointerUp={() => {
          if (!txLocked) onPttUp();
        }}
        onPointerCancel={() => {
          if (!txLocked) onPttUp();
        }}
        onLostPointerCapture={() => {
          if (!txLocked) onPttUp();
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`flex min-h-[96px] w-full touch-none select-none flex-col items-center justify-center gap-1 rounded-2xl border transition-all duration-150 active:scale-[0.985] ${pttStyle}`}
        aria-label="Tekan dan tahan untuk bicara"
      >
        <div className="flex items-center gap-2.5">
          <Radio className="h-6 w-6" />
          <span className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-[0.14em]">
            {isTx ? 'ON AIR' : isRequesting ? 'TUNGGU' : isRx ? 'RX AKTIF' : 'PTT'}
          </span>
        </div>
        <span className="text-[11px] font-medium tracking-wide opacity-90">
          {!joined
            ? 'Ketuk untuk masuk ke server dulu'
            : isTx
              ? txLocked
                ? 'Ketuk PTT atau Kunci TX untuk berhenti'
                : 'Lepas tombol untuk selesai bicara'
              : isRx
                ? `Menerima suara dari ${talker}`
                : 'Tahan untuk bicara · Tekan Spasi di keyboard'}
        </span>
      </button>
    </div>
  );
};
