const Appointment = require("./appointment.model");
const { sendSuccess } = require("../../utils/response");

const createAppointment = async (req, res, next) => {
  try {
    const { doctorName, specialty, type, date, time, relation, reason, bookedForName } = req.body;

    const appointment = await Appointment.create({
      bookedBy: req.user.id,
      bookedForName,
      relation,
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

module.exports = { createAppointment };
