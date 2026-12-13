const { z } = require("zod");
const { money, optional, personFields } = require("../../utils/validators");
const { SLOTS } = require("../../utils/clinicTime");

const { name, phone } = personFields;

// Email is the login, and specialty and license were checked by a moderator,
// so none of them can be changed here.
const profileSchemas = {
  patient: z.object({ ...personFields, emailReminders: z.boolean().optional() }),
  doctor: z.object({
    name,
    phone,
    qualifications: optional(z.string().trim().max(200, "Qualifications are too long")),
    experienceYears: optional(
      z.number("Experience must be a number").int("Experience must be a whole number").min(0).max(70, "Enter valid experience")
    ),
    consultationFee: optional(money("Consultation fee")),
    bio: optional(z.string().trim().max(600, "Bio is too long")),
  }),
};

const time = z.enum(SLOTS, "Choose a time from the list");

const availabilitySchema = z.object({
  availability: z
    .array(
      z
        .object({ day: z.number().int().min(0).max(6), from: time, to: time })
        .refine((hours) => SLOTS.indexOf(hours.from) <= SLOTS.indexOf(hours.to), "The last appointment can't be before the first")
    )
    .min(1, "Choose at least one working day. To take time off, request leave.")
    .refine((days) => new Set(days.map(({ day }) => day)).size === days.length, "Each day can only be listed once"),
});

module.exports = { profileSchemas, availabilitySchema };
