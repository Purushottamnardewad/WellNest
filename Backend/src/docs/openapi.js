const { z } = require("zod");
const auth = require("../modules/auth/auth.validation");
const appointment = require("../modules/appointment/appointment.validation");
const billing = require("../modules/billing/billing.validation");
const family = require("../modules/family/family.validation");
const leave = require("../modules/leave/leave.validation");
const moderator = require("../modules/moderator/moderator.validation");
const payments = require("../modules/payments/payments.validation");
const prescription = require("../modules/prescription/prescription.validation");
const { profileSchemas, availabilitySchema } = require("../modules/profile/profile.validation");
const { reviewSchema } = require("../modules/reviews/review.validation");

const ANYONE = null;
const EVERYONE = ["patient", "doctor", "moderator"];
const P = ["patient"];
const D = ["doctor"];
const M = ["moderator"];
const PD = ["patient", "doctor"];

// [method, path, who may call it, what it does, { body, query, created }]
// A test checks this against the real routes and who they let in.
const ROUTES = {
  Account: [
    ["post", "/auth/register", ANYONE, "Sign up as a patient or doctor. Doctors wait for approval.", { body: auth.registerSchema, created: true }],
    ["post", "/auth/login", ANYONE, "Log in. Returns the token to send with other requests.", { body: auth.loginSchema }],
    ["post", "/auth/forgot-password", ANYONE, "Email a link to reset the password. The answer is the same whether or not the account exists.", { body: auth.forgotPasswordSchema }],
    ["post", "/auth/reset-password", ANYONE, "Choose a new password with the token from the email.", { body: auth.resetPasswordSchema }],
    ["put", "/auth/password", EVERYONE, "Change the password. Logs out every device.", { body: auth.changePasswordSchema }],
    ["get", "/auth/me", EVERYONE, "Who is logged in."],
    ["get", "/profile", PD, "Own profile."],
    ["put", "/profile", PD, "Update own profile. Doctors send different fields, see the app.", { body: profileSchemas.patient }],
    ["put", "/profile/availability", D, "Set working days and hours.", { body: availabilitySchema }],
    ["post", "/demo", ANYONE, "Start a private demo clinic. Returns a login for each role.", { created: true }],
  ],
  Appointments: [
    ["get", "/doctor/all", EVERYONE, "Doctors who can be booked, with fees, hours and ratings."],
    ["get", "/appointments/slots", P, "Times a doctor still has free on a day.", { query: appointment.slotsQuerySchema }],
    ["get", "/appointments", P, "Own appointments, family included."],
    ["post", "/appointments", P, "Book an appointment.", { body: appointment.createAppointmentSchema, created: true }],
    ["get", "/appointments/{id}", PD, "One appointment. Health details open up once the doctor accepts."],
    ["patch", "/appointments/{id}/cancel", P, "Cancel, until it starts."],
    ["patch", "/appointments/{id}/reschedule", P, "Move to another time. The doctor confirms again.", { body: appointment.rescheduleSchema }],
    ["patch", "/appointments/{id}/status", D, "Accept, reject, start, complete or cancel.", { body: appointment.appointmentStatusSchema }],
    ["put", "/appointments/{id}/notes", D, "Save the diagnosis and notes of a visit.", { body: appointment.visitNotesSchema }],
    ["post", "/reviews", P, "Review a completed visit, once.", { body: reviewSchema, created: true }],
  ],
  Patients: [
    ["get", "/patient/appointments", P, "Own appointments, for the dashboard."],
    ["get", "/patient/bills", P, "Own bills."],
    ["get", "/patient/queue", P, "Place in today's queues."],
    ["get", "/patient/queue-position", P, "Same as /patient/queue, for older clients."],
    ["get", "/family", P, "Family members."],
    ["post", "/family", P, "Add a family member, up to 10.", { body: family.familyMemberSchema, created: true }],
    ["put", "/family/{id}", P, "Update a family member.", { body: family.familyMemberSchema }],
    ["delete", "/family/{id}", P, "Remove a family member. Past visits are kept."],
    ["get", "/reminders", P, "Medicine reminders, from a week ago to a month ahead."],
    ["patch", "/reminders/{id}/status", P, "Mark a medicine as taken or skipped."],
  ],
  "Medical records": [
    ["get", "/records", PD, "Visits, prescriptions and documents of one person. Pass patientId, and familyMemberId for a family member."],
    ["post", "/records/documents", PD, "Upload a PDF, JPG or PNG of up to 5 MB as the request body."],
    ["get", "/records/documents/{id}/file", PD, "Download a document."],
    ["delete", "/records/documents/{id}", PD, "Delete a document you uploaded."],
    ["get", "/prescriptions", PD, "Own prescriptions, received or written."],
    ["post", "/prescriptions", D, "Write a prescription, with optional reminders.", { body: prescription.createPrescriptionSchema, created: true }],
    ["get", "/prescriptions/view/{id}", PD, "Prescription as a PDF, to show."],
    ["get", "/prescriptions/download/{id}", PD, "Prescription as a PDF, to save."],
  ],
  Doctors: [
    ["get", "/doctor/patients", D, "Everyone the doctor treats."],
    ["get", "/doctor/stats", D, "Today's numbers."],
    ["get", "/doctor/queue", D, "Today's queue, in time order."],
    ["post", "/doctor/call-next", D, "Finish the current patient and call the next."],
    ["post", "/doctor/appointments/call-next", D, "Same as /doctor/call-next, for older clients."],
    ["get", "/doctor/appointments", D, "All appointments with the doctor."],
    ["patch", "/doctor/appointments/{id}", D, "Same as /appointments/{id}/status, for older clients.", { body: appointment.appointmentStatusSchema }],
    ["get", "/doctor/earnings", D, "Earnings today, this month and in total."],
    ["get", "/doctor/reviews", D, "Reviews and average rating."],
    ["get", "/leave", ["doctor", "moderator"], "Leave requests. Doctors see their own."],
    ["post", "/leave", D, "Request leave.", { body: leave.createLeaveSchema, created: true }],
    ["put", "/leave/{id}", M, "Approve or reject leave.", { body: leave.leaveStatusSchema }],
  ],
  Billing: [
    ["get", "/billing", PD, "Own bills, received or written."],
    ["post", "/billing", D, "Bill a patient. The server works out the total.", { body: billing.createBillSchema, created: true }],
    ["post", "/payments/create-order", P, "Start a Razorpay payment for a bill.", { body: payments.createOrderSchema, created: true }],
    ["post", "/payments/verify", P, "Check Razorpay's signature and mark the bill as paid.", { body: payments.verifyPaymentSchema }],
    ["post", "/payments/webhook", ANYONE, "Called by Razorpay when a payment goes through. Needs Razorpay's signature instead of a login."],
  ],
  Moderators: [
    ["get", "/moderator/reports", M, "Totals for the last 7, 30 or 90 days.", { query: moderator.reportQuery }],
    ["get", "/moderator/doctors", M, "Doctors by approval status."],
    ["patch", "/moderator/doctors/{id}/approval", M, "Approve or reject a doctor.", { body: moderator.doctorApprovalSchema }],
    ["get", "/moderator/users", M, "Search patients or doctors.", { query: moderator.usersQuery }],
    ["patch", "/moderator/users/{id}/status", M, "Suspend or reactivate an account.", { body: moderator.userStatusSchema }],
    ["delete", "/moderator/users/{id}", M, "Delete a patient or doctor for good, and cancel their open appointments."],
    ["get", "/moderator/appointments", M, "Search all appointments. Medical details are left out.", { query: moderator.appointmentsQuery }],
    ["patch", "/moderator/appointments/{id}/cancel", M, "Cancel an appointment with a reason.", { body: moderator.cancelAppointmentSchema }],
    ["get", "/moderator/bills", M, "Search all bills. What they were for is left out.", { query: moderator.billsQuery }],
    ["get", "/moderator/announcements", M, "Announcements, newest first.", { query: moderator.pageQuery }],
    ["post", "/moderator/announcements", M, "Send an announcement.", { body: moderator.announcementSchema, created: true }],
    ["put", "/moderator/announcements/{id}", M, "Edit an announcement everywhere it was sent.", { body: moderator.announcementEditSchema }],
    ["delete", "/moderator/announcements/{id}", M, "Delete an announcement everywhere."],
    ["get", "/moderator/activity", M, "What moderators have done.", { query: moderator.activityQuery }],
  ],
  Notifications: [
    ["get", "/notifications", EVERYONE, "Own notifications, in pages."],
    ["get", "/notifications/unread-count", EVERYONE, "Number of unread notifications."],
    ["patch", "/notifications/read-all", EVERYONE, "Mark all as read."],
    ["patch", "/notifications/{id}/read", EVERYONE, "Mark one as read."],
    ["delete", "/notifications/{id}", EVERYONE, "Delete one."],
  ],
};

// The same schemas that check requests, so the docs can't drift from the code
const toJsonSchema = (schema) => {
  const { $schema, ...json } = z.toJSONSchema(schema, { io: "input", unrepresentable: "any", target: "openapi-3.0" });
  return json;
};

const toParameters = (schema) => {
  const { properties = {}, required = [] } = toJsonSchema(schema);
  return Object.entries(properties).map(([name, property]) => ({
    name, in: "query", required: required.includes(name), schema: property,
  }));
};

const answer = (description) => ({ description, content: { "application/json": { schema: { $ref: "#/components/schemas/Answer" } } } });

const toOperation = (tag, [method, path, roles, summary, { body, query, created } = {}]) => {
  const parameters = [
    ...(path.includes("{id}") ? [{ name: "id", in: "path", required: true, schema: { type: "string" } }] : []),
    ...(query ? toParameters(query) : []),
  ];
  return {
    tags: [tag],
    summary,
    description: roles ? `Who: ${roles.join(", ")}` : "No login needed",
    security: roles ? [{ token: [] }] : [],
    ...(parameters.length ? { parameters } : {}),
    ...(body ? { requestBody: { required: true, content: { "application/json": { schema: toJsonSchema(body) } } } } : {}),
    responses: {
      [created ? 201 : 200]: answer("It worked"),
      ...(roles ? { 401: answer("Not logged in"), 403: answer("Wrong role") } : {}),
      ...(path.includes("{id}") ? { 404: answer("Doesn't exist, or isn't yours to see") } : {}),
      ...(body || query ? { 422: answer("Something in the request isn't valid") } : {}),
    },
    "x-roles": roles,
  };
};

const paths = {};
for (const [tag, routes] of Object.entries(ROUTES)) {
  for (const route of routes) {
    const [method, path] = route;
    paths[`/api${path}`] = { ...paths[`/api${path}`], [method]: toOperation(tag, route) };
  }
}

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "WellNest API",
    version: "1.0.0",
    description:
      "To try it here: run POST /api/demo, copy one of the tokens and paste it under Authorize. " +
      "Every answer has the same shape: success, message and data.",
  },
  paths,
  components: {
    securitySchemes: { token: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
    schemas: {
      Answer: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: { description: "What was asked for" },
          errors: { type: "object", description: "What's wrong, by field", additionalProperties: { type: "string" } },
        },
      },
    },
  },
};
