const PDFDocument = require('pdfkit');

exports.generatePrescriptionPDF = async (prescription) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument();

      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));

      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      doc.on('error', (err) => {
        reject(err);
      });

      // ---- SAFE DATA HANDLING ----
      doc.fontSize(18).text('Prescription', { align: 'center' });
      doc.moveDown();

      doc.fontSize(12).text(`Patient: ${prescription?.patientName || 'N/A'}`);
      doc.text(`Doctor: ${prescription?.doctorName || 'N/A'}`);

      // handle medicines properly
      if (Array.isArray(prescription?.medicines)) {
        doc.text('Medicines:');
        prescription.medicines.forEach((med, i) => {
          doc.text(`${i + 1}. ${med.name} - ${med.dosage}`);
        });
      } else {
        doc.text(`Medicines: ${prescription?.medicines || 'N/A'}`);
      }

      doc.text(`Date: ${new Date().toLocaleDateString()}`);

      doc.end();

    } catch (err) {
      reject(err);
    }
  });
};