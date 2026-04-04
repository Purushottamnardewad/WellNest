const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const {
  getDoctorAppointments,
  updateAppointmentStatus,
  callNextPatient,
} = require("../appointment/appointment.controller");
const { getAllDoctors, getAllPatients } = require("./doctor.controller");

const router = express.Router();

router.get("/all", getAllDoctors);
router.get("/patients", getAllPatients);

router.get("/profile", verifyToken, requireRole("doctor"), (req, res) => {
  res.json({ message: "Doctor access granted" });
});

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
  updateAppointmentStatus
);

module.exports = router;
