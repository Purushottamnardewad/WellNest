const Prescription = require('./prescription.model');
const prescriptionService = require('./prescription.service');
const { sendSuccess, sendError } = require('../../utils/response');
const notificationService = require('../notification/notification.service');

const reminderService = require('../reminder/reminder.service');
const { findPerson } = require('../users/person.service');
const { clinicDay, addDays, durationInDays } = require('../../utils/clinicTime');
const { hasPatient } = require('../appointment/appointment.service');

// Patients may open their own prescriptions. Doctors may open the ones they
// wrote and those of their own patients.
const findAccessiblePrescription = async (id, user) => {
  const prescription = await Prescription.findById(id);
  if (!prescription) return null;

  const allowed =
    user.role === 'patient'
      ? prescription.patientId === user.id
      : String(prescription.doctorId) === user.id ||
        (await hasPatient(user.id, prescription.patientId, prescription.familyMemberId));

  return allowed ? prescription : null;
};

// The last day of the longest course, or null if a duration can't be read.
const lastDay = ({ createdAt, medications }) => {
  const days = medications.map((medication) => durationInDays(medication.duration));
  if (days.length === 0 || days.includes(null)) return null;
  return addDays(clinicDay(new Date(createdAt)), Math.min(Math.max(...days), 3650) - 1);
};

const present = (prescription) => ({
  id: prescription._id.toString(),
  patientId: prescription.patientId,
  familyMemberId: prescription.familyMemberId,
  patientName: prescription.patientName,
  doctorName: prescription.doctorName,
  medications: prescription.medications,
  notes: prescription.notes,
  createdAt: prescription.createdAt,
  activeUntil: lastDay(prescription),
});

exports.createPrescription = async (req, res, next) => {
  try {
    const { patientId, familyMemberId, medications, notes } = req.body;

    const patient =
      (await hasPatient(req.user.id, patientId, familyMemberId)) &&
      (await findPerson(patientId, familyMemberId, { includeRemoved: true }));
    if (!patient) {
      return sendError(res, 404, 'Patient not found');
    }

    const prescription = await Prescription.create({
      patientId: patient.patientId.toString(),
      familyMemberId: patient.familyMemberId,
      patientName: patient.name,
      doctorId: req.user.id,
      doctorName: req.user.name,
      medications,
      notes,
      createdAt: new Date().toISOString(),
    });

    const payload = present(prescription);

    // Trigger notification
    notificationService.notifyUser({
      userId: prescription.patientId,
      title: "Prescription Added",
      message: `Dr. ${prescription.doctorName} created a new prescription for ${patient.familyMemberId ? patient.name : "you"}.`,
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
    // Patients see their family's prescriptions, doctors the ones they wrote.
    // One person's full history is in their records.
    const filter =
      req.user.role === 'patient' ? { patientId: req.user.id } : { doctorId: req.user.id };

    const prescriptions = await Prescription.find(filter).sort({ createdAt: -1 });

    const payload = prescriptions.map(present);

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
