const Leave = require("./leave.model");
const User = require("../users/user.model");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");

// Store reference to io for emitting events
let io = null;

const setIO = (ioInstance) => {
  io = ioInstance;
};

const getLeaveRequests = async (req, res, next) => {
  try {
    const { doctorId } = req.query;
    let query = {};
    if (doctorId) {
      query.doctorId = doctorId;
    }
    const leaves = await Leave.find(query).sort({ createdAt: -1 });
    return sendSuccess(res, 200, "Leave requests fetched successfully", leaves);
  } catch (err) {
    next(err);
  }
};

const createLeaveRequest = async (req, res, next) => {
  try {
    
    const { doctorId, doctorName, startDate, endDate, reason } = req.body;
    
    if (!doctorId || !doctorName || !startDate || !endDate || !reason) {
      return sendError(res, 400, "Missing required fields");
    }
    
    const leave = await Leave.create({ doctorId, doctorName, startDate, endDate, reason });
    
    // Emit socket event for real-time update
    if (io) {
      io.emit("leave:new", leave);
    }

    // Notify all moderators
    const moderators = await User.find({ role: "moderator" }).select("_id");
    moderators.forEach(mod => {
      notificationService.notifyUser({
        userId: mod._id,
        title: "New Leave Request",
        message: `Dr. ${doctorName} has submitted a new leave request.`,
        type: "leave",
        entityType: "leave",
        entityId: leave._id,
        actionUrl: "/moderator/leaves",
        priority: "normal"
      });
    });
    
    return sendSuccess(res, 201, "Leave request submitted successfully", leave);
  } catch (err) {
    console.error("[createLeaveRequest] Error:", err);
    next(err);
  }
};

const updateLeaveStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;
    
    
    const updateData = { status };
    if (status === "Rejected" && rejectionReason) {
      updateData.rejectionReason = rejectionReason;
    }
    
    const leave = await Leave.findByIdAndUpdate(id, updateData, { new: true });
    if (!leave) {
      return sendError(res, 404, "Leave request not found");
    }
    
    
    // Emit socket event for real-time update
    if (io) {
      io.emit("leave:update", leave);
    }

    // Notify doctor
    const statusMsg = status === 'Approved' ? 'has been approved' : 'has been rejected';
    notificationService.notifyUser({
      userId: leave.doctorId,
      title: `Leave Request ${status}`,
      message: `Your leave request for ${new Date(leave.startDate).toLocaleDateString()} ${statusMsg}.`,
      type: "leave",
      entityType: "leave",
      entityId: leave._id,
      actionUrl: "/doctor/leave",
      priority: status === 'Approved' ? 'normal' : 'high'
    });
    
    return sendSuccess(res, 200, "Leave status updated successfully", leave);
  } catch (err) {
    console.error("[updateLeaveStatus] Error:", err);
    next(err);
  }
};

module.exports = {
  getLeaveRequests,
  createLeaveRequest,
  updateLeaveStatus,
  setIO,
};