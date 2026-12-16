const mongoose = require("mongoose");

const ACTIONS = [
  "doctor_approved", "doctor_rejected", "user_suspended", "user_reactivated", "user_deleted",
  "leave_approved", "leave_rejected", "appointment_cancelled",
  "announcement_posted", "announcement_edited", "announcement_deleted",
];

// What moderators did. Entries are only ever added: there is no edit or delete.
const ActivitySchema = new mongoose.Schema(
  {
    // Set on everything that belongs to a demo, see utils/clinic.js
    demoId: { type: mongoose.Schema.Types.ObjectId, ref: "Demo", index: true },
    moderatorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Copied, so the entry still makes sense if the account changes later
    moderatorName: { type: String, required: true },
    action: { type: String, enum: ACTIONS, required: true },
    details: { type: String, required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ActivitySchema.index({ createdAt: -1 });

module.exports = mongoose.model("Activity", ActivitySchema);
module.exports.ACTIONS = ACTIONS;
