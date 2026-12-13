const Appointment = require("./appointment.model");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");
const { findActiveDoctor } = require("../users/user.service");

const timeToMinutes = (time = "") => {
  const value = time.trim();
  const amPmMatch = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);

  if (amPmMatch) {
    let hours = Number(amPmMatch[1]);
    const minutes = Number(amPmMatch[2]);
    const period = amPmMatch[3].toUpperCase();

    if (period === "PM" && hours < 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;

    return hours * 60 + minutes;
  }

  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
    return hours * 60 + minutes;
  }

  return Number.MAX_SAFE_INTEGER;
};

const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, time, bookedForName } = req.body;

    const doctor = await findActiveDoctor(doctorId);
    if (!doctor) {
      return sendError(res, 404, "Doctor not found");
    }

    const appointment = await Appointment.create({
      ...req.body,
      patientId: req.user.id,
      bookedBy: req.user.id,
      doctor: doctor._id,
      doctorName: doctor.name,
      specialty: doctor.specialty || req.body.specialty,
    });

    notificationService.notifyUser({
      userId: doctorId,
      title: "New Appointment",
      message: `${bookedForName || req.user.name} booked an appointment for ${new Date(date).toLocaleDateString()} at ${time}.`,
      type: "appointment",
      entityType: "appointment",
      entityId: appointment._id,
      actionUrl: "/doctor/appointments",
      priority: "high"
    });

    return sendSuccess(res, 201, "Appointment booked successfully", appointment);
  } catch (error) {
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
    })
      .populate("patientId", "name")
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Doctor appointments fetched successfully", appointments);
  } catch (err) {
    next(err);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const appointment = await Appointment.findById(id);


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
        returnDocument: "after",
        runValidators: false,
      }
    );

    let title, msg, priority;
    if (status === "approved") {
      title = "Appointment Confirmed";
      msg = `Your appointment with Dr. ${updated.doctorName} has been approved.`;
      priority = "normal";
    } else if (status === "rejected") {
      title = "Appointment Rejected";
      msg = `Your appointment with Dr. ${updated.doctorName} was rejected.`;
      priority = "high";
    } else if (status === "completed") {
      title = "Appointment Completed";
      msg = `Your appointment with Dr. ${updated.doctorName} is complete.`;
      priority = "normal";
    } else if (status === "cancelled") {
      title = "Appointment Cancelled";
      msg = `Your appointment has been cancelled.`;
      priority = "high";
    }

    if (title && msg) {
      notificationService.notifyUser({
        userId: updated.patientId,
        title,
        message: msg,
        type: "appointment",
        entityType: "appointment",
        entityId: updated._id,
        actionUrl: "/patient/appointments",
        priority
      });
    }

    return sendSuccess(res, 200, "Status updated", updated);
  } catch (err) {
    next(err);
  }
};

const callNextPatient = async (req, res, next) => {
  try {
    const doctorId = req.user.id;
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);

    const dayEnd = new Date();
    dayEnd.setHours(23, 59, 59, 999);

    const appointments = await Appointment.find({
      $or: [{ doctorId }, { doctor: doctorId }],
      date: { $gte: dayStart, $lte: dayEnd },
      status: { $in: ["approved", "ongoing"] },
    });

    const sortedAppointments = appointments.sort((a, b) => {
      const timeDiff = timeToMinutes(a.time) - timeToMinutes(b.time);
      if (timeDiff !== 0) {
        return timeDiff;
      }

      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

    const current = sortedAppointments.find(
      (appointment) => appointment.status === "ongoing"
    );

    if (current) {
      await Appointment.findByIdAndUpdate(
        current._id,
        { $set: { status: "completed" } },
        { returnDocument: "after", runValidators: false }
      );
    }

    const nextAppointment = sortedAppointments.find(
      (appointment) => appointment.status === "approved"
    );

    if (nextAppointment) {
      await Appointment.findByIdAndUpdate(
        nextAppointment._id,
        { $set: { status: "ongoing" } },
        { returnDocument: "after", runValidators: false }
      );
    }

    return sendSuccess(res, 200, "Queue advanced successfully", {
      completedAppointmentId: current?._id ?? null,
      nextAppointmentId: nextAppointment?._id ?? null,
    });
  } catch (err) {
    return next(err);
  }
};

const getAppointmentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Someone else's appointment looks the same as one that doesn't exist
    const appointment = await Appointment.findOne({
      _id: id,
      $or: [
        { patientId: req.user.id },
        { bookedBy: req.user.id },
        { doctorId: req.user.id },
        { doctor: req.user.id },
      ],
    })
      .populate("patientId", "name email phone age gender")
      .populate("doctorId", "name");

    if (!appointment) {
      return sendError(res, 404, "Appointment not found");
    }

    const payload = {
      appointmentId: appointment._id,
      patient: appointment.patientId ? {
        id: appointment.patientId._id,
        name: appointment.patientId.name,
        email: appointment.patientId.email,
        phone: appointment.patientId.phone,
        age: appointment.patientId.age,
        gender: appointment.patientId.gender,
      } : null,
      doctor: appointment.doctorId ? {
        id: appointment.doctorId._id,
        name: appointment.doctorId.name,
      } : null,
      appointmentType: appointment.type,
      date: appointment.date,
      time: appointment.time,
      status: appointment.status,
      reason: appointment.reason,
      symptoms: appointment.symptoms, // The user requested symptoms and notes, though they aren't on the model. We can fall back to null if undefined.
      notes: appointment.notes,
      createdAt: appointment.createdAt,
      updatedAt: appointment.updatedAt,
    };

    return sendSuccess(res, 200, "Appointment retrieved successfully", payload);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  callNextPatient,
  getAppointmentById,
};
