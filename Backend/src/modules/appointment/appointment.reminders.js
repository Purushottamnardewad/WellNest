const Appointment = require("./appointment.model");
const { describe } = require("./appointment.service");
const User = require("../users/user.model");
const email = require("../email/email.service");
const notificationService = require("../notification/notification.service");
const { clinicDay, addDays, appointmentDayRange, appointmentDay, toInstant } = require("../../utils/clinicTime");

const HOUR = 60 * 60 * 1000;
const CHECK_EVERY = HOUR / 6;

const remind = async (appointment) => {
  // Claimed first, so two servers or a slow check can't remind anyone twice
  const claimed = await Appointment.findOneAndUpdate(
    { _id: appointment._id, status: "approved", date: appointment.date, time: appointment.time, remindedAt: null },
    { $set: { remindedAt: new Date() } }
  );
  if (!claimed) return;

  const patient = await User.findById(appointment.patientId);
  if (!patient?.isActive) return;

  const person = appointment.bookedForName;
  const when = describe(appointment);

  try {
    if (patient.emailReminders) {
      await email.send("visitReminder", patient, { person, doctorName: appointment.doctorName, when });
    }
  } catch (err) {
    console.error("Could not send a visit reminder:", err.message);
    // Tried again at the next check
    await Appointment.updateOne({ _id: appointment._id }, { $set: { remindedAt: null } });
    return;
  }

  await notificationService.notifyUser({
    userId: patient._id,
    title: "Upcoming Appointment",
    message: `${person ? `${person} has` : "You have"} an appointment with Dr. ${appointment.doctorName} on ${when}.`,
    type: "appointment",
    entityType: "appointment",
    entityId: appointment._id,
    actionUrl: "/patient/appointments",
    priority: "normal",
  });
};

/** Reminds everyone whose confirmed visit starts in the next 24 hours. */
const sendDueReminders = async (now = new Date()) => {
  const today = clinicDay(now);
  const soon = await Appointment.find({
    status: "approved",
    remindedAt: null,
    date: { $gte: appointmentDayRange(today).$gte, $lt: appointmentDayRange(addDays(today, 1)).$lt },
  });

  for (const appointment of soon) {
    const wait = toInstant(appointmentDay(appointment), appointment.time) - now;
    // Less than an hour away is too late to be useful
    if (wait > HOUR && wait <= 24 * HOUR) await remind(appointment);
  }
};

const startVisitReminders = () => {
  const check = () => sendDueReminders().catch((err) => console.error("Visit reminders failed:", err.message));
  // Straight away as well, to catch up on anything due while the server was asleep
  check();
  setInterval(check, CHECK_EVERY);
};

module.exports = { sendDueReminders, startVisitReminders };
