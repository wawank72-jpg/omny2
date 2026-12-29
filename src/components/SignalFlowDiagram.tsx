import { useState } from 'react';
import { ArrowLeftRight, Globe, Radio, Server, Smartphone, SlidersHorizontal } from 'lucide-react';
import { FLOW_NODES, FlowNode } from './gatewayData';

function NodeIcon({ id }: { id: string }) {
  switch (id) {
    case 'user-hp':
      return <Smartphone className="h-5 w-5" />;
    case 'wss-server':
      return <Server className="h-5 w-5" />;
    case 'node-gw':
      return <Globe className="h-5 w-5" />;
    case 'interface':
      return <SlidersHorizontal className="h-5 w-5" />;
    default:
      return <Radio className="h-5 w-5" />;
  }
}

export function SignalFlowDiagram() {
  const [selectedId, setSelectedId] = useState<string>('wss-server');
  const active: FlowNode = FLOW_NODES.find((n) => n.id === selectedId) || FLOW_NODES[0];

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-slate-900">
            Diagram Alur Sinyal Dua Arah
          </h3>
          <p className="mt-0.5 text-sm text-slate-600">
            Klik setiap blok untuk melihat peran teknis dan parameternya pada arsitektur QSO.MY.ID.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500">
          HP → Internet → Node Rumah → HT 2m (dan sebaliknya)
        </span>
      </div>

      {/* Interactive horizontal flow grid */}
      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-5">
        {FLOW_NODES.map((node, idx) => {
          const isSelected = node.id === selectedId;
          return (
            <div key={node.id} className="relative flex flex-col">
              <button
                type="button"
                onClick={() => setSelectedId(node.id)}
                className={`group flex h-full flex-col justify-between rounded-md border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-400 hover:bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isSelected ? 'text-blue-700' : 'text-slate-500'
                      }`}
                    >
                      {node.step}. {node.direction}
                    </span>
                    <span className={isSelected ? 'text-blue-700' : 'text-slate-500'}>
                      <NodeIcon id={node.id} />
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-semibold leading-snug text-slate-900">
                    {node.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">{node.subtitle}</p>
                </div>

                <div className="mt-4 border-t border-slate-200/80 pt-2.5">
                  <p className="text-[11px] text-slate-500">{node.metricLabel}</p>
                  <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {node.metricValue}
                  </p>
                </div>
              </button>

              {idx < FLOW_NODES.length - 1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none hidden md:flex items-center justify-center absolute -right-3 top-1/2 z-10 h-6 w-6 -translate-y-1/2 rounded-full border border-slate-200 bg-white text-slate-500"
                >
                  <ArrowLeftRight className="h-3 w-3" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected node explanation */}
      <div className="mt-4 grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <p className="font-mono text-xs font-semibold text-blue-700">
            Blok {active.step} · {active.title}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">{active.detail}</p>
        </div>
        <div className="sm:border-l sm:border-slate-200 sm:pl-5 sm:text-right">
          <p className="text-xs text-slate-500">{active.metricLabel}</p>
          <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
            {active.metricValue}
          </p>
        </div>
      </div>

      {/* Two-way signal summary line */}
      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 text-xs text-slate-600 sm:grid-cols-2">
        <p>
          <span className="font-semibold text-slate-900">Arah TX (HP → HT):</span>{' '}
          Suara dari HP Anda dikirim lewat WSS → diputar di HP Gateway → masuk pin Mic HT → memicu VOX/PTT → memancar 2m FM.
        </p>
        <p>
          <span className="font-semibold text-slate-900">Arah RX (HT → HP):</span>{' '}
          Sinyal 2m FM masuk antena luar → keluar pin Speaker HT → melewati isolator ke Mic HP Gateway → dikirim lewat WSS ke HP Anda.
        </p>
      </div>
    </div>
  );
}
