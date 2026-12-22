const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./docs/openapi");
const corsOptions = require("./config/cors");
const errorHandler = require("./middleware/errorHandler");
const { apiLimiter } = require("./middleware/rateLimit");

const app = express();

// Render puts one proxy in front of the app; needed for real client IPs.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(helmet());
app.use(cors(corsOptions));

app.get("/health", (req, res) => {
  res.json({ success: true, message: "WellNest API is running" });
});

app.get("/api/docs.json", (req, res) => res.json(openapi));
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: "WellNest API" }));

app.use("/api", apiLimiter);
// Razorpay signs the raw bytes, so keep them. JSON parsing then skips this route.
app.use("/api/payments/webhook", express.raw({ type: () => true, limit: "100kb" }));
app.use(express.json({ limit: "100kb" }));

app.use("/api/auth",          require("./modules/auth/auth.routes"));
app.use("/api/appointments",  require("./modules/appointment/appointment.routes"));
app.use("/api/prescriptions", require("./modules/prescription/prescription.routes"));
app.use("/api/billing",       require("./modules/billing/billing.routes"));
app.use("/api/bills",         require("./modules/billing/billing.routes"));
app.use("/api/payments",      require("./modules/payments/payments.routes"));
app.use("/api/patient",       require("./modules/patient/patient.routes"));
app.use("/api/doctor",        require("./modules/doctor/doctor.routes"));
app.use("/api/moderator",     require("./modules/moderator/moderator.routes"));
app.use("/api/leave",         require("./modules/leave/leave.routes"));
app.use("/api/notifications", require("./modules/notification/notification.routes"));
app.use("/api/reminders",     require("./modules/reminder/reminder.routes"));
app.use("/api/profile",       require("./modules/profile/profile.routes"));
app.use("/api/family",        require("./modules/family/family.routes"));
app.use("/api/records",       require("./modules/records/records.routes"));
app.use("/api/demo",          require("./modules/demo/demo.routes"));
app.use("/api/reviews",       require("./modules/reviews/review.routes"));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

module.exports = app;
