const express = require("express");
const { register, login, getCurrentUser } = require("./auth.controller");
const verifyToken = require("../../middleware/verifyToken");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", verifyToken, getCurrentUser);

module.exports = router;
