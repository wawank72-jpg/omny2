import React, { useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface RotaryDialProps {
  onStep: (direction: 1 | -1) => void;
  onSwapVfo: () => void;
  onEqualVfo: () => void;
}

export const RotaryDial: React.FC<RotaryDialProps> = ({
  onStep,
  onSwapVfo,
  onEqualVfo
}) => {
  const [angle, setAngle] = useState(0);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const lastAngleRef = useRef(0);
  const accumRef = useRef(0);

  const calcPointerAngle = (clientX: number, clientY: number) => {
    const el = knobRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-700/80 bg-gradient-to-b from-[#131d2d] to-[#0b1220] p-2.5">
      <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-bold tracking-wider text-slate-200">
        <span className="h-2 w-2 rounded-full bg-amber-400" />
        <span>MAIN / SUB DIAL</span>
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
      </div>

      <div className="my-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setAngle((a) => a - 20);
            onStep(-1);
          }}
          aria-label="Turunkan frekuensi"
          className="flex h-11 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/75 text-sky-300 transition hover:border-sky-400/60 hover:text-white active:scale-95"
        >
          <Minus className="h-5 w-5" />
        </button>

        {/* Interactive Brushed Metal Rotary Knob */}
        <div
          ref={knobRef}
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            draggingRef.current = true;
            lastAngleRef.current = calcPointerAngle(e.clientX, e.clientY);
            accumRef.current = 0;
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            const cur = calcPointerAngle(e.clientX, e.clientY);
            let delta = cur - lastAngleRef.current;
            if (delta > 180) delta -= 360;
            if (delta < -180) delta += 360;
            lastAngleRef.current = cur;
            setAngle((a) => a + delta);
            accumRef.current += delta;
            while (accumRef.current >= 22) {
              accumRef.current -= 22;
              onStep(1);
            }
            while (accumRef.current <= -22) {
              accumRef.current += 22;
              onStep(-1);
            }
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
          onWheel={(e) => {
            e.preventDefault();
            const dir = e.deltaY < 0 ? 1 : -1;
            setAngle((a) => a + dir * 20);
            onStep(dir);
          }}
          role="slider"
          aria-label="Putar tombol untuk mengubah frekuensi"
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(((angle % 360) + 360) % 360)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
              e.preventDefault();
              setAngle((a) => a + 20);
              onStep(1);
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
              e.preventDefault();
              setAngle((a) => a - 20);
              onStep(-1);
            }
          }}
          className="relative flex h-[92px] w-[92px] shrink-0 cursor-grab touch-none items-center justify-center rounded-full border-2 border-slate-500/80 bg-[radial-gradient(circle_at_35%_30%,#475569_0%,#1e293b_46%,#090f1a_100%)] shadow-[0_10px_24px_rgba(0,0,0,0.75),inset_0_2px_6px_rgba(255,255,255,0.18)] active:cursor-grabbing sm:h-[100px] sm:w-[100px]"
        >
          <div
            className="relative h-[78px] w-[78px] rounded-full border border-slate-600/60 bg-[radial-gradient(circle_at_50%_35%,#273449_0%,#0f172a_72%)] sm:h-[84px] sm:w-[84px]"
            style={{ transform: `rotate(${angle}deg)` }}
          >
            <span className="absolute left-1/2 top-2 h-4 w-4 -translate-x-1/2 rounded-full border border-slate-500/70 bg-[radial-gradient(circle_at_30%_30%,#0f172a,#334155)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)]" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setAngle((a) => a + 20);
            onStep(1);
          }}
          aria-label="Naikkan frekuensi"
          className="flex h-11 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/75 text-sky-300 transition hover:border-sky-400/60 hover:text-white active:scale-95"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onSwapVfo}
          className="min-h-[38px] rounded-lg border border-slate-700 bg-[#141f31] text-[11px] font-bold tracking-wide text-amber-300 transition hover:border-amber-400/60 active:scale-95"
        >
          MAIN/SUB
        </button>
        <button
          type="button"
          onClick={onEqualVfo}
          className="min-h-[38px] rounded-lg border border-slate-700 bg-[#141f31] text-[11px] font-bold tracking-wide text-slate-100 transition hover:border-slate-500 active:scale-95"
        >
          A = B
        </button>
      </div>
    </div>
  );
};
