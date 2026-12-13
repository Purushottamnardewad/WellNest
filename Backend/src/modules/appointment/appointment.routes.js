const express = require("express");
const { createAppointment, getMyAppointments, updateAppointmentStatus, getAppointmentById } = require("./appointment.controller");
const { createAppointmentSchema, appointmentStatusSchema } = require("./appointment.validation");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");

const router = express.Router();

router.use(verifyToken);

router.get("/", requireRole("patient"), getMyAppointments);
router.post("/", requireRole("patient"), validate(createAppointmentSchema), createAppointment);
router.patch("/:id/status", requireRole("doctor"), validate(appointmentStatusSchema), updateAppointmentStatus);
router.get("/:id", requireRole(["patient", "doctor"]), getAppointmentById);

module.exports = router;
