// ❌ No jsPDF needed anymore (we use InvoiceViewer in UI)

// ✅ Generic fallback (optional)
export const exportToPDF = (data: any, fileName: string) => {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.pdf`;
  a.click();

  URL.revokeObjectURL(url);
};

// ✅ Excel export (useful)
export const exportToExcel = (data: any[], fileName: string) => {
  if (!Array.isArray(data) || data.length === 0) return;

  const headers = Object.keys(data[0]);
  const rows = data.map(row =>
    headers.map(key => JSON.stringify(row[key] ?? '')).join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.csv`;
  a.click();

  URL.revokeObjectURL(url);
};