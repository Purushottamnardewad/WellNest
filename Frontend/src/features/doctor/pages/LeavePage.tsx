import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { CalendarX, CircleAlert, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { FormError } from '@/components/auth/AuthCard';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getLeaveRequests, submitLeaveRequest } from '@/utils/api';
import { clinicDay, formatDay } from '@/utils/clinicTime';
import { errorMessage } from '@/utils/errorMessage';
import { createSocket } from '@/utils/socket';
import { useLoad } from '@/utils/useLoad';

const EMPTY = { startDate: '', endDate: '', reason: '' };

const LeaveForm = ({ onDone }: { onDone: () => void }) => {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await submitLeaveRequest(form);
      toast.success('Leave request sent to a moderator');
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormError>{error}</FormError>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="startDate">First day</Label>
          <Input id="startDate" type="date" required min={clinicDay()} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endDate">Last day</Label>
          <Input id="endDate" type="date" required min={form.startDate || clinicDay()} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reason">Reason</Label>
        <Textarea id="reason" required maxLength={500} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>{saving ? 'Sending...' : 'Send Request'}</Button>
      </div>
    </form>
  );
};

const LeavePage = () => {
  const { data, error, reload } = useLoad<any[]>(getLeaveRequests);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const socket = createSocket();
    socket.on('leave:update', reload);
    return () => {
      socket.disconnect();
    };
  }, [reload]);

  const handleDone = useCallback(() => {
    setOpen(false);
    reload();
  }, [reload]);

  if (error && !data) return <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>;
  if (!data) return <PageLoader />;

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <CardTitle>My requests</CardTitle>
          <CardDescription>Once approved, patients can't book those days.</CardDescription>
        </div>
        <Button onClick={() => setOpen(true)}><Plus aria-hidden /> New Request</Button>
      </CardHeader>

      {data.length === 0 && <EmptyState icon={<CalendarX />} title="No leave requests yet." className="border-t" />}
      {data.length > 0 && (
        <ul className="divide-y border-t">
          {data.map((request) => (
            <li key={request._id} className="flex items-start justify-between gap-4 px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <p className="text-sm font-medium tabular-nums">
                  {formatDay(request.startDate)}
                  {request.endDate !== request.startDate && ` to ${formatDay(request.endDate)}`}
                </p>
                <p className="mt-0.5 break-words text-sm text-muted-foreground">{request.reason}</p>
                {request.rejectionReason && (
                  <p className="mt-1 break-words text-xs text-muted-foreground">Rejected because: {request.rejectionReason}</p>
                )}
              </div>
              <StatusBadge status={request.status.toLowerCase()} label={request.status} />
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Leave</DialogTitle>
            <DialogDescription>A moderator decides. Appointments already booked aren't cancelled automatically.</DialogDescription>
          </DialogHeader>
          <LeaveForm onDone={handleDone} />
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default LeavePage;
