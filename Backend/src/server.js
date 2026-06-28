require("dotenv").config();

const app       = require("./app");
const connectDB = require("./config/db");
const { Server } = require("socket.io");
const leaveController = require("./modules/leave/leave.controller");

const PORT = process.env.PORT || 5000;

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

  // Pass Socket.io instance to leave controller for real-time events
  leaveController.setIO(io);
  console.log("[server.js] Socket.io instance passed to leave controller");

  io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });

  const shutdown = (signal) => {
    console.log(`${signal} — closing server`);
    server.close(() => process.exit(0));
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT",  () => shutdown("SIGINT"));
};

start();
