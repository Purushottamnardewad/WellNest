const Appointment = require("./appointment.model");
const appointmentService = require("./appointment.service");
const { slotsQuerySchema } = require("./appointment.validation");
const { findActiveDoctor } = require("../users/user.service");
const { sendSuccess, sendError } = require("../../utils/response");

const getSlots = async (req, res, next) => {
  try {
    const query = slotsQuerySchema.safeParse(req.query);
    if (!query.success) {
      return sendError(res, 422, query.error.issues[0].message);
    }

    const { doctorId, date } = query.data;
    if (!(await findActiveDoctor(doctorId))) {
      return sendError(res, 404, "Doctor not found");
    }

    const data = await appointmentService.getSlots(doctorId, date);
    return sendSuccess(res, 200, "Slots fetched successfully", data);
  } catch (err) {
    return next(err);
  }
};

const createAppointment = async (req, res, next) => {
  try {
    const doctor = await findActiveDoctor(req.body.doctorId);
    if (!doctor) {
      return sendError(res, 404, "Doctor not found");
    }

    const appointment = await appointmentService.book({
      patient: req.user,
      doctor,
      details: req.body,
    });
    return sendSuccess(res, 201, "Appointment booked successfully", appointment);
  } catch (err) {
    return next(err);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.cancelByPatient(req.params.id, req.user);
    return sendSuccess(res, 200, "Appointment cancelled", appointment);
  } catch (err) {
    return next(err);
  }
};

const rescheduleAppointment = async (req, res, next) => {
  try {
    const appointment = await appointmentService.rescheduleByPatient(req.params.id, req.user, req.body);
    return sendSuccess(res, 200, "Appointment rescheduled", appointment);
  } catch (err) {
    return next(err);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({
      $or: [{ patientId: req.user.id }, { bookedBy: req.user.id }],
    }).sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Appointments fetched successfully", appointments);
  } catch (err) {
    return next(err);
  }
};

const getDoctorAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ doctorId: req.user.id })
      .populate("patientId", "name")
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Doctor appointments fetched successfully", appointments);
  } catch (err) {
    return next(err);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await appointmentService.changeStatusByDoctor(
      req.params.id,
      req.user.id,
      req.body.status
    );
    return sendSuccess(res, 200, "Status updated", appointment);
  } catch (err) {
    return next(err);
  }
};

const callNextPatient = async (req, res, next) => {
  try {
    const data = await appointmentService.callNext(req.user.id);
    return sendSuccess(res, 200, "Queue advanced successfully", data);
  } catch (err) {
    return next(err);
  }
};

const getAppointmentById = async (req, res, next) => {
  try {
    // Someone else's appointment looks the same as one that doesn't exist
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      $or: [{ patientId: req.user.id }, { bookedBy: req.user.id }, { doctorId: req.user.id }],
    })
      .populate("patientId", "name email phone age gender")
      .populate("doctorId", "name");

    if (!appointment) {
      return sendError(res, 404, "Appointment not found");
    }

    const { patientId: patient, doctorId: doctor } = appointment;

    return sendSuccess(res, 200, "Appointment retrieved successfully", {
      appointmentId: appointment._id,
      patient: patient && {
        id: patient._id,
        name: patient.name,
        email: patient.email,
        phone: patient.phone,
        age: patient.age,
        gender: patient.gender,
      },
      doctor: doctor && { id: doctor._id, name: doctor.name },
      bookedForName: appointment.bookedForName,
      relation: appointment.relation,
      appointmentType: appointment.type,
      date: appointment.date,
      time: appointment.time,
      status: appointment.status,
      reason: appointment.reason,
      createdAt: appointment.createdAt,
      updatedAt: appointment.updatedAt,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getSlots,
  createAppointment,
  cancelAppointment,
  rescheduleAppointment,
  getMyAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  callNextPatient,
  getAppointmentById,
};
