const mongoose = require("mongoose");

const AppointmentSchema = new mongoose.Schema(
  {
    bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    bookedForName: { type: String },
    relation: { type: String },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    doctorName: { type: String, required: true },
    specialty: { type: String },
    type: { type: String, enum: ["in-person", "video", "phone"], required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    reason: { type: String },
    status: { type: String, enum: ["pending", "approved", "rejected", "completed"], default: "pending" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Appointment", AppointmentSchema);
