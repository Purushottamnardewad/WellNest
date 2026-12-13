const mongoose = require('mongoose');

const MedicationReminderSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    prescriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Prescription',
      required: true,
    },
    // Set when the medicine is for a family member, not the account holder
    familyMemberName: {
      type: String,
    },
    medicineName: {
      type: String,
      required: true,
    },
    dosage: {
      type: String,
      required: true,
    },
    instructions: {
      type: String,
      required: true,
    },
    scheduledFor: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['Upcoming', 'Due', 'Taken', 'Skipped', 'Missed', 'Expired'],
      default: 'Upcoming',
    },
    notificationEmitted: {
      type: Boolean,
      default: false,
    },
    takenAt: {
      type: Date,
    },
    // Reference to the emitted notification (optional, useful for cleanup)
    notificationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Notification',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes to speed up queries
MedicationReminderSchema.index({ patientId: 1, scheduledFor: 1 });
MedicationReminderSchema.index({ status: 1, scheduledFor: 1 });

module.exports = mongoose.model('MedicationReminder', MedicationReminderSchema);
