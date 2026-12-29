import React from 'react';

interface AnalogMeterProps {
  title: string;
  accentLabel: string;
  valueLabel: string;
  level: number; // 0..1
  accentColor: 'cyan' | 'amber';
}

export const AnalogMeter: React.FC<AnalogMeterProps> = ({
  title,
  accentLabel,
  valueLabel,
  level,
  accentColor
}) => {
  const clamped = Math.max(0, Math.min(1, level));
  // Needle sweep from -48 deg (S1) to +48 deg (+60)
  const angle = -48 + clamped * 96;
  const cx = 110;
  const cy = 78;
  const len = 56;
  const rad = ((angle - 90) * Math.PI) / 180;
  const nx = cx + len * Math.cos(rad);
  const ny = cy + len * Math.sin(rad);

  const labelColor = accentColor === 'cyan' ? 'text-sky-300' : 'text-amber-300';
  const glowColor = accentColor === 'cyan' ? '#38bdf8' : '#38bdf8';

  return (
    <div className="rounded-xl border border-slate-700/75 bg-gradient-to-b from-[#131d2d] to-[#0b1320] px-2.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      <div className="flex items-baseline justify-between gap-1 text-[11px] font-bold tracking-wide">
        <span className="truncate text-slate-300">
          {title} <span className={labelColor}>{accentLabel}</span>
        </span>
        <span className={`shrink-0 font-mono tabular-nums ${labelColor}`}>{valueLabel}</span>
      </div>

      <svg
        viewBox="0 0 220 76"
        className="mt-1 block h-[58px] w-full overflow-visible sm:h-[64px]"
        aria-label={`${title} ${accentLabel} ${valueLabel}`}
      >
        {/* Left arc (1..9) */}
        <path
          d="M 46 58 A 72 72 0 0 1 124 22"
          fill="none"
          stroke="#475569"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M 46 58 A 72 72 0 0 1 124 22"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="1.5"
          strokeDasharray="2 7"
        />
        {/* Right over-range arc (+20..+60) */}
        <path
          d="M 127 22 A 72 72 0 0 1 174 58"
          fill="none"
          stroke="#ef4444"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Crisp readable scale numbers */}
        <text x="36" y="55" fill="#cbd5e1" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          1
        </text>
        <text x="53" y="34" fill="#cbd5e1" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          3
        </text>
        <text x="77" y="20" fill="#cbd5e1" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          5
        </text>
        <text x="102" y="15" fill="#cbd5e1" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          7
        </text>
        <text x="128" y="20" fill="#f87171" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          +20
        </text>
        <text x="151" y="35" fill="#f87171" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          +40
        </text>
        <text x="166" y="55" fill="#f87171" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          +60
        </text>

        {/* Glowing Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke={glowColor}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke="#e0f2fe"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="6.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
      </svg>
    </div>
  );
};
