import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Trash2, X } from 'lucide-react';
import { GOAL_COLORS, SavingsGoal } from '../types';
import {
  formatNumberDots,
  formatRupiah,
  parseRupiahInput,
  toLocalDateStr,
} from '../utils/finance';

interface GoalFormModalProps {
  open: boolean;
  editingGoal: SavingsGoal | null;
  onClose: () => void;
  onSave: (
    data: { name: string; targetAmount: number; deadline: string; color: string },
    existingId?: string
  ) => void;
  onRequestDelete: (goal: SavingsGoal) => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export function GoalFormModal({
  open,
  editingGoal,
  onClose,
  onSave,
  onRequestDelete,
  onNotify,
}: GoalFormModalProps) {
  const [name, setName] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [deadline, setDeadline] = useState('');
  const [color, setColor] = useState(GOAL_COLORS[0]);

  useEffect(() => {
    if (!open) return;
    if (editingGoal) {
      setName(editingGoal.name);
      setTargetStr(formatNumberDots(editingGoal.targetAmount));
      setDeadline(editingGoal.deadline);
      setColor(editingGoal.color || GOAL_COLORS[0]);
    } else {
      const next = new Date();
      next.setMonth(next.getMonth() + 6);
      setName('');
      setTargetStr('');
      setDeadline(toLocalDateStr(next));
      setColor(GOAL_COLORS[0]);
    }
  }, [open, editingGoal]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = parseRupiahInput(targetStr);
    if (!name.trim()) {
      onNotify('Nama target wajib diisi.', 'error');
      return;
    }
    if (targetAmount <= 0) {
      onNotify('Nominal target harus lebih dari Rp 0.', 'error');
      return;
    }
    if (!deadline) {
      onNotify('Pilih tanggal deadline target.', 'error');
      return;
    }
    onSave(
      {
        name: name.trim(),
        targetAmount,
        deadline,
        color,
      },
      editingGoal?.id
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="modal-backdrop-in absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="modal-card-in relative w-full sm:max-w-md bg-white dark:bg-[#111827] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
            {editingGoal ? 'Edit Target Tabungan' : 'Target Tabungan Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="goal-name-input"
              className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Nama Target
            </label>
            <input
              id="goal-name-input"
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Misal: Dana Darurat, Beli Rumah, Umroh..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <label
              htmlFor="goal-target-input"
              className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Nominal Target
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                Rp
              </span>
              <input
                id="goal-target-input"
                type="text"
                inputMode="numeric"
                required
                value={targetStr}
                onChange={(e) => setTargetStr(formatNumberDots(e.target.value))}
                placeholder="0"
                className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-deadline-input"
              className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Tanggal Deadline
            </label>
            <input
              id="goal-deadline-input"
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Warna Aksen
            </p>
            <div className="flex items-center gap-2.5">
              {GOAL_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Pilih warna ${hex}`}
                  className={`w-8 h-8 rounded-full transition-transform ${
                    color === hex
                      ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#111827]'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2.5">
            {editingGoal && (
              <button
                type="button"
                onClick={() => onRequestDelete(editingGoal)}
                className="p-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors"
                aria-label="Hapus target"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors"
            >
              {editingGoal ? 'Simpan Perubahan' : 'Buat Target'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AllocateGoalModalProps {
  goal: SavingsGoal | null;
  availableBalance: number;
  onClose: () => void;
  onConfirm: (goalId: string, deltaAmount: number, recordAsTx: boolean) => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const ALLOC_CHIPS = [100000, 250000, 500000, 1000000, 2000000];

export function AllocateGoalModal({
  goal,
  availableBalance,
  onClose,
  onConfirm,
  onNotify,
}: AllocateGoalModalProps) {
  const [mode, setMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [amountStr, setAmountStr] = useState('');
  const [recordAsTx, setRecordAsTx] = useState(false);

  useEffect(() => {
    if (goal) {
      setMode('deposit');
      setAmountStr('');
      setRecordAsTx(false);
    }
  }, [goal]);

  if (!goal) return null;

  const remainingToTarget = Math.max(0, goal.targetAmount - goal.currentAmount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseRupiahInput(amountStr);
    if (amt <= 0) {
      onNotify('Masukkan nominal lebih dari Rp 0.', 'error');
      return;
    }
    if (mode === 'deposit') {
      onConfirm(goal.id, amt, recordAsTx);
    } else {
      if (amt > goal.currentAmount) {
        onNotify('Nominal penarikan melebihi dana yang terkumpul di target.', 'error');
        return;
      }
      onConfirm(goal.id, -amt, recordAsTx);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="modal-backdrop-in absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="modal-card-in relative w-full sm:max-w-md bg-white dark:bg-[#111827] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="min-w-0">
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 truncate">
              Kelola Saldo Target
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {goal.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90">
            <button
              type="button"
              onClick={() => setMode('deposit')}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'deposit'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Alokasikan Dana
            </button>
            <button
              type="button"
              onClick={() => setMode('withdraw')}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'withdraw'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Tarik Kembali
            </button>
          </div>

          <div className="flex items-center justify-between text-xs px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
            <span className="text-slate-500 dark:text-slate-400">
              {mode === 'deposit' ? 'Saldo bebas tersedia' : 'Terkumpul di target ini'}
            </span>
            <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatRupiah(
                mode === 'deposit' ? availableBalance : goal.currentAmount
              )}
            </span>
          </div>

          <div>
            <label
              htmlFor="alloc-amount-input"
              className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Nominal
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-slate-400">
                Rp
              </span>
              <input
                id="alloc-amount-input"
                type="text"
                inputMode="numeric"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(formatNumberDots(e.target.value))}
                placeholder="0"
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {ALLOC_CHIPS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() =>
                    setAmountStr(formatNumberDots(parseRupiahInput(amountStr) + val))
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-semibold font-mono tabular-nums text-slate-700 dark:text-slate-300"
                >
                  +{val >= 1000000 ? `${val / 1000000}jt` : `${val / 1000}rb`}
                </button>
              ))}
              {mode === 'deposit' && remainingToTarget > 0 && (
                <button
                  type="button"
                  onClick={() => setAmountStr(formatNumberDots(remainingToTarget))}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold"
                >
                  Lunasi Sisa
                </button>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={recordAsTx}
              onChange={(e) => setRecordAsTx(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Catat juga di riwayat transaksi sebagai{' '}
              <strong>{mode === 'deposit' ? 'Pengeluaran' : 'Pemasukan'}</strong>.
            </span>
          </label>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors"
          >
            {mode === 'deposit' ? 'Alokasikan Sekarang' : 'Tarik Dana'}
          </button>
        </form>
      </div>
    </div>
  );
}
