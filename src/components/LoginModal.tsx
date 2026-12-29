import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { BAND_PRESETS } from '../lib/bands';

interface LoginModalProps {
  open: boolean;
  joined: boolean;
  authConfigured: boolean;
  initialCall: string;
  initialCh: string;
  initialBand: string;
  initialLoc: boolean;
  onClose: () => void;
  onDisconnect: () => void;
  onSetupServerCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  onConnect: (data: {
    call: string;
    code: string;
    ch: string;
    band: string;
    loc: boolean;
  }) => void;
  onOpenAdminBundle?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  joined,
  authConfigured,
  initialCall,
  initialCh,
  initialBand,
  initialLoc,
  onClose,
  onDisconnect,
  onSetupServerCode,
  onConnect,
  onOpenAdminBundle
}) => {
  const [call, setCall] = useState(initialCall);
  const [code, setCode] = useState('');
  const [ch, setCh] = useState(initialCh);
  const [band, setBand] = useState(initialBand);
  const [loc, setLoc] = useState(initialLoc);
  const [setupCode, setSetupCode] = useState('');
  const [setupBusy, setSetupBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [imgOk, setImgOk] = useState(true);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanCall = call.trim().toUpperCase();
    const cleanCh = ch.replace(/,/g, '.').replace(/[^0-9.]/g, '');
    const cleanBand = band.trim() || '40m LSB';

    if (!/^[A-Z0-9 .\/-]{2,16}$/.test(cleanCall)) {
      setErrorMsg('Callsign harus 2–16 karakter (huruf, angka, titik, garis miring, spasi).');
      return;
    }
    if (!cleanCh) {
      setErrorMsg('Isi frekuensi dengan angka yang valid.');
      return;
    }

    if (!authConfigured) {
      const nextCode = setupCode.trim();
      if (nextCode.length < 8) {
        setErrorMsg('Tetapkan kode akses server minimal 8 karakter terlebih dahulu.');
        return;
      }
      setSetupBusy(true);
      const res = await onSetupServerCode(nextCode);
      setSetupBusy(false);
      if (!res.ok) {
        setErrorMsg(res.error || 'Gagal menetapkan kode akses server.');
        return;
      }
      onConnect({ call: cleanCall, code: nextCode, ch: cleanCh, band: cleanBand, loc });
      return;
    }

    if (!code.trim()) {
      setErrorMsg('Masukkan kode akses untuk masuk ke server.');
      return;
    }

    onConnect({ call: cleanCall, code: code.trim(), ch: cleanCh, band: cleanBand, loc });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Masuk QSO.MY.ID"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-700/80 bg-[#101929] shadow-2xl">
        <div className="relative h-44 w-full bg-[#091221]">
          {imgOk ? (
            <img
              src="/assets/aistudio/foto_66aa8a6c.jpg"
              alt="QSO.MY.ID"
              referrerPolicy="no-referrer"
              onError={() => setImgOk(false)}
              className="h-full w-full object-cover object-[center_22%]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sky-900/50 to-slate-900">
              <span className="font-[family-name:var(--font-display)] text-3xl font-bold text-sky-200">
                QSO.MY.ID
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#101929] via-[#101929]/35 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela masuk"
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/70 text-slate-200 backdrop-blur transition hover:bg-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-3 left-4 right-4">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-wide text-white">
              Masuk QSO.MY.ID
            </h2>
            <p className="text-[11px] text-slate-300">
              Aplikasi komunikasi, bukan aplikasi resmi ORARI
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 p-4">
          {!authConfigured && (
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-100">
              <div className="flex items-center gap-1.5 font-semibold text-amber-200">
                <ShieldCheck className="h-4 w-4" />
                <span>Pengaturan Awal Kode Akses Server</span>
              </div>
              <p className="mt-1 text-[11px] text-amber-100/85">
                Server preview belum memiliki kode akses. Tetapkan satu kode (minimal 8 karakter) untuk langsung menguji koneksi.
              </p>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Callsign atau nama panggilan
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={16}
              value={call}
              onChange={(e) => setCall(e.target.value.toUpperCase())}
              placeholder="Contoh: YC1ABC"
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#080f1c] px-3 font-mono text-sm uppercase text-white outline-none focus:border-sky-400"
            />
          </div>

          {!authConfigured ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Buat kode akses server (min. 8 karakter)
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={setupCode}
                onChange={(e) => setSetupCode(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#080f1c] px-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Kode akses (hanya disimpan di memori sesi)
              </label>
              <input
                type="password"
                required
                autoComplete="off"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Masukkan kode akses"
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#080f1c] px-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Frekuensi (MHz)
              </label>
              <input
                type="text"
                required
                inputMode="decimal"
                maxLength={12}
                value={ch}
                onChange={(e) => setCh(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#080f1c] px-3 font-mono text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Band &amp; Mode
              </label>
              <input
                type="text"
                required
                maxLength={16}
                value={band}
                onChange={(e) => setBand(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#080f1c] px-3 font-mono text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {BAND_PRESETS.slice(1, 5).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setCh(p.ch);
                  setBand(p.label);
                }}
                className={`rounded-lg border px-2 py-1 font-mono text-[11px] transition ${
                  ch === p.ch
                    ? 'border-sky-400/55 bg-sky-500/15 text-sky-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {p.ch}
              </button>
            ))}
          </div>

          <label className="flex min-h-[38px] cursor-pointer items-center gap-2.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={loc}
              onChange={(e) => setLoc(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 accent-sky-500"
            />
            <span>Tampilkan lokasi perkiraan saya di peta</span>
          </label>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={setupBusy}
            className="min-h-[48px] w-full rounded-xl bg-gradient-to-b from-sky-500 to-sky-600 text-sm font-bold text-white shadow-lg shadow-sky-950/40 transition hover:from-sky-400 hover:to-sky-500 active:scale-[0.99] disabled:opacity-60"
          >
            {setupBusy
              ? 'Menyimpan…'
              : authConfigured
                ? 'Sambungkan ke Kanal'
                : 'Simpan Kode & Sambungkan'}
          </button>

          {joined && (
            <button
              type="button"
              onClick={() => {
                onDisconnect();
                onClose();
              }}
              className="min-h-[44px] w-full rounded-xl border border-rose-500/35 bg-rose-950/35 text-xs font-semibold text-rose-200 transition hover:bg-rose-950/55"
            >
              Putuskan Koneksi
            </button>
          )}

          {onOpenAdminBundle && (
            <div className="border-t border-slate-800/80 pt-2 text-center">
              <button
                type="button"
                onClick={onOpenAdminBundle}
                className="text-[11px] text-slate-500 underline-offset-2 transition hover:text-slate-300 hover:underline"
              >
                Khusus Pemilik Server: Unduh Paket Cloudflare
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
