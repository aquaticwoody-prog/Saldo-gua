import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ImagePlus,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES, ParsedVoiceTx, Transaction, TransactionType } from '../types';
import {
  compressImageFile,
  formatNumberDots,
  parseRupiahInput,
  toLocalDateStr,
} from '../utils/finance';
import { CategoryIcon } from './CategoryIcon';
import { VoiceTransactionBar } from './VoiceTransactionBar';

interface TransactionModalProps {
  open: boolean;
  editingTx: Transaction | null;
  defaultDate?: string;
  onClose: () => void;
  onSave: (txData: Omit<Transaction, 'id'>, existingId?: string) => void;
  onRequestDelete: (tx: Transaction) => void;
  onPreviewImage: (src: string, title: string) => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const QUICK_AMOUNTS = [10000, 25000, 50000, 100000, 500000];

export function TransactionModal({
  open,
  editingTx,
  defaultDate,
  onClose,
  onSave,
  onRequestDelete,
  onPreviewImage,
  onNotify,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState('makanan');
  const [date, setDate] = useState(() => toLocalDateStr(new Date()));
  const [note, setNote] = useState('');
  const [imageData, setImageData] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  const processFile = useCallback(
    async (file: File) => {
      try {
        const compressed = await compressImageFile(file);
        setImageData(compressed);
        onNotify('Gambar berhasil dilampirkan & dikompres.', 'info');
      } catch (err) {
        onNotify(
          err instanceof Error ? err.message : 'Gagal memproses gambar.',
          'error'
        );
      }
    },
    [onNotify]
  );

  useEffect(() => {
    if (!open) return;
    if (editingTx) {
      setType(editingTx.type);
      setAmountStr(formatNumberDots(editingTx.amount));
      setCategory(editingTx.category);
      setDate(editingTx.date);
      setNote(editingTx.note || '');
      setImageData(editingTx.image || null);
    } else {
      setType('expense');
      setAmountStr('');
      setCategory('makanan');
      setDate(defaultDate || toLocalDateStr(new Date()));
      setNote('');
      setImageData(null);
      setTimeout(() => amountInputRef.current?.focus(), 140);
    }
  }, [open, editingTx, defaultDate]);

  useEffect(() => {
    if (!open) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void processFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [open, processFile]);

  if (!open) return null;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const cats = CATEGORIES[nextType];
    if (!cats.some((c) => c.id === category)) {
      setCategory(cats[0].id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseRupiahInput(amountStr);
    if (numericAmount <= 0) {
      onNotify('Nominal harus lebih dari Rp 0.', 'error');
      return;
    }
    if (!date) {
      onNotify('Silakan pilih tanggal transaksi.', 'error');
      return;
    }
    const fallbackCatName =
      CATEGORIES[type].find((c) => c.id === category)?.name ?? 'Lainnya';
    onSave(
      {
        type,
        amount: numericAmount,
        category,
        date,
        note: note.trim() || fallbackCatName,
        image: imageData,
      },
      editingTx?.id
    );
  };

  const approxKB = imageData ? Math.round((imageData.length * 0.75) / 1024) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="modal-backdrop-in absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-modal-title"
        className="modal-card-in relative w-full sm:max-w-lg max-h-[92vh] bg-white dark:bg-[#111827] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <h3 id="tx-modal-title" className="font-bold text-base text-slate-900 dark:text-slate-100">
            {editingTx ? 'Edit Transaksi' : 'Tambah Transaksi'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 transition-colors"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Voice Recorder Auto-fill */}
          {!editingTx && (
            <VoiceTransactionBar
              onNotify={onNotify}
              onParsed={({ parsed }: { transcript: string; parsed: ParsedVoiceTx }) => {
                setType(parsed.type);
                if (parsed.amount > 0) {
                  setAmountStr(formatNumberDots(parsed.amount));
                }
                setCategory(parsed.category);
                if (parsed.date) setDate(parsed.date);
                if (parsed.note) setNote(parsed.note);
              }}
            />
          )}

          {/* Type Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                type === 'expense'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                type === 'income'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              Pemasukan
            </button>
          </div>

          {/* Amount */}
          <div>
            <label
              htmlFor="tx-amount-input"
              className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Nominal
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-slate-400">
                Rp
              </span>
              <input
                ref={amountInputRef}
                id="tx-amount-input"
                type="text"
                inputMode="numeric"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(formatNumberDots(e.target.value))}
                placeholder="0"
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-colors"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() =>
                    setAmountStr(formatNumberDots(parseRupiahInput(amountStr) + val))
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-semibold font-mono tabular-nums text-slate-700 dark:text-slate-300 transition-colors"
                >
                  +{val / 1000}rb
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAmountStr('')}
                className="px-2.5 py-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-[11px] font-semibold transition-colors"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Categories */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Kategori
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {CATEGORIES[type].map((cat) => {
                const active = cat.id === category;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1.5 transition-all active:scale-95 ${
                      active
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 ring-1 ring-indigo-500/40'
                        : 'border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate w-full">
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="tx-date-input"
                className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Tanggal
              </label>
              <input
                id="tx-date-input"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
            <div>
              <label
                htmlFor="tx-note-input"
                className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Catatan
              </label>
              <input
                id="tx-note-input"
                type="text"
                required
                maxLength={80}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misal: Makan siang, Gaji..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Lampiran Gambar / Struk (Opsional)
              </span>
              <span className="text-[11px] text-slate-400">Bisa Paste (Ctrl+V)</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void processFile(file);
                e.target.value = '';
              }}
            />

            {!imageData ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer?.files?.[0];
                  if (file) void processFile(file);
                }}
                className={`cursor-pointer border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center transition-colors ${
                  dragging
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
                    : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/70 dark:bg-slate-800/40'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Klik untuk pilih foto atau seret ke sini
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  JPG, PNG, WEBP — dikompres otomatis agar ringan
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-2.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onPreviewImage(imageData, note || 'Preview Lampiran')}
                  className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 cursor-zoom-in"
                >
                  <img
                    src={imageData}
                    alt="Preview struk"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Gambar terlampir
                  </p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 font-mono tabular-nums">
                    Ukuran optimal ~{approxKB} KB
                  </p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Ganti
                    </button>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => setImageData(null)}
                      className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="pt-1 flex items-center gap-2.5">
            {editingTx && (
              <button
                type="button"
                onClick={() => onRequestDelete(editingTx)}
                className="p-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors"
                title="Hapus Transaksi"
                aria-label="Hapus transaksi"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-semibold text-sm transition-colors"
            >
              {editingTx ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
