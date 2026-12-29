import { useEffect, useState } from 'react';
import { CheckSquare, RotateCcw, Square } from 'lucide-react';
import { AntennaResult } from '../../lib/antennaPhysics';

interface BuildGuidePanelProps {
  result: AntennaResult;
}

interface BomItem {
  id: string;
  part: string;
  spec: string;
  qty: string;
  estIdr: string;
}

const CHECK_KEY = 'vertikal_hf_bom_checks_v1';

export function BuildGuidePanel({ result }: BuildGuidePanelProps) {
  const { params, coil, unun } = result;
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(CHECK_KEY) || '{}') || {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECK_KEY, JSON.stringify(checked));
    } catch {}
  }, [checked]);

  const bom: BomItem[] = [
    {
      id: 'tubes',
      part: `Pipa Aluminium Teleskopik ${params.heightM.toFixed(1)} m`,
      spec: 'Ø22 mm → Ø19 mm → Ø16 mm → Ø12 mm (tebal dinding ≥ 1.2 mm)',
      qty: `1 set (${params.heightM.toFixed(1)} m)`,
      estIdr: 'Rp 195.000'
    },
    ...(params.topHatDiaCm > 0
      ? [
          {
            id: 'tophat',
            part: `Top-Hat Kapasitif Ø${params.topHatDiaCm} cm`,
            spec: '4 jari aluminium Ø6–8 mm + kawat ring keliling (stainless/tembaga) di puncak mast',
            qty: '1 set',
            estIdr: 'Rp 65.000'
          }
        ]
      : []),
    {
      id: 'former',
      part: 'Koker Loading Coil',
      spec: `Pipa PVC AW / Akrilik Ø${params.formerDiaMm} mm (panjang 22–28 cm, ujung flange)`,
      qty: '1 pcs',
      estIdr: 'Rp 45.000'
    },
    {
      id: 'wire',
      part: `Kawat Loading Coil (Tahan ${params.txPowerW} W)`,
      spec: `Tembaga telanjang / email Kelas H Ø${params.wireDiaMm} mm`,
      qty: `${Math.max(4, Math.ceil(coil.wireLengthM + 1.5))} meter`,
      estIdr: 'Rp 65.000'
    },
    {
      id: 'clip',
      part: 'Klip Tap Coil & Jumper Bypass',
      spec: 'Klem stainless / alligator tembaga berat + kabel braid 10 A',
      qty: '2 pcs',
      estIdr: 'Rp 28.000'
    },
    {
      id: 'toroid_unun',
      part: `Inti Ferit UNUN (${unun.ratio}:1)`,
      spec: unun.coreRecommendation,
      qty: `${unun.coreCount} pcs`,
      estIdr: unun.coreCount === 2 ? 'Rp 260.000' : 'Rp 135.000'
    },
    {
      id: 'toroid_choke',
      part: 'Inti Ferit 1:1 Common-Mode Choke',
      spec: 'FT240-31 + kabel koaksial RG-400 PTFE (11 lilit)',
      qty: '1–2 pcs',
      estIdr: 'Rp 165.000'
    },
    {
      id: 'radials',
      part: `${params.radialCount} Radial / Counterpoise`,
      spec: `Pipa / kawat tembaga Ø6–10 mm atau NYA 2.5 mm², panjang pas ${params.radialLengthCm} cm`,
      qty: `${params.radialCount} batang`,
      estIdr: params.radialCount > 4 ? 'Rp 125.000' : 'Rp 55.000'
    },
    {
      id: 'box',
      part: 'Enclosure Feedpoint IP65',
      spec: 'Box junction outdoor + konektor SO-239 Teflon + baut SS304 M6',
      qty: '1 set',
      estIdr: 'Rp 75.000'
    },
    {
      id: 'cap',
      part: 'Kapasitor Seri / Shunt Matching (Opsional)',
      spec:
        coil.seriesCapPf > 0
          ? `Silver mica / doorknob ${Math.round(coil.seriesCapPf)} pF ≥ 3 kV (untuk band > ¼λ)`
          : 'Kawat Ø2.5 mm untuk hairpin shunt 2–3 lilit (jika ingin trim SWR 1.05)',
      qty: '1 set',
      estIdr: 'Rp 45.000'
    }
  ];

  const doneCount = bom.filter((item) => checked[item.id]).length;

  return (
    <div className="space-y-6">
      {/* BOM Table */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Daftar Material &amp; Estimasi Biaya (BOM)</h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {doneCount} dari {bom.length} komponen siap · Estimasi total ≈ Rp 870.000 – Rp 980.000
            </p>
          </div>
          <button
            type="button"
            onClick={() => setChecked({})}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Ceklis</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="py-2.5 px-3 w-10">Siap</th>
                <th className="py-2.5 px-3">Komponen</th>
                <th className="py-2.5 px-3">Spesifikasi Teknik (200 W)</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Jumlah</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Estimasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bom.map((item) => {
                const isDone = Boolean(checked[item.id]);
                return (
                  <tr
                    key={item.id}
                    onClick={() => setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                    className={`cursor-pointer transition-colors hover:bg-slate-50 ${isDone ? 'bg-slate-50/70' : ''}`}
                  >
                    <td className="py-2.5 px-3">
                      {isDone ? (
                        <CheckSquare className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300" />
                      )}
                    </td>
                    <td className={`py-2.5 px-3 font-medium ${isDone ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                      {item.part}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{item.spec}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap tabular-nums">{item.qty}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-900 text-right whitespace-nowrap tabular-nums">{item.estIdr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Step-by-step tuning protocol */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Prosedur Tuning SWR ≤ 1.2 (NanoVNA)</h3>
          <ol className="space-y-2.5 text-xs text-slate-600 leading-relaxed list-decimal list-inside">
            <li>
              <span className="font-medium text-slate-900">Pasang {params.radialCount} radial {params.radialLengthCm} cm</span> merata ({(360 / Math.max(1, params.radialCount)).toFixed(0)}°) di ketinggian {params.mountHeightM.toFixed(1)} m dari tanah/atap. Pasang 1:1 Choke FT240-31 tepat di bawah box UNUN.
            </li>
            <li>
              <span className="font-medium text-slate-900">Mulai di band 30m (koil bypass):</span> cek resonansi alami tiang 7 m menggunakan NanoVNA. Pastikan dip berada di sekitar 9.8–10.2 MHz.
            </li>
            <li>
              <span className="font-medium text-slate-900">Pindah ke band 40m ({params.freqMhz.toFixed(2)} MHz):</span> pasang klip tap sesuai hasil hitung di atas ({coil.turns > 0 ? `${coil.turns} lilit` : 'tap 40m'}). Geser ½ lilit naik/turun sampai reaktansi X mendekati 0 Ω.
            </li>
            <li>
              <span className="font-medium text-slate-900">Kunci SWR ≤ 1.20:</span> bila resistansi R masih di bawah 42 Ω karena rugi radial pendek, pasang hairpin shunt L (2–3 lilit kawat Ø2.5 mm paralel di SO-239) atau ubah rasio UNUN sesuai rekomendasi otomatis.
            </li>
            <li>
              <span className="font-medium text-slate-900">Uji daya bertahap (10 W → 50 W → 100 W → 200 W):</span> pantau suhu toroid FT240 dan koker koil selama 2 menit transmisi. Tidak boleh ada lonjakan SWR akibat pemanasan ferit.
            </li>
          </ol>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Catatan Keselamatan &amp; Realita RF 200 W</h3>
          <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed list-disc list-inside">
            <li>
              <span className="font-medium text-slate-900">Bahaya Tegangan Tinggi RF:</span> pada 200 W di band 40m/80m, ujung atas antena dan loading coil membawa tegangan puncak ribuan volt (bisa menyebabkan RF burn jika tersentuh). Pasang minimal 2.5 m di atas area jangkauan tangan.
            </li>
            <li>
              <span className="font-medium text-slate-900">Kenapa 4 × 125 cm butuh Choke?</span> panjang 125 cm hanya ¼λ di 57 MHz. Tanpa choke balun FT240-31, arus common-mode lari ke jaket koaksial &amp; mengganggu mic/audio di ruang radio.
            </li>
            <li>
              <span className="font-medium text-slate-900">Optimasi Tanpa Memperpanjang Radial:</span> untuk menekan rugi tanah di dalam batas 125 cm, naikkan titik feedpoint setinggi mungkin (≥ 2 m) atau gunakan kawat radial yang ujungnya diberi plat/ring kecil (end-loading cap) tetap di radius ≤ 125 cm.
            </li>
            <li>
              <span className="font-medium text-slate-900">Pendinginan Kawat Koil:</span> pada 200 W mode digital (FT8/RTTY duty 100%), wajib pakai kawat minimal Ø2.5 mm dengan celah udara ≥ 1.5 mm dan 2× stacked FT240.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
