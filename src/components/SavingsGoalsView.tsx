import { CalendarClock, CheckCircle2, Pencil, Plus, Target, Wallet } from 'lucide-react';
import { SavingsGoal } from '../types';
import { formatDateIndo, formatRupiah, getDaysRemaining } from '../utils/finance';

interface SavingsGoalsViewProps {
  goals: SavingsGoal[];
  totalBalance: number;
  onAddGoal: () => void;
  onEditGoal: (goal: SavingsGoal) => void;
  onAllocateGoal: (goal: SavingsGoal) => void;
}

export function SavingsGoalsView({
  goals,
  totalBalance,
  onAddGoal,
  onEditGoal,
  onAllocateGoal,
}: SavingsGoalsViewProps) {
  const totalAllocated = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
  const availableBalance = totalBalance - totalAllocated;
  const overallPct =
    totalTarget > 0 ? Math.min(100, Math.round((totalAllocated / totalTarget) * 100)) : 0;

  return (
    <div className="view-enter space-y-6">
      {/* Top Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Dana Dialokasikan
            </span>
            <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {formatRupiah(totalAllocated)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            {overallPct}% dari total target {formatRupiah(totalTarget)}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Saldo Bebas Tersedia
            </span>
            <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p
            className={`text-2xl font-bold font-mono tabular-nums ${
              availableBalance >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatRupiah(availableBalance)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Total saldo {formatRupiah(totalBalance)} dikurangi alokasi target
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Target Aktif
            </p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {goals.length}{' '}
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400 font-sans">
                target finansial
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onAddGoal}
            className="mt-4 w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Buat Target Baru
          </button>
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 py-16 px-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-3">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
            Belum ada target tabungan
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1.5 mb-5">
            Tetapkan tujuan finansial seperti Dana Darurat, Liburan, atau pembelian penting
            lainnya lalu alokasikan saldo secara bertahap.
          </p>
          <button
            type="button"
            onClick={onAddGoal}
            className="inline-flex items-center gap-2 py-2.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Target Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {goals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.currentAmount / Math.max(1, goal.targetAmount)) * 100)
            );
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const daysLeft = getDaysRemaining(goal.deadline);
            const isCompleted = goal.currentAmount >= goal.targetAmount;
            const monthlySuggestion =
              daysLeft > 0 && remaining > 0
                ? Math.ceil(remaining / Math.max(1, daysLeft / 30))
                : 0;

            return (
              <div
                key={goal.id}
                className="bg-white dark:bg-[#111827] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="min-w-0">
                      <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 truncate">
                        {goal.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                        <span>{formatDateIndo(goal.deadline)}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            isCompleted
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : daysLeft < 0
                                ? 'text-rose-600 dark:text-rose-400 font-medium'
                                : ''
                          }
                        >
                          {isCompleted
                            ? 'Tercapai'
                            : daysLeft < 0
                              ? `Lewat ${Math.abs(daysLeft)} hari`
                              : daysLeft === 0
                                ? 'Deadline hari ini'
                                : `${daysLeft} hari lagi`}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditGoal(goal)}
                      className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
                      title="Edit Target"
                      aria-label={`Edit target ${goal.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Amount & Percentage */}
                  <div className="flex items-baseline justify-between gap-2 mb-2">
                    <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {formatRupiah(goal.currentAmount)}
                    </span>
                    <span
                      className="text-sm font-bold font-mono tabular-nums"
                      style={{ color: isCompleted ? '#10b981' : goal.color }}
                    >
                      {pct}%
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isCompleted ? '#10b981' : goal.color,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <span>Target {formatRupiah(goal.targetAmount)}</span>
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 font-sans font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Selesai
                      </span>
                    ) : (
                      <span>Sisa {formatRupiah(remaining)}</span>
                    )}
                  </div>

                  {!isCompleted && monthlySuggestion > 0 && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                      Estimasi nabung:{' '}
                      <strong className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {formatRupiah(monthlySuggestion)}/bln
                      </strong>{' '}
                      untuk tepat waktu
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onAllocateGoal(goal)}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-indigo-600 hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-600 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
                >
                  Alokasikan / Kelola Saldo
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
