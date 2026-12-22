const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const { createOrderSchema, verifyPaymentSchema } = require("./payments.validation");
const { createOrder, verifyPayment, webhook } = require("./payments.controller");

const router = express.Router();

router.post("/create-order", verifyToken, requireRole("patient"), validate(createOrderSchema), createOrder);
router.post("/verify", verifyToken, requireRole("patient"), validate(verifyPaymentSchema), verifyPayment);
// No login: Razorpay proves who it is with a signature, see app.js for the raw body
router.post("/webhook", webhook);

module.exports = router;
