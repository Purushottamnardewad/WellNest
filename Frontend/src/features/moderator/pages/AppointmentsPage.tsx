import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { Callout } from '@/components/shared/Callout';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { statusLabel } from '@/utils/status';
import { Toolbar } from '@/components/shared/Toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { addDays, appointmentDay, clinicDay, formatDay } from '@/utils/clinicTime';
import { cancelAppointment, getAppointments } from '@/utils/moderatorApi';
import type { ManagedAppointment } from '@/utils/moderatorApi';
import { errorMessage } from '@/utils/errorMessage';
import { useLoad } from '@/utils/useLoad';
import { FilterSelect, FilterTabs, ListArea, Pager, SearchBox } from '../components/ListTools';
import { ReasonDialog } from '../components/ReasonDialog';
import { useFilters } from '../components/useFilters';

type Period = 'today' | 'upcoming' | 'past' | 'all';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'all', label: 'All' },
];
const STATUSES = [
  { value: '', label: 'Any status' },
  ...['pending', 'approved', 'ongoing', 'completed', 'rejected', 'cancelled'].map((value) => ({ value, label: statusLabel(value) })),
];
const VISIT_TYPES: Record<string, string> = { 'in-person': 'In person', video: 'Video call', phone: 'Phone call' };

const datesOf = (period: Period) => {
  const today = clinicDay();
  return {
    today: { from: today, to: today },
    upcoming: { from: addDays(today, 1), to: '' },
    past: { from: '', to: addDays(today, -1) },
    all: { from: '', to: '' },
  }[period];
};

const AppointmentsPage = () => {
  // Set when arriving from a leave request: one doctor, on those days
  const [params, setParams] = useSearchParams();
  const doctorId = params.get('doctorId') ?? '';
  const doctorName = params.get('doctor') ?? 'this doctor';
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';

  const { filters, change, setPage } = useFilters({ period: 'today' as Period, status: '', search: '' });
  const [cancelling, setCancelling] = useState<ManagedAppointment | null>(null);

  const load = useCallback(() => {
    const { period, ...rest } = filters;
    return getAppointments({ ...rest, ...(doctorId ? { doctorId, from, to } : datesOf(period)) });
  }, [filters, doctorId, from, to]);
  const { data, error, loading, reload } = useLoad(load);

  const choosePeriod = (period: Period) => {
    if (doctorId) setParams({});
    change({ period });
  };

  const cancel = async (reason: string) => {
    if (!cancelling) return false;
    try {
      await cancelAppointment(cancelling.id, reason);
      toast.success('Appointment cancelled. The patient and doctor have been told.');
      await reload();
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <Toolbar actions={<SearchBox placeholder="Search by patient or doctor" onSearch={(search) => change({ search })} />}>
        <FilterTabs label="Period" options={PERIODS} value={doctorId ? undefined : filters.period} onChange={choosePeriod} />
        <FilterSelect label="Status" options={STATUSES} value={filters.status} onChange={(status) => change({ status })} />
      </Toolbar>

      {doctorId && (
        <Callout tone="info" className="items-center py-1.5 pr-1.5 [&>div]:flex [&>div]:items-center [&>div]:gap-2">
          <span className="min-w-0 flex-1">
            Dr. {doctorName}'s appointments{from && to && `, ${from === to ? formatDay(from) : `${formatDay(from)} to ${formatDay(to)}`}`}
          </span>
          <Button variant="ghost" size="sm" onClick={() => choosePeriod(filters.period)}>
            <X /> Clear
          </Button>
        </Callout>
      )}

      <Card className="overflow-hidden">
        <ListArea loading={loading} error={error} hasData={Boolean(data)} isEmpty={data?.total === 0} empty="No appointments match.">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date and time</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((appointment) => (
                <TableRow key={appointment.id}>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    <p className="font-medium">{formatDay(appointmentDay(appointment))}</p>
                    <p className="text-xs text-muted-foreground">{appointment.time}</p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{appointment.patientName}</p>
                    <p className="text-xs text-muted-foreground">
                      {appointment.accountName && appointment.accountName !== appointment.patientName
                        ? `Booked by ${appointment.accountName}`
                        : appointment.accountEmail}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p>{appointment.doctorName}</p>
                    <p className="text-xs text-muted-foreground">{appointment.specialty}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{VISIT_TYPES[appointment.type] ?? appointment.type}</TableCell>
                  <TableCell>
                    <StatusBadge status={appointment.status} />
                    {appointment.cancelReason && (
                      <p className="mt-1 max-w-48 break-words text-xs text-muted-foreground">{appointment.cancelReason}</p>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {['pending', 'approved'].includes(appointment.status) && (
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Cancel ${appointment.patientName}'s appointment`}
                        onClick={() => setCancelling(appointment)}
                      >
                        Cancel
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ListArea>
        {data && <Pager page={filters.page} pages={data.pages} total={data.total} onChange={setPage} />}
      </Card>

      {cancelling && (
        <ReasonDialog
          title="Cancel Appointment"
          description={`${cancelling.patientName} with Dr. ${cancelling.doctorName} on ${formatDay(appointmentDay(cancelling))} at ${cancelling.time}. Both will see the reason.`}
          submitLabel="Cancel Appointment"
          onSubmit={cancel}
          onClose={() => setCancelling(null)}
        />
      )}
    </div>
  );
};

export default AppointmentsPage;
