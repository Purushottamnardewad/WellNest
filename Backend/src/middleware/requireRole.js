const { sendError } = require("../utils/response");

const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return sendError(res, 403, "Access denied. Insufficient permissions.");
    }
    next();
  };
};

module.exports = requireRole;
