const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const { createOrderSchema, verifyPaymentSchema } = require("./payments.validation");
const { createOrder, verifyPayment } = require("./payments.controller");

const router = express.Router();

router.post("/create-order", verifyToken, requireRole("patient"), validate(createOrderSchema), createOrder);
router.post("/verify", verifyToken, requireRole("patient"), validate(verifyPaymentSchema), verifyPayment);

module.exports = router;
