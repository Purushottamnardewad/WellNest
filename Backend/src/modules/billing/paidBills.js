// Counted on the day the money arrived, not the day the bill was written.
// Bills paid before paidAt was recorded fall back to the billing date.
const paidBills = (match = {}) => [
  { $match: { ...match, status: "paid" } },
  { $set: { earnedAt: { $ifNull: ["$paidAt", "$billedAt"] } } },
];

module.exports = paidBills;
