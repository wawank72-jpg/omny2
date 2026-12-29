import { useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import heroStudyImg from '../../assets/images/unar_hero_study_1798362677750.jpg';
import {
  TIER_SUMMARIES,
  UNAR_ARTICLES,
  UNAR_FAQ,
  UnarArticle
} from '../../data/unarData';
import { CatSimulator } from './CatSimulator';
import { LegalDocType, LegalPagesModal } from './LegalPagesModal';
import { MorseTrainer } from './MorseTrainer';
import { ReferenceTools } from './ReferenceTools';
import { useVisitorStats } from '../../hooks/useVisitorStats';

interface UnarPortalProps {
  onOpenPoster: () => void;
  onOpenTransceiver: () => void;
}

export function UnarPortal({ onOpenPoster, onOpenTransceiver }: UnarPortalProps) {
  const [selectedArticle, setSelectedArticle] = useState<UnarArticle | null>(null);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [articleFilter, setArticleFilter] = useState<string>('Semua');
  const visitorStats = useVisitorStats();

  const fmtNum = (val: number | null) =>
    val === null ? '—' : new Intl.NumberFormat('id-ID').format(val);

  const categories = ['Semua', 'Panduan Ujian', 'Teknik Radio', 'Peraturan Radio', 'Pancasila', 'Bahasa Inggris'];
  const visibleArticles =
    articleFilter === 'Semua'
      ? UNAR_ARTICLES
      : UNAR_ARTICLES.filter((a) => a.category === articleFilter);

  const jumpToSimulasi = () => {
    const el = document.getElementById('simulasi');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
          <a
            href="#beranda"
            className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            UNAR.QSO.MY.ID
          </a>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a
              href="#materi"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Materi
            </a>
            <a
              href="#simulasi"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Simulasi CAT
            </a>
            <a
              href="#morse"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Kode Morse
            </a>
            <a
              href="#referensi"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Referensi
            </a>
            <button
              type="button"
              onClick={() => setActiveLegalDoc('about')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Tentang
            </button>
          </nav>

          <button
            type="button"
            onClick={jumpToSimulasi}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-sky-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
          >
            Mulai Try-Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-12">
        {/* HERO SECTION */}
        <section id="beranda" className="scroll-mt-24">
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-8">
            <div className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Persiapan Ujian Negara Amatir Radio · Siaga · Penggalang · Penegak
                </p>
                <h1 className="mt-3 max-w-xl text-balance font-[family-name:var(--font-display)] text-[clamp(2.5rem,4.6vw,3.85rem)] font-bold leading-[1.02] tracking-tight text-slate-900">
                  Belajar &amp; Simulasi CAT UNAR Lengkap, Gratis, dan Terstruktur
                </h1>
                <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-slate-600">
                  Pelajari ringkasan materi Pancasila, Peraturan Radio, Teknik Radio, dan Bahasa
                  Inggris. Uji kesiapan Anda lewat simulasi soal berwaktu lengkap dengan pembahasan,
                  latihan audio Kode Morse 8 WPM, serta tabel referensi Kode Q.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={jumpToSimulasi}
                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  Mulai Simulasi CAT
                </button>
                <a
                  href="#materi"
                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
                >
                  Baca Ringkasan Materi
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <img
                src={heroStudyImg}
                alt="Meja belajar amatir radio dengan HT VHF, multimeter analog, kunci Morse kuningan, dan buku catatan teknis"
                referrerPolicy="no-referrer"
                className="h-full min-h-[260px] w-full object-cover"
              />
            </div>
          </div>

          {/* Live Visitor & Question Bank Summary Strip */}
          <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 md:grid-cols-4">
            <div className="bg-white px-5 py-4">
              <p className="text-xs text-slate-500">Sedang Online</p>
              <p className="mt-1 font-mono text-2xl font-bold text-sky-700 tabular-nums">
                {fmtNum(visitorStats.online)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {visitorStats.error ? 'Koneksi statistik terganggu' : 'Pengunjung aktif saat ini'}
              </p>
            </div>
            <div className="bg-white px-5 py-4">
              <p className="text-xs text-slate-500">Kunjungan Hari Ini</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {fmtNum(visitorStats.todayVisits)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Reset harian pukul 00:00 WIB</p>
            </div>
            <div className="bg-white px-5 py-4">
              <p className="text-xs text-slate-500">Total Kunjungan</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {fmtNum(visitorStats.totalVisits)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Tersimpan di server situs</p>
            </div>
            <div className="bg-white px-5 py-4">
              <p className="text-xs text-slate-500">Bank Soal Aktif</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                779
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Siaga 356 · Penggalang 423</p>
            </div>
          </div>

          {/* 3-column IAR Level comparison strip */}
          <div className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 md:grid-cols-3">
            {TIER_SUMMARIES.map((tier) => (
              <div key={tier.level} className="bg-white p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900">
                    {tier.name}
                  </h2>
                  <span className="font-mono text-xs font-bold text-sky-700">
                    {tier.prefixes}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {tier.intlName} · VHF {tier.vhfMaxPower} · HF {tier.hfMaxPower}
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {tier.description}
                </p>
                <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                  {tier.examSubjects}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 1: ARTIKEL & MATERI UNAR */}
        <section id="materi" className="mt-14 scroll-mt-24">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900">
                01. Materi &amp; Artikel Panduan UNAR
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Pilih topik untuk membaca ringkasan terstruktur sebelum mengerjakan latihan soal CAT.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
              {categories.map((cat) => {
                const active = articleFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setArticleFilter(cat)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleArticles.map((article) => (
              <article
                key={article.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-slate-400"
              >
                <div>
                  <p className="text-xs text-slate-500">
                    {article.category} · {article.readTime}
                  </p>
                  <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-slate-900">
                    {article.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {article.excerpt}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                  <span className="text-slate-500">{article.updatedAt}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(article)}
                    className="font-semibold text-sky-700 hover:text-sky-800 hover:underline"
                  >
                    Baca artikel
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 2: SIMULASI CAT */}
        <section id="simulasi" className="mt-14 scroll-mt-24">
          <div className="mb-5 border-b border-slate-200 pb-3">
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900">
              02. Simulasi Ujian CAT UNAR
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Bank soal 779 butir (Siaga 356, Penggalang 423; Penegak sedang diperbaiki). Setiap
              paket mengambil 90 soal acak dalam 90 menit lengkap dengan batas lulus dan pembahasan.
            </p>
          </div>
          <CatSimulator />
        </section>

        {/* SECTION 3: LATIHAN KODE MORSE */}
        <section id="morse" className="mt-14 scroll-mt-24">
          <div className="mb-5 border-b border-slate-200 pb-3">
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900">
              03. Latihan Kode Morse (CW) Interaktif
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Ubah teks/callsign menjadi audio Morse asli langsung dari browser dan uji ketajaman
              pendengaran Anda pada kecepatan standar 8 WPM.
            </p>
          </div>
          <MorseTrainer />
        </section>

        {/* SECTION 4: REFERENSI & KALKULATOR */}
        <section id="referensi" className="mt-14 scroll-mt-24">
          <div className="mb-5 border-b border-slate-200 pb-3">
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900">
              04. Tabel Kode Q, Fonetik &amp; Kalkulator Radio
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Buku saku cepat untuk membantu menghafal prosedur operasi serta mengecek hitungan
              Hukum Ohm dan panjang gelombang antena.
            </p>
          </div>
          <ReferenceTools />
        </section>

        {/* SECTION 5: FAQ */}
        <section id="faq" className="mt-14 scroll-mt-24">
          <div className="mb-5 border-b border-slate-200 pb-3">
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900">
              05. Pertanyaan yang Sering Diajukan
            </h2>
          </div>

          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {UNAR_FAQ.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* AdSense-Ready Authoritative Footer */}
        <footer className="mt-16 border-t border-slate-200 pt-8 text-xs text-slate-600">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <p className="font-[family-name:var(--font-display)] text-xl font-bold text-slate-900">
                UNAR.QSO.MY.ID
              </p>
              <p className="mt-1.5 max-w-sm leading-relaxed text-slate-500">
                Portal belajar mandiri dan simulasi CAT Ujian Negara Amatir Radio (UNAR) Indonesia.
                Disusun untuk membantu pemula maupun anggota naik tingkat secara terstruktur.
              </p>
            </div>

            <div>
              <p className="font-semibold text-slate-900">Halaman Informasi</p>
              <ul className="mt-2 space-y-1.5">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc('about')}
                    className="hover:text-sky-700 hover:underline"
                  >
                    Tentang Kami
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc('privacy')}
                    className="hover:text-sky-700 hover:underline"
                  >
                    Kebijakan Privasi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc('terms')}
                    className="hover:text-sky-700 hover:underline"
                  >
                    Syarat &amp; Disclaimer
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc('contact')}
                    className="hover:text-sky-700 hover:underline"
                  >
                    Kontak
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-slate-900">Perangkat Tambahan</p>
              <ul className="mt-2 space-y-1.5">
                <li>
                  <a
                    href="/api/unar-bank.json"
                    download="bank_soal_unar_audited.json"
                    className="font-medium text-sky-700 hover:text-sky-800 hover:underline"
                  >
                    Unduh Bank Soal Audit (JSON)
                  </a>
                </li>
                <li>
                  <a
                    href="/api/unar-bundle.zip"
                    download="unar-qso-my-id-cloudflare.zip"
                    className="font-medium text-sky-700 hover:text-sky-800 hover:underline"
                  >
                    Unduh Paket Cloudflare (ZIP)
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveLegalDoc('adsense')}
                    className="hover:text-sky-700 hover:underline"
                  >
                    Checklist Google AdSense
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenPoster}
                    className="hover:text-sky-700 hover:underline"
                  >
                    Poster Link HP ke HT 2m
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenTransceiver}
                    className="hover:text-sky-700 hover:underline"
                  >
                    Live Transceiver QSO.MY.ID
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-500">
            <span>© 2026 UNAR.QSO.MY.ID · Hak Cipta Dilindungi</span>
            <span>Bukan situs resmi pemerintah · Referensi belajar komunitas</span>
          </div>
        </footer>
      </main>

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedArticle(null)}
        >
          <article
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedArticle.category} · {selectedArticle.readTime} · {selectedArticle.updatedAt}
                </p>
                <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-slate-900">
                  {selectedArticle.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                aria-label="Tutup artikel"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-6 text-[15px] leading-relaxed text-slate-700">
              {selectedArticle.sections.map((sec, idx) => (
                <section key={idx}>
                  <h3 className="text-lg font-semibold text-slate-900">{sec.heading}</h3>
                  <div className="mt-2 space-y-3">
                    {sec.paragraphs.map((p, pIdx) => (
                      <p key={pIdx}>{p}</p>
                    ))}
                  </div>
                  {sec.bullets && (
                    <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                      {sec.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedArticle(null);
                  jumpToSimulasi();
                }}
                className="inline-flex min-h-[40px] items-center justify-center rounded-md bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
              >
                Lanjut Latihan Soal CAT
              </button>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Tutup
              </button>
            </div>
          </article>
        </div>
      )}

      <LegalPagesModal doc={activeLegalDoc} onClose={() => setActiveLegalDoc(null)} />
    </div>
  );
}
