const mongoose = require('mongoose');

const MedicationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    dosage: { type: String, required: true },
    duration: { type: String, required: true },
    instructions: { type: String, required: true },
    frequency: { type: String }, // Once Daily, Twice Daily, etc.
    reminderTimes: { type: [String] }, // ['08:00', '20:00']
    remindersEnabled: { type: Boolean, default: false }
  },
  { _id: false }
);

const PrescriptionSchema = new mongoose.Schema(
  {
    patientId: { type: String, required: true },
    familyMemberId: { type: mongoose.Schema.Types.ObjectId, ref: 'FamilyMember', default: null },
    patientName: { type: String, required: true },
    // Missing on prescriptions created before this field existed
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    doctorName: { type: String, required: true },
    medications: { type: [MedicationSchema], required: true },
    notes: { type: String, default: '' },
    createdAt: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Prescription', PrescriptionSchema);

