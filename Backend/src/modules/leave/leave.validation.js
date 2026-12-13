const { z } = require("zod");
const { text, isoDate } = require("../../utils/validators");

const createLeaveSchema = z
  .object({
    startDate: isoDate("Start date"),
    endDate: isoDate("End date"),
    reason: text("Reason", 500),
  })
  .refine((leave) => leave.endDate >= leave.startDate, {
    path: ["endDate"],
    message: "End date can't be before the start date",
  });

const leaveStatusSchema = z.object({
  status: z.enum(["Approved", "Rejected"], "Status must be Approved or Rejected"),
  rejectionReason: z.string().trim().max(500, "Reason is too long").optional(),
});

module.exports = { createLeaveSchema, leaveStatusSchema };
