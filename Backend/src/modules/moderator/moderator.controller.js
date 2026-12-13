const User = require("../users/user.model");
const { sendSuccess, sendError } = require("../../utils/response");
const { disconnectUser } = require("../../config/socket");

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
    const query = { role: "doctor" };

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
    const doctor = await User.findOne({ _id: req.params.id, role: "doctor" }).select(DOCTOR_FIELDS);
    if (!doctor) {
      return sendError(res, 404, "Doctor not found");
    }

    doctor.approvalStatus = req.body.status;
    doctor.approvalReviewedBy = req.user.id;
    doctor.approvalReviewedAt = new Date();
    await doctor.save();

    if (doctor.approvalStatus === "rejected") disconnectUser(doctor._id);

    return sendSuccess(res, 200, `Doctor ${doctor.approvalStatus}`, doctor);
  } catch (err) {
    return next(err);
  }
};

module.exports = { getDoctors, setDoctorApproval };
