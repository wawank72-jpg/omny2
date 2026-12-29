import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileArchive, Package, Smartphone, X } from 'lucide-react';

interface BundleFileMeta {
  name: string;
  folder: string;
  size: number;
}

interface DownloadBundleModalProps {
  open: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstallApp: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export const DownloadBundleModal: React.FC<DownloadBundleModalProps> = ({
  open,
  onClose,
  isInstallable,
  isInstalled,
  onInstallApp
}) => {
  const [files, setFiles] = useState<BundleFileMeta[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch('/api/bundle-list')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.files)) setFiles(data.files);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Unduh Paket Server Cloudflare"
    >
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-700/80 bg-[#101929] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Package className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-white">Unduh Paket Cloudflare</h2>
              <p className="text-[11px] text-slate-400">
                File server &amp; tampilan sudah diaudit dan siap diunggah
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel unduhan"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          <a
            href="/api/bundle.zip"
            download="qso-my-id-cloudflare-bundle.zip"
            className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-sky-500 to-sky-600 px-4 text-sm font-bold text-white shadow-lg shadow-sky-950/40 transition hover:from-sky-400 hover:to-sky-500"
          >
            <FileArchive className="h-5 w-5" />
            <span>Unduh Semua Sekaligus (ZIP Siap Deploy)</span>
          </a>

          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={onInstallApp}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <Smartphone className="h-4 w-4" />
              <span>Pasang Aplikasi ke Layar Utama (PWA)</span>
            </button>
          )}

          <div className="rounded-2xl border border-slate-800 bg-[#0b1322] p-3.5 text-xs text-slate-300">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Perbaikan Utama untuk Kenyamanan Operator</span>
            </div>
            <ul className="space-y-1 text-[11px] leading-relaxed text-slate-400">
              <li>• Menambahkan file pemroses mikrofon 16 kHz yang sebelumnya hilang agar suara jernih di semua HP.</li>
              <li>• Pindah kanal mulus tanpa memutus sambungan atau berkedip offline.</li>
              <li>• Menambahkan nada konfirmasi saat mulai bicara, sibuk, dan selesai bicara.</li>
              <li>• Pengamanan server diperketat (pemisahan batas pesan suara &amp; tombol lepas PTT, perlindungan login berulang, dan kode akses tidak disimpan di browser).</li>
            </ul>
          </div>

          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Unduh Per File ({files.length})
            </div>
            {loading ? (
              <div className="py-4 text-center text-xs text-slate-400">Menyiapkan daftar file…</div>
            ) : (
              <div className="grid gap-1.5">
                {files.map((f) => (
                  <a
                    key={f.name}
                    href={`/api/bundle-file/${encodeURIComponent(f.name)}`}
                    download={f.name}
                    className="flex min-h-[44px] items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs transition hover:border-sky-400/45 hover:bg-slate-800/80"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono font-semibold text-slate-100">{f.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {f.folder === 'root' ? 'Folder utama Worker' : 'Folder public/'} · {formatBytes(f.size)}
                      </div>
                    </div>
                    <Download className="h-4 w-4 shrink-0 text-sky-400" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
