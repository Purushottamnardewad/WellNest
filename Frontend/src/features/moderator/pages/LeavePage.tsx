import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Toolbar } from '@/components/shared/Toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getLeaveRequests, updateLeaveStatus } from '@/utils/api';
import { clinicDay, formatDay } from '@/utils/clinicTime';
import { createSocket } from '@/utils/socket';
import { errorMessage } from '@/utils/errorMessage';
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
      toast.error(errorMessage(err));
    }
    await reload();
    setSavingId(null);
    return done;
  };

  return (
    <div className="space-y-6">
      <Toolbar actions={<FilterTabs label="Status" options={FILTERS} value={filter} onChange={setFilter} />}>
        <p className="min-w-0 flex-1 basis-80 text-sm text-muted-foreground">
          Approved leave stops new bookings on those days. Visits already booked stay until you cancel them.
        </p>
      </Toolbar>

      <Card>
        <ListArea loading={loading} error={error} hasData={Boolean(requests)} isEmpty={requests?.length === 0} empty={`No ${filter.toLowerCase()} leave requests.`}>
          <ul className="divide-y">
            {requests?.map((request) => (
              <li key={request._id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4 sm:px-5">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h2 className="text-sm font-semibold">Dr. {request.doctorName}</h2>
                    <StatusBadge status={request.status.toLowerCase()} label={request.status} />
                  </div>
                  <p className="text-sm tabular-nums">{datesOf(request)}</p>
                  <p className="break-words text-sm text-muted-foreground">{request.reason}</p>
                  {request.rejectionReason && (
                    <p className="break-words text-xs text-muted-foreground">Rejected because: {request.rejectionReason}</p>
                  )}
                  {request.status !== 'Rejected' && request.endDate >= clinicDay() && request.bookedAppointments > 0 && (
                    <Link
                      to={`/moderator/appointments?${new URLSearchParams({
                        doctorId: request.doctorId, doctor: request.doctorName, from: request.startDate, to: request.endDate,
                      })}`}
                      className="focus-ring inline-block rounded-sm text-sm font-medium text-warning underline decoration-warning/40 underline-offset-4 transition-colors hover:decoration-warning"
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
              </li>
            ))}
          </ul>
        </ListArea>
      </Card>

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
