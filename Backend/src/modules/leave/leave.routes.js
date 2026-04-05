const express = require("express");
const { getLeaveRequests, createLeaveRequest, updateLeaveStatus } = require("./leave.controller");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");

const router = express.Router();

router.get("/", verifyToken, getLeaveRequests);
router.post("/", verifyToken, requireRole(["doctor"]), createLeaveRequest);
router.put("/:id", verifyToken, requireRole(["moderator"]), updateLeaveStatus);

module.exports = router;