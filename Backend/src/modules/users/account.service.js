const User = require("./user.model");
const Appointment = require("../appointment/appointment.model");
const Bill = require("../billing/bill.model");
const FamilyMember = require("../family/family.model");
const Leave = require("../leave/leave.model");
const MedicalDocument = require("../records/document.model");
const MedicationReminder = require("../reminder/reminder.model");
const Notification = require("../notification/notification.model");
const Prescription = require("../prescription/prescription.model");
const Review = require("../reviews/review.model");
const { cancelAllOf } = require("../appointment/appointment.service");

// Paid bills stay: the clinic needs them for its accounts, and they carry their own names
const removePatientData = (patientId) =>
  Promise.all([
    ...[Appointment, Review, MedicalDocument, MedicationReminder].map((Model) => Model.deleteMany({ patientId })),
    Prescription.deleteMany({ patientId: String(patientId) }),
    Bill.deleteMany({ patientId, status: "unpaid" }),
    FamilyMember.deleteMany({ ownerId: patientId }),
  ]);

// Past visits, prescriptions, bills and reviews stay: they belong to the patients
const removeDoctorData = (doctorId) => Leave.deleteMany({ doctorId });

/**
 * Deletes a patient or doctor for good. Returns how many upcoming visits were
 * called off, or null if someone else deleted the account first.
 */
const deleteAccount = async (user) => {
  // Locked first, so nothing new is booked or written while the rest goes
  await User.updateOne({ _id: user._id }, { $set: { isActive: false } });

  const cancelledAppointments = await cancelAllOf(user);
  await (user.role === "doctor" ? removeDoctorData : removePatientData)(user._id);
  await Notification.deleteMany({ userId: user._id });

  // Last, so an interrupted deletion can be tried again
  const deleted = await User.findOneAndDelete({ _id: user._id });
  return deleted && { cancelledAppointments };
};

module.exports = { deleteAccount };
