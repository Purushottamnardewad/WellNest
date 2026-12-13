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

const tomorrow = () => new Date(Date.now() + 36 * 3600 * 1000).toISOString().slice(0, 10);

const booking = (extra = {}) => ({
  doctorId: users.doctor.id,
  type: "in-person",
  date: tomorrow(),
  time: "09:30 AM",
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
  await User.init();

  await addUser("patient", { role: "patient" });
  await addUser("other", { role: "patient" });
  await addUser("doctor", { role: "doctor", approvalStatus: "approved", specialty: "Cardiology" });
  await addUser("otherDoctor", { role: "doctor", approvalStatus: "approved" });
  await addUser("moderator", { role: "moderator" });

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
    const Reminder = mongoose.model("MedicationReminder");
    const count = await eventually(() => Reminder.countDocuments({ patientId: users.other.id }));
    assert.ok(count <= 365, `${count} reminders`);
  });
});

describe("bills and payments", () => {
  let orders;
  const original = razorpay.orders.create;

  before(() => {
    orders = [];
    razorpay.orders.create = async (options) => {
      orders.push(options);
      return { id: `order_${orders.length}`, amount: options.amount, currency: options.currency };
    };
  });
  after(() => {
    razorpay.orders.create = original;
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

  test("the doctor queue still advances", async () => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const base_ = { patientId: users.patient.id, bookedBy: users.patient.id, doctorId: users.otherDoctor.id, doctorName: "x", type: "phone", date: today, status: "approved" };
    const [first, second] = await Appointment.create([{ ...base_, time: "09:00 AM" }, { ...base_, time: "02:00 PM" }], { ordered: true });
    const next = () => call("POST", "/api/doctor/call-next", users.otherDoctor, {});
    assert.equal((await next()).data.nextAppointmentId, first._id.toString());
    const res = await next();
    assert.equal(res.data.completedAppointmentId, first._id.toString());
    assert.equal(res.data.nextAppointmentId, second._id.toString());
  });
});
