import React from 'react';
import type { SpkData, CalculatedTotals } from '../types/spk';
import {
  formatRupiah,
  formatNumberId,
  formatTanggalId,
  formatHariTanggalTerbilang,
  calcDurationDays,
} from '../lib/spkUtils';
import { buildSsukArticles } from '../data/ssukClauses';

interface SpkDocumentPreviewProps {
  data: SpkData;
  totals: CalculatedTotals;
}

export const SpkDocumentPreview: React.FC<SpkDocumentPreviewProps> = ({ data, totals }) => {
  const fontClass = data.docFont === 'serif' ? 'doc-font-serif' : 'doc-font-sans';
  const paperClass = data.paperSize === 'F4' ? 'doc-paper-f4' : 'doc-paper-a4';
  const durationDays = calcDurationDays(data.tanggalMulai, data.tanggalSelesai);
  const ssukArticles = buildSsukArticles(data, totals);

  return (
    <div className={`space-y-6 print-reset ${fontClass}`}>
      {/* HALAMAN 1 — SURAT PERINTAH KERJA (SPK) */}
      <article className={`doc-paper ${paperClass} mx-auto text-[11.5px] leading-[1.45]`}>
        {/* Kop Surat Resmi */}
        <header className="mb-3">
          <div className="flex items-center gap-4 pb-2">
            {data.logoDataUrl ? (
              <img
                src={data.logoDataUrl}
                alt="Logo instansi"
                className="w-16 h-16 object-contain shrink-0"
              />
            ) : null}
            <div className="flex-1 text-center">
              <div className="text-[13px] font-bold tracking-wide uppercase leading-tight">
                {data.namaInstansiInduk || '[Nama Kementerian / Lembaga / Pemda]'}
              </div>
              <div className="text-[15px] font-bold uppercase tracking-wide mt-0.5 leading-tight">
                {data.namaSatuanKerja || '[Nama Satuan Kerja]'}
              </div>
              <div className="text-[10.5px] text-[#222] mt-1">{data.alamatKop}</div>
              <div className="text-[9.5px] text-[#333]">{data.kontakKop}</div>
            </div>
            {data.logoDataUrl ? <div className="w-16 shrink-0" aria-hidden="true" /> : null}
          </div>
          <div className="kop-divider" />
        </header>

        {/* Tabel Header SPK Model LKPP */}
        <table className="doc-table mb-3 text-[10.5px]">
          <tbody>
            <tr>
              <td rowSpan={2} className="w-[34%] text-center align-middle bg-[#FAFAFA]">
                <div className="text-[12.5px] font-bold tracking-wide">
                  SURAT PERINTAH KERJA
                </div>
                <div className="text-[12px] font-bold">(SPK)</div>
                <div className="text-[9.5px] mt-1.5 text-[#333]">{data.metodePengadaan}</div>
              </td>
              <td className="w-[66%]">
                <div className="text-[9.5px] font-bold uppercase tracking-wide">Satuan Kerja</div>
                <div className="mb-1.5">{data.namaSatuanKerja}</div>
                <div className="text-[9.5px] font-bold uppercase tracking-wide">
                  Nomor dan Tanggal SPK
                </div>
                <div className="grid grid-cols-[62px_8px_1fr] gap-y-0.5">
                  <span>Nomor</span>
                  <span>:</span>
                  <span className="font-mono text-[10px]">{data.nomorSpk}</span>
                  <span>Tanggal</span>
                  <span>:</span>
                  <span>{formatTanggalId(data.tanggalSpk)}</span>
                </div>
              </td>
            </tr>
            <tr>
              <td>
                <div className="text-[9.5px] font-bold uppercase tracking-wide">
                  Nama Paket Pekerjaan
                </div>
                <div className="font-semibold">{data.namaPaket}</div>
                {data.kodeSpse ? (
                  <div className="text-[9.5px] text-[#333] mt-0.5">
                    Kode RUP/SPSE: <span className="font-mono">{data.kodeSpse}</span> · Tahun Anggaran{' '}
                    {data.tahunAnggaran}
                  </div>
                ) : null}
              </td>
            </tr>
            <tr>
              <td>
                <div className="text-[9.5px] font-bold uppercase tracking-wide">Sumber Dana</div>
                <div>{data.sumberDana}</div>
                <div className="text-[9.5px] text-[#333] mt-0.5">
                  MAK: <span className="font-mono">{data.kodeMak}</span>
                </div>
              </td>
              <td>
                <div className="text-[9.5px] font-bold uppercase tracking-wide">
                  Nomor dan Tanggal Dokumen Pengadaan
                </div>
                <div className="grid grid-cols-[62px_8px_1fr] gap-y-0.5">
                  <span>Nomor</span>
                  <span>:</span>
                  <span className="font-mono text-[10px]">{data.nomorDokumenPengadaan}</span>
                  <span>Tanggal</span>
                  <span>:</span>
                  <span>{formatTanggalId(data.tanggalDokumenPengadaan)}</span>
                </div>
                {data.nomorSppbj ? (
                  <div className="text-[9.5px] text-[#333] mt-1">
                    SPPBJ: <span className="font-mono">{data.nomorSppbj}</span> (
                    {formatTanggalId(data.tanggalSppbj)})
                  </div>
                ) : null}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Pembukaan & Para Pihak */}
        <p className="text-justify mb-2">
          Pada hari ini, {formatHariTanggalTerbilang(data.tanggalSpk)}, bertempat di{' '}
          {data.kotaPenetapan}, kami yang bertanda tangan di bawah ini:
        </p>

        <table className="doc-table-plain text-[10.5px] mb-2">
          <tbody>
            <tr>
              <td className="w-5 font-bold">1.</td>
              <td className="w-[138px]">Nama</td>
              <td className="w-3">:</td>
              <td className="font-bold">{data.ppkNama}</td>
            </tr>
            <tr>
              <td />
              <td>NIP</td>
              <td>:</td>
              <td className="font-mono text-[10px]">{data.ppkNip}</td>
            </tr>
            <tr>
              <td />
              <td>Jabatan</td>
              <td>:</td>
              <td>
                {data.ppkJabatan} — {data.ppkSatker}
              </td>
            </tr>
            <tr>
              <td />
              <td>Dasar Kewenangan</td>
              <td>:</td>
              <td>{data.ppkSk}</td>
            </tr>
            <tr>
              <td />
              <td>Alamat</td>
              <td>:</td>
              <td>{data.ppkAlamat}</td>
            </tr>
            <tr>
              <td />
              <td colSpan={3} className="pt-0.5">
                Selanjutnya disebut sebagai <strong>PIHAK PERTAMA (PPK)</strong>.
              </td>
            </tr>
          </tbody>
        </table>

        <table className="doc-table-plain text-[10.5px] mb-2.5">
          <tbody>
            <tr>
              <td className="w-5 font-bold">2.</td>
              <td className="w-[138px]">Nama Badan Usaha</td>
              <td className="w-3">:</td>
              <td className="font-bold">{data.penyediaNama}</td>
            </tr>
            <tr>
              <td />
              <td>Nama / Jabatan</td>
              <td>:</td>
              <td>
                {data.penyediaPimpinan} ({data.penyediaJabatan})
              </td>
            </tr>
            <tr>
              <td />
              <td>NPWP / NIB</td>
              <td>:</td>
              <td className="font-mono text-[10px]">
                {data.penyediaNpwp} / {data.penyediaNib}
              </td>
            </tr>
            <tr>
              <td />
              <td>Izin Penyelenggara ISP</td>
              <td>:</td>
              <td className="font-mono text-[10px]">{data.penyediaIzinIsp}</td>
            </tr>
            <tr>
              <td />
              <td>Akta Perusahaan</td>
              <td>:</td>
              <td>{data.penyediaAkta}</td>
            </tr>
            <tr>
              <td />
              <td>Alamat Domisili</td>
              <td>:</td>
              <td>{data.penyediaAlamat}</td>
            </tr>
            <tr>
              <td />
              <td>Rekening Bank</td>
              <td>:</td>
              <td>
                {data.penyediaBank} No. <span className="font-mono">{data.penyediaRekening}</span>{' '}
                a.n. {data.penyediaAtasNama}
              </td>
            </tr>
            <tr>
              <td />
              <td colSpan={3} className="pt-0.5">
                Selanjutnya disebut sebagai <strong>PIHAK KEDUA (PENYEDIA)</strong>.
              </td>
            </tr>
          </tbody>
        </table>

        {/* Dasar Hukum */}
        <div className="mb-2.5">
          <div className="text-[10.5px] font-bold uppercase tracking-wide mb-1">
            Dasar Hukum:
          </div>
          <ol className="list-decimal pl-5 space-y-0.5 text-[9.5px] text-justify leading-[1.38]">
            {data.dasarHukum.map((dh) => (
              <li key={dh.id}>{dh.text}</li>
            ))}
          </ol>
        </div>

        {/* Rincian Pekerjaan & Harga */}
        <div className="mb-2">
          <div className="text-[10.5px] font-bold uppercase tracking-wide mb-1">
            Rincian Pekerjaan dan Harga SPK:
          </div>
          <table className="doc-table text-[10px]">
            <thead>
              <tr className="bg-[#F3F3F1]">
                <th className="w-7 text-center">No.</th>
                <th className="text-left">Uraian Layanan &amp; Spesifikasi</th>
                <th className="w-11 text-center">Vol.</th>
                <th className="w-14 text-center">Satuan</th>
                <th className="w-[100px] text-right">Harga Satuan</th>
                <th className="w-[106px] text-right">Total Harga</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="text-center tabular-nums">{idx + 1}</td>
                  <td>
                    <div className="font-semibold">{item.uraian}</div>
                    {item.spesifikasi ? (
                      <div className="text-[9px] text-[#333] mt-0.5">{item.spesifikasi}</div>
                    ) : null}
                    {item.lokasi ? (
                      <div className="text-[8.5px] text-[#555] mt-0.5">Lokasi: {item.lokasi}</div>
                    ) : null}
                  </td>
                  <td className="text-center tabular-nums">{formatNumberId(item.volume)}</td>
                  <td className="text-center">{item.satuan}</td>
                  <td className="text-right font-mono tabular-nums text-[9.5px]">
                    {formatRupiah(item.hargaSatuan)}
                  </td>
                  <td className="text-right font-mono tabular-nums text-[9.5px]">
                    {formatRupiah(Math.round(item.volume * item.hargaSatuan))}
                  </td>
                </tr>
              ))}
              <tr>
                <td colSpan={5} className="text-right">
                  Subtotal (DPP)
                </td>
                <td className="text-right font-mono tabular-nums text-[9.5px]">
                  {formatRupiah(totals.subtotal)}
                </td>
              </tr>
              {data.taxScheme === 'ppn_12_dpp_nilai_lain' && (
                <tr className="text-[#444]">
                  <td colSpan={5} className="text-right text-[9px]">
                    DPP Nilai Lain (11/12 × Subtotal, PMK No. 131 Tahun 2024)
                  </td>
                  <td className="text-right font-mono tabular-nums text-[9px]">
                    {formatRupiah(totals.dppNilaiLain)}
                  </td>
                </tr>
              )}
              <tr>
                <td colSpan={5} className="text-right">
                  {totals.ppnLabel}
                </td>
                <td className="text-right font-mono tabular-nums text-[9.5px]">
                  {formatRupiah(totals.ppnAmount)}
                </td>
              </tr>
              <tr className="bg-[#F3F3F1] font-bold">
                <td colSpan={5} className="text-right uppercase text-[10px]">
                  Total Nilai Kontrak (Harga SPK)
                </td>
                <td className="text-right font-mono tabular-nums text-[10px]">
                  {formatRupiah(totals.grandTotal)}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mt-1.5 text-[10px]">
            <strong>Terbilang:</strong> <em>{totals.terbilangGrandTotal}</em>
          </div>
          <div className="mt-0.5 text-[9px] text-[#333] tabular-nums">
            Catatan perpajakan pembayaran: {totals.pphLabel} sebesar{' '}
            <strong>{formatRupiah(totals.pphAmount)}</strong> (estimasi nilai bersih ditransfer ke
            PENYEDIA setelah pemotongan PPh 23: <strong>{formatRupiah(totals.estimasiNetto)}</strong>
            ).
          </div>
        </div>

        {/* Instruksi Kepada Penyedia */}
        <div className="mb-3 avoid-break">
          <div className="text-[10.5px] font-bold uppercase tracking-wide mb-1">
            Instruksi Kepada Penyedia:
          </div>
          <ol className="list-decimal pl-5 space-y-0.5 text-[10px] text-justify leading-[1.4]">
            <li>
              <strong>Waktu &amp; Lokasi:</strong> Pelaksanaan/masa layanan berlaku mulai tanggal{' '}
              <strong>{formatTanggalId(data.tanggalMulai)}</strong> sampai dengan{' '}
              <strong>{formatTanggalId(data.tanggalSelesai)}</strong>
              {durationDays ? ` (${durationDays} hari kalender)` : ''} di lokasi:{' '}
              {data.lokasiPekerjaan}. Jenis kontrak: <strong>{data.jenisKontrak}</strong>.
            </li>
            <li>
              <strong>Pembayaran:</strong> Dilaksanakan secara{' '}
              <strong>{data.caraPembayaran}</strong>. {data.terminDeskripsi} Pembayaran paling lambat{' '}
              {data.jatuhTempoHariKerja} hari kerja sejak dokumen tagihan lengkap dan sah diterima.
            </li>
            <li>
              <strong>Tingkat Layanan (SLA):</strong> Target ketersediaan minimal{' '}
              <strong>{data.slaUptimePersen}</strong>/bulan, rasio bandwidth{' '}
              {data.slaBandwidthRatio}, MTTR maksimal <strong>{data.slaMttrJam} jam</strong>, dan
              dukungan {data.slaSupportHours}.
            </li>
            <li>
              <strong>Denda Keterlambatan:</strong> Sebesar{' '}
              <strong>{data.dendaPersenPerMil}‰ per hari</strong> keterlambatan dari nilai kontrak
              atau bagian kontrak (sebelum PPN), dengan batas maksimal{' '}
              <strong>{data.dendaMaksPersen}%</strong>.
            </li>
            <li>
              <strong>Ketentuan Mengikat:</strong> Selain ketentuan di atas, pekerjaan ini tunduk
              pada Syarat Umum Surat Perintah Kerja (SSUK) serta Spesifikasi Teknis &amp; SLA yang
              merupakan bagian tidak terpisahkan dari SPK ini.
            </li>
          </ol>
          {data.catatanTambahan ? (
            <p className="text-[9.5px] mt-1.5 text-justify">
              <strong>Catatan Tambahan:</strong> {data.catatanTambahan}
            </p>
          ) : null}
        </div>

        {/* Blok Tanda Tangan */}
        <div className="mt-5 avoid-break text-[10.5px]">
          <div className="text-right mb-2">
            {data.kotaPenetapan}, {formatTanggalId(data.tanggalSpk)}
          </div>
          <div className="grid grid-cols-2 gap-6 text-center">
            <div className="flex flex-col justify-between">
              <div>
                <div>Untuk dan atas nama</div>
                <div className="font-bold">{data.ppkSatker}</div>
                <div>{data.ppkJabatan}</div>
              </div>
              <div className="h-[76px]" />
              <div>
                <div className="font-bold underline">{data.ppkNama}</div>
                <div className="text-[9.5px] font-mono">NIP. {data.ppkNip}</div>
              </div>
            </div>
            <div className="flex flex-col justify-between">
              <div>
                <div>Menerima dan menyetujui,</div>
                <div className="font-bold">{data.penyediaNama}</div>
                <div>{data.penyediaJabatan}</div>
              </div>
              <div className="h-[76px] flex items-center justify-center">
                {data.includeMeterai ? (
                  <div className="w-[78px] h-[44px] border border-dashed border-[#888] flex items-center justify-center text-[8px] text-[#666] leading-tight">
                    Meterai
                    <br />
                    Rp10.000
                  </div>
                ) : null}
              </div>
              <div>
                <div className="font-bold underline">{data.penyediaPimpinan}</div>
                <div className="text-[9.5px]">{data.penyediaJabatan}</div>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* LAMPIRAN I — SYARAT UMUM SPK (SSUK) */}
      {data.includeLampiranSsuk && (
        <article className={`doc-paper ${paperClass} mx-auto page-break-before text-[10.5px] leading-[1.42]`}>
          <div className="text-center mb-4 pb-2 border-b border-[#1a1a1a]">
            <div className="text-[11px] font-bold tracking-wide">
              LAMPIRAN I SURAT PERINTAH KERJA (SPK)
            </div>
            <div className="text-[9.5px] text-[#333] mt-0.5">
              Nomor: <span className="font-mono">{data.nomorSpk}</span> · Tanggal:{' '}
              {formatTanggalId(data.tanggalSpk)}
            </div>
            <div className="text-[13px] font-bold uppercase underline mt-2 tracking-wide">
              Syarat Umum Surat Perintah Kerja (SSUK)
            </div>
            <div className="text-[9.5px] text-[#444] mt-0.5">
              Paket: {data.namaPaket}
            </div>
          </div>

          <div className="space-y-2.5 text-[10px]">
            {ssukArticles.map((art) => (
              <section key={art.nomor} className="avoid-break">
                <h4 className="font-bold text-[10px] tracking-wide mb-0.5">
                  PASAL {art.nomor} — {art.judul}
                </h4>
                <div className="space-y-0.5">
                  {art.ayat.map((text, idx) => (
                    <div key={idx} className="grid grid-cols-[24px_1fr] gap-1 text-justify">
                      <span className="tabular-nums">({idx + 1})</span>
                      <span>{text}</span>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-6 pt-3 border-t border-[#D6D3CB] flex justify-between items-start text-[9.5px] avoid-break">
            <div>
              <div className="font-bold">Paraf PIHAK PERTAMA (PPK)</div>
              <div className="h-10" />
              <div>({data.ppkNama})</div>
            </div>
            <div className="text-right">
              <div className="font-bold">Paraf PIHAK KEDUA (PENYEDIA)</div>
              <div className="h-10" />
              <div>({data.penyediaPimpinan})</div>
            </div>
          </div>
        </article>
      )}

      {/* LAMPIRAN II — SPESIFIKASI TEKNIS & SLA */}
      {data.includeLampiranSla && (
        <article className={`doc-paper ${paperClass} mx-auto page-break-before text-[10.5px] leading-[1.45]`}>
          <div className="text-center mb-4 pb-2 border-b border-[#1a1a1a]">
            <div className="text-[11px] font-bold tracking-wide">
              LAMPIRAN II SURAT PERINTAH KERJA (SPK)
            </div>
            <div className="text-[9.5px] text-[#333] mt-0.5">
              Nomor: <span className="font-mono">{data.nomorSpk}</span> · Tanggal:{' '}
              {formatTanggalId(data.tanggalSpk)}
            </div>
            <div className="text-[13px] font-bold uppercase underline mt-2 tracking-wide">
              Spesifikasi Teknis &amp; Service Level Agreement (SLA)
            </div>
          </div>

          <div className="mb-4">
            <div className="text-[10.5px] font-bold uppercase mb-1.5">
              A. Rincian Titik Layanan &amp; Bandwidth
            </div>
            <table className="doc-table text-[10px]">
              <thead>
                <tr className="bg-[#F3F3F1]">
                  <th className="w-8 text-center">No.</th>
                  <th className="text-left">Layanan</th>
                  <th className="text-left">Spesifikasi Teknis</th>
                  <th className="text-left">Lokasi Titik Pasang</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="text-center tabular-nums">{idx + 1}</td>
                    <td className="font-semibold">{item.uraian}</td>
                    <td>{item.spesifikasi || '-'}</td>
                    <td>{item.lokasi || data.lokasiPekerjaan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mb-4">
            <div className="text-[10.5px] font-bold uppercase mb-1.5">
              B. Standar Parameter Service Level Agreement (SLA)
            </div>
            <table className="doc-table text-[10px]">
              <thead>
                <tr className="bg-[#F3F3F1]">
                  <th className="w-8 text-center">No.</th>
                  <th className="w-[210px] text-left">Parameter Kinerja</th>
                  <th className="text-left">Target / Standar Layanan</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="text-center tabular-nums">1</td>
                  <td>Tingkat Ketersediaan (Uptime)</td>
                  <td>
                    <strong>{data.slaUptimePersen}</strong> setiap bulan kalender (24 jam × jumlah hari bulan berjalan)
                  </td>
                </tr>
                <tr>
                  <td className="text-center tabular-nums">2</td>
                  <td>Rasio Bandwidth</td>
                  <td>{data.slaBandwidthRatio}</td>
                </tr>
                <tr>
                  <td className="text-center tabular-nums">3</td>
                  <td>Alokasi IP Public</td>
                  <td>{data.slaIpPublic}</td>
                </tr>
                <tr>
                  <td className="text-center tabular-nums">4</td>
                  <td>Mean Time To Repair (MTTR)</td>
                  <td>Maksimal {data.slaMttrJam} jam sejak tiket gangguan dibuka</td>
                </tr>
                <tr>
                  <td className="text-center tabular-nums">5</td>
                  <td>Latensi (Latency)</td>
                  <td>{data.slaLatencyMs}</td>
                </tr>
                <tr>
                  <td className="text-center tabular-nums">6</td>
                  <td>Packet Loss</td>
                  <td>{data.slaPacketLoss}</td>
                </tr>
                <tr>
                  <td className="text-center tabular-nums">7</td>
                  <td>Dukungan Teknis &amp; NOC</td>
                  <td>{data.slaSupportHours}</td>
                </tr>
                <tr>
                  <td className="text-center tabular-nums">8</td>
                  <td>Pelaporan &amp; Monitoring</td>
                  <td>Akses grafik pemantauan MRTG/NMS dan laporan SLA bulanan sebagai syarat pembayaran</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mb-4 avoid-break">
            <div className="text-[10.5px] font-bold uppercase mb-1">
              C. Ketentuan Restitusi / Kompensasi Downtime
            </div>
            <p className="text-[10px] text-justify">{data.slaRestitusiKlausul}</p>
            <div className="mt-2 p-2.5 border border-[#1a1a1a] bg-[#FAFAFA] text-[9.5px]">
              <strong>Rumus Perhitungan Praktis Restitusi Bulanan:</strong>
              <div className="font-mono mt-1">
                Restitusi = ((Total Menit Downtime − Toleransi SLA) ÷ Total Menit Bulan Berjalan) × Tagihan Bulanan
              </div>
            </div>
          </div>

          <div className="mb-6 avoid-break">
            <div className="text-[10.5px] font-bold uppercase mb-1">
              D. Saluran Pelaporan &amp; Eskalasi Gangguan
            </div>
            <table className="doc-table text-[10px]">
              <tbody>
                <tr>
                  <td className="w-[180px] font-semibold bg-[#FAFAFA]">Penyedia / ISP</td>
                  <td>{data.penyediaNama}</td>
                </tr>
                <tr>
                  <td className="font-semibold bg-[#FAFAFA]">Hotline / NOC 24 Jam</td>
                  <td>{data.penyediaTelepon}</td>
                </tr>
                <tr>
                  <td className="font-semibold bg-[#FAFAFA]">Pos-el Tiket Gangguan</td>
                  <td>{data.penyediaEmail}</td>
                </tr>
                <tr>
                  <td className="font-semibold bg-[#FAFAFA]">Lokasi Demarkasi</td>
                  <td>{data.lokasiPekerjaan}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-6 text-center text-[10px] avoid-break">
            <div>
              <div className="font-bold">PIHAK PERTAMA (PPK)</div>
              <div>{data.ppkSatker}</div>
              <div className="h-16" />
              <div className="font-bold underline">{data.ppkNama}</div>
              <div className="text-[9px] font-mono">NIP. {data.ppkNip}</div>
            </div>
            <div>
              <div className="font-bold">PIHAK KEDUA (PENYEDIA)</div>
              <div>{data.penyediaNama}</div>
              <div className="h-16" />
              <div className="font-bold underline">{data.penyediaPimpinan}</div>
              <div className="text-[9px]">{data.penyediaJabatan}</div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
};
