const express = require("express");
const { startDemo } = require("./demo.service");
const { demoLimiter } = require("../../middleware/rateLimit");
const { sendSuccess } = require("../../utils/response");

const router = express.Router();

router.post("/", demoLimiter, async (req, res, next) => {
  try {
    return sendSuccess(res, 201, "Demo ready", await startDemo());
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
