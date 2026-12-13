require("dotenv").config();

const checkEnv = require("./config/env");

try {
  checkEnv();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const app = require("./app");
const connectDB = require("./config/db");
const { initSocket } = require("./config/socket");
const { startVisitReminders } = require("./modules/appointment/appointment.reminders");
const { startDemoCleanup } = require("./modules/demo/demo.service");
const reminderService = require("./modules/reminder/reminder.service");

const PORT = process.env.PORT || 5002;

const start = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
  });

  initSocket(server);
  reminderService.startCron();
  startVisitReminders();
  startDemoCleanup();

  const shutdown = (signal) => {
    console.log(`${signal} — closing server`);
    server.close(() => process.exit(0));
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

start();
