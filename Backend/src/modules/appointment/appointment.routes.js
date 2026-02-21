const express = require("express");
const { createAppointment } = require("./appointment.controller");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");

const router = express.Router();

router.post("/", verifyToken, requireRole("patient"), createAppointment);

module.exports = router;
