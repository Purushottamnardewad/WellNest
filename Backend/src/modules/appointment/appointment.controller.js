const Appointment = require("./appointment.model");
const { sendSuccess } = require("../../utils/response");

const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, doctorName, specialty, type, date, time, relation, reason, bookedForName } = req.body;

    const appointment = await Appointment.create({
      bookedBy: req.user.id,
      bookedForName,
      relation,
      doctor: doctorId,
      doctorName,
      specialty,
      type,
      date,
      time,
      reason,
    });

    return sendSuccess(res, 201, "Appointment booked successfully", appointment);
  } catch (err) {
    next(err);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({
      bookedBy: req.user.id,
    }).sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Appointments fetched successfully", appointments);
  } catch (err) {
    next(err);
  }
};

const getDoctorAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({
      doctor: req.user.id,
    }).sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Doctor appointments fetched successfully", appointments);
  } catch (err) {
    next(err);
  }
};

module.exports = { createAppointment, getMyAppointments, getDoctorAppointments };
