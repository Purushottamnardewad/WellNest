import { useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTime } from '@/utils/clinicTime';
import { getActivity } from '@/utils/moderatorApi';
import { useLoad } from '@/utils/useLoad';
import { FilterSelect, ListArea, Pager } from '../components/ListTools';
import { useFilters } from '../components/useFilters';

const ACTIONS: Record<string, string> = {
  doctor_approved: 'Doctor approved',
  doctor_rejected: 'Doctor rejected',
  user_suspended: 'Account suspended',
  user_reactivated: 'Account reactivated',
  leave_approved: 'Leave approved',
  leave_rejected: 'Leave rejected',
  appointment_cancelled: 'Appointment cancelled',
  announcement_posted: 'Announcement posted',
  announcement_edited: 'Announcement edited',
  announcement_deleted: 'Announcement deleted',
};

const ACTION_OPTIONS = [
  { value: '', label: 'Any action' },
  ...Object.entries(ACTIONS).map(([value, label]) => ({ value, label })),
];

const ActivityPage = () => {
  const { filters, change, setPage } = useFilters({ action: '', moderatorId: '' });
  const load = useCallback(() => getActivity(filters), [filters]);
  const { data, error, loading } = useLoad(load);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <p className="flex-1 min-w-64 text-sm text-muted-foreground">
          What moderators have done. Entries can't be changed or removed from here.
        </p>
        <FilterSelect label="Action" options={ACTION_OPTIONS} value={filters.action} onChange={(action) => change({ action })} />
        <FilterSelect
          label="Moderator"
          options={[{ value: '', label: 'Any moderator' }, ...(data?.moderators ?? []).map(({ id, name }) => ({ value: id, label: name }))]}
          value={filters.moderatorId}
          onChange={(moderatorId) => change({ moderatorId })}
        />
      </div>

      <Card>
        <ListArea loading={loading} error={error} hasData={Boolean(data)} isEmpty={data?.total === 0} empty="No activity yet.">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Moderator</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((entry) => (
                <TableRow key={entry._id}>
                  <TableCell className="whitespace-nowrap">{formatDateTime(entry.createdAt)}</TableCell>
                  <TableCell className="whitespace-nowrap">{entry.moderatorName}</TableCell>
                  <TableCell className="whitespace-nowrap font-medium">{ACTIONS[entry.action] ?? entry.action}</TableCell>
                  <TableCell className="text-muted-foreground break-words">{entry.details}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ListArea>
        {data && <Pager page={filters.page} pages={data.pages} total={data.total} onChange={setPage} />}
      </Card>
    </div>
  );
};

export default ActivityPage;
