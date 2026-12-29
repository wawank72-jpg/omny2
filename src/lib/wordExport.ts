import type { SpkData, CalculatedTotals } from '../types/spk';
import {
  formatRupiah,
  formatNumberId,
  formatTanggalId,
  formatHariTanggalTerbilang,
  calcDurationDays,
} from './spkUtils';
import { buildSsukArticles } from '../data/ssukClauses';

function esc(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildSpkPlainText(data: SpkData, totals: CalculatedTotals): string {
  const days = calcDurationDays(data.tanggalMulai, data.tanggalSelesai);
  const lines: string[] = [
    data.namaInstansiInduk.toUpperCase(),
    data.namaSatuanKerja.toUpperCase(),
    data.alamatKop,
    '====================================================================',
    'SURAT PERINTAH KERJA (SPK)',
    `Nomor   : ${data.nomorSpk}`,
    `Tanggal : ${formatTanggalId(data.tanggalSpk)}`,
    `Paket   : ${data.namaPaket}`,
    `Metode  : ${data.metodePengadaan}${data.kodeSpse ? ` (SPSE/RUP: ${data.kodeSpse})` : ''}`,
    `Sumber  : ${data.sumberDana} | MAK: ${data.kodeMak}`,
    '--------------------------------------------------------------------',
    'PIHAK PERTAMA (PPK):',
    `Nama    : ${data.ppkNama}`,
    `NIP     : ${data.ppkNip}`,
    `Jabatan : ${data.ppkJabatan} — ${data.ppkSatker}`,
    `Alamat  : ${data.ppkAlamat}`,
    '',
    'PIHAK KEDUA (PENYEDIA):',
    `Nama    : ${data.penyediaNama}`,
    `Pimpinan: ${data.penyediaPimpinan} (${data.penyediaJabatan})`,
    `Alamat  : ${data.penyediaAlamat}`,
    `NPWP    : ${data.penyediaNpwp} | Izin ISP: ${data.penyediaIzinIsp}`,
    `Rekening: ${data.penyediaBank} - ${data.penyediaRekening} a.n. ${data.penyediaAtasNama}`,
    '--------------------------------------------------------------------',
    'RINCIAN PEKERJAAN:',
    ...data.items.map(
      (it, idx) =>
        `${idx + 1}. ${it.uraian} | ${formatNumberId(it.volume)} ${it.satuan} x ${formatRupiah(it.hargaSatuan)} = ${formatRupiah(Math.round(it.volume * it.hargaSatuan))}`
    ),
    '--------------------------------------------------------------------',
    `Subtotal (DPP)            : ${formatRupiah(totals.subtotal)}`,
    ...(data.taxScheme === 'ppn_12_dpp_nilai_lain'
      ? [`DPP Nilai Lain (11/12)    : ${formatRupiah(totals.dppNilaiLain)}`]
      : []),
    `${totals.ppnLabel.padEnd(26)}: ${formatRupiah(totals.ppnAmount)}`,
    `TOTAL HARGA SPK           : ${formatRupiah(totals.grandTotal)}`,
    `Terbilang                 : ${totals.terbilangGrandTotal}`,
    `Catatan PPh Pasal 23      : ${totals.pphLabel} = ${formatRupiah(totals.pphAmount)}`,
    `Estimasi Netto Diterima   : ${formatRupiah(totals.estimasiNetto)}`,
    '--------------------------------------------------------------------',
    `Masa Layanan              : ${formatTanggalId(data.tanggalMulai)} s.d. ${formatTanggalId(data.tanggalSelesai)}${days ? ` (${days} hari kalender)` : ''}`,
    `SLA Uptime / MTTR         : ${data.slaUptimePersen} / Maks. ${data.slaMttrJam} jam`,
    `Pembayaran                : ${data.caraPembayaran} (${data.jatuhTempoHariKerja} hari kerja)`,
    `Denda Keterlambatan       : ${data.dendaPersenPerMil}‰/hari, maks. ${data.dendaMaksPersen}%`,
  ];
  return lines.join('\n');
}

export function downloadSpkAsWord(data: SpkData, totals: CalculatedTotals): void {
  const fontFamily =
    data.docFont === 'serif'
      ? '"Source Serif 4", "Times New Roman", Georgia, serif'
      : '"Plus Jakarta Sans", Arial, sans-serif';
  const pageSize = data.paperSize === 'F4' ? '215mm 330mm' : '210mm 297mm';
  const days = calcDurationDays(data.tanggalMulai, data.tanggalSelesai);
  const ssukArticles = buildSsukArticles(data, totals);

  const itemsRows = data.items
    .map(
      (item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>
          <strong>${esc(item.uraian)}</strong>
          ${item.spesifikasi ? `<br/><span style="font-size:9pt;color:#333;">${esc(item.spesifikasi)}</span>` : ''}
          ${item.lokasi ? `<br/><span style="font-size:8.5pt;color:#555;">Lokasi: ${esc(item.lokasi)}</span>` : ''}
        </td>
        <td style="text-align:center;">${esc(formatNumberId(item.volume))}</td>
        <td style="text-align:center;">${esc(item.satuan)}</td>
        <td style="text-align:right;">${esc(formatRupiah(item.hargaSatuan))}</td>
        <td style="text-align:right;">${esc(formatRupiah(Math.round(item.volume * item.hargaSatuan)))}</td>
      </tr>`
    )
    .join('');

  const dasarHukumHtml = data.dasarHukum
    .map(
      (dh, idx) => `
      <tr>
        <td style="border:none;width:24px;vertical-align:top;padding:1px 0;">${idx + 1}.</td>
        <td style="border:none;vertical-align:top;padding:1px 0;text-align:justify;">${esc(dh.text)}</td>
      </tr>`
    )
    .join('');

  const ssukHtml = data.includeLampiranSsuk
    ? `
    <div style="page-break-before:always;"></div>
    <p style="text-align:center;font-weight:bold;font-size:11pt;margin:0;">LAMPIRAN I SURAT PERINTAH KERJA (SPK)</p>
    <p style="text-align:center;font-size:9.5pt;margin:2px 0 4px;">Nomor: ${esc(data.nomorSpk)} &nbsp;|&nbsp; Tanggal: ${esc(formatTanggalId(data.tanggalSpk))}</p>
    <p style="text-align:center;font-weight:bold;font-size:12pt;margin:6px 0 12px;text-decoration:underline;">SYARAT UMUM SURAT PERINTAH KERJA (SSUK)</p>
    ${ssukArticles
      .map(
        (art) => `
      <p style="font-weight:bold;font-size:10pt;margin:10px 0 3px;">PASAL ${art.nomor} &mdash; ${esc(art.judul)}</p>
      <table style="width:100%;border-collapse:collapse;border:none;">
        ${art.ayat
          .map(
            (text, idx) => `
          <tr>
            <td style="border:none;width:28px;vertical-align:top;padding:1px 0;font-size:9.5pt;">(${idx + 1})</td>
            <td style="border:none;vertical-align:top;padding:1px 0;font-size:9.5pt;text-align:justify;">${esc(text)}</td>
          </tr>`
          )
          .join('')}
      </table>`
      )
      .join('')}
  `
    : '';

  const slaHtml = data.includeLampiranSla
    ? `
    <div style="page-break-before:always;"></div>
    <p style="text-align:center;font-weight:bold;font-size:11pt;margin:0;">LAMPIRAN II SURAT PERINTAH KERJA (SPK)</p>
    <p style="text-align:center;font-size:9.5pt;margin:2px 0 4px;">Nomor: ${esc(data.nomorSpk)} &nbsp;|&nbsp; Tanggal: ${esc(formatTanggalId(data.tanggalSpk))}</p>
    <p style="text-align:center;font-weight:bold;font-size:12pt;margin:6px 0 12px;text-decoration:underline;">SPESIFIKASI TEKNIS &amp; SERVICE LEVEL AGREEMENT (SLA)</p>
    <table class="grid">
      <thead>
        <tr style="background:#f2f2f2;">
          <th style="width:36px;">No.</th>
          <th style="width:200px;text-align:left;">Parameter Layanan</th>
          <th style="text-align:left;">Standar / Target Kinerja</th>
        </tr>
      </thead>
      <tbody>
        <tr><td style="text-align:center;">1</td><td>Tingkat Ketersediaan (Uptime)</td><td><strong>${esc(data.slaUptimePersen)}</strong> per bulan kalender</td></tr>
        <tr><td style="text-align:center;">2</td><td>Rasio Bandwidth</td><td>${esc(data.slaBandwidthRatio)}</td></tr>
        <tr><td style="text-align:center;">3</td><td>Alokasi IP Public</td><td>${esc(data.slaIpPublic)}</td></tr>
        <tr><td style="text-align:center;">4</td><td>Mean Time To Repair (MTTR)</td><td>Maksimal ${esc(String(data.slaMttrJam))} jam sejak laporan tiket dibuka</td></tr>
        <tr><td style="text-align:center;">5</td><td>Latensi (Latency)</td><td>${esc(data.slaLatencyMs)}</td></tr>
        <tr><td style="text-align:center;">6</td><td>Packet Loss</td><td>${esc(data.slaPacketLoss)}</td></tr>
        <tr><td style="text-align:center;">7</td><td>Dukungan Teknis &amp; NOC</td><td>${esc(data.slaSupportHours)}</td></tr>
        <tr><td style="text-align:center;">8</td><td>Lokasi Pemasangan</td><td>${esc(data.lokasiPekerjaan)}</td></tr>
      </tbody>
    </table>
    <p style="font-weight:bold;font-size:10pt;margin:14px 0 4px;">Ketentuan Restitusi / Kompensasi Downtime</p>
    <p style="font-size:9.5pt;text-align:justify;margin:0;">${esc(data.slaRestitusiKlausul)}</p>
    <p style="font-size:9.5pt;margin:12px 0 4px;"><strong>Kontak Layanan / Eskalasi Gangguan PENYEDIA:</strong> ${esc(data.penyediaTelepon)} | ${esc(data.penyediaEmail)}</p>
  `
    : '';

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office"
        xmlns:w="urn:schemas-microsoft-com:office:word"
        xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <meta charset="utf-8" />
    <title>SPK - ${esc(data.namaPaket)}</title>
    <style>
      @page { size: ${pageSize}; margin: 18mm 18mm 18mm 20mm; }
      body { font-family: ${fontFamily}; font-size: 10pt; line-height: 1.4; color: #111; }
      table.grid { width: 100%; border-collapse: collapse; margin: 6px 0; }
      table.grid th, table.grid td { border: 1px solid #1a1a1a; padding: 5px 7px; vertical-align: top; font-size: 9.5pt; }
      table.plain { width: 100%; border-collapse: collapse; }
      table.plain td { border: none; padding: 1.5px 3px; vertical-align: top; font-size: 9.5pt; }
    </style>
  </head>
  <body>
    <table style="width:100%;border-collapse:collapse;border:none;border-bottom:3px solid #111;margin-bottom:10px;">
      <tr>
        ${
          data.logoDataUrl
            ? `<td style="width:70px;border:none;vertical-align:middle;padding-bottom:8px;"><img src="${data.logoDataUrl}" width="60" height="60" /></td>`
            : ''
        }
        <td style="border:none;text-align:center;vertical-align:middle;padding-bottom:8px;">
          <div style="font-size:12pt;font-weight:bold;letter-spacing:0.3px;">${esc(data.namaInstansiInduk.toUpperCase())}</div>
          <div style="font-size:13pt;font-weight:bold;margin-top:2px;">${esc(data.namaSatuanKerja.toUpperCase())}</div>
          <div style="font-size:9pt;margin-top:2px;">${esc(data.alamatKop)}</div>
          <div style="font-size:8.5pt;color:#333;">${esc(data.kontakKop)}</div>
        </td>
      </tr>
    </table>

    <table class="grid">
      <tr>
        <td style="width:36%;text-align:center;vertical-align:middle;" rowspan="2">
          <div style="font-weight:bold;font-size:11pt;">SURAT PERINTAH KERJA (SPK)</div>
          <div style="font-size:9pt;margin-top:3px;">${esc(data.metodePengadaan)}</div>
        </td>
        <td style="width:64%;">
          <strong>SATUAN KERJA:</strong> ${esc(data.namaSatuanKerja)}<br/>
          <strong>NOMOR DAN TANGGAL SPK:</strong><br/>
          Nomor: ${esc(data.nomorSpk)}<br/>
          Tanggal: ${esc(formatTanggalId(data.tanggalSpk))}
        </td>
      </tr>
      <tr>
        <td>
          <strong>NAMA PAKET PEKERJAAN:</strong><br/>
          ${esc(data.namaPaket)}
          ${data.kodeSpse ? `<br/><span style="font-size:8.5pt;">Kode RUP/SPSE: ${esc(data.kodeSpse)}</span>` : ''}
        </td>
      </tr>
      <tr>
        <td>
          <strong>SUMBER DANA:</strong><br/>
          ${esc(data.sumberDana)}<br/>
          <span style="font-size:8.5pt;">MAK: ${esc(data.kodeMak)}</span>
        </td>
        <td>
          <strong>NOMOR DAN TANGGAL DOKUMEN PENGADAAN:</strong><br/>
          Nomor: ${esc(data.nomorDokumenPengadaan)}<br/>
          Tanggal: ${esc(formatTanggalId(data.tanggalDokumenPengadaan))}
          ${
            data.nomorSppbj
              ? `<br/><strong>SPPBJ:</strong> ${esc(data.nomorSppbj)} (${esc(formatTanggalId(data.tanggalSppbj))})`
              : ''
          }
        </td>
      </tr>
    </table>

    <p style="font-size:9.5pt;text-align:justify;margin:10px 0 6px;">
      Yang bertanda tangan di bawah ini, ${esc(formatHariTanggalTerbilang(data.tanggalSpk))}, kami yang bertindak untuk dan atas nama masing-masing pihak:
    </p>

    <table class="plain" style="margin-bottom:6px;">
      <tr><td style="width:18px;"><strong>1.</strong></td><td style="width:140px;">Nama</td><td style="width:10px;">:</td><td><strong>${esc(data.ppkNama)}</strong></td></tr>
      <tr><td></td><td>NIP</td><td>:</td><td>${esc(data.ppkNip)}</td></tr>
      <tr><td></td><td>Jabatan</td><td>:</td><td>${esc(data.ppkJabatan)} &mdash; ${esc(data.ppkSatker)}</td></tr>
      <tr><td></td><td>Dasar Kewenangan</td><td>:</td><td>${esc(data.ppkSk)}</td></tr>
      <tr><td></td><td>Alamat</td><td>:</td><td>${esc(data.ppkAlamat)}</td></tr>
      <tr><td></td><td colspan="3">Selanjutnya disebut sebagai <strong>PIHAK PERTAMA (PPK)</strong>.</td></tr>
    </table>

    <table class="plain" style="margin-bottom:8px;">
      <tr><td style="width:18px;"><strong>2.</strong></td><td style="width:140px;">Nama Badan Usaha</td><td style="width:10px;">:</td><td><strong>${esc(data.penyediaNama)}</strong></td></tr>
      <tr><td></td><td>Nama / Jabatan</td><td>:</td><td>${esc(data.penyediaPimpinan)} / ${esc(data.penyediaJabatan)}</td></tr>
      <tr><td></td><td>NPWP / NIB</td><td>:</td><td>${esc(data.penyediaNpwp)} / ${esc(data.penyediaNib)}</td></tr>
      <tr><td></td><td>Izin Penyelenggara ISP</td><td>:</td><td>${esc(data.penyediaIzinIsp)}</td></tr>
      <tr><td></td><td>Akta Perusahaan</td><td>:</td><td>${esc(data.penyediaAkta)}</td></tr>
      <tr><td></td><td>Alamat Domisili</td><td>:</td><td>${esc(data.penyediaAlamat)}</td></tr>
      <tr><td></td><td>Rekening Pembayaran</td><td>:</td><td>${esc(data.penyediaBank)} No. ${esc(data.penyediaRekening)} a.n. ${esc(data.penyediaAtasNama)}</td></tr>
      <tr><td></td><td colspan="3">Selanjutnya disebut sebagai <strong>PIHAK KEDUA (PENYEDIA)</strong>.</td></tr>
    </table>

    <p style="font-size:9.5pt;font-weight:bold;margin:8px 0 3px;">DASAR HUKUM:</p>
    <table class="plain">${dasarHukumHtml}</table>

    <p style="font-size:9.5pt;font-weight:bold;margin:10px 0 4px;">RINCIAN PEKERJAAN DAN HARGA:</p>
    <table class="grid">
      <thead>
        <tr style="background:#f2f2f2;">
          <th style="width:28px;">No.</th>
          <th style="text-align:left;">Uraian Layanan / Spesifikasi</th>
          <th style="width:48px;">Vol.</th>
          <th style="width:56px;">Satuan</th>
          <th style="width:105px;text-align:right;">Harga Satuan</th>
          <th style="width:110px;text-align:right;">Total Harga</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
        <tr>
          <td colspan="5" style="text-align:right;">Subtotal (DPP)</td>
          <td style="text-align:right;">${esc(formatRupiah(totals.subtotal))}</td>
        </tr>
        ${
          data.taxScheme === 'ppn_12_dpp_nilai_lain'
            ? `<tr><td colspan="5" style="text-align:right;font-size:9pt;color:#444;">DPP Nilai Lain (11/12 &times; Subtotal)</td><td style="text-align:right;font-size:9pt;color:#444;">${esc(formatRupiah(totals.dppNilaiLain))}</td></tr>`
            : ''
        }
        <tr>
          <td colspan="5" style="text-align:right;">${esc(totals.ppnLabel)}</td>
          <td style="text-align:right;">${esc(formatRupiah(totals.ppnAmount))}</td>
        </tr>
        <tr style="background:#f2f2f2;">
          <td colspan="5" style="text-align:right;font-weight:bold;">TOTAL NILAI KONTRAK (HARGA SPK)</td>
          <td style="text-align:right;font-weight:bold;">${esc(formatRupiah(totals.grandTotal))}</td>
        </tr>
      </tbody>
    </table>

    <p style="font-size:9.5pt;margin:4px 0 8px;"><strong>Terbilang:</strong> <em>${esc(totals.terbilangGrandTotal)}</em></p>
    <p style="font-size:8.5pt;color:#333;margin:0 0 10px;">
      Catatan Pajak Pembayaran: ${esc(totals.pphLabel)} = ${esc(formatRupiah(totals.pphAmount))} (estimasi nilai bersih diterima penyedia setelah potong PPh 23: ${esc(formatRupiah(totals.estimasiNetto))}).
    </p>

    <p style="font-size:9.5pt;font-weight:bold;margin:8px 0 3px;">INSTRUKSI KEPADA PENYEDIA:</p>
    <table class="plain">
      <tr><td style="width:18px;">1.</td><td style="text-align:justify;">Jangka waktu pelaksanaan/masa layanan berlaku sejak <strong>${esc(formatTanggalId(data.tanggalMulai))}</strong> s.d. <strong>${esc(formatTanggalId(data.tanggalSelesai))}</strong>${days ? ` (${days} hari kalender)` : ''} di lokasi: ${esc(data.lokasiPekerjaan)}.</td></tr>
      <tr><td>2.</td><td style="text-align:justify;">Cara pembayaran: <strong>${esc(data.caraPembayaran)}</strong>. ${esc(data.terminDeskripsi)} Batas waktu pembayaran maksimal ${esc(String(data.jatuhTempoHariKerja))} hari kerja sejak dokumen lengkap diterima.</td></tr>
      <tr><td>3.</td><td style="text-align:justify;">Target SLA: Uptime minimal <strong>${esc(data.slaUptimePersen)}</strong>/bulan, MTTR maksimal <strong>${esc(String(data.slaMttrJam))} jam</strong>, dukungan ${esc(data.slaSupportHours)}.</td></tr>
      <tr><td>4.</td><td style="text-align:justify;">Denda keterlambatan: <strong>${esc(String(data.dendaPersenPerMil))}‰ per hari</strong> keterlambatan dari nilai kontrak/bagian kontrak (sebelum PPN), maksimal <strong>${esc(String(data.dendaMaksPersen))}%</strong>.</td></tr>
      <tr><td>5.</td><td style="text-align:justify;">Selain ketentuan di atas, pelaksanaan pekerjaan tunduk pada <strong>Syarat Umum Surat Perintah Kerja (SSUK)</strong> dan <strong>Spesifikasi Teknis &amp; SLA</strong> yang merupakan bagian tidak terpisahkan dari SPK ini.</td></tr>
    </table>
    ${
      data.catatanTambahan
        ? `<p style="font-size:9pt;margin-top:8px;"><strong>Catatan Tambahan:</strong> ${esc(data.catatanTambahan)}</p>`
        : ''
    }

    <p style="font-size:9.5pt;margin:14px 0 6px;text-align:right;">${esc(data.kotaPenetapan)}, ${esc(formatTanggalId(data.tanggalSpk))}</p>
    <table style="width:100%;border-collapse:collapse;border:none;margin-top:4px;">
      <tr>
        <td style="width:50%;text-align:center;border:none;vertical-align:top;">
          Untuk dan atas nama<br/>
          <strong>${esc(data.ppkSatker)}</strong><br/>
          ${esc(data.ppkJabatan)}
          <div style="height:68px;"></div>
          <strong><u>${esc(data.ppkNama)}</u></strong><br/>
          NIP. ${esc(data.ppkNip)}
        </td>
        <td style="width:50%;text-align:center;border:none;vertical-align:top;">
          Menerima dan menyetujui,<br/>
          Untuk dan atas nama <strong>${esc(data.penyediaNama)}</strong><br/>
          ${esc(data.penyediaJabatan)}
          <div style="height:68px;padding-top:18px;font-size:8pt;color:#666;">
            ${data.includeMeterai ? '[Meterai Rp10.000]' : ''}
          </div>
          <strong><u>${esc(data.penyediaPimpinan)}</u></strong>
        </td>
      </tr>
    </table>

    ${ssukHtml}
    ${slaHtml}
  </body>
  </html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const safeNo = data.nomorSpk.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'Draft';
  const a = document.createElement('a');
  a.href = url;
  a.download = `SPK_Jasa_Internet_${safeNo}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
