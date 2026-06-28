const Prescription = require('./prescription.model');
const prescriptionService = require('./prescription.service');
const { sendSuccess, sendError } = require('../../utils/response');

exports.createPrescription = async (req, res, next) => {
  try {
    const {
      patientId,
      patientName,
      doctorName,
      medications,
      notes,
      createdAt,
    } = req.body;

    const prescription = await Prescription.create({
      patientId,
      patientName,
      doctorName,
      medications,
      notes,
      createdAt,
    });

    const payload = {
      id: prescription._id.toString(),
      patientId: prescription.patientId,
      patientName: prescription.patientName,
      doctorName: prescription.doctorName,
      medications: prescription.medications,
      notes: prescription.notes,
      createdAt: prescription.createdAt,
    };

    return sendSuccess(res, 201, 'Prescription created successfully', payload);
  } catch (err) {
    next(err);
  }
};

exports.getPrescriptions = async (req, res, next) => {
  try {
    const { patientId } = req.query;
    const filter = {};

    if (patientId) {
      filter.patientId = patientId;
    }

    const prescriptions = await Prescription.find(filter).sort({ createdAt: -1 });

    const payload = prescriptions.map((prescription) => ({
      id: prescription._id.toString(),
      patientId: prescription.patientId,
      patientName: prescription.patientName,
      doctorName: prescription.doctorName,
      medications: prescription.medications,
      notes: prescription.notes,
      createdAt: prescription.createdAt,
    }));

    return sendSuccess(res, 200, 'Prescriptions fetched successfully', payload);
  } catch (err) {
    next(err);
  }
};

exports.downloadPrescription = async (req, res, next) => {
  try {
    const { id } = req.params;

    const prescription = await Prescription.findById(id);

    if (!prescription) {
      return sendError(res, 404, 'Prescription not found');
    }

    const pdfBuffer = await prescriptionService.generatePrescriptionPDF(prescription.toObject());

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=prescription.pdf');

    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

exports.viewPrescription = async (req, res, next) => {
  try {
    const { id } = req.params;

    const prescription = await Prescription.findById(id);

    if (!prescription) {
      return sendError(res, 404, 'Prescription not found');
    }

    const pdfBuffer = await prescriptionService.generatePrescriptionPDF(prescription.toObject());

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=prescription.pdf');

    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};
