const bcrypt = require("bcryptjs");
const User = require("../users/user.model");
const { generateToken } = require("../../utils/jwt");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");

// Compared against when the email is unknown, so timing doesn't reveal it.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", 10);

const notifyModeratorsOfDoctor = async (doctor) => {
  const moderators = await User.find({ role: "moderator", demoId: null }).select("_id");
  await Promise.all(
    moderators.map((moderator) =>
      notificationService.notifyUser({
        userId: moderator._id,
        title: "Doctor Awaiting Approval",
        message: `${doctor.name} (${doctor.specialty}) has registered and needs approval.`,
        type: "system",
        entityType: "user",
        entityId: doctor._id,
        actionUrl: "/moderator/approvals",
        priority: "high",
      })
    )
  );
};

const register = async (req, res, next) => {
  try {
    const { password, ...details } = req.body;

    const existing = await User.findOne({ email: details.email });
    if (existing) {
      return sendError(res, 409, "An account with this email already exists");
    }

    const user = await User.create({
      ...details,
      password: await bcrypt.hash(password, 10),
    });

    if (user.role === "doctor") {
      // The account exists either way, so a failed notice must not fail signup
      notifyModeratorsOfDoctor(user).catch((err) =>
        console.error("Could not notify moderators:", err.message)
      );
      return sendSuccess(res, 201, "Registration received. A moderator will review your account.", {
        approvalStatus: user.approvalStatus,
      });
    }

    return sendSuccess(res, 201, "User registered successfully", {
      approvalStatus: user.approvalStatus,
    });
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    const isMatch = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
    if (!user || !isMatch) {
      return sendError(res, 401, "Invalid email or password");
    }

    const problem = user.accessProblem();
    if (problem) {
      return sendError(res, 403, problem);
    }

    const token = generateToken({ id: user._id, role: user.role });

    return sendSuccess(res, 200, "Login successful", {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
};

const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    return sendSuccess(res, 200, "User fetched successfully", {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isDemo: Boolean(user.demoId),
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { register, login, getCurrentUser };
