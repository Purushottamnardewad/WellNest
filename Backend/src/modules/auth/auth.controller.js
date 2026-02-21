const bcrypt = require("bcryptjs");
const User = require("../users/user.model");
const { sendSuccess, sendError } = require("../../utils/response");

const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return sendError(res, 409, "An account with this email already exists");
    }

    const hashed = await bcrypt.hash(password, 10);

    await User.create({ name, email, password: hashed, role });

    return sendSuccess(res, 201, "User registered successfully");
  } catch (err) {
    next(err);
  }
};

module.exports = { register };
