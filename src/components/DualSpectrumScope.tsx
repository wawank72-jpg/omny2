import React, { useEffect, useRef } from 'react';
import { QsoAudioEngine } from '../lib/audioEngine';
import { formatEdgeMhz } from '../lib/bands';

interface DualSpectrumScopeProps {
  audioEngine: QsoAudioEngine;
  mainHz: number;
  subHz: number;
  activeVfo: 'A' | 'B';
  spanKhz: number;
  hold: boolean;
  fixMode: boolean;
  dualScope: boolean;
  isTx: boolean;
  isRx: boolean;
  micMuted: boolean;
  onCycleSpan: () => void;
  onToggleHold: () => void;
  onToggleFix: () => void;
  onSetDual: (dual: boolean) => void;
  onSelectVfo?: (vfo: 'A' | 'B') => void;
}

function drawScopeCanvas(
  canvas: HTMLCanvasElement,
  bins: Uint8Array | null,
  wfBuffer: Uint8Array[],
  hold: boolean,
  markerColor: string,
  carrierTint: string
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const specH = Math.round(h * 0.42);
  const wfY = specH + 1;

  // Background
  ctx.fillStyle = '#030c22';
  ctx.fillRect(0, 0, w, specH);

  // Subtle SDR gridlines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const gy = Math.round((specH * i) / 4) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Center carrier passband strip
  const midX = w / 2;
  ctx.fillStyle = carrierTint;
  ctx.fillRect(midX - 6, 0, 12, specH);

  // Build normalized row of 96 points from real analyser (flat clean floor when idle)
  const cols = 96;
  const row = new Uint8Array(cols);
  if (bins && bins.length > 0) {
    for (let i = 0; i < cols; i++) {
      // Mirror spectrum around center carrier to look like authentic SDR panadapter
      const dist = Math.abs(i - cols / 2) / (cols / 2);
      const binIdx = Math.min(bins.length - 1, Math.floor(dist * (bins.length * 0.65)));
      row[i] = bins[binIdx];
    }
  }

  if (!hold) {
    wfBuffer.unshift(row);
    if (wfBuffer.length > 48) wfBuffer.pop();
  }

  // Draw top white/cyan trace
  const currentRow = wfBuffer[0] || row;
  ctx.beginPath();
  ctx.moveTo(0, specH - 3);
  for (let i = 0; i < cols; i++) {
    const x = (i / (cols - 1)) * w;
    const norm = currentRow[i] / 255;
    const y = specH - 4 - norm * (specH - 12);
    ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Soft fill under trace
  ctx.lineTo(w, specH);
  ctx.lineTo(0, specH);
  ctx.closePath();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.fill();

  // Center marker triangle at top
  ctx.fillStyle = markerColor;
  ctx.beginPath();
  ctx.moveTo(midX - 5, 2);
  ctx.lineTo(midX + 5, 2);
  ctx.lineTo(midX, 9);
  ctx.closePath();
  ctx.fill();

  // Waterfall divider
  ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.fillRect(0, specH, w, 1);

  // Draw deep marine-blue SDR waterfall
  ctx.fillStyle = '#041f5c';
  ctx.fillRect(0, wfY, w, h - wfY);
  const rowH = (h - wfY) / 48;
  const colW = w / cols;

  for (let r = 0; r < wfBuffer.length; r++) {
    const line = wfBuffer[r];
    const y = wfY + r * rowH;
    for (let c = 0; c < cols; c++) {
      const v = line[c] / 255;
      if (v < 0.04) continue;
      if (v > 0.72) {
        ctx.fillStyle = `rgba(250, 204, 21, ${0.45 + v * 0.5})`;
      } else if (v > 0.42) {
        ctx.fillStyle = `rgba(56, 189, 248, ${0.35 + v * 0.6})`;
      } else {
        ctx.fillStyle = `rgba(29, 78, 216, ${0.28 + v * 0.65})`;
      }
      ctx.fillRect(c * colW, y, colW + 0.6, rowH + 0.6);
    }
  }
}

export const DualSpectrumScope: React.FC<DualSpectrumScopeProps> = ({
  audioEngine,
  mainHz,
  subHz,
  activeVfo,
  spanKhz,
  hold,
  fixMode,
  dualScope,
  isTx,
  isRx,
  micMuted,
  onCycleSpan,
  onToggleHold,
  onToggleFix,
  onSetDual,
  onSelectVfo
}) => {
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const subCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainWfRef = useRef<Uint8Array[]>([]);
  const subWfRef = useRef<Uint8Array[]>([]);

  useEffect(() => {
    let raf = 0;
    const render = () => {
      const activeAna =
        isTx && !micMuted
          ? audioEngine.getAnalyser('tx')
          : isRx
            ? audioEngine.getAnalyser('rx')
            : null;
      let bins: Uint8Array | null = null;
      if (activeAna) {
        bins = new Uint8Array(activeAna.frequencyBinCount);
        activeAna.getByteFrequencyData(bins as Uint8Array<ArrayBuffer>);
      }

      if (mainCanvasRef.current) {
        drawScopeCanvas(
          mainCanvasRef.current,
          activeVfo === 'A' ? bins : null,
          mainWfRef.current,
          hold,
          '#f59e0b',
          isTx && activeVfo === 'A' ? 'rgba(244,63,94,0.28)' : 'rgba(244,63,94,0.16)'
        );
      }
      if (dualScope && subCanvasRef.current) {
        drawScopeCanvas(
          subCanvasRef.current,
          activeVfo === 'B' ? bins : null,
          subWfRef.current,
          hold,
          '#34d399',
          isTx && activeVfo === 'B' ? 'rgba(244,63,94,0.28)' : 'rgba(16,185,129,0.18)'
        );
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [audioEngine, activeVfo, dualScope, hold, isRx, isTx, micMuted]);

  const spanHz = spanKhz * 1000;

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0d1624] p-2.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
        <div className="flex items-center gap-1.5">
          <span className="tracking-wide text-amber-300">HF SPECTRUM</span>
          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
            {fixMode ? 'FIX' : 'CTR'}
          </span>
          <span className="rounded bg-rose-500/25 px-1.5 py-0.5 font-mono text-[10px] text-rose-200">
            {activeVfo === 'A' ? 'MAIN' : 'SUB'}
          </span>
          {hold && (
            <span className="rounded bg-amber-500/25 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
              HOLD
            </span>
          )}
        </div>
        <span className="font-mono text-[10.5px] text-slate-300 tabular-nums">
          AF 16kHz · ±{spanKhz}kHz
        </span>
      </div>

      <div className={`grid gap-2 ${dualScope ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {/* MAIN VFO-A Scope */}
        <div
          onClick={() => onSelectVfo?.('A')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onSelectVfo?.('A')}
          className={`relative cursor-pointer overflow-hidden rounded-lg border ${
            activeVfo === 'A' ? 'border-amber-400/80' : 'border-slate-700/80'
          } bg-[#030c22]`}
        >
          <div className="pointer-events-none flex items-center justify-between bg-[#061530]/90 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-slate-200 tabular-nums">
            <span>{formatEdgeMhz(mainHz - spanHz)}</span>
            <span className="text-amber-300">A</span>
            <span>{formatEdgeMhz(mainHz + spanHz)}</span>
          </div>
          <canvas
            ref={mainCanvasRef}
            width={360}
            height={118}
            className="block h-[96px] w-full sm:h-[108px]"
            aria-label="Spektrum HF VFO-A"
          />
        </div>

        {/* SUB VFO-B Scope */}
        {dualScope && (
          <div
            onClick={() => onSelectVfo?.('B')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onSelectVfo?.('B')}
            className={`relative cursor-pointer overflow-hidden rounded-lg border ${
              activeVfo === 'B' ? 'border-emerald-400/80' : 'border-slate-700/80'
            } bg-[#030c22]`}
          >
            <div className="pointer-events-none flex items-center justify-between bg-[#061530]/90 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-slate-200 tabular-nums">
              <span>{formatEdgeMhz(subHz - spanHz)}</span>
              <span className="text-emerald-300">B</span>
              <span>{formatEdgeMhz(subHz + spanHz)}</span>
            </div>
            <canvas
              ref={subCanvasRef}
              width={360}
              height={118}
              className="block h-[96px] w-full sm:h-[108px]"
              aria-label="Spektrum HF VFO-B"
            />
          </div>
        )}
      </div>

      {/* 5-Button Scope Bar */}
      <div className="mt-2.5 grid grid-cols-5 gap-1.5">
        <button
          type="button"
          onClick={onCycleSpan}
          className="min-h-[38px] rounded-lg border border-slate-700 bg-[#141f31] text-[11px] font-bold tracking-wide text-slate-200 transition hover:border-slate-500 active:scale-95"
        >
          SPAN
        </button>
        <button
          type="button"
          onClick={onToggleHold}
          className={`min-h-[38px] rounded-lg border text-[11px] font-bold tracking-wide transition active:scale-95 ${
            hold
              ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
              : 'border-slate-700 bg-[#141f31] text-slate-200 hover:border-slate-500'
          }`}
        >
          HOLD
        </button>
        <button
          type="button"
          onClick={onToggleFix}
          className={`min-h-[38px] rounded-lg border text-[11px] font-bold tracking-wide transition active:scale-95 ${
            fixMode
              ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
              : 'border-slate-700 bg-[#141f31] text-slate-200 hover:border-slate-500'
          }`}
        >
          FIX
        </button>
        <button
          type="button"
          onClick={() => onSetDual(false)}
          className={`min-h-[38px] rounded-lg border text-[11px] font-bold tracking-wide transition active:scale-95 ${
            !dualScope
              ? 'border-sky-400 bg-sky-500 text-slate-950'
              : 'border-slate-700 bg-[#141f31] text-slate-200 hover:border-slate-500'
          }`}
        >
          A/B
        </button>
        <button
          type="button"
          onClick={() => onSetDual(true)}
          className={`min-h-[38px] rounded-lg border text-[11px] font-bold tracking-wide transition active:scale-95 ${
            dualScope
              ? 'border-sky-400 bg-sky-500 text-slate-950'
              : 'border-slate-700 bg-[#141f31] text-slate-200 hover:border-slate-500'
          }`}
        >
          DUAL
        </button>
      </div>
    </div>
  );
};
