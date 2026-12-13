const express = require("express");
const {
  getSlots,
  createAppointment,
  cancelAppointment,
  rescheduleAppointment,
  getMyAppointments,
  updateAppointmentStatus,
  saveVisitNotes,
  getAppointmentById,
} = require("./appointment.controller");
const {
  createAppointmentSchema,
  rescheduleSchema,
  appointmentStatusSchema,
  visitNotesSchema,
} = require("./appointment.validation");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");

const router = express.Router();

router.use(verifyToken);

router.get("/", requireRole("patient"), getMyAppointments);
router.post("/", requireRole("patient"), validate(createAppointmentSchema), createAppointment);
router.get("/slots", requireRole("patient"), getSlots);
router.patch("/:id/cancel", requireRole("patient"), cancelAppointment);
router.patch("/:id/reschedule", requireRole("patient"), validate(rescheduleSchema), rescheduleAppointment);
router.patch("/:id/status", requireRole("doctor"), validate(appointmentStatusSchema), updateAppointmentStatus);
router.put("/:id/notes", requireRole("doctor"), validate(visitNotesSchema), saveVisitNotes);
router.get("/:id", requireRole(["patient", "doctor"]), getAppointmentById);

module.exports = router;
