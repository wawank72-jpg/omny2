import React, { useEffect, useRef, useState } from 'react';
import { Upload, FileText, Trash2, ArrowRight } from 'lucide-react';

interface ReferenceAttachmentPanelProps {
  notes: string;
  onNotesChange: (next: string) => void;
  onGoToEditor: () => void;
}

interface LocalAttachment {
  name: string;
  type: string;
  size: number;
  url: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ReferenceAttachmentPanel: React.FC<ReferenceAttachmentPanelProps> = ({
  notes,
  onNotesChange,
  onGoToEditor,
}) => {
  const [file, setFile] = useState<LocalAttachment | null>(null);
  const [textPreview, setTextPreview] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (file?.url) URL.revokeObjectURL(file.url);
    };
  }, [file]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (file?.url) URL.revokeObjectURL(file.url);

    const url = URL.createObjectURL(picked);
    setFile({
      name: picked.name,
      type: picked.type,
      size: picked.size,
      url,
    });

    if (picked.type.startsWith('text/') || /\.(txt|csv|md|json)$/i.test(picked.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setTextPreview(reader.result);
        }
      };
      reader.readAsText(picked);
    } else {
      setTextPreview('');
    }
  };

  const clearFile = () => {
    if (file?.url) URL.revokeObjectURL(file.url);
    setFile(null);
    setTextPreview('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white border border-[#DEDBD2] rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#ECEAE2]">
          <div>
            <h2 className="text-[20px] font-semibold text-[#1C1917] tracking-tight">
              Referensi Lampiran Pengadaan
            </h2>
            <p className="text-[13px] text-[#57534E] mt-1">
              Tidak ada lampiran yang ikut terkirim pada pesan awal Anda. Unggah berkas penawaran, KAK, RAB, atau SPPBJ di sini untuk dilihat langsung di peramban (tidak diunggah ke server mana pun).
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToEditor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1B365D] text-white text-[12.5px] font-medium hover:bg-[#142947] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Lanjut ke Editor SPK
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-5">
          {/* Upload & Local Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-[#1C1917]">
                Pratinjau Dokumen Lokal
              </h3>
              {file && (
                <button
                  type="button"
                  onClick={clearFile}
                  className="inline-flex items-center gap-1 text-[12px] text-[#78716C] hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Tutup Berkas
                </button>
              )}
            </div>

            <input
              ref={inputRef}
              type="file"
              accept=".pdf,image/*,.txt,.csv,.md,.json"
              onChange={handleFileChange}
              className="hidden"
            />

            {!file ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="w-full h-[320px] rounded-md border border-dashed border-[#C7C3B8] bg-[#FAF9F6] hover:bg-[#F3F1EC] transition-colors flex flex-col items-center justify-center p-6 text-center cursor-pointer"
              >
                <Upload className="w-6 h-6 text-[#57534E] mb-2.5" />
                <span className="text-[13px] font-medium text-[#1C1917]">
                  Pilih berkas PDF, gambar, atau teks
                </span>
                <span className="text-[12px] text-[#78716C] mt-1">
                  Surat penawaran penyedia, rincian RAB, KAK, atau SPPBJ
                </span>
              </button>
            ) : (
              <div className="border border-[#DEDBD2] rounded-md overflow-hidden bg-[#FAF9F6]">
                <div className="px-3 py-2 border-b border-[#E7E5DE] flex items-center justify-between text-[12px]">
                  <span className="flex items-center gap-1.5 font-medium text-[#1C1917] truncate">
                    <FileText className="w-3.5 h-3.5 shrink-0 text-[#1B365D]" />
                    <span className="truncate">{file.name}</span>
                  </span>
                  <span className="text-[#78716C] shrink-0 ml-2 tabular-nums">
                    {formatBytes(file.size)}
                  </span>
                </div>
                {file.type === 'application/pdf' ? (
                  <iframe
                    src={file.url}
                    title={file.name}
                    className="w-full h-[380px] bg-white"
                  />
                ) : file.type.startsWith('image/') ? (
                  <div className="p-3 bg-white flex items-center justify-center min-h-[260px]">
                    <img
                      src={file.url}
                      alt={file.name}
                      className="max-w-full max-h-[380px] object-contain"
                    />
                  </div>
                ) : textPreview ? (
                  <pre className="p-3 text-[11.5px] font-mono bg-white text-[#292524] overflow-auto max-h-[380px] whitespace-pre-wrap">
                    {textPreview}
                  </pre>
                ) : (
                  <div className="p-6 text-center text-[12.5px] text-[#57534E]">
                    Pratinjau langsung tersedia untuk berkas PDF, gambar, atau teks biasa.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Pasted Reference Notes */}
          <div className="space-y-3 flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-[#1C1917]">
                Catatan / Tempel Teks Lampiran
              </h3>
              <span className="text-[11px] text-[#78716C]">Tersimpan otomatis</span>
            </div>
            <textarea
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder="Tempel isi surat penawaran, rincian bandwidth, harga, nama penyedia, NPWP, atau instruksi khusus dari lampiran Anda di sini sebagai referensi saat menyusun SPK..."
              className="flex-1 min-h-[320px] w-full rounded-md border border-[#D6D3CB] bg-white p-3.5 text-[12.5px] font-mono leading-relaxed text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1B365D] focus:outline-none focus:ring-2 focus:ring-[#1B365D]/15"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
