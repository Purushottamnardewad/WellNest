const mongoose = require("mongoose");

const ReviewSchema = new mongoose.Schema(
  {
    // Unique: one review for each visit
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true },
    // Set on everything that belongs to a demo, see utils/clinic.js
    demoId: { type: mongoose.Schema.Types.ObjectId, ref: "Demo", index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    patientName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Review", ReviewSchema);
