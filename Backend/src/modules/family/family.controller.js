const FamilyMember = require("./family.model");
const Appointment = require("../appointment/appointment.model");
const { ageOn, clinicDay, appointmentDayRange } = require("../../utils/clinicTime");
const { sendSuccess, sendError } = require("../../utils/response");

const MAX_MEMBERS = 10;

const present = (member) => ({
  id: member._id,
  name: member.name,
  relation: member.relation,
  phone: member.phone,
  dateOfBirth: member.dateOfBirth,
  age: ageOn(member.dateOfBirth),
  gender: member.gender,
  bloodGroup: member.bloodGroup,
  allergies: member.allergies,
});

const findMine = (req) =>
  FamilyMember.findOne({ _id: req.params.id, ownerId: req.user.id, isRemoved: false });

const upcomingFor = (memberId) => ({
  familyMemberId: memberId,
  status: { $in: ["pending", "approved", "ongoing"] },
  date: { $gte: appointmentDayRange(clinicDay()).$gte },
});

const getFamily = async (req, res, next) => {
  try {
    const members = await FamilyMember.find({ ownerId: req.user.id, isRemoved: false }).sort({ createdAt: 1 });
    return sendSuccess(res, 200, "Family members fetched successfully", members.map(present));
  } catch (err) {
    return next(err);
  }
};

const addFamilyMember = async (req, res, next) => {
  try {
    if ((await FamilyMember.countDocuments({ ownerId: req.user.id, isRemoved: false })) >= MAX_MEMBERS) {
      return sendError(res, 409, `You can add up to ${MAX_MEMBERS} family members`);
    }

    const member = await FamilyMember.create({ ...req.body, ownerId: req.user.id });
    return sendSuccess(res, 201, "Family member added", present(member));
  } catch (err) {
    return next(err);
  }
};

const updateFamilyMember = async (req, res, next) => {
  try {
    const member = await findMine(req);
    if (!member) {
      return sendError(res, 404, "Family member not found");
    }

    member.set(req.body);
    await member.save();

    // Doctors should see the corrected name on visits that haven't happened yet
    await Appointment.updateMany(upcomingFor(member._id), {
      $set: { bookedForName: member.name, relation: member.relation },
    });

    return sendSuccess(res, 200, "Family member updated", present(member));
  } catch (err) {
    return next(err);
  }
};

const removeFamilyMember = async (req, res, next) => {
  try {
    const member = await findMine(req);
    if (!member) {
      return sendError(res, 404, "Family member not found");
    }

    if (await Appointment.exists(upcomingFor(member._id))) {
      return sendError(res, 409, `Cancel ${member.name}'s upcoming appointments first`);
    }

    member.isRemoved = true;
    await member.save();
    return sendSuccess(res, 200, "Family member removed");
  } catch (err) {
    return next(err);
  }
};

module.exports = { getFamily, addFamilyMember, updateFamilyMember, removeFamilyMember };
