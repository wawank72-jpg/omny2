import { useState } from 'react';
import { AntennaWorkbench } from './components/antenna/AntennaWorkbench';
import { OmniQuarterWaveWorkbench } from './components/omni/OmniQuarterWaveWorkbench';

type WorkbenchMode = 'loaded' | 'quarter';

export function App() {
  const [mode, setMode] = useState<WorkbenchMode>('loaded');

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Mode bar to jump between Loaded Coil/Koker (Comprehensive) and Pure 1/4λ Ground Plane */}
      <div className="no-print bg-slate-900 text-slate-200 border-b border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-10 flex items-center justify-between gap-4 text-[12px]">
          <span className="text-slate-400 hidden sm:inline truncate">
            Kalkulator Antena Vertikal Omnidirectional
          </span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-800 rounded-md ml-auto sm:ml-0">
            <button
              type="button"
              onClick={() => setMode('loaded')}
              className={`px-3 py-1 rounded text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'loaded'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              VertikalHF + Loading Coil &amp; Koker
            </button>
            <button
              type="button"
              onClick={() => setMode('quarter')}
              className={`px-3 py-1 rounded text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'quarter'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Omni ¼λ Murni (Tanpa Koil)
            </button>
          </div>
        </div>
      </div>

      {mode === 'loaded' ? <AntennaWorkbench /> : <OmniQuarterWaveWorkbench />}
    </div>
  );
}

export default App;
