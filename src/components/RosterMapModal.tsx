import React, { useState } from 'react';
import { Globe2, MapPin, Radio, RefreshCw, Users, X } from 'lucide-react';
import { ChannelRoster, ChannelUser } from '../lib/wsClient';
import { WORLD_MAP_PATH } from '../lib/worldMapPath';

interface RosterMapModalProps {
  open: boolean;
  joined: boolean;
  currentCh: string;
  users: ChannelUser[];
  talker: string | null;
  roster: ChannelRoster;
  onClose: () => void;
  onRefresh: () => void;
  onSwitchChannel: (ch: string, band?: string) => void;
}

const projectPoint = ([lat, lon]: [number, number]): [number, number] => [
  520 + (lon - 10) * 2.6,
  1649 + (70 - Math.max(-45, Math.min(68, lat))) * 2.58
];

const MAP_VIEWS = {
  id: {
    label: 'INDONESIA',
    viewBox: '718 1784 176 96',
    strokeWidth: 0.45,
    pinOuter: 3.4,
    pinOuterTalk: 4.8,
    pinInner: 1.5,
    arcWidth: 0.85,
    arcDash: '2.2 1.6',
    fontSize: 5.2,
    labelOffsetY: -5.4,
    arcLift: 14,
    equatorY: 1649 + 70 * 2.58 // ~1829.6
  },
  world: {
    label: 'DUNIA',
    viewBox: '26 1614 936 357',
    strokeWidth: 1,
    pinOuter: 12,
    pinOuterTalk: 17,
    pinInner: 5.5,
    arcWidth: 2.5,
    arcDash: '6 5',
    fontSize: 20,
    labelOffsetY: -16,
    arcLift: 65,
    equatorY: 1649 + 70 * 2.58
  }
} as const;

const ID_LABELS: Array<{ name: string; pos: [number, number] }> = [
  { name: 'SUMATERA', pos: [-0.2, 101.2] },
  { name: 'JAWA', pos: [-7.2, 109.8] },
  { name: 'KALIMANTAN', pos: [0.5, 114.2] },
  { name: 'SULAWESI', pos: [-1.8, 120.5] },
  { name: 'BALI/NT', pos: [-8.7, 118.8] },
  { name: 'MALUKU', pos: [-2.8, 129.0] },
  { name: 'PAPUA', pos: [-4.2, 136.5] }
];

export const RosterMapModal: React.FC<RosterMapModalProps> = ({
  open,
  joined,
  currentCh,
  users,
  talker,
  roster,
  onClose,
  onRefresh,
  onSwitchChannel
}) => {
  const [mapScope, setMapScope] = useState<'id' | 'world'>('id');

  if (!open) return null;

  const cfg = MAP_VIEWS[mapScope];
  const channels = Object.keys(roster).sort((a, b) => parseFloat(a) - parseFloat(b));
  const totalOnline = channels.reduce((acc, ch) => acc + (roster[ch]?.length || 0), 0);
  const located = users.filter((u): u is ChannelUser & { pos: [number, number] } =>
    Array.isArray(u.pos)
  );
  const activeStation = located.find((u) => u.call === talker) || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Daftar Stasiun QRV dan Peta"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-emerald-400/35 bg-[#101929] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-white">STASIUN QRV ({totalOnline})</h2>
              <p className="text-[11px] text-slate-400">
                Peta wilayah Indonesia &amp; daftar aktif semua kanal
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!joined}
              onClick={onRefresh}
              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-[11px] font-semibold text-slate-200 hover:border-sky-400 disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Segarkan</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup daftar QRV"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto p-4">
          <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-[#061224]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#09162a] px-3 py-2 text-[11px]">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                {mapScope === 'id' ? (
                  <MapPin className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Globe2 className="h-3.5 w-3.5 text-sky-400" />
                )}
                <span>Peta {mapScope === 'id' ? 'Nusantara' : 'Dunia'}</span>
                <span className="ml-1 font-mono text-slate-400">({located.length} titik)</span>
              </div>

              <div className="flex overflow-hidden rounded-lg border border-slate-700 bg-slate-900/90">
                <button
                  type="button"
                  onClick={() => setMapScope('id')}
                  className={`min-h-[30px] px-2.5 text-[10.5px] font-bold tracking-wide transition ${
                    mapScope === 'id'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  INDONESIA
                </button>
                <button
                  type="button"
                  onClick={() => setMapScope('world')}
                  className={`min-h-[30px] px-2.5 text-[10.5px] font-bold tracking-wide transition ${
                    mapScope === 'world'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  DUNIA
                </button>
              </div>
            </div>

            <svg
              viewBox={cfg.viewBox}
              className="block h-auto w-full"
              role="img"
              aria-label={`Peta ${mapScope === 'id' ? 'Indonesia' : 'dunia'} posisi stasiun QSO`}
            >
              <rect
                x={mapScope === 'id' ? 718 : 26}
                y={mapScope === 'id' ? 1784 : 1614}
                width={mapScope === 'id' ? 176 : 936}
                height={mapScope === 'id' ? 96 : 357}
                fill="#061224"
              />
              {/* Khatulistiwa / Equator guide */}
              <line
                x1={mapScope === 'id' ? 718 : 26}
                y1={cfg.equatorY}
                x2={mapScope === 'id' ? 894 : 962}
                y2={cfg.equatorY}
                stroke="#38bdf8"
                strokeOpacity="0.18"
                strokeWidth={mapScope === 'id' ? 0.3 : 1}
                strokeDasharray={mapScope === 'id' ? '2 2' : '8 8'}
              />

              <path
                d={WORLD_MAP_PATH}
                fill="#1f4668"
                stroke="#4a84b0"
                strokeWidth={cfg.strokeWidth}
                fillRule="evenodd"
              />

              {mapScope === 'id' &&
                ID_LABELS.map((reg) => {
                  const [rx, ry] = projectPoint(reg.pos);
                  return (
                    <text
                      key={reg.name}
                      x={rx}
                      y={ry}
                      textAnchor="middle"
                      fontSize="3.4"
                      fontWeight="600"
                      fill="#93c5fd"
                      opacity="0.55"
                    >
                      {reg.name}
                    </text>
                  );
                })}

              {located.map((u) => {
                const [x, y] = projectPoint(u.pos);
                const isTalking = u.call === talker;
                const arc =
                  activeStation && u !== activeStation
                    ? (() => {
                        const [ax, ay] = projectPoint(activeStation.pos);
                        return `M${ax} ${ay} Q${(ax + x) / 2} ${Math.min(ay, y) - cfg.arcLift} ${x} ${y}`;
                      })()
                    : null;
                return (
                  <g key={u.call}>
                    {arc && (
                      <path
                        d={arc}
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth={cfg.arcWidth}
                        strokeDasharray={cfg.arcDash}
                        opacity="0.9"
                      />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={isTalking ? cfg.pinOuterTalk : cfg.pinOuter}
                      fill={isTalking ? '#f59e0b' : '#38bdf8'}
                      opacity="0.45"
                    />
                    <circle cx={x} cy={y} r={cfg.pinInner} fill="#f8fafc" />
                    <text
                      x={x}
                      y={y + cfg.labelOffsetY}
                      textAnchor="middle"
                      fontSize={cfg.fontSize}
                      fontWeight="700"
                      fill="#fef08a"
                    >
                      {u.call}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="border-t border-slate-800/80 bg-[#07111f] px-3 py-1.5 text-[10.5px] text-slate-400">
              Default zoom ke <span className="font-semibold text-sky-300">Indonesia (Sabang–Merauke)</span> · garis putus-putus = khatulistiwa (0°). Pilih <span className="font-semibold text-slate-200">DUNIA</span> untuk melihat stasiun luar negeri.
            </div>
          </div>

          {!joined ? (
            <div className="rounded-xl border border-dashed border-slate-700 p-5 text-center text-xs text-slate-400">
              Sambungkan ke server terlebih dahulu untuk melihat daftar stasiun QRV.
            </div>
          ) : channels.length === 0 ? (
            <div className="rounded-xl border border-slate-800 p-5 text-center text-xs text-slate-400">
              Belum ada stasiun lain yang online.
            </div>
          ) : (
            <div className="space-y-2.5">
              {channels.map((ch) => {
                const list = roster[ch] || [];
                const active = ch === currentCh;
                const bandLabel = list[0]?.band;
                return (
                  <div
                    key={ch}
                    className={`rounded-xl border p-3 ${
                      active ? 'border-sky-400/50 bg-sky-500/10' : 'border-slate-800 bg-slate-900/60'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-white">{ch} MHz</span>
                        {bandLabel && <span className="ml-2 text-[11px] text-slate-400">{bandLabel}</span>}
                      </div>
                      <button
                        type="button"
                        disabled={active}
                        onClick={() => {
                          onSwitchChannel(ch, bandLabel);
                          onClose();
                        }}
                        className={`min-h-[32px] rounded-lg border px-2.5 text-[11px] font-bold ${
                          active
                            ? 'border-sky-400/35 bg-sky-500/20 text-sky-200'
                            : 'border-slate-700 bg-slate-800 text-slate-100 hover:border-sky-400'
                        }`}
                      >
                        {active ? 'Aktif' : 'Pindah'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {list.map((u) => (
                        <span
                          key={u.call}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold ${
                            u.talk
                              ? 'border-rose-400/45 bg-rose-500/15 text-rose-200'
                              : 'border-slate-700 bg-slate-950/70 text-slate-200'
                          }`}
                        >
                          <Radio className={`h-3 w-3 ${u.talk ? 'text-rose-400' : 'text-emerald-400'}`} />
                          {u.call}
                          {u.talk ? ' · TX' : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
