const express = require("express");
const cors = require("cors");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);

    if (
      origin.startsWith("http://localhost:") ||
      origin.startsWith("http://127.0.0.1:")
    ) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "WellNest API is running",
    env: process.env.NODE_ENV,
  });
});

app.use("/api/auth",         require("./modules/auth/auth.routes"));
app.use("/api/appointments", require("./modules/appointment/appointment.routes"));
app.use("/api/patient",      require("./modules/patient/patient.routes"));
app.use("/api/doctor",       require("./modules/doctor/doctor.routes"));
app.use("/api/moderator",    require("./modules/moderator/moderator.routes"));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

module.exports = app;