const Activity = require("./activity.model");

/** Adds an entry to the log. The action is already done, so a failure here must not undo it. */
const record = async (moderator, action, details, entityId) => {
  try {
    await Activity.create({
      demoId: moderator.demoId,
      moderatorId: moderator.id,
      moderatorName: moderator.name,
      action,
      details,
      entityId,
    });
  } catch (err) {
    console.error(`Could not log ${action}:`, err.message);
  }
};

module.exports = { record };
