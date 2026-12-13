import type { WorkingDay } from '@/utils/api';

/** Monday first. The number is what the server uses, with 0 for Sunday. */
export const WEEKDAYS = [
  { day: 1, short: 'Mon', name: 'Monday' },
  { day: 2, short: 'Tue', name: 'Tuesday' },
  { day: 3, short: 'Wed', name: 'Wednesday' },
  { day: 4, short: 'Thu', name: 'Thursday' },
  { day: 5, short: 'Fri', name: 'Friday' },
  { day: 6, short: 'Sat', name: 'Saturday' },
  { day: 0, short: 'Sun', name: 'Sunday' },
];

/** Times the clinic takes appointments. The server has the same list. */
export const CLINIC_TIMES = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '01:00 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM',
];

/** "Mon to Fri", "Mon, Wed, Fri" or "Every day". */
export const workingDaysText = (availability?: WorkingDay[]) => {
  if (!availability?.length || availability.length === 7) return 'Every day';
  const indexes = WEEKDAYS.flatMap(({ day }, index) => (availability.some((hours) => hours.day === day) ? [index] : []));
  const isRun = indexes.length > 2 && indexes[indexes.length - 1] - indexes[0] === indexes.length - 1;
  return isRun
    ? `${WEEKDAYS[indexes[0]].short} to ${WEEKDAYS[indexes[indexes.length - 1]].short}`
    : indexes.map((index) => WEEKDAYS[index].short).join(', ');
};
