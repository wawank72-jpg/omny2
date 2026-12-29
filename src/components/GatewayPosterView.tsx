import { useEffect, useMemo, useState } from 'react';
import { Check, Download, Printer, Radio, RotateCcw } from 'lucide-react';
import heroSetupImg from '../assets/images/gateway_hero_setup_1798345536525.jpg';
import interfaceImg from '../assets/images/part_interface_module_1798345537113.jpg';
import antennaPowerImg from '../assets/images/part_antenna_power_1798345537587.jpg';
import {
  BudgetTierId,
  GATEWAY_PARTS,
  TIER_OPTIONS,
  WORKFLOW_STEPS,
  formatIdr
} from './gatewayData';
import { PinoutDiagram } from './PinoutDiagram';
import { SignalFlowDiagram } from './SignalFlowDiagram';

const CHECKED_STORAGE_KEY = 'qso_2m_gateway_checked_v1';

interface GatewayPosterViewProps {
  onOpenTransceiver: () => void;
  onOpenUnar?: () => void;
}

export function GatewayPosterView({ onOpenTransceiver, onOpenUnar }: GatewayPosterViewProps) {
  const [tier, setTier] = useState<BudgetTierId>('rekomendasi');
  const [ownCoreGear, setOwnCoreGear] = useState<boolean>(true);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(CHECKED_STORAGE_KEY) || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKED_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {}
  }, [checkedIds]);

  const activeTierMeta = TIER_OPTIONS.find((t) => t.id === tier) || TIER_OPTIONS[1];

  const tierParts = useMemo(
    () => GATEWAY_PARTS.filter((p) => p.tiers.includes(tier)),
    [tier]
  );

  const totals = useMemo(() => {
    let fullMin = 0;
    let fullMax = 0;
    let toBuyMin = 0;
    let toBuyMax = 0;
    let ownedCount = 0;

    for (const part of tierParts) {
      const lineMin = part.unitPriceMin * part.qty;
      const lineMax = part.unitPriceMax * part.qty;
      fullMin += lineMin;
      fullMax += lineMax;

      const isAlreadyOwned =
        Boolean(checkedIds[part.id]) || (ownCoreGear && Boolean(part.ownedByDefault));
      if (isAlreadyOwned) {
        ownedCount++;
      } else {
        toBuyMin += lineMin;
        toBuyMax += lineMax;
      }
    }

    return { fullMin, fullMax, toBuyMin, toBuyMax, ownedCount };
  }, [checkedIds, ownCoreGear, tierParts]);

  const togglePartCheck = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetChecklist = () => {
    setCheckedIds({});
  };

  const handleDownloadCsv = () => {
    const header = ['No', 'Komponen', 'Kategori', 'Spesifikasi', 'Qty', 'Status', 'Harga Min (IDR)', 'Harga Max (IDR)', 'Catatan'];
    const rows = tierParts.map((part, idx) => {
      const isOwned = Boolean(checkedIds[part.id]) || (ownCoreGear && Boolean(part.ownedByDefault));
      return [
        idx + 1,
        `"${part.name.replace(/"/g, '""')}"`,
        `"${part.category}"`,
        `"${part.spec.replace(/"/g, '""')}"`,
        part.qty,
        isOwned ? 'Sudah ada' : part.required ? 'Wajib beli' : 'Opsional',
        part.unitPriceMin * part.qty,
        part.unitPriceMax * part.qty,
        `"${part.note.replace(/"/g, '""')}"`
      ].join(',');
    });
    const summary = [
      '',
      `"Total Belanja Baru (${activeTierMeta.label})",,,,,"","${totals.toBuyMin}","${totals.toBuyMax}",""`,
      `"Total Nilai Lengkap (termasuk HT & HP)",,,,,"","${totals.fullMin}","${totals.fullMax}",""`
    ];
    const csvContent = [header.join(','), ...rows, ...summary].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poster-part-qso-2m-${tier}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPoster = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
          <a
            href="#ringkasan"
            className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            QSO.MY.ID
          </a>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a
              href="#ringkasan"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Ringkasan
            </a>
            <a
              href="#alur-kerja"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Alur Kerja
            </a>
            <a
              href="#poster-part"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Poster Part
            </a>
            <a
              href="#pinout"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Pinout DIY
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenTransceiver}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Radio className="h-3.5 w-3.5" />
            <span>Buka Transceiver</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-12">
        {/* HERO SECTION */}
        <section id="ringkasan" className="no-print scroll-mt-24">
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
            <div className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Rancangan Teknis · 2 Meter Band (144–148 MHz FM) · Link Internet ke HT
                </p>
                <h1 className="mt-3 max-w-xl text-balance font-[family-name:var(--font-display)] text-[clamp(2.4rem,4.5vw,3.75rem)] font-bold leading-[1.02] tracking-tight text-slate-900">
                  Blueprint Link HP ke HT Berbasis QSO.MY.ID
                </h1>
                <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-slate-600">
                  Panduan lengkap mengubah aplikasi web suara QSO.MY.ID menjadi gerbang komunikasi
                  internet ke radio 2 meter band dua arah—dilengkapi diagram kerja, langkah modifikasi,
                  skema kabel DIY, dan poster daftar belanja beserta biayanya.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrintPoster}
                  className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / Simpan Poster PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <Download className="h-4 w-4" />
                  <span>Unduh Daftar CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <img
                src={heroSetupImg}
                alt="Rangkaian lengkap HP gateway, kotak interface audio, HT 2 meter band, dan antena luar"
                referrerPolicy="no-referrer"
                className="h-full min-h-[260px] w-full object-cover"
              />
            </div>
          </div>

          {/* 4-column summary KPI strip */}
          <div className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">
                Estimasi Belanja ({activeTierMeta.label})
              </p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                {formatIdr(totals.toBuyMin)}
                <span className="ml-1.5 text-xs font-normal text-slate-500">
                  – {formatIdr(totals.toBuyMax)}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {ownCoreGear ? 'Asumsi HT & HP bekas sudah ada' : 'Termasuk beli HT & HP baru/bekas'}
              </p>
            </div>

            <div className="bg-white p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Target Frekuensi</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                144–148
                <span className="ml-1.5 text-xs font-normal text-slate-500">MHz FM</span>
              </p>
              <p className="mt-1 text-xs text-slate-600">VHF 2 Meter Band simplex / repeater</p>
            </div>

            <div className="bg-white p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Konsumsi Data Audio</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                ~16
                <span className="ml-1.5 text-xs font-normal text-slate-500">KB/dtk</span>
              </p>
              <p className="mt-1 text-xs text-slate-600">μ-law 16 kHz · sangat hemat kuota</p>
            </div>

            <div className="bg-white p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Pengaman Pancar</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                60
                <span className="ml-1.5 text-xs font-normal text-slate-500">detik TOT</span>
              </p>
              <p className="mt-1 text-xs text-slate-600">Mencegah frekuensi terkunci otomatis</p>
            </div>
          </div>
        </section>

        {/* SECTION 1: WORKFLOW & SIGNAL FLOW */}
        <section id="alur-kerja" className="no-print mt-12 scroll-mt-24 space-y-6">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900">
              01. Alur & Langkah Kerja Mengubah QSO.MY.ID
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
              Anda tidak perlu membangun server suara dari nol—infrastruktur WebSocket dan audio 16 kHz
              pada QSO.MY.ID sudah siap. Cukup tambahkan kanal 2m FM dan satu mode node rumah otomatis.
            </p>
          </div>

          <SignalFlowDiagram />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {WORKFLOW_STEPS.map((step) => (
              <article
                key={step.phase}
                className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-700">
                    {step.phase}
                  </span>
                  {step.codeRef && (
                    <span className="font-mono text-[11px] text-slate-500">{step.codeRef}</span>
                  )}
                </div>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.summary}</p>
                <ul className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm text-slate-700">
                  {step.tasks.map((task, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-slate-400 tabular-nums">
                        {i + 1}.
                      </span>
                      <span className="leading-relaxed">{task}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 2: PRINTABLE POSTER PART & BIAYA */}
        <section id="poster-part" className="mt-12 scroll-mt-24">
          {/* Controls bar (hidden when printing) */}
          <div className="no-print mb-5 flex flex-col gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900">
                02. Poster Part & Rincian Biaya
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Pilih paket sesuai budget, centang barang yang sudah Anda miliki, lalu klik Cetak Poster PDF.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                role="tablist"
                aria-label="Pilih paket anggaran"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
              >
                {TIER_OPTIONS.map((opt) => {
                  const active = opt.id === tier;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTier(opt.id)}
                      className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <label className="flex min-h-[36px] cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300">
                <input
                  type="checkbox"
                  checked={ownCoreGear}
                  onChange={(e) => setOwnCoreGear(e.target.checked)}
                  className="h-3.5 w-3.5 accent-blue-700"
                />
                <span className="whitespace-nowrap">Sudah punya HT & HP bekas</span>
              </label>

              <button
                type="button"
                onClick={resetChecklist}
                className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* ACTUAL PRINTABLE POSTER SHEET */}
          <div
            id="printable-poster"
            className="overflow-hidden rounded-lg border-2 border-slate-900 bg-white"
          >
            {/* Poster Masthead */}
            <div className="border-b-2 border-slate-900 bg-slate-900 px-6 py-6 text-white sm:px-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono text-xs tracking-wide text-slate-300">
                    QSO.MY.ID · Daftar Kebutuhan Perangkat · 2 Meter Band (144–148 MHz FM)
                  </p>
                  <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-3xl font-bold leading-none tracking-tight sm:text-4xl">
                    Poster Part &amp; Biaya Link HP ke HT via Internet
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm text-slate-300">
                    {activeTierMeta.label} — {activeTierMeta.summary}
                  </p>
                </div>

                <div className="shrink-0 sm:text-right">
                  <p className="font-mono text-xs text-slate-300">Metode Audio · Target Operasi</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-amber-300">
                    {activeTierMeta.audioMethod}
                  </p>
                  <p className="font-mono text-xs text-slate-300">{activeTierMeta.uptimeTarget}</p>
                </div>
              </div>
            </div>

            {/* Visual reference pair inside poster */}
            <div className="grid grid-cols-1 gap-px border-b border-slate-200 bg-slate-200 md:grid-cols-2">
              <figure className="bg-slate-50">
                <div className="aspect-[16/9] w-full overflow-hidden">
                  <img
                    src={interfaceImg}
                    alt="Komponen interface audio Kenwood 2-pin, adapter USB-C, modul isolator trafo, dan jack 3.5mm"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="border-t border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">Foto Referensi A ·</span>{' '}
                  Kabel K1/APRS-K1, adapter USB-C, modul isolator audio &amp; PTT.
                </figcaption>
              </figure>

              <figure className="bg-slate-50">
                <div className="aspect-[16/9] w-full overflow-hidden">
                  <img
                    src={antennaPowerImg}
                    alt="Battery eliminator HT, kabel koaksial RG-58 konektor SMA/PL259, antena VHF, dan kipas 5V"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="border-t border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">Foto Referensi B ·</span>{' '}
                  Battery eliminator, koaksial RG-58, antena luar VHF &amp; kipas pendingin 5V.
                </figcaption>
              </figure>
            </div>

            {/* Parts BOM Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-100 text-xs font-semibold text-slate-700">
                    <th className="no-print w-12 px-4 py-3 text-center">Ada</th>
                    <th className="w-10 px-3 py-3 text-center">No</th>
                    <th className="px-4 py-3">Komponen &amp; Spesifikasi</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="w-14 px-3 py-3 text-center">Qty</th>
                    <th className="px-4 py-3 text-right">Estimasi Harga (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {tierParts.map((part, idx) => {
                    const isOwned =
                      Boolean(checkedIds[part.id]) || (ownCoreGear && Boolean(part.ownedByDefault));
                    return (
                      <tr
                        key={part.id}
                        className={isOwned ? 'bg-slate-50/80 text-slate-500' : 'bg-white text-slate-900'}
                      >
                        <td className="no-print px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => togglePartCheck(part.id)}
                            aria-label={`Tandai ${part.name} sudah ada`}
                            className={`inline-flex h-6 w-6 items-center justify-center rounded border transition-colors ${
                              isOwned
                                ? 'border-blue-700 bg-blue-700 text-white'
                                : 'border-slate-300 bg-white text-transparent hover:border-slate-500'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </td>
                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <p className={`font-semibold ${isOwned ? 'line-through decoration-slate-400' : 'text-slate-900'}`}>
                            {part.name}
                            <span className="ml-2 text-xs font-normal text-slate-500">
                              {part.required ? '· Wajib' : '· Opsional'}
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">{part.spec}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{part.note}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {part.category}
                        </td>
                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold tabular-nums">
                          {part.qty}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold whitespace-nowrap tabular-nums">
                          <span className={isOwned ? 'line-through text-slate-400' : 'text-slate-900'}>
                            {formatIdr(part.unitPriceMin * part.qty)} – {formatIdr(part.unitPriceMax * part.qty)}
                          </span>
                          {isOwned && (
                            <span className="mt-0.5 block text-[11px] font-medium text-blue-700">
                              Sudah tersedia
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Poster Total Cost Footer */}
            <div className="grid grid-cols-1 gap-4 border-t-2 border-slate-900 bg-slate-50 px-6 py-5 sm:grid-cols-3 sm:items-center sm:px-8">
              <div>
                <p className="text-xs font-medium text-slate-500">Item siap · Total item paket</p>
                <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                  {totals.ownedCount} / {tierParts.length} komponen
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">Total nilai lengkap (dari nol)</p>
                <p className="mt-1 font-mono text-base font-bold text-slate-700 tabular-nums">
                  {formatIdr(totals.fullMin)} – {formatIdr(totals.fullMax)}
                </p>
              </div>

              <div className="sm:text-right">
                <p className="text-xs font-semibold text-blue-700">
                  Total belanja yang perlu disiapkan
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {formatIdr(totals.toBuyMin)} – {formatIdr(totals.toBuyMax)}
                </p>
              </div>
            </div>

            {/* Compact Wiring & Safety Footer inside poster */}
            <div className="grid grid-cols-1 gap-4 border-t border-slate-200 bg-white px-6 py-4 text-xs leading-relaxed text-slate-600 sm:grid-cols-3 sm:px-8">
              <p>
                <span className="font-semibold text-slate-900">Urutan Setelan Awal:</span>{' '}
                Volume HT &amp; HP 25%, Squelch level 4, VOX level 4–5, daya TX Low/Mid.
              </p>
              <p>
                <span className="font-semibold text-slate-900">Pengaman Wajib:</span>{' '}
                Aktifkan TOT 60 detik di HT &amp; server agar tidak memancar terus jika HP hang.
              </p>
              <p>
                <span className="font-semibold text-slate-900">Catatan Harga &amp; Izin:</span>{' '}
                Estimasi harga pasar Indonesia (bisa berubah). Gunakan frekuensi 2m sesuai izin resmi.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 3: PINOUT & CALIBRATION */}
        <section id="pinout" className="no-print mt-12 scroll-mt-24 space-y-6">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900">
              03. Opsi Hemat DIY &amp; Checklist Kalibrasi
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-600">
              Jika ingin memangkas biaya kabel interface menjadi sekitar Rp25.000, Anda dapat menyolder
              sendiri menggunakan diagram pinout standar Kenwood K1 berikut.
            </p>
          </div>

          <PinoutDiagram />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="font-mono text-xs font-semibold text-amber-700">Tip 1 · Anti Dengung</p>
              <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                Pisahkan Charger HP &amp; Adaptor HT
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Hindari memakai satu adaptor USB bersama. Bila masih terdengar dengung saat keduanya
                tercolok listrik, pasang Ground Loop Isolator 1:1 di kabel audio 3.5mm.
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="font-mono text-xs font-semibold text-amber-700">Tip 2 · Anti Terpotong</p>
              <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                Biasakan Jeda Setengah Detik
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Pada mode VOX (Paket Hemat), beri jeda ±0,5 detik setelah menekan PTT di HP sebelum
                mulai berbicara agar suku kata pertama tidak terpotong.
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="font-mono text-xs font-semibold text-amber-700">Tip 3 · Jarak Antena</p>
              <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                Jauhkan Antena dari HP Gateway
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Pancaran VHF dekat HP dapat memicu layar sentuh sendiri atau suara kresek. Gunakan
                kabel koaksial RG-58 minimal 3–5 meter menuju antena luar.
              </p>
            </div>
          </div>
        </section>

        {/* Quiet Footer */}
        <footer className="no-print mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500">
          <span>QSO.MY.ID · Blueprint Link HP ke HT 2 Meter Band</span>
          <div className="flex items-center gap-4">
            {onOpenUnar && (
              <button
                type="button"
                onClick={onOpenUnar}
                className="font-semibold text-slate-700 transition-colors hover:text-slate-900 hover:underline"
              >
                Kembali ke UNAR.QSO.MY.ID
              </button>
            )}
            <button
              type="button"
              onClick={onOpenTransceiver}
              className="font-semibold text-blue-700 transition-colors hover:text-blue-800 hover:underline"
            >
              Buka Live Transceiver
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
