const express = require("express");
const { z } = require("zod");
const Review = require("./review.model");
const Appointment = require("../appointment/appointment.model");
const notificationService = require("../notification/notification.service");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const { objectId } = require("../../utils/validators");
const { sendSuccess, sendError } = require("../../utils/response");

const router = express.Router();

const reviewSchema = z.object({
  appointmentId: objectId("Appointment"),
  rating: z.number("Choose a rating").int("Choose a rating").min(1, "Choose a rating").max(5, "Choose a rating"),
  comment: z.string().trim().max(500, "Comment is too long").default(""),
});

const createReview = async (req, res, next) => {
  try {
    const { appointmentId, rating, comment } = req.body;

    const appointment = await Appointment.findOne({ _id: appointmentId, patientId: req.user.id });
    if (!appointment) {
      return sendError(res, 404, "Appointment not found");
    }
    if (appointment.status !== "completed") {
      return sendError(res, 409, "You can review a doctor after the visit is completed");
    }

    const review = await Review.create({
      appointmentId,
      patientId: req.user.id,
      doctorId: appointment.doctorId,
      patientName: req.user.name,
      rating,
      comment,
    });

    notificationService.notifyUser({
      userId: appointment.doctorId,
      title: "New Review",
      message: `${req.user.name} gave you ${rating} out of 5.`,
      type: "review",
      entityType: "review",
      entityId: review._id,
      actionUrl: "/doctor/reviews",
    });

    return sendSuccess(res, 201, "Thank you for your review", { rating, comment });
  } catch (err) {
    if (err.code === 11000) return sendError(res, 409, "You have already reviewed this visit");
    return next(err);
  }
};

router.post("/", verifyToken, requireRole("patient"), validate(reviewSchema), createReview);

module.exports = router;
