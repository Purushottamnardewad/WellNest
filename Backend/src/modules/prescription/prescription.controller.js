const Prescription = require('./prescription.model');
const prescriptionService = require('./prescription.service');
const { sendSuccess, sendError } = require('../../utils/response');
const notificationService = require('../notification/notification.service');

const reminderService = require('../reminder/reminder.service');
const { findPatient } = require('../users/user.service');

// Patients may only open their own prescriptions; doctors may open any.
const findAccessiblePrescription = (id, user) => {
  const filter = { _id: id };
  if (user.role === 'patient') filter.patientId = user.id;
  return Prescription.findOne(filter);
};

exports.createPrescription = async (req, res, next) => {
  try {
    const { patientId, medications, notes } = req.body;

    const patient = await findPatient(patientId);
    if (!patient) {
      return sendError(res, 404, 'Patient not found');
    }

    const prescription = await Prescription.create({
      patientId: patient._id.toString(),
      patientName: patient.name,
      doctorId: req.user.id,
      doctorName: req.user.name,
      medications,
      notes,
      createdAt: new Date().toISOString(),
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

    // Trigger notification
    notificationService.notifyUser({
      userId: prescription.patientId,
      title: "Prescription Added",
      message: `Dr. ${prescription.doctorName} created a new prescription for you.`,
      type: "prescription",
      entityType: "prescription",
      entityId: prescription._id,
      actionUrl: "/patient/prescriptions",
      priority: "normal"
    });

    // Generate medication reminders asynchronously
    reminderService.generateRemindersForPrescription(prescription);

    return sendSuccess(res, 201, 'Prescription created successfully', payload);
  } catch (err) {
    next(err);
  }
};

exports.getPrescriptions = async (req, res, next) => {
  try {
    const { patientId } = req.query;
    const filter = {};

    if (req.user.role === 'patient') {
      // Ignore the query param: patients only ever see their own records
      filter.patientId = req.user.id;
    } else if (patientId) {
      filter.patientId = String(patientId);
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

    const prescription = await findAccessiblePrescription(id, req.user);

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

    const prescription = await findAccessiblePrescription(id, req.user);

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
