const express = require("express");
const cors = require("cors");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// ✅ FINAL CORS (clean + stable)
const defaultOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "http://127.0.0.1:5175",
];

const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
    : defaultOrigins,
  credentials: true,
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "WellNest API is running",
    env: process.env.NODE_ENV,
  });
});

// ✅ ROUTES (ALL MERGED)
app.use("/api/auth",         require("./modules/auth/auth.routes"));
app.use("/api/appointments", require("./modules/appointment/appointment.routes"));
app.use("/api/prescriptions", require("./modules/prescription/prescription.routes"));
app.use("/api/billing",      require("./modules/billing/billing.routes"));
app.use("/api/bills",        require("./modules/billing/billing.routes"));
app.use("/api/payments",     require("./modules/payments/payments.routes"));
app.use("/api/patient",      require("./modules/patient/patient.routes"));
app.use("/api/doctor",       require("./modules/doctor/doctor.routes"));
app.use("/api/moderator",    require("./modules/moderator/moderator.routes"));
app.use("/api/leave",        require("./modules/leave/leave.routes"));
app.use("/api/notifications", require("./modules/notification/notification.routes"));
app.use("/api/reminders",    require("./modules/reminder/reminder.routes"));
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

module.exports = app;