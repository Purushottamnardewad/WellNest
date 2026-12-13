const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../users/user.model");
const email = require("../email/email.service");
const { disconnectUser } = require("../../config/socket");
const { sendSuccess, sendError } = require("../../utils/response");

const RESET_MINUTES = 30;

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const sendResetLink = async (address) => {
  const token = crypto.randomBytes(32).toString("base64url");
  const user = await User.findOneAndUpdate(
    { email: address, isActive: { $ne: false } },
    { $set: { resetTokenHash: hashToken(token), resetTokenExpires: new Date(Date.now() + RESET_MINUTES * 60000) } }
  );
  if (user) await email.send("passwordReset", user, { token, minutes: RESET_MINUTES });
};

const forgotPassword = (req, res) => {
  // Not awaited, and the same answer every time: neither the words nor the
  // time taken show whether the address has an account
  sendResetLink(req.body.email).catch((err) => console.error("Could not send reset link:", err.message));
  return sendSuccess(res, 200, "If that email has an account, we've sent a link to reset the password.");
};

// Everything that has to happen when a password changes, however it changed
const newPassword = async (password) => ({
  $set: { password: await bcrypt.hash(password, 10), passwordChangedAt: new Date() },
  $unset: { resetTokenHash: 1, resetTokenExpires: 1 },
});
const afterChange = (user) => {
  disconnectUser(user._id);
  email.sendLater("passwordChanged", user);
};

const resetPassword = async (req, res, next) => {
  try {
    // Finding and clearing the token in one step means it only works once
    const user = await User.findOneAndUpdate(
      { resetTokenHash: hashToken(req.body.token), resetTokenExpires: { $gt: new Date() } },
      await newPassword(req.body.password)
    );
    if (!user) {
      return sendError(res, 400, "This link has expired or was already used. Please ask for a new one.");
    }

    afterChange(user);
    return sendSuccess(res, 200, "Password changed. You can log in now.");
  } catch (err) {
    return next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    if (req.user.demoId) {
      return sendError(res, 403, "Demo accounts don't have a password to change");
    }

    const user = await User.findById(req.user.id).select("+password");
    if (!(await bcrypt.compare(req.body.currentPassword, user.password))) {
      return sendError(res, 400, "Your current password isn't right");
    }

    await User.updateOne({ _id: user._id }, await newPassword(req.body.password));
    afterChange(user);
    return sendSuccess(res, 200, "Password changed. Please log in again.");
  } catch (err) {
    return next(err);
  }
};

module.exports = { forgotPassword, resetPassword, changePassword };
