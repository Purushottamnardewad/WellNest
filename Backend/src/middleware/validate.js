const { sendError } = require("../utils/response");

/**
 * Validates req.body and replaces it with the parsed result, so controllers
 * only ever see fields the schema allows.
 */
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});

  if (!result.success) {
    const errors = {};
    for (const issue of result.error.issues) {
      const field = issue.path.join(".") || "body";
      errors[field] ??= issue.message;
    }
    return sendError(res, 422, Object.values(errors)[0], errors);
  }

  req.body = result.data;
  return next();
};

module.exports = validate;
