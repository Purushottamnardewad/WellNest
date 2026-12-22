const MIN_SECRET_LENGTH = 32;

// Fail fast on missing or weak configuration instead of running insecurely.
const checkEnv = () => {
  const missing = ["MONGO_URI", "JWT_SECRET"].filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }

  if (process.env.JWT_SECRET.length < MIN_SECRET_LENGTH) {
    const message = `JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters. Generate one with: openssl rand -hex 48`;
    if (process.env.NODE_ENV === "production") throw new Error(message);
    console.warn(message);
  }

  if (process.env.NODE_ENV === "production") {
    const forEmail = ["BREVO_API_KEY", "EMAIL_FROM", "APP_URL"].filter((key) => !process.env[key]);
    if (forEmail.length > 0) console.warn(`Emails won't work until these are set: ${forEmail.join(", ")}`);
    if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
      console.warn("Payments made in a window that closed early won't be recorded until RAZORPAY_WEBHOOK_SECRET is set");
    }
  }
};

module.exports = checkEnv;
