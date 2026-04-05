const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const { createOrder, verifyPayment } = require("./payments.controller");

const router = express.Router();

router.post("/create-order", verifyToken, requireRole("patient"), createOrder);
router.post("/verify", verifyToken, requireRole("patient"), verifyPayment);

module.exports = router;
