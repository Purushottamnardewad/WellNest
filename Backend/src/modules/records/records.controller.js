const { z } = require("zod");
const MedicalDocument = require("./document.model");
const Appointment = require("../appointment/appointment.model");
const Prescription = require("../prescription/prescription.model");
const notificationService = require("../notification/notification.service");
const { hasPatient } = require("../appointment/appointment.service");
const { findPerson } = require("../users/person.service");
const { objectId } = require("../../utils/validators");
const { sendSuccess, sendError } = require("../../utils/response");

const MAX_DOCUMENTS = 50; // for each account
const MAX_DEMO_DOCUMENTS = 3;

const refSchema = z.object({
  patientId: objectId("Patient").optional(),
  familyMemberId: objectId("Family member").optional(),
});

// Trust what the file is, not what the browser says it is
const SIGNATURES = {
  "application/pdf": Buffer.from("%PDF-"),
  "image/png": Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  "image/jpeg": Buffer.from([0xff, 0xd8, 0xff]),
};

const detectType = (data) =>
  Object.keys(SIGNATURES).find((type) =>
    data.subarray(0, SIGNATURES[type].length).equals(SIGNATURES[type])
  );

const cleanName = (name) =>
  String(name ?? "")
    .normalize("NFC")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩/\\]/g, "")
    .trim()
    .slice(0, 120) || "Document";

// Patients see themselves and their family. Doctors see people they treat.
const canAccess = (user, patientId, familyMemberId) =>
  user.role === "patient"
    ? String(patientId) === user.id
    : hasPatient(user.id, String(patientId), familyMemberId);

/** The person a request is about, or null if they don't exist or are off limits. */
const resolvePerson = async (req) => {
  const query = refSchema.safeParse(req.query);
  if (!query.success) return null;

  const { familyMemberId = null } = query.data;
  const patientId = req.user.role === "patient" ? req.user.id : query.data.patientId;
  if (!patientId || !(await canAccess(req.user, patientId, familyMemberId))) return null;

  return findPerson(patientId, familyMemberId, { includeRemoved: true });
};

const presentDocument = (document, user) => ({
  id: document._id,
  name: document.name,
  contentType: document.contentType,
  size: document.size,
  uploaderName: document.uploaderName,
  canDelete: String(document.uploadedBy) === user.id,
  createdAt: document.createdAt,
});

const getRecords = async (req, res, next) => {
  try {
    const person = await resolvePerson(req);
    if (!person) {
      return sendError(res, 404, "Patient not found");
    }

    const { patientId, familyMemberId } = person;
    const [visits, prescriptions, documents] = await Promise.all([
      Appointment.find({ patientId, familyMemberId, status: "completed" }).sort({ date: -1 }),
      Prescription.find({ patientId: String(patientId), familyMemberId }).sort({ createdAt: -1 }),
      MedicalDocument.find({ patientId, familyMemberId }).sort({ createdAt: -1 }),
    ]);

    return sendSuccess(res, 200, "Records fetched successfully", {
      person,
      visits: visits.map((visit) => ({
        id: visit._id,
        date: visit.date,
        time: visit.time,
        doctorName: visit.doctorName,
        specialty: visit.specialty,
        reason: visit.reason,
        diagnosis: visit.diagnosis ?? null,
        visitNotes: visit.visitNotes ?? null,
      })),
      prescriptions: prescriptions.map((prescription) => ({
        id: prescription._id,
        createdAt: prescription.createdAt,
        doctorName: prescription.doctorName,
        medications: prescription.medications.map(({ name, dosage, duration }) => ({ name, dosage, duration })),
      })),
      documents: documents.map((document) => presentDocument(document, req.user)),
    });
  } catch (err) {
    return next(err);
  }
};

const uploadDocument = async (req, res, next) => {
  try {
    const person = await resolvePerson(req);
    if (!person) {
      return sendError(res, 404, "Patient not found");
    }

    const data = req.body;
    const contentType = Buffer.isBuffer(data) && detectType(data);
    if (!contentType) {
      return sendError(res, 422, "Only PDF, JPG and PNG files can be uploaded");
    }

    const { patientId, familyMemberId } = person;
    const limit = req.user.demoId ? MAX_DEMO_DOCUMENTS : MAX_DOCUMENTS;
    if ((await MedicalDocument.countDocuments({ patientId })) >= limit) {
      return sendError(res, 409, `This account already has ${limit} documents. Delete some first.`);
    }

    const document = await MedicalDocument.create({
      patientId,
      familyMemberId,
      uploadedBy: req.user.id,
      uploaderName: req.user.name,
      name: cleanName(req.query.name),
      contentType,
      size: data.length,
      data,
    });

    if (req.user.role === "doctor") {
      notificationService.notifyUser({
        userId: patientId,
        title: "New Medical Document",
        message: `Dr. ${req.user.name} added "${document.name}" to ${familyMemberId ? `${person.name}'s` : "your"} records.`,
        type: "system",
        entityType: "document",
        entityId: document._id,
        actionUrl: "/patient/records",
      });
    }

    return sendSuccess(res, 201, "Document uploaded", presentDocument(document, req.user));
  } catch (err) {
    return next(err);
  }
};

const downloadDocument = async (req, res, next) => {
  try {
    const document = await MedicalDocument.findById(req.params.id).select("+data");
    if (!document || !(await canAccess(req.user, document.patientId, document.familyMemberId))) {
      return sendError(res, 404, "Document not found");
    }

    res.set({
      "Content-Type": document.contentType,
      "Content-Disposition": "attachment",
      "Cache-Control": "private, no-store",
    });
    return res.send(document.data);
  } catch (err) {
    return next(err);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    const deleted = await MedicalDocument.findOneAndDelete({
      _id: req.params.id,
      uploadedBy: req.user.id,
    });
    if (!deleted) {
      return sendError(res, 404, "Document not found");
    }
    return sendSuccess(res, 200, "Document deleted");
  } catch (err) {
    return next(err);
  }
};

module.exports = { getRecords, uploadDocument, downloadDocument, deleteDocument };
