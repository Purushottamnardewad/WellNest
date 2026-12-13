const Announcement = require("./announcement.model");
const User = require("../users/user.model");
const { inClinicOf } = require("../../utils/clinic");
const { record } = require("./activity.service");
const { paginate } = require("../../utils/paginate");
const notificationService = require("../notification/notification.service");
const { sendSuccess, sendError } = require("../../utils/response");

const DOCTORS = { role: "doctor", approvalStatus: "approved" };
const PATIENTS = { role: "patient" };
const AUDIENCES = {
  all: { $or: [DOCTORS, PATIENTS] },
  doctors: DOCTORS,
  patients: PATIENTS,
};

const getAnnouncements = async (req, res, next) => {
  try {
    const data = await paginate(Announcement, inClinicOf(req.user), { page: req.query.page });
    return sendSuccess(res, 200, "Announcements fetched successfully", data);
  } catch (err) {
    return next(err);
  }
};

const postAnnouncement = async (req, res, next) => {
  try {
    const { title, message, audience } = req.body;
    const userIds = await User.distinct("_id", {
      ...AUDIENCES[audience],
      ...inClinicOf(req.user),
      isActive: { $ne: false },
    });

    const announcement = await Announcement.create({
      demoId: req.user.demoId,
      title,
      message,
      audience,
      postedBy: req.user.id,
      postedByName: req.user.name,
      recipients: userIds.length,
    });
    await notificationService.notifyMany(userIds, {
      title,
      message,
      type: "announcement",
      entityType: "announcement",
      entityId: announcement._id,
    });

    await record(req.user, "announcement_posted", `Posted "${title}" to ${audience === "all" ? "everyone" : audience}`, announcement._id);
    return sendSuccess(res, 201, "Announcement posted", announcement);
  } catch (err) {
    return next(err);
  }
};

const editAnnouncement = async (req, res, next) => {
  try {
    const { title, message } = req.body;
    const announcement = await Announcement.findOneAndUpdate(
      { _id: req.params.id, ...inClinicOf(req.user) },
      { $set: { title, message } },
      { returnDocument: "after" }
    );
    if (!announcement) {
      return sendError(res, 404, "Announcement not found");
    }

    await notificationService.updateAbout(announcement._id, { title, message });
    await record(req.user, "announcement_edited", `Edited "${title}"`, announcement._id);
    return sendSuccess(res, 200, "Announcement updated", announcement);
  } catch (err) {
    return next(err);
  }
};

const deleteAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findOneAndDelete({ _id: req.params.id, ...inClinicOf(req.user) });
    if (!announcement) {
      return sendError(res, 404, "Announcement not found");
    }

    await notificationService.updateAbout(announcement._id, { isDeleted: true, deletedAt: new Date() });
    await record(req.user, "announcement_deleted", `Deleted "${announcement.title}"`, announcement._id);
    return sendSuccess(res, 200, "Announcement deleted");
  } catch (err) {
    return next(err);
  }
};

module.exports = { getAnnouncements, postAnnouncement, editAnnouncement, deleteAnnouncement };
