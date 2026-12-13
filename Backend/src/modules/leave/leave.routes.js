const express = require("express");
const { getLeaveRequests, createLeaveRequest, updateLeaveStatus } = require("./leave.controller");
const { createLeaveSchema, leaveStatusSchema } = require("./leave.validation");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");

const router = express.Router();

router.use(verifyToken);

router.get("/", requireRole(["doctor", "moderator"]), getLeaveRequests);
router.post("/", requireRole("doctor"), validate(createLeaveSchema), createLeaveRequest);
router.put("/:id", requireRole("moderator"), validate(leaveStatusSchema), updateLeaveStatus);

module.exports = router;
