const mongoose = require("mongoose");

const FamilyMemberSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true },
    relation: { type: String, required: true },
    phone: { type: String },
    dateOfBirth: { type: String }, // YYYY-MM-DD
    gender: { type: String, enum: ["male", "female", "other", null] },
    bloodGroup: { type: String },
    allergies: { type: String },
    // Removed members are kept, because past visits and bills refer to them
    isRemoved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FamilyMember", FamilyMemberSchema);
