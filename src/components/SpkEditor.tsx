import React, { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Copy,
  Upload,
  X,
  Building2,
  Users,
  ReceiptText,
  Clock,
  Scale,
} from 'lucide-react';
import type {
  SpkData,
  SpkItem,
  CalculatedTotals,
  TaxScheme,
  PphScheme,
  ContractType,
  ProcurementMethod,
  PaymentSchedule,
} from '../types/spk';
import { formatRupiah, calcDurationDays } from '../lib/spkUtils';

type EditorSection = 'kop' | 'pihak' | 'layanan' | 'sla' | 'klausul';

interface SpkEditorProps {
  data: SpkData;
  totals: CalculatedTotals;
  onChange: (next: SpkData) => void;
}

const inputCls =
  'w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-[13px] text-[#1C1917] placeholder:text-[#A8A29E] transition-colors focus:border-[#1B365D] focus:outline-none focus:ring-2 focus:ring-[#1B365D]/15';
const labelCls = 'block text-[12px] font-medium text-[#44403C] mb-1';
const hintCls = 'text-[11px] text-[#78716C] mt-1';

export const SpkEditor: React.FC<SpkEditorProps> = ({ data, totals, onChange }) => {
  const [section, setSection] = useState<EditorSection>('kop');
  const logoInputRef = useRef<HTMLInputElement>(null);

  const update = <K extends keyof SpkData>(key: K, value: SpkData[K]) => {
    onChange({ ...data, [key]: value });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        update('logoDataUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateItem = (id: string, patch: Partial<SpkItem>) => {
    update(
      'items',
      data.items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const addItem = () => {
    const newItem: SpkItem = {
      id: `item-${Date.now()}`,
      uraian: 'Layanan Internet / Perangkat Tambahan',
      spesifikasi: '',
      lokasi: data.lokasiPekerjaan || '',
      volume: 1,
      satuan: 'Paket',
      hargaSatuan: 0,
    };
    update('items', [...data.items, newItem]);
  };

  const duplicateItem = (item: SpkItem) => {
    update('items', [...data.items, { ...item, id: `item-${Date.now()}` }]);
  };

  const removeItem = (id: string) => {
    if (data.items.length <= 1) return;
    update(
      'items',
      data.items.filter((it) => it.id !== id)
    );
  };

  const updateLegalBasis = (id: string, text: string) => {
    update(
      'dasarHukum',
      data.dasarHukum.map((dh) => (dh.id === id ? { ...dh, text } : dh))
    );
  };

  const addLegalBasis = () => {
    update('dasarHukum', [...data.dasarHukum, { id: `dh-${Date.now()}`, text: '' }]);
  };

  const removeLegalBasis = (id: string) => {
    update(
      'dasarHukum',
      data.dasarHukum.filter((dh) => dh.id !== id)
    );
  };

  const durationDays = calcDurationDays(data.tanggalMulai, data.tanggalSelesai);

  const sections: Array<{ id: EditorSection; label: string; icon: React.ReactNode }> = [
    { id: 'kop', label: 'Kop & Nomor', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'pihak', label: 'Para Pihak', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'layanan', label: 'Layanan & Pajak', icon: <ReceiptText className="w-3.5 h-3.5" /> },
    { id: 'sla', label: 'Waktu & SLA', icon: <Clock className="w-3.5 h-3.5" /> },
    { id: 'klausul', label: 'Klausul & Cetak', icon: <Scale className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="bg-white border border-[#DEDBD2] rounded-lg overflow-hidden flex flex-col">
      {/* Segmented Section Tabs */}
      <div className="flex items-center overflow-x-auto border-b border-[#E7E5DE] bg-[#FAF9F6] px-2 py-2 gap-1">
        {sections.map((s) => {
          const active = section === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`flex items-center gap-1.5 px-2.5 py-2 text-[12px] font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1B365D] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#EEECE6]'
              }`}
            >
              {s.icon}
              {s.label}
            </button>
          );
        })}
      </div>

      {/* Form Content */}
      <div className="p-5 space-y-5 overflow-y-auto">
        {section === 'kop' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-[14px] font-semibold text-[#1C1917]">Kop Surat Instansi</h3>
              <p className="text-[12px] text-[#78716C] mt-0.5">
                Identitas resmi satuan kerja yang muncul di bagian atas halaman pertama SPK.
              </p>
            </div>

            <div className="flex items-center gap-3 pb-3 border-b border-[#EFEDE8]">
              {data.logoDataUrl ? (
                <div className="relative w-14 h-14 rounded border border-[#D6D3CB] bg-white p-1 flex items-center justify-center shrink-0">
                  <img
                    src={data.logoDataUrl}
                    alt="Logo instansi"
                    className="max-w-full max-h-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => update('logoDataUrl', '')}
                    aria-label="Hapus logo"
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#1C1917] text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-14 h-14 rounded border border-dashed border-[#C7C3B8] bg-[#FAF9F6] flex items-center justify-center text-[10px] text-[#78716C] text-center px-1 shrink-0">
                  Tanpa Logo
                </div>
              )}
              <div className="flex-1 min-w-0">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D6D3CB] bg-white text-[12px] font-medium text-[#1C1917] hover:bg-[#FAF9F6] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Unggah Logo Kop
                </button>
                <p className={hintCls}>PNG/JPG/SVG maks. 1,5 MB. Disimpan lokal di peramban.</p>
              </div>
            </div>

            <div>
              <label className={labelCls}>Kementerian / Lembaga / Pemda (Induk)</label>
              <input
                type="text"
                value={data.namaInstansiInduk}
                onChange={(e) => update('namaInstansiInduk', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Nama Satuan Kerja / OPD / Unit</label>
              <input
                type="text"
                value={data.namaSatuanKerja}
                onChange={(e) => update('namaSatuanKerja', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Alamat Kop Surat</label>
              <input
                type="text"
                value={data.alamatKop}
                onChange={(e) => update('alamatKop', e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Kontak Kop (Telp / Web / Email)</label>
                <input
                  type="text"
                  value={data.kontakKop}
                  onChange={(e) => update('kontakKop', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Kota Penetapan</label>
                <input
                  type="text"
                  value={data.kotaPenetapan}
                  onChange={(e) => update('kotaPenetapan', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#EFEDE8] space-y-4">
              <h3 className="text-[14px] font-semibold text-[#1C1917]">Nomor &amp; Referensi Pengadaan</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Nomor SPK</label>
                  <input
                    type="text"
                    value={data.nomorSpk}
                    onChange={(e) => update('nomorSpk', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Tanggal SPK</label>
                  <input
                    type="date"
                    value={data.tanggalSpk}
                    onChange={(e) => update('tanggalSpk', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Nama Paket Pekerjaan</label>
                <input
                  type="text"
                  value={data.namaPaket}
                  onChange={(e) => update('namaPaket', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Metode Pengadaan</label>
                  <select
                    value={data.metodePengadaan}
                    onChange={(e) => update('metodePengadaan', e.target.value as ProcurementMethod)}
                    className={inputCls}
                  >
                    <option value="Pengadaan Langsung">Pengadaan Langsung</option>
                    <option value="E-Purchasing (Katalog Elektronik)">E-Purchasing (Katalog)</option>
                    <option value="Penunjukan Langsung">Penunjukan Langsung</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Kode Paket RUP / SPSE</label>
                  <input
                    type="text"
                    value={data.kodeSpse}
                    onChange={(e) => update('kodeSpse', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>No. BA Hasil Pengadaan / Penawaran</label>
                  <input
                    type="text"
                    value={data.nomorDokumenPengadaan}
                    onChange={(e) => update('nomorDokumenPengadaan', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Tanggal Dok. Pengadaan</label>
                  <input
                    type="date"
                    value={data.tanggalDokumenPengadaan}
                    onChange={(e) => update('tanggalDokumenPengadaan', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Nomor SPPBJ (opsional)</label>
                  <input
                    type="text"
                    value={data.nomorSppbj}
                    onChange={(e) => update('nomorSppbj', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Tanggal SPPBJ</label>
                  <input
                    type="date"
                    value={data.tanggalSppbj}
                    onChange={(e) => update('tanggalSppbj', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Sumber Dana (DIPA / DPA)</label>
                  <input
                    type="text"
                    value={data.sumberDana}
                    onChange={(e) => update('sumberDana', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Kode Akun / MAK / Rekening</label>
                  <input
                    type="text"
                    value={data.kodeMak}
                    onChange={(e) => update('kodeMak', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'pihak' && (
          <div className="space-y-5">
            <div className="space-y-3">
              <div>
                <h3 className="text-[14px] font-semibold text-[#1C1917]">
                  Pihak Pertama — Pejabat Pembuat Komitmen (PPK)
                </h3>
                <p className="text-[12px] text-[#78716C] mt-0.5">
                  Pejabat berwenang yang menandatangani kontrak atas nama instansi.
                </p>
              </div>
              <div>
                <label className={labelCls}>Nama Lengkap &amp; Gelar</label>
                <input
                  type="text"
                  value={data.ppkNama}
                  onChange={(e) => update('ppkNama', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>NIP</label>
                  <input
                    type="text"
                    value={data.ppkNip}
                    onChange={(e) => update('ppkNip', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Jabatan</label>
                  <input
                    type="text"
                    value={data.ppkJabatan}
                    onChange={(e) => update('ppkJabatan', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Satuan Kerja PPK</label>
                <input
                  type="text"
                  value={data.ppkSatker}
                  onChange={(e) => update('ppkSatker', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Dasar Kewenangan / SK Pengangkatan PPK</label>
                <input
                  type="text"
                  value={data.ppkSk}
                  onChange={(e) => update('ppkSk', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Alamat Kantor PPK</label>
                <input
                  type="text"
                  value={data.ppkAlamat}
                  onChange={(e) => update('ppkAlamat', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFEDE8] space-y-3">
              <div>
                <h3 className="text-[14px] font-semibold text-[#1C1917]">
                  Pihak Kedua — Penyedia Jasa Internet (ISP)
                </h3>
                <p className="text-[12px] text-[#78716C] mt-0.5">
                  Pastikan penyedia memiliki izin penyelenggaraan Jasa Akses Internet (ISP) aktif.
                </p>
              </div>
              <div>
                <label className={labelCls}>Nama Badan Usaha (PT / CV)</label>
                <input
                  type="text"
                  value={data.penyediaNama}
                  onChange={(e) => update('penyediaNama', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Nama Penandatangan</label>
                  <input
                    type="text"
                    value={data.penyediaPimpinan}
                    onChange={(e) => update('penyediaPimpinan', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Jabatan</label>
                  <input
                    type="text"
                    value={data.penyediaJabatan}
                    onChange={(e) => update('penyediaJabatan', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>NPWP 16 Digit / NITKU</label>
                  <input
                    type="text"
                    value={data.penyediaNpwp}
                    onChange={(e) => update('penyediaNpwp', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Nomor Induk Berusaha (NIB)</label>
                  <input
                    type="text"
                    value={data.penyediaNib}
                    onChange={(e) => update('penyediaNib', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Nomor Izin Penyelenggaraan ISP (Komdigi)</label>
                <input
                  type="text"
                  value={data.penyediaIzinIsp}
                  onChange={(e) => update('penyediaIzinIsp', e.target.value)}
                  className={`${inputCls} font-mono text-[12px]`}
                />
              </div>
              <div>
                <label className={labelCls}>Akta Pendirian / Perubahan Terakhir</label>
                <input
                  type="text"
                  value={data.penyediaAkta}
                  onChange={(e) => update('penyediaAkta', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Alamat Domisili Penyedia</label>
                <input
                  type="text"
                  value={data.penyediaAlamat}
                  onChange={(e) => update('penyediaAlamat', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Nama Bank</label>
                  <input
                    type="text"
                    value={data.penyediaBank}
                    onChange={(e) => update('penyediaBank', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Nomor Rekening</label>
                  <input
                    type="text"
                    value={data.penyediaRekening}
                    onChange={(e) => update('penyediaRekening', e.target.value)}
                    className={`${inputCls} font-mono text-[12px]`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Rekening Atas Nama</label>
                <input
                  type="text"
                  value={data.penyediaAtasNama}
                  onChange={(e) => update('penyediaAtasNama', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Telepon / Hotline NOC</label>
                  <input
                    type="text"
                    value={data.penyediaTelepon}
                    onChange={(e) => update('penyediaTelepon', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Pos-el Resmi</label>
                  <input
                    type="email"
                    value={data.penyediaEmail}
                    onChange={(e) => update('penyediaEmail', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'layanan' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[14px] font-semibold text-[#1C1917]">Rincian Layanan &amp; Biaya</h3>
                <p className="text-[12px] text-[#78716C] mt-0.5">
                  Masukkan harga satuan sebelum PPN. Total dan terbilang dihitung otomatis.
                </p>
              </div>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1B365D] text-white text-[12px] font-medium hover:bg-[#142947] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris
              </button>
            </div>

            <div className="space-y-3">
              {data.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-md border border-[#E5E2DA] bg-[#FAF9F6] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#57534E] tabular-nums">
                      Baris {idx + 1} · Jumlah: {formatRupiah(Math.round(item.volume * item.hargaSatuan))}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => duplicateItem(item)}
                        title="Duplikasi baris"
                        className="p-1 text-[#78716C] hover:text-[#1C1917] rounded cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={data.items.length <= 1}
                        title="Hapus baris"
                        className="p-1 text-[#78716C] hover:text-red-700 disabled:opacity-30 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Uraian layanan / bandwidth"
                    value={item.uraian}
                    onChange={(e) => updateItem(item.id, { uraian: e.target.value })}
                    className={inputCls}
                  />
                  <input
                    type="text"
                    placeholder="Spesifikasi singkat (mis. 1:1 Dedicated, IP /29, SLA 99,5%)"
                    value={item.spesifikasi}
                    onChange={(e) => updateItem(item.id, { spesifikasi: e.target.value })}
                    className={inputCls}
                  />
                  <input
                    type="text"
                    placeholder="Lokasi titik pemasangan"
                    value={item.lokasi}
                    onChange={(e) => updateItem(item.id, { lokasi: e.target.value })}
                    className={inputCls}
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className={labelCls}>Volume</label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.volume}
                        onChange={(e) =>
                          updateItem(item.id, { volume: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className={`${inputCls} font-mono tabular-nums text-[12px]`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Satuan</label>
                      <input
                        type="text"
                        value={item.satuan}
                        onChange={(e) => updateItem(item.id, { satuan: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Harga Satuan (Rp)</label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={item.hargaSatuan}
                        onChange={(e) =>
                          updateItem(item.id, {
                            hargaSatuan: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className={`${inputCls} font-mono tabular-nums text-[12px]`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#EFEDE8] space-y-3">
              <h4 className="text-[13px] font-semibold text-[#1C1917]">Ketentuan Pajak</h4>
              <div>
                <label className={labelCls}>Skema PPN (PMK No. 131 Tahun 2024)</label>
                <select
                  value={data.taxScheme}
                  onChange={(e) => update('taxScheme', e.target.value as TaxScheme)}
                  className={inputCls}
                >
                  <option value="ppn_12_dpp_nilai_lain">
                    PPN 12% × DPP Nilai Lain (11/12) — Efektif 11%
                  </option>
                  <option value="ppn_11">PPN 11%</option>
                  <option value="ppn_12_full">PPN 12% Penuh</option>
                  <option value="non_pkp">Non-PKP / Tanpa PPN (0%)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Estimasi Pemotongan PPh Pasal 23 (PMK 141/2015)</label>
                <select
                  value={data.pphScheme}
                  onChange={(e) => update('pphScheme', e.target.value as PphScheme)}
                  className={inputCls}
                >
                  <option value="pph23_2">2% dari DPP (Penyedia ber-NPWP)</option>
                  <option value="pph23_4">4% dari DPP (Tanpa NPWP)</option>
                  <option value="none">Tidak dipotong / Mempunyai SKB</option>
                </select>
              </div>

              <div className="rounded-md bg-[#F7F6F2] border border-[#E5E2DA] p-3 text-[12px] space-y-1.5">
                <div className="flex justify-between text-[#57534E]">
                  <span>Subtotal (DPP)</span>
                  <span className="font-mono tabular-nums">{formatRupiah(totals.subtotal)}</span>
                </div>
                {data.taxScheme === 'ppn_12_dpp_nilai_lain' && (
                  <div className="flex justify-between text-[#78716C] text-[11px]">
                    <span>DPP Nilai Lain (11/12)</span>
                    <span className="font-mono tabular-nums">{formatRupiah(totals.dppNilaiLain)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#57534E]">
                  <span>{totals.ppnShortLabel}</span>
                  <span className="font-mono tabular-nums">{formatRupiah(totals.ppnAmount)}</span>
                </div>
                <div className="flex justify-between font-semibold text-[#1C1917] pt-1.5 border-t border-[#DEDBD2]">
                  <span>Total Harga SPK</span>
                  <span className="font-mono tabular-nums">{formatRupiah(totals.grandTotal)}</span>
                </div>
                <div className="text-[11px] italic text-[#57534E]">{totals.terbilangGrandTotal}</div>
                <div className="flex justify-between text-[11px] text-[#78716C] pt-1.5 border-t border-dashed border-[#DEDBD2]">
                  <span>Potongan PPh 23 (bukan penambah kontrak)</span>
                  <span className="font-mono tabular-nums">- {formatRupiah(totals.pphAmount)}</span>
                </div>
                <div className="flex justify-between text-[11px] font-medium text-[#1B365D]">
                  <span>Estimasi Netto Diterima Penyedia</span>
                  <span className="font-mono tabular-nums">{formatRupiah(totals.estimasiNetto)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'sla' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-[14px] font-semibold text-[#1C1917]">Jadwal, Pembayaran &amp; Denda</h3>
              <p className="text-[12px] text-[#78716C] mt-0.5">
                Masa layanan, mekanisme termin, serta sanksi keterlambatan sesuai standar LKPP.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Jenis Kontrak</label>
                <select
                  value={data.jenisKontrak}
                  onChange={(e) => update('jenisKontrak', e.target.value as ContractType)}
                  className={inputCls}
                >
                  <option value="Lumsum">Lumsum</option>
                  <option value="Harga Satuan">Harga Satuan</option>
                  <option value="Gabungan Lumsum dan Harga Satuan">Gabungan</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Cara Pembayaran</label>
                <select
                  value={data.caraPembayaran}
                  onChange={(e) => update('caraPembayaran', e.target.value as PaymentSchedule)}
                  className={inputCls}
                >
                  <option value="Bulanan">Bulanan</option>
                  <option value="Triwulanan">Triwulanan</option>
                  <option value="Termin">Termin</option>
                  <option value="Sekaligus">Sekaligus</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Tanggal Mulai Layanan</label>
                <input
                  type="date"
                  value={data.tanggalMulai}
                  onChange={(e) => update('tanggalMulai', e.target.value)}
                  className={`${inputCls} font-mono text-[12px]`}
                />
              </div>
              <div>
                <label className={labelCls}>Tanggal Selesai Layanan</label>
                <input
                  type="date"
                  value={data.tanggalSelesai}
                  onChange={(e) => update('tanggalSelesai', e.target.value)}
                  className={`${inputCls} font-mono text-[12px]`}
                />
              </div>
            </div>
            {durationDays ? (
              <p className="text-[11px] text-[#57534E] tabular-nums -mt-2">
                Durasi terhitung: <strong>{durationDays} hari kalender</strong>
              </p>
            ) : null}

            <div>
              <label className={labelCls}>Lokasi Utama Pekerjaan / Titik Instalasi</label>
              <input
                type="text"
                value={data.lokasiPekerjaan}
                onChange={(e) => update('lokasiPekerjaan', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Uraian Mekanisme Pembayaran</label>
              <textarea
                rows={3}
                value={data.terminDeskripsi}
                onChange={(e) => update('terminDeskripsi', e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className={labelCls}>Jatuh Tempo (hari kerja)</label>
                <input
                  type="number"
                  min={1}
                  value={data.jatuhTempoHariKerja}
                  onChange={(e) => update('jatuhTempoHariKerja', Number(e.target.value) || 14)}
                  className={`${inputCls} font-mono tabular-nums text-[12px]`}
                />
              </div>
              <div>
                <label className={labelCls}>Denda (‰ / hari)</label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={data.dendaPersenPerMil}
                  onChange={(e) => update('dendaPersenPerMil', Number(e.target.value) || 0)}
                  className={`${inputCls} font-mono tabular-nums text-[12px]`}
                />
              </div>
              <div>
                <label className={labelCls}>Maks. Denda (%)</label>
                <input
                  type="number"
                  min={0}
                  value={data.dendaMaksPersen}
                  onChange={(e) => update('dendaMaksPersen', Number(e.target.value) || 0)}
                  className={`${inputCls} font-mono tabular-nums text-[12px]`}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#EFEDE8] space-y-3">
              <h3 className="text-[14px] font-semibold text-[#1C1917]">
                Parameter SLA Jasa Internet (Lampiran II)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Target Uptime Bulanan</label>
                  <input
                    type="text"
                    value={data.slaUptimePersen}
                    onChange={(e) => update('slaUptimePersen', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Rasio Bandwidth</label>
                  <input
                    type="text"
                    value={data.slaBandwidthRatio}
                    onChange={(e) => update('slaBandwidthRatio', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>MTTR Maksimal (jam)</label>
                  <input
                    type="number"
                    min={1}
                    value={data.slaMttrJam}
                    onChange={(e) => update('slaMttrJam', Number(e.target.value) || 4)}
                    className={`${inputCls} font-mono tabular-nums text-[12px]`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Dukungan NOC</label>
                  <input
                    type="text"
                    value={data.slaSupportHours}
                    onChange={(e) => update('slaSupportHours', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Alokasi IP Public</label>
                  <input
                    type="text"
                    value={data.slaIpPublic}
                    onChange={(e) => update('slaIpPublic', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Target Latency</label>
                  <input
                    type="text"
                    value={data.slaLatencyMs}
                    onChange={(e) => update('slaLatencyMs', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Packet Loss</label>
                <input
                  type="text"
                  value={data.slaPacketLoss}
                  onChange={(e) => update('slaPacketLoss', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Rumus / Klausul Restitusi Downtime</label>
                <textarea
                  rows={3}
                  value={data.slaRestitusiKlausul}
                  onChange={(e) => update('slaRestitusiKlausul', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {section === 'klausul' && (
          <div className="space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] font-semibold text-[#1C1917]">Dasar Hukum</h3>
                  <p className="text-[12px] text-[#78716C] mt-0.5">
                    Diperbarui sesuai regulasi pengadaan dan perpajakan yang berlaku.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addLegalBasis}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D6D3CB] bg-white text-[12px] font-medium text-[#1C1917] hover:bg-[#FAF9F6] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah
                </button>
              </div>
              <div className="space-y-2">
                {data.dasarHukum.map((dh, idx) => (
                  <div key={dh.id} className="flex items-start gap-2">
                    <span className="text-[12px] font-mono text-[#78716C] pt-2 w-5 shrink-0">
                      {idx + 1}.
                    </span>
                    <textarea
                      rows={2}
                      value={dh.text}
                      onChange={(e) => updateLegalBasis(dh.id, e.target.value)}
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => removeLegalBasis(dh.id)}
                      aria-label="Hapus dasar hukum"
                      className="p-1.5 mt-1 text-[#78716C] hover:text-red-700 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#EFEDE8]">
              <label className={labelCls}>Catatan Tambahan pada SPK (opsional)</label>
              <textarea
                rows={2}
                placeholder="Mis. syarat penyerahan faktur pajak elektronik atau PIC teknis lapangan"
                value={data.catatanTambahan}
                onChange={(e) => update('catatanTambahan', e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="pt-3 border-t border-[#EFEDE8] space-y-3">
              <h3 className="text-[14px] font-semibold text-[#1C1917]">Tata Letak &amp; Lampiran</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Ukuran Kertas</label>
                  <select
                    value={data.paperSize}
                    onChange={(e) => update('paperSize', e.target.value as 'A4' | 'F4')}
                    className={inputCls}
                  >
                    <option value="A4">A4 (210 × 297 mm)</option>
                    <option value="F4">F4 / Folio (215 × 330 mm)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Tipografi Dokumen</label>
                  <select
                    value={data.docFont}
                    onChange={(e) => update('docFont', e.target.value as 'serif' | 'sans')}
                    className={inputCls}
                  >
                    <option value="serif">Serif Resmi</option>
                    <option value="sans">Sans Modern</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 text-[13px] text-[#292524] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.includeLampiranSsuk}
                    onChange={(e) => update('includeLampiranSsuk', e.target.checked)}
                    className="w-4 h-4 rounded accent-[#1B365D]"
                  />
                  Sertakan Lampiran I: Syarat Umum SPK (SSUK, 17 Pasal)
                </label>
                <label className="flex items-center gap-2.5 text-[13px] text-[#292524] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.includeLampiranSla}
                    onChange={(e) => update('includeLampiranSla', e.target.checked)}
                    className="w-4 h-4 rounded accent-[#1B365D]"
                  />
                  Sertakan Lampiran II: Spesifikasi Teknis &amp; SLA
                </label>
                <label className="flex items-center gap-2.5 text-[13px] text-[#292524] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.includeMeterai}
                    onChange={(e) => update('includeMeterai', e.target.checked)}
                    className="w-4 h-4 rounded accent-[#1B365D]"
                  />
                  Tampilkan kotak ruang Bea Meterai Rp10.000
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
