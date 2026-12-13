import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, FileText, Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { PageLoader } from '@/components/shared/PageLoader';
import { Button } from '@/components/ui/button';
import { deleteDocument, downloadDocument, getRecords, uploadDocument } from '@/utils/api';
import type { MedicalDocument, MedicalRecords } from '@/utils/api';
import { appointmentDay, formatDate, formatDay } from '@/utils/clinicTime';
import { initialsOf } from '@/utils/people';
import type { Person } from '@/utils/people';

const MAX_BYTES = 5 * 1024 * 1024;
const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const Section = ({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) => (
  <section>
    <div className="flex items-center justify-between gap-4 mb-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm text-muted-foreground border border-dashed border-border rounded-lg p-4">{children}</p>
);

type RecordsViewProps = { person: Pick<Person, 'patientId' | 'familyMemberId'> };

/** One person's visits, prescriptions and documents. Used by patients and doctors. */
export function RecordsView({ person: { patientId, familyMemberId } }: RecordsViewProps) {
  const [records, setRecords] = useState<MedicalRecords | null>(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const confirm = useConfirm();
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(
    () => getRecords({ patientId, familyMemberId }),
    [patientId, familyMemberId]
  );

  useEffect(() => {
    let current = true;
    setRecords(null);
    setError('');
    load()
      .then((data) => current && setRecords(data))
      .catch((err: Error) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, [load]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same file can be picked again
    if (!file) return;
    if (!FILE_TYPES.includes(file.type)) return toast.error('Only PDF, JPG and PNG files can be uploaded');
    if (file.size > MAX_BYTES) return toast.error('Files can be up to 5 MB');

    setUploading(true);
    try {
      await uploadDocument({ patientId, familyMemberId }, file);
      setRecords(await load());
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
      setRecords(await load());
      toast.success('Document deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  if (error) return <p className="text-sm text-destructive" role="alert">{error}</p>;
  if (!records) {
    return <PageLoader />;
  }

  const { person, visits, prescriptions, documents } = records;
  const facts = [
    ['Age', person.age === null ? null : `${person.age} years`],
    ['Gender', person.gender && person.gender[0].toUpperCase() + person.gender.slice(1)],
    ['Blood group', person.bloodGroup],
    ['Phone', person.phone],
    ['Email', person.email],
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="space-y-4">
        <div className="bg-muted rounded-lg p-4 sm:p-6">
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-3 text-primary-foreground font-bold text-xl">
              {initialsOf(person.name)}
            </div>
            <p className="text-lg font-semibold text-foreground">{person.name}</p>
            {person.relation && (
              <p className="text-sm text-muted-foreground">{person.relation} of {person.accountName}</p>
            )}
          </div>
          <dl className="space-y-2 text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-foreground text-right break-words min-w-0">{value || 'Not provided'}</dd>
              </div>
            ))}
          </dl>
        </div>

        {person.allergies && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <AlertTriangle className="w-4 h-4 text-destructive" /> Allergies
            </p>
            <p className="text-sm text-foreground mt-1 whitespace-pre-wrap">{person.allergies}</p>
          </div>
        )}
      </div>

      <div className="lg:col-span-2 space-y-8 min-w-0">
        <Section title="Visits">
          {visits.length === 0 ? (
            <Empty>No completed visits yet.</Empty>
          ) : (
            <ul className="space-y-3">
              {visits.map((visit) => (
                <li key={visit.id} className="border border-border rounded-lg p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-medium text-foreground">{visit.diagnosis ?? 'No diagnosis recorded'}</p>
                    <p className="text-sm text-muted-foreground">{formatDay(appointmentDay(visit))}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {visit.doctorName}{visit.specialty && `, ${visit.specialty}`}
                  </p>
                  {visit.reason && <p className="text-sm text-muted-foreground mt-2">Reason: {visit.reason}</p>}
                  {visit.visitNotes && <p className="text-sm text-foreground mt-2 whitespace-pre-wrap">{visit.visitNotes}</p>}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Prescriptions">
          {prescriptions.length === 0 ? (
            <Empty>No prescriptions yet.</Empty>
          ) : (
            <ul className="space-y-3">
              {prescriptions.map((prescription) => (
                <li key={prescription.id} className="border border-border rounded-lg p-4">
                  <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
                    <span>{prescription.doctorName}</span>
                    <span>{formatDate(prescription.createdAt)}</span>
                  </div>
                  <ul className="mt-1 text-sm text-foreground">
                    {prescription.medications.map((medication, index) => (
                      <li key={index}>{medication.name} {medication.dosage}, {medication.duration}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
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
                {uploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                {uploading ? 'Uploading...' : 'Upload'}
              </Button>
            </>
          }
        >
          {documents.length === 0 ? (
            <Empty>No documents yet. You can upload PDF, JPG and PNG files up to 5 MB.</Empty>
          ) : (
            <ul className="space-y-2">
              {documents.map((document) => (
                <li key={document.id} className="flex items-center gap-3 border border-border rounded-lg p-3">
                  {document.contentType === 'application/pdf' ? (
                    <FileText className="w-6 h-6 shrink-0 text-muted-foreground" aria-hidden />
                  ) : (
                    <ImageIcon className="w-6 h-6 shrink-0 text-muted-foreground" aria-hidden />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{document.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatSize(document.size)}, added by {document.uploaderName} on {formatDate(document.createdAt)}
                    </p>
                  </div>
                  <Button type="button" size="sm" variant="ghost" aria-label={`Download ${document.name}`} onClick={() => handleDownload(document)}>
                    <Download className="w-4 h-4" />
                  </Button>
                  {document.canDelete && (
                    <Button type="button" size="sm" variant="ghost" aria-label={`Delete ${document.name}`} onClick={() => handleDelete(document)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
