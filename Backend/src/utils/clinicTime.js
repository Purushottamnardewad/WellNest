/**
 * The clinic runs on Indian time, whatever timezone the server is in.
 * A "day" is a YYYY-MM-DD string. India has no daylight saving, so the
 * offset never changes.
 */
const TIME_ZONE = "Asia/Kolkata";
const OFFSET = "+05:30";
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

// Times patients can book, in minutes after midnight
const SLOTS = [
  "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
  "12:00 PM", "01:00 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM",
  "04:00 PM", "04:30 PM", "05:00 PM", "05:30 PM", "06:00 PM",
];

// en-CA formats as YYYY-MM-DD
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });

const clinicDay = (instant = new Date()) => dayFormat.format(instant);

const addDays = (day, count) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY).toISOString().slice(0, 10);

const startOfDay = (day) => new Date(`${day}T00:00:00${OFFSET}`);

// For real moments in time, such as when a bill was paid
const dayRange = (day) => ({ $gte: startOfDay(day), $lt: startOfDay(addDays(day, 1)) });

// For Appointment.date, which is stored as midnight UTC of the calendar day
const appointmentDayRange = (day) => ({
  $gte: new Date(`${day}T00:00:00Z`),
  $lt: new Date(`${addDays(day, 1)}T00:00:00Z`),
});
const appointmentDay = (appointment) => appointment.date.toISOString().slice(0, 10);

// "09:30 AM" or "09:30" to minutes after midnight. Unknown times sort last.
const toMinutes = (time = "") => {
  const match = String(time).trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return Number.MAX_SAFE_INTEGER;

  let hours = Number(match[1]);
  const period = match[3]?.toUpperCase();
  if (period === "PM" && hours < 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return hours * 60 + Number(match[2]);
};

const toInstant = (day, time) => new Date(startOfDay(day).getTime() + toMinutes(time) * MINUTE);

const byTime = (a, b) => toMinutes(a.time) - toMinutes(b.time);

const formatDay = (day) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });

module.exports = {
  TIME_ZONE, SLOTS, clinicDay, addDays, startOfDay, dayRange,
  appointmentDayRange, appointmentDay, toInstant, byTime, formatDay,
};
