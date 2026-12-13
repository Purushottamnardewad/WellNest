const { sendError } = require("../utils/response");

const requireRole = (allowedRoles) => {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, "Access denied. No user found.");
    }

    if (!roles.includes(req.user.role)) {
      return sendError(res, 403, "You don't have permission to do this.");
    }

    return next();
  };
};

module.exports = requireRole;
