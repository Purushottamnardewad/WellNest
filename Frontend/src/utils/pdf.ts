import { toast } from 'sonner';
import { formatDate, formatShortDay } from './clinicTime';
import { formatMoney, formatMoneyExact } from './money';
import { COLORS, MARGIN, createPdf } from './pdfPage';

export const generateInvoicePDF = async (bill: any) => {
  const id = String(bill._id || bill.invoiceId || bill.id || 'N/A');
  const total = Number(bill.amount ?? bill.totalAmount ?? 0);
  const isPaid = String(bill.status).toLowerCase() === 'paid';
  const items: { name?: string; price?: number }[] = [
    ...(bill.visitingCharges ? [{ name: 'Visiting charges', price: bill.visitingCharges }] : []),
    ...(Array.isArray(bill.items) ? bill.items : []),
  ];

  const pdf = await createPdf({ title: 'Invoice', reference: `No. ${id}`, doctorName: bill.doctorName || 'N/A', doctor: bill.doctor });

  pdf.form([
    { label: 'Billed to', value: bill.patientName || 'N/A', share: 1.6 },
    { label: 'Date', value: formatDate(bill.date || bill.billedAt || new Date().toISOString()), share: 1 },
  ]);
  pdf.y += 22;

  pdf.table(
    [
      { title: 'For', width: pdf.width - 130 },
      { title: 'Amount', width: 130, align: 'right' },
    ],
    (items.length ? items : [{ name: 'Consultation', price: total }]).map(({ name, price }) => [name || '-', formatMoneyExact(price)])
  );

  // The total and the stamp stay together
  pdf.makeRoom(140);
  pdf.y += 34;
  pdf.text(isPaid ? 'Total' : 'Total to pay', MARGIN, pdf.y, { size: 19, font: 'serifBold', color: COLORS.dark });
  pdf.text(formatMoneyExact(total), pdf.right, pdf.y, { size: 19, font: 'serifBold', color: COLORS.dark, align: 'right' });
  if (isPaid && bill.paymentId) {
    pdf.text(`Payment ID: ${bill.paymentId}`, MARGIN, pdf.y + 34, { size: 9.5, color: COLORS.muted });
  }
  if (isPaid) pdf.stamp('PAID', bill.paidAt ? formatDate(bill.paidAt) : '', pdf.right - 60, pdf.y + 60, COLORS.primary);
  else pdf.stamp('UNPAID', '', pdf.right - 72, pdf.y + 56, COLORS.warning);

  pdf.save(`invoice_${id}.pdf`, isPaid ? 'Thank you. Please keep this for your records.' : 'You can pay this bill in WellNest, under Bills.');
};

const CSV_FORMULA = /^[=+\-@\t\r]/;

const csvCell = (value: unknown) => {
  const text = String(value ?? '');
  // Stops spreadsheets from running a name like "=HYPERLINK(...)" as a formula
  const safe = typeof value === 'string' && CSV_FORMULA.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const exportToCSV = (rows: Record<string, string | number>[], fileName: string) => {
  if (rows.length === 0) {
    toast.info('There is nothing to export yet');
    return;
  }

  const headers = Object.keys(rows[0]);
  const lines = [headers, ...rows.map((row) => headers.map((key) => row[key]))];
  const csv = lines.map((line) => line.map(csvCell).join(',')).join('\r\n');

  // The BOM makes Excel read names in any language correctly
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

export const generateEarningsPDF = async (earnings: any, doctorName: string) => {
  const pdf = await createPdf({
    title: 'Earnings report',
    reference: formatDate(new Date().toISOString()),
    doctorName,
    doctor: earnings.doctor,
  });
  const { doc } = pdf;

  // Totals, with a line between them
  const { change } = earnings.today;
  const totals = [
    ['Today', earnings.today.value, change === null ? 'Nothing earned yesterday' : `${change > 0 ? '+' : ''}${change}% from yesterday`],
    [earnings.monthly.month, earnings.monthly.value, 'This month so far'],
    ['All time', earnings.total.value, 'Every paid bill'],
  ];
  const column = pdf.width / totals.length;
  totals.forEach(([label, value, note], i) => {
    const x = MARGIN + i * column + (i > 0 ? 18 : 0);
    if (i > 0) doc.setDrawColor(COLORS.border).setLineWidth(0.75).line(x - 18, pdf.y - 10, x - 18, pdf.y + 44);
    const amount = formatMoney(value);
    pdf.text(label, x, pdf.y, { size: 11.5, font: 'italic', color: COLORS.primary });
    pdf.text(amount, x, pdf.y + 25, { size: amount.length > 11 ? 15 : 21, font: 'serifBold' });
    pdf.text(note, x, pdf.y + 42, { size: 9, color: COLORS.muted });
  });
  pdf.y += 82;

  // Last 7 days
  const trend: { date: string; name: string; value: number }[] = earnings.trend;
  const week = trend.reduce((sum, day) => sum + day.value, 0);
  const highest = Math.max(...trend.map((day) => day.value));
  const height = 78;
  const barWidth = 24;
  const slot = pdf.width / trend.length;
  const baseline = pdf.y + 30 + height;
  pdf.heading('Last 7 days', `${formatMoney(week)} in total`);
  trend.forEach((day, i) => {
    const center = MARGIN + slot * (i + 0.5);
    const bar = highest > 0 ? (day.value / highest) * height : 0;
    if (bar > 0) {
      // Rounded at the top, flat where it meets the line
      const r = Math.min(3, bar);
      const [left, right, tip] = [center - barWidth / 2, center + barWidth / 2, baseline - bar];
      doc.setFillColor(COLORS.primary).path([
        { op: 'm', c: [left, baseline] },
        { op: 'l', c: [left, tip + r] },
        { op: 'c', c: [left, tip + r * 0.45, left + r * 0.45, tip, left + r, tip] },
        { op: 'l', c: [right - r, tip] },
        { op: 'c', c: [right - r * 0.45, tip, right, tip + r * 0.45, right, tip + r] },
        { op: 'l', c: [right, baseline] },
        { op: 'h', c: [] },
      ]).fill();
    }
    pdf.text(formatMoney(day.value), center, baseline - bar - 6, {
      size: 10, font: day.value > 0 ? 'serifBold' : 'serif', color: day.value > 0 ? COLORS.text : COLORS.muted, align: 'center',
    });
    pdf.text(`${day.name}, ${formatShortDay(day.date)}`, center, baseline + 14, { size: 8.5, color: COLORS.muted, align: 'center' });
  });
  pdf.line(baseline, { color: COLORS.primary, weight: 1.1 });
  pdf.y = baseline + 48;

  // Recent payments
  const payments: { date: string; patientName: string; amount: number }[] = earnings.transactions;
  pdf.heading('Recent payments', payments.length > 1 ? `Last ${payments.length}` : '');
  if (payments.length === 0) {
    pdf.text('No payments yet', MARGIN, pdf.y + 24, { size: 12, font: 'serif', color: COLORS.muted });
  } else {
    pdf.y += 16;
    pdf.table(
      [
        { title: 'Date', width: 110 },
        { title: 'Patient', width: pdf.width - 240 },
        { title: 'Amount', width: 130, align: 'right' },
      ],
      payments.map((payment) => [formatDate(payment.date), payment.patientName, formatMoneyExact(payment.amount)]),
      { size: 11, padding: 7 }
    );
  }

  pdf.save('earnings_report.pdf', 'Made with WellNest from paid bills.');
};
