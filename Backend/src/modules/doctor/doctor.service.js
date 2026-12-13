const mongoose = require("mongoose");
const User = require("../users/user.model");
const Appointment = require("../appointment/appointment.model");
const Bill = require("../billing/bill.model");
const appointmentService = require("../appointment/appointment.service");
const {
  TIME_ZONE, clinicDay, addDays, startOfDay, dayRange, appointmentDayRange,
} = require("../../utils/clinicTime");

const initialsOf = (name) =>
  name.trim().split(/\s+/).map((word) => word[0]?.toUpperCase() ?? "").join("").slice(0, 2) || "U";

const getDoctorProfile = (doctorId) => User.findById(doctorId).select("-__v");

const getPatients = async (doctorId) => {
  const visits = await appointmentService.getPatientsOf(doctorId);
  const lastVisits = new Map(visits.map(({ _id, lastVisit }) => [String(_id), lastVisit]));

  const patients = await User.find({ _id: { $in: visits.map((visit) => visit._id) }, role: "patient" })
    .select("_id name email")
    .sort({ name: 1 })
    .lean();

  return patients.map((patient) => ({ ...patient, lastVisit: lastVisits.get(String(patient._id)) }));
};

// Counted on the day the money arrived, not the day the bill was written.
// Bills paid before paidAt was recorded fall back to the billing date.
const paidBills = (doctorId) => [
  { $match: { doctorId: new mongoose.Types.ObjectId(String(doctorId)), status: "paid" } },
  { $set: { earnedAt: { $ifNull: ["$paidAt", "$billedAt"] } } },
];

const sumSince = (from, to) => ({
  $sum: {
    $cond: [
      { $and: [{ $gte: ["$earnedAt", from] }, ...(to ? [{ $lt: ["$earnedAt", to] }] : [])] },
      "$totalAmount",
      0,
    ],
  },
});

const getDoctorStats = async (doctorId) => {
  const today = clinicDay();
  const onToday = { doctorId, date: appointmentDayRange(today) };

  const [todayAppointments, completedToday, queue, [earnings]] = await Promise.all([
    Appointment.countDocuments({ ...onToday, status: { $nin: ["rejected", "cancelled"] } }),
    Appointment.countDocuments({ ...onToday, status: "completed" }),
    appointmentService.getQueue(doctorId, today),
    Bill.aggregate([
      ...paidBills(doctorId),
      { $match: { earnedAt: dayRange(today) } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]),
  ]);

  return {
    todayAppointments,
    patientsInQueue: queue.length,
    completedToday,
    todayEarnings: earnings?.total ?? 0,
  };
};

const getDoctorQueue = async (doctorId) => {
  const queue = await appointmentService.getQueue(doctorId);

  return queue.map((appointment, index) => {
    const name = appointment.bookedForName || appointment.patientId?.name || "Unknown Patient";
    return {
      id: appointment._id,
      patient: { id: appointment.patientId?._id ?? null, name, initials: initialsOf(name) },
      type: appointment.type,
      time: appointment.time,
      status: appointment.status,
      position: index + 1,
    };
  });
};

const getDoctorEarnings = async (doctorId) => {
  const today = clinicDay();
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const startOfToday = startOfDay(today);

  const [[totals], daily, recent] = await Promise.all([
    Bill.aggregate([
      ...paidBills(doctorId),
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" },
          month: sumSince(startOfDay(`${today.slice(0, 7)}-01`)),
          today: sumSince(startOfToday),
          yesterday: sumSince(startOfDay(addDays(today, -1)), startOfToday),
        },
      },
    ]),
    Bill.aggregate([
      ...paidBills(doctorId),
      { $match: { earnedAt: { $gte: startOfDay(week[0]) } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$earnedAt", timezone: TIME_ZONE } },
          amount: { $sum: "$totalAmount" },
        },
      },
    ]),
    Bill.find({ doctorId, status: "paid" }).sort({ paidAt: -1, billedAt: -1 }).limit(10),
  ]);

  const amounts = new Map(daily.map(({ _id, amount }) => [_id, amount]));
  const { total = 0, month = 0, today: earnedToday = 0, yesterday = 0 } = totals ?? {};

  return {
    today: {
      value: earnedToday,
      // No percentage when there is nothing to compare with
      change: yesterday > 0 ? Math.round(((earnedToday - yesterday) / yesterday) * 100) : null,
    },
    monthly: {
      value: month,
      month: new Date().toLocaleString("en-IN", { month: "long", timeZone: TIME_ZONE }),
    },
    total: { value: total },
    trend: week.map((day) => ({
      date: day,
      name: new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }),
      value: amounts.get(day) ?? 0,
    })),
    transactions: recent.map((bill) => ({
      id: bill._id,
      patientName: bill.patientName,
      date: bill.paidAt ?? bill.billedAt,
      amount: bill.totalAmount,
      status: bill.status,
    })),
  };
};

// Reviews arrive in phase 3
const getDoctorReviews = async () => ({ average: 0, total: 0, comments: [] });

module.exports = {
  getDoctorProfile,
  getPatients,
  getDoctorStats,
  getDoctorQueue,
  getDoctorEarnings,
  getDoctorReviews,
};
