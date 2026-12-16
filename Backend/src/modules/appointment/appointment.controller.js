const Appointment = require("./appointment.model");
const appointmentService = require("./appointment.service");
const { slotsQuerySchema } = require("./appointment.validation");
const Review = require("../reviews/review.model");
const { findActiveDoctor } = require("../users/user.service");
const { findPerson } = require("../users/person.service");
const { sendSuccess, sendError } = require("../../utils/response");

const getSlots = async (req, res, next) => {
  try {
    const query = slotsQuerySchema.safeParse(req.query);
    if (!query.success) {
      return sendError(res, 422, query.error.issues[0].message);
    }

    const { doctorId, date } = query.data;
    if (!(await findActiveDoctor(doctorId, req.user))) {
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
    const doctor = await findActiveDoctor(req.body.doctorId, req.user);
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

    const reviews = await Review.find({ patientId: req.user.id }).select("appointmentId rating");
    const ratings = new Map(reviews.map((review) => [String(review.appointmentId), review.rating]));

    return sendSuccess(
      res,
      200,
      "Appointments fetched successfully",
      appointments.map((appointment) => ({
        ...appointment.toObject(),
        myRating: ratings.get(String(appointment._id)) ?? null,
      }))
    );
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

const saveVisitNotes = async (req, res, next) => {
  try {
    const { diagnosis, visitNotes } = await appointmentService.saveVisitNotes(
      req.params.id,
      req.user.id,
      req.body
    );
    return sendSuccess(res, 200, "Visit notes saved", { diagnosis, visitNotes });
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
    }).populate("doctorId", "name");

    if (!appointment) {
      return sendError(res, 404, "Appointment not found");
    }

    const { doctorId: doctor } = appointment;
    const person = await findPerson(appointment.patientId, appointment.familyMemberId, {
      includeRemoved: true,
    });

    // Contact and health details open up once the doctor accepts the person
    const seesDetails =
      req.user.role === "patient" ||
      (await appointmentService.hasPatient(req.user.id, appointment.patientId, appointment.familyMemberId));
    const patient =
      person && !seesDetails
        ? { name: person.name, relation: person.relation, age: person.age, gender: person.gender }
        : person;

    return sendSuccess(res, 200, "Appointment retrieved successfully", {
      appointmentId: appointment._id,
      patient,
      // The doctor's account may have been deleted since
      doctor: { id: doctor?._id ?? null, name: doctor?.name ?? appointment.doctorName },
      appointmentType: appointment.type,
      date: appointment.date,
      time: appointment.time,
      status: appointment.status,
      reason: appointment.reason,
      diagnosis: appointment.diagnosis ?? null,
      visitNotes: appointment.visitNotes ?? null,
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
  saveVisitNotes,
  callNextPatient,
  getAppointmentById,
};
