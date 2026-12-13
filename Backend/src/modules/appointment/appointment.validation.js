const { z } = require("zod");
const { objectId, text, isoDate } = require("../../utils/validators");

// en-CA formats as YYYY-MM-DD. The clinic runs on Indian time.
const todayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

const createAppointmentSchema = z.object({
  doctorId: objectId("Doctor"),
  type: z.enum(["in-person", "video", "phone"], "Choose an appointment type"),
  date: isoDate("Date").refine((date) => date >= todayInIndia(), "Past dates are not allowed"),
  time: z
    .string("Time is required")
    .regex(/^(0?[1-9]|1[0-2]):[0-5]\d (AM|PM)$/, "Time must look like 09:30 AM"),
  specialty: z.string().trim().max(80).nullish(),
  relation: z.string().trim().max(40).nullish(),
  bookedForName: z.string().trim().max(80).nullish(),
  reason: text("Reason", 500).optional(),
});

const appointmentStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "ongoing", "completed"], "Invalid status"),
});

module.exports = { createAppointmentSchema, appointmentStatusSchema };
