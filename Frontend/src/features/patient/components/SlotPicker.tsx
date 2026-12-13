import { useEffect, useState } from 'react';
import { getSlots } from '@/utils/api';
import type { DaySlots } from '@/utils/api';
import { SELECT_CLASS } from '@/components/ui/nativeSelect';
import { cn } from '@/lib/utils';
import { clinicDay } from '@/utils/clinicTime';

interface SlotPickerProps {
  doctorId: string;
  date: string;
  time: string;
  onDateChange: (date: string) => void;
  onTimeChange: (time: string) => void;
  /** Change this to fetch again, for example after a slot turned out to be taken. */
  refreshKey?: number;
}

/** Date and time fields that only offer what the doctor still has free. */
export function SlotPicker({ doctorId, date, time, onDateChange, onTimeChange, refreshKey = 0 }: SlotPickerProps) {
  const [day, setDay] = useState<DaySlots | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setDay(null);
    setError('');
    if (!doctorId || !date) return;

    let current = true;
    getSlots(doctorId, date)
      .then((data) => current && setDay(data))
      .catch((err: Error) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, [doctorId, date, refreshKey]);

  const noneFree = day !== null && !day.slots.some((slot) => slot.available);

  return (
    <>
      <div>
        <label htmlFor="appointment-date" className="block text-sm font-medium text-foreground mb-2">
          Date
        </label>
        <input
          required
          id="appointment-date"
          type="date"
          min={clinicDay()}
          value={date}
          onChange={(e) => {
            onDateChange(e.target.value);
            onTimeChange('');
          }}
          className={SELECT_CLASS}
        />
      </div>

      <div>
        <p className="block text-sm font-medium text-foreground mb-2">Time</p>
        {!doctorId || !date ? (
          <p className="text-sm text-muted-foreground">Choose a doctor and date to see free times.</p>
        ) : error ? (
          <p className="text-sm text-destructive" role="alert">{error}</p>
        ) : !day ? (
          <p className="text-sm text-muted-foreground">Loading times...</p>
        ) : noneFree ? (
          <p className="text-sm text-muted-foreground" role="status">
            {day.onLeave
              ? 'The doctor is on leave that day.'
              : day.dayOff
                ? "The doctor doesn't work that day."
                : 'No free times that day.'} Please try another date.
          </p>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {day.slots.map((slot) => (
              <button
                key={slot.time}
                type="button"
                disabled={!slot.available}
                aria-pressed={time === slot.time}
                onClick={() => onTimeChange(slot.time)}
                className={cn(
                  'px-2 py-2 rounded-lg text-sm font-medium border transition',
                  time === slot.time
                    ? 'bg-primary border-primary text-primary-foreground'
                    : 'bg-background border-border text-foreground hover:bg-muted',
                  !slot.available && 'border-dashed text-muted-foreground line-through cursor-not-allowed hover:bg-background'
                )}
              >
                {slot.time}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
