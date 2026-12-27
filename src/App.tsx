import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CalendarX,
  ChevronLeft,
  ChevronRight,
  Database,
  FileDown,
  Image as ImageIcon,
  Inbox,
  Landmark,
  LayoutDashboard,
  Mic,
  Moon,
  Pencil,
  PieChart,
  Plus,
  Receipt,
  Search,
  SearchX,
  Sun,
  Target,
  Wallet,
} from 'lucide-react';
import { CategoryIcon } from './components/CategoryIcon';
import {
  CategoryDonutChart,
  DailyTrendChart,
  MonthlyBarChart,
} from './components/Charts';
import {
  BudgetModal,
  ConfirmModal,
  EditBalanceModal,
  LightboxModal,
  SettingsModal,
} from './components/Modals';
import {
  DashboardRoastWidget,
  FloatingRoastWidget,
} from './components/RoastWidget';
import {
  AllocateGoalModal,
  GoalFormModal,
} from './components/SavingsGoalModals';
import { SavingsGoalsView } from './components/SavingsGoalsView';
import { ToastContainer } from './components/Toast';
import { TransactionModal } from './components/TransactionModal';
import { TransactionRow } from './components/TransactionRow';
import {
  AppState,
  CATEGORIES,
  MONTHS_ID,
  MONTHS_SHORT,
  SavingsGoal,
  ToastMessage,
  Transaction,
  TransactionType,
  ViewId,
  getCategory,
} from './types';
import {
  THEME_KEY,
  exportBackupJSON,
  exportTransactionsCSV,
  formatCompact,
  formatDateIndo,
  formatRupiah,
  generateDemoData,
  getDaysRemaining,
  getMonthTransactions,
  loadAppState,
  saveAppState,
  toLocalDateStr,
  uid,
} from './utils/finance';
import { exportMonthlyReportPDF } from './utils/pdfExport';
import {
  RoastMood,
  RoastSettings,
  loadRoastSettings,
  pickLocalCueLine,
  playCartoonCue,
  saveRoastSettings,
} from './utils/scoldSound';

const VIEW_META: Record<ViewId, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Ringkasan Keuangan',
    subtitle: 'Pantau pemasukan, pengeluaran, target tabungan, dan bukti transaksi.',
  },
  calendar: {
    title: 'Kalender Keuangan',
    subtitle: 'Lihat aktivitas arus kas harian Anda secara visual.',
  },
  goals: {
    title: 'Target Tabungan',
    subtitle: 'Rencanakan tujuan finansial dan alokasikan saldo secara terarah.',
  },
  transactions: {
    title: 'Riwayat Transaksi',
    subtitle: 'Cari, filter, ubah, dan periksa lampiran foto struk Anda.',
  },
  analytics: {
    title: 'Analitik & Grafik',
    subtitle: 'Wawasan arus kas bulanan, rasio menabung, dan batas budget.',
  },
};

export default function App() {
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toLocalDateStr(today), [today]);

  const [state, setState] = useState<AppState>(() => loadAppState());
  const [view, setView] = useState<ViewId>('dashboard');
  const [activeYear, setActiveYear] = useState(today.getFullYear());
  const [activeMonth, setActiveMonth] = useState(today.getMonth());
  const [selectedCalDate, setSelectedCalDate] = useState(todayStr);

  // Dark mode
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  }, [dark]);

  // Transactions view filters
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [scopeFilter, setScopeFilter] = useState<'month' | 'all'>('month');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [onlyReceipt, setOnlyReceipt] = useState(false);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txDefaultDate, setTxDefaultDate] = useState<string | undefined>(undefined);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [allocatingGoal, setAllocatingGoal] = useState<SavingsGoal | null>(null);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [balanceModalOpen, setBalanceModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{
    src: string | null;
    title: string;
    meta?: string;
  }>({ src: null, title: '' });

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: (() => void) | null;
  }>({ open: false, title: '', description: '', onConfirm: null });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Cute Audio Roast Widget state
  const [roastSettings, setRoastSettings] = useState<RoastSettings>(() =>
    loadRoastSettings()
  );
  const [roastLine, setRoastLine] = useState<string>(() =>
    pickLocalCueLine(loadRoastSettings().persona, 'scold')
  );
  const [roastOpen, setRoastOpen] = useState(false);
  const [roastUnread, setRoastUnread] = useState(false);
  const [roastShaking, setRoastShaking] = useState(false);
  const [isGeneratingText, setIsGeneratingText] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());

  const notify = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = uid('toast');
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    },
    []
  );

  const persistState = useCallback(
    (next: AppState, fallback?: AppState): boolean => {
      if (saveAppState(next)) {
        setState(next);
        return true;
      }
      if (fallback) setState(fallback);
      notify(
        'Penyimpanan browser penuh. Hapus beberapa gambar lama atau lakukan backup JSON.',
        'error'
      );
      return false;
    },
    [notify]
  );

  // Escape key closes only the topmost active overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (lightbox.src) {
        setLightbox({ src: null, title: '' });
      } else if (confirmState.open) {
        setConfirmState((c) => ({ ...c, open: false }));
      } else if (txModalOpen) {
        setTxModalOpen(false);
      } else if (goalModalOpen) {
        setGoalModalOpen(false);
      } else if (allocatingGoal) {
        setAllocatingGoal(null);
      } else if (budgetModalOpen) {
        setBudgetModalOpen(false);
      } else if (balanceModalOpen) {
        setBalanceModalOpen(false);
      } else if (settingsModalOpen) {
        setSettingsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    lightbox.src,
    confirmState.open,
    txModalOpen,
    goalModalOpen,
    allocatingGoal,
    budgetModalOpen,
    balanceModalOpen,
    settingsModalOpen,
  ]);

  // Derived financial calculations
  const txBalance = useMemo(
    () =>
      state.transactions.reduce(
        (acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount),
        0
      ),
    [state.transactions]
  );

  const totalBalance = (state.initialBalance || 0) + txBalance;

  const totalAllocatedToGoals = useMemo(
    () => state.savingsGoals.reduce((acc, g) => acc + g.currentAmount, 0),
    [state.savingsGoals]
  );

  const availableBalance = totalBalance - totalAllocatedToGoals;

  const monthTxs = useMemo(
    () => getMonthTransactions(state.transactions, activeYear, activeMonth),
    [state.transactions, activeYear, activeMonth]
  );

  const prevMonthTxs = useMemo(() => {
    const dt = new Date(activeYear, activeMonth - 1, 1);
    return getMonthTransactions(state.transactions, dt.getFullYear(), dt.getMonth());
  }, [state.transactions, activeYear, activeMonth]);

  const monthIncome = useMemo(
    () => monthTxs.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0),
    [monthTxs]
  );
  const monthExpense = useMemo(
    () => monthTxs.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0),
    [monthTxs]
  );
  const monthNet = monthIncome - monthExpense;

  const prevIncome = useMemo(
    () => prevMonthTxs.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0),
    [prevMonthTxs]
  );
  const prevExpense = useMemo(
    () => prevMonthTxs.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0),
    [prevMonthTxs]
  );

  const budgetLimit = Math.max(1, state.budget || 1);
  const budgetPct = Math.round((monthExpense / budgetLimit) * 100);

  const todayExpense = useMemo(
    () =>
      state.transactions
        .filter((t) => t.type === 'expense' && t.date === todayStr)
        .reduce((a, t) => a + t.amount, 0),
    [state.transactions, todayStr]
  );

  const roastMood: RoastMood = useMemo(() => {
    if (budgetPct >= 85) return 'panic';
    if (todayExpense >= 50000 || budgetPct >= 45) return 'scold';
    if (state.savingsGoals.some((g) => g.currentAmount >= g.targetAmount)) return 'proud';
    return 'happy';
  }, [budgetPct, todayExpense, state.savingsGoals]);

  const stopRoastAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const triggerShake = useCallback(() => {
    setRoastShaking(true);
    setTimeout(() => setRoastShaking(false), 960);
  }, []);

  const updateRoastSettings = useCallback((patch: Partial<RoastSettings>) => {
    setRoastSettings((prev) => {
      const next = { ...prev, ...patch };
      saveRoastSettings(next);
      if (patch.persona && patch.persona !== prev.persona) {
        stopRoastAudio();
        setRoastLine(pickLocalCueLine(patch.persona, roastMood));
      }
      return next;
    });
  }, [roastMood, stopRoastAudio]);

  const speakRoastText = useCallback(
    async (text: string, personaOverride?: RoastSettings['persona']) => {
      const persona = personaOverride || roastSettings.persona;
      const clean = text.trim();
      if (!clean) return;

      stopRoastAudio();
      const cacheKey = `${persona}::${clean}`;
      const cached = audioCacheRef.current.get(cacheKey);
      if (cached) {
        const audio = new Audio(cached);
        audioRef.current = audio;
        audio.onended = () => setIsSpeaking(false);
        audio.onerror = () => {
          setIsSpeaking(false);
          notify('Gagal memutar audio.', 'error');
        };
        setIsSpeaking(true);
        try {
          await audio.play();
        } catch {
          setIsSpeaking(false);
        }
        return;
      }

      setIsGeneratingAudio(true);
      try {
        const resp = await fetch('/api/roast-audio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ persona, text: clean }),
        });
        const data = (await resp.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };
        if (!resp.ok || !data.audioBase64) {
          throw new Error(data.error || 'Gagal menghasilkan suara.');
        }

        const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        audioCacheRef.current.set(cacheKey, dataUrl);

        const audio = new Audio(dataUrl);
        audioRef.current = audio;
        audio.onended = () => setIsSpeaking(false);
        audio.onerror = () => {
          setIsSpeaking(false);
          notify('Audio tidak dapat diputar di browser ini.', 'error');
        };
        setIsSpeaking(true);
        await audio.play();
      } catch (err) {
        setIsSpeaking(false);
        notify(
          err instanceof Error ? err.message : 'Gagal membuat audio omelan.',
          'error'
        );
      } finally {
        setIsGeneratingAudio(false);
      }
    },
    [roastSettings.persona, stopRoastAudio, notify]
  );

  const generateFreshRoast = useCallback(
    async (
      playAfter: boolean,
      expenseContext?: { note: string; category: string; amount: number },
      nextMonthExpense?: number,
      nextTodayExpense?: number
    ) => {
      setIsGeneratingText(true);
      try {
        const effMonthExp = nextMonthExpense ?? monthExpense;
        const effTodayExp = nextTodayExpense ?? todayExpense;
        const effBudgetPct = Math.round((effMonthExp / budgetLimit) * 100);
        const effMood: RoastMood =
          effBudgetPct >= 85
            ? 'panic'
            : expenseContext || effTodayExp >= 50000
              ? 'scold'
              : 'happy';

        const resp = await fetch('/api/roast-line', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            persona: roastSettings.persona,
            mood: effMood,
            note: expenseContext?.note || '',
            category: expenseContext?.category || '',
            amount: expenseContext?.amount || 0,
            budgetPct: effBudgetPct,
            todayExpense: effTodayExp,
            monthExpense: effMonthExp,
            topGoalName: state.savingsGoals[0]?.name || '',
          }),
        });
        const data = (await resp.json()) as { line?: string; error?: string };
        if (!resp.ok || !data.line) {
          throw new Error(data.error || 'Gagal membuat kalimat omelan.');
        }

        setRoastLine(data.line);
        setIsGeneratingText(false);
        triggerShake();
        if (roastSettings.soundFx) {
          playCartoonCue(effMood);
        }
        if (playAfter) {
          await speakRoastText(data.line, roastSettings.persona);
        }
      } catch (err) {
        setIsGeneratingText(false);
        notify(
          err instanceof Error ? err.message : 'Gagal membuat omelan baru.',
          'error'
        );
      }
    },
    [
      monthExpense,
      todayExpense,
      budgetLimit,
      roastSettings.persona,
      roastSettings.soundFx,
      state.savingsGoals,
      speakRoastText,
      triggerShake,
      notify,
    ]
  );

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);
  const budgetBarColor =
    budgetPct >= 100
      ? 'bg-rose-500'
      : budgetPct >= 80
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  const getDiffText = (cur: number, prev: number, goodWhenUp: boolean) => {
    if (prev === 0) {
      return {
        text: cur > 0 ? 'Baru' : '0%',
        cls: 'text-slate-500 dark:text-slate-400',
      };
    }
    const pct = Math.round(((cur - prev) / prev) * 100);
    const sign = pct > 0 ? '+' : '';
    const isGood = goodWhenUp ? pct >= 0 : pct <= 0;
    return {
      text: `${sign}${pct}%`,
      cls: isGood
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-rose-600 dark:text-rose-400',
    };
  };

  const incomeDiff = getDiffText(monthIncome, prevIncome, true);
  const expenseDiff = getDiffText(monthExpense, prevExpense, false);

  // Filtered transactions for Riwayat view
  const filteredTransactions = useMemo(() => {
    let list =
      scopeFilter === 'month'
        ? monthTxs
        : [...state.transactions].sort(
            (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)
          );

    if (typeFilter !== 'all') list = list.filter((t) => t.type === typeFilter);
    if (catFilter !== 'all') list = list.filter((t) => t.category === catFilter);
    if (onlyReceipt) list = list.filter((t) => Boolean(t.image));
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    if (q) {
      list = list.filter((t) => {
        const catName = getCategory(t.category).name.toLowerCase();
        return (
          (t.note || '').toLowerCase().includes(q) ||
          catName.includes(q) ||
          String(t.amount).includes(q) ||
          (qDigits.length > 0 && String(t.amount).includes(qDigits))
        );
      });
    }
    return list;
  }, [
    monthTxs,
    state.transactions,
    scopeFilter,
    typeFilter,
    catFilter,
    onlyReceipt,
    searchQuery,
  ]);

  const groupedTransactions = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    filteredTransactions.forEach((t) => {
      if (!groups[t.date]) groups[t.date] = [];
      groups[t.date].push(t);
    });
    return Object.entries(groups);
  }, [filteredTransactions]);

  // Month navigation
  const changeMonth = (delta: number) => {
    const dt = new Date(activeYear, activeMonth + delta, 1);
    const nextY = dt.getFullYear();
    const nextM = dt.getMonth();
    setActiveYear(nextY);
    setActiveMonth(nextM);
    const [sy, sm] = selectedCalDate.split('-').map(Number);
    if (sy !== nextY || sm - 1 !== nextM) {
      setSelectedCalDate(toLocalDateStr(new Date(nextY, nextM, 1)));
    }
  };

  const goToToday = () => {
    const t = new Date();
    setActiveYear(t.getFullYear());
    setActiveMonth(t.getMonth());
    setSelectedCalDate(toLocalDateStr(t));
  };

  // Transaction actions
  const openAddTxModal = (dateOverride?: string) => {
    setEditingTx(null);
    setTxDefaultDate(dateOverride);
    setTxModalOpen(true);
  };

  const openEditTxModal = (tx: Transaction) => {
    setEditingTx(tx);
    setTxDefaultDate(undefined);
    setTxModalOpen(true);
  };

  const handleSaveTx = (data: Omit<Transaction, 'id'>, existingId?: string) => {
    const nextTxs = existingId
      ? state.transactions.map((t) => (t.id === existingId ? { id: existingId, ...data } : t))
      : [...state.transactions, { id: uid('tx'), ...data }];

    if (persistState({ ...state, transactions: nextTxs }, state)) {
      const [ty, tm] = data.date.split('-').map(Number);
      setActiveYear(ty);
      setActiveMonth(tm - 1);
      setSelectedCalDate(data.date);
      setTxModalOpen(false);
      notify(existingId ? 'Transaksi berhasil diperbarui.' : 'Transaksi berhasil ditambahkan.');

      // Auto-trigger cute scolding widget on newly logged expense
      if (!existingId && data.type === 'expense' && roastSettings.autoRoastOnExpense) {
        const nextMonthExp = getMonthTransactions(nextTxs, ty, tm - 1)
          .filter((t) => t.type === 'expense')
          .reduce((a, t) => a + t.amount, 0);
        const nextTodayExp = nextTxs
          .filter((t) => t.type === 'expense' && t.date === todayStr)
          .reduce((a, t) => a + t.amount, 0);

        setRoastOpen(true);
        setRoastUnread(true);
        triggerShake();
        void generateFreshRoast(
          true,
          {
            note: data.note,
            category: getCategory(data.category).name,
            amount: data.amount,
          },
          nextMonthExp,
          nextTodayExp
        );
      }
    }
  };

  const handleRequestDeleteTx = (tx: Transaction) => {
    setConfirmState({
      open: true,
      title: 'Hapus Transaksi?',
      description: 'Transaksi beserta lampiran gambarnya akan dihapus permanen.',
      onConfirm: () => {
        const nextTxs = state.transactions.filter((t) => t.id !== tx.id);
        persistState({ ...state, transactions: nextTxs }, state);
        setTxModalOpen(false);
        notify('Transaksi telah dihapus.');
      },
    });
  };

  // Savings Goals actions
  const openAddGoal = () => {
    setEditingGoal(null);
    setGoalModalOpen(true);
  };

  const openEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (
    data: { name: string; targetAmount: number; deadline: string; color: string },
    existingId?: string
  ) => {
    const nextGoals = existingId
      ? state.savingsGoals.map((g) => (g.id === existingId ? { ...g, ...data } : g))
      : [
          ...state.savingsGoals,
          {
            id: uid('goal'),
            name: data.name,
            targetAmount: data.targetAmount,
            currentAmount: 0,
            deadline: data.deadline,
            color: data.color,
            createdAt: todayStr,
          },
        ];

    if (persistState({ ...state, savingsGoals: nextGoals }, state)) {
      setGoalModalOpen(false);
      notify(
        existingId ? 'Target tabungan diperbarui.' : 'Target tabungan baru berhasil dibuat.'
      );
    }
  };

  const handleRequestDeleteGoal = (goal: SavingsGoal) => {
    setConfirmState({
      open: true,
      title: 'Hapus Target Tabungan?',
      description: `Target "${goal.name}" akan dihapus. Dana alokasi akan kembali menjadi saldo bebas.`,
      onConfirm: () => {
        const nextGoals = state.savingsGoals.filter((g) => g.id !== goal.id);
        persistState({ ...state, savingsGoals: nextGoals }, state);
        setGoalModalOpen(false);
        notify('Target tabungan dihapus.');
      },
    });
  };

  const handleAllocateGoal = (
    goalId: string,
    deltaAmount: number,
    recordAsTx: boolean
  ) => {
    const target = state.savingsGoals.find((g) => g.id === goalId);
    if (!target) return;

    const nextGoals = state.savingsGoals.map((g) =>
      g.id === goalId
        ? { ...g, currentAmount: Math.max(0, g.currentAmount + deltaAmount) }
        : g
    );

    let nextTxs = state.transactions;
    let nextInitial = state.initialBalance || 0;
    if (recordAsTx) {
      nextTxs = [
        ...state.transactions,
        {
          id: uid('tx'),
          type: deltaAmount > 0 ? 'expense' : 'income',
          amount: Math.abs(deltaAmount),
          category: deltaAmount > 0 ? 'lainnya_out' : 'lainnya_in',
          date: toLocalDateStr(new Date()),
          note:
            deltaAmount > 0
              ? `Alokasi ke ${target.name}`
              : `Penarikan dari ${target.name}`,
          image: null,
        },
      ];
      // Offset initialBalance so recording the transfer doesn't double-count against availableBalance
      nextInitial += deltaAmount;
    }

    if (
      persistState(
        { ...state, savingsGoals: nextGoals, transactions: nextTxs, initialBalance: nextInitial },
        state
      )
    ) {
      setAllocatingGoal(null);
      notify(
        deltaAmount > 0
          ? `Berhasil mengalokasikan ${formatRupiah(deltaAmount)} ke ${target.name}.`
          : `Berhasil menarik ${formatRupiah(Math.abs(deltaAmount))} dari ${target.name}.`
      );
    }
  };

  // Lightbox
  const openLightboxForTx = (tx: Transaction) => {
    if (!tx.image) return;
    setLightbox({
      src: tx.image,
      title: tx.note || getCategory(tx.category).name,
      meta: `${formatDateIndo(tx.date, true)} · ${tx.type === 'income' ? '+' : '-'}${formatRupiah(tx.amount)}`,
    });
  };

  // Save edited total balance (directly adjusts initial balance)
  const handleSaveBalance = (targetBalance: number) => {
    if (targetBalance === totalBalance) {
      setBalanceModalOpen(false);
      return;
    }

    const nextInitial = targetBalance - txBalance;
    if (persistState({ ...state, initialBalance: nextInitial }, state)) {
      setBalanceModalOpen(false);
      notify(`Saldo berhasil diubah ke ${formatRupiah(targetBalance)}.`);
    }
  };

  // Export PDF
  const handleExportPDF = () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const filename = exportMonthlyReportPDF({
        allTransactions: state.transactions,
        savingsGoals: state.savingsGoals,
        budget: state.budget,
        initialBalance: state.initialBalance || 0,
        year: activeYear,
        month: activeMonth,
      });
      setSettingsModalOpen(false);
      notify(`Laporan PDF diunduh: ${filename}`);
    } catch {
      notify('Gagal membuat file PDF. Coba lagi.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  // JSON import
  const handleImportJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result ?? '')) as Partial<AppState>;
        if (!parsed || !Array.isArray(parsed.transactions)) {
          throw new Error('Format tidak valid');
        }
        const validDateRe = /^\d{4}-\d{2}-\d{2}$/;
        const sanitizedTxs: Transaction[] = parsed.transactions
          .filter(
            (t): t is Transaction =>
              Boolean(t) &&
              typeof t === 'object' &&
              (t.type === 'income' || t.type === 'expense') &&
              Number.isFinite(Number(t.amount)) &&
              Number(t.amount) > 0 &&
              typeof t.date === 'string' &&
              validDateRe.test(t.date)
          )
          .map((t) => ({
            id: typeof t.id === 'string' && t.id ? t.id : uid('tx'),
            type: t.type,
            amount: Math.round(Number(t.amount)),
            category: typeof t.category === 'string' && t.category ? t.category : t.type === 'income' ? 'lainnya_in' : 'lainnya_out',
            date: t.date,
            note: typeof t.note === 'string' ? t.note : '',
            image: typeof t.image === 'string' ? t.image : null,
          }));
        const sanitizedGoals: SavingsGoal[] = Array.isArray(parsed.savingsGoals)
          ? parsed.savingsGoals
              .filter(
                (g): g is SavingsGoal =>
                  Boolean(g) &&
                  typeof g === 'object' &&
                  typeof g.name === 'string' &&
                  Number.isFinite(Number(g.targetAmount)) &&
                  Number(g.targetAmount) > 0 &&
                  typeof g.deadline === 'string' &&
                  validDateRe.test(g.deadline)
              )
              .map((g) => ({
                id: typeof g.id === 'string' && g.id ? g.id : uid('goal'),
                name: g.name,
                targetAmount: Math.round(Number(g.targetAmount)),
                currentAmount: Math.max(0, Math.round(Number(g.currentAmount) || 0)),
                deadline: g.deadline,
                color: typeof g.color === 'string' && g.color ? g.color : '#4f46e5',
                createdAt: typeof g.createdAt === 'string' ? g.createdAt : todayStr,
              }))
          : [];
        const restored: AppState = {
          transactions: sanitizedTxs,
          budget: Number(parsed.budget) > 0 ? Math.round(Number(parsed.budget)) : 5000000,
          savingsGoals: sanitizedGoals,
          initialBalance: Number.isFinite(Number(parsed.initialBalance))
            ? Number(parsed.initialBalance)
            : 0,
        };
        persistState(restored, state);
        setSettingsModalOpen(false);
        notify(`Berhasil memulihkan ${restored.transactions.length} transaksi.`);
      } catch {
        notify('File backup tidak valid atau rusak.', 'error');
      }
    };
    reader.readAsText(file);
  };

  // Calendar derived grid
  const calendarData = useMemo(() => {
    const firstDay = new Date(activeYear, activeMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(activeYear, activeMonth + 1, 0).getDate();
    const byDate: Record<string, { inc: number; exp: number; hasImg: boolean }> = {};

    monthTxs.forEach((t) => {
      if (!byDate[t.date]) byDate[t.date] = { inc: 0, exp: 0, hasImg: false };
      if (t.type === 'income') byDate[t.date].inc += t.amount;
      else byDate[t.date].exp += t.amount;
      if (t.image) byDate[t.date].hasImg = true;
    });

    return { startOffset, daysInMonth, byDate };
  }, [activeYear, activeMonth, monthTxs]);

  const selectedDayTxs = useMemo(
    () =>
      state.transactions
        .filter((t) => t.date === selectedCalDate)
        .sort((a, b) => b.id.localeCompare(a.id)),
    [state.transactions, selectedCalDate]
  );

  const selectedDayIncome = selectedDayTxs
    .filter((t) => t.type === 'income')
    .reduce((a, t) => a + t.amount, 0);
  const selectedDayExpense = selectedDayTxs
    .filter((t) => t.type === 'expense')
    .reduce((a, t) => a + t.amount, 0);

  // Analytics helpers
  const savingsRate =
    monthIncome > 0 ? Math.round(((monthIncome - monthExpense) / monthIncome) * 100) : 0;
  const isCurrentMonth =
    activeYear === today.getFullYear() && activeMonth === today.getMonth();
  const daysDivisor = isCurrentMonth
    ? Math.max(1, today.getDate())
    : new Date(activeYear, activeMonth + 1, 0).getDate();
  const maxExpenseTx = useMemo(() => {
    const exp = monthTxs.filter((t) => t.type === 'expense');
    return exp.sort((a, b) => b.amount - a.amount)[0] || null;
  }, [monthTxs]);
  const receiptCount = useMemo(
    () => monthTxs.filter((t) => Boolean(t.image)).length,
    [monthTxs]
  );

  const categoryBreakdown = useCallback(
    (type: TransactionType) => {
      const map: Record<string, number> = {};
      monthTxs
        .filter((t) => t.type === type)
        .forEach((t) => {
          map[t.category] = (map[t.category] || 0) + t.amount;
        });
      return Object.entries(map).sort((a, b) => b[1] - a[1]);
    },
    [monthTxs]
  );

  const navItems: { id: ViewId; label: string; shortLabel: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'dashboard', label: 'Ringkasan', shortLabel: 'Beranda', icon: LayoutDashboard },
    { id: 'calendar', label: 'Kalender', shortLabel: 'Kalender', icon: CalendarDays },
    { id: 'goals', label: 'Target Tabungan', shortLabel: 'Target', icon: Target, count: state.savingsGoals.length },
    { id: 'transactions', label: 'Riwayat', shortLabel: 'Riwayat', icon: Receipt, count: state.transactions.length },
    { id: 'analytics', label: 'Analitik & Grafik', shortLabel: 'Grafik', icon: PieChart },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* ==================== SIDEBAR (DESKTOP) ==================== */}
      <aside className="hidden lg:flex flex-col w-[264px] shrink-0 bg-white dark:bg-[#111827] border-r border-slate-200/80 dark:border-slate-800/80 fixed inset-y-0 left-0 z-30">
        <div className="px-6 pt-7 pb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Saldo Gua
          </span>
        </div>

        <div className="px-5 mb-5">
          <button
            type="button"
            onClick={() => openAddTxModal()}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah Transaksi
          </button>
        </div>

        <nav className="px-4 flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap ${
                  active
                    ? 'font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    : 'font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
                {typeof item.count === 'number' && (
                  <span className="ml-auto text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Budget Quick Summary */}
        <div className="mx-4 mb-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Budget Bulanan
            </span>
            <button
              type="button"
              onClick={() => setBudgetModalOpen(true)}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Ubah
            </button>
          </div>
          <div className="flex items-baseline justify-between mb-2 font-mono tabular-nums">
            <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {budgetPct}%
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {formatCompact(monthExpense)} / {formatCompact(budgetLimit)}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${budgetBarColor}`}
              style={{ width: `${Math.min(100, budgetPct)}%` }}
            />
          </div>
        </div>

        {/* Bottom Utility Actions */}
        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
          >
            {dark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                Mode Terang
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                Mode Gelap
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSettingsModalOpen(true)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
            title="Laporan, Data & Backup"
            aria-label="Pengaturan data dan backup"
          >
            <Database className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* ==================== MAIN CONTENT ==================== */}
      <main className="flex-1 lg:ml-[264px] min-w-0 pb-20 lg:pb-10">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 bg-slate-50/90 dark:bg-[#0B1120]/90 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0">
                <Wallet className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                  {VIEW_META[view].title}
                </h1>
                <p className="hidden md:block text-xs text-slate-500 dark:text-slate-400 truncate">
                  {VIEW_META[view].subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Month Switcher */}
              <div className="flex items-center bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goToToday}
                  className="px-2 sm:px-3 text-xs sm:text-sm font-semibold font-mono tabular-nums text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap"
                  title="Kembali ke bulan ini"
                >
                  {MONTHS_SHORT[activeMonth]} {activeYear}
                </button>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Voice Transaction Button */}
              <button
                type="button"
                onClick={() => openAddTxModal()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 border border-indigo-200/80 dark:border-indigo-500/30 text-xs font-semibold text-indigo-700 dark:text-indigo-300 transition-colors whitespace-nowrap"
                title="Tambah atau rekam suara transaksi"
              >
                <Mic className="w-3.5 h-3.5" />
                Rekam Suara
              </button>

              {/* Ekspor PDF Direct Button */}
              <button
                type="button"
                onClick={handleExportPDF}
                disabled={exportingPdf}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-400 dark:hover:border-indigo-500 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <FileDown className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                {exportingPdf ? 'Menyiapkan...' : 'Ekspor PDF'}
              </button>

              {/* Mobile Quick Add */}
              <button
                type="button"
                onClick={() => openAddTxModal()}
                className="lg:hidden w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-colors shrink-0"
                aria-label="Tambah transaksi"
              >
                <Plus className="w-4 h-4" />
              </button>

              {/* Mobile Theme & Data */}
              <button
                type="button"
                onClick={() => setDark((d) => !d)}
                className="lg:hidden w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-slate-700 dark:text-slate-200"
                aria-label="Ganti tema"
              >
                {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(true)}
                className="lg:hidden w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-slate-700 dark:text-slate-200"
                aria-label="Laporan dan data"
              >
                <Database className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          {/* ========== VIEW: DASHBOARD ========== */}
          {view === 'dashboard' && (
            <div className="view-enter space-y-6">
              {/* KPI Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                <div className="rounded-2xl p-6 bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                      <Landmark className="w-3.5 h-3.5 text-slate-400" />
                      Total Saldo Keseluruhan
                    </span>
                    <button
                      type="button"
                      onClick={() => setBalanceModalOpen(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition-colors whitespace-nowrap"
                      title="Edit total saldo"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit Saldo
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBalanceModalOpen(true)}
                    className="group text-left w-full mb-3 focus:outline-none"
                    title="Klik untuk mengubah total saldo"
                  >
                    <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight group-hover:text-indigo-200 transition-colors">
                      {formatRupiah(totalBalance)}
                    </p>
                  </button>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <span className="font-mono tabular-nums">
                      Bebas: {formatCompact(availableBalance)}
                    </span>
                    <span
                      className={`font-semibold font-mono tabular-nums ${
                        monthNet >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatRupiah(monthNet, true)} bln ini
                    </span>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Pemasukan Bulan Ini
                    </span>
                    <ArrowDownLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight text-emerald-600 dark:text-emerald-400 mb-3">
                    {formatRupiah(monthIncome)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span className={`font-semibold font-mono tabular-nums ${incomeDiff.cls}`}>
                      {incomeDiff.text}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>vs bulan lalu</span>
                  </p>
                </div>

                <div className="bg-white dark:bg-[#111827] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Pengeluaran Bulan Ini
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight text-rose-600 dark:text-rose-400 mb-3">
                    {formatRupiah(monthExpense)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span className={`font-semibold font-mono tabular-nums ${expenseDiff.cls}`}>
                      {expenseDiff.text}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>vs bulan lalu</span>
                  </p>
                </div>
              </div>

              {/* Cute Phone-Style Audio Reminder Widget */}
              <DashboardRoastWidget
                settings={roastSettings}
                onUpdateSettings={updateRoastSettings}
                mood={roastMood}
                currentLine={roastLine}
                todayExpense={todayExpense}
                budgetPct={budgetPct}
                isGeneratingText={isGeneratingText}
                isGeneratingAudio={isGeneratingAudio}
                isSpeaking={isSpeaking}
                shaking={roastShaking}
                onSpeakCurrent={() => void speakRoastText(roastLine)}
                onStopAudio={stopRoastAudio}
                onGenerateFreshRoast={(play) => void generateFreshRoast(play)}
              />

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white dark:bg-[#111827] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                      <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                        Tren Arus Kas Harian
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Perbandingan pemasukan & pengeluaran pada {MONTHS_ID[activeMonth]}{' '}
                        {activeYear}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        Masuk
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                        Keluar
                      </span>
                    </div>
                  </div>
                  <div className="relative h-[260px]">
                    <DailyTrendChart
                      monthTxs={monthTxs}
                      year={activeYear}
                      month={activeMonth}
                      dark={dark}
                    />
                  </div>
                </div>

                <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800/80 flex flex-col">
                  <div className="mb-4">
                    <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                      Komposisi Pengeluaran
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Berdasarkan kategori bulan ini
                    </p>
                  </div>
                  <CategoryDonutChart monthTxs={monthTxs} dark={dark} />
                </div>
              </div>

              {/* Savings Goals Preview Strip */}
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                      Target Tabungan
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Total terkumpul:{' '}
                      <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                        {formatRupiah(totalAllocatedToGoals)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('goals')}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 whitespace-nowrap"
                  >
                    Kelola Target
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {state.savingsGoals.length === 0 ? (
                  <div className="px-6 py-8 text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                      Belum ada target tabungan yang aktif.
                    </p>
                    <button
                      type="button"
                      onClick={openAddGoal}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Buat Target Tabungan
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800/80">
                    {state.savingsGoals.slice(0, 3).map((goal) => {
                      const pct = Math.min(
                        100,
                        Math.round(
                          (goal.currentAmount / Math.max(1, goal.targetAmount)) * 100
                        )
                      );
                      const daysLeft = getDaysRemaining(goal.deadline);
                      return (
                        <div key={goal.id} className="p-5 flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                                {goal.name}
                              </p>
                              <span
                                className="text-xs font-bold font-mono tabular-nums shrink-0"
                                style={{ color: goal.color }}
                              >
                                {pct}%
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-2">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${pct}%`, backgroundColor: goal.color }}
                              />
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums flex items-center justify-between">
                              <span>
                                {formatCompact(goal.currentAmount)} /{' '}
                                {formatCompact(goal.targetAmount)}
                              </span>
                              <span className="font-sans">
                                {goal.currentAmount >= goal.targetAmount
                                  ? 'Tercapai'
                                  : daysLeft >= 0
                                    ? `${daysLeft} hr lagi`
                                    : 'Lewat deadline'}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setAllocatingGoal(goal)}
                            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline self-start"
                          >
                            + Alokasikan Saldo
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Recent Transactions */}
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                      Transaksi Terbaru
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Aktivitas keuangan terkini pada bulan terpilih
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('transactions')}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 whitespace-nowrap"
                  >
                    Lihat Semua
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {monthTxs.length === 0 ? (
                  <div className="py-12 px-4 text-center text-slate-400">
                    <Inbox className="w-9 h-9 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      Belum ada transaksi di bulan ini
                    </p>
                    <p className="text-xs mt-1 mb-4">
                      Mulai catat pemasukan atau pengeluaran Anda.
                    </p>
                    <button
                      type="button"
                      onClick={() => openAddTxModal()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Transaksi
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {monthTxs.slice(0, 6).map((tx) => (
                      <TransactionRow
                        key={tx.id}
                        tx={tx}
                        onEdit={openEditTxModal}
                        onOpenImage={openLightboxForTx}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========== VIEW: CALENDAR ========== */}
          {view === 'calendar' && (
            <div className="view-enter grid grid-cols-1 xl:grid-cols-3 gap-5">
              <div className="xl:col-span-2 bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-6 border border-slate-200/80 dark:border-slate-800/80">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100">
                      {MONTHS_ID[activeMonth]} {activeYear}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Pilih tanggal untuk melihat rincian & bukti transaksi
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Masuk
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      Keluar
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-[11px] font-semibold text-slate-400">
                  <div className="py-1">Sen</div>
                  <div className="py-1">Sel</div>
                  <div className="py-1">Rab</div>
                  <div className="py-1">Kam</div>
                  <div className="py-1">Jum</div>
                  <div className="py-1 text-rose-400">Sab</div>
                  <div className="py-1 text-rose-400">Min</div>
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-2">
                  {Array.from({ length: calendarData.startOffset }).map((_, i) => (
                    <div
                      key={`empty-${i}`}
                      className="h-16 sm:h-24 rounded-xl bg-slate-50/50 dark:bg-slate-800/20"
                    />
                  ))}

                  {Array.from({ length: calendarData.daysInMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const dStr = toLocalDateStr(new Date(activeYear, activeMonth, day));
                    const info = calendarData.byDate[dStr];
                    const isToday = dStr === todayStr;
                    const isSelected = dStr === selectedCalDate;

                    return (
                      <button
                        key={dStr}
                        type="button"
                        onClick={() => setSelectedCalDate(dStr)}
                        className={`h-16 sm:h-24 rounded-xl p-1.5 sm:p-2 border text-left flex flex-col justify-between transition-all hover:-translate-y-0.5 ${
                          isSelected
                            ? 'bg-indigo-50/90 dark:bg-indigo-500/20 border-indigo-500 ring-1 ring-indigo-500/30'
                            : isToday
                              ? 'bg-white dark:bg-slate-800/80 border-indigo-300 dark:border-indigo-500/50'
                              : 'bg-slate-50/60 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span
                            className={`text-xs font-semibold font-mono tabular-nums ${
                              isToday
                                ? 'w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[11px]'
                                : isSelected
                                  ? 'text-indigo-700 dark:text-indigo-300'
                                  : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {day}
                          </span>
                          {info?.hasImg && (
                            <ImageIcon className="w-3 h-3 text-indigo-500 hidden sm:block" />
                          )}
                        </div>

                        {info ? (
                          <div className="w-full space-y-0.5">
                            <div className="hidden sm:flex flex-col gap-0.5 font-mono tabular-nums text-[10px] font-semibold">
                              {info.inc > 0 && (
                                <span className="text-emerald-700 dark:text-emerald-300 truncate">
                                  +{formatCompact(info.inc)}
                                </span>
                              )}
                              {info.exp > 0 && (
                                <span className="text-rose-700 dark:text-rose-300 truncate">
                                  -{formatCompact(info.exp)}
                                </span>
                              )}
                            </div>
                            <div className="flex sm:hidden items-center justify-center gap-1 pb-0.5">
                              {info.inc > 0 && (
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              )}
                              {info.exp > 0 && (
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              )}
                              {info.hasImg && (
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                              )}
                            </div>
                          </div>
                        ) : (
                          <div />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Day Panel */}
              <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 flex flex-col overflow-hidden">
                <div className="p-5 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        Rincian Tanggal
                      </p>
                      <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                        {formatDateIndo(selectedCalDate, true)}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAddTxModal(selectedCalDate)}
                      className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Pemasukan
                      </p>
                      <p className="font-bold text-sm font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {formatRupiah(selectedDayIncome)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Pengeluaran
                      </p>
                      <p className="font-bold text-sm font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-0.5">
                        {formatRupiah(selectedDayExpense)}
                      </p>
                    </div>
                  </div>
                </div>

                {selectedDayTxs.length === 0 ? (
                  <div className="py-12 px-5 text-center text-slate-400">
                    <CalendarX className="w-9 h-9 mx-auto mb-2 opacity-35" />
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Tidak ada transaksi di tanggal ini
                    </p>
                    <p className="text-[11px] mt-1">
                      Klik tombol Tambah untuk mencatat aktivitas.
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800/70 overflow-y-auto max-h-[420px]">
                    {selectedDayTxs.map((tx) => (
                      <TransactionRow
                        key={tx.id}
                        tx={tx}
                        compact
                        onEdit={openEditTxModal}
                        onOpenImage={openLightboxForTx}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========== VIEW: SAVINGS GOALS ========== */}
          {view === 'goals' && (
            <SavingsGoalsView
              goals={state.savingsGoals}
              totalBalance={totalBalance}
              onAddGoal={openAddGoal}
              onEditGoal={openEditGoal}
              onAllocateGoal={(goal) => setAllocatingGoal(goal)}
            />
          )}

          {/* ========== VIEW: TRANSACTIONS ========== */}
          {view === 'transactions' && (
            <div className="view-enter space-y-5">
              <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800/80 space-y-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari catatan, kategori, atau nominal..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    />
                  </div>

                  <select
                    value={catFilter}
                    onChange={(e) => setCatFilter(e.target.value)}
                    aria-label="Filter kategori"
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  >
                    <option value="all">Semua Kategori</option>
                    <optgroup label="Pengeluaran">
                      {CATEGORIES.expense.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Pemasukan">
                      {CATEGORIES.income.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  <select
                    value={scopeFilter}
                    onChange={(e) => setScopeFilter(e.target.value as 'month' | 'all')}
                    aria-label="Filter periode"
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  >
                    <option value="month">Bulan Ini</option>
                    <option value="all">Semua Waktu</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 gap-1">
                      {(
                        [
                          { id: 'all', label: 'Semua' },
                          { id: 'income', label: 'Pemasukan' },
                          { id: 'expense', label: 'Pengeluaran' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTypeFilter(opt.id)}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                            typeFilter === opt.id
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setOnlyReceipt((v) => !v)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
                        onlyReceipt
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      Ada Gambar
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {filteredTransactions.length} transaksi · Net{' '}
                    {formatRupiah(
                      filteredTransactions.reduce(
                        (a, t) => a + (t.type === 'income' ? t.amount : -t.amount),
                        0
                      ),
                      true
                    )}
                  </p>
                </div>
              </div>

              {groupedTransactions.length === 0 ? (
                <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 py-14 px-6 text-center text-slate-400">
                  <SearchX className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="font-semibold text-sm text-slate-600 dark:text-slate-300">
                    Tidak ada transaksi ditemukan
                  </p>
                  <p className="text-xs mt-1">
                    Coba ubah kata kunci pencarian atau filter Anda.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedTransactions.map(([dateStr, txs]) => {
                    const dayNet = txs.reduce(
                      (a, t) => a + (t.type === 'income' ? t.amount : -t.amount),
                      0
                    );
                    return (
                      <div
                        key={dateStr}
                        className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
                      >
                        <div className="px-5 py-2.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {formatDateIndo(dateStr, true)}
                          </span>
                          <span
                            className={`text-xs font-bold font-mono tabular-nums ${
                              dayNet >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatRupiah(dayNet, true)}
                          </span>
                        </div>
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                          {txs.map((t) => (
                            <TransactionRow
                              key={t.id}
                              tx={t}
                              compact
                              onEdit={openEditTxModal}
                              onOpenImage={openLightboxForTx}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ========== VIEW: ANALYTICS ========== */}
          {view === 'analytics' && (
            <div className="view-enter space-y-5">
              {/* Insight Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800/80">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Rasio Menabung
                  </p>
                  <p
                    className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${
                      savingsRate >= 20
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : savingsRate >= 0
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {savingsRate}%
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {savingsRate >= 20
                      ? 'Sangat sehat'
                      : savingsRate >= 0
                        ? 'Target ideal di atas 20%'
                        : 'Pengeluaran melebihi masuk'}
                  </p>
                </div>

                <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800/80">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Rata-rata / Hari
                  </p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1.5">
                    {formatCompact(monthExpense / daysDivisor)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Pengeluaran harian</p>
                </div>

                <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800/80">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Pengeluaran Terbesar
                  </p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1.5">
                    {maxExpenseTx ? formatCompact(maxExpenseTx.amount) : 'Rp 0'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1 truncate">
                    {maxExpenseTx
                      ? maxExpenseTx.note || getCategory(maxExpenseTx.category).name
                      : '-'}
                  </p>
                </div>

                <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800/80">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Bukti Tersimpan
                  </p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1.5">
                    {receiptCount}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Gambar struk bulan ini</p>
                </div>
              </div>

              {/* 6-Month Bar Chart */}
              <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800/80">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                      Perbandingan 6 Bulan Terakhir
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Pantau konsistensi pemasukan & pengeluaran dari waktu ke waktu
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                        Pemasukan
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                        Pengeluaran
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportPDF}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Unduh Laporan PDF
                    </button>
                  </div>
                </div>
                <div className="relative h-[290px]">
                  <MonthlyBarChart
                    allTransactions={state.transactions}
                    year={activeYear}
                    month={activeMonth}
                    dark={dark}
                  />
                </div>
              </div>

              {/* Breakdown & Budget */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800/80">
                  <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 mb-1">
                    Rincian Kategori Pengeluaran
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                    Urutan pengeluaran terbesar bulan ini
                  </p>
                  {categoryBreakdown('expense').length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">
                      Belum ada pengeluaran pada bulan ini.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {categoryBreakdown('expense').map(([id, val]) => {
                        const cat = getCategory(id);
                        const pct =
                          monthExpense > 0 ? Math.round((val / monthExpense) * 100) : 0;
                        return (
                          <div key={id}>
                            <div className="flex items-center justify-between text-xs mb-1.5">
                              <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                                <span
                                  className="w-6 h-6 rounded-lg flex items-center justify-center"
                                  style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                                >
                                  <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                                </span>
                                {cat.name}
                              </div>
                              <span className="font-mono tabular-nums">
                                <strong className="text-slate-900 dark:text-slate-100">
                                  {formatRupiah(val)}
                                </strong>{' '}
                                <span className="text-slate-400">({pct}%)</span>
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${pct}%`, backgroundColor: cat.color }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-5">
                  <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800/80">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                          Status Budget Bulanan
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Batas pengeluaran yang Anda tetapkan
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBudgetModalOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        Atur
                      </button>
                    </div>
                    <div className="flex items-end justify-between mb-2 font-mono tabular-nums">
                      <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        {formatRupiah(monthExpense)}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        dari {formatRupiah(budgetLimit)}
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${budgetBarColor}`}
                        style={{ width: `${Math.min(100, budgetPct)}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {budgetLimit - monthExpense >= 0 ? (
                        <>
                          Sisa budget bulan ini:{' '}
                          <strong className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                            {formatRupiah(budgetLimit - monthExpense)}
                          </strong>{' '}
                          ({Math.max(0, 100 - budgetPct)}% tersisa).
                        </>
                      ) : (
                        <>
                          Melebihi target budget sebesar{' '}
                          <strong className="font-mono tabular-nums text-rose-600 dark:text-rose-400">
                            {formatRupiah(Math.abs(budgetLimit - monthExpense))}
                          </strong>
                          .
                        </>
                      )}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800/80">
                    <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 mb-1">
                      Sumber Pemasukan
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                      Kategori pemasukan bulan ini
                    </p>
                    {categoryBreakdown('income').length === 0 ? (
                      <p className="text-xs text-slate-400 py-6 text-center">
                        Belum ada pemasukan pada bulan ini.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {categoryBreakdown('income').map(([id, val]) => {
                          const cat = getCategory(id);
                          const pct =
                            monthIncome > 0 ? Math.round((val / monthIncome) * 100) : 0;
                          return (
                            <div key={id}>
                              <div className="flex items-center justify-between text-xs mb-1.5">
                                <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                                  <span
                                    className="w-6 h-6 rounded-lg flex items-center justify-center"
                                    style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                                  >
                                    <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                                  </span>
                                  {cat.name}
                                </div>
                                <span className="font-mono tabular-nums">
                                  <strong className="text-slate-900 dark:text-slate-100">
                                    {formatRupiah(val)}
                                  </strong>{' '}
                                  <span className="text-slate-400">({pct}%)</span>
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{ width: `${pct}%`, backgroundColor: cat.color }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ==================== MOBILE BOTTOM NAV ==================== */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800/80 pb-safe">
        <div className="grid grid-cols-5 items-center h-14 px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ==================== MODALS ==================== */}
      <TransactionModal
        open={txModalOpen}
        editingTx={editingTx}
        defaultDate={txDefaultDate}
        onClose={() => setTxModalOpen(false)}
        onSave={handleSaveTx}
        onRequestDelete={handleRequestDeleteTx}
        onPreviewImage={(src, title) => setLightbox({ src, title })}
        onNotify={notify}
      />

      <GoalFormModal
        open={goalModalOpen}
        editingGoal={editingGoal}
        onClose={() => setGoalModalOpen(false)}
        onSave={handleSaveGoal}
        onRequestDelete={handleRequestDeleteGoal}
        onNotify={notify}
      />

      <AllocateGoalModal
        goal={allocatingGoal}
        availableBalance={availableBalance}
        onClose={() => setAllocatingGoal(null)}
        onConfirm={handleAllocateGoal}
        onNotify={notify}
      />

      <BudgetModal
        open={budgetModalOpen}
        currentBudget={state.budget}
        onClose={() => setBudgetModalOpen(false)}
        onSave={(budget) => {
          persistState({ ...state, budget }, state);
          setBudgetModalOpen(false);
          notify('Target budget bulanan diperbarui.');
        }}
      />

      <EditBalanceModal
        open={balanceModalOpen}
        currentBalance={totalBalance}
        onClose={() => setBalanceModalOpen(false)}
        onSave={handleSaveBalance}
      />

      <SettingsModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        onExportPDF={handleExportPDF}
        onExportCSV={() => {
          exportTransactionsCSV(state.transactions);
          notify('Laporan CSV berhasil diunduh.');
        }}
        onExportJSON={() => {
          exportBackupJSON(state);
          notify('Backup JSON lengkap berhasil diunduh.');
        }}
        onImportJSON={handleImportJSON}
        onResetDemo={() => {
          setSettingsModalOpen(false);
          setConfirmState({
            open: true,
            title: 'Muat Data Demo?',
            description:
              'Data saat ini akan diganti dengan contoh transaksi, struk, dan target tabungan.',
            onConfirm: () => {
              const demo = generateDemoData();
              persistState(demo, state);
              goToToday();
              notify('Data demo berhasil dimuat ulang.');
            },
          });
        }}
        onClearAll={() => {
          setSettingsModalOpen(false);
          setConfirmState({
            open: true,
            title: 'Hapus Semua Data?',
            description:
              'Semua transaksi, foto struk, dan target tabungan Anda akan dikosongkan.',
            onConfirm: () => {
              persistState(
                { transactions: [], budget: state.budget, savingsGoals: [], initialBalance: 0 },
                state
              );
              notify('Semua data berhasil dikosongkan.');
            },
          });
        }}
      />

      <LightboxModal
        src={lightbox.src}
        title={lightbox.title}
        meta={lightbox.meta}
        onClose={() => setLightbox({ src: null, title: '' })}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        onCancel={() => setConfirmState((c) => ({ ...c, open: false }))}
        onConfirm={() => {
          const fn = confirmState.onConfirm;
          setConfirmState({ open: false, title: '', description: '', onConfirm: null });
          fn?.();
        }}
      />

      <FloatingRoastWidget
        open={roastOpen}
        onToggleOpen={() => {
          setRoastOpen((prev) => {
            const next = !prev;
            if (next) setRoastUnread(false);
            return next;
          });
        }}
        onClose={() => setRoastOpen(false)}
        unreadAlert={roastUnread}
        settings={roastSettings}
        onUpdateSettings={updateRoastSettings}
        mood={roastMood}
        currentLine={roastLine}
        todayExpense={todayExpense}
        budgetPct={budgetPct}
        isGeneratingText={isGeneratingText}
        isGeneratingAudio={isGeneratingAudio}
        isSpeaking={isSpeaking}
        shaking={roastShaking}
        onSpeakCurrent={() => void speakRoastText(roastLine)}
        onStopAudio={stopRoastAudio}
        onGenerateFreshRoast={(play) => void generateFreshRoast(play)}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}
