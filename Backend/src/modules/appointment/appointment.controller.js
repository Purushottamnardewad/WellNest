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
      patientId: req.user.id,
      bookedBy: req.user.id,
      doctorId: doctorId,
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
      $or: [{ patientId: req.user.id }, { bookedBy: req.user.id }],
    }).sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Appointments fetched successfully", appointments);
  } catch (err) {
    next(err);
  }
};

const getDoctorAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({
      $or: [{ doctorId: req.user.id }, { doctor: req.user.id }],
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

    console.log("REQ USER:", req.user.id);

    if (!["approved", "rejected", "ongoing", "completed"].includes(status)) {
      return sendError(res, 400, "Invalid status");
    }

    const appointment = await Appointment.findById(id);

    console.log("APPOINTMENT:", appointment);

    if (!appointment) {
      return sendError(res, 404, "Appointment not found");
    }

    if (!appointment.doctorId && appointment.doctor) {
      appointment.doctorId = appointment.doctor;
    }

    const assignedDoctorId = appointment.doctorId?.toString();

    if (assignedDoctorId !== req.user.id) {
      return sendError(res, 403, "Unauthorized");
    }

    const updated = await Appointment.findByIdAndUpdate(
      id,
      { $set: { status } },
      {
        new: true,
        runValidators: false,
      }
    );

    return sendSuccess(res, 200, "Status updated", updated);
  } catch (err) {
    next(err);
  }
};

module.exports = { createAppointment, getMyAppointments, getDoctorAppointments, updateAppointmentStatus };
