const Leave = require("./leave.model");
const User = require("../users/user.model");
const Appointment = require("../appointment/appointment.model");
const { inClinicOf, roleRoom } = require("../../utils/clinic");
const { record } = require("../moderator/activity.service");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");
const { formatDay, appointmentDayRange } = require("../../utils/clinicTime");

// Store reference to io for emitting events
let io = null;

const setIO = (ioInstance) => {
  io = ioInstance;
};

// Approving leave doesn't cancel visits already booked, so the moderator is told
const countBooked = ({ doctorId, startDate, endDate }) =>
  Appointment.countDocuments({
    doctorId,
    status: { $in: ["pending", "approved"] },
    date: { $gte: appointmentDayRange(startDate).$gte, $lt: appointmentDayRange(endDate).$lt },
  });

const withBooked = async (leave) => ({ ...leave.toObject(), bookedAppointments: await countBooked(leave) });

const getLeaveRequests = async (req, res, next) => {
  try {
    const query = inClinicOf(req.user);
    if (req.user.role === "doctor") {
      query.doctorId = req.user.id;
    } else if (req.query.doctorId) {
      query.doctorId = String(req.query.doctorId);
    }

    const leaves = await Leave.find(query).sort({ createdAt: -1 });
    return sendSuccess(
      res,
      200,
      "Leave requests fetched successfully",
      req.user.role === "moderator" ? await Promise.all(leaves.map(withBooked)) : leaves
    );
  } catch (err) {
    return next(err);
  }
};

const createLeaveRequest = async (req, res, next) => {
  try {
    const leave = await Leave.create({
      ...req.body,
      demoId: req.user.demoId,
      doctorId: req.user.id,
      doctorName: req.user.name,
    });

    if (io) io.to(roleRoom("moderator", req.user)).emit("leave:new", leave);

    const moderators = await User.find({ role: "moderator", ...inClinicOf(req.user) }).select("_id");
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

    // Only while it is pending, so two moderators can't decide differently
    const leave = await Leave.findOneAndUpdate(
      { _id: req.params.id, status: "Pending", ...inClinicOf(req.user) },
      { $set: { status, ...(status === "Rejected" && { rejectionReason }) } },
      { returnDocument: "after" }
    );
    if (!leave) {
      const decided = await Leave.findOne({ _id: req.params.id, ...inClinicOf(req.user) });
      return decided
        ? sendError(res, 409, `This request was already ${decided.status.toLowerCase()}`)
        : sendError(res, 404, "Leave request not found");
    }

    if (io) {
      io.to([leave.doctorId.toString(), roleRoom("moderator", req.user)]).emit("leave:update", leave);
    }

    const approved = status === "Approved";
    const days = leave.startDate === leave.endDate
      ? formatDay(leave.startDate)
      : `${formatDay(leave.startDate)} to ${formatDay(leave.endDate)}`;
    await record(
      req.user,
      approved ? "leave_approved" : "leave_rejected",
      `${status} leave for Dr. ${leave.doctorName}, ${days}${approved || !rejectionReason ? "" : `. Reason: ${rejectionReason}`}`,
      leave._id
    );
    notificationService.notifyUser({
      userId: leave.doctorId,
      title: `Leave Request ${status}`,
      message: `Your leave request for ${days} has been ${approved ? "approved" : "rejected"}.${approved || !rejectionReason ? "" : ` Reason: ${rejectionReason}`}`,
      type: "leave",
      entityType: "leave",
      entityId: leave._id,
      actionUrl: "/doctor/leave",
      priority: approved ? "normal" : "high",
    });

    return sendSuccess(res, 200, "Leave status updated successfully", await withBooked(leave));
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
