const { sendError } = require("../utils/response");

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Bad ids and malformed JSON are the caller's mistake, not a crash
  if (err.name === "CastError") return sendError(res, 400, `Invalid ${err.path === "_id" ? "id" : err.path}`);
  if (err.type === "entity.too.large") return sendError(res, 413, "That is too large. Files can be up to 5 MB.");
  if (err.type === "entity.parse.failed") return sendError(res, 400, "Invalid JSON");

  if (err.name === "ValidationError") {
    const errors = {};
    for (const field in err.errors) {
      errors[field] = err.errors[field].message;
    }
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      errors
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return sendError(res, 409, `${field} already exists`);
  }

  if (err.name === "JsonWebTokenError") return sendError(res, 401, "Invalid token");
  if (err.name === "TokenExpiredError")  return sendError(res, 401, "Token expired");

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) console.error(err);
  const isProduction = process.env.NODE_ENV === "production";
  
  // Hide internal server errors in production
  const message = (isProduction && statusCode === 500) 
    ? "Internal Server Error" 
    : (err.message || "Something went wrong");

  return sendError(res, statusCode, message);
};

module.exports = errorHandler;
