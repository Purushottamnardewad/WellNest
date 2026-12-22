/**
 * Access tests: who may call each route, and what they get back.
 * Runs against a throwaway database that is emptied first: npm test
 */
const TEST_DB = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/wellnest_test";

Object.assign(process.env, {
  NODE_ENV: "test",
  JWT_SECRET: "test-secret-that-is-long-enough-for-the-check",
  RAZORPAY_KEY_ID: "rzp_test_dummy",
  RAZORPAY_KEY_SECRET: "dummy-secret",
});

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { once } = require("node:events");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { io: connectSocket } = require("socket.io-client");

const app = require("../src/app");
const { initSocket } = require("../src/config/socket");
const razorpay = require("../src/modules/payments/razorpay.client");
const emailService = require("../src/modules/email/email.service");
const { startDemo, removeExpiredDemos } = require("../src/modules/demo/demo.service");
const Demo = require("../src/modules/demo/demo.model");
const { sendDueReminders } = require("../src/modules/appointment/appointment.reminders");
const User = require("../src/modules/users/user.model");
const Bill = require("../src/modules/billing/bill.model");
const Appointment = require("../src/modules/appointment/appointment.model");
const Notification = require("../src/modules/notification/notification.model");
const Reminder = require("../src/modules/reminder/reminder.model");
const Leave = require("../src/modules/leave/leave.model");
const Review = require("../src/modules/reviews/review.model");
const Prescription = require("../src/modules/prescription/prescription.model");
const FamilyMember = require("../src/modules/family/family.model");
const MedicalDocument = require("../src/modules/records/document.model");
const Activity = require("../src/modules/moderator/activity.model");
const { SLOTS, clinicDay, addDays, startOfDay, toInstant, ageOn } = require("../src/utils/clinicTime");
const { generateToken } = require("../src/utils/jwt");

const PASSWORD = "correct-horse-1";
const MISSING_ID = "0".repeat(24);
const users = {};
let server;
let io;
let base;

const call = async (method, path, as, body) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(as ? { Authorization: `Bearer ${typeof as === "string" ? as : as.token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const isJson = (res.headers.get("content-type") || "").includes("json");
  const json = isJson ? await res.json() : null;
  if (!isJson) await res.arrayBuffer();
  return { status: res.status, type: res.headers.get("content-type"), json, data: json?.data };
};

const addUser = async (key, fields) => {
  const user = await User.create({
    name: `${key} name`,
    email: `${key}@test.local`,
    password: await bcrypt.hash(PASSWORD, 4),
    ...fields,
  });
  users[key] = {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    token: generateToken({ id: user._id, role: user.role }),
  };
};

const tomorrow = () => addDays(clinicDay(), 1);

// Each booking gets its own slot, so tests don't collide
let nextSlot = 0;
const freeSlot = () => {
  const slot = { date: addDays(clinicDay(), 10 + Math.floor(nextSlot / SLOTS.length)), time: SLOTS[nextSlot % SLOTS.length] };
  nextSlot += 1;
  return slot;
};

// Writes straight to the database, for appointments the API wouldn't allow
const addAppointment = (doctor, patient, fields = {}) =>
  Appointment.create({
    patientId: patient.id,
    bookedBy: patient.id,
    doctorId: doctor.id,
    doctorName: doctor.name,
    type: "in-person",
    date: clinicDay(),
    time: "10:00 AM",
    status: "approved",
    ...fields,
  });

const booking = (extra = {}) => ({
  doctorId: users.doctor.id,
  type: "in-person",
  ...freeSlot(),
  reason: "Checkup",
  ...extra,
});

const prescription = (patient, extra = {}) => ({
  patientId: patient.id,
  medications: [{ name: "Med", dosage: "10mg", duration: "2 days", instructions: "After food" }],
  ...extra,
});

const bill = (patient, extra = {}) => ({
  patientId: patient.id,
  visitingCharges: 300,
  items: [{ name: "X-ray", price: 200 }],
  ...extra,
});

const create = async (path, as, body) => {
  const res = await call("POST", path, as, body);
  assert.equal(res.status, 201, JSON.stringify(res.json));
  return res.data;
};

// Emails land here instead of being sent
const outbox = [];
emailService.deliver = async (message) => outbox.push(message);
const emailTo = (address, subject) =>
  eventually(() => outbox.findLast((message) => message.to.email === address && subject.test(message.subject)));

const eventually = async (check) => {
  for (let i = 0; i < 40; i += 1) {
    const value = await check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return assert.fail("Timed out waiting");
};

before(async () => {
  await mongoose.connect(TEST_DB, { serverSelectionTimeoutMS: 5000 });
  assert.match(mongoose.connection.name, /_test$/, "Refusing to empty a database not named *_test");
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Appointment.init(), Review.init()]);

  await addUser("patient", { role: "patient" });
  await addUser("other", { role: "patient" });
  await addUser("doctor", { role: "doctor", approvalStatus: "approved", specialty: "Cardiology" });
  await addUser("otherDoctor", { role: "doctor", approvalStatus: "approved" });
  await addUser("moderator", { role: "moderator" });
  // Doctors may only treat people whose appointment they accepted
  await addAppointment(users.doctor, users.patient, { date: "2025-01-10", status: "completed" });
  await addAppointment(users.doctor, users.other, { date: "2025-01-11", status: "completed" });

  server = app.listen(0);
  await once(server, "listening");
  io = initSocket(server);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await io?.close();
  server?.closeAllConnections();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

let accessTable;
const publicRoutes = ["register", "login", "forgot-password", "reset-password"].map((path) => `POST /api/auth/${path}`).concat("POST /api/demo", "POST /api/payments/webhook");

describe("access by role", () => {
  const P = "patient";
  const D = "doctor";
  const M = "moderator";
  const id = MISSING_ID;

  // [method, path, roles allowed in]
  const routes = [
    ["GET", "/api/auth/me", [P, D, M]],
    ["PUT", "/api/auth/password", [P, D, M]],
    ["PUT", "/api/profile/availability", [D]],
    ["GET", "/api/appointments", [P]],
    ["POST", "/api/appointments", [P]],
    ["GET", "/api/appointments/slots", [P]],
    ["PATCH", `/api/appointments/${id}/cancel`, [P]],
    ["PATCH", `/api/appointments/${id}/reschedule`, [P]],
    ["GET", `/api/appointments/${id}`, [P, D]],
    ["PATCH", `/api/appointments/${id}/status`, [D]],
    ["GET", "/api/prescriptions", [P, D]],
    ["POST", "/api/prescriptions", [D]],
    ["GET", `/api/prescriptions/view/${id}`, [P, D]],
    ["GET", `/api/prescriptions/download/${id}`, [P, D]],
    ["GET", "/api/billing", [P, D]],
    ["POST", "/api/billing", [D]],
    ["GET", "/api/bills", [P, D]],
    ["POST", "/api/payments/create-order", [P]],
    ["POST", "/api/payments/verify", [P]],
    ["GET", "/api/patient/appointments", [P]],
    ["GET", "/api/patient/bills", [P]],
    ["GET", "/api/patient/queue", [P]],
    ["GET", "/api/patient/queue-position", [P]],
    ["GET", "/api/doctor/all", [P, D, M]],
    ["GET", "/api/doctor/patients", [D]],
    ["GET", "/api/doctor/stats", [D]],
    ["GET", "/api/doctor/queue", [D]],
    ["GET", "/api/doctor/earnings", [D]],
    ["GET", "/api/doctor/reviews", [D]],
    ["GET", "/api/doctor/appointments", [D]],
    ["POST", "/api/doctor/call-next", [D]],
    ["POST", "/api/doctor/appointments/call-next", [D]],
    ["PATCH", `/api/doctor/appointments/${id}`, [D]],
    ["GET", "/api/moderator/doctors", [M]],
    ["PATCH", `/api/moderator/doctors/${id}/approval`, [M]],
    ["GET", "/api/moderator/reports", [M]],
    ["GET", "/api/moderator/users", [M]],
    ["PATCH", `/api/moderator/users/${id}/status`, [M]],
    ["DELETE", `/api/moderator/users/${id}`, [M]],
    ["GET", "/api/moderator/appointments", [M]],
    ["PATCH", `/api/moderator/appointments/${id}/cancel`, [M]],
    ["GET", "/api/moderator/bills", [M]],
    ["GET", "/api/moderator/announcements", [M]],
    ["POST", "/api/moderator/announcements", [M]],
    ["PUT", `/api/moderator/announcements/${id}`, [M]],
    ["DELETE", `/api/moderator/announcements/${id}`, [M]],
    ["GET", "/api/moderator/activity", [M]],
    ["GET", "/api/leave", [D, M]],
    ["POST", "/api/leave", [D]],
    ["PUT", `/api/leave/${id}`, [M]],
    ["GET", "/api/notifications", [P, D, M]],
    ["GET", "/api/notifications/unread-count", [P, D, M]],
    ["PATCH", "/api/notifications/read-all", [P, D, M]],
    ["PATCH", `/api/notifications/${id}/read`, [P, D, M]],
    ["DELETE", `/api/notifications/${id}`, [P, D, M]],
    ["GET", "/api/reminders", [P]],
    ["PUT", `/api/appointments/${id}/notes`, [D]],
    ["GET", "/api/profile", [P, D]],
    ["PUT", "/api/profile", [P, D]],
    ["GET", "/api/family", [P]],
    ["POST", "/api/family", [P]],
    ["PUT", `/api/family/${id}`, [P]],
    ["DELETE", `/api/family/${id}`, [P]],
    ["GET", "/api/records", [P, D]],
    ["POST", "/api/records/documents", [P, D]],
    ["GET", `/api/records/documents/${id}/file`, [P, D]],
    ["DELETE", `/api/records/documents/${id}`, [P, D]],
    ["POST", "/api/reviews", [P]],
    ["PATCH", `/api/reminders/${id}/status`, [P]],
  ];

  accessTable = routes;

  for (const [method, path, allowed] of routes) {
    test(`${method} ${path.replace(id, ":id")}`, async () => {
      const body = method === "GET" ? undefined : {};
      assert.equal((await call(method, path, null, body)).status, 401, "no token");
      assert.equal((await call(method, path, "garbage", body)).status, 401, "bad token");

      for (const role of [P, D, M]) {
        const { status } = await call(method, path, users[role], body);
        if (allowed.includes(role)) {
          // Empty bodies and unknown ids may fail, but not for lack of access
          assert.ok(![401, 403].includes(status) && status < 500, `${role} got ${status}`);
        } else {
          assert.equal(status, 403, `${role} should be refused`);
        }
      }
    });
  }

  test("every mounted route is in the table above", () => {
    const found = [];
    const mounts = { billing: ["billing", "bills"] };
    for (const layer of app._router.stack.filter((l) => l.name === "router")) {
      const prefix = layer.regexp.source.match(/api\\\/(\w+)/)[1];
      for (const { route } of layer.handle.stack.filter((l) => l.route)) {
        for (const method of Object.keys(route.methods)) {
          found.push(`${method.toUpperCase()} /api/${prefix}${route.path === "/" ? "" : route.path}`);
        }
      }
    }
    const covered = new Set(routes.map(([m, p]) => `${m} ${p.replace(id, ":id")}`));
    const sameRouter = `POST /api/${mounts.billing[1]}`; // same router as /api/billing
    const missing = found.filter((r) => !covered.has(r) && !publicRoutes.includes(r) && r !== sameRouter);
    assert.deepEqual(missing, []);
  });
});

describe("API docs", () => {
  test("list every route, and say who may call it", async () => {
    const { paths } = await (await fetch(`${base}/api/docs.json`)).json();
    const documented = Object.entries(paths).flatMap(([path, methods]) =>
      Object.entries(methods).map(([method, operation]) => [`${method.toUpperCase()} ${path.replaceAll("{id}", ":id")}`, operation["x-roles"]])
    );
    const open = documented.filter(([, roles]) => roles === null).map(([route]) => route);
    // /api/bills is a second name for /api/billing
    const real = accessTable.filter(([, path]) => path !== "/api/bills").map(([method, path, roles]) => [`${method} ${path.replace(MISSING_ID, ":id")}`, roles]);
    const sorted = (list) => [...list].sort(([x], [y]) => x.localeCompare(y));

    assert.deepEqual(sorted(documented.filter(([, roles]) => roles)), sorted(real));
    assert.deepEqual(open.sort(), publicRoutes.sort());
  });

  test("the page opens", async () => {
    const res = await fetch(`${base}/api/docs/`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /WellNest API/);
  });
});

describe("accounts and doctor approval", () => {
  const doctorForm = {
    name: "New Doctor",
    email: "New.Doctor@Test.local",
    password: PASSWORD,
    role: "doctor",
    specialty: "Neurology",
    licenseNumber: "MH-12345",
  };

  test("nobody can sign up as a moderator", async () => {
    const res = await call("POST", "/api/auth/register", null, { ...doctorForm, email: "m@test.local", role: "moderator" });
    assert.equal(res.status, 422);
    assert.equal(await User.countDocuments({ email: "m@test.local" }), 0);
  });

  test("signup refuses bad input", async () => {
    for (const change of [
      { password: "short" },
      { email: "nope" },
      { email: { $ne: null } },
      { licenseNumber: "" },
      { role: undefined },
    ]) {
      const res = await call("POST", "/api/auth/register", null, { ...doctorForm, ...change });
      assert.equal(res.status, 422, JSON.stringify(change));
    }
  });

  test("a doctor can't approve themselves during signup", async () => {
    const res = await call("POST", "/api/auth/register", null, {
      ...doctorForm,
      email: "sneaky@test.local",
      approvalStatus: "approved",
    });
    assert.equal(res.status, 201);
    assert.equal((await User.findOne({ email: "sneaky@test.local" })).approvalStatus, "pending");
  });

  test("pending, approved, rejected", async () => {
    const credentials = { email: doctorForm.email, password: PASSWORD };
    const login = () => call("POST", "/api/auth/login", null, credentials);
    const listed = async () =>
      (await call("GET", "/api/doctor/all", users.patient)).data.some((d) => d.name === doctorForm.name);
    const decide = (id, status) =>
      call("PATCH", `/api/moderator/doctors/${id}/approval`, users.moderator, { status });

    assert.equal((await call("POST", "/api/auth/register", null, doctorForm)).status, 201);

    const refused = await login();
    assert.equal(refused.status, 403);
    assert.match(refused.json.message, /waiting for approval/);
    assert.equal(await listed(), false);

    const pending = (await call("GET", "/api/moderator/doctors?status=pending", users.moderator)).data;
    const doctor = pending.find((d) => d.email === "new.doctor@test.local");
    assert.equal(doctor.licenseNumber, "MH-12345");
    assert.equal("password" in doctor, false);
    await eventually(() => Notification.exists({ userId: users.moderator.id, entityId: doctor._id }));

    // A valid token is useless while the account is pending
    const early = generateToken({ id: doctor._id, role: "doctor" });
    assert.equal((await call("GET", "/api/doctor/patients", early)).status, 401);

    assert.equal((await decide(doctor._id, "approved")).status, 200);
    const token = (await login()).data.token;
    assert.equal(await listed(), true);
    assert.equal((await call("GET", "/api/doctor/patients", token)).status, 200);

    // Rejecting takes effect on tokens already handed out
    assert.equal((await decide(doctor._id, "rejected")).status, 200);
    assert.equal((await call("GET", "/api/doctor/patients", token)).status, 401);
    assert.equal((await login()).status, 403);
  });

  test("doctors saved before approval existed count as pending", async () => {
    const { insertedId } = await User.collection.insertOne({ name: "Old", email: "old@test.local", password: "x", role: "doctor" });
    const pending = (await call("GET", "/api/moderator/doctors?status=pending", users.moderator)).data;
    const old = pending.find((d) => d._id === insertedId.toString());
    assert.equal(old.approvalStatus, "pending");
    assert.equal((await call("GET", "/api/profile", generateToken({ id: insertedId, role: "doctor" }))).status, 401);
  });

  test("suspended accounts are locked out", async () => {
    await addUser("suspended", { role: "patient", isActive: false });
    assert.equal((await call("GET", "/api/auth/me", users.suspended)).status, 401);
    const res = await call("POST", "/api/auth/login", null, { email: users.suspended.email, password: PASSWORD });
    assert.equal(res.status, 403);
  });

  test("the role comes from the database, not the token", async () => {
    const forged = generateToken({ id: users.patient.id, role: "moderator" });
    assert.equal((await call("GET", "/api/moderator/doctors", forged)).status, 403);
    const wrongKey = jwt.sign({ id: users.moderator.id }, "another-secret-another-secret-another");
    assert.equal((await call("GET", "/api/moderator/doctors", wrongKey)).status, 401);
  });

  test("passwords are never returned", async () => {
    for (const [path, who] of [["/api/profile", "doctor"], ["/api/auth/me", "patient"], [`/api/records?patientId=${users.patient.id}`, "doctor"]]) {
      const res = await call("GET", path, users[who]);
      assert.equal(res.status, 200);
      assert.equal(JSON.stringify(res.json).includes("$2"), false, path);
    }
  });

  test("password guessing is blocked after 10 tries", async () => {
    const guess = () => call("POST", "/api/auth/login", null, { email: "guess@test.local", password: "wrong" });
    for (let i = 0; i < 10; i += 1) assert.equal((await guess()).status, 401);
    assert.equal((await guess()).status, 429);
    // Other accounts still work
    const ok = await call("POST", "/api/auth/login", null, { email: users.patient.email, password: PASSWORD });
    assert.equal(ok.status, 200);
  });
});

describe("appointments", () => {
  test("only the patient and doctor involved can open one", async () => {
    const { _id } = await create("/api/appointments", users.patient, booking());
    assert.equal((await call("GET", `/api/appointments/${_id}`, users.patient)).status, 200);
    assert.equal((await call("GET", `/api/appointments/${_id}`, users.doctor)).status, 200);
    assert.equal((await call("GET", `/api/appointments/${_id}`, users.other)).status, 404);
    assert.equal((await call("GET", `/api/appointments/${_id}`, users.otherDoctor)).status, 404);
  });

  test("only the assigned doctor can change the status", async () => {
    const { _id } = await create("/api/appointments", users.patient, booking());
    const path = `/api/appointments/${_id}/status`;
    assert.equal((await call("PATCH", path, users.otherDoctor, { status: "approved" })).status, 403);
    assert.equal((await call("PATCH", path, users.doctor, { status: "banana" })).status, 422);
    const res = await call("PATCH", path, users.doctor, { status: "approved" });
    assert.equal(res.status, 200);
    assert.equal(res.data.status, "approved");
  });

  test("booking ignores made-up names, statuses and owners", async () => {
    const made = await create("/api/appointments", users.patient, booking({ doctorName: "Fake", status: "approved", patientId: users.other.id }));
    assert.equal(made.doctorName, users.doctor.name);
    assert.equal(made.specialty, "Cardiology");
    assert.equal(made.status, "pending");
    assert.equal(made.patientId, users.patient.id);
  });

  test("booking refuses bad input", async () => {
    for (const [change, status] of [
      [{ date: "2020-01-01" }, 422],
      [{ date: "2099-02-31" }, 422],
      [{ time: "25:00" }, 422],
      [{ type: "telepathy" }, 422],
      [{ doctorId: "abc" }, 422],
      [{ doctorId: users.other.id }, 404],
    ]) {
      const res = await call("POST", "/api/appointments", users.patient, booking(change));
      assert.equal(res.status, status, JSON.stringify(change));
    }
  });
});

describe("prescriptions", () => {
  test("patients only reach their own", async () => {
    const mine = await create("/api/prescriptions", users.doctor, prescription(users.patient));
    await create("/api/prescriptions", users.doctor, prescription(users.other));

    for (const query of ["", `?patientId=${users.other.id}`]) {
      const { data } = await call("GET", `/api/prescriptions${query}`, users.patient);
      assert.ok(data.length > 0);
      assert.ok(data.every((p) => p.patientId === users.patient.id));
    }
    for (const mode of ["view", "download"]) {
      const path = `/api/prescriptions/${mode}/${mine.id}`;
      const own = await call("GET", path, users.patient);
      assert.equal(own.status, 200);
      assert.match(own.type, /pdf/);
      assert.equal((await call("GET", path, users.other)).status, 404);
    }
  });

  test("names come from the accounts, not the request", async () => {
    const made = await create("/api/prescriptions", users.doctor, prescription(users.patient, { doctorName: "Fake", patientName: "Fake" }));
    assert.equal(made.doctorName, users.doctor.name);
    assert.equal(made.patientName, users.patient.name);
  });

  test("refuses bad input", async () => {
    for (const [body, status] of [
      [prescription(users.patient, { medications: [] }), 422],
      [prescription(users.patient, { medications: [{ name: "M", dosage: "1", duration: "2 days", instructions: "x", remindersEnabled: true }] }), 422],
      [prescription(users.doctor), 404],
      [prescription({ id: "abc" }), 422],
    ]) {
      assert.equal((await call("POST", "/api/prescriptions", users.doctor, body)).status, status);
    }
  });

  test("a huge duration can't flood the reminders", async () => {
    const medications = [{ name: "M", dosage: "1", duration: "9999999 months", instructions: "x", remindersEnabled: true, reminderTimes: ["08:00"] }];
    await create("/api/prescriptions", users.doctor, prescription(users.other, { medications }));
    const count = await eventually(() => Reminder.countDocuments({ patientId: users.other.id }));
    assert.ok(count <= 365, `${count} reminders`);
  });
});

describe("bills and payments", () => {
  let orders;
  const known = new Map();
  const original = { ...razorpay.orders };

  before(() => {
    orders = [];
    razorpay.orders.create = async (options) => {
      orders.push(options);
      const order = { id: `order_${orders.length}`, amount: options.amount, currency: options.currency, status: "created" };
      known.set(order.id, order);
      return order;
    };
    razorpay.orders.fetch = async (orderId) => {
      if (!known.has(orderId)) throw { statusCode: 400, error: { description: "The id provided does not exist" } };
      return known.get(orderId);
    };
  });
  after(() => {
    Object.assign(razorpay.orders, original);
  });

  const sign = (order, payment) =>
    crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${order}|${payment}`).digest("hex");

  test("the total is calculated by the server", async () => {
    const made = await create("/api/billing", users.doctor, bill(users.patient, { totalAmount: 1, status: "paid", doctorName: "Fake" }));
    assert.equal(made.totalAmount, 500);
    assert.equal(made.status, "unpaid");
    assert.equal(made.doctorName, users.doctor.name);
  });

  test("refuses bad bills", async () => {
    for (const change of [{ visitingCharges: -5 }, { items: [{ name: "x", price: -1 }] }, { visitingCharges: 0, items: [] }]) {
      assert.equal((await call("POST", "/api/billing", users.doctor, bill(users.patient, change))).status, 422);
    }
  });

  test("a bill can't be marked paid without paying", async () => {
    const { _id } = await create("/api/billing", users.doctor, bill(users.patient));
    assert.equal((await call("PATCH", `/api/billing/${_id}/pay`, users.patient, {})).status, 404);
    assert.equal((await call("PATCH", `/api/bills/${_id}/pay`, users.patient, {})).status, 404);
    assert.equal((await Bill.findById(_id)).status, "unpaid");
  });

  test("paying: full amount, valid signature, only once", async () => {
    const { _id: billId } = await create("/api/billing", users.doctor, bill(users.patient));
    const order = (as) => call("POST", "/api/payments/create-order", as, { billId, amount: 1 });

    assert.equal((await order(users.other)).status, 404);
    const { data } = await order(users.patient);
    assert.equal(data.amount, 50000, "must ignore the ₹1 sent by the browser");

    const payment = { billId, razorpay_order_id: data.id, razorpay_payment_id: "pay_1" };
    const verify = (signature, as = users.patient) =>
      call("POST", "/api/payments/verify", as, { ...payment, razorpay_signature: signature });

    assert.equal((await verify("0".repeat(64))).status, 400);
    assert.equal((await verify("₹".repeat(64))).status, 400);
    assert.equal((await Bill.findById(billId)).status, "unpaid");
    assert.equal((await verify(sign(data.id, "pay_1"), users.other)).status, 404);

    assert.equal((await verify(sign(data.id, "pay_1"))).status, 200);
    assert.equal((await Bill.findById(billId)).status, "paid");
    assert.equal((await order(users.patient)).status, 409);
  });

  test("a Razorpay failure isn't reported as a login failure", async () => {
    const { _id: billId } = await create("/api/billing", users.doctor, bill(users.patient));
    const working = razorpay.orders.create;
    razorpay.orders.create = async () => {
      throw { statusCode: 401, error: { description: "Authentication failed" } };
    };
    try {
      assert.equal((await call("POST", "/api/payments/create-order", users.patient, { billId })).status, 502);
    } finally {
      razorpay.orders.create = working;
    }
  });

  test("people only list their own bills", async () => {
    await create("/api/billing", users.doctor, bill(users.other));
    const mine = (await call("GET", "/api/billing", users.patient)).data;
    assert.ok(mine.length > 0 && mine.every((b) => b.patientId === users.patient.id));
    assert.equal((await call("GET", "/api/billing", users.otherDoctor)).data.length, 0);
  });
});

describe("leave", () => {
  const dates = { startDate: "2030-01-10", endDate: "2030-01-12", reason: "Family" };

  test("doctors request only for themselves and see only their own", async () => {
    const made = await create("/api/leave", users.doctor, { ...dates, doctorId: users.otherDoctor.id, doctorName: "Fake", status: "Approved" });
    assert.equal(made.doctorId, users.doctor.id);
    assert.equal(made.doctorName, users.doctor.name);
    assert.equal(made.status, "Pending");

    assert.equal((await call("GET", `/api/leave?doctorId=${users.doctor.id}`, users.otherDoctor)).data.length, 0);
    assert.equal((await call("GET", "/api/leave", users.moderator)).data.length, 1);

    assert.equal((await call("PUT", `/api/leave/${made._id}`, users.moderator, { status: "Maybe" })).status, 422);
    const res = await call("PUT", `/api/leave/${made._id}`, users.moderator, { status: "Approved" });
    assert.equal(res.data.status, "Approved");

    // Another moderator can't overturn it by accident
    const late = await call("PUT", `/api/leave/${made._id}`, users.moderator, { status: "Rejected" });
    assert.equal(late.status, 409);
    assert.match(late.json.message, /already approved/);
  });

  test("the moderator sees how many visits are already booked on those days", async () => {
    await addUser("traveller", { role: "doctor", approvalStatus: "approved" });
    const day = addDays(clinicDay(), 80);
    const book = (date, fields) => addAppointment(users.traveller, users.patient, { date, ...fields });
    await Promise.all([
      book(day, { time: "09:00 AM" }),
      book(addDays(day, 1), { time: "09:00 AM", status: "pending" }),
      book(day, { time: "09:30 AM", status: "cancelled" }),
      book(addDays(day, 2), { time: "09:00 AM" }),
    ]);
    const made = await create("/api/leave", users.traveller, { startDate: day, endDate: addDays(day, 1), reason: "Trip" });

    const find = async (as) => (await call("GET", "/api/leave", as)).data.find((leave) => leave._id === made._id);
    assert.equal((await find(users.moderator)).bookedAppointments, 2);
    assert.equal("bookedAppointments" in (await find(users.traveller)), false);
  });

  test("the end can't be before the start", async () => {
    assert.equal((await call("POST", "/api/leave", users.doctor, { ...dates, endDate: "2030-01-01" })).status, 422);
  });
});

describe("live updates", () => {
  const open = (token) => connectSocket(base, { auth: token ? { token } : {}, transports: ["websocket"], reconnection: false, forceNew: true });

  test("a login is required to connect", async () => {
    for (const token of [undefined, "garbage"]) {
      const socket = open(token);
      const [error] = await once(socket, "connect_error");
      assert.equal(error.message, "Unauthorized");
      socket.close();
    }
  });

  test("nobody can listen to someone else's notifications", async () => {
    const mine = open(users.patient.token);
    const spy = open(users.other.token);
    await Promise.all([once(mine, "connect"), once(spy, "connect")]);

    const overheard = [];
    spy.emit("join", users.patient.id); // how the old client picked a room
    spy.on("notification:new", (n) => overheard.push(n));
    spy.on("leave:new", (n) => overheard.push(n));

    const received = once(mine, "notification:new");
    await create("/api/billing", users.doctor, bill(users.patient));
    assert.equal((await received)[0].userId, users.patient.id);

    await create("/api/leave", users.doctor, { startDate: "2030-02-01", endDate: "2030-02-01", reason: "x" });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.deepEqual(overheard, []);

    mine.close();
    spy.close();
  });

  test("a moving queue tells everyone in it, without details, and nobody else", async () => {
    await addUser("liveDoctor", { role: "doctor", approvalStatus: "approved" });
    await addUser("liveFirst", { role: "patient" });
    await addUser("liveSecond", { role: "patient" });
    const { liveDoctor, liveFirst, liveSecond } = users;
    const first = await addAppointment(liveDoctor, liveFirst, { time: "09:00 AM", status: "pending" });
    const second = await addAppointment(liveDoctor, liveSecond, { time: "09:30 AM" });
    const later = await addAppointment(liveDoctor, liveFirst, { time: "10:00 AM", status: "pending", date: tomorrow() });

    const heard = {};
    const sockets = await Promise.all(
      Object.entries({ doctor: liveDoctor, first: liveFirst, second: liveSecond, stranger: users.other }).map(async ([name, user]) => {
        const socket = open(user.token);
        heard[name] = [];
        socket.on("queue:changed", (...details) => heard[name].push(details));
        await once(socket, "connect");
        return socket;
      })
    );
    // One update for each person, however many visits changed. Nobody is told who or what.
    const tells = async (names, change) => {
      for (const name of Object.keys(heard)) heard[name].length = 0;
      assert.equal((await change()).status, 200);
      await new Promise((resolve) => setTimeout(resolve, 200));
      assert.deepEqual(heard, Object.fromEntries(Object.keys(heard).map((name) => [name, names.includes(name) ? [[]] : []])));
    };
    const setStatus = (visit, status) => call("PATCH", `/api/appointments/${visit._id}/status`, liveDoctor, { status });
    const callNext = () => call("POST", "/api/doctor/call-next", liveDoctor, {});
    const everyone = ["doctor", "first", "second"];

    await tells([], () => setStatus(later, "approved"));
    await tells(everyone, () => setStatus(first, "approved"));
    await tells(everyone, callNext);
    // The first patient has just left, and still hears about it
    await tells(everyone, callNext);
    await tells(["doctor", "second"], () => setStatus(second, "completed"));

    const third = await addAppointment(liveDoctor, liveFirst, { time: "11:00 AM" });
    await addAppointment(liveDoctor, liveSecond, { time: "11:30 AM" });
    await tells(everyone, () => call("PATCH", `/api/moderator/appointments/${third._id}/cancel`, users.moderator, { reason: "Closed" }));
    await tells(["doctor", "second"], () => call("DELETE", `/api/moderator/users/${liveDoctor.id}`, users.moderator));

    sockets.forEach((socket) => socket.close());
  });

  test("rejecting a doctor drops their connection", async () => {
    await addUser("dropped", { role: "doctor", approvalStatus: "approved" });
    const socket = open(users.dropped.token);
    await once(socket, "connect");
    const gone = once(socket, "disconnect");
    await call("PATCH", `/api/moderator/doctors/${users.dropped.id}/approval`, users.moderator, { status: "rejected" });
    await gone;
  });
});

describe("notifications and errors", () => {
  test("only the owner can read or delete a notification", async () => {
    const note = await Notification.create({ userId: users.patient.id, title: "t", message: "m", type: "system" });
    const path = `/api/notifications/${note._id}`;
    assert.equal((await call("PATCH", `${path}/read`, users.other, {})).status, 404);
    assert.equal((await call("DELETE", path, users.other)).status, 404);
    assert.equal((await call("PATCH", `${path}/read`, users.patient, {})).data.isRead, true);
    assert.equal((await call("DELETE", path, users.patient)).status, 200);
  });

  test("bad ids and bad JSON are 400, not 500", async () => {
    assert.equal((await call("GET", "/api/appointments/abc", users.patient)).status, 400);
    const res = await fetch(`${base}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{oops" });
    assert.equal(res.status, 400);
  });
});

describe("booking rules", () => {
  const book = (as, extra) => call("POST", "/api/appointments", as, booking(extra));
  const slots = async (date, doctor = users.doctor) =>
    (await call("GET", `/api/appointments/slots?doctorId=${doctor.id}&date=${date}`, users.patient)).data;
  const isFree = async ({ date, time }) => (await slots(date)).slots.find((s) => s.time === time).available;

  test("one slot, one patient", async () => {
    const slot = freeSlot();
    assert.equal(await isFree(slot), true);
    assert.equal((await book(users.patient, slot)).status, 201);
    assert.equal(await isFree(slot), false);
    assert.equal((await book(users.other, slot)).status, 409);
    // The same time with another doctor is fine
    assert.equal((await book(users.other, { ...slot, doctorId: users.otherDoctor.id })).status, 201);
  });

  test("ten people racing for one slot: exactly one wins", async () => {
    const slot = freeSlot();
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => book(i % 2 ? users.patient : users.other, slot))
    );
    const statuses = results.map((r) => r.status).sort();
    assert.deepEqual(statuses, [201, ...Array(9).fill(409)]);
  });

  test("the database itself refuses a duplicate", async () => {
    const slot = { ...freeSlot(), holdsSlot: true };
    await addAppointment(users.doctor, users.patient, slot);
    await assert.rejects(addAppointment(users.doctor, users.other, slot), { code: 11000 });
  });

  test("cancelling frees the slot, and only the owner can", async () => {
    const slot = freeSlot();
    const { _id } = await create("/api/appointments", users.patient, booking(slot));
    const cancel = (as) => call("PATCH", `/api/appointments/${_id}/cancel`, as, {});
    assert.equal((await cancel(users.other)).status, 404);
    assert.equal((await cancel(users.patient)).data.status, "cancelled");
    assert.equal((await cancel(users.patient)).status, 409);
    assert.equal((await book(users.other, slot)).status, 201);
  });

  test("a rejected request frees the slot", async () => {
    const slot = freeSlot();
    const { _id } = await create("/api/appointments", users.patient, booking(slot));
    await call("PATCH", `/api/appointments/${_id}/status`, users.doctor, { status: "rejected" });
    assert.equal((await book(users.other, slot)).status, 201);
  });

  test("rescheduling moves the slot and asks the doctor again", async () => {
    const [from, to, busy] = [freeSlot(), freeSlot(), freeSlot()];
    const { _id } = await create("/api/appointments", users.patient, booking(from));
    await create("/api/appointments", users.other, booking(busy));
    await call("PATCH", `/api/appointments/${_id}/status`, users.doctor, { status: "approved" });
    const move = (as, slot) => call("PATCH", `/api/appointments/${_id}/reschedule`, as, slot);

    assert.equal((await move(users.other, to)).status, 404);
    assert.equal((await move(users.patient, busy)).status, 409);
    assert.equal((await move(users.patient, { date: "2020-01-01", time: "10:00 AM" })).status, 422);

    const { status, data } = await move(users.patient, to);
    assert.equal(status, 200);
    assert.deepEqual([data.date.slice(0, 10), data.time, data.status], [to.date, to.time, "pending"]);
    assert.equal(await isFree(from), true);
    assert.equal(await isFree(to), false);
  });

  test("past appointments can't be cancelled or moved", async () => {
    const { _id } = await addAppointment(users.doctor, users.patient, { date: addDays(clinicDay(), -1) });
    assert.equal((await call("PATCH", `/api/appointments/${_id}/cancel`, users.patient, {})).status, 409);
    assert.equal((await call("PATCH", `/api/appointments/${_id}/reschedule`, users.patient, freeSlot())).status, 409);
  });

  test("approved leave blocks the days, inclusive", async () => {
    const start = addDays(clinicDay(), 60);
    const end = addDays(start, 1);
    const leave = await Leave.create({ doctorId: users.doctor.id, doctorName: "x", startDate: start, endDate: end, reason: "x" });
    assert.equal((await slots(start)).onLeave, false, "pending leave blocks nothing");
    leave.status = "Approved";
    await leave.save();

    for (const [day, away] of [[addDays(start, -1), false], [start, true], [end, true], [addDays(end, 1), false]]) {
      const data = await slots(day);
      assert.equal(data.onLeave, away, day);
      assert.equal(data.slots.some((s) => s.available), !away, day);
    }
    assert.equal((await book(users.patient, { date: start, time: "10:00 AM" })).status, 409);
  });

  test("only real clinic times can be booked", async () => {
    assert.equal((await book(users.patient, { time: "09:07 AM" })).status, 422);
    assert.equal((await book(users.patient, { time: "01:30 PM" })).status, 422);
    assert.equal((await slots(addDays(clinicDay(), -1))).slots.some((s) => s.available), false);
  });

  test("doctors can't skip or undo steps", async () => {
    const { _id } = await create("/api/appointments", users.patient, booking());
    const to = async (status) => (await call("PATCH", `/api/appointments/${_id}/status`, users.doctor, { status })).status;
    assert.equal(await to("completed"), 409);
    assert.equal(await to("approved"), 200);
    assert.equal(await to("ongoing"), 409, "not today");
    assert.equal(await to("rejected"), 409);
    assert.equal(await to("cancelled"), 200);
    assert.equal(await to("approved"), 409);
  });
});

describe("queue", () => {
  before(async () => {
    await addUser("queueDoctor", { role: "doctor", approvalStatus: "approved" });
    await addUser("secondDoctor", { role: "doctor", approvalStatus: "approved" });
    // Booked out of order on purpose, with 01:00 PM and 09:00 AM to catch text sorting
    await addAppointment(users.queueDoctor, users.patient, { time: "01:00 PM" });
    await addAppointment(users.queueDoctor, users.other, { time: "09:00 AM" });
    await addAppointment(users.queueDoctor, users.other, { time: "11:00 AM", status: "pending" });
    await addAppointment(users.queueDoctor, users.other, { time: "10:30 AM", status: "cancelled" });
    await addAppointment(users.queueDoctor, users.other, { time: "10:00 AM", date: tomorrow() });
    await addAppointment(users.secondDoctor, users.other, { time: "09:30 AM" });
  });

  const queueOf = async (doctor) => (await call("GET", "/api/doctor/queue", doctor)).data;
  const mine = async (as) => (await call("GET", "/api/patient/queue", as)).data;
  const next = (doctor) => call("POST", "/api/doctor/call-next", doctor, {});

  test("in time order, today only, confirmed only", async () => {
    assert.deepEqual((await queueOf(users.queueDoctor)).map((q) => q.time), ["09:00 AM", "01:00 PM"]);
    assert.equal((await call("GET", "/api/doctor/stats", users.queueDoctor)).data.patientsInQueue, 2);
  });

  test("patients are counted per doctor, without seeing who else waits", async () => {
    const queue = await mine(users.patient);
    assert.deepEqual([queue.position, queue.total], [2, 2]);
    assert.equal(JSON.stringify(queue).includes(users.other.name), false);

    const both = (await mine(users.other)).queues;
    assert.deepEqual(both.map((q) => [q.time, q.position, q.total]), [["09:00 AM", 1, 2], ["09:30 AM", 1, 1]]);
  });

  test("calling patients in", async () => {
    await next(users.queueDoctor);
    assert.equal((await mine(users.other)).isLive, true);
    await eventually(() => Notification.exists({ userId: users.other.id, title: "It's Your Turn" }));

    // A second patient can't be started on top of the first
    const [, waiting] = await queueOf(users.queueDoctor);
    assert.equal((await call("PATCH", `/api/appointments/${waiting.id}/status`, users.queueDoctor, { status: "ongoing" })).status, 409);

    await next(users.queueDoctor);
    assert.deepEqual([(await mine(users.patient)).position, (await mine(users.patient)).isLive], [1, true]);
    await next(users.queueDoctor);
    assert.deepEqual(await queueOf(users.queueDoctor), []);
    const empty = await next(users.queueDoctor);
    assert.deepEqual(empty.data, { completedAppointmentId: null, nextAppointmentId: null });
  });
});

describe("doctors and their own patients", () => {
  test("a stranger's records are out of reach", async () => {
    const { id } = await create("/api/prescriptions", users.doctor, prescription(users.patient));
    const stranger = users.otherDoctor;
    await addAppointment(stranger, users.patient, { ...freeSlot(), status: "pending" });
    await addAppointment(stranger, users.patient, { ...freeSlot(), status: "rejected" });

    assert.equal((await call("GET", "/api/doctor/patients", stranger)).data.length, 0);
    assert.equal((await call("GET", `/api/records?patientId=${users.patient.id}`, stranger)).status, 404);
    assert.equal((await call("GET", "/api/prescriptions", stranger)).data.length, 0);
    assert.equal((await call("GET", `/api/prescriptions/view/${id}`, stranger)).status, 404);
    assert.equal((await call("POST", "/api/prescriptions", stranger, prescription(users.patient))).status, 404);
    assert.equal((await call("POST", "/api/billing", stranger, bill(users.patient))).status, 404);
  });

  test("accepting an appointment gives access", async () => {
    await addUser("newDoctor", { role: "doctor", approvalStatus: "approved" });
    const { _id } = await create("/api/appointments", users.patient, booking({ doctorId: users.newDoctor.id }));
    const see = async () => (await call("GET", `/api/records?patientId=${users.patient.id}`, users.newDoctor)).status;
    assert.equal(await see(), 404);
    await call("PATCH", `/api/appointments/${_id}/status`, users.newDoctor, { status: "approved" });
    assert.equal(await see(), 200);
    // Other doctors' prescriptions for that patient become readable, but aren't listed as their own
    const history = await call("GET", `/api/records?patientId=${users.patient.id}`, users.newDoctor);
    assert.ok(history.data.prescriptions.length > 0);
    assert.equal((await call("GET", "/api/prescriptions", users.newDoctor)).data.length, 0);
  });

  test("the patient list has each person once, with their last visit", async () => {
    const { data } = await call("GET", "/api/doctor/patients", users.doctor);
    assert.deepEqual(data.map((p) => p.name), ["other name", "patient name"]);
    assert.equal(data[1].lastVisit.slice(0, 10), "2025-01-10");
  });
});

describe("Indian time", () => {
  test("days change at midnight in India", () => {
    assert.equal(clinicDay(new Date("2026-03-01T18:29:59Z")), "2026-03-01");
    assert.equal(clinicDay(new Date("2026-03-01T18:30:00Z")), "2026-03-02");
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(toInstant("2026-03-02", "09:30 AM").toISOString(), "2026-03-02T04:00:00.000Z");
    assert.equal(toInstant("2026-03-02", "12:00 PM").toISOString(), "2026-03-02T06:30:00.000Z");
    assert.equal(toInstant("2026-03-02", "00:00").toISOString(), "2026-03-01T18:30:00.000Z");
  });

  test("an 8 AM dose is due at 8 AM in India", async () => {
    await addUser("dosed", { role: "patient" });
    await addAppointment(users.doctor, users.dosed, freeSlot());
    const medications = [{ name: "M", dosage: "1", duration: "3 days", instructions: "x", remindersEnabled: true, reminderTimes: ["08:00"] }];
    await create("/api/prescriptions", users.doctor, prescription(users.dosed, { medications }));
    const reminders = await eventually(async () => {
      const found = await Reminder.find({ patientId: users.dosed.id }).sort({ scheduledFor: 1 });
      return found.length >= 2 && found;
    });
    for (const { scheduledFor } of reminders) assert.equal(scheduledFor.toISOString().slice(11), "02:30:00.000Z");
    assert.equal(clinicDay(reminders.at(-1).scheduledFor), addDays(clinicDay(), 2));
  });

  test("earnings use the payment day in India", async () => {
    await addUser("earner", { role: "doctor", approvalStatus: "approved", specialty: "Cardiology", licenseNumber: "MH-1" });
    const today = clinicDay();
    const start = startOfDay(today).getTime();
    const paid = (totalAmount, paidAt, extra = {}) => ({
      patientId: users.patient.id, doctorId: users.earner.id, patientName: "p", doctorName: "d",
      totalAmount, status: "paid", paidAt, billedAt: new Date("2025-01-01"), ...extra,
    });
    await Bill.create([
      paid(300, new Date(start)), // first moment of today
      paid(200, new Date(start - 1)), // last moment of yesterday
      paid(50, new Date("2025-01-01")),
      paid(999, undefined, { status: "unpaid" }),
      paid(7, undefined), // paid before paidAt was recorded
    ]);

    const { data } = await call("GET", "/api/doctor/earnings", users.earner);
    assert.deepEqual(data.today, { value: 300, change: 50 });
    // For the letterhead of the report, and of the bills
    const letterhead = { specialty: "Cardiology", licenseNumber: "MH-1" };
    assert.deepEqual(data.doctor, letterhead);
    const bills = [
      ...(await call("GET", "/api/billing", users.earner)).data,
      ...(await call("GET", "/api/patient/bills", users.patient)).data.filter((b) => b.doctor?.licenseNumber === "MH-1"),
    ];
    assert.equal(bills.length, 10);
    for (const { doctor } of bills) assert.deepEqual(doctor, letterhead);
    assert.equal(data.total.value, 557);
    assert.equal(data.trend.length, 7);
    assert.deepEqual(data.trend.slice(-2).map((d) => [d.date, d.value]), [[addDays(today, -1), 200], [today, 300]]);
    assert.equal((await call("GET", "/api/doctor/stats", users.earner)).data.todayEarnings, 300);
  });
});

describe("interrupted payments", () => {
  const original = { ...razorpay.orders };
  const stub = { created: 0, status: "created", payments: [] };

  before(() => {
    razorpay.orders.create = async ({ amount }) => {
      stub.created += 1;
      stub.amount = amount;
      return { id: `order_retry_${stub.created}`, amount, currency: "INR" };
    };
    razorpay.orders.fetch = async (id) => ({ id, amount: stub.amount, currency: "INR", status: stub.status });
    razorpay.orders.fetchPayments = async () => ({ items: stub.payments });
  });
  after(() => Object.assign(razorpay.orders, original));

  test("trying again never charges twice", async () => {
    const { _id: billId } = await create("/api/billing", users.doctor, bill(users.patient));
    const pay = () => call("POST", "/api/payments/create-order", users.patient, { billId });

    const first = await pay();
    assert.equal((await pay()).data.id, first.data.id, "reuses the open order");
    assert.equal(stub.created, 1);

    // Paid, but the browser closed before telling us. Unclear state: don't charge.
    stub.status = "paid";
    assert.equal((await pay()).status, 502);
    assert.equal((await Bill.findById(billId)).status, "unpaid");

    stub.payments = [{ id: "pay_failed", status: "failed" }, { id: "pay_ok", status: "captured" }];
    assert.equal((await pay()).status, 409);
    const saved = await Bill.findById(billId);
    assert.deepEqual([saved.status, saved.paymentId], ["paid", "pay_ok"]);
    // Shown on the patient's invoice
    const shown = (await call("GET", "/api/patient/bills", users.patient)).data.find(({ id }) => id === billId);
    assert.deepEqual([shown.paymentId, new Date(shown.paidAt)], ["pay_ok", saved.paidAt]);
    assert.equal(stub.created, 1);
  });
});

describe("payment webhook", () => {
  const SECRET = "webhook-test-secret";
  before(() => { process.env.RAZORPAY_WEBHOOK_SECRET = SECRET; });
  after(() => { delete process.env.RAZORPAY_WEBHOOK_SECRET; });

  const send = async (event, signature) => {
    const body = JSON.stringify(event);
    const res = await fetch(`${base}/api/payments/webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Razorpay-Signature": signature ?? crypto.createHmac("sha256", SECRET).update(body).digest("hex"),
      },
      body,
    });
    return { status: res.status, message: (await res.json()).message };
  };

  const paidEvent = (orderId, fields = {}) => ({
    event: "order.paid",
    payload: {
      payment: { entity: { id: "pay_hook", order_id: orderId, amount: 50000, currency: "INR", status: "captured", ...fields } },
      order: { entity: { id: orderId, amount: 50000, status: "paid" } },
    },
  });

  // A bill whose order the patient opened, then closed the window after paying
  const openOrder = async (orderId) => {
    const { _id } = await create("/api/billing", users.doctor, bill(users.patient));
    await Bill.updateOne({ _id }, { razorpayOrderId: orderId });
    return _id;
  };

  test("records a payment the browser never reported, once", async () => {
    const billId = await openOrder("order_hook_1");

    assert.equal((await send(paidEvent("order_hook_1"))).status, 200);
    const saved = await Bill.findById(billId);
    assert.deepEqual([saved.status, saved.paymentId], ["paid", "pay_hook"]);

    // Razorpay sends again when unsure. Nothing changes the second time.
    assert.equal((await send({ ...paidEvent("order_hook_1"), event: "payment.captured" })).status, 200);
    assert.deepEqual((await Bill.findById(billId)).paidAt, saved.paidAt);
  });

  test("the browser can still confirm after the webhook got there first", async () => {
    const billId = await openOrder("order_hook_2");
    assert.equal((await send(paidEvent("order_hook_2", { id: "pay_race" }))).status, 200);
    const signature = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update("order_hook_2|pay_race").digest("hex");
    const confirmed = await call("POST", "/api/payments/verify", users.patient, {
      billId, razorpay_order_id: "order_hook_2", razorpay_payment_id: "pay_race", razorpay_signature: signature,
    });
    assert.equal(confirmed.status, 200);
    assert.equal(confirmed.data.status, "paid");
  });

  test("refuses anything Razorpay didn't sign", async () => {
    const billId = await openOrder("order_hook_3");
    const event = paidEvent("order_hook_3");
    const signedWithOther = crypto.createHmac("sha256", "someone-else").update(JSON.stringify(event)).digest("hex");
    for (const signature of ["", "0".repeat(64), signedWithOther]) {
      assert.equal((await send(event, signature)).status, 400);
    }
    // Signed, then changed on the way
    const signature = crypto.createHmac("sha256", SECRET).update(JSON.stringify(paidEvent("order_other"))).digest("hex");
    assert.equal((await send(event, signature)).status, 400);
    assert.equal((await Bill.findById(billId)).status, "unpaid");
  });

  test("leaves the bill unpaid when the payment doesn't fit it", async () => {
    const billId = await openOrder("order_hook_4");
    const wrong = [
      paidEvent("order_hook_4", { amount: 100 }),
      paidEvent("order_hook_4", { currency: "USD" }),
      paidEvent("order_hook_4", { status: "failed" }),
      { ...paidEvent("order_hook_4"), event: "payment.failed" },
    ];
    for (const event of wrong) {
      assert.equal((await send(event)).status, 200, "a 200 stops Razorpay sending it again");
    }
    assert.equal((await send(paidEvent("order_nobody_has"))).status, 200);
    assert.equal((await Bill.findById(billId)).status, "unpaid");
  });

  test("says it isn't set up when the secret is missing", async () => {
    const billId = await openOrder("order_hook_5");
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    try {
      assert.equal((await send(paidEvent("order_hook_5"))).status, 503);
    } finally {
      process.env.RAZORPAY_WEBHOOK_SECRET = SECRET;
    }
    assert.equal((await Bill.findById(billId)).status, "unpaid");
  });
});

describe("profiles", () => {
  const save = (as, body) => call("PUT", "/api/profile", as, body);

  test("patients", async () => {
    await addUser("profiled", { role: "patient" });
    const details = { name: "Ravi K", phone: "+91 98765 43210", dateOfBirth: "1990-06-15", gender: "male", bloodGroup: "O+", allergies: "Penicillin" };
    const { status, data } = await save(users.profiled, { ...details, email: "new@x.y", role: "moderator", approvalStatus: "x" });
    assert.equal(status, 200);
    assert.equal(data.email, users.profiled.email);
    assert.ok(data.age >= 36);
    assert.equal((await User.findById(users.profiled.id)).role, "patient");

    // Blank clears a field
    assert.equal((await save(users.profiled, { ...details, phone: "" })).data.phone, null);
    for (const change of [{ name: " " }, { phone: "call me" }, { dateOfBirth: "2999-01-01" }, { dateOfBirth: "1990-02-30" }, { gender: "x" }, { bloodGroup: "Z" }]) {
      assert.equal((await save(users.profiled, { ...details, ...change })).status, 422, JSON.stringify(change));
    }
  });

  test("doctors can't change what the moderator checked", async () => {
    await addUser("settled", { role: "doctor", approvalStatus: "approved", specialty: "ENT", licenseNumber: "L-1" });
    const { data } = await save(users.settled, { name: "Dr S", consultationFee: 500, experienceYears: 9, bio: "Hi", specialty: "Surgery", licenseNumber: "L-2" });
    assert.deepEqual([data.name, data.consultationFee, data.specialty, data.licenseNumber], ["Dr S", 500, "ENT", "L-1"]);
    const listed = (await call("GET", "/api/doctor/all", users.patient)).data.find((d) => d._id === users.settled.id);
    assert.equal(listed.consultationFee, 500);
    assert.equal("licenseNumber" in listed || "email" in listed || "phone" in listed, false);
  });

  test("ages change on the birthday", () => {
    assert.equal(ageOn("2000-06-15", "2026-06-14"), 25);
    assert.equal(ageOn("2000-06-15", "2026-06-15"), 26);
    assert.equal(ageOn(null), null);
  });
});

describe("family members are separate people", () => {
  let parent;
  let child;
  let familyDoctor;
  let visit;

  before(async () => {
    await addUser("parent", { role: "patient", allergies: "Parent allergy" });
    await addUser("familyDoctor", { role: "doctor", approvalStatus: "approved" });
    parent = users.parent;
    familyDoctor = users.familyDoctor;
    child = await create("/api/family", parent, { name: "Asha", relation: "Daughter", dateOfBirth: "2015-01-01", allergies: "Peanuts" });
    visit = await create("/api/appointments", parent, booking({ doctorId: familyDoctor.id, familyMemberId: child.id }));
  });

  const records = (as, query) => call("GET", `/api/records?${new URLSearchParams(query)}`, as);

  test("only the owner can use, change or remove them", async () => {
    assert.equal((await call("PUT", `/api/family/${child.id}`, users.other, { name: "Hacked", relation: "Son" })).status, 404);
    assert.equal((await call("DELETE", `/api/family/${child.id}`, users.other)).status, 404);
    assert.equal((await call("POST", "/api/appointments", users.other, booking({ familyMemberId: child.id }))).status, 404);
    assert.equal((await records(users.other, { familyMemberId: child.id })).status, 404);
    assert.equal((await call("GET", "/api/family", users.other)).data.length, 0);
  });

  test("bookings carry their name, and corrections reach upcoming visits", async () => {
    assert.deepEqual([visit.bookedForName, visit.relation, visit.familyMemberId], ["Asha", "Daughter", child.id]);
    await call("PUT", `/api/family/${child.id}`, parent, { name: "Asha R", relation: "Daughter", dateOfBirth: "2015-01-01", allergies: "Peanuts" });
    assert.equal((await Appointment.findById(visit._id)).bookedForName, "Asha R");
  });

  test("health details stay hidden until the doctor accepts", async () => {
    const see = async () => (await call("GET", `/api/appointments/${visit._id}`, familyDoctor)).data.patient;
    const before_ = await see();
    assert.equal(before_.name, "Asha R");
    for (const field of ["allergies", "phone", "email"]) assert.equal(field in before_, false, field);
    await call("PATCH", `/api/appointments/${visit._id}/status`, familyDoctor, { status: "approved" });
    assert.equal((await see()).allergies, "Peanuts");
  });

  test("treating the child opens the child's records, not the parent's", async () => {
    const asChild = { patientId: parent.id, familyMemberId: child.id };
    const { data } = await records(familyDoctor, asChild);
    assert.equal(data.person.name, "Asha R");
    assert.equal((await records(familyDoctor, { patientId: parent.id })).status, 404);

    const patients = (await call("GET", "/api/doctor/patients", familyDoctor)).data;
    assert.deepEqual(patients.map((p) => [p.name, p.relation, p.accountName]), [["Asha R", "Daughter", "parent name"]]);

    const rx = (person) => call("POST", "/api/prescriptions", familyDoctor, { ...prescription(parent), ...person });
    assert.equal((await rx({})).status, 404);
    assert.equal((await rx({ familyMemberId: child.id })).data.patientName, "Asha R");
    const charge = (person) => call("POST", "/api/billing", familyDoctor, { ...bill(parent), ...person });
    assert.equal((await charge({})).status, 404);
    assert.equal((await charge({ familyMemberId: child.id })).data.patientName, "Asha R");

    // The parent sees and pays for it, filed under the child
    assert.ok((await call("GET", "/api/patient/bills", parent)).data.some((b) => b.patientName === "Asha R"));
    assert.equal((await records(parent, { familyMemberId: child.id })).data.prescriptions.length, 1);
    assert.equal((await records(parent, {})).data.prescriptions.length, 0);
  });

  test("someone else's child can't be attached to an account", async () => {
    await addAppointment(familyDoctor, users.other, { date: "2025-01-20", familyMemberId: child.id });
    assert.equal((await records(familyDoctor, { patientId: users.other.id, familyMemberId: child.id })).status, 404);
  });

  test("removing is blocked by upcoming visits and keeps old records", async () => {
    const remove = () => call("DELETE", `/api/family/${child.id}`, parent);
    assert.equal((await remove()).status, 409);
    await call("PATCH", `/api/appointments/${visit._id}/cancel`, parent, {});
    await addAppointment(familyDoctor, parent, { familyMemberId: child.id, bookedForName: "Asha R", status: "completed", date: "2025-02-01" });
    assert.equal((await remove()).status, 200);
    assert.equal((await call("GET", "/api/family", parent)).data.length, 0);
    assert.equal((await call("POST", "/api/appointments", parent, booking({ familyMemberId: child.id }))).status, 404);
    assert.equal((await records(familyDoctor, { patientId: parent.id, familyMemberId: child.id })).data.visits.length, 1);
  });

  test("ten at most", async () => {
    await addUser("crowded", { role: "patient" });
    const add = () => call("POST", "/api/family", users.crowded, { name: "Someone", relation: "Other" });
    for (let i = 0; i < 10; i += 1) assert.equal((await add()).status, 201);
    assert.equal((await add()).status, 409);
  });

  test("reminders say who the medicine is for", async () => {
    const son = await create("/api/family", parent, { name: "Veer", relation: "Son" });
    await addAppointment(familyDoctor, parent, { ...freeSlot(), familyMemberId: son.id });
    const medications = [{ name: "Syrup", dosage: "5ml", duration: "2 days", instructions: "x", remindersEnabled: true, reminderTimes: ["08:00"] }];
    const made = await create("/api/prescriptions", familyDoctor, { patientId: parent.id, familyMemberId: son.id, medications });
    assert.equal(made.activeUntil, addDays(clinicDay(), 1));
    const reminder = await eventually(() => Reminder.findOne({ prescriptionId: made.id }));
    assert.equal(reminder.familyMemberName, "Veer");
  });
});

describe("visit notes", () => {
  test("written by the doctor of that visit, once it has started", async () => {
    const visit = await addAppointment(users.doctor, users.patient, { date: "2025-03-01", status: "approved" });
    const write = (as, body = { diagnosis: "Flu", visitNotes: "Rest" }) => call("PUT", `/api/appointments/${visit._id}/notes`, as, body);
    assert.equal((await write(users.doctor)).status, 409);
    await Appointment.updateOne({ _id: visit._id }, { status: "completed" });
    assert.equal((await write(users.otherDoctor)).status, 404);
    assert.equal((await write(users.doctor, { diagnosis: "" })).status, 422);
    assert.equal((await write(users.doctor)).status, 200);

    const { visits } = (await call("GET", "/api/records", users.patient)).data;
    const saved = visits.find((v) => v.id === String(visit._id));
    assert.deepEqual([saved.diagnosis, saved.visitNotes], ["Flu", "Rest"]);
  });
});

describe("documents", () => {
  const PDF = Buffer.from("%PDF-1.4 hello");
  const upload = async (as, data, { type = "application/pdf", ...query } = {}) => {
    const res = await fetch(`${base}/api/records/documents?${new URLSearchParams({ name: "report.pdf", ...query })}`, {
      method: "POST",
      headers: { "Content-Type": type, Authorization: `Bearer ${as.token}` },
      body: data,
    });
    return { status: res.status, ...(await res.json()) };
  };
  const file = (as, id) =>
    fetch(`${base}/api/records/documents/${id}/file`, { headers: { Authorization: `Bearer ${as.token}` } });

  test("comes back byte for byte, only to people allowed to see it", async () => {
    const { status, data } = await upload(users.patient, PDF, { name: "../../etc/\u0000pass\u202ewd.pdf" });
    assert.equal(status, 201);
    assert.equal(data.name, "....etcpasswd.pdf");

    for (const as of [users.patient, users.doctor]) {
      const res = await file(as, data.id);
      assert.equal(res.status, 200);
      assert.deepEqual(Buffer.from(await res.arrayBuffer()), PDF);
      assert.equal(res.headers.get("content-type"), "application/pdf");
      assert.equal(res.headers.get("content-disposition"), "attachment");
      assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    }
    for (const as of [users.other, users.otherDoctor]) assert.equal((await file(as, data.id)).status, 404);

    const list = (await call("GET", "/api/records", users.patient)).data.documents;
    assert.equal(list[0].id, data.id);
    assert.equal("data" in list[0], false);
  });

  test("the real file type decides, not its label", async () => {
    const html = Buffer.from("<script>alert(1)</script>");
    assert.equal((await upload(users.patient, html)).status, 422);
    assert.equal((await upload(users.patient, html, { type: "text/html" })).status, 422);
    assert.equal((await upload(users.patient, PDF, { type: "text/html" })).status, 422);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
    assert.equal((await upload(users.patient, png)).data.contentType, "image/png");
  });

  test("5 MB is fine, more is not", async () => {
    const max = Buffer.alloc(5 * 1024 * 1024);
    PDF.copy(max);
    assert.equal((await upload(users.patient, max)).status, 201);
    const over = await upload(users.patient, Buffer.concat([max, Buffer.from("x")]));
    assert.equal(over.status, 413);
    assert.match(over.message, /5 MB/);
  });

  test("a doctor can add to a patient's records; only the uploader can delete", async () => {
    assert.equal((await upload(users.otherDoctor, PDF, { patientId: users.patient.id })).status, 404);
    const { data } = await upload(users.doctor, PDF, { patientId: users.patient.id, name: "ECG.pdf" });
    await eventually(() => Notification.exists({ userId: users.patient.id, entityId: data.id }));
    const remove = (as) => call("DELETE", `/api/records/documents/${data.id}`, as);
    assert.equal((await remove(users.patient)).status, 404);
    assert.equal((await remove(users.doctor)).status, 200);
    assert.equal((await file(users.doctor, data.id)).status, 404);
  });

  test("patients can't file documents under another account", async () => {
    const { data } = await upload(users.patient, PDF, { patientId: users.other.id });
    const theirs = (await call("GET", "/api/records", users.other)).data.documents;
    assert.equal(theirs.some((d) => d.id === data.id), false);
  });
});

describe("reviews", () => {
  test("one honest review for each completed visit", async () => {
    await addUser("rated", { role: "doctor", approvalStatus: "approved" });
    const past = (patient, status, time) => addAppointment(users.rated, patient, { status, time, date: "2025-04-01" });
    const [first, second, pending] = [
      await past(users.patient, "completed", "09:00 AM"),
      await past(users.other, "completed", "09:30 AM"),
      await past(users.patient, "approved", "10:00 AM"),
    ];
    const review = (as, appointment, rating, comment) =>
      call("POST", "/api/reviews", as, { appointmentId: String(appointment._id), rating, comment });

    assert.equal((await review(users.other, first, 1)).status, 404);
    assert.equal((await review(users.patient, pending, 5)).status, 409);
    for (const rating of [0, 6, 4.5, "5"]) assert.equal((await review(users.patient, first, rating)).status, 422);

    const double = await Promise.all([review(users.patient, first, 5, "Great"), review(users.patient, first, 5, "Great")]);
    assert.deepEqual(double.map((r) => r.status).sort(), [201, 409]);
    assert.equal((await review(users.other, second, 4)).status, 201);

    const { data } = await call("GET", "/api/doctor/reviews", users.rated);
    assert.deepEqual([data.average, data.total], [4.5, 2]);
    assert.deepEqual(data.breakdown.map((b) => b.count), [1, 1, 0, 0, 0]);

    const listed = (await call("GET", "/api/doctor/all", users.patient)).data.find((d) => d._id === users.rated.id);
    assert.deepEqual(listed.rating, { average: 4.5, total: 2 });
    const mine = (await call("GET", "/api/appointments", users.patient)).data.find((a) => a._id === String(first._id));
    assert.equal(mine.myRating, 5);
  });
});

describe("moderator: users", () => {
  const list = async (query) => (await call("GET", `/api/moderator/users?${new URLSearchParams(query)}`, users.moderator));
  const setActive = (id, isActive) => call("PATCH", `/api/moderator/users/${id}/status`, users.moderator, { isActive });

  test("suspending locks the account out straight away, reactivating lets it back", async () => {
    await addUser("sam", { role: "patient" });
    await addAppointment(users.doctor, users.sam, { date: addDays(clinicDay(), 90) });
    await addAppointment(users.doctor, users.sam, { date: addDays(clinicDay(), -3), time: "05:00 PM" });

    const res = await setActive(users.sam.id, false);
    assert.equal(res.data.status, "suspended");
    assert.equal(res.data.upcomingAppointments, 1);
    assert.equal((await call("GET", "/api/auth/me", users.sam)).status, 401);
    assert.equal((await setActive(users.sam.id, false)).status, 409);
    assert.deepEqual((await list({ role: "patient", status: "suspended", search: "sam@" })).data.items.map((u) => u.name), ["sam name"]);

    assert.equal((await setActive(users.sam.id, true)).data.status, "active");
    assert.equal((await call("GET", "/api/auth/me", users.sam)).status, 200);
  });

  test("a suspended doctor can't be booked", async () => {
    await addUser("busy", { role: "doctor", approvalStatus: "approved" });
    await setActive(users.busy.id, false);
    assert.equal((await call("POST", "/api/appointments", users.patient, booking({ doctorId: users.busy.id }))).status, 404);
  });

  test("moderators can't be suspended or listed here", async () => {
    assert.equal((await setActive(users.moderator.id, false)).status, 404);
    assert.equal((await list({ role: "moderator" })).status, 422);
  });

  test("status and search filters", async () => {
    await addUser("waiting", { role: "doctor" });
    await addUser("refused", { role: "doctor", approvalStatus: "rejected" });
    for (const [key, status] of [["waiting", "pending"], ["refused", "rejected"], ["doctor", "active"]]) {
      const { data } = await list({ role: "doctor", status, search: users[key].email.toUpperCase() });
      assert.ok(data.items.some((u) => u.email === users[key].email));
      assert.ok(data.items.every((u) => u.status === status));
    }
    assert.equal((await list({ role: "patient", status: "pending" })).data.total, 0);
    // Symbols are text, not a pattern
    assert.equal((await list({ role: "patient", search: ".*" })).data.total, 0);
    assert.equal((await list({ role: "patient", search: "(" })).status, 200);
    assert.equal(JSON.stringify(await list({ role: "patient" })).includes("password"), false);
  });

  test("pages don't repeat or skip anyone", async () => {
    await User.insertMany(Array.from({ length: 45 }, (_, i) => ({ name: `Pager ${i}`, email: `pager${i}@test.local`, password: "x" })));
    const seen = [];
    for (const page of [1, 2, 3]) {
      const { data } = await list({ role: "patient", search: "pager", page });
      assert.equal(data.total, 45);
      assert.equal(data.pages, 3);
      seen.push(...data.items.map((u) => u.email));
    }
    assert.equal(new Set(seen).size, 45);
    assert.equal((await list({ role: "patient", page: 0 })).status, 422);
    assert.equal((await list({ role: "patient", page: "x" })).status, 422);
  });
});

describe("moderator: deleting accounts", () => {
  const remove = (id) => call("DELETE", `/api/moderator/users/${id}`, users.moderator);
  const writeFor = async (doctor, patient) => {
    await create("/api/prescriptions", doctor, prescription(patient));
    const { _id } = await create("/api/billing", doctor, bill(patient));
    await Bill.updateOne({ _id }, { $set: { status: "paid", paidAt: new Date() } });
    await create("/api/billing", doctor, bill(patient));
  };

  test("a deleted patient leaves nothing behind but paid bills", async () => {
    await addUser("leaver", { role: "patient" });
    await addUser("keeper", { role: "doctor", approvalStatus: "approved" });
    const { leaver, keeper } = users;
    const visit = await addAppointment(keeper, leaver, { date: addDays(clinicDay(), -3), status: "completed", diagnosis: "Private" });
    const next = await addAppointment(keeper, leaver, { date: tomorrow() });
    await addAppointment(keeper, users.other, { date: tomorrow(), time: "11:00 AM" });
    await writeFor(keeper, leaver);
    await create("/api/reviews", leaver, { appointmentId: String(visit._id), rating: 5, comment: "" });
    await FamilyMember.create({ ownerId: leaver.id, name: "Child", relation: "Child" });
    await Reminder.create({ patientId: leaver.id, prescriptionId: MISSING_ID, medicineName: "Med", dosage: "1", instructions: "x", scheduledFor: new Date() });
    await MedicalDocument.create({ patientId: leaver.id, uploadedBy: leaver.id, uploaderName: "x", name: "x", contentType: "application/pdf", size: 1, data: Buffer.from("x") });

    const res = await remove(leaver.id);
    assert.deepEqual([res.status, res.data], [200, { cancelledAppointments: 1 }]);

    const patientId = leaver.id;
    for (const Model of [Appointment, Prescription, Review, Reminder, MedicalDocument]) {
      assert.equal(await Model.countDocuments({ patientId }), 0, Model.modelName);
    }
    assert.equal(await FamilyMember.countDocuments({ ownerId: patientId }), 0);
    assert.equal(await Notification.countDocuments({ userId: patientId }), 0);
    assert.deepEqual((await Bill.find({ patientId })).map((b) => b.status), ["paid"]);

    // Locked out, and the email is free again
    assert.equal((await call("GET", "/api/auth/me", leaver)).status, 401);
    assert.equal((await call("POST", "/api/auth/login", null, { email: leaver.email, password: PASSWORD })).status, 401);
    assert.equal(await User.exists({ email: leaver.email }), null);

    // The doctor hears about it, and their own pages still open
    const notice = await eventually(() => Notification.findOne({ userId: keeper.id, entityId: next._id }));
    assert.match(notice.message, /leaver name's appointment/);
    assert.deepEqual((await call("GET", "/api/doctor/appointments", keeper)).data.length, 1);
    for (const path of ["patients", "queue", "stats", "earnings", "reviews"]) {
      assert.equal((await call("GET", `/api/doctor/${path}`, keeper)).status, 200, path);
    }
    const log = (await call("GET", "/api/moderator/activity?action=user_deleted", users.moderator)).data;
    assert.match(log.items[0].details, /Deleted patient leaver name/);
    assert.equal((await remove(leaver.id)).status, 404);
  });

  test("deleting a doctor cancels their visits, and patients keep their history", async () => {
    await addUser("retiree", { role: "doctor", approvalStatus: "approved" });
    await addUser("regular", { role: "patient" });
    const { retiree, regular } = users;
    const past = await addAppointment(retiree, regular, { date: addDays(clinicDay(), -3), status: "completed" });
    const missed = await addAppointment(retiree, regular, { date: addDays(clinicDay(), -2) });
    const next = await addAppointment(retiree, regular, { date: tomorrow(), holdsSlot: true });
    await writeFor(retiree, regular);
    await Leave.create({ doctorId: retiree.id, doctorName: retiree.name, startDate: "2030-02-01", endDate: "2030-02-02", reason: "x" });

    assert.deepEqual((await remove(retiree.id)).data, { cancelledAppointments: 1 });
    assert.equal((await call("GET", "/api/auth/me", retiree)).status, 401);
    assert.equal(await Leave.countDocuments({ doctorId: retiree.id }), 0);
    const statuses = await Promise.all([past, missed, next].map(async ({ _id }) => (await Appointment.findById(_id)).status));
    assert.deepEqual(statuses, ["completed", "cancelled", "cancelled"]);

    // Told about the visit to come, not the one from days ago
    assert.match((await emailTo(regular.email, /take place/)).text, /no longer at the clinic/);
    await eventually(() => Notification.exists({ userId: regular.id, entityId: next._id }));
    assert.equal(await Notification.countDocuments({ userId: regular.id, entityId: missed._id }), 0);

    const prescriptions = (await call("GET", "/api/prescriptions", regular)).data;
    assert.equal(prescriptions.length, 1);
    assert.equal((await call("GET", `/api/prescriptions/view/${prescriptions[0].id}`, regular)).status, 200);
    assert.equal((await call("GET", "/api/billing", regular)).data.length, 2);
    assert.equal((await call("GET", `/api/appointments/${past._id}`, regular)).data.doctor.name, "retiree name");
    assert.equal((await call("POST", "/api/appointments", regular, booking({ doctorId: retiree.id }))).status, 404);

    // A review can still be left, and the overview knows who it was about
    await create("/api/reviews", regular, { appointmentId: String(past._id), rating: 4, comment: "" });
    const { reviews } = (await call("GET", "/api/moderator/reports", users.moderator)).data;
    assert.equal(reviews.find((r) => r.patientName === "regular name").doctorName, "retiree name");
    assert.equal(await Notification.countDocuments({ userId: retiree.id }), 0);
  });

  test("moderators can't be deleted here", async () => {
    assert.equal((await remove(users.moderator.id)).status, 404);
    assert.equal((await call("GET", "/api/auth/me", users.moderator)).status, 200);
  });
});

describe("moderator: appointments and bills", () => {
  const list = async (query) => (await call("GET", `/api/moderator/appointments?${new URLSearchParams(query)}`, users.moderator)).data;

  test("sorted by time of day, with no medical details", async () => {
    await addUser("oversight", { role: "doctor", approvalStatus: "approved" });
    const day = addDays(clinicDay(), 100);
    const times = ["01:00 PM", "09:00 AM", "12:00 PM", "10:30 AM"];
    await Promise.all(times.map((time) => addAppointment(users.oversight, users.patient, { date: day, time, reason: "Private", diagnosis: "Private" })));

    const data = await list({ doctorId: users.oversight.id, from: day, to: day });
    assert.deepEqual(data.items.map((a) => a.time), ["09:00 AM", "10:30 AM", "12:00 PM", "01:00 PM"]);
    assert.equal(JSON.stringify(data).includes("Private"), false);
    assert.equal((await list({ doctorId: users.oversight.id, to: addDays(day, -1) })).total, 0);
    assert.equal((await list({ doctorId: users.oversight.id, search: users.patient.email })).total, 4);
    assert.equal((await list({ doctorId: users.oversight.id, search: "nobody" })).total, 0);
  });

  test("cancelling frees the slot and tells both sides why", async () => {
    const slot = freeSlot();
    const { _id } = await create("/api/appointments", users.patient, booking(slot));
    const cancel = (body) => call("PATCH", `/api/moderator/appointments/${_id}/cancel`, users.moderator, body);

    assert.equal((await cancel({})).status, 422, "a reason is required");
    assert.equal((await cancel({ reason: "Doctor is unwell" })).status, 200);
    assert.equal((await cancel({ reason: "Again" })).status, 409);

    for (const who of [users.patient, users.doctor]) {
      const note = await eventually(() => Notification.findOne({ userId: who.id, entityId: _id, title: "Appointment Cancelled" }));
      assert.match(note.message, /Doctor is unwell/);
    }
    const mine = (await call("GET", "/api/appointments", users.patient)).data.find((a) => a._id === _id);
    assert.equal(mine.cancelReason, "Doctor is unwell");
    await create("/api/appointments", users.other, booking(slot));
  });

  test("finished visits can't be cancelled", async () => {
    const { _id } = await addAppointment(users.doctor, users.patient, { date: "2025-03-01", status: "completed" });
    const res = await call("PATCH", `/api/moderator/appointments/${_id}/cancel`, users.moderator, { reason: "x" });
    assert.equal(res.status, 409);
  });

  test("bills show amounts but not what they were for", async () => {
    await addUser("payer", { role: "patient", name: "Zed Payer" });
    await addAppointment(users.doctor, users.payer, { date: "2025-03-02", status: "completed" });
    await create("/api/billing", users.doctor, bill(users.payer, { notes: "Secret note" }));

    const { data } = await call("GET", "/api/moderator/bills?search=zed&status=unpaid", users.moderator);
    assert.equal(data.total, 1);
    assert.equal(data.items[0].totalAmount, 500);
    assert.equal(/X-ray|Secret/.test(JSON.stringify(data)), false);

    const unpaid = await Bill.find({ status: "unpaid" });
    assert.deepEqual(data.totals.unpaid, { count: unpaid.length, amount: unpaid.reduce((sum, b) => sum + b.totalAmount, 0) });
  });
});

describe("moderator: announcements", () => {
  const inbox = async (who) =>
    (await call("GET", "/api/notifications?limit=100", who)).data.notifications.filter((n) => n.type === "announcement");

  test("only the chosen audience gets it, and edits and deletes follow", async () => {
    await addUser("lockedOut", { role: "doctor", approvalStatus: "approved", isActive: false });
    const socket = connectSocket(base, { auth: { token: users.doctor.token }, transports: ["websocket"], reconnection: false, forceNew: true });
    await once(socket, "connect");
    const refreshed = once(socket, "notification:refresh");

    const made = await create("/api/moderator/announcements", users.moderator, { title: "Holiday", message: "Closed Friday", audience: "doctors" });
    await refreshed;
    socket.close();

    assert.deepEqual((await inbox(users.doctor)).map((n) => n.message), ["Closed Friday"]);
    assert.equal((await inbox(users.patient)).length, 0);
    assert.equal(await Notification.countDocuments({ userId: users.lockedOut.id }), 0);
    assert.equal(made.recipients, await Notification.countDocuments({ entityId: made._id }));

    const path = `/api/moderator/announcements/${made._id}`;
    assert.equal((await call("PUT", path, users.moderator, { title: "Holiday", message: "Closed Monday", audience: "all" })).data.audience, "doctors");
    assert.equal((await inbox(users.doctor))[0].message, "Closed Monday");
    assert.equal((await call("DELETE", path, users.moderator)).status, 200);
    assert.equal((await inbox(users.doctor)).length, 0);
    assert.equal((await call("DELETE", path, users.moderator)).status, 404);
  });

  test("reaches doctors and patients, but not moderators", async () => {
    await create("/api/moderator/announcements", users.moderator, { title: "Hello", message: "All", audience: "all" });
    assert.equal((await inbox(users.doctor)).length, 1);
    assert.equal((await inbox(users.patient)).length, 1);
    assert.equal((await inbox(users.moderator)).length, 0);
  });

  test("refuses bad input", async () => {
    for (const change of [{ title: " " }, { message: "x".repeat(1001) }, { audience: "nobody" }]) {
      const res = await call("POST", "/api/moderator/announcements", users.moderator, { title: "t", message: "m", audience: "all", ...change });
      assert.equal(res.status, 422, JSON.stringify(change));
    }
  });
});

describe("moderator: reports and activity", () => {
  const report = async (days) => (await call("GET", `/api/moderator/reports?days=${days}`, users.moderator)).data;

  test("totals come from the database, for the chosen days only", async () => {
    const today = clinicDay();
    const [before, monthBefore] = [await report(7), await report(30)];
    await addUser("star", { role: "doctor", approvalStatus: "approved" });
    const visit = (daysAgo, status, time) => addAppointment(users.star, users.patient, { date: addDays(today, -daysAgo), status, time });
    await Promise.all([
      visit(0, "completed", "09:00 AM"), visit(6, "completed", "09:00 AM"), visit(7, "completed", "09:00 AM"),
      visit(1, "cancelled", "09:00 AM"),
    ]);
    const paid = (at) => Bill.create({
      patientId: users.patient.id, doctorId: users.star.id, patientName: "p", doctorName: "d", totalAmount: 100, status: "paid", paidAt: at,
    });
    // First and last moments of the first day, in Indian time
    await paid(startOfDay(addDays(today, -6)));
    await paid(new Date(startOfDay(addDays(today, -6)).getTime() - 1));

    const [week, month] = [await report(7), await report(30)];
    assert.equal(week.appointments.total - before.appointments.total, 2);
    assert.equal(month.appointments.total - monthBefore.appointments.total, 3);
    assert.equal(week.revenue.total - before.revenue.total, 100);
    assert.equal(month.revenue.total - monthBefore.revenue.total, 200);
    assert.equal(week.people.doctors - before.people.doctors, 1);

    assert.equal(week.appointments.byDay.length, 7);
    assert.equal(week.appointments.byDay.at(-1).day, today);
    assert.equal(week.revenue.byDay[0].value - before.revenue.byDay[0].value, 100);
    const cancelled = (r) => r.appointments.byStatus.find((s) => s.status === "cancelled").count;
    assert.equal(cancelled(week) - cancelled(before), 1);
    assert.equal(month.topDoctors.find((d) => d.id === users.star.id)?.completed, 3);
  });

  test("only whole, sensible ranges", async () => {
    assert.equal((await call("GET", "/api/moderator/reports?days=9999", users.moderator)).status, 422);
    assert.equal((await call("GET", "/api/moderator/reports", users.moderator)).data.appointments.byDay.length, 30);
  });

  test("every moderator action is logged with who did it", async () => {
    const actions = await Activity.distinct("action");
    assert.deepEqual([...Activity.ACTIONS].filter((action) => !actions.includes(action)), ["leave_rejected"]);

    const { _id } = await create("/api/leave", users.doctor, { startDate: "2031-01-01", endDate: "2031-01-02", reason: "x" });
    await call("PUT", `/api/leave/${_id}`, users.moderator, { status: "Rejected", rejectionReason: "Short staffed" });

    const { data } = await call("GET", "/api/moderator/activity?action=leave_rejected", users.moderator);
    assert.equal(data.total, 1);
    assert.equal(data.items[0].moderatorName, users.moderator.name);
    assert.match(data.items[0].details, /1 Jan 2031 to 2 Jan 2031\. Reason: Short staffed/);
    assert.equal((await call("GET", `/api/moderator/activity?moderatorId=${MISSING_ID}`, users.moderator)).data.total, 0);
  });
});

describe("passwords", () => {
  const forgot = (email) => call("POST", "/api/auth/forgot-password", null, { email });
  const reset = (token, password) => call("POST", "/api/auth/reset-password", null, { token, password });
  const login = (who, password) => call("POST", "/api/auth/login", null, { email: who.email, password });
  const tokenFor = async (who) => {
    outbox.length = 0;
    await forgot(who.email);
    return (await emailTo(who.email, /Reset/)).text.match(/reset-password#(\S+)/)[1];
  };
  // Tokens are dated in whole seconds
  const nextSecond = () => new Promise((resolve) => setTimeout(resolve, 1100));

  test("a reset link works once, and logs out every device", async () => {
    await addUser("forgetful", { role: "patient" });
    const token = await tokenFor(users.forgetful);
    assert.equal(JSON.stringify(await User.findById(users.forgetful.id).select("+resetTokenHash")).includes(token), false, "only a hash is saved");

    await nextSecond();
    assert.equal((await reset(token, "short")).status, 422);
    assert.equal((await reset(token, "a-new-password")).status, 200);
    assert.equal((await reset(token, "another-password")).status, 400, "used twice");

    assert.equal((await call("GET", "/api/auth/me", users.forgetful)).status, 401, "old login");
    assert.equal((await login(users.forgetful, PASSWORD)).status, 401);
    const { data } = await login(users.forgetful, "a-new-password");
    assert.equal((await call("GET", "/api/auth/me", data.token)).status, 200);
    await emailTo(users.forgetful.email, /was changed/);
  });

  test("old, replaced and made-up links don't work", async () => {
    await addUser("slow", { role: "patient" });
    const first = await tokenFor(users.slow);
    const second = await tokenFor(users.slow);
    assert.equal((await reset(first, "a-new-password")).status, 400, "replaced");
    await User.updateOne({ _id: users.slow.id }, { resetTokenExpires: new Date(Date.now() - 1) });
    assert.equal((await reset(second, "a-new-password")).status, 400, "expired");
    assert.equal((await reset("x".repeat(43), "a-new-password")).status, 400);
    assert.equal((await reset({ $ne: null }, "a-new-password")).status, 422);
    assert.equal((await login(users.slow, PASSWORD)).status, 200);
  });

  test("nobody can find out who has an account", async () => {
    outbox.length = 0;
    const [known, unknown] = [await forgot(users.other.email), await forgot("nobody@test.local")];
    assert.deepEqual([known.status, known.json], [unknown.status, unknown.json]);
    await emailTo(users.other.email, /Reset/);
    assert.equal(outbox.length, 1);
  });

  test("one inbox can't be flooded", async () => {
    for (let i = 0; i < 5; i += 1) assert.equal((await forgot("flood@test.local")).status, 200);
    assert.equal((await forgot("FLOOD@test.local")).status, 429);
  });

  test("changing it needs the current one", async () => {
    await addUser("careful", { role: "doctor", approvalStatus: "approved" });
    const change = (currentPassword) => call("PUT", "/api/auth/password", users.careful, { currentPassword, password: "a-new-password" });
    assert.equal((await change("wrong")).status, 400);
    await nextSecond();
    assert.equal((await change(PASSWORD)).status, 200);
    assert.equal((await call("GET", "/api/auth/me", users.careful)).status, 401);
    assert.equal((await login(users.careful, "a-new-password")).status, 200);
  });
});

describe("working hours", () => {
  const setHours = (availability, as = users.weekday) => call("PUT", "/api/profile/availability", as, { availability });
  const nextWeekday = (number) => {
    let day = addDays(clinicDay(), 7);
    while (new Date(`${day}T00:00:00Z`).getUTCDay() !== number) day = addDays(day, 1);
    return day;
  };
  const slotsOf = async (day) =>
    (await call("GET", `/api/appointments/slots?doctorId=${users.weekday.id}&date=${day}`, users.patient)).data;
  const book = (date, time) => call("POST", "/api/appointments", users.patient, booking({ doctorId: users.weekday.id, date, time }));

  test("only the doctor's own times are offered and booked", async () => {
    await addUser("weekday", { role: "doctor", approvalStatus: "approved" });
    const [sunday, monday] = [nextWeekday(0), nextWeekday(1)];
    assert.equal((await slotsOf(sunday)).slots.length, SLOTS.length, "every time until hours are set");

    assert.equal((await setHours([{ day: 1, from: "10:00 AM", to: "12:00 PM" }])).status, 200);
    assert.deepEqual((await slotsOf(monday)).slots.map((slot) => slot.time), ["10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM"]);
    assert.deepEqual(await slotsOf(sunday), { onLeave: false, dayOff: true, slots: [] });

    assert.match((await book(sunday, "10:00 AM")).json.message, /doesn't work that day/);
    assert.match((await book(monday, "09:00 AM")).json.message, /at that time/);
    const made = await book(monday, "10:00 AM");
    assert.equal(made.status, 201);
    const move = await call("PATCH", `/api/appointments/${made.data._id}/reschedule`, users.patient, { date: sunday, time: "10:00 AM" });
    assert.equal(move.status, 409);

    const listed = (await call("GET", "/api/doctor/all", users.patient)).data.find((doctor) => doctor._id === users.weekday.id);
    assert.deepEqual(listed.availability, [{ day: 1, from: "10:00 AM", to: "12:00 PM" }]);
  });

  test("refuses hours that make no sense", async () => {
    const good = { day: 1, from: "09:00 AM", to: "10:00 AM" };
    for (const bad of [[], [good, good], [{ ...good, day: 7 }], [{ ...good, from: "11:00 AM" }], [{ ...good, to: "10:07 AM" }], "always"]) {
      assert.equal((await setHours(bad)).status, 422, JSON.stringify(bad));
    }
  });
});

describe("emails", () => {
  test("a doctor hears whether they were approved", async () => {
    for (const [status, subject] of [["approved", /is approved/], ["rejected", /Your WellNest registration/]]) {
      await addUser(`hopeful${status}`, { role: "doctor" });
      const doctor = users[`hopeful${status}`];
      await call("PATCH", `/api/moderator/doctors/${doctor.id}/approval`, users.moderator, { status });
      await emailTo(doctor.email, subject);
    }
  });

  test("a patient hears when a visit is called off, but not why they booked it", async () => {
    outbox.length = 0;
    const { _id } = await create("/api/appointments", users.patient, booking({ reason: "Private matter" }));
    await call("PATCH", `/api/appointments/${_id}/status`, users.doctor, { status: "rejected" });
    const message = await emailTo(users.patient.email, /won't take place/);
    assert.equal(/Private matter/.test(message.html + message.text), false);
  });

  test("names can't add their own HTML", async () => {
    outbox.length = 0;
    await emailService.send("passwordChanged", { name: "<img src=x>", email: "html@test.local" });
    assert.equal(outbox[0].html.includes("<img"), false);
    assert.equal(outbox[0].html.includes("&#60;img"), true);
  });

  test("visits in the next 24 hours get one reminder", async () => {
    await addUser("reminded", { role: "patient" });
    await addUser("quiet", { role: "patient", emailReminders: false });
    await addUser("clinic", { role: "doctor", approvalStatus: "approved" });
    const day = addDays(clinicDay(), 200);
    const visit = (patient, time, fields) => addAppointment(users.clinic, patient, { date: day, time, ...fields });
    const due = await visit(users.reminded, "10:00 AM", { reason: "Private matter" });
    await visit(users.reminded, "05:00 PM");
    await visit(users.reminded, "11:00 AM", { status: "pending" });
    const quiet = await visit(users.quiet, "09:30 AM");

    const sent = () => outbox.filter((message) => /Reminder/.test(message.subject));
    const at = toInstant(addDays(day, -1), "11:30 AM");
    outbox.length = 0;
    await sendDueReminders(new Date(toInstant(addDays(day, -1), "09:00 AM").getTime()));
    assert.equal(sent().length, 0, "too early");

    await Promise.all([sendDueReminders(at), sendDueReminders(at)]);
    await sendDueReminders(at);
    assert.deepEqual(sent().map((message) => message.to.email), [users.reminded.email]);
    assert.match(sent()[0].text, /10:00 AM/);
    assert.equal(/Private/.test(sent()[0].text), false);
    // Turning emails off still leaves the notification in the app
    for (const { _id } of [due, quiet]) assert.equal(await Notification.countDocuments({ entityId: _id }), 1);
  });

  test("a reminder that couldn't be sent is tried again, and moving a visit starts over", async () => {
    await addUser("unlucky", { role: "patient" });
    const day = addDays(clinicDay(), 210);
    const { _id } = await addAppointment(users.clinic, users.unlucky, { date: day, time: "10:00 AM" });
    const at = toInstant(addDays(day, -1), "11:00 AM");
    const remindedAt = async () => (await Appointment.findById(_id)).remindedAt;

    const { deliver } = emailService;
    emailService.deliver = async () => { throw new Error("Brevo is down"); };
    await sendDueReminders(at);
    emailService.deliver = deliver;
    assert.equal(await remindedAt(), null);

    await sendDueReminders(at);
    assert.ok(await remindedAt());
    await call("PATCH", `/api/appointments/${_id}/reschedule`, users.unlucky, { date: addDays(day, 1), time: "10:00 AM" });
    assert.equal(await remindedAt(), null);
  });
});

describe("demos", () => {
  // Counts everything saved, by collection
  const census = async () => {
    const entries = Object.values(mongoose.connection.collections).map(async (c) => [c.name, await c.countDocuments()]);
    return Object.fromEntries(await Promise.all(entries));
  };
  const get = async (path, as) => {
    const res = await call("GET", path, as);
    assert.equal(res.status, 200, `${path}: ${JSON.stringify(res.json)}`);
    return res.data;
  };
  const start = async () => (await startDemo()).logins;
  let a;
  let b;

  test("a visitor gets a working clinic with every role", async () => {
    const res = await call("POST", "/api/demo");
    assert.equal(res.status, 201);
    a = res.data.logins;
    b = await start();

    assert.equal((await get("/api/auth/me", a.patient)).isDemo, true);
    assert.equal((await get("/api/auth/me", users.patient)).isDemo, false);
    for (const [role, paths] of Object.entries({
      patient: ["/api/doctor/all", "/api/appointments", "/api/prescriptions", "/api/patient/bills", "/api/family", "/api/reminders"],
      doctor: ["/api/doctor/patients", "/api/doctor/appointments", "/api/doctor/queue", "/api/billing", "/api/prescriptions", "/api/leave"],
    })) {
      for (const path of paths) assert.ok((await get(path, a[role])).length > 0, `${role} ${path} is empty`);
    }
    const report = await get("/api/moderator/reports", a.moderator);
    assert.ok(report.appointments.total > 20 && report.revenue.total > 0 && report.topDoctors.length > 0 && report.reviews.length > 0);
    assert.deepEqual(report.waiting, { doctors: 1, leaves: 1 });
    assert.equal((await get("/api/patient/queue", a.patient)).queues[0].position, 4 - 1);
    // Something left for the visitor to try
    assert.equal((await get("/api/patient/bills", a.patient)).filter(({ status }) => status === "unpaid").length, 1);
    assert.equal((await get("/api/appointments", a.patient)).filter(({ status, myRating }) => status === "completed" && !myRating).length, 1);
    const { documents } = await get(`/api/records?patientId=${a.patient.user.id}`, a.patient);
    assert.equal((await call("GET", `/api/records/documents/${documents[0].id}/file`, a.doctor)).type, "application/pdf");
  });

  test("demos and the real clinic never see each other", async () => {
    const outsiders = [["the other demo", b], ["the real clinic", { patient: users.patient, doctor: users.doctor, moderator: users.moderator }]];
    const ids = new Set((await User.find({ demoId: (await User.findById(a.patient.user.id)).demoId })).map((user) => String(user._id)));
    const [visit] = (await get("/api/moderator/appointments?status=pending", a.moderator)).items;
    const [leave] = (await get("/api/leave", a.moderator)).filter(({ status }) => status === "Pending");
    const [post] = (await get("/api/moderator/announcements", a.moderator)).items;
    const pending = (await get("/api/moderator/doctors?status=pending", a.moderator))[0];

    for (const [name, them] of outsiders) {
      // Nothing of demo A shows up in their lists
      for (const [role, path] of [
        ["patient", "/api/doctor/all"], ["moderator", "/api/moderator/doctors"], ["moderator", "/api/moderator/users?role=doctor"],
        ["moderator", "/api/moderator/users?role=patient&search=example.com"], ["moderator", "/api/moderator/appointments?search=Ravi"],
        ["moderator", "/api/moderator/bills"], ["moderator", "/api/moderator/announcements"], ["moderator", "/api/moderator/activity"],
        ["moderator", "/api/moderator/reports"], ["moderator", "/api/leave"],
      ]) {
        const text = JSON.stringify(await get(path, them[role]));
        for (const id of [...ids, visit.id, leave._id, post._id]) assert.equal(text.includes(id), false, `${name}: ${path}`);
      }
      // And they can't change or book anything in it, even knowing the ids
      for (const [role, method, path, body] of [
        ["patient", "POST", "/api/appointments", booking({ doctorId: a.doctor.user.id })],
        ["patient", "GET", `/api/appointments/slots?doctorId=${a.doctor.user.id}&date=${tomorrow()}`],
        ["moderator", "PATCH", `/api/moderator/users/${a.patient.user.id}/status`, { isActive: false }],
        ["moderator", "DELETE", `/api/moderator/users/${a.patient.user.id}`],
        ["moderator", "PATCH", `/api/moderator/doctors/${pending._id}/approval`, { status: "approved" }],
        ["moderator", "PATCH", `/api/moderator/appointments/${visit.id}/cancel`, { reason: "x" }],
        ["moderator", "PUT", `/api/leave/${leave._id}`, { status: "Approved" }],
        ["moderator", "PUT", `/api/moderator/announcements/${post._id}`, { title: "x", message: "x" }],
        ["moderator", "DELETE", `/api/moderator/announcements/${post._id}`],
        ["doctor", "GET", `/api/records?patientId=${a.patient.user.id}`],
      ]) {
        assert.equal((await call(method, path, them[role], body)).status, 404, `${name}: ${method} ${path}`);
      }
    }
    // The other way round as well
    const realDoctors = JSON.stringify(await get("/api/doctor/all", a.patient));
    assert.equal(realDoctors.includes(users.doctor.id), false);
    assert.equal((await call("POST", "/api/appointments", a.patient, booking())).status, 404);
    assert.equal((await call("PATCH", `/api/moderator/users/${users.patient.id}/status`, a.moderator, { isActive: false })).status, 404);
  });

  test("announcements, sign-ups and live updates stay in their own clinic", async () => {
    const posted = await create("/api/moderator/announcements", a.moderator, { title: "Demo only", message: "x", audience: "all" });
    const reached = await Notification.distinct("userId", { entityId: posted._id });
    const outside = await User.countDocuments({ _id: { $in: reached }, demoId: { $ne: (await User.findById(a.patient.user.id)).demoId } });
    assert.ok(reached.length > 0);
    assert.equal(outside, 0);

    const listen = async (as) => {
      const socket = connectSocket(base, { auth: { token: as.token }, transports: ["websocket"], reconnection: false, forceNew: true });
      await once(socket, "connect");
      socket.heard = [];
      socket.on("leave:new", (leave) => socket.heard.push(leave));
      return socket;
    };
    const sockets = [await listen(a.moderator), await listen(b.moderator), await listen(users.moderator)];
    await create("/api/leave", a.doctor, { startDate: addDays(clinicDay(), 30), endDate: addDays(clinicDay(), 30), reason: "x" });
    await eventually(() => sockets[0].heard.length === 1);
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.deepEqual(sockets.slice(1).map((socket) => socket.heard.length), [0, 0]);
    sockets.forEach((socket) => socket.close());

    const { status } = await call("POST", "/api/auth/register", null, {
      name: "Real Doctor", email: "real.doctor@test.local", password: PASSWORD, role: "doctor", specialty: "ENT", licenseNumber: "MH-1",
    });
    assert.equal(status, 201);
    const real = await User.findOne({ email: "real.doctor@test.local" });
    await eventually(() => Notification.exists({ userId: users.moderator.id, entityId: real._id }));
    assert.equal(await Notification.exists({ userId: a.moderator.user.id, entityId: real._id }), null);
  });

  test("nothing is emailed, and there is no password to use or change", async () => {
    outbox.length = 0;
    const [visit] = (await get("/api/moderator/appointments?status=approved", a.moderator)).items;
    await call("PATCH", `/api/moderator/appointments/${visit.id}/cancel`, a.moderator, { reason: "Test" });
    await call("POST", "/api/auth/forgot-password", null, { email: a.patient.user.email });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(outbox.length, 0);

    assert.equal((await call("POST", "/api/auth/login", null, { email: a.patient.user.email, password: "demo" })).status, 401);
    assert.equal((await call("PUT", "/api/auth/password", a.doctor, { currentPassword: "demo", password: PASSWORD })).status, 403);
  });

  test("everything in it is deleted after a day, and nothing else", async () => {
    await Demo.updateMany({}, { expiresAt: new Date(0) });
    await removeExpiredDemos();
    const before = await census();

    const logins = await start();
    assert.notDeepEqual(await census(), before);
    await removeExpiredDemos();
    assert.equal((await call("GET", "/api/auth/me", logins.patient)).status, 200, "still running");

    await Demo.updateMany({}, { expiresAt: new Date(0) });
    await removeExpiredDemos();
    assert.deepEqual(await census(), before);
    assert.equal((await call("GET", "/api/auth/me", logins.patient)).status, 401);
    assert.equal((await call("GET", "/api/auth/me", users.patient)).status, 200);
  });

  test("nobody can make them endlessly", async () => {
    let last;
    for (let i = 0; i < 10; i += 1) last = await call("POST", "/api/demo");
    assert.equal(last.status, 429);
  });
});
