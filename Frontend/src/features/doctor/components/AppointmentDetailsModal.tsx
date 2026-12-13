import { useCallback } from 'react';
import type { ReactNode } from 'react';
import { PageLoader } from '@/components/shared/PageLoader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getAppointmentById } from '@/utils/api';
import { appointmentDay, formatDay } from '@/utils/clinicTime';
import { personLabel } from '@/utils/people';
import { useLoad } from '@/utils/useLoad';
import { VisitNotesForm } from './VisitNotesForm';

const Facts = ({ title, facts }: { title: string; facts: [string, ReactNode][] }) => (
  <section>
    <h3 className="mb-2 font-semibold">{title}</h3>
    <dl className="grid gap-4 rounded-lg bg-muted p-4 text-sm sm:grid-cols-2">
      {facts.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="whitespace-pre-wrap break-words font-medium">{value || 'Not provided'}</dd>
        </div>
      ))}
    </dl>
  </section>
);

const Details = ({ appointmentId }: { appointmentId: string }) => {
  const load = useCallback(() => getAppointmentById(appointmentId), [appointmentId]);
  const { data, error } = useLoad<any>(load);

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!data) return <PageLoader />;

  const { patient } = data;
  return (
    <div className="space-y-6">
      <Facts
        title="Visit"
        facts={[
          ['When', `${formatDay(appointmentDay(data))} at ${data.time}`],
          ['Status', <StatusBadge key="status" status={data.status} />],
          ['Type', <span key="type" className="capitalize">{data.appointmentType}</span>],
          ['Reason', data.reason],
        ]}
      />
      <Facts
        title="Patient"
        facts={[
          ['Name', patient && personLabel(patient)],
          ['Age', patient?.age != null && `${patient.age} years`],
          ['Gender', patient?.gender && <span className="capitalize">{patient.gender}</span>],
          ...((patient?.patientId
            ? [['Blood group', patient.bloodGroup], ['Allergies', patient.allergies], ['Phone', patient.phone], ['Email', patient.email]]
            : []) as [string, ReactNode][]),
        ]}
      />
      {!patient?.patientId && (
        <p className="text-sm text-muted-foreground">Contact and health details appear once you approve the appointment.</p>
      )}
      {['ongoing', 'completed'].includes(data.status) && (
        <section>
          <h3 className="mb-2 font-semibold">Visit notes</h3>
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
