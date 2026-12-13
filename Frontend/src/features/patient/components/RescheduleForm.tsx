import { useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { rescheduleAppointment } from '@/utils/api';
import { appointmentDay, formatDay } from '@/utils/clinicTime';
import { SlotPicker } from './SlotPicker';

interface RescheduleFormProps {
  appointment: { _id: string; doctorId: string; doctorName: string; date: string; time: string };
  onClose: () => void;
  onDone: () => void;
}

export function RescheduleForm({ appointment, onClose, onDone }: RescheduleFormProps) {
  const [date, setDate] = useState(appointmentDay(appointment));
  const [time, setTime] = useState('');
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await rescheduleAppointment(appointment._id, { date, time });
      toast.success('Appointment moved. The doctor will confirm the new time.');
      onDone();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reschedule');
      setTime('');
      setRefreshKey((key) => key + 1);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Reschedule Appointment</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {appointment.doctorName}, currently {formatDay(appointmentDay(appointment))} at {appointment.time}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-muted-foreground hover:text-foreground transition">
          <X className="h-5 w-5" />
        </button>
      </div>

      <SlotPicker
        doctorId={appointment.doctorId}
        date={date}
        time={time}
        onDateChange={setDate}
        onTimeChange={setTime}
        refreshKey={refreshKey}
      />

      <button
        type="submit"
        disabled={saving || !time}
        className="w-full bg-primary text-primary-foreground py-3 rounded-lg font-medium hover:opacity-90 transition disabled:opacity-60"
      >
        {saving ? 'Moving...' : 'Confirm New Time'}
      </button>
    </form>
  );
}
