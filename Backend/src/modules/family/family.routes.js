const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const { familyMemberSchema } = require("./family.validation");
const {
  getFamily,
  addFamilyMember,
  updateFamilyMember,
  removeFamilyMember,
} = require("./family.controller");

const router = express.Router();

router.use(verifyToken, requireRole("patient"));

router.get("/", getFamily);
router.post("/", validate(familyMemberSchema), addFamilyMember);
router.put("/:id", validate(familyMemberSchema), updateFamilyMember);
router.delete("/:id", removeFamilyMember);

module.exports = router;
