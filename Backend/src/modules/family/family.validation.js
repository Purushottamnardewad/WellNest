const { z } = require("zod");
const { personFields } = require("../../utils/validators");

const familyMemberSchema = z.object({
  ...personFields,
  relation: z.enum(
    ["Spouse", "Son", "Daughter", "Father", "Mother", "Brother", "Sister", "Other"],
    "Choose a relation"
  ),
});

module.exports = { familyMemberSchema };
