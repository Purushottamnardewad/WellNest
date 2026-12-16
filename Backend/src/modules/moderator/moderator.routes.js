const express = require("express");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const moderator = require("./moderator.controller");
const announcements = require("./announcement.controller");
const schemas = require("./moderator.validation");

const { query } = validate;
const router = express.Router();

router.use(verifyToken, requireRole("moderator"));

router.get("/reports", query(schemas.reportQuery), moderator.getReports);

router.get("/doctors", moderator.getDoctors);
router.patch("/doctors/:id/approval", validate(schemas.doctorApprovalSchema), moderator.setDoctorApproval);

router.get("/users", query(schemas.usersQuery), moderator.getUsers);
router.patch("/users/:id/status", validate(schemas.userStatusSchema), moderator.setUserStatus);
router.delete("/users/:id", moderator.deleteUser);

router.get("/appointments", query(schemas.appointmentsQuery), moderator.getAppointments);
router.patch("/appointments/:id/cancel", validate(schemas.cancelAppointmentSchema), moderator.cancelAppointment);

router.get("/bills", query(schemas.billsQuery), moderator.getBills);

router.get("/announcements", query(schemas.pageQuery), announcements.getAnnouncements);
router.post("/announcements", validate(schemas.announcementSchema), announcements.postAnnouncement);
router.put("/announcements/:id", validate(schemas.announcementEditSchema), announcements.editAnnouncement);
router.delete("/announcements/:id", announcements.deleteAnnouncement);

router.get("/activity", query(schemas.activityQuery), moderator.getActivity);

module.exports = router;
