import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  DownloadCloud,
  FileSpreadsheet,
  FileText,
  UploadCloud,
  X,
} from 'lucide-react';
import { formatNumberDots, formatRupiah, parseRupiahInput } from '../utils/finance';

interface LightboxModalProps {
  src: string | null;
  title: string;
  meta?: string;
  onClose: () => void;
}

export function LightboxModal({ src, title, meta, onClose }: LightboxModalProps) {
  if (!src) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="modal-backdrop-in absolute inset-0 bg-slate-950/90 backdrop-blur-md"
        onClick={onClose}
      />
      <div className="modal-card-in relative max-w-2xl w-full flex flex-col items-center">
        <div className="w-full flex items-center justify-between text-white mb-3 px-1">
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{title || 'Lampiran Gambar'}</p>
            {meta && <p className="text-xs text-slate-300 font-mono tabular-nums">{meta}</p>}
          </div>
          <div className="flex items-center gap-2">
            <a
              download="bukti-saldo-gua.jpg"
              href={src}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              title="Unduh Gambar"
              aria-label="Unduh gambar"
            >
              <Download className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              title="Tutup"
              aria-label="Tutup lightbox"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <img
          src={src}
          alt={title || 'Bukti Transaksi'}
          referrerPolicy="no-referrer"
          className="max-h-[78vh] w-auto rounded-2xl shadow-2xl border border-white/10 object-contain bg-slate-900"
        />
      </div>
    </div>
  );
}

interface EditBalanceModalProps {
  open: boolean;
  currentBalance: number;
  onClose: () => void;
  onSave: (targetBalance: number) => void;
}

export function EditBalanceModal({
  open,
  currentBalance,
  onClose,
  onSave,
}: EditBalanceModalProps) {
  const [valStr, setValStr] = useState('');
  const [isNegative, setIsNegative] = useState(false);

  useEffect(() => {
    if (open) {
      setIsNegative(currentBalance < 0);
      setValStr(
        Math.abs(currentBalance) === 0 ? '0' : formatNumberDots(Math.abs(currentBalance))
      );
    }
  }, [open, currentBalance]);

  if (!open) return null;

  const absVal = parseRupiahInput(valStr);
  const targetBalance = absVal === 0 ? 0 : isNegative ? -absVal : absVal;
  const diff = targetBalance - currentBalance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(targetBalance);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="modal-backdrop-in absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="modal-card-in relative w-full max-w-sm bg-white dark:bg-[#111827] rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
      >
        <div className="flex items-start justify-between gap-3 mb-1">
          <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
            Edit Total Saldo
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 -mt-0.5 -mr-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Saldo saat ini:{' '}
          <span className="font-semibold font-mono tabular-nums text-slate-700 dark:text-slate-200">
            {formatRupiah(currentBalance)}
          </span>
        </p>

        <div className="flex items-center gap-2 mb-3">
          <button
            type="button"
            onClick={() => setIsNegative((n) => !n)}
            className={`w-11 h-[52px] shrink-0 rounded-xl border text-lg font-bold font-mono transition-colors ${
              isNegative
                ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-400'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
            title={isNegative ? 'Saldo negatif (ubah ke positif)' : 'Saldo positif (ubah ke negatif)'}
            aria-label="Ubah tanda positif atau negatif"
          >
            {isNegative ? '−' : '+'}
          </button>
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              value={valStr}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, '');
                setValStr(raw ? formatNumberDots(raw) : '');
              }}
              placeholder="0"
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>
        </div>

        <div className="mb-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">Selisih penyesuaian</span>
          <span
            className={`font-bold font-mono tabular-nums ${
              diff > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : diff < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {diff === 0 ? 'Rp 0' : formatRupiah(diff, true)}
          </span>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
          Langsung menyesuaikan saldo awal tanpa mengubah grafik pemasukan & pengeluaran bulanan.
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
          >
            Simpan Saldo
          </button>
        </div>
      </form>
    </div>
  );
}

interface BudgetModalProps {
  open: boolean;
  currentBudget: number;
  onClose: () => void;
  onSave: (budget: number) => void;
}

export function BudgetModal({
  open,
  currentBudget,
  onClose,
  onSave,
}: BudgetModalProps) {
  const [valStr, setValStr] = useState('');

  useEffect(() => {
    if (open) setValStr(formatNumberDots(currentBudget));
  }, [open, currentBudget]);

  if (!open) return null;

  const numeric = parseRupiahInput(valStr);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numeric > 0) {
      onSave(numeric);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="modal-backdrop-in absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="modal-card-in relative w-full max-w-sm bg-white dark:bg-[#111827] rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800"
      >
        <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 mb-1">
          Target Budget Bulanan
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Tetapkan batas maksimal pengeluaran Anda setiap bulan.
        </p>
        <div className="relative mb-5">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">
            Rp
          </span>
          <input
            type="text"
            inputMode="numeric"
            required
            autoFocus
            value={valStr}
            onChange={(e) => setValStr(formatNumberDots(e.target.value))}
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={numeric <= 0}
            className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  );
}

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onExportPDF: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
}

export function SettingsModal({
  open,
  onClose,
  onExportPDF,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  onResetDemo,
  onClearAll,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="modal-backdrop-in absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="modal-card-in relative w-full max-w-md bg-white dark:bg-[#111827] rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              Laporan, Data & Backup
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Semua data tersimpan aman di perangkat Anda
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onExportPDF}
            className="w-full p-3.5 rounded-xl bg-indigo-50/70 hover:bg-indigo-100/80 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 border border-indigo-200/70 dark:border-indigo-500/30 flex items-center gap-3 text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ekspor Laporan Bulanan (PDF)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ringkasan saldo, grafik analitik & tabel siap cetak
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onExportCSV}
            className="w-full p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-3 text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ekspor ke CSV (Excel)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Unduh tabel pemasukan & pengeluaran
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onExportJSON}
            className="w-full p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-3 text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-lg bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
              <DownloadCloud className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Backup Lengkap (JSON)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Termasuk transaksi, foto struk, target & budget
              </p>
            </div>
          </button>

          <label className="cursor-pointer w-full p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-3 text-left transition-colors">
            <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <UploadCloud className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Restore Backup (JSON)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Pulihkan data dari file backup sebelumnya
              </p>
            </div>
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJSON(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onResetDemo}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Muat Ulang Demo
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
          >
            Hapus Semua Data
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        className="modal-backdrop-in absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onCancel}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        className="modal-card-in relative w-full max-w-xs bg-white dark:bg-[#111827] rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 text-center"
      >
        <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-3">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <h4 className="font-bold text-base text-slate-900 dark:text-slate-100 mb-1">
          {title}
        </h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
          {description}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors"
          >
            Ya, Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
