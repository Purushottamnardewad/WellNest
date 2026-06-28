const mongoose = require("mongoose");
const User = require("../users/user.model");
const Appointment = require("../appointment/appointment.model");
const Bill = require("../billing/bill.model");

const getDoctorProfile = async (doctorId) => {
  const profile = await User.findById(doctorId).select("-password -__v");
  if (!profile) return null;
  return profile;
};

const getDoctorStats = async (doctorId) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  // 1. Today's Appointments
  const todayAppointmentsCount = await Appointment.countDocuments({
    doctorId: new mongoose.Types.ObjectId(doctorId),
    date: { $gte: startOfDay, $lte: endOfDay },
  });

  // 2. Completed Today
  const completedTodayCount = await Appointment.countDocuments({
    doctorId: new mongoose.Types.ObjectId(doctorId),
    date: { $gte: startOfDay, $lte: endOfDay },
    status: "completed",
  });

  // 3. Patients in Queue (approved/ongoing/pending today)
  const patientsInQueueCount = await Appointment.countDocuments({
    doctorId: new mongoose.Types.ObjectId(doctorId),
    date: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ["pending", "approved", "ongoing"] },
  });

  // 4. Today's Earnings
  const earningsAgg = await Bill.aggregate([
    {
      $match: {
        doctorId: new mongoose.Types.ObjectId(doctorId),
        status: "paid",
        billedAt: { $gte: startOfDay, $lte: endOfDay },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: "$totalAmount" },
      },
    },
  ]);

  const todayEarnings = earningsAgg.length > 0 ? earningsAgg[0].total : 0;

  return {
    todayAppointments: todayAppointmentsCount,
    patientsInQueue: patientsInQueueCount,
    completedToday: completedTodayCount,
    todayEarnings,
  };
};

const getDoctorQueue = async (doctorId) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  // Fetch today's pending/approved/ongoing appointments sorted by time
  // TODO: `time` is currently a string (e.g. "10:30 AM"). Queue ordering should eventually use a true datetime field for reliable sorting.
  const appointments = await Appointment.find({
    doctorId: new mongoose.Types.ObjectId(doctorId),
    date: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ["pending", "approved", "ongoing"] },
  })
    .sort({ time: 1 })
    .populate("patientId", "name email");

  // Derive queue items
  return appointments.map((apt, index) => {
    let patientName = apt.patientId?.name || apt.bookedForName;
    if (!patientName || typeof patientName !== "string" || patientName.trim() === "") {
      patientName = "Unknown Patient";
    }
    
    // Defensive initials generation
    const initials = patientName
      .trim()
      .split(/\s+/)
      .map((n) => n[0] ? n[0].toUpperCase() : "")
      .join("")
      .substring(0, 2) || "U";

    return {
      id: apt._id,
      patient: {
        id: apt.patientId ? apt.patientId._id : null,
        name: patientName,
        initials,
      },
      type: apt.type,
      time: apt.time,
      status: apt.status,
      position: index + 1, // dynamically derived based on order
      // waitingTime omitted as accurate check-in time isn't tracked in model
    };
  });
};

const getDoctorEarnings = async (doctorId) => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Total Earnings
  const totalAgg = await Bill.aggregate([
    {
      $match: {
        doctorId: new mongoose.Types.ObjectId(doctorId),
        status: "paid",
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: "$totalAmount" },
      },
    },
  ]);
  const totalEarnings = totalAgg.length > 0 ? totalAgg[0].total : 0;

  // Monthly Earnings
  const monthlyAgg = await Bill.aggregate([
    {
      $match: {
        doctorId: new mongoose.Types.ObjectId(doctorId),
        status: "paid",
        billedAt: { $gte: startOfMonth },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: "$totalAmount" },
      },
    },
  ]);
  const monthlyEarnings = monthlyAgg.length > 0 ? monthlyAgg[0].total : 0;

  // Today Earnings
  const todayAgg = await Bill.aggregate([
    {
      $match: {
        doctorId: new mongoose.Types.ObjectId(doctorId),
        status: "paid",
        billedAt: { $gte: startOfDay },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: "$totalAmount" },
      },
    },
  ]);
  const todayEarnings = todayAgg.length > 0 ? todayAgg[0].total : 0;

  // Chart Data (Earnings by day for the last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(now.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const chartAgg = await Bill.aggregate([
    {
      $match: {
        doctorId: new mongoose.Types.ObjectId(doctorId),
        status: "paid",
        billedAt: { $gte: sevenDaysAgo },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$billedAt" } },
        amount: { $sum: "$totalAmount" },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Fill in missing days with 0
  const chartData = [];
  let trendAmount = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split("T")[0];
    const found = chartAgg.find((x) => x._id === dateStr);
    const amount = found ? found.amount : 0;
    
    chartData.push({
      date: dateStr,
      amount,
    });
    
    // basic trend sparkline data
    trendAmount += amount;
  }
  
  // Calculate a fake "trend" array just for visual purposes based on chartData
  const trend = chartData.map(d => d.amount);

  // Recent transactions
  const transactionsData = await Bill.find({
    doctorId: new mongoose.Types.ObjectId(doctorId),
    status: "paid"
  })
    .sort({ billedAt: -1 })
    .limit(10)
    .populate("patientId", "name email");

  const transactions = transactionsData.map((t) => ({
    id: t._id,
    patientName: t.patientId ? t.patientId.name : t.patientName,
    date: t.billedAt,
    amount: t.totalAmount,
    status: t.status,
  }));

  return {
    today: { value: todayEarnings, change: 0 },
    monthly: { value: monthlyEarnings, month: now.toLocaleString('default', { month: 'long' }) },
    total: { value: totalEarnings, upcoming: 0 },
    chartData,
    trend,
    transactions,
  };
};

const getDoctorReviews = async (doctorId) => {
  // Since Review schema does not exist, gracefully return empty business format
  return {
    average: 0,
    total: 0,
    comments: [],
  };
};

module.exports = {
  getDoctorProfile,
  getDoctorStats,
  getDoctorQueue,
  getDoctorEarnings,
  getDoctorReviews,
};
