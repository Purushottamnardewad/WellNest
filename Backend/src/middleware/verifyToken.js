const jwt = require("jsonwebtoken");
const { sendError } = require("../utils/response");

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  console.log("[verifyToken] Authorization header:", authHeader ? `${authHeader.substring(0, 30)}...` : "NOT FOUND");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    console.log("[verifyToken] No valid Authorization header");
    return sendError(res, 401, "Access denied. No token provided.");
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("[verifyToken] Token verified. User:", decoded);
    req.user = decoded;
    next();
  } catch (err) {
    console.log("[verifyToken] Token verification failed:", err.message);
    return sendError(res, 401, "Invalid or expired token.");
  }
};

module.exports = verifyToken;
