const { rateLimit, ipKeyGenerator } = require("express-rate-limit");

const MINUTE = 60 * 1000;

const limiter = (options) =>
  rateLimit({
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Too many attempts. Please try again later." },
    ...options,
  });

// Generous: dashboards poll every few seconds and people share networks.
const apiLimiter = limiter({ windowMs: 15 * MINUTE, limit: 3000 });

// Stops password guessing against one account. Successful logins don't count.
const loginLimiter = limiter({
  windowMs: 15 * MINUTE,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip)}:${String(req.body?.email || "").trim().toLowerCase()}`,
});

// Stops one address from trying many accounts, or mass-creating them.
const authIpLimiter = limiter({
  windowMs: 15 * MINUTE,
  limit: 60,
  skipSuccessfulRequests: true,
});
const registerLimiter = limiter({ windowMs: 60 * MINUTE, limit: 20 });

// Keeps someone else's inbox from being flooded with reset emails.
const resetEmailLimiter = limiter({ windowMs: 60 * MINUTE, limit: 5, keyGenerator: (req) => req.body.email });
const resetIpLimiter = limiter({ windowMs: 60 * MINUTE, limit: 30 });

// Each demo is about 200 saved items, so nobody gets to make them by the thousand.
const demoLimiter = limiter({
  windowMs: 60 * MINUTE,
  limit: 10,
  message: { success: false, message: "That's a lot of demos. Please try again in an hour." },
});

// A borrowed, logged-in device shouldn't be a way to guess the password.
const changePasswordLimiter = limiter({
  windowMs: 15 * MINUTE,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => req.user.id,
});

module.exports = {
  apiLimiter, loginLimiter, authIpLimiter, registerLimiter, resetEmailLimiter, resetIpLimiter, changePasswordLimiter,
  demoLimiter,
};
