import { useState } from 'react';
import { AlertTriangle, CircleAlert, Download, Eye, Pill, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { SearchInput } from '@/components/shared/SearchInput';
import { matches } from '@/utils/search';
import { StatsCard, StatsGrid } from '@/components/shared/StatsCard';
import { Toolbar } from '@/components/shared/Toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getPrescriptionPdf, getPrescriptions, saveFile } from '@/utils/api';
import { formatDate } from '@/utils/clinicTime';
import { errorMessage } from '@/utils/errorMessage';
import { endsSoon, isActive } from '@/utils/prescriptions';
import { useLoad } from '@/utils/useLoad';

export default function PrescriptionsPage() {
  const { data: prescriptions, error } = useLoad(getPrescriptions);
  const [search, setSearch] = useState('');

  const download = async (id: string) => {
    try {
      saveFile(await getPrescriptionPdf(id, 'download'), `prescription-${id.slice(-8)}.pdf`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const view = async (id: string) => {
    // Opened right away: browsers block a window that appears after a wait
    const tab = window.open('', '_blank');
    try {
      const url = URL.createObjectURL(await getPrescriptionPdf(id, 'view'));
      if (tab) tab.location.href = url;
      else toast.error('Your browser blocked the new tab. Use Download instead.');
    } catch (err) {
      tab?.close();
      toast.error(errorMessage(err));
    }
  };

  if (error) return <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>;
  if (!prescriptions) return <PageLoader />;

  const found = prescriptions.filter((prescription) =>
    matches(search, prescription.patientName, prescription.doctorName, ...prescription.medications.map(({ name }) => name))
  );

  return (
    <div className="space-y-6">
      <StatsGrid className="grid-cols-2 sm:grid-cols-3">
        <StatsCard title="Active" value={prescriptions.filter(isActive).length} icon={<Pill />} />
        <StatsCard title="Ending in 3 days" value={prescriptions.filter(endsSoon).length} icon={<AlertTriangle />} />
        <StatsCard title="Total" value={prescriptions.length} icon={<RefreshCw />} />
      </StatsGrid>

      {prescriptions.length > 0 && (
        <Toolbar><SearchInput label="Search by medicine or doctor" value={search} onChange={setSearch} /></Toolbar>
      )}
      {found.length === 0 && (
        <Card>
          <EmptyState icon={<Pill />} title={prescriptions.length === 0 ? 'No prescriptions yet.' : 'No prescriptions match.'} />
        </Card>
      )}

      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {found.map((prescription) => (
          <li key={prescription.id}>
            <Card className="flex h-full flex-col p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold">{prescription.patientName}</h2>
                  <p className="text-sm text-muted-foreground">Prescribed by {prescription.doctorName}</p>
                </div>
                <span className="text-xs leading-5 tabular-nums text-muted-foreground">{formatDate(prescription.createdAt)}</span>
              </div>
              <ul className="mt-4 space-y-1.5 text-sm">
                {prescription.medications.map((medication, index) => (
                  <li key={index}>
                    <span className="font-medium">{medication.name}</span>{' '}
                    <span className="text-muted-foreground">{medication.dosage}, {medication.duration}</span>
                  </li>
                ))}
              </ul>
              {prescription.notes && <p className="mt-4 whitespace-pre-wrap break-words border-t pt-3 text-sm text-muted-foreground">{prescription.notes}</p>}
              <div className="mt-auto flex gap-2 pt-5">
                <Button variant="outline" className="flex-1" onClick={() => view(prescription.id)}>
                  <Eye aria-hidden /> View
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => download(prescription.id)}>
                  <Download aria-hidden /> Download
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
