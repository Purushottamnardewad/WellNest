const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const { createBill, getBills, markBillAsPaid } = require("./billing.controller");

const router = express.Router();

router.get("/", verifyToken, getBills);
router.post("/", verifyToken, createBill);
router.patch("/:id/pay", verifyToken, requireRole("patient"), markBillAsPaid);

module.exports = router;
