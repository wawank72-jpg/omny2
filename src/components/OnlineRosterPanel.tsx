import React from 'react';
import { RefreshCw, Radio, Users } from 'lucide-react';
import { ChannelRoster } from '../lib/wsClient';

interface OnlineRosterPanelProps {
  joined: boolean;
  currentCh: string;
  roster: ChannelRoster;
  onRefresh: () => void;
  onSwitchChannel: (ch: string, band?: string) => void;
}

export const OnlineRosterPanel: React.FC<OnlineRosterPanelProps> = ({
  joined,
  currentCh,
  roster,
  onRefresh,
  onSwitchChannel
}) => {
  const channels = Object.keys(roster).sort((a, b) => parseFloat(a) - parseFloat(b));
  const totalOnline = channels.reduce((acc, ch) => acc + (roster[ch]?.length || 0), 0);

  return (
    <section className="rounded-2xl border border-slate-700/60 bg-gradient-to-b from-[#131d2f] to-[#0d1524] p-4 shadow-lg">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-emerald-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Stasiun Online ({totalOnline})
          </h2>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={!joined}
          className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/80 px-2.5 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400/45 disabled:opacity-45"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Segarkan</span>
        </button>
      </div>

      {!joined ? (
        <div className="rounded-xl border border-dashed border-slate-700/70 bg-slate-900/40 px-4 py-6 text-center text-xs text-slate-400">
          Sambungkan ke server untuk melihat kanal aktif dan pindah frekuensi dengan satu ketukan.
        </div>
      ) : channels.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-5 text-center text-xs text-slate-400">
          Belum ada stasiun lain yang terhubung.
        </div>
      ) : (
        <div className="max-h-[260px] space-y-2.5 overflow-y-auto pr-1">
          {channels.map((ch) => {
            const list = roster[ch] || [];
            const isCurrent = ch === currentCh;
            const bandLabel = list[0]?.band;
            return (
              <div
                key={ch}
                className={`rounded-xl border p-3 ${
                  isCurrent
                    ? 'border-sky-400/40 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-900/55'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-slate-100 tabular-nums">
                      {ch} MHz
                    </div>
                    {bandLabel && (
                      <div className="text-[10px] text-slate-400">{bandLabel}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => onSwitchChannel(ch, bandLabel)}
                    className={`min-h-[32px] rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                      isCurrent
                        ? 'border-sky-400/30 bg-sky-500/15 text-sky-200'
                        : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-sky-400/50 hover:text-white'
                    }`}
                  >
                    {isCurrent ? 'Aktif' : 'Pindah'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {list.map((u) => (
                    <span
                      key={u.call}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold ${
                        u.talk
                          ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                          : 'border-slate-700/70 bg-slate-950/60 text-slate-200'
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
    </section>
  );
};
