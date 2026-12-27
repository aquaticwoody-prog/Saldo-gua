import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  DoughnutController,
  ArcElement,
} from 'chart.js';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MONTHS_ID, SavingsGoal, Transaction, getCategory } from '../types';
import {
  formatCompact,
  formatDateIndo,
  formatRupiah,
  getMonthTransactions,
  toLocalDateStr,
} from './finance';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  DoughnutController,
  ArcElement
);

function renderDailyTrendToDataUrl(
  monthTxs: Transaction[],
  year: number,
  month: number
): string | null {
  try {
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

    const canvas = document.createElement('canvas');
    canvas.width = 1040;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Pemasukan',
            data: dailyInc,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            borderWidth: 3,
            fill: true,
            tension: 0.35,
            pointRadius: 2,
          },
          {
            label: 'Pengeluaran',
            data: dailyExp,
            borderColor: '#f43f5e',
            backgroundColor: 'rgba(244, 63, 94, 0.12)',
            borderWidth: 3,
            fill: true,
            tension: 0.35,
            pointRadius: 2,
          },
        ],
      },
      options: {
        responsive: false,
        animation: false,
        devicePixelRatio: 1,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              boxWidth: 12,
              boxHeight: 12,
              color: '#334155',
              font: { size: 18, weight: 'bold' },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#64748b', font: { size: 16 }, maxTicksLimit: 16 },
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(148, 163, 184, 0.25)' },
            ticks: {
              color: '#64748b',
              font: { size: 16 },
              callback: (v) => (Number(v) === 0 ? '0' : formatCompact(Number(v))),
            },
          },
        },
      },
    });

    // Paint solid white background behind chart
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const outCtx = out.getContext('2d');
    if (outCtx) {
      outCtx.fillStyle = '#ffffff';
      outCtx.fillRect(0, 0, out.width, out.height);
      outCtx.drawImage(canvas, 0, 0);
    }

    const dataUrl = out.toDataURL('image/png', 1.0);
    chart.destroy();
    return dataUrl;
  } catch {
    return null;
  }
}

function renderCategoryDonutToDataUrl(
  sortedExpenseCats: [string, number][]
): string | null {
  if (sortedExpenseCats.length === 0) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: sortedExpenseCats.map(([id]) => getCategory(id).name),
        datasets: [
          {
            data: sortedExpenseCats.map(([, val]) => val),
            backgroundColor: sortedExpenseCats.map(([id]) => getCategory(id).color),
            borderWidth: 3,
            borderColor: '#ffffff',
          },
        ],
      },
      options: {
        responsive: false,
        animation: false,
        devicePixelRatio: 1,
        cutout: '62%',
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              boxWidth: 12,
              boxHeight: 12,
              padding: 12,
              color: '#334155',
              font: { size: 15, weight: 'bold' },
            },
          },
        },
      },
    });

    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const outCtx = out.getContext('2d');
    if (outCtx) {
      outCtx.fillStyle = '#ffffff';
      outCtx.fillRect(0, 0, out.width, out.height);
      outCtx.drawImage(canvas, 0, 0);
    }

    const dataUrl = out.toDataURL('image/png', 1.0);
    chart.destroy();
    return dataUrl;
  } catch {
    return null;
  }
}

export interface PdfReportParams {
  allTransactions: Transaction[];
  savingsGoals: SavingsGoal[];
  budget: number;
  initialBalance?: number;
  year: number;
  month: number;
}

export function exportMonthlyReportPDF({
  allTransactions,
  savingsGoals,
  budget,
  initialBalance = 0,
  year,
  month,
}: PdfReportParams): string {
  const monthLabel = `${MONTHS_ID[month]} ${year}`;
  const monthTxs = getMonthTransactions(allTransactions, year, month).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const totalBalance =
    (Number(initialBalance) || 0) +
    allTransactions.reduce(
      (sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount),
      0
    );
  const totalIncome = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const netFlow = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0;
  const totalAllocated = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const availableBalance = totalBalance - totalAllocated;

  const expenseMap: Record<string, number> = {};
  monthTxs
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      expenseMap[t.category] = (expenseMap[t.category] || 0) + t.amount;
    });
  const sortedExpenseCats = Object.entries(expenseMap).sort((a, b) => b[1] - a[1]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // ---------- HEADER BANNER ----------
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setFillColor(79, 70, 229); // Indigo 600 subtle top accent line
  doc.rect(0, 0, pageWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Saldo Gua', margin, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text('Laporan Keuangan Bulanan Pribadi', margin, 23);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(monthLabel, pageWidth - margin, 16, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Dicetak: ${formatDateIndo(toLocalDateStr(new Date()))}`,
    pageWidth - margin,
    23,
    { align: 'right' }
  );

  // ---------- SECTION 1: RINGKASAN SALDO ----------
  let y = 43;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Ringkasan Saldo & Arus Kas', margin, y);

  y += 4;
  const cardGap = 3.5;
  const cardW = (contentWidth - cardGap * 3) / 4;
  const cardH = 21;

  const kpis: { label: string; value: string; sub: string; color: [number, number, number] }[] = [
    {
      label: 'Total Saldo',
      value: formatRupiah(totalBalance),
      sub: `Tersedia: ${formatCompact(availableBalance)}`,
      color: [15, 23, 42],
    },
    {
      label: 'Pemasukan',
      value: formatRupiah(totalIncome),
      sub: `${monthTxs.filter((t) => t.type === 'income').length} transaksi`,
      color: [16, 185, 129],
    },
    {
      label: 'Pengeluaran',
      value: formatRupiah(totalExpense),
      sub: `Budget: ${Math.round((totalExpense / Math.max(1, budget)) * 100)}%`,
      color: [244, 63, 94],
    },
    {
      label: 'Arus Kas Bersih',
      value: formatRupiah(netFlow, true),
      sub: `Rasio tabungan: ${savingsRate}%`,
      color: netFlow >= 0 ? [79, 70, 229] : [244, 63, 94],
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardW + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label.toUpperCase(), x + 3.5, y + 6);

    doc.setFont('helvetica', 'bold');
    const maxValueWidth = cardW - 7;
    let valueFontSize = 9.5;
    doc.setFontSize(valueFontSize);
    while (doc.getTextWidth(kpi.value) > maxValueWidth && valueFontSize > 6.5) {
      valueFontSize -= 0.5;
      doc.setFontSize(valueFontSize);
    }
    doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
    doc.text(kpi.value, x + 3.5, y + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.sub, x + 3.5, y + 18);
  });

  // ---------- SECTION 2: GRAFIK ANALITIK ----------
  y += cardH + 10;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Grafik Analitik Keuangan', margin, y);

  y += 4;
  const lineUrl = renderDailyTrendToDataUrl(monthTxs, year, month);
  const donutUrl = renderCategoryDonutToDataUrl(sortedExpenseCats);

  const chartBoxH = 56;
  const lineBoxW = donutUrl ? contentWidth * 0.63 : contentWidth;
  const donutBoxW = contentWidth - lineBoxW - 4;

  // Trend chart box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, lineBoxW, chartBoxH, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Tren Arus Kas Harian', margin + 3.5, y + 5.5);
  if (lineUrl) {
    doc.addImage(lineUrl, 'PNG', margin + 2, y + 7.5, lineBoxW - 4, chartBoxH - 9.5);
  }

  // Donut chart box
  if (donutUrl) {
    const dx = margin + lineBoxW + 4;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(dx, y, donutBoxW, chartBoxH, 2.5, 2.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('Komposisi Pengeluaran', dx + 3.5, y + 5.5);
    doc.addImage(donutUrl, 'PNG', dx + 2, y + 7.5, donutBoxW - 4, chartBoxH - 9.5);
  }

  y += chartBoxH + 10;

  // ---------- SECTION 3: TARGET TABUNGAN (IF ANY) ----------
  if (savingsGoals.length > 0) {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('3. Ringkasan Target Tabungan', margin, y);
    y += 3.5;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Nama Target', 'Terkumpul', 'Target Nominal', 'Progres', 'Deadline']],
      body: savingsGoals.map((g) => {
        const pct = Math.min(
          100,
          Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100)
        );
        return [
          g.name,
          formatRupiah(g.currentAmount),
          formatRupiah(g.targetAmount),
          `${pct}%`,
          formatDateIndo(g.deadline),
        ];
      }),
      theme: 'grid',
      headStyles: {
        fillColor: [79, 70, 229],
        textColor: 255,
        fontSize: 8.5,
        fontStyle: 'bold',
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [30, 41, 59],
      },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'center', fontStyle: 'bold' },
        4: { halign: 'center' },
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });

    const lastAutoTable = (doc as unknown as { lastAutoTable?: { finalY: number } })
      .lastAutoTable;
    y = (lastAutoTable?.finalY ?? y + 20) + 10;
  }

  // ---------- SECTION 4: RINCIAN TRANSAKSI ----------
  if (y > pageHeight - 45) {
    doc.addPage();
    y = 18;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    `${savingsGoals.length > 0 ? '4' : '3'}. Rincian Transaksi ${monthLabel}`,
    margin,
    y
  );
  y += 3.5;

  const tableRows =
    monthTxs.length > 0
      ? monthTxs.map((t) => [
          formatDateIndo(t.date),
          t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
          getCategory(t.category).name,
          t.note || '-',
          t.image ? 'Ada' : '-',
          `${t.type === 'income' ? '+' : '-'}${formatRupiah(t.amount)}`,
        ])
      : [['-', '-', '-', 'Belum ada transaksi pada bulan ini', '-', 'Rp 0']];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Tanggal', 'Tipe', 'Kategori', 'Catatan', 'Bukti', 'Nominal']],
    body: tableRows,
    foot: [
      [
        '',
        '',
        '',
        'TOTAL ARUS KAS BERSIH',
        `${monthTxs.length} data`,
        formatRupiah(netFlow, true),
      ],
    ],
    theme: 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: 255,
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { cellWidth: 25 },
      1: { cellWidth: 22 },
      2: { cellWidth: 24 },
      4: { cellWidth: 14, halign: 'center' },
      5: { cellWidth: 32, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 5) {
        const text = String(data.cell.raw ?? '');
        if (text.startsWith('+')) {
          data.cell.styles.textColor = [16, 185, 129];
        } else if (text.startsWith('-')) {
          data.cell.styles.textColor = [244, 63, 94];
        }
      }
    },
  });

  // Page footers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Saldo Gua · Laporan Keuangan Pribadi · ${monthLabel}`,
      margin,
      pageHeight - 8
    );
    doc.text(`Halaman ${i} dari ${pageCount}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  const filename = `SaldoGua-Laporan-${MONTHS_ID[month]}-${year}.pdf`;
  doc.save(filename);
  return filename;
}
