const { z } = require("zod");
const { objectId, text } = require("../../utils/validators");

const medicationSchema = z.object({
  name: text("Medicine name", 120),
  dosage: text("Dosage", 80),
  duration: text("Duration", 40),
  instructions: text("Instructions", 300),
  frequency: z.string().trim().max(40).optional(),
  reminderTimes: z
    .array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Reminder times must look like 08:00"))
    .max(12, "Too many reminder times")
    .default([]),
  remindersEnabled: z.boolean().default(false),
}).refine((medication) => !medication.remindersEnabled || medication.reminderTimes.length > 0, {
  path: ["reminderTimes"],
  message: "Choose how often to send reminders, or turn them off",
});

const createPrescriptionSchema = z.object({
  patientId: objectId("Patient"),
  familyMemberId: objectId("Family member").nullish(),
  medications: z.array(medicationSchema).min(1, "Add at least one medicine").max(30, "Too many medicines"),
  notes: z.string().trim().max(2000, "Notes are too long").default(""),
});

module.exports = { createPrescriptionSchema };
