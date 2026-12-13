const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const { createBill, getBills } = require("./billing.controller");
const { createBillSchema } = require("./billing.validation");

const router = express.Router();

router.use(verifyToken);

// Bills only become paid through a verified Razorpay payment (see payments).
router.get("/", requireRole(["doctor", "patient"]), getBills);
router.post("/", requireRole("doctor"), validate(createBillSchema), createBill);

module.exports = router;
