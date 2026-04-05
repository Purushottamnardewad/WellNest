const Leave = require("./leave.model");
const { sendSuccess, sendError } = require("../../utils/response");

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
    console.log("[createLeaveRequest] Request received");
    console.log("[createLeaveRequest] Body:", req.body);
    console.log("[createLeaveRequest] User from req.user:", req.user);
    
    const { doctorId, doctorName, startDate, endDate, reason } = req.body;
    
    if (!doctorId || !doctorName || !startDate || !endDate || !reason) {
      console.log("[createLeaveRequest] Missing required fields");
      return sendError(res, 400, "Missing required fields");
    }
    
    const leave = await Leave.create({ doctorId, doctorName, startDate, endDate, reason });
    console.log("[createLeaveRequest] Leave created:", leave);
    
    // Emit socket event for real-time update
    if (io) {
      io.emit("leave:new", leave);
      console.log("[createLeaveRequest] Socket event 'leave:new' emitted");
    }
    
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
    
    console.log("[updateLeaveStatus] Updating leave:", id);
    console.log("[updateLeaveStatus] Status:", status);
    console.log("[updateLeaveStatus] Rejection reason:", rejectionReason);
    
    const updateData = { status };
    if (status === "Rejected" && rejectionReason) {
      updateData.rejectionReason = rejectionReason;
    }
    
    const leave = await Leave.findByIdAndUpdate(id, updateData, { new: true });
    if (!leave) {
      return sendError(res, 404, "Leave request not found");
    }
    
    console.log("[updateLeaveStatus] Leave updated:", leave);
    
    // Emit socket event for real-time update
    if (io) {
      io.emit("leave:update", leave);
      console.log("[updateLeaveStatus] Socket event 'leave:update' emitted");
    }
    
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