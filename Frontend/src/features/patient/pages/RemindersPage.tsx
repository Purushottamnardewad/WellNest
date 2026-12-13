import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCircle2, Pill, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { PageLoader } from '@/components/shared/PageLoader';
import { StatsCard } from '@/components/shared/StatsCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNotifications } from '@/context/NotificationContext';
import { cn } from '@/lib/utils';
import { clinicDay, formatDateTime, formatDay, formatTime } from '@/utils/clinicTime';
import { getPatientReminders, updateReminderStatus } from '@/utils/reminderApi';
import type { MedicationReminder } from '@/utils/reminderApi';

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{children}</p>
);

const DONE = ['Taken', 'Skipped'];

/** One day's medicines, in time order. */
const MedicineDay = ({ day, reminders, onMark }: {
  day: string;
  reminders: MedicationReminder[];
  onMark: (reminder: MedicationReminder, status: 'Taken' | 'Skipped') => void;
}) => (
  <section>
    <h2 className="mb-3 font-semibold">{day === clinicDay() ? 'Today' : formatDay(day)}</h2>
    <ul className="space-y-2">
      {reminders.map((reminder) => (
        <li key={reminder._id}>
          <Card className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
            <p className="w-20 shrink-0 text-sm font-medium tabular-nums">{formatTime(reminder.scheduledFor)}</p>
            <div className="min-w-0 flex-1 basis-40">
              <h3 className="font-medium">
                {reminder.medicineName} {reminder.dosage}
                {reminder.familyMemberName && ` (for ${reminder.familyMemberName})`}
              </h3>
              <p className="text-sm text-muted-foreground">{reminder.instructions}</p>
            </div>
            {reminder.status === 'Due' ? (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => onMark(reminder, 'Taken')}><CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden /> Taken</Button>
                <Button size="sm" variant="outline" onClick={() => onMark(reminder, 'Skipped')}><XCircle className="mr-1.5 h-4 w-4" aria-hidden /> Skip</Button>
              </div>
            ) : (
              <StatusBadge status={reminder.status.toLowerCase()} label={reminder.status} />
            )}
          </Card>
        </li>
      ))}
    </ul>
  </section>
);

export default function RemindersPage() {
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead, deleteNotification } = useNotifications();
  const [medicines, setMedicines] = useState<MedicationReminder[] | null>(null);

  useEffect(() => {
    getPatientReminders().then(setMedicines);
  }, []);

  const mark = async (reminder: MedicationReminder, status: 'Taken' | 'Skipped') => {
    const updated = await updateReminderStatus(reminder._id, status);
    if (updated) setMedicines((list) => list?.map((item) => (item._id === updated._id ? updated : item)) ?? null);
    else toast.error("That wasn't saved. Please try again.");
  };

  if (loading || !medicines) return <PageLoader />;

  const today = clinicDay();
  const byDay = new Map<string, MedicationReminder[]>();
  for (const reminder of medicines) {
    const day = clinicDay(new Date(reminder.scheduledFor));
    byDay.set(day, [...(byDay.get(day) ?? []), reminder]);
  }
  const days = [...byDay.keys()].sort();
  // What's ahead first, then what has been, latest first
  const ordered = [...days.filter((day) => day >= today), ...days.filter((day) => day < today).reverse()];

  const todays = byDay.get(today) ?? [];
  const taken = todays.filter(({ status }) => DONE.includes(status)).length;
  // Medicine reminders have their own tab
  const messages = notifications.filter(({ type }) => type !== 'reminder');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatsCard title="Medicines today" value={todays.length} icon={<Pill className="h-5 w-5" />} />
        <StatsCard title="Taken or skipped" value={`${taken} of ${todays.length}`} icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatsCard title="Unread notifications" value={unreadCount} icon={<Bell className="h-5 w-5" />} />
      </div>

      <Tabs defaultValue="medicines">
        <TabsList className="grid w-full grid-cols-2 sm:w-96">
          <TabsTrigger value="medicines">Medicines</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="medicines" className="mt-6 space-y-6">
          {ordered.length === 0 && <Empty>No medicine reminders. Your doctor can turn them on when writing a prescription.</Empty>}
          {ordered.map((day) => <MedicineDay key={day} day={day} reminders={byDay.get(day) ?? []} onMark={mark} />)}
        </TabsContent>

        <TabsContent value="notifications" className="mt-6 space-y-3">
          {unreadCount > 0 && (
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={markAllAsRead}><Check className="mr-2 h-4 w-4" aria-hidden /> Mark All Read</Button>
            </div>
          )}
          {messages.length === 0 && <Empty>You're all caught up.</Empty>}
          <ul className="space-y-2">
            {messages.map((message) => (
              <li key={message._id}>
                <Card className={cn('flex items-start gap-3 p-4', !message.isRead && 'border-primary/40 bg-primary/5')}>
                  <button
                    type="button"
                    className="min-w-0 flex-1 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => {
                      if (!message.isRead) markAsRead(message._id);
                      if (message.actionUrl) navigate(message.actionUrl);
                    }}
                  >
                    <span className="block font-medium">{message.title}{!message.isRead && <span className="sr-only"> (unread)</span>}</span>
                    <span className="block whitespace-pre-line break-words text-sm text-muted-foreground">{message.message}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{formatDateTime(message.createdAt)}</span>
                  </button>
                  <Button variant="ghost" size="icon" aria-label={`Delete notification: ${message.title}`} onClick={() => deleteNotification(message._id)}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  );
}
