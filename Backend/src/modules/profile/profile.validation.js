const { z } = require("zod");
const { money, optional, personFields } = require("../../utils/validators");

const { name, phone } = personFields;

// Email is the login, and specialty and license were checked by a moderator,
// so none of them can be changed here.
const profileSchemas = {
  patient: z.object(personFields),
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

module.exports = { profileSchemas };
