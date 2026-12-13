const mongoose = require("mongoose");
const Review = require("./review.model");

const toRating = ({ average = 0, total = 0 } = {}) => ({
  average: Math.round(average * 10) / 10,
  total,
});

/** Average rating and number of reviews, keyed by doctor id. */
const getRatings = async (doctorIds) => {
  const rows = await Review.aggregate([
    { $match: { doctorId: { $in: doctorIds } } },
    { $group: { _id: "$doctorId", average: { $avg: "$rating" }, total: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), toRating(row)]));
};

const getDoctorReviews = async (doctorId) => {
  const id = new mongoose.Types.ObjectId(String(doctorId));
  const [ratings, counts, reviews] = await Promise.all([
    getRatings([id]),
    Review.aggregate([{ $match: { doctorId: id } }, { $group: { _id: "$rating", count: { $sum: 1 } } }]),
    Review.find({ doctorId: id }).sort({ createdAt: -1 }).limit(50),
  ]);

  return {
    ...(ratings.get(String(id)) ?? toRating()),
    breakdown: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: counts.find((row) => row._id === stars)?.count ?? 0,
    })),
    comments: reviews.map((review) => ({
      id: review._id,
      patientName: review.patientName,
      rating: review.rating,
      comment: review.comment,
      date: review.createdAt,
    })),
  };
};

module.exports = { getRatings, getDoctorReviews };
