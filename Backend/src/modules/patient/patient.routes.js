const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const {
  getPatientAppointments,
  getQueuePosition,
  getPatientBills,
} = require("./patient.controller");

const router = express.Router();

router.get("/profile", verifyToken, requireRole("patient"), (req, res) => {
  res.json({ message: "Patient access granted" });
});
router.get("/appointments", verifyToken, requireRole("patient"), getPatientAppointments);
router.get("/bills", verifyToken, requireRole("patient"), getPatientBills);
router.get("/queue-position", verifyToken, requireRole("patient"), getQueuePosition);
router.get("/queue", verifyToken, requireRole("patient"), getQueuePosition);

module.exports = router;
