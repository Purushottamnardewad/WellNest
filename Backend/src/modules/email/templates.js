// The words in every email. No medical details: inboxes are often shared.
const templates = {
  passwordReset: ({ name, token, minutes, appUrl }) => ({
    subject: "Reset your WellNest password",
    heading: `Hi ${name}`,
    lines: [
      `Use the button below to choose a new password. It works once and stops working after ${minutes} minutes.`,
      "If you didn't ask for this, ignore this email. Your password stays the same.",
    ],
    // After the #, so the token never reaches a server log
    button: { label: "Choose a new password", url: appUrl(`/reset-password#${token}`) },
  }),

  passwordChanged: ({ name, appUrl }) => ({
    subject: "Your WellNest password was changed",
    heading: `Hi ${name}`,
    lines: [
      "Your password was just changed, and every device was logged out.",
      "If this wasn't you, reset your password now.",
    ],
    button: { label: "Reset my password", url: appUrl("/forgot-password") },
  }),

  doctorApproved: ({ name, appUrl }) => ({
    subject: "Your WellNest account is approved",
    heading: `Welcome, Dr. ${name}`,
    lines: ["A moderator approved your registration. You can log in now, set your working hours and start seeing patients."],
    button: { label: "Log in", url: appUrl("/login") },
  }),

  doctorRejected: ({ name }) => ({
    subject: "Your WellNest registration",
    heading: `Hi ${name}`,
    lines: ["A moderator checked your registration and couldn't approve it, so this account can't be used."],
  }),

  visitReminder: ({ name, person, doctorName, when, appUrl }) => ({
    subject: `Reminder: appointment on ${when}`,
    heading: `Hi ${name}`,
    lines: [
      `${person ? `${person} has` : "You have"} an appointment with Dr. ${doctorName} on ${when}.`,
      "If that doesn't work any more, you can move or cancel it in WellNest.",
      "You can turn these reminders off in your profile.",
    ],
    button: { label: "See the appointment", url: appUrl("/patient/appointments") },
  }),

  visitCancelled: ({ name, message, appUrl }) => ({
    subject: "Your appointment won't take place",
    heading: `Hi ${name}`,
    lines: [message],
    button: { label: "Book another time", url: appUrl("/patient/appointments") },
  }),
};

module.exports = templates;
