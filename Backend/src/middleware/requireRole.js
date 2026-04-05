const { sendError } = require("../utils/response");

const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    console.log("[requireRole] Checking permissions...");
    console.log("[requireRole] Allowed roles:", allowedRoles);
    console.log("[requireRole] req.user:", req.user);
    
    if (!req.user) {
      console.log("[requireRole] No user found in request");
      return sendError(res, 401, "Access denied. No user found.");
    }

    // Convert single role to array for consistent checking
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    console.log("[requireRole] Roles array:", roles);
    console.log("[requireRole] User role:", req.user.role);

    if (!roles.includes(req.user.role)) {
      console.log("[requireRole] User role not in allowed roles");
      return sendError(res, 403, `Access denied. Insufficient permissions. Required: ${roles.join(', ')}, Got: ${req.user.role}`);
    }
    
    console.log("[requireRole] Permission check passed");
    next();
  };
};

module.exports = requireRole;
