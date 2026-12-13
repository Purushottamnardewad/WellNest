const User = require("./user.model");

const isId = (id) => /^[0-9a-f]{24}$/i.test(String(id));

// A doctor who may currently see patients, or null.
const findActiveDoctor = async (id) => {
  if (!isId(id)) return null;
  const doctor = await User.findOne({ _id: String(id), role: "doctor" });
  return doctor && !doctor.accessProblem() ? doctor : null;
};

const findPatient = async (id) => {
  if (!isId(id)) return null;
  return User.findOne({ _id: String(id), role: "patient" });
};

module.exports = { findActiveDoctor, findPatient };
