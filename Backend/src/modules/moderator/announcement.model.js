const mongoose = require("mongoose");

const AnnouncementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    audience: { type: String, enum: ["all", "doctors", "patients"], required: true },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    postedByName: { type: String, required: true },
    recipients: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Announcement", AnnouncementSchema);
