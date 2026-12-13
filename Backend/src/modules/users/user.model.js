const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Never returned unless a query asks for it with .select("+password")
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["patient", "doctor", "moderator"],
      default: "patient",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    // Doctors start as pending, including any saved before approval existed.
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default() {
        return this.role === "doctor" ? "pending" : "approved";
      },
    },
    approvalReviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvalReviewedAt: { type: Date },
    phone: { type: String },

    // Patients
    dateOfBirth: { type: String }, // YYYY-MM-DD
    gender: { type: String, enum: ["male", "female", "other", null] },
    bloodGroup: { type: String },
    allergies: { type: String },

    // Doctors. Specialty and license are what the moderator checked.
    specialty: { type: String, trim: true },
    licenseNumber: { type: String, trim: true },
    qualifications: { type: String },
    experienceYears: { type: Number },
    consultationFee: { type: Number },
    bio: { type: String },
  },
  { timestamps: true }
);

// Why this account can't be used right now, or null if it can.
UserSchema.methods.accessProblem = function accessProblem() {
  if (!this.isActive) return "This account has been suspended.";
  if (this.approvalStatus === "pending") {
    return "Your account is waiting for approval by a moderator.";
  }
  if (this.approvalStatus === "rejected") {
    return "Your doctor registration was not approved.";
  }
  return null;
};

module.exports = mongoose.model("User", UserSchema);
