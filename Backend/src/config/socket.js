const { Server } = require("socket.io");
const corsOptions = require("./cors");
const { roleRoom } = require("../utils/clinic");
const { authenticate } = require("../middleware/verifyToken");
const leaveController = require("../modules/leave/leave.controller");
const notificationService = require("../modules/notification/notification.service");

let io = null;

const initSocket = (server) => {
  io = new Server(server, { cors: corsOptions });

  // Only logged-in users may connect.
  io.use(async (socket, next) => {
    try {
      socket.data.user = await authenticate(socket.handshake.auth?.token);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const { id, role } = socket.data.user;

    // Rooms come from the verified token, never from what the client asks for.
    socket.join(id);
    socket.join(roleRoom(role, socket.data.user));
    notificationService.emitUnreadCount(id);
  });

  leaveController.setIO(io);
  notificationService.setIO(io);

  return io;
};

// Drops live connections when an account loses access.
const disconnectUser = (userId) => {
  if (io) io.in(userId.toString()).disconnectSockets(true);
};

module.exports = { initSocket, disconnectUser };
