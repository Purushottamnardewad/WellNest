require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const { Server } = require("socket.io");
const leaveController = require("./modules/leave/leave.controller");
const notificationService = require("./modules/notification/notification.service");
const reminderService = require("./modules/reminder/reminder.service");

const PORT = process.env.PORT || 5002;

const start = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
  });

  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
    : [];

  const io = new Server(server, {
    cors: {
      origin: [...allowedOrigins, /^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/],
      credentials: true,
    },
  });

  // Pass Socket.io instance to controllers/services for real-time events
  leaveController.setIO(io);
  notificationService.setIO(io);
  console.log("[server.js] Socket.io instance passed to modules");

  reminderService.startCron();

  io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    // Join personal room for user-specific events
    socket.on("join", (userId) => {
      if (userId) {
        socket.join(userId.toString());
        console.log(`User ${userId} joined their personal room`);
        // Immediately push the unread count when they connect
        notificationService.emitUnreadCount(userId);
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });

  const shutdown = (signal) => {
    console.log(`${signal} — closing server`);
    server.close(() => process.exit(0));
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

start();
