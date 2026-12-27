import { useEffect, useRef } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  BarController,
  BarElement,
  DoughnutController,
  ArcElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler,
  Legend,
} from 'chart.js';
import { PieChart } from 'lucide-react';
import { MONTHS_ID, MONTHS_SHORT, Transaction, getCategory } from '../types';
import { formatCompact, formatRupiah, getMonthTransactions } from '../utils/finance';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  BarController,
  BarElement,
  DoughnutController,
  ArcElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler,
  Legend
);

interface DailyTrendChartProps {
  monthTxs: Transaction[];
  year: number;
  month: number;
  dark: boolean;
}

export function DailyTrendChart({ monthTxs, year, month, dark }: DailyTrendChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const labels = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
    const dailyInc = new Array<number>(daysInMonth).fill(0);
    const dailyExp = new Array<number>(daysInMonth).fill(0);

    monthTxs.forEach((t) => {
      const dayIdx = Number(t.date.split('-')[2]) - 1;
      if (dayIdx >= 0 && dayIdx < daysInMonth) {
        if (t.type === 'income') dailyInc[dayIdx] += t.amount;
        else dailyExp[dayIdx] += t.amount;
      }
    });

    const gridColor = dark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.2)';
    const tickColor = dark ? '#94a3b8' : '#64748b';

    const gradInc = ctx.createLinearGradient(0, 0, 0, 260);
    gradInc.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
    gradInc.addColorStop(1, 'rgba(16, 185, 129, 0)');

    const gradExp = ctx.createLinearGradient(0, 0, 0, 260);
    gradExp.addColorStop(0, 'rgba(244, 63, 94, 0.22)');
    gradExp.addColorStop(1, 'rgba(244, 63, 94, 0)');

    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Pemasukan',
            data: dailyInc,
            borderColor: '#10b981',
            backgroundColor: gradInc,
            borderWidth: 2.5,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#10b981',
          },
          {
            label: 'Pengeluaran',
            data: dailyExp,
            borderColor: '#f43f5e',
            backgroundColor: gradExp,
            borderWidth: 2.5,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#f43f5e',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: dark ? '#1e293b' : '#0f172a',
            titleFont: { family: 'Plus Jakarta Sans', weight: 'bold' },
            bodyFont: { family: 'Plus Jakarta Sans' },
            padding: 12,
            cornerRadius: 10,
            callbacks: {
              title: (items) => `${items[0].label} ${MONTHS_ID[month]} ${year}`,
              label: (c) => ` ${c.dataset.label}: ${formatRupiah(Number(c.raw))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: tickColor,
              font: { size: 11, family: 'Plus Jakarta Sans' },
              maxTicksLimit: 11,
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            border: { display: false },
            ticks: {
              color: tickColor,
              font: { size: 11, family: 'Plus Jakarta Sans' },
              callback: (v) => (Number(v) === 0 ? '0' : formatCompact(Number(v))),
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [monthTxs, year, month, dark]);

  return <canvas ref={canvasRef} />;
}

interface CategoryDonutChartProps {
  monthTxs: Transaction[];
  dark: boolean;
}

export function CategoryDonutChart({ monthTxs, dark }: CategoryDonutChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  const catTotals: Record<string, number> = {};
  let totalExp = 0;
  monthTxs
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
      totalExp += t.amount;
    });
  const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || sortedCats.length === 0) {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: sortedCats.map(([id]) => getCategory(id).name),
        datasets: [
          {
            data: sortedCats.map(([, val]) => val),
            backgroundColor: sortedCats.map(([id]) => getCategory(id).color),
            borderWidth: dark ? 3 : 2,
            borderColor: dark ? '#111827' : '#ffffff',
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: dark ? '#1e293b' : '#0f172a',
            padding: 10,
            cornerRadius: 10,
            callbacks: {
              label: (c) => {
                const raw = Number(c.raw);
                const pct = totalExp ? Math.round((raw / totalExp) * 100) : 0;
                return ` ${c.label}: ${formatRupiah(raw)} (${pct}%)`;
              },
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [monthTxs, dark]);

  if (sortedCats.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[240px] text-slate-400 text-xs">
        <PieChart className="w-8 h-8 mb-2 opacity-40" />
        <span>Belum ada pengeluaran bulan ini</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      <div className="relative h-[190px] flex items-center justify-center">
        <canvas ref={canvasRef} />
      </div>
      <div className="mt-4 space-y-2.5 overflow-y-auto max-h-[140px] pr-1">
        {sortedCats.map(([id, val]) => {
          const cat = getCategory(id);
          const pct = totalExp ? Math.round((val / totalExp) * 100) : 0;
          return (
            <div key={id} className="flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                  {cat.name}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                <span className="text-slate-400">{pct}%</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatCompact(val)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface MonthlyBarChartProps {
  allTransactions: Transaction[];
  year: number;
  month: number;
  dark: boolean;
}

export function MonthlyBarChart({
  allTransactions,
  year,
  month,
  dark,
}: MonthlyBarChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels: string[] = [];
    const incData: number[] = [];
    const expData: number[] = [];

    for (let i = 5; i >= 0; i--) {
      const dt = new Date(year, month - i, 1);
      const y = dt.getFullYear();
      const m = dt.getMonth();
      labels.push(`${MONTHS_SHORT[m]} ${String(y).slice(2)}`);
      const txs = getMonthTransactions(allTransactions, y, m);
      incData.push(
        txs.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0)
      );
      expData.push(
        txs.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0)
      );
    }

    const gridColor = dark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.2)';
    const tickColor = dark ? '#94a3b8' : '#64748b';

    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Pemasukan',
            data: incData,
            backgroundColor: '#10b981',
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 32,
          },
          {
            label: 'Pengeluaran',
            data: expData,
            backgroundColor: '#f43f5e',
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 32,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: dark ? '#1e293b' : '#0f172a',
            padding: 12,
            cornerRadius: 10,
            callbacks: {
              label: (c) => ` ${c.dataset.label}: ${formatRupiah(Number(c.raw))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: tickColor,
              font: { family: 'Plus Jakarta Sans', weight: 600, size: 12 },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            border: { display: false },
            ticks: {
              color: tickColor,
              font: { family: 'Plus Jakarta Sans', size: 11 },
              callback: (v) => (Number(v) === 0 ? '0' : formatCompact(Number(v))),
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [allTransactions, year, month, dark]);

  return <canvas ref={canvasRef} />;
}
