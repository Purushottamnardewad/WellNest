const express = require("express");
const { createAppointment, getMyAppointments } = require("./appointment.controller");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");

const router = express.Router();

router.get("/", verifyToken, requireRole("patient"), getMyAppointments);
router.post("/", verifyToken, requireRole("patient"), createAppointment);

module.exports = router;
