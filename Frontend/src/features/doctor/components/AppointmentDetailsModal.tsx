import { useCallback } from 'react';
import { CircleAlert } from 'lucide-react';
import { Callout } from '@/components/shared/Callout';
import { FactList } from '@/components/shared/FactList';
import type { Fact } from '@/components/shared/FactList';
import { PageLoader } from '@/components/shared/PageLoader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getAppointmentById } from '@/utils/api';
import { appointmentDay, formatDay } from '@/utils/clinicTime';
import { personLabel } from '@/utils/people';
import { useLoad } from '@/utils/useLoad';
import { VisitNotesForm } from './VisitNotesForm';

const SECTION = 'border-t pt-5 first:border-t-0 first:pt-0';
const HEADING = 'mb-3 text-sm font-semibold';

const Details = ({ appointmentId }: { appointmentId: string }) => {
  const load = useCallback(() => getAppointmentById(appointmentId), [appointmentId]);
  const { data, error } = useLoad<any>(load);

  if (error) return <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>;
  if (!data) return <PageLoader />;

  const { patient } = data;
  return (
    <div className="space-y-5">
      <section className={SECTION}>
        <h3 className={HEADING}>Visit</h3>
        <FactList
          facts={[
            ['When', `${formatDay(appointmentDay(data))} at ${data.time}`],
            ['Status', <StatusBadge key="status" status={data.status} />],
            ['Type', <span key="type" className="capitalize">{data.appointmentType}</span>],
            ['Reason', data.reason],
          ]}
        />
      </section>
      <section className={SECTION}>
        <h3 className={HEADING}>Patient</h3>
        <FactList
          facts={[
            ['Name', patient && personLabel(patient)],
            ['Age', patient?.age != null && `${patient.age} years`],
            ['Gender', patient?.gender && <span className="capitalize">{patient.gender}</span>],
            ...((patient?.patientId
              ? [['Blood group', patient.bloodGroup], ['Allergies', patient.allergies], ['Phone', patient.phone], ['Email', patient.email, 'wide']]
              : []) as Fact[]),
          ]}
        />
        {!patient?.patientId && (
          <p className="mt-4 text-sm text-muted-foreground">Contact and health details appear once you approve the appointment.</p>
        )}
      </section>
      {['ongoing', 'completed'].includes(data.status) && (
        <section className={SECTION}>
          <h3 className="text-sm font-semibold">Visit notes</h3>
          <VisitNotesForm appointmentId={data.appointmentId} initial={data} />
        </section>
      )}
    </div>
  );
};

export function AppointmentDetailsModal({ appointmentId, onClose }: { appointmentId: string | null; onClose: () => void }) {
  return (
    <Dialog open={appointmentId !== null} onOpenChange={(open) => !open && onClose()}>
      {appointmentId && (
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
            <DialogDescription>Only you and the patient can see these.</DialogDescription>
          </DialogHeader>
          <Details key={appointmentId} appointmentId={appointmentId} />
        </DialogContent>
      )}
    </Dialog>
  );
}
