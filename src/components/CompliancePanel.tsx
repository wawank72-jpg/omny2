import React from 'react';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import type { SpkData, CalculatedTotals, ComplianceCheck } from '../types/spk';
import { formatRupiah } from '../lib/spkUtils';

interface CompliancePanelProps {
  data: SpkData;
  totals: CalculatedTotals;
  checks: ComplianceCheck[];
}

export const CompliancePanel: React.FC<CompliancePanelProps> = ({ data, totals, checks }) => {
  const sesuaiCount = checks.filter((c) => c.status === 'sesuai').length;
  const attentionCount = checks.filter((c) => c.status !== 'sesuai').length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-[#DEDBD2] rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-5 border-b border-[#ECEAE2]">
          <div>
            <h2 className="text-[20px] font-semibold text-[#1C1917] tracking-tight">
              Pemeriksaan Kepatuhan Regulasi SPK
            </h2>
            <p className="text-[13px] text-[#57534E] mt-1">
              Validasi otomatis rancangan SPK terhadap ketentuan pengadaan barang/jasa pemerintah dan perpajakan yang berlaku.
            </p>
          </div>
          <div className="text-[12px] text-[#57534E] tabular-nums shrink-0">
            <span className="font-semibold text-[#14532D]">{sesuaiCount} sesuai</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-[#92400E]">{attentionCount} perlu tinjauan</span>
          </div>
        </div>

        {/* Summary Numbers Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-5 border-b border-[#ECEAE2]">
          <div>
            <div className="text-[11px] text-[#78716C]">Nilai Kontrak (Bruto)</div>
            <div className="text-[16px] font-semibold font-mono tabular-nums text-[#1C1917] mt-0.5">
              {formatRupiah(totals.grandTotal)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#78716C]">Batas Pengadaan Langsung</div>
            <div className="text-[16px] font-semibold font-mono tabular-nums text-[#1C1917] mt-0.5">
              Rp200.000.000
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#78716C]">PPN Terhitung</div>
            <div className="text-[16px] font-semibold font-mono tabular-nums text-[#1C1917] mt-0.5">
              {formatRupiah(totals.ppnAmount)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#78716C]">Estimasi PPh Pasal 23</div>
            <div className="text-[16px] font-semibold font-mono tabular-nums text-[#1C1917] mt-0.5">
              {formatRupiah(totals.pphAmount)}
            </div>
          </div>
        </div>

        {/* Check Items */}
        <div className="divide-y divide-[#EFEDE8]">
          {checks.map((item) => {
            const isOk = item.status === 'sesuai';
            const isMissing = item.status === 'perlu_dilengkapi';
            return (
              <div key={item.id} className="py-4 flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  {isOk ? (
                    <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                  ) : isMissing ? (
                    <Info className="w-4 h-4 text-[#1B365D]" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#B45309]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-[13.5px] font-semibold text-[#1C1917]">{item.label}</h3>
                    <span className="text-[11.5px] text-[#78716C]">{item.regulation}</span>
                  </div>
                  <p className="text-[12.5px] text-[#57534E] mt-1 leading-relaxed">
                    {item.message}
                  </p>
                  <div className="text-[11px] font-medium mt-1">
                    {isOk ? (
                      <span className="text-[#15803D]">Status: Sesuai</span>
                    ) : isMissing ? (
                      <span className="text-[#1B365D]">Status: Perlu dilengkapi</span>
                    ) : (
                      <span className="text-[#B45309]">Status: Perlu perhatian</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ringkasan Regulasi Acuan */}
      <div className="bg-white border border-[#DEDBD2] rounded-lg p-6">
        <h3 className="text-[15px] font-semibold text-[#1C1917] mb-3">
          Rujukan Regulasi Utama yang Diterapkan
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12.5px] text-[#44403C]">
          <div className="pb-3 border-b md:border-b-0 md:border-r border-[#EFEDE8] md:pr-4 space-y-2.5">
            <div>
              <div className="font-semibold text-[#1C1917]">Perpres No. 46 Tahun 2025</div>
              <p className="text-[#57534E] mt-0.5 leading-relaxed">
                Perubahan Kedua atas Perpres No. 16 Tahun 2018. Batas Pengadaan Langsung Jasa Lainnya (termasuk internet) paling banyak Rp200.000.000; nilai di atas Rp50.000.000 wajib diproses transaksional melalui SPSE.
              </p>
            </div>
            <div>
              <div className="font-semibold text-[#1C1917]">Peraturan LKPP No. 12 Tahun 2021</div>
              <p className="text-[#57534E] mt-0.5 leading-relaxed">
                Pedoman pelaksanaan pengadaan melalui penyedia, termasuk struktur baku Surat Perintah Kerja (SPK), Syarat Umum SPK (SSUK), BAST, adendum, dan denda keterlambatan 1‰ per hari (maks. 5%).
              </p>
            </div>
          </div>
          <div className="space-y-2.5">
            <div>
              <div className="font-semibold text-[#1C1917]">UU HPP &amp; PMK No. 131 Tahun 2024</div>
              <p className="text-[#57534E] mt-0.5 leading-relaxed">
                Penyerahan Jasa Kena Pajak non-mewah (jasa internet) dikenakan PPN tarif formal 12% atas DPP Nilai Lain sebesar 11/12 dari harga penggantian, sehingga tarif efektifnya tetap 11%.
              </p>
            </div>
            <div>
              <div className="font-semibold text-[#1C1917]">PMK No. 141/PMK.03/2015 &amp; UU No. 10 Tahun 2020</div>
              <p className="text-[#57534E] mt-0.5 leading-relaxed">
                Jasa internet termasuk sambungannya dikenai pemotongan PPh Pasal 23 sebesar 2% dari jumlah bruto sebelum PPN (4% tanpa NPWP). Bea Meterai kontrak Rp10.000 per dokumen asli.
              </p>
            </div>
          </div>
        </div>
        <p className="text-[11.5px] text-[#78716C] mt-4 pt-3 border-t border-[#EFEDE8]">
          Catatan: Perhitungan pajak aktif saat ini menggunakan <strong className="text-[#44403C]">{data.taxScheme === 'ppn_12_dpp_nilai_lain' ? 'PPN 12% DPP Nilai Lain (11/12)' : data.taxScheme}</strong>. Dokumen ini merupakan alat bantu penyusunan kontrak dan tetap memerlukan verifikasi akhir oleh PPK dan unit hukum/keuangan instansi Anda.
        </p>
      </div>
    </div>
  );
};
