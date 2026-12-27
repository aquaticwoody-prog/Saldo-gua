import { Image as ImageIcon } from 'lucide-react';
import { Transaction, getCategory } from '../types';
import { formatDateIndo, formatRupiah } from '../utils/finance';
import { CategoryIcon } from './CategoryIcon';

interface TransactionRowProps {
  tx: Transaction;
  compact?: boolean;
  onEdit: (tx: Transaction) => void;
  onOpenImage: (tx: Transaction) => void;
}

export function TransactionRow({
  tx,
  compact = false,
  onEdit,
  onOpenImage,
}: TransactionRowProps) {
  const cat = getCategory(tx.category);
  const isIncome = tx.type === 'income';
  const amountColor = isIncome
    ? 'text-emerald-600 dark:text-emerald-400'
    : 'text-rose-600 dark:text-rose-400';

  return (
    <div className="group px-4 sm:px-6 py-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors flex items-center gap-3.5">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
      >
        <CategoryIcon name={cat.icon} className="w-[18px] h-[18px]" />
      </div>

      <button
        type="button"
        onClick={() => onEdit(tx)}
        className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 rounded-lg"
      >
        <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
          {tx.note || cat.name}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate flex items-center gap-1.5">
          <span>{cat.name}</span>
          {!compact && (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatDateIndo(tx.date)}</span>
            </>
          )}
          {tx.image && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium">
                <ImageIcon className="w-3 h-3" />
                Bukti
              </span>
            </>
          )}
        </p>
      </button>

      {tx.image && (
        <button
          type="button"
          onClick={() => onOpenImage(tx)}
          className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:scale-105 active:scale-95 transition-transform shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          title="Lihat bukti gambar"
          aria-label={`Lihat bukti gambar untuk ${tx.note || cat.name}`}
        >
          <img
            src={tx.image}
            alt={tx.note || 'Bukti transaksi'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </button>
      )}

      <button
        type="button"
        onClick={() => onEdit(tx)}
        className="text-right shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 rounded-lg"
      >
        <p className={`font-semibold text-sm font-mono tabular-nums ${amountColor}`}>
          {isIncome ? '+' : '-'}
          {formatRupiah(tx.amount)}
        </p>
        <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
          Ubah
        </p>
      </button>
    </div>
  );
}
