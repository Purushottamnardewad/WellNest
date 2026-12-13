const express = require("express");
const { register, login, getCurrentUser } = require("./auth.controller");
const { registerSchema, loginSchema } = require("./auth.validation");
const verifyToken = require("../../middleware/verifyToken");
const validate = require("../../middleware/validate");
const { loginLimiter, authIpLimiter, registerLimiter } = require("../../middleware/rateLimit");

const router = express.Router();

router.post("/register", registerLimiter, validate(registerSchema), register);
router.post("/login", authIpLimiter, loginLimiter, validate(loginSchema), login);
router.get("/me", verifyToken, getCurrentUser);

module.exports = router;
