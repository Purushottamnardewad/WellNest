const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");

const router = express.Router();

router.get("/profile", verifyToken, requireRole("doctor"), (req, res) => {
  res.json({ message: "Doctor access granted" });
});

module.exports = router;
