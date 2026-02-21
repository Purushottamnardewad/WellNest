const { sendError } = require("../utils/response");

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error(err);

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return sendError(res, 422, "Validation failed", messages);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return sendError(res, 409, `${field} already exists`);
  }

  if (err.name === "JsonWebTokenError") return sendError(res, 401, "Invalid token");
  if (err.name === "TokenExpiredError")  return sendError(res, 401, "Token expired");

  return sendError(res, err.statusCode || 500, err.message || "Something went wrong");
};

module.exports = errorHandler;
