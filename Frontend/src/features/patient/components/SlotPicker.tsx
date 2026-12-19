import { useEffect, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Callout } from '@/components/shared/Callout';
import { getSlots } from '@/utils/api';
import type { DaySlots } from '@/utils/api';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  const request = doctorId && date ? `${doctorId} ${date} ${refreshKey}` : '';
  const [result, setResult] = useState<{ request?: string; day?: DaySlots; error?: string }>({});

  useEffect(() => {
    if (!request) return;

    let current = true;
    getSlots(doctorId, date)
      .then((day) => current && setResult({ request, day }))
      .catch((err: Error) => current && setResult({ request, error: err.message }));
    return () => {
      current = false;
    };
  }, [doctorId, date, request]);

  // An answer for an earlier doctor, date or refresh doesn't count
  const day = result.request === request ? result.day ?? null : null;
  const error = result.request === request ? result.error ?? '' : '';

  const noneFree = day !== null && !day.slots.some((slot) => slot.available);

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="appointment-date">Date</Label>
        <Input
          required
          id="appointment-date"
          type="date"
          min={clinicDay()}
          value={date}
          onChange={(e) => {
            onDateChange(e.target.value);
            onTimeChange('');
          }}
        />
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-medium">Time</p>
        {!doctorId || !date ? (
          <p className="text-sm text-muted-foreground">Choose a doctor and date to see free times.</p>
        ) : error ? (
          <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>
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
                  'focus-ring h-10 rounded-md border text-sm font-medium tabular-nums transition-colors sm:h-9',
                  time === slot.time
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-card text-foreground hover:bg-accent',
                  !slot.available && 'cursor-not-allowed border-dashed bg-transparent text-muted-foreground line-through hover:bg-transparent'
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
