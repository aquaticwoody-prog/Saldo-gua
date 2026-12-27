import {
  AppState,
  DAYS_ID,
  MONTHS_ID,
  MONTHS_SHORT,
  SavingsGoal,
  Transaction,
  getCategory,
} from '../types';

export const STORAGE_KEY = 'kasflow_data_v1';
export const THEME_KEY = 'kasflow_theme_v1';

export function uid(prefix = 'tx'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Local timezone YYYY-MM-DD formatter (avoids UTC off-by-one bugs in WIB/WITA/WIT). */
export function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysRemaining(deadlineStr: string): number {
  const parts = deadlineStr.split('-').map(Number);
  if (parts.length !== 3) return 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatRupiah(num: number, showSign = false): string {
  const abs = Math.round(Math.abs(num || 0));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (num < 0) return `-Rp ${formatted}`;
  if (showSign && num > 0) return `+Rp ${formatted}`;
  return `Rp ${formatted}`;
}

export function formatNumberDots(value: string | number): string {
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseRupiahInput(value: string): number {
  const raw = value.replace(/\D/g, '');
  return Number(raw) || 0;
}

export function formatCompact(num: number): string {
  const abs = Math.abs(num || 0);
  if (abs >= 1e9) {
    return (abs / 1e9).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'M';
  }
  if (abs >= 1e6) {
    return (abs / 1e6).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'jt';
  }
  if (abs >= 1e3) {
    return Math.round(abs / 1e3) + 'rb';
  }
  return String(Math.round(abs));
}

export function formatDateIndo(dateStr: string, withDay = false): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  const dayName = DAYS_ID[dt.getDay()];
  return withDay
    ? `${dayName}, ${d} ${MONTHS_ID[m - 1]} ${y}`
    : `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}

export function isInMonth(dateStr: string, year: number, month: number): boolean {
  const [y, m] = dateStr.split('-').map(Number);
  return y === year && m - 1 === month;
}

export function getMonthTransactions(
  transactions: Transaction[],
  year: number,
  month: number
): Transaction[] {
  return transactions
    .filter((t) => isInMonth(t.date, year, month))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, WEBP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result !== 'string') {
        reject(new Error('Format gambar tidak valid.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Gagal memproses gambar.'));
      img.onload = () => {
        const maxDim = 920;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.74));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

function createSampleReceipt(
  title: string,
  items: [string, string][],
  total: string,
  dateStr: string
): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#fcfcfd';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

    ctx.fillStyle = '#4f46e5';
    ctx.fillRect(14, 14, canvas.width - 28, 10);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, canvas.width / 2, 78);

    ctx.fillStyle = '#64748b';
    ctx.font = '14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('STRUK PEMBAYARAN DIGITAL', canvas.width / 2, 104);
    ctx.fillText('Tanggal: ' + formatDateIndo(dateStr), canvas.width / 2, 130);

    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, 158);
    ctx.lineTo(canvas.width - 42, 158);
    ctx.stroke();

    ctx.setLineDash([]);
    let y = 205;
    ctx.textAlign = 'left';
    items.forEach(([name, price]) => {
      ctx.fillStyle = '#1e293b';
      ctx.font = '17px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(name, 46, y);
      ctx.textAlign = 'right';
      ctx.font = 'bold 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(price, canvas.width - 46, y);
      ctx.textAlign = 'left';
      y += 44;
    });

    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(42, y + 10);
    ctx.lineTo(canvas.width - 42, y + 10);
    ctx.stroke();
    ctx.setLineDash([]);

    y += 60;
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TOTAL', 46, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#4f46e5';
    ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(total, canvas.width - 46, y);

    ctx.save();
    ctx.translate(canvas.width / 2, 485);
    ctx.rotate(-0.12);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 4;
    ctx.strokeRect(-75, -24, 150, 48);
    ctx.fillStyle = '#10b981';
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('LUNAS', 0, 8);
    ctx.restore();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Contoh bukti transaksi Saldo Gua', canvas.width / 2, 558);

    return canvas.toDataURL('image/jpeg', 0.8);
  } catch {
    return null;
  }
}

export function generateDemoData(): AppState {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  const safeDay = (day: number): string => {
    const max = new Date(y, m + 1, 0).getDate();
    return toLocalDateStr(new Date(y, m, Math.min(Math.max(1, day), Math.min(max, d))));
  };

  const prevMonthDate = (monthsAgo: number, day: number): string => {
    const dt = new Date(y, m - monthsAgo, 1);
    const max = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
    return toLocalDateStr(new Date(dt.getFullYear(), dt.getMonth(), Math.min(day, max)));
  };

  const futureDate = (monthsAhead: number, day: number): string => {
    const dt = new Date(y, m + monthsAhead, 1);
    const max = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
    return toLocalDateStr(new Date(dt.getFullYear(), dt.getMonth(), Math.min(day, max)));
  };

  const receipt1Date = safeDay(Math.max(1, d - 1));
  const receipt2Date = safeDay(Math.max(1, d - 3));

  const transactions: Transaction[] = [
    {
      id: uid(),
      type: 'income',
      amount: 8500000,
      category: 'gaji',
      date: safeDay(1),
      note: 'Gaji Bulanan',
      image: null,
    },
    {
      id: uid(),
      type: 'expense',
      amount: 1200000,
      category: 'tagihan',
      date: safeDay(2),
      note: 'Listrik, Air & Internet',
      image: null,
    },
    {
      id: uid(),
      type: 'expense',
      amount: 425000,
      category: 'belanja',
      date: receipt2Date,
      note: 'Belanja Bulanan Minimarket',
      image: createSampleReceipt(
        'FRESH MART',
        [
          ['Beras 5kg', 'Rp 75.000'],
          ['Minyak Goreng 2L', 'Rp 38.000'],
          ['Telur & Susu', 'Rp 92.000'],
          ['Kebutuhan Dapur', 'Rp 220.000'],
        ],
        'Rp 425.000',
        receipt2Date
      ),
    },
    {
      id: uid(),
      type: 'income',
      amount: 2200000,
      category: 'freelance',
      date: safeDay(Math.min(d, 8)),
      note: 'Project Desain UI Web',
      image: null,
    },
    {
      id: uid(),
      type: 'expense',
      amount: 250000,
      category: 'transport',
      date: safeDay(Math.min(d, 5)),
      note: 'Bensin & E-Toll',
      image: null,
    },
    {
      id: uid(),
      type: 'expense',
      amount: 145000,
      category: 'makanan',
      date: receipt1Date,
      note: 'Makan Malam Bersama Teman',
      image: createSampleReceipt(
        'KOPI & DAPUR',
        [
          ['Nasi Goreng Spesial', 'Rp 48.000'],
          ['Ayam Bakar Madu', 'Rp 52.000'],
          ['Es Kopi Susu (2x)', 'Rp 45.000'],
        ],
        'Rp 145.000',
        receipt1Date
      ),
    },
    {
      id: uid(),
      type: 'expense',
      amount: 185000,
      category: 'hiburan',
      date: safeDay(Math.min(d, 10)),
      note: 'Langganan Streaming & Bioskop',
      image: null,
    },
    {
      id: uid(),
      type: 'expense',
      amount: 95000,
      category: 'kesehatan',
      date: safeDay(Math.min(d, 12)),
      note: 'Vitamin & Apotek',
      image: null,
    },
    {
      id: uid(),
      type: 'expense',
      amount: 68000,
      category: 'makanan',
      date: safeDay(d),
      note: 'Kopi Pagi & Makan Siang',
      image: null,
    },
    // Previous 5 months for 6-month chart
    { id: uid(), type: 'income', amount: 8500000, category: 'gaji', date: prevMonthDate(1, 1), note: 'Gaji Bulanan', image: null },
    { id: uid(), type: 'income', amount: 1500000, category: 'freelance', date: prevMonthDate(1, 14), note: 'Maintenance Website', image: null },
    { id: uid(), type: 'expense', amount: 4650000, category: 'belanja', date: prevMonthDate(1, 18), note: 'Pengeluaran Rutin & Belanja', image: null },
    { id: uid(), type: 'expense', amount: 1150000, category: 'tagihan', date: prevMonthDate(1, 4), note: 'Listrik & Internet', image: null },
    { id: uid(), type: 'income', amount: 8500000, category: 'gaji', date: prevMonthDate(2, 1), note: 'Gaji Bulanan', image: null },
    { id: uid(), type: 'expense', amount: 3900000, category: 'makanan', date: prevMonthDate(2, 12), note: 'Kebutuhan Hidup & Makan', image: null },
    { id: uid(), type: 'expense', amount: 1300000, category: 'transport', date: prevMonthDate(2, 20), note: 'Servis Kendaraan', image: null },
    { id: uid(), type: 'income', amount: 8200000, category: 'gaji', date: prevMonthDate(3, 1), note: 'Gaji Bulanan', image: null },
    { id: uid(), type: 'income', amount: 900000, category: 'investasi', date: prevMonthDate(3, 22), note: 'Dividen Reksadana', image: null },
    { id: uid(), type: 'expense', amount: 5200000, category: 'tagihan', date: prevMonthDate(3, 8), note: 'Tagihan & Sewa', image: null },
    { id: uid(), type: 'income', amount: 8200000, category: 'gaji', date: prevMonthDate(4, 1), note: 'Gaji Bulanan', image: null },
    { id: uid(), type: 'expense', amount: 4400000, category: 'belanja', date: prevMonthDate(4, 15), note: 'Belanja Kebutuhan', image: null },
    { id: uid(), type: 'income', amount: 8000000, category: 'gaji', date: prevMonthDate(5, 1), note: 'Gaji Bulanan', image: null },
    { id: uid(), type: 'income', amount: 1200000, category: 'bonus', date: prevMonthDate(5, 25), note: 'Bonus Kinerja', image: null },
    { id: uid(), type: 'expense', amount: 4850000, category: 'makanan', date: prevMonthDate(5, 11), note: 'Pengeluaran Bulanan', image: null },
  ];

  const todayStr = toLocalDateStr(now);
  const savingsGoals: SavingsGoal[] = [
    {
      id: uid('goal'),
      name: 'Dana Darurat (6 Bulan)',
      targetAmount: 25000000,
      currentAmount: 10500000,
      deadline: futureDate(9, 30),
      color: '#10b981',
      createdAt: todayStr,
    },
    {
      id: uid('goal'),
      name: 'Liburan ke Jepang',
      targetAmount: 18000000,
      currentAmount: 4200000,
      deadline: futureDate(6, 15),
      color: '#4f46e5',
      createdAt: todayStr,
    },
    {
      id: uid('goal'),
      name: 'Upgrade Laptop Kerja',
      targetAmount: 15000000,
      currentAmount: 6500000,
      deadline: futureDate(3, 28),
      color: '#06b6d4',
      createdAt: todayStr,
    },
  ];

  return { transactions, budget: 5000000, savingsGoals, initialBalance: 0 };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (parsed && Array.isArray(parsed.transactions)) {
        return {
          transactions: parsed.transactions,
          budget: Number(parsed.budget) || 5000000,
          savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
          initialBalance: Number.isFinite(Number(parsed.initialBalance))
            ? Number(parsed.initialBalance)
            : 0,
        };
      }
    }
  } catch {
    // fallback to demo data
  }
  const demo = generateDemoData();
  saveAppState(demo);
  return demo;
}

export function saveAppState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportTransactionsCSV(transactions: Transaction[]): void {
  const rows: (string | number)[][] = [
    ['Tanggal', 'Tipe', 'Kategori', 'Catatan', 'Nominal (Rp)', 'Ada Gambar'],
  ];
  [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach((t) => {
      const catName = getCategory(t.category).name;
      const note = (t.note || '').replace(/"/g, '""');
      rows.push([
        t.date,
        t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        catName,
        `"${note}"`,
        t.amount,
        t.image ? 'Ya' : 'Tidak',
      ]);
    });
  const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `saldo-gua-laporan-${toLocalDateStr(new Date())}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportBackupJSON(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `saldo-gua-backup-${toLocalDateStr(new Date())}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
