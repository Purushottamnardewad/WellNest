const Appointment = require("./appointment.model");
const { sendSuccess, sendError } = require("../../utils/response");

const createAppointment = async (req, res, next) => {
  try {
    console.log("REQ BODY:", req.body);

    const {
      doctorId,
      doctorName,
      specialty,
      type,
      date,
      time,
      relation,
      bookedForName,
      reason,
    } = req.body;

    const appointment = await Appointment.create({
      bookedBy: req.user.id,
      doctor: doctorId,
      doctorName,
      specialty,
      type,
      date,
      time,
      relation,
      bookedForName,
      reason,
    });

    return sendSuccess(res, 201, "Appointment booked successfully", appointment);
  } catch (error) {
    console.error("CREATE APPOINTMENT ERROR:", error);
    next(error);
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

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return sendError(res, 400, "Invalid status");
    }

    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return sendError(res, 404, "Appointment not found");
    }

    if (appointment.doctor?.toString() !== req.user.id) {
      return sendError(res, 403, "Unauthorized");
    }

    appointment.status = status;
    await appointment.save();

    return sendSuccess(res, 200, "Status updated", appointment);
  } catch (err) {
    next(err);
  }
};

module.exports = { createAppointment, getMyAppointments, getDoctorAppointments, updateAppointmentStatus };
