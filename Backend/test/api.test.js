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
const User = require("../src/modules/users/user.model");
const Bill = require("../src/modules/billing/bill.model");
const Appointment = require("../src/modules/appointment/appointment.model");
const Notification = require("../src/modules/notification/notification.model");
const Reminder = require("../src/modules/reminder/reminder.model");
const Leave = require("../src/modules/leave/leave.model");
const { SLOTS, clinicDay, addDays, startOfDay, toInstant } = require("../src/utils/clinicTime");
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
  relation: "Self",
  bookedForName: null,
  specialty: "",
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
  await Promise.all([User.init(), Appointment.init()]);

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

describe("access by role", () => {
  const P = "patient";
  const D = "doctor";
  const M = "moderator";
  const id = MISSING_ID;

  // [method, path, roles allowed in]
  const routes = [
    ["GET", "/api/auth/me", [P, D, M]],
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
    ["GET", "/api/patient/profile", [P]],
    ["GET", "/api/doctor/all", [P, D, M]],
    ["GET", "/api/doctor/patients", [D]],
    ["GET", `/api/doctor/patients/${id}`, [D]],
    ["GET", "/api/doctor/profile", [D]],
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
    ["GET", "/api/leave", [D, M]],
    ["POST", "/api/leave", [D]],
    ["PUT", `/api/leave/${id}`, [M]],
    ["GET", "/api/notifications", [P, D, M]],
    ["GET", "/api/notifications/unread-count", [P, D, M]],
    ["PATCH", "/api/notifications/read-all", [P, D, M]],
    ["PATCH", `/api/notifications/${id}/read`, [P, D, M]],
    ["DELETE", `/api/notifications/${id}`, [P, D, M]],
    ["GET", "/api/reminders", [P]],
    ["PATCH", `/api/reminders/${id}/status`, [P]],
  ];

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
    const public_ = ["POST /api/auth/register", "POST /api/auth/login"];
    const covered = new Set(routes.map(([m, p]) => `${m} ${p.replace(id, ":id")}`));
    const sameRouter = `POST /api/${mounts.billing[1]}`; // same router as /api/billing
    const missing = found.filter((r) => !covered.has(r) && !public_.includes(r) && r !== sameRouter);
    assert.deepEqual(missing, []);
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
    assert.equal((await call("GET", "/api/doctor/profile", generateToken({ id: insertedId, role: "doctor" }))).status, 401);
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
    for (const [path, who] of [["/api/doctor/profile", "doctor"], ["/api/auth/me", "patient"], [`/api/doctor/patients/${users.patient.id}`, "doctor"]]) {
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
    assert.equal((await call("GET", `/api/doctor/patients/${users.patient.id}`, stranger)).status, 404);
    assert.equal((await call("GET", "/api/prescriptions", stranger)).data.length, 0);
    assert.equal((await call("GET", `/api/prescriptions?patientId=${users.patient.id}`, stranger)).status, 404);
    assert.equal((await call("GET", `/api/prescriptions/view/${id}`, stranger)).status, 404);
    assert.equal((await call("POST", "/api/prescriptions", stranger, prescription(users.patient))).status, 404);
    assert.equal((await call("POST", "/api/billing", stranger, bill(users.patient))).status, 404);
  });

  test("accepting an appointment gives access", async () => {
    await addUser("newDoctor", { role: "doctor", approvalStatus: "approved" });
    const { _id } = await create("/api/appointments", users.patient, booking({ doctorId: users.newDoctor.id }));
    const see = async () => (await call("GET", `/api/doctor/patients/${users.patient.id}`, users.newDoctor)).status;
    assert.equal(await see(), 404);
    await call("PATCH", `/api/appointments/${_id}/status`, users.newDoctor, { status: "approved" });
    assert.equal(await see(), 200);
    // Other doctors' prescriptions for that patient become readable, but aren't listed as their own
    const history = await call("GET", `/api/prescriptions?patientId=${users.patient.id}`, users.newDoctor);
    assert.ok(history.data.length > 0);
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
    await addUser("earner", { role: "doctor", approvalStatus: "approved" });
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
    assert.equal(stub.created, 1);
  });
});
