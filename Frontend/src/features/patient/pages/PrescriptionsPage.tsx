import { useState } from 'react';
import { AlertTriangle, Download, Eye, Pill, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { PageLoader } from '@/components/shared/PageLoader';
import { matches, SearchInput } from '@/components/shared/SearchInput';
import { StatsCard } from '@/components/shared/StatsCard';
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

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!prescriptions) return <PageLoader />;

  const found = prescriptions.filter((prescription) =>
    matches(search, prescription.patientName, prescription.doctorName, ...prescription.medications.map(({ name }) => name))
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatsCard title="Active" value={prescriptions.filter(isActive).length} icon={<Pill className="h-5 w-5" />} />
        <StatsCard title="Ending in 3 days" value={prescriptions.filter(endsSoon).length} icon={<AlertTriangle className="h-5 w-5" />} />
        <StatsCard title="Total" value={prescriptions.length} icon={<RefreshCw className="h-5 w-5" />} />
      </div>

      {prescriptions.length > 0 && (
        <SearchInput label="Search by medicine or doctor" value={search} onChange={setSearch} />
      )}
      {found.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {prescriptions.length === 0 ? 'No prescriptions yet.' : 'No prescriptions match.'}
        </p>
      )}

      <ul className="grid gap-4 lg:grid-cols-2">
        {found.map((prescription) => (
          <li key={prescription.id}>
            <Card className="flex h-full flex-col p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold">{prescription.patientName}</h2>
                  <p className="text-sm text-muted-foreground">Prescribed by {prescription.doctorName}</p>
                </div>
                <span className="text-sm text-muted-foreground">{formatDate(prescription.createdAt)}</span>
              </div>
              <ul className="mt-4 space-y-1 text-sm">
                {prescription.medications.map((medication, index) => (
                  <li key={index}>{medication.name} {medication.dosage}, {medication.duration}</li>
                ))}
              </ul>
              {prescription.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{prescription.notes}</p>}
              <div className="mt-auto flex gap-3 pt-5">
                <Button variant="outline" className="flex-1" onClick={() => view(prescription.id)}>
                  <Eye className="mr-2 h-4 w-4" aria-hidden /> View
                </Button>
                <Button className="flex-1" onClick={() => download(prescription.id)}>
                  <Download className="mr-2 h-4 w-4" aria-hidden /> Download
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
