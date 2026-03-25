// Prescription controller
const prescriptionService = require('./prescription.service');

exports.downloadPrescription = async (req, res) => {
  try {
    const { id } = req.params;

    // fetch prescription from DB (you already have model)
    const prescription = await Prescription.findById(id);

    if (!prescription) {
      return res.status(404).json({ message: 'Not found' });
    }

    const pdfBuffer = await prescriptionService.generatePrescriptionPDF(prescription);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=prescription.pdf'
    );

    res.send(pdfBuffer);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};