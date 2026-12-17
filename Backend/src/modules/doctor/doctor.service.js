const mongoose = require("mongoose");
const User = require("../users/user.model");
const Appointment = require("../appointment/appointment.model");
const Bill = require("../billing/bill.model");
const paidBills = require("../billing/paidBills");
const appointmentService = require("../appointment/appointment.service");
const { inClinicOf } = require("../../utils/clinic");
const { getRatings, getDoctorReviews } = require("../reviews/review.service");
const {
  TIME_ZONE, clinicDay, addDays, startOfDay, dayRange, appointmentDayRange,
} = require("../../utils/clinicTime");

const initialsOf = (name) =>
  name.trim().split(/\s+/).map((word) => word[0]?.toUpperCase() ?? "").join("").slice(0, 2) || "U";

const getPatients = (doctorId) => appointmentService.getPatientsOf(doctorId);

/** Doctors who can be booked, with what helps a patient choose. */
const getDirectory = async (viewer) => {
  const doctors = await User.find({
    ...inClinicOf(viewer),
    role: "doctor",
    approvalStatus: "approved",
    isActive: { $ne: false },
  })
    .select("name specialty qualifications experienceYears consultationFee bio availability")
    .sort({ name: 1 })
    .lean();

  const ratings = await getRatings(doctors.map((doctor) => doctor._id));
  return doctors.map((doctor) => ({
    ...doctor,
    rating: ratings.get(String(doctor._id)) ?? { average: 0, total: 0 },
  }));
};

const paidBillsOf = (doctorId) => paidBills({ doctorId: new mongoose.Types.ObjectId(String(doctorId)) });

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
      ...paidBillsOf(doctorId),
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

/** What the letterhead of a bill or report says about its doctor, by doctor id. */
const getLetterheads = async (doctorIds) => {
  const doctors = await User.find({ _id: { $in: doctorIds } }).select("specialty qualifications licenseNumber");
  return new Map(
    doctors.map(({ _id, specialty, qualifications, licenseNumber }) => [
      _id.toString(),
      { specialty, qualifications, licenseNumber },
    ])
  );
};

const getDoctorEarnings = async (doctorId) => {
  const today = clinicDay();
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const startOfToday = startOfDay(today);

  const [[totals], daily, recent, letterheads] = await Promise.all([
    Bill.aggregate([
      ...paidBillsOf(doctorId),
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
      ...paidBillsOf(doctorId),
      { $match: { earnedAt: { $gte: startOfDay(week[0]) } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$earnedAt", timezone: TIME_ZONE } },
          amount: { $sum: "$totalAmount" },
        },
      },
    ]),
    Bill.find({ doctorId, status: "paid" }).sort({ paidAt: -1, billedAt: -1 }).limit(10),
    getLetterheads([doctorId]),
  ]);

  const amounts = new Map(daily.map(({ _id, amount }) => [_id, amount]));
  const { total = 0, month = 0, today: earnedToday = 0, yesterday = 0 } = totals ?? {};

  return {
    doctor: letterheads.get(doctorId),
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

module.exports = {
  getDirectory,
  getPatients,
  getDoctorStats,
  getDoctorQueue,
  getDoctorEarnings,
  getDoctorReviews,
  getLetterheads,
};
