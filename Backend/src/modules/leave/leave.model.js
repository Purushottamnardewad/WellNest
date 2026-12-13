const mongoose = require("mongoose");

const LeaveSchema = new mongoose.Schema(
  {
    // Set on everything that belongs to a demo, see utils/clinic.js
    demoId: { type: mongoose.Schema.Types.ObjectId, ref: "Demo", index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    doctorName: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
    rejectionReason: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Leave", LeaveSchema);