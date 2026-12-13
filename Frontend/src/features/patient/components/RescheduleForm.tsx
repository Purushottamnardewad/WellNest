import { useState } from 'react';
import { toast } from 'sonner';
import { rescheduleAppointment } from '@/utils/api';
import { appointmentDay } from '@/utils/clinicTime';
import { SlotPicker } from './SlotPicker';

interface RescheduleFormProps {
  appointment: { _id: string; doctorId: string; date: string; time: string };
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
