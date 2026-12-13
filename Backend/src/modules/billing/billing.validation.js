const { z } = require("zod");
const { objectId, text, money } = require("../../utils/validators");

// Names and the total are worked out on the server, so they aren't accepted here.
const createBillSchema = z.object({
  patientId: objectId("Patient"),
  familyMemberId: objectId("Family member").nullish(),
  visitingCharges: money("Visiting charges").default(0),
  items: z
    .array(z.object({ name: text("Item name", 120), price: money("Item price") }))
    .max(50, "Too many items")
    .default([]),
  notes: z.string().trim().max(1000, "Notes are too long").default(""),
});

module.exports = { createBillSchema };
