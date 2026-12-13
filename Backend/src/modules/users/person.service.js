const User = require("./user.model");
const FamilyMember = require("../family/family.model");
const { ageOn } = require("../../utils/clinicTime");

/**
 * Care is given to a person, not an account. A person is an account holder
 * (familyMemberId is null) or one of their family members. Records, bills and
 * prescriptions are kept apart for each person.
 */
const toPerson = (account, member) => {
  const self = member ?? account;
  return {
    patientId: account._id,
    familyMemberId: member?._id ?? null,
    name: self.name,
    relation: member?.relation ?? null,
    accountName: account.name,
    email: account.email,
    phone: self.phone || account.phone || null,
    dateOfBirth: self.dateOfBirth ?? null,
    age: ageOn(self.dateOfBirth),
    gender: self.gender ?? null,
    bloodGroup: self.bloodGroup ?? null,
    allergies: self.allergies ?? null,
  };
};

/** Looks a person up, or returns null. Removed members only count for old records. */
const findPerson = async (patientId, familyMemberId = null, { includeRemoved = false } = {}) => {
  const account = await User.findOne({ _id: patientId, role: "patient" });
  if (!account) return null;
  if (!familyMemberId) return toPerson(account);

  const member = await FamilyMember.findOne({
    _id: familyMemberId,
    ownerId: account._id,
    ...(includeRemoved ? {} : { isRemoved: false }),
  });
  return member && toPerson(account, member);
};

/** The same for many people at once, skipping any that no longer exist. */
const findPeople = async (refs) => {
  const [accounts, members] = await Promise.all([
    User.find({ _id: { $in: refs.map((ref) => ref.patientId) }, role: "patient" }),
    FamilyMember.find({ _id: { $in: refs.map((ref) => ref.familyMemberId).filter(Boolean) } }),
  ]);
  const byId = (list) => new Map(list.map((item) => [String(item._id), item]));
  const accountsById = byId(accounts);
  const membersById = byId(members);

  return refs.flatMap(({ patientId, familyMemberId, ...rest }) => {
    const account = accountsById.get(String(patientId));
    const member = familyMemberId ? membersById.get(String(familyMemberId)) : undefined;
    if (!account || (familyMemberId && !member)) return [];
    return [{ ...toPerson(account, member), ...rest }];
  });
};

module.exports = { findPerson, findPeople };
