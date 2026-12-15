import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { Toolbar } from '@/components/shared/Toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/utils/clinicTime';
import { getDoctorsForApproval, setDoctorApproval } from '@/utils/moderatorApi';
import type { ApprovalStatus, DoctorForApproval } from '@/utils/moderatorApi';
import { errorMessage } from '@/utils/errorMessage';
import { useLoad } from '@/utils/useLoad';
import { FilterTabs, ListArea } from '../components/ListTools';

const FILTERS: { value: ApprovalStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const ApprovalsPage = () => {
  const confirm = useConfirm();
  const [filter, setFilter] = useState<ApprovalStatus>('pending');
  const [savingId, setSavingId] = useState<string | null>(null);
  const load = useCallback(() => getDoctorsForApproval(filter), [filter]);
  const { data: doctors, error, loading, reload } = useLoad(load);

  const decide = async (doctor: DoctorForApproval, status: 'approved' | 'rejected') => {
    const sure = status === 'approved' || (await confirm({
      title: `Reject ${doctor.name}?`,
      description: "They won't be able to log in. We'll email them the decision.",
      confirmLabel: 'Reject Doctor',
    }));
    if (!sure) return;

    setSavingId(doctor._id);
    try {
      await setDoctorApproval(doctor._id, status);
      toast.success(`${doctor.name} ${status}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
    await reload();
    setSavingId(null);
  };

  return (
    <div className="space-y-6">
      <Toolbar actions={<FilterTabs label="Approval status" options={FILTERS} value={filter} onChange={setFilter} />}>
        <p className="min-w-0 flex-1 basis-80 text-sm text-muted-foreground">
          Check each doctor's license before approving. Only approved doctors can log in or be booked.
        </p>
      </Toolbar>

      <Card className="overflow-hidden">
        <ListArea loading={loading} error={error} hasData={Boolean(doctors)} isEmpty={doctors?.length === 0} empty={`No ${filter} doctors.`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor</TableHead>
                <TableHead>Specialty</TableHead>
                <TableHead>License number</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors?.map((doctor) => (
                <TableRow key={doctor._id}>
                  <TableCell>
                    <p className="font-medium">{doctor.name}</p>
                    <p className="text-xs text-muted-foreground">{doctor.email}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{doctor.specialty || 'Not provided'}</TableCell>
                  <TableCell className="tabular-nums">{doctor.licenseNumber || 'Not provided'}</TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">{formatDate(doctor.createdAt)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      {doctor.approvalStatus !== 'approved' && (
                        <Button size="sm" disabled={savingId !== null} onClick={() => decide(doctor, 'approved')}>Approve</Button>
                      )}
                      {doctor.approvalStatus !== 'rejected' && (
                        <Button size="sm" variant="outline" disabled={savingId !== null} onClick={() => decide(doctor, 'rejected')}>
                          {doctor.approvalStatus === 'approved' ? 'Revoke' : 'Reject'}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ListArea>
      </Card>
    </div>
  );
};

export default ApprovalsPage;
