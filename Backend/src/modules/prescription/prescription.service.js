const PDFDocument = require('pdfkit');

exports.generatePrescriptionPDF = async (prescription) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument();
      const buffers = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      doc.fontSize(18).text('Prescription', { align: 'center' });
      doc.moveDown();

      doc.fontSize(12).text(`Patient: ${prescription?.patientName || 'N/A'}`);
      doc.text(`Doctor: ${prescription?.doctorName || 'N/A'}`);
      doc.text(`Created At: ${prescription?.createdAt || 'N/A'}`);
      doc.moveDown();

      if (Array.isArray(prescription?.medications)) {
        doc.text('Medications:');
        prescription.medications.forEach((med, i) => {
          doc.text(
            `${i + 1}. ${med.name || 'N/A'} - ${med.dosage || 'N/A'} ` +
            `(${med.duration || 'N/A'}, ${med.instructions || 'N/A'})`
          );
        });
      } else {
        doc.text(`Medications: ${prescription?.medications || 'N/A'}`);
      }

      if (prescription?.notes) {
        doc.moveDown();
        doc.text('Notes:');
        doc.text(prescription.notes);
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
