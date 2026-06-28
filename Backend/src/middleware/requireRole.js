const { sendError } = require("../utils/response");

const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    
    if (!req.user) {
      return sendError(res, 401, "Access denied. No user found.");
    }

    // Convert single role to array for consistent checking
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    if (!roles.includes(req.user.role)) {
      return sendError(res, 403, `Access denied. Insufficient permissions. Required: ${roles.join(', ')}, Got: ${req.user.role}`);
    }
    
    next();
  };
};

module.exports = requireRole;
