const jwt = require("jsonwebtoken");
const User = require("../modules/users/user.model");
const { sendError } = require("../utils/response");

/**
 * Resolves a token to an account that is allowed in right now.
 * The database is checked on every call so suspending or rejecting an account
 * takes effect immediately, not when its token expires.
 */
const authenticate = async (token) => {
  const { id, iat } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });

  const user = await User.findById(id);
  if (!user || user.accessProblem()) {
    throw new jwt.JsonWebTokenError("Account has no access");
  }
  // iat is in whole seconds
  if (user.passwordChangedAt && iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    throw new jwt.JsonWebTokenError("Password changed since");
  }

  return { id: user._id.toString(), role: user.role, name: user.name, demoId: user.demoId?.toString() ?? null };
};

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendError(res, 401, "Access denied. No token provided.");
  }

  try {
    req.user = await authenticate(authHeader.split(" ")[1]);
  } catch (err) {
    // TokenExpiredError and NotBeforeError extend JsonWebTokenError
    if (err instanceof jwt.JsonWebTokenError) {
      return sendError(res, 401, "Invalid or expired token.");
    }
    return next(err);
  }

  return next();
};

module.exports = verifyToken;
module.exports.authenticate = authenticate;
