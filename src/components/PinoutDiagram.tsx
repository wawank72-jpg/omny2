export function PinoutDiagram() {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-slate-900">
            Skema Kabel DIY: Kenwood 2-Pin (K1) ke Jack 3.5mm TRRS HP
          </h3>
          <p className="mt-0.5 text-sm text-slate-600">
            Alternatif paling murah (±Rp25.000) bagi yang ingin menyolder sendiri memakai kabel headset/jack bekas.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500">Standar CTIA Android</span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 860 270"
          className="h-auto w-full min-w-[660px]"
          role="img"
          aria-label="Diagram sambungan kabel Kenwood 2-pin HT ke jack 3.5mm TRRS HP"
        >
          {/* Background guide grid */}
          <rect x="0" y="0" width="860" height="270" fill="#F8FAFC" rx="8" />
          <line x1="20" y1="226" x2="840" y2="226" stroke="#E2E8F0" strokeWidth="1" />

          {/* Left block: HT Kenwood 2-Pin */}
          <rect x="28" y="34" width="215" height="172" rx="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
          <text x="135" y="58" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Sisi HT (Kenwood 2-Pin / K1)
          </text>
          <text x="135" y="75" textAnchor="middle" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
            Baofeng UV-5R / UV-82
          </text>

          {/* Pin 3.5mm Speaker */}
          <circle cx="243" cy="108" r="5" fill="#1D4ED8" />
          <text x="228" y="104" textAnchor="end" fill="#0F172A" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            3.5mm Tip · SPK OUT
          </text>
          <text x="228" y="119" textAnchor="end" fill="#64748B" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            Audio keluar dari HT
          </text>

          {/* Pin 2.5mm Mic */}
          <circle cx="243" cy="148" r="5" fill="#B45309" />
          <text x="228" y="144" textAnchor="end" fill="#0F172A" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            2.5mm Tip · MIC IN
          </text>
          <text x="228" y="159" textAnchor="end" fill="#64748B" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            Audio masuk + PTT VOX
          </text>

          {/* Pin GND */}
          <circle cx="243" cy="186" r="5" fill="#475569" />
          <text x="228" y="182" textAnchor="end" fill="#0F172A" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            Sleeve · GND
          </text>
          <text x="228" y="197" textAnchor="end" fill="#64748B" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            Ground bersama (HT)
          </text>

          {/* Middle Block: Attenuator / Isolator */}
          <rect x="342" y="72" width="176" height="128" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 3" />
          <text x="430" y="92" textAnchor="middle" fill="#1D4ED8" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            PENYESUAI & ISOLATOR
          </text>

          {/* Wire 1: SPK OUT -> Attenuator -> MIC HP */}
          <line x1="248" y1="108" x2="365" y2="108" stroke="#1D4ED8" strokeWidth="2.2" />
          <rect x="365" y="99" width="60" height="18" rx="3" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.2" />
          <text x="395" y="112" textAnchor="middle" fill="#1E3A8A" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            R 10kΩ
          </text>
          <line x1="425" y1="108" x2="452" y2="108" stroke="#1D4ED8" strokeWidth="2.2" />
          <rect x="452" y="99" width="42" height="18" rx="3" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.2" />
          <text x="473" y="112" textAnchor="middle" fill="#1E3A8A" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            1µF
          </text>
          <path d="M 494 108 L 545 108 L 570 186 L 612 186" fill="none" stroke="#1D4ED8" strokeWidth="2.2" />

          {/* Small shunt resistor label */}
          <line x1="438" y1="108" x2="438" y2="186" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="3 2" />
          <rect x="415" y="160" width="46" height="16" rx="2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
          <text x="438" y="171" textAnchor="middle" fill="#475569" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            1kΩ
          </text>

          {/* Wire 2: MIC IN HT <- L/R HP */}
          <line x1="248" y1="148" x2="380" y2="148" stroke="#B45309" strokeWidth="2.2" />
          <rect x="380" y="139" width="60" height="18" rx="3" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.2" />
          <text x="410" y="152" textAnchor="middle" fill="#78350F" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            C 1µF
          </text>
          <path d="M 440 148 L 555 148 L 580 108 L 612 108" fill="none" stroke="#B45309" strokeWidth="2.2" />

          {/* Wire 3: GND */}
          <line x1="248" y1="186" x2="532" y2="186" stroke="#475569" strokeWidth="2" />
          <path d="M 532 186 L 560 148 L 612 148" fill="none" stroke="#475569" strokeWidth="2" />

          {/* Right block: HP 3.5mm TRRS */}
          <rect x="617" y="34" width="215" height="172" rx="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
          <text x="724" y="58" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Sisi HP (Jack 3.5mm TRRS)
          </text>
          <text x="724" y="75" textAnchor="middle" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
            Urutan CTIA (Standar HP)
          </text>

          <circle cx="617" cy="108" r="5" fill="#B45309" />
          <text x="632" y="104" fill="#0F172A" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            Tip / Ring 1 · L/R OUT
          </text>
          <text x="632" y="119" fill="#64748B" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            Audio keluar dari HP
          </text>

          <circle cx="617" cy="148" r="5" fill="#475569" />
          <text x="632" y="144" fill="#0F172A" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            Ring 2 · GND
          </text>
          <text x="632" y="159" fill="#64748B" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            Ground bersama (HP)
          </text>

          <circle cx="617" cy="186" r="5" fill="#1D4ED8" />
          <text x="632" y="182" fill="#0F172A" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            Sleeve · MIC IN
          </text>
          <text x="632" y="197" fill="#64748B" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
            Masuk ke mic HP Gateway
          </text>

          {/* Footer legend */}
          <text x="28" y="250" fill="#334155" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
            Catatan: Pembagi tegangan 10kΩ / 1kΩ meredam sinyal speaker HT agar tidak pecah di mic HP. Jika memakai Ground Loop Isolator 1:1, pasang di jalur audio untuk menghilangkan dengung.
          </text>
        </svg>
      </div>
    </div>
  );
}
