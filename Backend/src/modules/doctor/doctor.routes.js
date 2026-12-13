const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const { appointmentStatusSchema } = require("../appointment/appointment.validation");
const {
  getDoctorAppointments,
  updateAppointmentStatus,
  callNextPatient,
} = require("../appointment/appointment.controller");
const {
  getAllDoctors,
  getAllPatients,
  getDoctorProfile,
  getDoctorStats,
  getDoctorQueue,
  getDoctorEarnings,
  getDoctorReviews,
  getPatientDetails,
} = require("./doctor.controller");

const router = express.Router();

router.get("/all", verifyToken, getAllDoctors);
router.get("/patients", verifyToken, requireRole("doctor"), getAllPatients);
router.get("/patients/:id", verifyToken, requireRole("doctor"), getPatientDetails);

router.get("/profile", verifyToken, requireRole("doctor"), getDoctorProfile);
router.get("/stats", verifyToken, requireRole("doctor"), getDoctorStats);
router.get("/queue", verifyToken, requireRole("doctor"), getDoctorQueue);
router.get("/earnings", verifyToken, requireRole("doctor"), getDoctorEarnings);
router.get("/reviews", verifyToken, requireRole("doctor"), getDoctorReviews);

router.get("/appointments", verifyToken, requireRole("doctor"), getDoctorAppointments);

router.post(
  "/appointments/call-next",
  verifyToken,
  requireRole("doctor"),
  callNextPatient
);

router.post(
  "/call-next",
  verifyToken,
  requireRole("doctor"),
  callNextPatient
);

router.patch(
  "/appointments/:id",
  verifyToken,
  requireRole("doctor"),
  validate(appointmentStatusSchema),
  updateAppointmentStatus
);

module.exports = router;
