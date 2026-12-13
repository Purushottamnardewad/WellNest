const PDFDocument = require("pdfkit");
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
const { generateRemindersForPrescription } = require("../reminder/reminder.service");
const { clinicDay, addDays, toInstant, slotsOn } = require("../../utils/clinicTime");

// Everyone here is made up
const WEEKDAYS = [1, 2, 3, 4, 5, 6].map((day) => ({ day, from: "09:00 AM", to: "05:00 PM" }));

const DOCTORS = [
  { name: "Asha Rao", specialty: "Cardiology", qualifications: "MBBS, MD, DM", experienceYears: 14, consultationFee: 800, bio: "Heart health, blood pressure and cholesterol." },
  { name: "Vikram Joshi", specialty: "Dermatology", qualifications: "MBBS, MD", experienceYears: 9, consultationFee: 600, bio: "Skin, hair and allergies.", availability: WEEKDAYS },
  { name: "Sunita Iyer", specialty: "Pediatrics", qualifications: "MBBS, DCH", experienceYears: 17, consultationFee: 500, bio: "Newborns to teenagers, and vaccinations.", availability: WEEKDAYS.slice(0, 5) },
  { name: "Arjun Mehta", specialty: "Orthopedics", qualifications: "MBBS, MS", experienceYears: 11, consultationFee: 700, bio: "Joints, backs and sports injuries.", availability: WEEKDAYS.filter(({ day }) => day % 2) },
];
const WAITING_DOCTOR = { name: "Neel Desai", specialty: "Neurology", approvalStatus: "pending" };

const PATIENTS = [
  { name: "Ravi Kumar", phone: "+91 90000 00001", dateOfBirth: "1988-04-12", gender: "male", bloodGroup: "O+", allergies: "Penicillin" },
  { name: "Priya Shah", gender: "female", bloodGroup: "B+", dateOfBirth: "1995-09-30" },
  { name: "Karan Malhotra", gender: "male", bloodGroup: "A-", dateOfBirth: "1979-01-22" },
  { name: "Fatima Sheikh", gender: "female", bloodGroup: "AB+", dateOfBirth: "1962-07-08", allergies: "Aspirin" },
  { name: "Daniel Thomas", gender: "male", bloodGroup: "O-", dateOfBirth: "2001-12-03" },
  { name: "Lakshmi Nair", gender: "female", bloodGroup: "A+", dateOfBirth: "1971-05-17" },
];

const VISITS = [
  ["Routine check-up", "Healthy", "All readings are normal. Come back in a year."],
  ["Tired and short of breath", "Mild anemia", "Iron-rich food and a repeat blood test in six weeks."],
  ["Blood pressure follow-up", "Hypertension, stage 1", "Less salt, 30 minutes of walking a day. Check again next month."],
  ["Fever for three days", "Viral fever", "Rest and fluids. Come back if it lasts more than two days."],
];
const COMMENTS = [
  [5, "Listened carefully and explained everything."],
  [4, "Very helpful, a short wait."],
  [5, "The best doctor we have been to."],
  [4, "Clear advice and no hurry."],
  [3, "Good visit, but it started late."],
];

const bloodReport = () =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A5" });
    const parts = [];
    doc.on("data", (part) => parts.push(part)).on("end", () => resolve(Buffer.concat(parts))).on("error", reject);
    doc.fontSize(18).text("Blood Test Report").moveDown();
    doc.fontSize(11).text("Made up for the WellNest demo").moveDown();
    ["Hemoglobin: 13.9 g/dL", "Fasting sugar: 92 mg/dL", "Total cholesterol: 184 mg/dL"].forEach((line) => doc.text(line));
    doc.end();
  });

/** Fills a demo with about two months of a working clinic, ending today. */
const fillClinic = async (demoId) => {
  const today = clinicDay();
  const day = (offset) => addDays(today, offset);
  const at = (offset, time) => toInstant(day(offset), time);
  const tag = demoId.toString().slice(-6);

  const person = (role) => (details) => ({
    role,
    approvalStatus: "approved",
    // Not a hash of anything, so nobody can log in with a password
    password: "demo",
    email: `${details.name.toLowerCase().replace(/ /g, ".")}.${tag}@example.com`,
    licenseNumber: role === "doctor" ? `MH-${40000 + details.name.length * 137}` : undefined,
    ...details,
    demoId,
  });
  const users = await User.insertMany([
    ...DOCTORS.map(person("doctor")),
    person("doctor")(WAITING_DOCTOR),
    ...PATIENTS.map(person("patient")),
    person("moderator")({ name: "Meenal Kulkarni" }),
  ]);
  const doctors = users.slice(0, DOCTORS.length);
  const patients = users.slice(DOCTORS.length + 1, -1);
  const moderator = users[users.length - 1];
  const [asha, vikram, sunita] = doctors;
  const [ravi, priya, karan, fatima, daniel, lakshmi] = patients;

  const [meera] = await FamilyMember.insertMany([
    { ownerId: ravi._id, name: "Meera Kumar", relation: "Daughter", dateOfBirth: "2016-02-01", gender: "female", bloodGroup: "O+", allergies: "Peanuts" },
    { ownerId: ravi._id, name: "Suresh Kumar", relation: "Father", dateOfBirth: "1957-11-19", gender: "male", bloodGroup: "B+" },
  ]);

  const visit = (doctor, patient, offset, time, status, details = {}) => ({
    demoId,
    patientId: patient._id,
    bookedBy: patient._id,
    doctorId: doctor._id,
    doctor: doctor._id,
    doctorName: doctor.name,
    specialty: doctor.specialty,
    relation: "Self",
    type: "in-person",
    date: new Date(`${day(offset)}T00:00:00Z`),
    time,
    status,
    reason: "Routine check-up",
    holdsSlot: !["cancelled", "rejected"].includes(status),
    createdAt: at(Math.min(offset, 0) - 2, "11:00 AM"),
    ...details,
  });
  const forMeera = { familyMemberId: meera._id, bookedForName: meera.name, relation: meera.relation };

  // Ravi's own history, for the person trying the demo as a patient
  const [checkup, anemia, pressure, fever] = VISITS.map(([reason, diagnosis, visitNotes]) => ({ reason, diagnosis, visitNotes }));
  const meeraDay = [21, 22, 23].find((n) => slotsOn(sunita.availability, day(-n)).length > 0);
  const past = [
    visit(asha, ravi, -51, "09:30 AM", "completed", checkup),
    visit(asha, ravi, -37, "10:00 AM", "completed", anemia),
    visit(sunita, ravi, -meeraDay, "11:00 AM", "completed", { ...fever, ...forMeera }),
    visit(asha, ravi, -15, "04:30 PM", "cancelled", { cancelReason: "Dr. Asha Rao was called to an emergency" }),
    visit(asha, ravi, -9, "10:00 AM", "completed", pressure),
  ];
  const others = patients.slice(1);

  // Everyone else: a few visits a day
  for (let offset = -60; offset < 0; offset += 1) {
    doctors.forEach((doctor, d) => {
      const slots = slotsOn(doctor.availability, day(offset));
      const count = slots.length === 0 ? 0 : Math.abs(offset * 5 + d * 3) % 3;
      for (let i = 0; i < count; i += 1) {
        const n = Math.abs(offset) + d + i;
        const [reason, diagnosis, visitNotes] = VISITS[n % VISITS.length];
        const status = n % 9 === 0 ? "cancelled" : "completed";
        past.push(
          visit(doctor, others[(past.length * 3) % others.length], offset, slots[(n * 2 + i * 5) % slots.length], status, {
            reason,
            ...(status === "completed" ? { diagnosis, visitNotes } : {}),
          })
        );
      }
    });
  }
  // Two visits can land on the same time, which the database doesn't allow
  const taken = new Set();
  const unique = past.filter(({ doctorId, date, time }) => {
    const key = `${doctorId}${date.toISOString()}${time}`;
    return !taken.has(key) && taken.add(key);
  });

  const todays = [
    visit(asha, karan, 0, "09:00 AM", "completed", { diagnosis: "Healthy", visitNotes: "All readings are normal." }),
    visit(asha, fatima, 0, "10:30 AM", "ongoing", { reason: "Blood pressure follow-up" }),
    visit(asha, priya, 0, "11:30 AM", "approved"),
    visit(asha, ravi, 0, "02:00 PM", "approved", { reason: "Chest pain while climbing stairs" }),
    visit(asha, lakshmi, 0, "04:00 PM", "approved"),
  ];
  const upcoming = [
    visit(asha, daniel, 3, "10:00 AM", "pending", { reason: "Heartbeat feels irregular", type: "video" }),
    visit(asha, priya, 4, "11:00 AM", "pending"),
    visit(asha, karan, 9, "03:00 PM", "approved"),
    ...[[vikram, ravi, 5, {}], [sunita, ravi, 7, { ...forMeera, reason: "Vaccination" }]].map(([doctor, patient, from, details]) => {
      // The first working day from then on
      let offset = from;
      while (slotsOn(doctor.availability, day(offset)).length === 0) offset += 1;
      return visit(doctor, patient, offset, "10:30 AM", doctor === vikram ? "pending" : "approved", details);
    }),
  ];
  const appointments = await Appointment.insertMany([...unique, ...todays, ...upcoming]);
  const completed = appointments.filter(({ status }) => status === "completed");

  await Bill.insertMany(
    completed.map((appointment, i) => {
      const doctor = doctors.find(({ _id }) => _id.equals(appointment.doctorId));
      const patient = patients.find(({ _id }) => _id.equals(appointment.patientId));
      const items = i % 3 === 0 ? [{ name: "ECG", price: 350 }] : i % 4 === 0 ? [{ name: "Blood test", price: 450 }] : [];
      const billedAt = new Date(appointment.date.getTime() + 11 * 60 * 60 * 1000);
      // Ravi's latest bill is left for the visitor to pay
      const paid = patient === ravi ? appointment.date < at(-12, "12:00 PM") : i % 6 !== 0;
      return {
        demoId,
        patientId: patient._id,
        doctorId: doctor._id,
        familyMemberId: appointment.familyMemberId ?? null,
        patientName: appointment.bookedForName ?? patient.name,
        doctorName: doctor.name,
        visitingCharges: doctor.consultationFee,
        items,
        totalAmount: items.reduce((sum, item) => sum + item.price, doctor.consultationFee),
        status: paid ? "paid" : "unpaid",
        ...(paid ? { paidAt: billedAt, paymentId: `pay_demo${tag}${i}` } : {}),
        billedAt,
        createdAt: billedAt,
      };
    })
  );

  await Review.insertMany(
    // Ravi's latest visit is left for the visitor to review
    completed.filter(({ date, patientId }, i) => (patientId.equals(ravi._id) ? date < at(-12, "12:00 PM") : i % 3 === 1)).map((appointment, i) => {
      const [rating, comment] = COMMENTS[i % COMMENTS.length];
      return {
        demoId,
        appointmentId: appointment._id,
        patientId: appointment.patientId,
        doctorId: appointment.doctorId,
        patientName: patients.find(({ _id }) => _id.equals(appointment.patientId)).name,
        rating,
        comment,
        createdAt: new Date(appointment.date.getTime() + 13 * 60 * 60 * 1000),
      };
    })
  );

  const [current] = await Prescription.insertMany([
    {
      patientId: ravi._id.toString(),
      patientName: ravi.name,
      doctorId: asha._id,
      doctorName: asha.name,
      medications: [
        { name: "Amlodipine", dosage: "5mg", duration: "14 days", instructions: "Take After Meal - One Time", frequency: "Once Daily", reminderTimes: ["08:00"], remindersEnabled: true },
        { name: "Vitamin D3", dosage: "1000 IU", duration: "14 days", instructions: "Take After Meal - One Time", frequency: "Once Daily", reminderTimes: ["20:00"], remindersEnabled: true },
      ],
      notes: "Check your blood pressure every morning.",
      createdAt: at(-2, "10:00 AM").toISOString(),
    },
    {
      patientId: ravi._id.toString(),
      patientName: meera.name,
      familyMemberId: meera._id,
      doctorId: sunita._id,
      doctorName: sunita.name,
      medications: [{ name: "Paracetamol syrup", dosage: "5ml", duration: "3 days", instructions: "Take After Meal - Three Times" }],
      createdAt: at(-meeraDay, "11:15 AM").toISOString(),
    },
  ]);
  await generateRemindersForPrescription(current);
  await MedicationReminder.insertMany(
    [-2, -1].map((offset) => ({
      patientId: ravi._id,
      prescriptionId: current._id,
      medicineName: "Vitamin D3",
      dosage: "1000 IU",
      instructions: "Take After Meal - One Time",
      scheduledFor: at(offset, "20:00"),
      status: offset === -2 ? "Taken" : "Missed",
      notificationEmitted: true,
    }))
  );

  const file = await bloodReport();
  await MedicalDocument.create({
    patientId: ravi._id, uploadedBy: ravi._id, uploaderName: ravi.name,
    name: "Blood test report.pdf", contentType: "application/pdf", size: file.length, data: file,
  });

  await Leave.insertMany([
    // Over two visits that are already booked, so there's something to decide
    { demoId, doctorId: asha._id, doctorName: asha.name, startDate: day(3), endDate: day(4), reason: "Family wedding" },
    { demoId, doctorId: vikram._id, doctorName: vikram.name, startDate: day(-20), endDate: day(-19), reason: "Conference", status: "Approved" },
  ]);

  const [announcement] = await Announcement.insertMany([
    {
      demoId, title: "Free blood pressure checks", audience: "all", recipients: doctors.length + patients.length,
      message: "Drop in at the front desk on Saturday between 10 AM and 1 PM. No appointment needed.",
      postedBy: moderator._id, postedByName: moderator.name, createdAt: at(-1, "05:00 PM"),
    },
  ]);
  const log = (action, details, offset) => ({
    demoId, moderatorId: moderator._id, moderatorName: moderator.name, action, details, createdAt: at(offset, "04:00 PM"),
  });
  await Activity.insertMany([
    log("doctor_approved", `Approved ${sunita.name} (license ${sunita.licenseNumber})`, -45),
    log("leave_approved", `Approved leave for Dr. ${vikram.name}`, -25),
    log("announcement_posted", `Posted "${announcement.title}" to everyone`, -1),
  ]);

  const notice = (userId, type, title, message, actionUrl) => ({ userId, type, title, message, actionUrl });
  await Notification.insertMany([
    ...[...doctors, ...patients].map((user) => ({
      ...notice(user._id, "announcement", announcement.title, announcement.message),
      entityType: "announcement",
      entityId: announcement._id,
    })),
    notice(ravi._id, "appointment", "Appointment Confirmed", `Your appointment with Dr. ${asha.name} today at 02:00 PM is confirmed.`, "/patient/appointments"),
    notice(asha._id, "appointment", "New Appointment", `${daniel.name} asked for a video appointment.`, "/doctor/appointments"),
    notice(moderator._id, "system", "Doctor Awaiting Approval", `${WAITING_DOCTOR.name} (${WAITING_DOCTOR.specialty}) has registered and needs approval.`, "/moderator/approvals"),
    notice(moderator._id, "leave", "New Leave Request", `Dr. ${asha.name} has submitted a new leave request.`, "/moderator/leave"),
  ]);

  return { patient: ravi, doctor: asha, moderator };
};

module.exports = { fillClinic };
