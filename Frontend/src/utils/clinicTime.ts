/**
 * The clinic runs on Indian time, whatever the visitor's device says.
 * A "day" is a YYYY-MM-DD string. The server follows the same rules.
 */
const TIME_ZONE = 'Asia/Kolkata';

type Dated = { date?: string; time?: string };

// en-CA formats as YYYY-MM-DD
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE });

export const clinicDay = (instant: Date = new Date()) => dayFormat.format(instant);

/** The calendar day of an appointment, which the server sends as midnight UTC. */
export const appointmentDay = ({ date }: Dated) => (date ?? '').slice(0, 10);

/** The moment an appointment starts, or null if its date or time is missing. */
export const appointmentStart = (appointment: Dated): Date | null => {
  const match = appointment.time?.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;

  const hours = (Number(match[1]) % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  const start = new Date(
    `${appointmentDay(appointment)}T${String(hours).padStart(2, '0')}:${match[2]}:00+05:30`
  );
  return Number.isNaN(start.getTime()) ? null : start;
};

export const byStart = (a: Dated, b: Dated) =>
  (appointmentStart(a)?.getTime() ?? Infinity) - (appointmentStart(b)?.getTime() ?? Infinity);

/** "15 Dec 2026" from a YYYY-MM-DD day. */
export const formatDay = (day: string) => {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return 'Date not set';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

/** "15 Dec", for chart axes. */
export const formatShortDay = (day: string) => formatDay(day).replace(/ \d{4}$/, '');

const formatInstant = (value: string | undefined, options: Intl.DateTimeFormatOptions) => {
  const instant = new Date(value ?? '');
  if (Number.isNaN(instant.getTime())) return 'Not available';
  return instant.toLocaleString('en-IN', { timeZone: TIME_ZONE, ...options });
};

export const addDays = (day: string, count: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);

/** For moments such as when a bill was made, not for appointment days. */
export const formatDate = (value?: string) => formatInstant(value, { dateStyle: 'medium' });
export const formatDateTime = (value?: string) =>
  formatInstant(value, { dateStyle: 'medium', timeStyle: 'short' });

export const formatTime = (value?: string) => formatInstant(value, { timeStyle: 'short' });

/** "Starts in 2 hrs", or "" once it has started. */
export const countdown = (appointment: Dated, now: Date = new Date()) => {
  const start = appointmentStart(appointment);
  const minutes = start ? Math.floor((start.getTime() - now.getTime()) / 60000) : 0;
  if (minutes <= 0) return '';
  if (minutes < 60) return `Starts in ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Starts in ${hours} hr${hours > 1 ? 's' : ''}`;

  const days = Math.floor(hours / 24);
  return `Starts in ${days} day${days > 1 ? 's' : ''}`;
};
