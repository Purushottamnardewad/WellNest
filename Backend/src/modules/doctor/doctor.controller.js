const User = require("../users/user.model");
const { sendSuccess } = require("../../utils/response");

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

module.exports = { getAllDoctors, getAllPatients };
