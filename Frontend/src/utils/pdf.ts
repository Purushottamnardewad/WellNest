import { jsPDF } from 'jspdf';

export interface PrescriptionPDFData {
  patientName: string;
  age?: number;
  gender?: string;
  contact?: string;
  doctorName: string;
  medications: { name: string; dosage: string; duration: string; instructions: string }[];
  notes?: string;
  createdAt?: string;
}

export const generatePrescriptionPDF = ({
  patientName,
  age,
  gender,
  contact,
  doctorName,
  medications,
  notes,
  createdAt,
}: PrescriptionPDFData) => {
  const doc = new jsPDF();
  const margin = 20;
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFontSize(20);
  doc.setTextColor(22, 163, 74);
  doc.text('WELLNEST.com', pageWidth / 2, y, { align: 'center' });

  y += 10;
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text('Medical Prescription', pageWidth / 2, y, { align: 'center' });

  y = 40;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.rect(margin, y, pageWidth - 2 * margin, 30);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Name: ${patientName || 'N/A'}`, margin + 5, y + 10);
  doc.text(`Age: ${age ?? 'N/A'}`, margin + 5, y + 20);
  doc.text(`Gender: ${gender || 'N/A'}`, pageWidth / 2, y + 10);
  doc.text(`Contact: ${contact || 'N/A'}`, pageWidth / 2, y + 20);

  y = 80;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Doctor: ${doctorName || 'N/A'}`, margin, y);

  const invoiceDateObj = createdAt ? new Date(createdAt) : new Date();
  const invoiceDate = invoiceDateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const invoiceTime = invoiceDateObj.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${invoiceDate}`, margin, y + 10);
  doc.text(`Time: ${invoiceTime}`, margin, y + 20);

  y += 35;
  const colX = {
    medicine: margin,
    dosage: margin + 50,
    duration: margin + 90,
    instructions: margin + 130,
  };

  const headerHeight = 10;
  doc.setFont('helvetica', 'bold');
  doc.rect(margin, y, pageWidth - 2 * margin, headerHeight);
  doc.text('Medicine', colX.medicine + 2, y + 7);
  doc.text('Dosage', colX.dosage + 2, y + 7);
  doc.text('Duration', colX.duration + 2, y + 7);
  doc.text('Instructions', colX.instructions + 2, y + 7);

  y += 15;
  doc.setFont('helvetica', 'normal');
  const lineHeight = 6;
  const maxInstructionWidth = 40;

  medications.forEach((med) => {
    const medicineText = doc.splitTextToSize(med.name || '-', colX.dosage - colX.medicine - 4);
    const dosageText = doc.splitTextToSize(med.dosage || '-', colX.duration - colX.dosage - 4);
    const durationText = doc.splitTextToSize(med.duration || '-', colX.instructions - colX.duration - 4);

    const instructionLabel = med.instructions === 'before'
      ? 'Take Before Meal'
      : med.instructions === 'after'
      ? 'Take After Meal'
      : med.instructions || '-';

    const instructionsText = doc.splitTextToSize(instructionLabel, maxInstructionWidth);
    const rowLines = Math.max(
      medicineText.length,
      dosageText.length,
      durationText.length,
      instructionsText.length,
      1
    );
    const rowHeight = Math.max(10, rowLines * lineHeight + 2);

    doc.line(margin, y - 5, pageWidth - margin, y - 5);
    doc.text(medicineText, colX.medicine + 2, y);
    doc.text(dosageText, colX.dosage + 2, y);
    doc.text(durationText, colX.duration + 2, y);
    doc.text(instructionsText, colX.instructions + 2, y);

    y += rowHeight;
  });

  if (notes) {
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.text('Additional Notes:', margin, y);
    y += 8;
    doc.setFont('helvetica', 'normal');
    const noteLines = doc.splitTextToSize(notes, pageWidth - 2 * margin);
    doc.text(noteLines, margin, y);
  }

  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  window.open(url);

  return { blob, url, doc };
};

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

export const exportToExcel = (data: any[], fileName: string) => {
  if (!Array.isArray(data) || data.length === 0) {
    return;
  }

  const headers = Object.keys(data[0]);
  const rows = data.map((row) => headers.map((key) => JSON.stringify(row[key] ?? '')).join(','));
  const csv = [headers.join(','), ...rows].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};
