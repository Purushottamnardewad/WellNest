const User = require("./user.model");
const { inClinicOf } = require("../../utils/clinic");

const isId = (id) => /^[0-9a-f]{24}$/i.test(String(id));

// A doctor this person could book right now, or null.
const findActiveDoctor = async (id, viewer) => {
  if (!isId(id)) return null;
  const doctor = await User.findOne({ _id: String(id), role: "doctor", ...inClinicOf(viewer) });
  return doctor && !doctor.accessProblem() ? doctor : null;
};

module.exports = { findActiveDoctor };
