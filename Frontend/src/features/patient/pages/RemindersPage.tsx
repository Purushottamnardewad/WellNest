import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCircle2, Pill, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { StatsCard, StatsGrid } from '@/components/shared/StatsCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNotifications } from '@/context/NotificationContext';
import { cn } from '@/lib/utils';
import { clinicDay, formatDateTime, formatDay, formatTime } from '@/utils/clinicTime';
import { getPatientReminders, updateReminderStatus } from '@/utils/reminderApi';
import type { MedicationReminder } from '@/utils/reminderApi';

const DONE = ['Taken', 'Skipped'];

/** One day's medicines, in time order. */
const MedicineDay = ({ day, reminders, onMark }: {
  day: string;
  reminders: MedicationReminder[];
  onMark: (reminder: MedicationReminder, status: 'Taken' | 'Skipped') => void;
}) => (
  <section>
    <h2 className="mb-2 text-xs font-medium tabular-nums text-muted-foreground">{day === clinicDay() ? 'Today' : formatDay(day)}</h2>
    <Card>
      <ul className="divide-y">
        {reminders.map((reminder) => (
          <li key={reminder._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
            <p className="w-16 shrink-0 text-sm tabular-nums text-muted-foreground">{formatTime(reminder.scheduledFor)}</p>
            <div className="min-w-0 flex-1 basis-40">
              <h3 className="text-sm font-medium">
                {reminder.medicineName} {reminder.dosage}
                {reminder.familyMemberName && ` (for ${reminder.familyMemberName})`}
              </h3>
              <p className="text-sm text-muted-foreground">{reminder.instructions}</p>
            </div>
            {/* Lines up with the medicine when it wraps on phones */}
            <div className="pl-20 sm:pl-0">
              {reminder.status === 'Due' ? (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => onMark(reminder, 'Taken')}><CheckCircle2 aria-hidden /> Taken</Button>
                  <Button size="sm" variant="ghost" onClick={() => onMark(reminder, 'Skipped')}><XCircle aria-hidden /> Skip</Button>
                </div>
              ) : (
                <StatusBadge status={reminder.status.toLowerCase()} label={reminder.status} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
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
    <div className="space-y-8">
      <StatsGrid className="grid-cols-2 sm:grid-cols-3">
        <StatsCard title="Medicines today" value={todays.length} icon={<Pill />} />
        <StatsCard title="Taken or skipped" value={`${taken} of ${todays.length}`} icon={<CheckCircle2 />} />
        <StatsCard title="Unread notifications" value={unreadCount} icon={<Bell />} />
      </StatsGrid>

      <Tabs defaultValue="medicines">
        <TabsList className="grid w-full grid-cols-2 sm:w-80">
          <TabsTrigger value="medicines">Medicines</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="medicines" className="mt-6 space-y-6">
          {ordered.length === 0 && <Card><EmptyState icon={<Pill />} title="No medicine reminders." description="Your doctor can turn them on when writing a prescription." /></Card>}
          {ordered.map((day) => <MedicineDay key={day} day={day} reminders={byDay.get(day) ?? []} onMark={mark} />)}
        </TabsContent>

        <TabsContent value="notifications" className="mt-6 space-y-3">
          {unreadCount > 0 && (
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={markAllAsRead}><Check aria-hidden /> Mark All Read</Button>
            </div>
          )}
          {messages.length === 0 && <Card><EmptyState icon={<Bell />} title="You're all caught up." /></Card>}
          {messages.length > 0 && (
            <Card className="overflow-hidden">
              <ul className="divide-y">
                {messages.map((message) => (
                  <li key={message._id} className="flex items-start gap-2 pr-2 sm:pr-3">
                    <button
                      type="button"
                      className="min-w-0 flex-1 py-3 pl-4 pr-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:pl-5"
                      onClick={() => {
                        if (!message.isRead) markAsRead(message._id);
                        if (message.actionUrl) navigate(message.actionUrl);
                      }}
                    >
                      <span className={cn('flex items-center gap-2 text-sm', message.isRead ? 'text-muted-foreground' : 'font-medium')}>
                        <span className="min-w-0 break-words">{message.title}{!message.isRead && <span className="sr-only"> (unread)</span>}</span>
                        {!message.isRead && <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />}
                      </span>
                      <span className="block whitespace-pre-line break-words text-sm text-muted-foreground">{message.message}</span>
                      <span className="mt-1 block text-xs tabular-nums text-muted-foreground">{formatDateTime(message.createdAt)}</span>
                    </button>
                    <Button variant="ghost" size="icon" className="mt-1.5 hover:text-destructive sm:mt-2 sm:size-8" aria-label={`Delete notification: ${message.title}`} onClick={() => deleteNotification(message._id)}>
                      <Trash2 aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
