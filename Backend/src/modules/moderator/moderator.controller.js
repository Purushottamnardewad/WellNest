const mongoose = require("mongoose");
const User = require("../users/user.model");
const Appointment = require("../appointment/appointment.model");
const Bill = require("../billing/bill.model");
const Activity = require("./activity.model");
const appointmentService = require("../appointment/appointment.service");
const { deleteAccount } = require("../users/account.service");
const email = require("../email/email.service");
const { inClinicOf } = require("../../utils/clinic");
const { record } = require("./activity.service");
const { getReport } = require("./report.service");
const { paginate, toPage, contains, PAGE_SIZE } = require("../../utils/paginate");
const { SLOTS, clinicDay, appointmentDayRange } = require("../../utils/clinicTime");
const { sendSuccess, sendError } = require("../../utils/response");
const { disconnectUser } = require("../../config/socket");

// Aggregations don't turn text into ids the way other queries do
const clinicMatch = (user) => ({ demoId: user.demoId ? new mongoose.Types.ObjectId(user.demoId) : null });

const DOCTOR_FIELDS =
  "name email role specialty licenseNumber approvalStatus approvalReviewedAt isActive createdAt";

const STATUS_FILTERS = {
  // Doctors saved before approval existed have no status in the database yet
  pending: { $nin: ["approved", "rejected"] },
  approved: "approved",
  rejected: "rejected",
};

const getDoctors = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = { role: "doctor", ...inClinicOf(req.user) };

    if (status !== undefined) {
      if (!Object.hasOwn(STATUS_FILTERS, String(status))) {
        return sendError(res, 400, "Status must be pending, approved or rejected");
      }
      query.approvalStatus = STATUS_FILTERS[status];
    }

    const doctors = await User.find(query).select(DOCTOR_FIELDS).sort({ createdAt: -1 });
    return sendSuccess(res, 200, "Doctors fetched successfully", doctors);
  } catch (err) {
    return next(err);
  }
};

const setDoctorApproval = async (req, res, next) => {
  try {
    const { status } = req.body;
    const doctor = await User.findOne({ _id: req.params.id, role: "doctor", ...inClinicOf(req.user) }).select(DOCTOR_FIELDS);
    if (!doctor) {
      return sendError(res, 404, "Doctor not found");
    }
    if (doctor.approvalStatus === status) {
      return sendError(res, 409, `${doctor.name} is already ${status}`);
    }

    doctor.approvalStatus = status;
    doctor.approvalReviewedBy = req.user.id;
    doctor.approvalReviewedAt = new Date();
    await doctor.save();

    if (status === "rejected") disconnectUser(doctor._id);
    // They can't log in to find out, so this is the only way they hear about it
    email.sendLater(status === "approved" ? "doctorApproved" : "doctorRejected", doctor);
    await record(
      req.user,
      `doctor_${status}`,
      `${status === "approved" ? "Approved" : "Rejected"} ${doctor.name} (license ${doctor.licenseNumber || "not provided"})`,
      doctor._id
    );

    return sendSuccess(res, 200, `Doctor ${status}`, doctor);
  } catch (err) {
    return next(err);
  }
};

const statusOf = (user) => {
  if (!user.isActive) return "suspended";
  return user.approvalStatus === "approved" ? "active" : user.approvalStatus;
};

const presentUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone ?? null,
  role: user.role,
  specialty: user.specialty ?? null,
  status: statusOf(user),
  createdAt: user.createdAt,
});

const getUsers = async (req, res, next) => {
  try {
    const { role, status, search, page } = req.query;
    const query = { role, ...inClinicOf(req.user) };

    if (status === "suspended") {
      query.isActive = false;
    } else if (status) {
      query.isActive = { $ne: false };
      if (role === "doctor") {
        query.approvalStatus = STATUS_FILTERS[status === "active" ? "approved" : status];
      } else if (status !== "active") {
        // Only doctors wait for approval
        return sendSuccess(res, 200, "Users fetched successfully", toPage([], 0, 1));
      }
    }
    if (search) query.$or = [{ name: contains(search) }, { email: contains(search) }];

    const data = await paginate(User, query, { page });
    return sendSuccess(res, 200, "Users fetched successfully", { ...data, items: data.items.map(presentUser) });
  } catch (err) {
    return next(err);
  }
};

// Moderators are managed outside the website, so they can't lock each other out
const findManagedUser = (req) =>
  User.findOne({ _id: req.params.id, role: { $in: ["patient", "doctor"] }, ...inClinicOf(req.user) });

const setUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const user = await findManagedUser(req);
    if (!user) {
      return sendError(res, 404, "User not found");
    }
    if (user.isActive === isActive) {
      return sendError(res, 409, `${user.name} is already ${isActive ? "active" : "suspended"}`);
    }

    user.isActive = isActive;
    await user.save();

    if (!isActive) disconnectUser(user._id);
    await record(
      req.user,
      isActive ? "user_reactivated" : "user_suspended",
      `${isActive ? "Reactivated" : "Suspended"} ${user.role} ${user.name} (${user.email})`,
      user._id
    );

    // Suspending doesn't cancel anything, so say what is left to sort out
    const upcomingAppointments = await Appointment.countDocuments({
      [user.role === "doctor" ? "doctorId" : "patientId"]: user._id,
      status: { $in: ["pending", "approved"] },
      date: { $gte: appointmentDayRange(clinicDay()).$gte },
    });
    return sendSuccess(res, 200, `User ${isActive ? "reactivated" : "suspended"}`, {
      ...presentUser(user),
      upcomingAppointments,
    });
  } catch (err) {
    return next(err);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await findManagedUser(req);
    const result = user && (await deleteAccount(user));
    if (!result) {
      return sendError(res, 404, "User not found");
    }

    disconnectUser(user._id);
    await record(req.user, "user_deleted", `Deleted ${user.role} ${user.name} (${user.email})`, user._id);
    return sendSuccess(res, 200, "User deleted", result);
  } catch (err) {
    return next(err);
  }
};

const getAppointments = async (req, res, next) => {
  try {
    const { status, doctorId, from, to, search, page } = req.query;
    const query = clinicMatch(req.user);
    if (status) query.status = status;
    if (doctorId) query.doctorId = new mongoose.Types.ObjectId(doctorId);
    if (from || to) {
      query.date = {
        ...(from && { $gte: appointmentDayRange(from).$gte }),
        ...(to && { $lt: appointmentDayRange(to).$lt }),
      };
    }
    if (search) {
      const name = contains(search);
      const patients = await User.distinct("_id", { role: "patient", ...inClinicOf(req.user), $or: [{ name }, { email: name }] });
      query.$or = [{ doctorName: name }, { bookedForName: name }, { patientId: { $in: patients } }];
    }

    // What's next comes first when looking ahead, otherwise the latest
    const direction = from && from >= clinicDay() ? 1 : -1;
    const [rows, total] = await Promise.all([
      Appointment.aggregate([
        { $match: query },
        // Times are saved as text, so sort by their place in the day
        { $set: { slot: { $indexOfArray: [SLOTS, "$time"] } } },
        { $sort: { date: direction, slot: direction, _id: 1 } },
        { $skip: (page - 1) * PAGE_SIZE },
        { $limit: PAGE_SIZE },
        // Why someone is seeing a doctor stays between them and the doctor
        { $project: { patientId: 1, bookedForName: 1, doctorName: 1, specialty: 1, type: 1, date: 1, time: 1, status: 1, cancelReason: 1 } },
      ]),
      Appointment.countDocuments(query),
    ]);
    await User.populate(rows, { path: "patientId", select: "name email" });

    const items = rows.map(({ _id, patientId: account, bookedForName, ...row }) => ({
      id: _id,
      patientName: bookedForName || account?.name || "Unknown patient",
      accountName: account?.name ?? null,
      accountEmail: account?.email ?? null,
      ...row,
    }));
    return sendSuccess(res, 200, "Appointments fetched successfully", toPage(items, total, page));
  } catch (err) {
    return next(err);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const { appointment, summary } = await appointmentService.cancelByModerator(req.params.id, req.user, req.body.reason);
    await record(req.user, "appointment_cancelled", `Cancelled ${summary}. Reason: ${req.body.reason}`, appointment._id);
    return sendSuccess(res, 200, "Appointment cancelled", { id: appointment._id, status: appointment.status });
  } catch (err) {
    return next(err);
  }
};

const getBills = async (req, res, next) => {
  try {
    const { status, search, page } = req.query;
    const query = inClinicOf(req.user);
    if (status) query.status = status;
    if (search) {
      const name = contains(search);
      query.$or = [{ patientName: name }, { doctorName: name }, { paymentId: search }];
    }

    const [data, totals] = await Promise.all([
      // What was billed for is medical detail, so it isn't included
      paginate(Bill, query, {
        page,
        select: "patientName doctorName totalAmount status paymentId paidAt billedAt createdAt",
      }),
      Bill.aggregate([{ $match: clinicMatch(req.user) }, { $group: { _id: "$status", amount: { $sum: "$totalAmount" }, count: { $sum: 1 } } }]),
    ]);
    const totalFor = (key) => {
      const { amount = 0, count = 0 } = totals.find((row) => row._id === key) ?? {};
      return { amount, count };
    };

    return sendSuccess(res, 200, "Bills fetched successfully", {
      ...data,
      totals: { paid: totalFor("paid"), unpaid: totalFor("unpaid") },
    });
  } catch (err) {
    return next(err);
  }
};

const getActivity = async (req, res, next) => {
  try {
    const { action, moderatorId, page } = req.query;
    const [data, moderators] = await Promise.all([
      paginate(Activity, { ...inClinicOf(req.user), ...(action && { action }), ...(moderatorId && { moderatorId }) }, { page }),
      User.find({ role: "moderator", ...inClinicOf(req.user) }).select("name").sort({ name: 1 }),
    ]);
    return sendSuccess(res, 200, "Activity fetched successfully", {
      ...data,
      moderators: moderators.map(({ _id, name }) => ({ id: _id, name })),
    });
  } catch (err) {
    return next(err);
  }
};

const getReports = async (req, res, next) => {
  try {
    return sendSuccess(res, 200, "Report fetched successfully", await getReport(req.query.days, clinicMatch(req.user)));
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDoctors,
  setDoctorApproval,
  getUsers,
  setUserStatus,
  deleteUser,
  getAppointments,
  cancelAppointment,
  getBills,
  getActivity,
  getReports,
};
