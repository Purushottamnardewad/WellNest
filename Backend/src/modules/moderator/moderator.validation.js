const { z } = require("zod");
const { ACTIONS } = require("./activity.model");
const { objectId, text, isoDate } = require("../../utils/validators");

const doctorApprovalSchema = z.object({
  status: z.enum(["approved", "rejected"], "Status must be approved or rejected"),
});

const userStatusSchema = z.object({
  isActive: z.boolean("Choose whether the account is active"),
});

const cancelAppointmentSchema = z.object({
  reason: text("Reason", 300),
});

const announcementText = {
  title: text("Title", 120),
  message: text("Message", 1000),
};
const announcementSchema = z.object({
  ...announcementText,
  audience: z.enum(["all", "doctors", "patients"], "Choose who should see this"),
});
// Already delivered, so the audience can't change
const announcementEditSchema = z.object(announcementText);

// Filters in the URL. A blank one means no filter.
const blankAsMissing = (schema) => z.preprocess((value) => (value === "" ? undefined : value), schema.optional());
const list = {
  page: blankAsMissing(z.coerce.number("Page must be a number").int().min(1).max(100000)).transform((page) => page ?? 1),
  search: blankAsMissing(z.string("Search must be text").trim().max(100, "Search is too long")),
};

const pageQuery = z.object({ page: list.page });
const usersQuery = z.object({
  ...list,
  role: z.enum(["patient", "doctor"], "Role must be patient or doctor"),
  status: blankAsMissing(z.enum(["active", "pending", "rejected", "suspended"], "Unknown status")),
});
const appointmentsQuery = z.object({
  ...list,
  status: blankAsMissing(
    z.enum(["pending", "approved", "ongoing", "completed", "rejected", "cancelled"], "Unknown status")
  ),
  doctorId: blankAsMissing(objectId("Doctor")),
  from: blankAsMissing(isoDate("Start date")),
  to: blankAsMissing(isoDate("End date")),
});
const billsQuery = z.object({
  ...list,
  status: blankAsMissing(z.enum(["paid", "unpaid"], "Status must be paid or unpaid")),
});
const activityQuery = z.object({
  page: list.page,
  action: blankAsMissing(z.enum(ACTIONS, "Unknown action")),
  moderatorId: blankAsMissing(objectId("Moderator")),
});
const reportQuery = z.object({
  days: blankAsMissing(z.enum(["7", "30", "90"], "Choose 7, 30 or 90 days")).transform((days) => Number(days ?? 30)),
});

module.exports = {
  doctorApprovalSchema, userStatusSchema, cancelAppointmentSchema, announcementSchema, announcementEditSchema,
  pageQuery, usersQuery, appointmentsQuery, billsQuery, activityQuery, reportQuery,
};
