const User = require("../users/user.model");
const { sendSuccess } = require("../../utils/response");
const doctorService = require("./doctor.service");

const getAllDoctors = async (req, res, next) => {
  try {
    const doctors = await User.find({
      role: "doctor",
      approvalStatus: "approved",
      isActive: { $ne: false },
    }).select("_id name specialty");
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

const getPatientDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const patient = await User.findOne({ _id: id, role: "patient" }).select("-__v");
    
    if (!patient) {
      return res.status(404).json({ success: false, message: "Patient not found" });
    }
    
    // In a real system, we'd fetch medical history and documents from their respective collections.
    // For now, we mock history and documents if they are not in the schema.
    const patientDetails = {
      id: patient._id,
      name: patient.name,
      initials: patient.name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0,2) || "U",
      age: patient.age || "N/A",
      gender: patient.gender || "N/A",
      phone: patient.phone || "N/A",
      email: patient.email || "N/A",
      history: patient.history || [], 
      documents: patient.documents || []
    };
    
    return sendSuccess(res, 200, "Patient details fetched successfully", patientDetails);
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
  getPatientDetails,
};
