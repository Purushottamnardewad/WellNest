const User = require("../users/user.model");
const { sendSuccess } = require("../../utils/response");
const doctorService = require("./doctor.service");

const getAllDoctors = async (req, res, next) => {
  try {
    const doctors = await User.find({ role: "doctor" }).select("_id name email");
    return sendSuccess(res, 200, "Doctors fetched successfully", doctors);
  } catch (err) {
    next(err);
  }
};

const getAllPatients = async (req, res, next) => {
  try {
    const patients = await User.find({ role: "patient" }).select("_id name email");
    return sendSuccess(res, 200, "Patients fetched successfully", patients);
  } catch (err) {
    next(err);
  }
};

const getDoctorProfile = async (req, res, next) => {
  try {
    const data = await doctorService.getDoctorProfile(req.user.id);
    return sendSuccess(res, 200, "Doctor profile fetched successfully", data);
  } catch (err) {
    next(err);
  }
};

const getDoctorStats = async (req, res, next) => {
  try {
    const data = await doctorService.getDoctorStats(req.user.id);
    return sendSuccess(res, 200, "Doctor stats fetched successfully", data);
  } catch (err) {
    next(err);
  }
};

const getDoctorQueue = async (req, res, next) => {
  try {
    const data = await doctorService.getDoctorQueue(req.user.id);
    return sendSuccess(res, 200, "Doctor queue fetched successfully", data);
  } catch (err) {
    next(err);
  }
};

const getDoctorEarnings = async (req, res, next) => {
  try {
    const data = await doctorService.getDoctorEarnings(req.user.id);
    return sendSuccess(res, 200, "Doctor earnings fetched successfully", data);
  } catch (err) {
    next(err);
  }
};

const getDoctorReviews = async (req, res, next) => {
  try {
    const data = await doctorService.getDoctorReviews(req.user.id);
    return sendSuccess(res, 200, "Doctor reviews fetched successfully", data);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllDoctors,
  getAllPatients,
  getDoctorProfile,
  getDoctorStats,
  getDoctorQueue,
  getDoctorEarnings,
  getDoctorReviews,
};
