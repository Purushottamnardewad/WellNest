const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const { getDoctorAppointments, updateAppointmentStatus } = require("../appointment/appointment.controller");
const { getAllDoctors } = require("./doctor.controller");

const router = express.Router();

router.get("/all", getAllDoctors);

router.get("/profile", verifyToken, requireRole("doctor"), (req, res) => {
  res.json({ message: "Doctor access granted" });
});

router.get("/appointments", verifyToken, requireRole("doctor"), getDoctorAppointments);

router.patch(
  "/appointments/:id",
  verifyToken,
  requireRole("doctor"),
  updateAppointmentStatus
);

module.exports = router;
