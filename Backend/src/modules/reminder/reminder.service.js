const MedicationReminder = require('./reminder.model');
const notificationService = require('../notification/notification.service');

let cronTimer = null;

const MAX_REMINDER_DAYS = 365;

/**
 * Generate medication reminders for a newly created prescription.
 */
const generateRemindersForPrescription = async (prescription) => {
  try {
    const remindersToInsert = [];

    // Prescription createdAt can act as startDate
    const startDate = new Date(prescription.createdAt || new Date());
    // Strip time for clean day additions if needed, but keeping exact time is fine.
    startDate.setHours(0, 0, 0, 0);

    for (const med of prescription.medications) {
      if (!med.remindersEnabled || !med.reminderTimes || med.reminderTimes.length === 0) continue;

      // Parse duration to days
      const daysMatch = med.duration.match(/(\d+)\s*(day|days|week|weeks|month|months)/i);
      let durationDays = 1; // Default fallback
      if (daysMatch) {
        const value = parseInt(daysMatch[1]);
        const unit = daysMatch[2].toLowerCase();
        if (unit.startsWith('day')) durationDays = value;
        else if (unit.startsWith('week')) durationDays = value * 7;
        else if (unit.startsWith('month')) durationDays = value * 30;
      }

      durationDays = Math.min(durationDays, MAX_REMINDER_DAYS);

      // Generate a record for every reminder time for every day in duration
      for (let day = 0; day < durationDays; day++) {
        for (const timeStr of med.reminderTimes) {
          const [hours, minutes] = timeStr.split(':');
          
          const scheduledDate = new Date(startDate);
          scheduledDate.setDate(scheduledDate.getDate() + day);
          scheduledDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

          // Only create if it's in the future
          if (scheduledDate > new Date()) {
            remindersToInsert.push({
              patientId: prescription.patientId,
              prescriptionId: prescription._id,
              medicineName: med.name,
              dosage: med.dosage,
              instructions: med.instructions,
              scheduledFor: scheduledDate,
              status: 'Upcoming',
              notificationEmitted: false,
            });
          }
        }
      }
    }

    if (remindersToInsert.length > 0) {
      await MedicationReminder.insertMany(remindersToInsert);
    }
  } catch (error) {
    console.error('[ReminderService] Could not create reminders:', error.message);
  }
};

/**
 * Start the cron job to process due reminders.
 */
const startCron = () => {
  if (cronTimer) clearInterval(cronTimer);
  
  // Run every 1 minute
  cronTimer = setInterval(async () => {
    try {
      const now = new Date();
      
      // Find all upcoming reminders that are due
      const dueReminders = await MedicationReminder.find({
        status: 'Upcoming',
        notificationEmitted: false,
        scheduledFor: { $lte: now }
      });

      for (const reminder of dueReminders) {
        // Mark as due and emitted
        reminder.status = 'Due';
        reminder.notificationEmitted = true;
        
        // Generate actual notification via NotificationService
        const notification = await notificationService.notifyUser({
          userId: reminder.patientId,
          title: 'Medication Reminder',
          message: `Time to take ${reminder.medicineName} (${reminder.dosage}) - ${reminder.instructions}`,
          type: 'reminder',
          entityType: 'MedicationReminder',
          entityId: reminder._id,
          priority: 'high',
        });

        if (notification) {
          reminder.notificationId = notification._id;
        }

        await reminder.save();
      }

      // Also check for missed reminders (e.g. > 12 hours old and still Due)
      const twelveHoursAgo = new Date(now.getTime() - 12 * 60 * 60 * 1000);
      await MedicationReminder.updateMany(
        { status: 'Due', scheduledFor: { $lt: twelveHoursAgo } },
        { $set: { status: 'Missed' } }
      );

    } catch (error) {
      console.error('[ReminderService] Reminder check failed:', error.message);
    }
  }, 60000);
};

/**
 * Fetch patient reminders
 */
const getPatientReminders = async (patientId) => {
  // Get all from today onwards, plus past reminders that are not 'Upcoming' or 'Due' (history)
  // For simplicity, return last 7 days and next 30 days.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const nextMonth = new Date(today);
  nextMonth.setDate(nextMonth.getDate() + 30);
  
  const lastWeek = new Date(today);
  lastWeek.setDate(lastWeek.getDate() - 7);

  const reminders = await MedicationReminder.find({
    patientId,
    scheduledFor: { $gte: lastWeek, $lte: nextMonth }
  }).sort({ scheduledFor: 1 });

  return reminders;
};

/**
 * Update reminder status (Taken / Skipped)
 */
const updateReminderStatus = async (reminderId, patientId, status) => {
  const reminder = await MedicationReminder.findOne({ _id: reminderId, patientId });
  if (!reminder) {
    const error = new Error('Reminder not found');
    error.statusCode = 404;
    throw error;
  }

  reminder.status = status;
  if (status === 'Taken') {
    reminder.takenAt = new Date();
  }

  // If there's an active notification linked, clear it (mark as read or delete)
  if (reminder.notificationId) {
    if (status === 'Taken') {
      await notificationService.markAsRead(reminder.notificationId, patientId);
    } else if (status === 'Skipped') {
      await notificationService.deleteNotification(reminder.notificationId, patientId);
    }
  }

  await reminder.save();
  return reminder;
};

module.exports = {
  generateRemindersForPrescription,
  startCron,
  getPatientReminders,
  updateReminderStatus
};
