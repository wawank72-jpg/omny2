import React from 'react';
import { Globe2 } from 'lucide-react';
import { ChannelUser } from '../lib/wsClient';
import { WORLD_MAP_PATH } from '../lib/worldMapPath';

interface WorldMapCardProps {
  users: ChannelUser[];
  talker: string | null;
}

const projectPoint = ([lat, lon]: [number, number]): [number, number] => [
  520 + (lon - 10) * 2.6,
  1649 + (70 - Math.max(-45, Math.min(68, lat))) * 2.58
];

export const WorldMapCard: React.FC<WorldMapCardProps> = ({ users, talker }) => {
  const located = users.filter((u): u is ChannelUser & { pos: [number, number] } =>
    Array.isArray(u.pos)
  );
  const activeStation = located.find((u) => u.call === talker) || null;

  return (
    <section className="rounded-2xl border border-slate-700/60 bg-gradient-to-b from-[#131d2f] to-[#0d1524] p-4 shadow-lg">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-sky-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Peta Stasiun Aktif
          </h2>
        </div>
        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
          {located.length} titik lokasi
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#07101d]">
        <svg
          viewBox="26 1614 936 357"
          className="block h-auto w-full"
          role="img"
          aria-label="Peta dunia posisi perkiraan stasiun online"
        >
          <rect x="26" y="1614" width="936" height="357" fill="#07101d" />
          <path
            d={WORLD_MAP_PATH}
            fill="#1a334c"
            stroke="#2b4f70"
            strokeWidth="1"
            fillRule="evenodd"
          />
          {located.map((u) => {
            const [x, y] = projectPoint(u.pos);
            const isTalking = u.call === talker;
            const arc =
              activeStation && u !== activeStation
                ? (() => {
                    const [ax, ay] = projectPoint(activeStation.pos);
                    return `M${ax} ${ay} Q${(ax + x) / 2} ${Math.min(ay, y) - 65} ${x} ${y}`;
                  })()
                : null;

            return (
              <g key={u.call}>
                {arc && (
                  <path
                    d={arc}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                    strokeDasharray="6 5"
                    opacity="0.85"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isTalking ? 17 : 12}
                  fill={isTalking ? '#f59e0b' : '#38bdf8'}
                  opacity="0.4"
                />
                <circle cx={x} cy={y} r="6" fill="#e0f2fe" />
                <text
                  x={x}
                  y={y - 16}
                  textAnchor="middle"
                  fontSize="20"
                  fontWeight="600"
                  fill="#f8fafc"
                >
                  {u.call}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="mt-2 text-[11px] text-slate-400">
        Hanya menampilkan koordinat perkiraan (dibulatkan) dari operator yang mengaktifkan izin lokasi.
      </p>
    </section>
  );
};
