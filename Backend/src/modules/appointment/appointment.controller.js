const Appointment = require("./appointment.model");
const { sendSuccess, sendError } = require("../../utils/response");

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
        { new: true, runValidators: false }
      );
    }

    const nextAppointment = sortedAppointments.find(
      (appointment) => appointment.status === "approved"
    );

    if (nextAppointment) {
      await Appointment.findByIdAndUpdate(
        nextAppointment._id,
        { $set: { status: "ongoing" } },
        { new: true, runValidators: false }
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

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  callNextPatient,
};
