const { z } = require("zod");
const { clinicDay } = require("./clinicTime");

const objectId = (label) =>
  z.string(`${label} is required`).regex(/^[0-9a-f]{24}$/i, `${label} is not valid`);

const text = (label, max) =>
  z.string(`${label} is required`).trim().min(1, `${label} is required`).max(max, `${label} is too long`);

// A real calendar day, so 2026-02-31 is refused
const isoDate = (label) => z.iso.date(`${label} must be a valid date`);

const money = (label) =>
  z.number(`${label} must be a number`).min(0, `${label} can't be negative`).max(10_000_000, `${label} is too large`);

// Optional fields can be cleared with an empty string
const optional = (schema) => z.preprocess((value) => (value === "" ? null : value), schema.nullish());

const personFields = {
  name: text("Name", 80).min(2, "Name must be at least 2 characters"),
  phone: optional(
    z.string().trim().regex(/^\+?\d[\d\s-]{6,16}\d$/, "Enter a valid phone number")
  ),
  dateOfBirth: optional(
    isoDate("Date of birth").refine(
      (day) => day <= clinicDay() && day >= "1900-01-01",
      "Enter a valid date of birth"
    )
  ),
  gender: optional(z.enum(["male", "female", "other"], "Choose a gender from the list")),
  bloodGroup: optional(
    z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], "Choose a blood group from the list")
  ),
  allergies: optional(z.string().trim().max(500, "Allergies are too long")),
};

module.exports = { objectId, text, isoDate, money, optional, personFields };
