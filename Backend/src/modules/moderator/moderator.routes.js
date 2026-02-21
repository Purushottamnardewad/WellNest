const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");

const router = express.Router();

router.get("/profile", verifyToken, requireRole("moderator"), (req, res) => {
  res.json({ message: "Moderator access granted" });
});

module.exports = router;
