const User = require("../users/user.model");
const Appointment = require("../appointment/appointment.model");
const Bill = require("../billing/bill.model");
const Leave = require("../leave/leave.model");
const Review = require("../reviews/review.model");
const paidBills = require("../billing/paidBills");
const { getRatings } = require("../reviews/review.service");
const { TIME_ZONE, clinicDay, addDays, dayRange, appointmentDayRange } = require("../../utils/clinicTime");

const ACTIVE = { isActive: { $ne: false } };
const STATUSES = ["pending", "approved", "ongoing", "completed", "rejected", "cancelled"];

const countByDay = (field, timezone, amount) => ({
  $group: {
    _id: { $dateToString: { format: "%Y-%m-%d", date: field, timezone } },
    value: { $sum: amount },
  },
});

/** Totals for the last `days` days, today included. `clinic` limits them to one clinic. */
const getReport = async (days, clinic) => {
  const today = clinicDay();
  const from = addDays(today, 1 - days);
  const visitDates = { $gte: appointmentDayRange(from).$gte, $lt: appointmentDayRange(today).$lt };
  const moments = { $gte: dayRange(from).$gte, $lt: dayRange(today).$lt };
  // Turned down or called off, so nobody was seen
  const notHeld = ["rejected", "cancelled"];

  const [
    patients, doctors, pendingDoctors, pendingLeaves,
    statuses, visitsByDay, moneyByDay, [unpaid], busiest, reviews,
  ] = await Promise.all([
    User.countDocuments({ role: "patient", ...clinic, ...ACTIVE }),
    User.countDocuments({ role: "doctor", approvalStatus: "approved", ...clinic, ...ACTIVE }),
    // Doctors saved before approval existed have no status in the database yet
    User.countDocuments({ role: "doctor", approvalStatus: { $nin: ["approved", "rejected"] }, ...clinic }),
    Leave.countDocuments({ status: "Pending", ...clinic }),
    Appointment.aggregate([
      { $match: { ...clinic, date: visitDates } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Appointment.aggregate([
      { $match: { ...clinic, date: visitDates, status: { $nin: notHeld } } },
      countByDay("$date", "UTC", 1),
    ]),
    Bill.aggregate([
      ...paidBills(clinic),
      { $match: { earnedAt: moments } },
      countByDay("$earnedAt", TIME_ZONE, "$totalAmount"),
    ]),
    // Everything still owed, however old the bill is
    Bill.aggregate([
      { $match: { ...clinic, status: "unpaid" } },
      { $group: { _id: null, amount: { $sum: "$totalAmount" }, count: { $sum: 1 } } },
    ]),
    Appointment.aggregate([
      { $match: { ...clinic, date: visitDates, status: "completed" } },
      { $group: { _id: "$doctorId", name: { $last: "$doctorName" }, completed: { $sum: 1 } } },
      { $sort: { completed: -1, name: 1 } },
      { $limit: 5 },
    ]),
    Review.find({ ...clinic, createdAt: moments }).sort({ createdAt: -1 }).limit(5)
      .populate("doctorId", "name").populate("appointmentId", "doctorName"),
  ]);

  const ratings = await getRatings(busiest.map((doctor) => doctor._id));
  const perDay = (rows) => {
    const values = new Map(rows.map(({ _id, value }) => [_id, value]));
    return Array.from({ length: days }, (_, i) => {
      const day = addDays(from, i);
      return { day, value: values.get(day) ?? 0 };
    });
  };
  const sum = (rows) => rows.reduce((total, row) => total + row.value, 0);
  const statusCount = (status) => statuses.find((row) => row._id === status)?.count ?? 0;

  return {
    from,
    to: today,
    people: { patients, doctors },
    waiting: { doctors: pendingDoctors, leaves: pendingLeaves },
    appointments: {
      total: sum(visitsByDay),
      byDay: perDay(visitsByDay),
      byStatus: STATUSES.map((status) => ({ status, count: statusCount(status) })),
    },
    revenue: { total: sum(moneyByDay), byDay: perDay(moneyByDay) },
    unpaid: { amount: unpaid?.amount ?? 0, count: unpaid?.count ?? 0 },
    topDoctors: busiest.map(({ _id, name, completed }) => ({
      id: _id,
      name,
      completed,
      rating: ratings.get(String(_id)) ?? { average: 0, total: 0 },
    })),
    reviews: reviews.map((review) => ({
      id: review._id,
      patientName: review.patientName,
      doctorName: review.doctorId?.name ?? review.appointmentId?.doctorName ?? "Unknown doctor",
      rating: review.rating,
      comment: review.comment,
      date: review.createdAt,
    })),
  };
};

module.exports = { getReport };
