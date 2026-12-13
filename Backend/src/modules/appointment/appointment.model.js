const mongoose = require("mongoose");

const AppointmentSchema = new mongoose.Schema(
  {
    // Set on everything that belongs to a demo, see utils/clinic.js
    demoId: { type: mongoose.Schema.Types.ObjectId, ref: "Demo", index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Null when the account holder is the patient
    familyMemberId: { type: mongoose.Schema.Types.ObjectId, ref: "FamilyMember", default: null },
    bookedForName: { type: String },
    relation: { type: String },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    doctorName: { type: String, required: true },
    specialty: { type: String },
    type: { type: String, enum: ["in-person", "video", "phone"], required: true },
    // Midnight UTC of the calendar day; the time of day is in `time`
    date: { type: Date, required: true },
    time: { type: String, required: true },
    reason: { type: String },
    // Written by the doctor, and visible to the patient
    diagnosis: { type: String },
    visitNotes: { type: String },
    status: {
      type: String,
      enum: ["pending", "approved", "ongoing", "completed", "rejected", "cancelled"],
      default: "pending",
    },
    // Set when the clinic cancels, and shown to the patient
    cancelReason: { type: String },
    // When the patient was reminded. Cleared if the visit moves.
    remindedAt: { type: Date },
    // False once rejected or cancelled, which frees the slot for someone else
    holdsSlot: { type: Boolean },
  },
  { timestamps: true }
);

// Two people booking at the same moment: the database lets only one through.
AppointmentSchema.index(
  { doctorId: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { holdsSlot: true }, name: "one_booking_per_slot" }
);
AppointmentSchema.index({ patientId: 1, createdAt: -1 });

module.exports = mongoose.model("Appointment", AppointmentSchema);
