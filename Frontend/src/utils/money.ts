const format = (amount: number | undefined, digits: number) =>
  new Intl.NumberFormat('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: 2 }).format(
    Number(amount) || 0
  );

/** ₹1,23,456 or ₹99.50 */
export const formatMoney = (amount?: number) => `₹${format(amount, Number.isInteger(Number(amount)) ? 0 : 2)}`;

/** ₹12K or ₹1.5L, for chart axes. */
export const formatMoneyShort = (amount: number) =>
  `₹${new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(amount)}`;

/** The fonts built into jsPDF have no ₹ sign, so PDFs say "Rs." instead. */
export const formatMoneyForPdf = (amount?: number) => `Rs. ${format(amount, 2)}`;
