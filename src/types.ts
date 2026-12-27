export type TransactionType = 'income' | 'expense';

export type ViewId = 'dashboard' | 'calendar' | 'goals' | 'transactions' | 'analytics';

export interface CategoryDef {
  id: string;
  name: string;
  icon:
    | 'utensils'
    | 'car'
    | 'shopping-bag'
    | 'zap'
    | 'heart-pulse'
    | 'film'
    | 'graduation-cap'
    | 'more-horizontal'
    | 'briefcase'
    | 'laptop'
    | 'trending-up'
    | 'award'
    | 'gift'
    | 'coins';
  color: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD local timezone
  note: string;
  image: string | null;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // YYYY-MM-DD local timezone
  color: string;
  createdAt: string;
}

export interface AppState {
  transactions: Transaction[];
  budget: number;
  savingsGoals: SavingsGoal[];
  initialBalance?: number;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface ParsedVoiceTx {
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  date: string;
}

export const GOAL_COLORS = [
  '#4f46e5',
  '#10b981',
  '#06b6d4',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
];

export const CATEGORIES: Record<TransactionType, CategoryDef[]> = {
  expense: [
    { id: 'makanan', name: 'Makanan', icon: 'utensils', color: '#f97316' },
    { id: 'transport', name: 'Transport', icon: 'car', color: '#3b82f6' },
    { id: 'belanja', name: 'Belanja', icon: 'shopping-bag', color: '#ec4899' },
    { id: 'tagihan', name: 'Tagihan', icon: 'zap', color: '#eab308' },
    { id: 'kesehatan', name: 'Kesehatan', icon: 'heart-pulse', color: '#ef4444' },
    { id: 'hiburan', name: 'Hiburan', icon: 'film', color: '#8b5cf6' },
    { id: 'pendidikan', name: 'Edukasi', icon: 'graduation-cap', color: '#06b6d4' },
    { id: 'lainnya_out', name: 'Lainnya', icon: 'more-horizontal', color: '#64748b' },
  ],
  income: [
    { id: 'gaji', name: 'Gaji', icon: 'briefcase', color: '#10b981' },
    { id: 'freelance', name: 'Freelance', icon: 'laptop', color: '#6366f1' },
    { id: 'investasi', name: 'Investasi', icon: 'trending-up', color: '#14b8a6' },
    { id: 'bonus', name: 'Bonus', icon: 'award', color: '#f59e0b' },
    { id: 'hadiah', name: 'Hadiah', icon: 'gift', color: '#ec4899' },
    { id: 'lainnya_in', name: 'Lainnya', icon: 'coins', color: '#64748b' },
  ],
};

export const ALL_CATEGORIES_MAP: Record<string, CategoryDef> = [
  ...CATEGORIES.expense,
  ...CATEGORIES.income,
].reduce<Record<string, CategoryDef>>((acc, cat) => {
  acc[cat.id] = cat;
  return acc;
}, {});

export function getCategory(id: string): CategoryDef {
  return (
    ALL_CATEGORIES_MAP[id] || {
      id: 'other',
      name: 'Lainnya',
      icon: 'more-horizontal',
      color: '#64748b',
    }
  );
}

export const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export const DAYS_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];
