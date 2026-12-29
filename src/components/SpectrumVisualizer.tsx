import React, { useEffect, useRef } from 'react';
import { QsoAudioEngine } from '../lib/audioEngine';

interface SpectrumVisualizerProps {
  audioEngine: QsoAudioEngine;
  isTx: boolean;
  isRx: boolean;
  micMuted: boolean;
}

const S_COLORS = [
  '#2563eb', '#0284c7', '#0ea5e9', '#06b6d4', '#14b8a6',
  '#10b981', '#22c55e', '#84cc16', '#eab308', '#f59e0b',
  '#f97316', '#ef4444', '#f43f5e'
];

export const SpectrumVisualizer: React.FC<SpectrumVisualizerProps> = ({
  audioEngine,
  isTx,
  isRx,
  micMuted
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const segRefs = useRef<Array<HTMLDivElement | null>>([]);
  const wfRef = useRef<Uint8Array[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      const activeAnalyser =
        isTx && !micMuted
          ? audioEngine.getAnalyser('tx')
          : isRx
            ? audioEngine.getAnalyser('rx')
            : null;

      let level = 0;
      let bins: Uint8Array<ArrayBuffer> | null = null;
      if (activeAnalyser) {
        const wave = new Uint8Array(activeAnalyser.fftSize);
        activeAnalyser.getByteTimeDomainData(wave);
        let sum = 0;
        for (let i = 0; i < wave.length; i++) {
          const d = wave[i] - 128;
          sum += d * d;
        }
        level = Math.min(1, Math.sqrt(sum / wave.length) / 36);
        bins = new Uint8Array(new ArrayBuffer(activeAnalyser.frequencyBinCount));
        activeAnalyser.getByteFrequencyData(bins);
      }

      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#050a14';
          ctx.fillRect(0, 0, w, h);

          // Subtle OLED gridlines
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
          ctx.lineWidth = 1;
          for (let g = 1; g < 4; g++) {
            const gy = Math.round((h * 0.54 * g) / 4) + 0.5;
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
            ctx.stroke();
          }

          const barCount = 48;
          const gap = 3;
          const bw = (w - gap * (barCount - 1)) / barCount;
          const row = new Uint8Array(barCount);

          for (let i = 0; i < barCount; i++) {
            const val = bins ? bins[Math.min(bins.length - 1, 1 + i)] : 0;
            row[i] = val;
            const bh = Math.max(3, (val / 255) * (h * 0.5));
            const x = i * (bw + gap);
            const y = h * 0.54 - bh;
            ctx.fillStyle = isTx ? '#fb7185' : isRx ? '#fbbf24' : '#38bdf8';
            ctx.fillRect(x, y, bw, bh);
          }

          // Divider between spectrum and waterfall
          ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
          ctx.fillRect(0, h * 0.56, w, 1);

          // Real-audio waterfall history
          const wf = wfRef.current;
          wf.unshift(row);
          if (wf.length > 26) wf.pop();
          const rowH = (h * 0.42) / 26;
          for (let r = 0; r < wf.length; r++) {
            const line = wf[r];
            const y = h * 0.58 + r * rowH;
            for (let c = 0; c < barCount; c++) {
              const v = line[c] / 255;
              if (v < 0.05) continue;
              ctx.fillStyle = isTx
                ? `rgba(244, 63, 94, ${0.18 + v * 0.78})`
                : isRx
                  ? `rgba(245, 158, 11, ${0.18 + v * 0.78})`
                  : `rgba(56, 189, 248, ${0.14 + v * 0.72})`;
              ctx.fillRect(c * (bw + gap), y, bw, Math.max(1.5, rowH));
            }
          }
        }
      }

      const lit = Math.round(level * S_COLORS.length);
      for (let i = 0; i < S_COLORS.length; i++) {
        const el = segRefs.current[i];
        if (el) el.style.backgroundColor = i < lit ? S_COLORS[i] : '#1c2638';
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [audioEngine, isTx, isRx, micMuted]);

  return (
    <div className="mt-3">
      <div className="relative overflow-hidden rounded-xl border border-slate-800/90 bg-[#050a14]">
        <canvas
          ref={canvasRef}
          width={640}
          height={156}
          className="block h-[108px] w-full"
          aria-label="Spektrum dan waterfall audio real-time"
        />
        <div className="pointer-events-none flex items-center justify-between border-t border-slate-800/80 bg-[#070d19]/90 px-2.5 py-1 font-mono text-[10px] text-slate-400">
          <span>AF-FFT 16kHz</span>
          <span>{isTx ? 'MONITOR TX' : isRx ? 'AUDIO RX' : 'STANDBY'}</span>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-13 gap-1" aria-label="S-Meter">
        {S_COLORS.map((_, i) => (
          <div
            key={i}
            ref={(node) => {
              segRefs.current[i] = node;
            }}
            className="h-2 rounded-[2px] bg-[#1c2638] transition-colors duration-75"
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400 tabular-nums">
        <span>S1</span>
        <span>S3</span>
        <span>S5</span>
        <span>S7</span>
        <span>S9</span>
        <span>+20</span>
        <span>+40 dB</span>
      </div>
    </div>
  );
};
