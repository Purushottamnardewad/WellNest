import { saveFile } from './api';
import type { PatientAppointment } from './api';
import { appointmentDay, appointmentStart } from './clinicTime';

// No length is saved with a visit. Most times to book are half an hour apart.
const VISIT_MINUTES = 30;
const LINE_BYTES = 75;

const encoder = new TextEncoder();

// These characters mean something in a calendar file
const escapeText = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** "20261215T063000Z", in UTC so it's the right moment in any timezone. */
const stamp = (instant: Date) => instant.toISOString().replace(/[-:]|\.\d{3}/g, '');

// Longer lines have to continue on the next one, after a space
const fold = (line: string) => {
  let folded = '';
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > LINE_BYTES) {
      folded += '\r\n ';
      bytes = 1;
    }
    folded += char;
    bytes += size;
  }
  return folded;
};

/**
 * Downloads a visit for the phone's or computer's own calendar. The reason for
 * the visit is left out, as calendars are often shared.
 */
export const addToCalendar = (appointment: PatientAppointment, visitType: string) => {
  const start = appointmentStart(appointment);
  if (!start) return;

  const now = new Date();
  const link = `${window.location.origin}${import.meta.env.BASE_URL}patient/appointments`;
  const title = `Appointment with Dr. ${appointment.doctorName}`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WellNest//Appointments//EN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // The same for each download and a higher sequence, so a moved visit replaces the old entry
    `UID:${appointment._id}@wellnest`,
    `SEQUENCE:${Math.floor(now.getTime() / 60_000)}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + VISIT_MINUTES * 60_000))}`,
    `SUMMARY:${escapeText(appointment.bookedForName ? `${title} for ${appointment.bookedForName}` : title)}`,
    `DESCRIPTION:${escapeText(`${visitType}\nThis entry doesn't change if the visit is moved or cancelled. See ${link}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const file = lines.map((line) => `${fold(line)}\r\n`).join('');
  saveFile(new Blob([file], { type: 'text/calendar;charset=utf-8' }), `appointment-${appointmentDay(appointment)}.ics`);
};
