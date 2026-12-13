const { z } = require("zod");
const { objectId } = require("../../utils/validators");

const reviewSchema = z.object({
  appointmentId: objectId("Appointment"),
  rating: z.number("Choose a rating").int("Choose a rating").min(1, "Choose a rating").max(5, "Choose a rating"),
  comment: z.string().trim().max(500, "Comment is too long").default(""),
});

module.exports = { reviewSchema };
