import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { FormError } from '@/components/auth/AuthCard';
import { PageLoader } from '@/components/shared/PageLoader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
        <div className="space-y-2">
          <Label htmlFor="startDate">First day</Label>
          <Input id="startDate" type="date" required min={clinicDay()} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">Last day</Label>
          <Input id="endDate" type="date" required min={form.startDate || clinicDay()} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        </div>
      </div>
      <div className="space-y-2">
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

  if (error && !data) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!data) return <PageLoader />;

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle>My requests</CardTitle>
          <CardDescription>Once approved, patients can't book those days.</CardDescription>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" aria-hidden /> New Request</Button>
      </CardHeader>
      <CardContent>
        {data.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No leave requests yet.</p>}
        <ul className="space-y-3">
          {data.map((request) => (
            <li key={request._id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border p-4">
              <div className="min-w-0 space-y-1 text-sm">
                <p className="font-medium">
                  {formatDay(request.startDate)}
                  {request.endDate !== request.startDate && ` to ${formatDay(request.endDate)}`}
                </p>
                <p className="break-words text-muted-foreground">{request.reason}</p>
                {request.rejectionReason && (
                  <p className="break-words text-muted-foreground">Rejected because: {request.rejectionReason}</p>
                )}
              </div>
              <StatusBadge status={request.status.toLowerCase()} label={request.status} />
            </li>
          ))}
        </ul>
      </CardContent>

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
