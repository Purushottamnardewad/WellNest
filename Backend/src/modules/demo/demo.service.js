const User = require("../users/user.model");
const Appointment = require("../appointment/appointment.model");
const Bill = require("../billing/bill.model");
const Leave = require("../leave/leave.model");
const Review = require("../reviews/review.model");
const Activity = require("../moderator/activity.model");
const Announcement = require("../moderator/announcement.model");
const FamilyMember = require("../family/family.model");
const Prescription = require("../prescription/prescription.model");
const MedicationReminder = require("../reminder/reminder.model");
const MedicalDocument = require("../records/document.model");
const Notification = require("../notification/notification.model");
const Demo = require("./demo.model");
const { fillClinic } = require("./demo.data");
const { generateToken } = require("../../utils/jwt");

const HOURS = 24;
// Keeps a flood of visitors from filling the free database
const MAX_DEMOS = 100;
const CHECK_EVERY = 10 * 60 * 1000;

const login = (user) => ({
  token: generateToken({ id: user._id, role: user.role }),
  user: { id: user._id, name: user.name, email: user.email, role: user.role, isDemo: true },
});

/** Makes a private clinic with made-up data, and logs in as one person of each role. */
const startDemo = async () => {
  await removeExpiredDemos();
  if ((await Demo.countDocuments()) >= MAX_DEMOS) {
    throw Object.assign(new Error("Too many demos are running right now. Please try again later."), { statusCode: 503 });
  }

  const demo = await Demo.create({ expiresAt: new Date(Date.now() + HOURS * 60 * 60 * 1000) });
  try {
    const { patient, doctor, moderator } = await fillClinic(demo._id);
    return {
      expiresAt: demo.expiresAt,
      logins: { patient: login(patient), doctor: login(doctor), moderator: login(moderator) },
    };
  } catch (err) {
    await removeDemo(demo);
    throw err;
  }
};

const removeDemo = async ({ _id: demoId }) => {
  const userIds = await User.distinct("_id", { demoId });
  const ofTheirs = { $in: userIds };

  await Promise.all([
    ...[Appointment, Bill, Leave, Review, Activity, Announcement].map((Model) => Model.deleteMany({ demoId })),
    FamilyMember.deleteMany({ ownerId: ofTheirs }),
    Prescription.deleteMany({ patientId: { $in: userIds.map(String) } }),
    MedicationReminder.deleteMany({ patientId: ofTheirs }),
    MedicalDocument.deleteMany({ patientId: ofTheirs }),
    Notification.deleteMany({ userId: ofTheirs }),
  ]);
  // Last, so an interrupted clean-up can still find the rest next time
  await User.deleteMany({ demoId });
  await Demo.deleteOne({ _id: demoId });
};

const removeExpiredDemos = async () => {
  for (const demo of await Demo.find({ expiresAt: { $lte: new Date() } })) await removeDemo(demo);
};

const startDemoCleanup = () => {
  const check = () => removeExpiredDemos().catch((err) => console.error("Demo clean-up failed:", err.message));
  check();
  setInterval(check, CHECK_EVERY);
};

module.exports = { startDemo, removeExpiredDemos, startDemoCleanup };
