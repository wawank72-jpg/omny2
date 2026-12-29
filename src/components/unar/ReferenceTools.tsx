import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { PHONETIC_ALPHABET, Q_CODES } from '../../data/unarData';

export function ReferenceTools() {
  const [query, setQuery] = useState('');
  const [activeRef, setActiveRef] = useState<'qcode' | 'phonetic' | 'calc'>('qcode');

  // Calculator state
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(50);
  const [freqMhz, setFreqMhz] = useState(145.5);

  const filteredQ = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return Q_CODES;
    return Q_CODES.filter(
      (item) =>
        item.code.includes(q) ||
        item.question.toUpperCase().includes(q) ||
        item.answer.toUpperCase().includes(q)
    );
  }, [query]);

  const currentAmp = resistance > 0 ? voltage / resistance : 0;
  const powerWatt = voltage * currentAmp;
  const fullWaveM = freqMhz > 0 ? 300 / freqMhz : 0;
  const halfWaveM = fullWaveM * 0.5;
  const quarterWaveCm = fullWaveM * 0.25 * 100;

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div
          role="tablist"
          aria-label="Pilih tabel referensi"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
        >
          {(
            [
              { id: 'qcode', label: 'Kode Q (16)' },
              { id: 'phonetic', label: 'Fonetik A–Z' },
              { id: 'calc', label: 'Kalkulator Radio' }
            ] as const
          ).map((tab) => {
            const active = activeRef === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveRef(tab.id)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeRef === 'qcode' && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari QRM, lokasi, daya..."
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>
        )}
      </div>

      {activeRef === 'qcode' && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <th className="w-24 px-5 py-3">Kode</th>
                <th className="px-5 py-3">Bentuk Pertanyaan</th>
                <th className="px-5 py-3">Arti Pernyataan / Jawaban</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredQ.map((row) => (
                <tr key={row.code} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-sm font-bold text-sky-700">
                    {row.code}
                  </td>
                  <td className="px-5 py-3 text-slate-700">{row.question}</td>
                  <td className="px-5 py-3 text-slate-600">{row.answer}</td>
                </tr>
              ))}
              {filteredQ.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-6 text-center text-sm text-slate-500">
                    Kode Q tidak ditemukan untuk kata kunci tersebut.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeRef === 'phonetic' && (
        <div className="grid grid-cols-2 gap-px bg-slate-200 sm:grid-cols-4 md:grid-cols-6">
          {PHONETIC_ALPHABET.map((item) => (
            <div key={item.letter} className="bg-white p-3.5">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-lg font-bold text-sky-700">{item.letter}</span>
                <span className="text-[11px] text-slate-400">{item.pronunciation}</span>
              </div>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">{item.word}</p>
            </div>
          ))}
        </div>
      )}

      {activeRef === 'calc' && (
        <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 md:grid-cols-2">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-5">
            <h4 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900">
              Kalkulator Hukum Ohm &amp; Daya
            </h4>
            <p className="mt-1 text-xs text-slate-600">
              Hitung cepat arus (I) dan daya listrik (P) dari tegangan dan hambatan beban.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Tegangan V (Volt)</span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={voltage}
                  onChange={(e) => setVoltage(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Hambatan R (Ohm)</span>
                <input
                  type="number"
                  min={0.1}
                  step={0.5}
                  value={resistance}
                  onChange={(e) => setResistance(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums"
                />
              </label>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4">
              <div>
                <p className="text-xs text-slate-500">Arus (I = V / R)</p>
                <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {currentAmp.toFixed(2)} <span className="text-xs font-normal text-slate-500">A</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Daya (P = V × I)</p>
                <p className="font-mono text-xl font-bold text-sky-700 tabular-nums">
                  {powerWatt.toFixed(2)} <span className="text-xs font-normal text-slate-500">W</span>
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-slate-200 bg-slate-50 p-5">
            <h4 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900">
              Kalkulator Panjang Gelombang Antena
            </h4>
            <p className="mt-1 text-xs text-slate-600">
              Perkiraan panjang teoritis ruang bebas (λ = 300 / f MHz) untuk merancang antena vertikal/dipole.
            </p>
            <label className="mt-4 block">
              <span className="text-xs font-medium text-slate-700">Frekuensi Kerja (MHz)</span>
              <input
                type="number"
                min={1}
                step={0.1}
                value={freqMhz}
                onChange={(e) => setFreqMhz(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums"
              />
            </label>
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-200 pt-4">
              <div>
                <p className="text-xs text-slate-500">1 λ (penuh)</p>
                <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {fullWaveM.toFixed(2)} <span className="text-xs font-normal text-slate-500">m</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">½ λ (Dipole)</p>
                <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {halfWaveM.toFixed(2)} <span className="text-xs font-normal text-slate-500">m</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">¼ λ (Vertikal)</p>
                <p className="font-mono text-lg font-bold text-sky-700 tabular-nums">
                  {quarterWaveCm.toFixed(1)} <span className="text-xs font-normal text-slate-500">cm</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
