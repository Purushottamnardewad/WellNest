import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { Toolbar } from '@/components/shared/Toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/utils/clinicTime';
import { deleteUser, getUsers, setUserActive } from '@/utils/moderatorApi';
import type { ManagedUser } from '@/utils/moderatorApi';
import { errorMessage } from '@/utils/errorMessage';
import { useLoad } from '@/utils/useLoad';
import { FilterSelect, FilterTabs, ListArea, Pager, SearchBox } from '../components/ListTools';
import { useFilters } from '../components/useFilters';

const ROLES = [
  { value: 'patient', label: 'Patients' },
  { value: 'doctor', label: 'Doctors' },
];
const STATUSES = [
  { value: '', label: 'Any status' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
];
// Only doctors go through approval
const DOCTOR_STATUSES = [...STATUSES, { value: 'pending', label: 'Pending' }, { value: 'rejected', label: 'Rejected' }];

const WHAT_IS_DELETED = {
  patient:
    'Their account, family members, visits, prescriptions, documents and unpaid bills will be deleted. Paid bills stay in the clinic\'s accounts. This can\'t be undone.',
  doctor:
    'Their account will be deleted and their open appointments cancelled. Patients keep their past visits, prescriptions and bills. This can\'t be undone.',
};

const UsersPage = () => {
  const confirm = useConfirm();
  const { filters, change, setPage } = useFilters({ role: 'patient', status: '', search: '' });
  const [savingId, setSavingId] = useState<string | null>(null);
  const load = useCallback(() => getUsers(filters), [filters]);
  const { data, error, loading, reload } = useLoad(load);

  const toggle = async (user: ManagedUser) => {
    const suspending = user.status !== 'suspended';
    const sure = !suspending || (await confirm({
      title: `Suspend ${user.name}?`,
      description: "They will be logged out and won't be able to log in.",
      confirmLabel: 'Suspend Account',
    }));
    if (!sure) return;

    setSavingId(user.id);
    try {
      const { upcomingAppointments: left } = await setUserActive(user.id, !suspending);
      toast.success(`${user.name} ${suspending ? 'suspended' : 'reactivated'}`);
      if (suspending && left > 0) {
        toast.warning(
          `${user.name} still has ${left} upcoming ${left === 1 ? 'appointment' : 'appointments'}. Cancel them from the Appointments page if needed.`,
          { duration: 10000 }
        );
      }
    } catch (err) {
      toast.error(errorMessage(err));
    }
    await reload();
    setSavingId(null);
  };

  const remove = async (user: ManagedUser) => {
    const sure = await confirm({
      title: `Delete ${user.name}?`,
      description: WHAT_IS_DELETED[user.role],
      confirmLabel: 'Delete Account',
    });
    if (!sure) return;

    setSavingId(user.id);
    try {
      const { cancelledAppointments: cancelled } = await deleteUser(user.id);
      toast.success(
        cancelled > 0
          ? `${user.name} deleted and ${cancelled} upcoming ${cancelled === 1 ? 'appointment' : 'appointments'} cancelled`
          : `${user.name} deleted`
      );
    } catch (err) {
      toast.error(errorMessage(err));
    }
    await reload();
    setSavingId(null);
  };

  return (
    <div className="space-y-6">
      <Toolbar actions={<SearchBox placeholder="Search by name or email" onSearch={(search) => change({ search })} />}>
        <FilterTabs label="Role" options={ROLES} value={filters.role} onChange={(role) => change({ role, status: '' })} />
        <FilterSelect
          label="Status"
          options={filters.role === 'doctor' ? DOCTOR_STATUSES : STATUSES}
          value={filters.status}
          onChange={(status) => change({ status })}
        />
      </Toolbar>

      <Card className="overflow-hidden">
        <ListArea loading={loading} error={error} hasData={Boolean(data)} isEmpty={data?.total === 0} empty="No accounts match.">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {[user.email, user.specialty].filter(Boolean).join(', ')}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">{user.phone ?? 'Not provided'}</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">{formatDate(user.createdAt)}</TableCell>
                  <TableCell><StatusBadge status={user.status} /></TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <Button size="sm" variant="outline" disabled={savingId !== null} onClick={() => toggle(user)}>
                      {user.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-1 hover:text-destructive"
                      aria-label={`Delete ${user.name}`}
                      disabled={savingId !== null}
                      onClick={() => remove(user)}
                    >
                      Delete
                    </Button>
                  </TableCell>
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

export default UsersPage;
