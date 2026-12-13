import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageLoader } from '@/components/shared/PageLoader';
import { matches as matchesSearch, SearchInput } from '@/components/shared/SearchInput';
import { RecordsView } from '@/components/shared/RecordsView';
import { getPatients } from '@/utils/api';
import { formatDay } from '@/utils/clinicTime';
import { initialsOf, personKey, personLabel } from '@/utils/people';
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
    <div>
      <Card className="bg-card text-card-foreground border-border">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <CardTitle>My patients</CardTitle>
            <SearchInput label="Search by name, email or phone" value={search} onChange={setSearch} />
          </div>
        </CardHeader>

        <CardContent>
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          {!patients && !error && <PageLoader />}
          {patients?.length === 0 && (
            <p className="text-sm text-muted-foreground">Patients appear here once you approve their appointment.</p>
          )}
          {patients && patients.length > 0 && matches?.length === 0 && (
            <p className="text-sm text-muted-foreground">No patients match "{search}".</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {matches?.map((patient) => (
              <button
                key={personKey(patient)}
                type="button"
                onClick={() => setSelected(patient)}
                className="text-left border border-border bg-card rounded-lg p-4 hover:bg-muted transition"
              >
                <span className="flex items-center gap-3">
                  <span className="w-12 h-12 shrink-0 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-semibold">
                    {initialsOf(patient.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-foreground truncate">{patient.name}</span>
                    <span className="block text-sm text-muted-foreground truncate">
                      {patient.relation ? `${patient.relation} of ${patient.accountName}` : patient.email}
                    </span>
                  </span>
                </span>
                <span className="block text-sm text-muted-foreground mt-3">
                  Last visit: {patient.lastVisit ? formatDay(patient.lastVisit.slice(0, 10)) : 'No visits yet'}
                </span>
              </button>
            ))}
          </div>
        </CardContent>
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
    </div>
  );
};

export default RecordsPage;
