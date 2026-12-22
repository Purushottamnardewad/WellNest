import { useEffect, useState } from 'react';
import { CircleAlert, Users } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageLoader } from '@/components/shared/PageLoader';
import { SearchInput } from '@/components/shared/SearchInput';
import { matches as matchesSearch } from '@/utils/search';
import { RecordsView } from '@/components/shared/RecordsView';
import { getPatients } from '@/utils/api';
import { formatDay } from '@/utils/clinicTime';
import { personKey, personLabel } from '@/utils/people';
import type { PatientOfDoctor } from '@/utils/people';

const RecordsPage = () => {
  const [patients, setPatients] = useState<PatientOfDoctor[] | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<PatientOfDoctor | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    getPatients().then(setPatients).catch((err: Error) => setError(err.message));
  }, []);

  const matches = patients?.filter((patient) =>
    matchesSearch(search, patient.name, patient.accountName, patient.email, patient.phone)
  );

  return (
    <>
      <Card className="overflow-hidden">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle>My patients</CardTitle>
          <SearchInput label="Search by name, email or phone" value={search} onChange={setSearch} />
        </CardHeader>

        {error && <Callout tone="danger" role="alert" icon={<CircleAlert />} className="mx-4 mb-4 sm:mx-5 sm:mb-5">{error}</Callout>}
        {!patients && !error && <PageLoader />}
        {patients?.length === 0 && (
          <EmptyState icon={<Users />} title="Patients appear here once you approve their appointment." className="border-t" />
        )}
        {patients && patients.length > 0 && matches?.length === 0 && (
          <EmptyState icon={<Users />} title={`No patients match "${search}".`} className="border-t" />
        )}

        {matches && matches.length > 0 && (
          /* Each ring draws the line to the next patient, like the number cards */
          <div className="grid grid-cols-1 gap-px border-t md:grid-cols-2 lg:grid-cols-3">
            {matches.map((patient) => (
              <button
                key={personKey(patient)}
                type="button"
                onClick={() => setSelected(patient)}
                className="relative flex items-start gap-3 bg-card p-4 text-left outline-none ring-1 ring-border transition-colors hover:bg-accent focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:p-5"
              >
                <Avatar name={patient.name} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{patient.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {patient.relation ? `${patient.relation} of ${patient.accountName}` : patient.email}
                  </span>
                  <span className="mt-1.5 block text-xs tabular-nums text-muted-foreground">
                    Last visit: {patient.lastVisit ? formatDay(patient.lastVisit.slice(0, 10)) : 'No visits yet'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>Patient Records</DialogTitle>
            <DialogDescription>{selected && personLabel(selected)}</DialogDescription>
          </DialogHeader>
          {selected && <RecordsView person={selected} />}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default RecordsPage;
