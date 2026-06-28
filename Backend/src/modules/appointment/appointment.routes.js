const express = require("express");
const { createAppointment, getMyAppointments, updateAppointmentStatus, getAppointmentById } = require("./appointment.controller");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");

const router = express.Router();

router.get("/", verifyToken, requireRole("patient"), getMyAppointments);
router.post("/", verifyToken, requireRole("patient"), createAppointment);
router.patch("/:id/status", verifyToken, requireRole("doctor"), updateAppointmentStatus);
router.patch("/appointments/:id/status", verifyToken, requireRole("doctor"), updateAppointmentStatus);
router.get("/:id", verifyToken, getAppointmentById);

module.exports = router;
