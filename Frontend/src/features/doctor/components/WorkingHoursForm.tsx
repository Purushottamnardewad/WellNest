import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { FormError } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SELECT_CLASS } from '@/components/ui/nativeSelect';
import { cn } from '@/lib/utils';
import { updateAvailability } from '@/utils/api';
import type { WorkingDay } from '@/utils/api';
import { CLINIC_TIMES, WEEKDAYS } from '@/utils/availability';
import { errorMessage } from '@/utils/errorMessage';

const FIRST = CLINIC_TIMES[0];
const LAST = CLINIC_TIMES[CLINIC_TIMES.length - 1];

type Row = WorkingDay & { works: boolean };

// Without saved hours, patients can book every clinic time
const toRows = (saved: WorkingDay[] | null): Row[] =>
  WEEKDAYS.map(({ day }) => {
    const hours = saved?.find((entry) => entry.day === day);
    return { day, from: hours?.from ?? FIRST, to: hours?.to ?? LAST, works: !saved?.length || Boolean(hours) };
  });

export function WorkingHoursForm({ saved }: { saved: WorkingDay[] | null }) {
  const [rows, setRows] = useState(() => toRows(saved));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const change = (day: number, changes: Partial<Row>) =>
    setRows((list) => list.map((row) => (row.day === day ? { ...row, ...changes } : row)));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await updateAvailability(rows.filter((row) => row.works).map(({ day, from, to }) => ({ day, from, to })));
      toast.success('Working hours saved');
    } catch (err) {
      setError(errorMessage(err));
    }
    setSaving(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Working Hours</CardTitle>
        <CardDescription>
          Patients can only book these times. Appointments already booked stay as they are. For time off, request leave.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormError>{error}</FormError>
          <ul className="divide-y divide-border">
            {rows.map((row, index) => {
              const { name } = WEEKDAYS[index];
              const time = (field: 'from' | 'to', label: string) => (
                <select
                  aria-label={`${name}, ${label}`}
                  value={row[field]}
                  onChange={(e) => change(row.day, { [field]: e.target.value })}
                  className={cn(SELECT_CLASS, 'w-32')}
                >
                  {CLINIC_TIMES.map((option) => <option key={option}>{option}</option>)}
                </select>
              );
              return (
                <li key={row.day} className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <label className="flex w-32 items-center gap-3 text-sm font-medium">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={row.works}
                      onChange={(e) => change(row.day, { works: e.target.checked })}
                    />
                    {name}
                  </label>
                  {row.works ? (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      {time('from', 'first appointment')} <span>to</span> {time('to', 'last appointment')}
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">Day off</span>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted-foreground">The times are when the first and last appointments start.</p>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Hours'}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
