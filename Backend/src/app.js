const express = require("express");
const cors = require("cors");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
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

app.use("/api/auth", require("./modules/auth/auth.routes"));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

module.exports = app;