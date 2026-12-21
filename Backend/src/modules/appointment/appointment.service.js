const mongoose = require("mongoose");
const Appointment = require("./appointment.model");
const Leave = require("../leave/leave.model");
const User = require("../users/user.model");
const email = require("../email/email.service");
const notificationService = require("../notification/notification.service");
const { inClinicOf } = require("../../utils/clinic");
const { findPerson, findPeople } = require("../users/person.service");
const {
  clinicDay, appointmentDayRange, appointmentDay, toInstant, byTime, formatDay, slotsOn,
} = require("../../utils/clinicTime");

const HOLDS_SLOT = ["pending", "approved", "ongoing", "completed"];
const IN_QUEUE = ["approved", "ongoing"];
const PATIENT_CAN_CHANGE = ["pending", "approved"];
const OPEN = ["pending", "approved", "ongoing"];

// What a doctor may change each status to
const NEXT_STATUS = {
  pending: ["approved", "rejected"],
  approved: ["ongoing", "cancelled"],
  ongoing: ["completed"],
};

const fail = (statusCode, message) => Object.assign(new Error(message), { statusCode });

const describe = (appointment) =>
  `${formatDay(appointmentDay(appointment))} at ${appointment.time}`;

const isOnLeave = (doctorId, day) =>
  // Leave dates are YYYY-MM-DD strings, so they compare in calendar order
  Leave.exists({ doctorId, status: "Approved", startDate: { $lte: day }, endDate: { $gte: day } });

/** The times a doctor works on a day, and whether each can still be booked. */
const getSlots = async (doctorId, day) => {
  const [doctor, onLeave, taken] = await Promise.all([
    User.findById(doctorId).select("availability"),
    isOnLeave(doctorId, day),
    Appointment.find({
      doctorId,
      date: appointmentDayRange(day),
      status: { $in: HOLDS_SLOT },
    }).select("time"),
  ]);

  const takenTimes = new Set(taken.map((appointment) => appointment.time));
  const working = slotsOn(doctor?.availability, day);
  const now = new Date();

  return {
    onLeave: Boolean(onLeave),
    dayOff: working.length === 0,
    slots: working.map((time) => ({
      time,
      available: !onLeave && !takenTimes.has(time) && toInstant(day, time) > now,
    })),
  };
};

const assertBookable = async (doctorId, day, time) => {
  if (toInstant(day, time) <= new Date()) throw fail(422, "That time has already passed");

  const { onLeave, dayOff, slots } = await getSlots(doctorId, day);
  if (onLeave) throw fail(409, "The doctor is on leave that day. Please choose another date.");
  if (dayOff) throw fail(409, "The doctor doesn't work that day. Please choose another date.");
  const slot = slots.find((option) => option.time === time);
  if (!slot) throw fail(409, "The doctor doesn't see patients at that time. Please choose another.");
  if (!slot.available) throw slotTaken();
};

const slotTaken = () => fail(409, "That time was just booked. Please choose another.");

// The unique index catches bookings that pass the check at the same moment
const rejectDuplicates = async (write) => {
  try {
    return await write();
  } catch (err) {
    if (err.code === 11000) throw slotTaken();
    throw err;
  }
};

const book = async ({ patient, doctor, details }) => {
  const person = await findPerson(patient.id, details.familyMemberId);
  if (!person) throw fail(404, "Family member not found");

  await assertBookable(doctor._id, details.date, details.time);

  const appointment = await rejectDuplicates(() =>
    Appointment.create({
      ...details,
      demoId: patient.demoId,
      patientId: patient.id,
      bookedBy: patient.id,
      doctorId: doctor._id,
      doctor: doctor._id,
      doctorName: doctor.name,
      specialty: doctor.specialty,
      familyMemberId: person.familyMemberId,
      bookedForName: person.familyMemberId ? person.name : undefined,
      relation: person.relation ?? "Self",
      holdsSlot: true,
    })
  );

  notifyDoctor(appointment, "New Appointment", `${person.name} booked an appointment for ${describe(appointment)}.`);
  return appointment;
};

const findChangeable = async (id, patientId) => {
  const appointment = await Appointment.findOne({ _id: id, patientId });
  if (!appointment) throw fail(404, "Appointment not found");
  if (!PATIENT_CAN_CHANGE.includes(appointment.status)) {
    throw fail(409, `This appointment is already ${appointment.status}`);
  }
  if (toInstant(appointmentDay(appointment), appointment.time) <= new Date()) {
    throw fail(409, "This appointment's time has already passed");
  }
  return appointment;
};

const isInQueue = (appointment) =>
  IN_QUEUE.includes(appointment.status) && appointmentDay(appointment) === clinicDay();

/** Updates the open pages of the doctor, everyone still waiting and whoever just left the queue. */
const tellQueue = async (doctorId, left) => {
  try {
    const waiting = await Appointment.distinct("patientId", {
      doctorId,
      date: appointmentDayRange(clinicDay()),
      status: { $in: IN_QUEUE },
    });
    notificationService.emitQueueChange([doctorId, ...waiting, ...left]);
  } catch (err) {
    // The pages also check by themselves, so they catch up a little later
    console.error("Could not send a queue update:", err.message);
  }
};

// Changes only if the status is still what we read, so two actions can't clash
const changeFrom = async (appointment, changes, { tell = true } = {}) => {
  const updated = await rejectDuplicates(() =>
    Appointment.findOneAndUpdate(
      { _id: appointment._id, status: appointment.status },
      { $set: changes },
      { returnDocument: "after", runValidators: true }
    )
  );
  if (!updated) throw fail(409, "This appointment was just changed. Please refresh.");
  if (tell && (isInQueue(appointment) || isInQueue(updated))) tellQueue(updated.doctorId, [updated.patientId]);
  return updated;
};

const cancelByPatient = async (id, patient) => {
  const appointment = await findChangeable(id, patient.id);
  const updated = await changeFrom(appointment, { status: "cancelled", holdsSlot: false });

  notifyDoctor(updated, "Appointment Cancelled", `${updated.bookedForName || patient.name} cancelled the appointment on ${describe(updated)}.`);
  return updated;
};

const rescheduleByPatient = async (id, patient, { date, time }) => {
  const appointment = await findChangeable(id, patient.id);
  await assertBookable(appointment.doctorId, date, time);

  // The doctor approved the old time, so the new one needs approval again
  const updated = await changeFrom(appointment, {
    date: new Date(`${date}T00:00:00Z`),
    time,
    status: "pending",
    holdsSlot: true,
    remindedAt: null,
  });

  notifyDoctor(updated, "Appointment Rescheduled", `${updated.bookedForName || patient.name} moved their appointment from ${describe(appointment)} to ${describe(updated)}.`);
  return updated;
};

/** The clinic calling off a visit, for example when a doctor goes on leave. */
const cancelByModerator = async (id, moderator, reason) => {
  const appointment = await Appointment.findOne({ _id: id, ...inClinicOf(moderator) }).populate("patientId", "name");
  if (!appointment) throw fail(404, "Appointment not found");
  if (!PATIENT_CAN_CHANGE.includes(appointment.status)) {
    throw fail(409, `This appointment is already ${appointment.status}`);
  }

  const updated = await changeFrom(appointment, { status: "cancelled", holdsSlot: false, cancelReason: reason });
  const name = updated.bookedForName || appointment.patientId?.name || "Unknown patient";

  notifyDoctor(updated, "Appointment Cancelled", `The clinic cancelled ${name}'s appointment on ${describe(updated)}. Reason: ${reason}`);
  notifyPatient(updated, "Appointment Cancelled", `The clinic cancelled your appointment with Dr. ${updated.doctorName} on ${describe(updated)}. Reason: ${reason}`, "high");
  return {
    appointment: updated,
    summary: `${name}'s appointment with Dr. ${updated.doctorName} on ${describe(updated)}`,
  };
};

/** Calls off every open visit of an account being deleted. Returns how many were still to come. */
const cancelAllOf = async (user) => {
  const isDoctor = user.role === "doctor";
  const cancelReason = isDoctor ? "The doctor is no longer at the clinic" : "The patient's account was deleted";
  const open = await Appointment.find({ [isDoctor ? "doctorId" : "patientId"]: user._id, status: { $in: OPEN } });

  let upcoming = 0;
  for (const { _id } of open) {
    const updated = await Appointment.findOneAndUpdate(
      { _id, status: { $in: OPEN } },
      { $set: { status: "cancelled", holdsSlot: false, cancelReason } },
      { returnDocument: "after" }
    );
    // Nobody needs to hear about a day that has already gone by
    if (!updated || appointmentDay(updated) < clinicDay()) continue;

    upcoming += 1;
    if (isDoctor) {
      notifyPatient(updated, "Appointment Cancelled", `The clinic cancelled your appointment with Dr. ${updated.doctorName} on ${describe(updated)}. Reason: ${cancelReason}`, "high");
    } else {
      notifyDoctor(updated, "Appointment Cancelled", `The clinic cancelled ${updated.bookedForName || user.name}'s appointment on ${describe(updated)}. Reason: ${cancelReason}`);
    }
  }

  const left = open.filter(isInQueue);
  for (const doctorId of new Set(left.map((appointment) => String(appointment.doctorId)))) {
    tellQueue(doctorId, left.map((appointment) => appointment.patientId));
  }
  return upcoming;
};

const findOngoing = (doctorId, day) =>
  Appointment.findOne({ doctorId, date: appointmentDayRange(day), status: "ongoing" });

const changeStatusByDoctor = async (id, doctorId, status) => {
  const appointment = await Appointment.findById(id);
  if (!appointment) throw fail(404, "Appointment not found");
  if (String(appointment.doctorId) !== doctorId) throw fail(403, "Unauthorized");

  if (!NEXT_STATUS[appointment.status]?.includes(status)) {
    throw fail(409, `A ${appointment.status} appointment can't be changed to ${status}`);
  }

  if (status === "ongoing") {
    const today = clinicDay();
    if (appointmentDay(appointment) !== today) {
      throw fail(409, "You can only start an appointment on its own day");
    }
    if (await findOngoing(doctorId, today)) {
      throw fail(409, "Complete the current patient before starting the next one");
    }
  }

  const updated = await changeFrom(appointment, {
    status,
    ...(HOLDS_SLOT.includes(status) ? {} : { holdsSlot: false }),
  });
  notifyPatientOfStatus(updated);
  return updated;
};

/** The doctor's findings, added during or after the visit. */
const saveVisitNotes = async (id, doctorId, notes) => {
  const appointment = await Appointment.findOne({ _id: id, doctorId });
  if (!appointment) throw fail(404, "Appointment not found");
  if (!["ongoing", "completed"].includes(appointment.status)) {
    throw fail(409, "Notes can be added once the visit has started");
  }
  appointment.set(notes);
  return appointment.save();
};

/** Today's approved and ongoing appointments for a doctor, in time order. */
const getQueue = async (doctorId, day = clinicDay()) => {
  const appointments = await Appointment.find({
    doctorId,
    date: appointmentDayRange(day),
    status: { $in: IN_QUEUE },
  }).populate("patientId", "name email");

  // Whoever is in the room comes first, even if they were called out of order
  return appointments.sort(
    (a, b) => (b.status === "ongoing") - (a.status === "ongoing") || byTime(a, b)
  );
};

/** Finishes the current patient, if any, and calls the next one. */
const callNext = async (doctorId) => {
  const queue = await getQueue(doctorId);
  const current = queue.find((appointment) => appointment.status === "ongoing");
  const next = queue.find((appointment) => appointment.status === "approved");

  // One update for both changes, sent even if the second one fails
  try {
    if (current) notifyPatientOfStatus(await changeFrom(current, { status: "completed" }, { tell: false }));
    if (next) notifyPatientOfStatus(await changeFrom(next, { status: "ongoing" }, { tell: false }));
  } finally {
    // The patient's account may have been deleted since
    if (current || next) tellQueue(doctorId, current?.patientId ? [current.patientId._id] : []);
  }

  return {
    completedAppointmentId: current?._id ?? null,
    nextAppointmentId: next?._id ?? null,
  };
};

/** The patient's place in each queue they are in today, one per doctor visit. */
const getPatientQueues = async (patientId) => {
  const mine = await Appointment.find({
    patientId,
    date: appointmentDayRange(clinicDay()),
    status: { $in: IN_QUEUE },
  }).select("doctorId");

  const doctorIds = [...new Set(mine.map((appointment) => String(appointment.doctorId)))];
  const queues = await Promise.all(doctorIds.map((doctorId) => getQueue(doctorId)));

  return queues
    .flatMap((queue) =>
      queue
        .map((appointment, index) => ({ appointment, position: index + 1, total: queue.length }))
        .filter(({ appointment }) => String(appointment.patientId?._id) === patientId)
        // Only their own details: never who else is waiting
        .map(({ appointment, position, total }) => ({
          appointmentId: appointment._id,
          doctorName: appointment.doctorName,
          specialty: appointment.specialty,
          bookedForName: appointment.bookedForName,
          type: appointment.type,
          time: appointment.time,
          isLive: appointment.status === "ongoing",
          position,
          total,
        }))
    )
    .sort((a, b) => b.isLive - a.isLive || byTime(a, b));
};

// A doctor's patients are the people whose appointment they have accepted.
// Treating a child doesn't open the parent's records, or the other way round.
const ACCEPTED = ["approved", "ongoing", "completed"];

const hasPatient = async (doctorId, patientId, familyMemberId = null) =>
  mongoose.isObjectIdOrHexString(String(patientId)) &&
  Boolean(
    await Appointment.exists({
      doctorId,
      patientId,
      familyMemberId: familyMemberId || null,
      status: { $in: ACCEPTED },
    })
  );

/** Everyone the doctor treats, with the day of their last completed visit. */
const getPatientsOf = async (doctorId) => {
  const rows = await Appointment.aggregate([
    {
      $match: {
        doctorId: new mongoose.Types.ObjectId(String(doctorId)),
        status: { $in: ACCEPTED },
      },
    },
    {
      $group: {
        _id: { patientId: "$patientId", familyMemberId: { $ifNull: ["$familyMemberId", null] } },
        lastVisit: { $max: { $cond: [{ $eq: ["$status", "completed"] }, "$date", null] } },
      },
    },
  ]);

  const people = await findPeople(rows.map(({ _id, lastVisit }) => ({ ..._id, lastVisit })));
  return people.sort((a, b) => a.name.localeCompare(b.name));
};

const notifyDoctor = (appointment, title, message) =>
  notificationService.notifyUser({
    userId: appointment.doctorId,
    title,
    message,
    type: "appointment",
    entityType: "appointment",
    entityId: appointment._id,
    actionUrl: "/doctor/appointments",
    priority: "high",
  });

const PATIENT_NOTICES = {
  approved: (a) => ["Appointment Confirmed", `Your appointment with Dr. ${a.doctorName} on ${describe(a)} is confirmed.`, "normal"],
  rejected: (a) => ["Appointment Rejected", `Dr. ${a.doctorName} can't see you on ${describe(a)}. Please book another time.`, "high"],
  cancelled: (a) => ["Appointment Cancelled", `Dr. ${a.doctorName} cancelled your appointment on ${describe(a)}. Please book another time.`, "high"],
  ongoing: (a) => ["It's Your Turn", `Dr. ${a.doctorName} is ready to see you now.`, "high"],
  completed: (a) => ["Appointment Completed", `Your appointment with Dr. ${a.doctorName} is complete.`, "normal"],
};

const notifyPatientOfStatus = (appointment) => {
  notifyPatient(appointment, ...PATIENT_NOTICES[appointment.status](appointment));
};

const notifyPatient = (appointment, title, message, priority) => {
  // They might set off for the clinic before they next open the app
  if (["cancelled", "rejected"].includes(appointment.status)) emailPatient(appointment, message);

  return notificationService.notifyUser({
    userId: appointment.patientId?._id ?? appointment.patientId,
    title,
    message,
    type: "appointment",
    entityType: "appointment",
    entityId: appointment._id,
    actionUrl: appointment.status === "ongoing" ? "/patient/queue" : "/patient/appointments",
    priority,
  });
};

const emailPatient = async (appointment, message) => {
  try {
    const patient = await User.findById(appointment.patientId?._id ?? appointment.patientId);
    if (patient) await email.send("visitCancelled", patient, { message });
  } catch (err) {
    console.error("Could not email the patient:", err.message);
  }
};

module.exports = {
  getSlots, book, cancelByPatient, cancelByModerator, cancelAllOf, rescheduleByPatient, changeStatusByDoctor,
  getQueue, callNext, getPatientQueues, hasPatient, getPatientsOf, saveVisitNotes, describe,
};
