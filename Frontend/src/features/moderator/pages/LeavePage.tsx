import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getLeaveRequests, updateLeaveStatus } from '@/utils/api';
import { clinicDay, formatDay } from '@/utils/clinicTime';
import { createSocket } from '@/utils/socket';
import { useLoad } from '@/utils/useLoad';
import { FilterTabs, ListArea } from '../components/ListTools';
import { ReasonDialog } from '../components/ReasonDialog';

interface LeaveRequest {
  _id: string;
  doctorId: string;
  doctorName: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  rejectionReason?: string;
  bookedAppointments: number;
}

type Status = LeaveRequest['status'];

const FILTERS: { value: Status; label: string }[] = [
  { value: 'Pending', label: 'Pending' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Rejected', label: 'Rejected' },
];

const loadLeave = (): Promise<LeaveRequest[]> => getLeaveRequests();

const datesOf = ({ startDate, endDate }: LeaveRequest) =>
  startDate === endDate ? formatDay(startDate) : `${formatDay(startDate)} to ${formatDay(endDate)}`;

const LeavePage = () => {
  const [filter, setFilter] = useState<Status>('Pending');
  const [rejecting, setRejecting] = useState<LeaveRequest | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const { data, error, loading, reload } = useLoad(loadLeave);
  const requests = data?.filter((request) => request.status === filter);

  useEffect(() => {
    const socket = createSocket();
    socket.on('leave:new', reload);
    socket.on('leave:update', reload);
    return () => {
      socket.disconnect();
    };
  }, [reload]);

  const decide = async (request: LeaveRequest, status: 'Approved' | 'Rejected', rejectionReason?: string) => {
    setSavingId(request._id);
    let done = false;
    try {
      await updateLeaveStatus(request._id, { status, rejectionReason });
      toast.success(`Leave for Dr. ${request.doctorName} ${status.toLowerCase()}`);
      done = true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
    await reload();
    setSavingId(null);
    return done;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Approved leave stops new bookings on those days. Visits already booked stay until you cancel them.
        </p>
        <FilterTabs label="Status" options={FILTERS} value={filter} onChange={setFilter} />
      </div>

      <ListArea loading={loading} error={error} hasData={Boolean(requests)} isEmpty={requests?.length === 0} empty={`No ${filter.toLowerCase()} leave requests.`}>
        <div className="space-y-4">
          {requests?.map((request) => (
            <Card key={request._id} className="p-5 flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">Dr. {request.doctorName}</h2>
                  <StatusBadge status={request.status.toLowerCase()} label={request.status} />
                </div>
                <p className="text-sm">{datesOf(request)}</p>
                <p className="text-sm text-muted-foreground break-words">{request.reason}</p>
                {request.rejectionReason && (
                  <p className="text-sm text-muted-foreground break-words">Rejected because: {request.rejectionReason}</p>
                )}
                {request.status !== 'Rejected' && request.endDate >= clinicDay() && request.bookedAppointments > 0 && (
                  <Link
                    to={`/moderator/appointments?${new URLSearchParams({
                      doctorId: request.doctorId, doctor: request.doctorName, from: request.startDate, to: request.endDate,
                    })}`}
                    className="inline-block text-sm font-medium text-warning underline underline-offset-4"
                  >
                    {request.bookedAppointments} {request.bookedAppointments === 1 ? 'appointment is' : 'appointments are'} booked on these days
                  </Link>
                )}
              </div>
              {request.status === 'Pending' && (
                <div className="flex gap-2">
                  <Button size="sm" disabled={savingId !== null} onClick={() => decide(request, 'Approved')}>Approve</Button>
                  <Button size="sm" variant="outline" disabled={savingId !== null} onClick={() => setRejecting(request)}>Reject</Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      </ListArea>

      {rejecting && (
        <ReasonDialog
          title="Reject Leave Request"
          description={`Dr. ${rejecting.doctorName}, ${datesOf(rejecting)}. The doctor will see the reason.`}
          submitLabel="Reject Request"
          onSubmit={(reason) => decide(rejecting, 'Rejected', reason)}
          onClose={() => setRejecting(null)}
        />
      )}
    </div>
  );
};

export default LeavePage;
