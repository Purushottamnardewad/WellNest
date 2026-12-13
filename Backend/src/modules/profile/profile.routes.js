const express = require("express");
const User = require("../users/user.model");
const verifyToken = require("../../middleware/verifyToken");
const requireRole = require("../../middleware/requireRole");
const validate = require("../../middleware/validate");
const { profileSchemas, availabilitySchema } = require("./profile.validation");
const { ageOn } = require("../../utils/clinicTime");
const { sendSuccess } = require("../../utils/response");

const router = express.Router();

const FIELDS = {
  patient: ["name", "email", "phone", "dateOfBirth", "gender", "bloodGroup", "allergies", "emailReminders"],
  doctor: [
    "name", "email", "phone", "specialty", "licenseNumber",
    "qualifications", "experienceYears", "consultationFee", "bio", "availability",
  ],
};

const present = (user) => ({
  ...Object.fromEntries(FIELDS[user.role].map((field) => [field, user[field] ?? null])),
  ...(user.role === "patient" ? { age: ageOn(user.dateOfBirth) } : {}),
});

const getProfile = async (req, res, next) => {
  try {
    return sendSuccess(res, 200, "Profile fetched successfully", present(await User.findById(req.user.id)));
  } catch (err) {
    return next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: req.body },
      { returnDocument: "after", runValidators: true }
    );
    return sendSuccess(res, 200, "Profile updated", present(user));
  } catch (err) {
    return next(err);
  }
};

router.use(verifyToken, requireRole(["patient", "doctor"]));

router.get("/", getProfile);
router.put("/", (req, res, next) => validate(profileSchemas[req.user.role])(req, res, next), updateProfile);
router.put("/availability", requireRole("doctor"), validate(availabilitySchema), updateProfile);

module.exports = router;
