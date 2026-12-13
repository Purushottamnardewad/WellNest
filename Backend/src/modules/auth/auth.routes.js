const express = require("express");
const { register, login, getCurrentUser } = require("./auth.controller");
const { forgotPassword, resetPassword, changePassword } = require("./password.controller");
const {
  registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema,
} = require("./auth.validation");
const verifyToken = require("../../middleware/verifyToken");
const validate = require("../../middleware/validate");
const {
  loginLimiter, authIpLimiter, registerLimiter, resetEmailLimiter, resetIpLimiter, changePasswordLimiter,
} = require("../../middleware/rateLimit");

const router = express.Router();

router.post("/register", registerLimiter, validate(registerSchema), register);
router.post("/login", authIpLimiter, loginLimiter, validate(loginSchema), login);
router.post("/forgot-password", resetIpLimiter, validate(forgotPasswordSchema), resetEmailLimiter, forgotPassword);
router.post("/reset-password", authIpLimiter, validate(resetPasswordSchema), resetPassword);
router.put("/password", verifyToken, changePasswordLimiter, validate(changePasswordSchema), changePassword);
router.get("/me", verifyToken, getCurrentUser);

module.exports = router;
