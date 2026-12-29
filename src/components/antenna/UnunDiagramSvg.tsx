import { UnunRatio, UnunSpec } from '../../lib/antennaPhysics';

interface UnunDiagramSvgProps {
  unun: UnunSpec;
  heightM: number;
  radialCount: number;
  radialLengthCm: number;
  onSelectRatio: (ratio: UnunRatio) => void;
  autoUnun: boolean;
  onToggleAuto: () => void;
}

export function UnunDiagramSvg({
  unun,
  heightM,
  radialCount,
  radialLengthCm,
  onSelectRatio,
  autoUnun,
  onToggleAuto
}: UnunDiagramSvgProps) {
  const cx = 200;
  const cy = 128;
  const outerR = 72;
  const innerR = 40;
  const ratios: UnunRatio[] = [1, 2, 4, 9];

  // Draw clean winding passes around the toroid ring
  const turnCount = unun.ratio === 1 ? 11 : unun.ratio === 2 ? 12 : unun.ratio === 4 ? 12 : 9;
  const wireColors =
    unun.ratio === 1
      ? ['#0F172A']
      : unun.ratio === 2
        ? ['#B45309', '#2563EB']
        : unun.ratio === 4
          ? ['#B45309', '#0F172A']
          : ['#B45309', '#2563EB', '#059669'];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-800">Diagram Lilitan Toroid UNUN &amp; Choke</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono text-slate-500">{unun.coreRecommendation}</span>
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
          {ratios.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onSelectRatio(r)}
              className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                unun.ratio === r && !autoUnun
                  ? 'bg-white text-blue-700 shadow-xs'
                  : unun.ratio === r && autoUnun
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r}:1
            </button>
          ))}
          <button
            type="button"
            onClick={onToggleAuto}
            className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              autoUnun ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Auto
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-4 bg-white border border-slate-200 rounded-lg p-4 items-center">
        <svg
          viewBox="0 0 400 256"
          className="w-full h-auto max-h-[250px]"
          role="img"
          aria-label={`Diagram pengkabelan toroid ${unun.label}`}
        >
          {/* Ferrite core double-stack rim */}
          <circle cx={cx} cy={cy + 6} r={outerR} fill="#1E293B" />
          <circle cx={cx} cy={cy} r={outerR} fill="#334155" stroke="#0F172A" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r={innerR} fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />

          {/* Stacked core label inside center hole */}
          <text x={cx} y={cy - 4} textAnchor="middle" className="fill-slate-800 text-[10px] font-mono font-bold">
            {unun.ratio === 1 ? 'FT240-31' : 'FT240-43'}
          </text>
          <text x={cx} y={cy + 9} textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
            {unun.coreCount}× INTI
          </text>

          {/* Winding passes distributed cleanly around toroid with crossover gap */}
          {Array.from({ length: turnCount }).map((_, i) => {
            const half = Math.ceil(turnCount / 2);
            const isFirstHalf = i < half;
            const startAng = isFirstHalf ? 115 : -65;
            const span = isFirstHalf ? 130 : 130;
            const idx = isFirstHalf ? i : i - half;
            const cnt = isFirstHalf ? half : turnCount - half;
            const angDeg = startAng + (span * idx) / Math.max(1, cnt - 1);
            const rad = (angDeg * Math.PI) / 180;
            const xIn = cx + Math.cos(rad) * (innerR - 3);
            const yIn = cy + Math.sin(rad) * (innerR - 3);
            const xOut = cx + Math.cos(rad) * (outerR + 4);
            const yOut = cy + Math.sin(rad) * (outerR + 4);

            return (
              <g key={i}>
                {wireColors.map((col, wIdx) => {
                  const off = (wIdx - (wireColors.length - 1) / 2) * 3.1;
                  const nx = -Math.sin(rad) * off;
                  const ny = Math.cos(rad) * off;
                  return (
                    <line
                      key={wIdx}
                      x1={xIn + nx}
                      y1={yIn + ny}
                      x2={xOut + nx}
                      y2={yOut + ny}
                      stroke={col}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Crossover bridge across top/middle */}
          <path
            d={`M ${cx - 46} ${cy - 44} C ${cx - 12} ${cy - 18}, ${cx + 12} ${cy + 18}, ${cx + 46} ${cy + 44}`}
            fill="none"
            stroke="#94A3B8"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />

          {/* SO-239 Coax Input (Bottom-Left) */}
          <line x1={cx - 52} y1={cy + 68} x2={82} y2={224} stroke="#0F172A" strokeWidth="2.6" />
          <line x1={cx - 38} y1={cy + 74} x2={116} y2={224} stroke="#64748B" strokeWidth="2" />
          <rect x={44} y={214} width={88} height={28} rx={4} fill="#F1F5F9" stroke="#334155" strokeWidth="1.2" />
          <text x={88} y={226} textAnchor="middle" className="fill-slate-900 text-[9.5px] font-mono font-bold">
            SO-239 (50 Ω)
          </text>
          <text x={88} y={237} textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
            PIN · GND
          </text>

          {/* Radiator Terminal (Top-Right) */}
          <line x1={cx + 52} y1={cy - 68} x2={316} y2={38} stroke="#B45309" strokeWidth="2.6" />
          <rect x={282} y={14} width={104} height={28} rx={4} fill="#FFFBEB" stroke="#B45309" strokeWidth="1.2" />
          <text x={334} y={26} textAnchor="middle" className="fill-amber-900 text-[9.5px] font-mono font-bold">
            RADIATOR {heightM.toFixed(1)} m
          </text>
          <text x={334} y={37} textAnchor="middle" className="fill-amber-700 text-[8.5px] font-mono">
            Baut SS304 M6
          </text>

          {/* Radial / Counterpoise Terminal (Bottom-Right) */}
          <line x1={cx + 56} y1={cy + 64} x2={316} y2={224} stroke="#2563EB" strokeWidth="2.6" />
          <rect x={282} y={214} width={104} height={28} rx={4} fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.2" />
          <text x={334} y={226} textAnchor="middle" className="fill-blue-900 text-[9.5px] font-mono font-bold">
            {radialCount}× RADIAL
          </text>
          <text x={334} y={237} textAnchor="middle" className="fill-blue-700 text-[8.5px] font-mono">
            Panjang {radialLengthCm} cm
          </text>
        </svg>

        <div className="space-y-3 text-xs">
          <div>
            <div className="text-slate-500">Topologi &amp; Rasio</div>
            <div className="text-base font-semibold text-slate-900 mt-0.5">{unun.label}</div>
            <div className="text-slate-600 mt-0.5">{unun.topology}</div>
          </div>

          <dl className="divide-y divide-slate-100 border-t border-b border-slate-200">
            <div className="flex justify-between py-2 gap-3">
              <dt className="text-slate-500">Inti Ferit</dt>
              <dd className="font-mono font-medium text-slate-900 text-right">{unun.coreRecommendation}</dd>
            </div>
            <div className="flex justify-between py-2 gap-3">
              <dt className="text-slate-500">Kawat Lilitan</dt>
              <dd className="font-mono text-slate-900 text-right">{unun.wireSpec}</dd>
            </div>
            <div className="flex justify-between py-2 gap-3">
              <dt className="text-slate-500">Lilitan</dt>
              <dd className="font-mono font-medium text-slate-900 text-right">{unun.windingsDetail}</dd>
            </div>
            <div className="flex justify-between py-2 gap-3">
              <dt className="text-slate-500">Kapasitas Daya</dt>
              <dd className="font-mono font-medium text-slate-900 text-right tabular-nums">
                {unun.maxPowerSsbW} W SSB · {unun.maxPowerDigitalW} W FT8/CW
              </dd>
            </div>
            <div className="flex justify-between py-2 gap-3">
              <dt className="text-slate-500">Rugi Sisipan</dt>
              <dd className="font-mono text-slate-900 text-right tabular-nums">
                {unun.estimatedLossDb.toFixed(2)} dB ({unun.lossW.toFixed(1)} W panas)
              </dd>
            </div>
          </dl>

          <p className="text-[11.5px] leading-relaxed text-slate-600">
            Tip 200 W: Bungkus inti FT240 dengan lakban Kapton / isolasi fiberglass sebelum melilit, lalu pasang
            <span className="font-medium text-slate-900"> 1:1 common-mode choke (FT240-31)</span> tepat di bawah box UNUN agar arus balik RF tidak masuk ke ruang radio.
          </p>
        </div>
      </div>
    </div>
  );
}
