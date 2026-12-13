const configuredOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Any localhost port is fine while developing, never in production.
const devOrigins =
  process.env.NODE_ENV === "production"
    ? []
    : [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/];

// Shared by Express and Socket.IO so both follow the same rules.
module.exports = {
  origin: [...configuredOrigins, ...devOrigins],
  credentials: true,
};
