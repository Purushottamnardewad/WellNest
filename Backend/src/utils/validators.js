const { z } = require("zod");

const objectId = (label) =>
  z.string(`${label} is required`).regex(/^[0-9a-f]{24}$/i, `${label} is not valid`);

const text = (label, max) =>
  z.string(`${label} is required`).trim().min(1, `${label} is required`).max(max, `${label} is too long`);

// A real calendar day, so 2026-02-31 is refused
const isoDate = (label) => z.iso.date(`${label} must be a valid date`);

const money = (label) =>
  z.number(`${label} must be a number`).min(0, `${label} can't be negative`).max(10_000_000, `${label} is too large`);

module.exports = { objectId, text, isoDate, money };
