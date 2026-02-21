const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");

const router = express.Router();

router.get("/profile", verifyToken, requireRole("patient"), (req, res) => {
  res.json({ message: "Patient access granted" });
});

module.exports = router;
