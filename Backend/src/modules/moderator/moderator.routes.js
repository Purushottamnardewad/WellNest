const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const { getDoctors, setDoctorApproval } = require("./moderator.controller");
const { doctorApprovalSchema } = require("./moderator.validation");

const router = express.Router();

router.use(verifyToken, requireRole("moderator"));

router.get("/doctors", getDoctors);
router.patch("/doctors/:id/approval", validate(doctorApprovalSchema), setDoctorApproval);

module.exports = router;
