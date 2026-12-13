const Leave = require("./leave.model");
const User = require("../users/user.model");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");
const { formatDay } = require("../../utils/clinicTime");

// Store reference to io for emitting events
let io = null;

const setIO = (ioInstance) => {
  io = ioInstance;
};

const getLeaveRequests = async (req, res, next) => {
  try {
    const query = {};
    if (req.user.role === "doctor") {
      query.doctorId = req.user.id;
    } else if (req.query.doctorId) {
      query.doctorId = String(req.query.doctorId);
    }

    const leaves = await Leave.find(query).sort({ createdAt: -1 });
    return sendSuccess(res, 200, "Leave requests fetched successfully", leaves);
  } catch (err) {
    return next(err);
  }
};

const createLeaveRequest = async (req, res, next) => {
  try {
    const leave = await Leave.create({
      ...req.body,
      doctorId: req.user.id,
      doctorName: req.user.name,
    });

    if (io) io.to("role:moderator").emit("leave:new", leave);

    const moderators = await User.find({ role: "moderator" }).select("_id");
    moderators.forEach((moderator) => {
      notificationService.notifyUser({
        userId: moderator._id,
        title: "New Leave Request",
        message: `Dr. ${leave.doctorName} has submitted a new leave request.`,
        type: "leave",
        entityType: "leave",
        entityId: leave._id,
        actionUrl: "/moderator/leave",
        priority: "normal",
      });
    });

    return sendSuccess(res, 201, "Leave request submitted successfully", leave);
  } catch (err) {
    return next(err);
  }
};

const updateLeaveStatus = async (req, res, next) => {
  try {
    const { status, rejectionReason } = req.body;

    const leave = await Leave.findById(req.params.id);
    if (!leave) {
      return sendError(res, 404, "Leave request not found");
    }

    leave.status = status;
    leave.rejectionReason = status === "Rejected" ? rejectionReason : undefined;
    await leave.save();

    if (io) {
      io.to([leave.doctorId.toString(), "role:moderator"]).emit("leave:update", leave);
    }

    const approved = status === "Approved";
    notificationService.notifyUser({
      userId: leave.doctorId,
      title: `Leave Request ${status}`,
      message: `Your leave request for ${formatDay(leave.startDate)} has been ${approved ? "approved" : "rejected"}.`,
      type: "leave",
      entityType: "leave",
      entityId: leave._id,
      actionUrl: "/doctor/leave",
      priority: approved ? "normal" : "high",
    });

    return sendSuccess(res, 200, "Leave status updated successfully", leave);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getLeaveRequests,
  createLeaveRequest,
  updateLeaveStatus,
  setIO,
};
