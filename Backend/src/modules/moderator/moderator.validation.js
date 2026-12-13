const { z } = require("zod");

const doctorApprovalSchema = z.object({
  status: z.enum(["approved", "rejected"], "Status must be approved or rejected"),
});

module.exports = { doctorApprovalSchema };
