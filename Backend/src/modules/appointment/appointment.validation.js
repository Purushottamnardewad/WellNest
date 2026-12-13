const { z } = require("zod");
const { objectId, text, isoDate } = require("../../utils/validators");
const { SLOTS } = require("../../utils/clinicTime");

const slot = {
  date: isoDate("Date"),
  time: z.enum(SLOTS, "Choose one of the available times"),
};

const createAppointmentSchema = z.object({
  ...slot,
  doctorId: objectId("Doctor"),
  type: z.enum(["in-person", "video", "phone"], "Choose an appointment type"),
  relation: z.string().trim().max(40).nullish(),
  bookedForName: z.string().trim().max(80).nullish(),
  reason: text("Reason", 500).optional(),
});

const rescheduleSchema = z.object(slot);

const appointmentStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "ongoing", "completed", "cancelled"], "Invalid status"),
});

const slotsQuerySchema = z.object({ doctorId: objectId("Doctor"), date: isoDate("Date") });

module.exports = {
  createAppointmentSchema,
  rescheduleSchema,
  appointmentStatusSchema,
  slotsQuerySchema,
};
