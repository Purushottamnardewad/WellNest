const reminderService = require('./reminder.service');
const { sendSuccess, sendError } = require('../../utils/response');

const getReminders = async (req, res, next) => {
  try {
    const reminders = await reminderService.getPatientReminders(req.user.id);
    return sendSuccess(res, 200, 'Reminders fetched successfully', reminders);
  } catch (error) {
    next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Taken', 'Skipped'].includes(status)) {
      return sendError(res, 400, 'Invalid status');
    }

    const reminder = await reminderService.updateReminderStatus(req.params.id, req.user.id, status);
    return sendSuccess(res, 200, 'Reminder status updated', reminder);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReminders,
  updateStatus
};
