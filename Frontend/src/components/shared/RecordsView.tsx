import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, FileText, Image as ImageIcon, Loader2, Pill, Stethoscope, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar } from '@/components/shared/Avatar';
import { Callout } from '@/components/shared/Callout';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { FactList } from '@/components/shared/FactList';
import type { Fact } from '@/components/shared/FactList';
import { PageLoader } from '@/components/shared/PageLoader';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { deleteDocument, downloadDocument, getRecords, uploadDocument } from '@/utils/api';
import type { MedicalDocument, MedicalRecords } from '@/utils/api';
import { appointmentDay, formatDate, formatDay } from '@/utils/clinicTime';
import type { Person } from '@/utils/people';

const MAX_BYTES = 5 * 1024 * 1024;
const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const Section = ({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) => (
  <section>
    <SectionHeader title={title} action={action} />
    {children}
  </section>
);

type RecordsViewProps = { person: Pick<Person, 'patientId' | 'familyMemberId'> };

/** One person's visits, prescriptions and documents. Used by patients and doctors. */
export function RecordsView({ person: { patientId, familyMemberId } }: RecordsViewProps) {
  const [result, setResult] = useState<{ loadedBy?: () => Promise<MedicalRecords>; records?: MedicalRecords; error?: string }>({});
  const [uploading, setUploading] = useState(false);
  const confirm = useConfirm();
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(
    () => getRecords({ patientId, familyMemberId }),
    [patientId, familyMemberId]
  );

  useEffect(() => {
    let current = true;
    load()
      .then((records) => current && setResult({ loadedBy: load, records }))
      .catch((err: Error) => current && setResult({ loadedBy: load, error: err.message }));
    return () => {
      current = false;
    };
  }, [load]);

  // An answer for someone else doesn't count, so a new person starts from the loader
  const records = result.loadedBy === load ? result.records ?? null : null;
  const error = result.loadedBy === load ? result.error ?? '' : '';

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same file can be picked again
    if (!file) return;
    if (!FILE_TYPES.includes(file.type)) return toast.error('Only PDF, JPG and PNG files can be uploaded');
    if (file.size > MAX_BYTES) return toast.error('Files can be up to 5 MB');

    setUploading(true);
    try {
      await uploadDocument({ patientId, familyMemberId }, file);
      setResult({ loadedBy: load, records: await load() });
      toast.success('Document uploaded');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (document: MedicalDocument) => {
    try {
      await downloadDocument(document);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed');
    }
  };

  const handleDelete = async (document: MedicalDocument) => {
    const sure = await confirm({
      title: 'Delete this document?',
      description: `"${document.name}" can't be brought back.`,
      confirmLabel: 'Delete',
    });
    if (!sure) return;
    try {
      await deleteDocument(document.id);
      setResult({ loadedBy: load, records: await load() });
      toast.success('Document deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  if (error) return <Callout tone="danger" role="alert">{error}</Callout>;
  if (!records) {
    return <PageLoader />;
  }

  const { person, visits, prescriptions, documents } = records;
  const facts: Fact[] = [
    ['Age', person.age === null ? null : `${person.age} years`],
    ['Gender', person.gender && person.gender[0].toUpperCase() + person.gender.slice(1)],
    ['Blood group', person.bloodGroup],
    ['Phone', person.phone],
    ['Email', person.email, 'wide'],
  ];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div className="space-y-4">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <Avatar name={person.name} size="lg" />
            <div className="min-w-0">
              <p className="break-words text-md font-semibold">{person.name}</p>
              {person.relation && (
                <p className="text-sm text-muted-foreground">{person.relation} of {person.accountName}</p>
              )}
            </div>
          </div>
          <FactList facts={facts} className="mt-5 border-t pt-5" />
        </Card>

        {person.allergies && (
          <Callout tone="danger" icon={<AlertTriangle />}>
            <p className="font-medium">Allergies</p>
            <p className="mt-0.5 whitespace-pre-wrap break-words">{person.allergies}</p>
          </Callout>
        )}
      </div>

      <div className="min-w-0 space-y-8 lg:col-span-2">
        <Section title="Visits">
          {visits.length === 0 ? (
            <Card><EmptyState icon={<Stethoscope />} title="No completed visits yet." /></Card>
          ) : (
            <ul className="ml-1 space-y-6 border-l">
              {visits.map((visit) => (
                <li key={visit.id} className="relative pl-5">
                  <span className="absolute -left-[3.5px] top-[7px] size-1.5 rounded-full bg-subtle-foreground" aria-hidden />
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                    <p className="min-w-0 break-words text-sm font-medium">{visit.diagnosis ?? 'No diagnosis recorded'}</p>
                    <p className="text-xs tabular-nums text-muted-foreground">{formatDay(appointmentDay(visit))}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {visit.doctorName}{visit.specialty && `, ${visit.specialty}`}
                  </p>
                  {visit.reason && <p className="mt-2 break-words text-sm text-muted-foreground">Reason: {visit.reason}</p>}
                  {visit.visitNotes && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{visit.visitNotes}</p>}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Prescriptions">
          {prescriptions.length === 0 ? (
            <Card><EmptyState icon={<Pill />} title="No prescriptions yet." /></Card>
          ) : (
            <Card>
              <ul className="divide-y">
                {prescriptions.map((prescription) => (
                  <li key={prescription.id} className="px-4 py-3 sm:px-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-muted-foreground">
                      <span className="text-sm">{prescription.doctorName}</span>
                      <span className="text-xs tabular-nums">{formatDate(prescription.createdAt)}</span>
                    </div>
                    <ul className="mt-1 text-sm">
                      {prescription.medications.map((medication, index) => (
                        <li key={index}>{medication.name} {medication.dosage}, {medication.duration}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </Section>

        <Section
          title="Documents"
          action={
            <>
              <input
                ref={fileInput}
                type="file"
                accept={FILE_TYPES.join(',')}
                aria-label="Upload a document"
                className="sr-only"
                tabIndex={-1}
                onChange={handleUpload}
              />
              <Button type="button" size="sm" variant="outline" disabled={uploading} onClick={() => fileInput.current?.click()}>
                {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
                {uploading ? 'Uploading...' : 'Upload'}
              </Button>
            </>
          }
        >
          {documents.length === 0 ? (
            <Card>
              <EmptyState icon={<FileText />} title="No documents yet." description="You can upload PDF, JPG and PNG files up to 5 MB." />
            </Card>
          ) : (
            <Card>
              <ul className="divide-y">
                {documents.map((document) => (
                  <li key={document.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      {document.contentType === 'application/pdf' ? (
                        <FileText className="size-4" aria-hidden />
                      ) : (
                        <ImageIcon className="size-4" aria-hidden />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{document.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatSize(document.size)}, added by {document.uploaderName} on {formatDate(document.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0">
                      <Button type="button" size="icon" variant="ghost" className="sm:size-8" aria-label={`Download ${document.name}`} onClick={() => handleDownload(document)}>
                        <Download />
                      </Button>
                      {document.canDelete && (
                        <Button type="button" size="icon" variant="ghost" className="hover:text-destructive sm:size-8" aria-label={`Delete ${document.name}`} onClick={() => handleDelete(document)}>
                          <Trash2 />
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </Section>
      </div>
    </div>
  );
}
