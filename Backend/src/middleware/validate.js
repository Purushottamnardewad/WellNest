const { sendError } = require("../utils/response");

/**
 * Validates part of the request and replaces it with the parsed result, so
 * controllers only ever see fields the schema allows.
 */
const check = (part) => (schema) => (req, res, next) => {
  const result = schema.safeParse(req[part] ?? {});

  if (!result.success) {
    const errors = {};
    for (const issue of result.error.issues) {
      const field = issue.path.join(".") || part;
      errors[field] ??= issue.message;
    }
    return sendError(res, 422, Object.values(errors)[0], errors);
  }

  req[part] = result.data;
  return next();
};

module.exports = check("body");
module.exports.query = check("query");
