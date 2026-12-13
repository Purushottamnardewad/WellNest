/**
 * Every demo is a clinic of its own, with a demoId on everything in it. The real
 * clinic has none. Any query that looks beyond one person's own data needs this
 * filter, so a demo and the real clinic never see each other.
 */
const inClinicOf = (user) => ({ demoId: user.demoId ?? null });

/** The live-update room for everyone with a role in one clinic. */
const roleRoom = (role, user) => `role:${role}:${user.demoId ?? "clinic"}`;

module.exports = { inClinicOf, roleRoom };
