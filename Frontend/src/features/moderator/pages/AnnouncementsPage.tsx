import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDateTime } from '@/utils/clinicTime';
import { deleteAnnouncement, editAnnouncement, getAnnouncements, postAnnouncement } from '@/utils/moderatorApi';
import type { Announcement, Audience } from '@/utils/moderatorApi';
import { errorMessage } from '@/utils/errorMessage';
import { useLoad } from '@/utils/useLoad';
import { FilterSelect, ListArea, Pager } from '../components/ListTools';
import { useFilters } from '../components/useFilters';

const AUDIENCES: { value: Audience; label: string }[] = [
  { value: 'all', label: 'Doctors and patients' },
  { value: 'doctors', label: 'Doctors only' },
  { value: 'patients', label: 'Patients only' },
];

const audienceLabel = (audience: Audience) => AUDIENCES.find(({ value }) => value === audience)?.label;

const EMPTY = { title: '', message: '', audience: 'all' as Audience };

const AnnouncementsPage = () => {
  const confirm = useConfirm();
  const { filters, setPage } = useFilters({});
  const load = useCallback(() => getAnnouncements(filters), [filters]);
  const { data, error, loading, reload } = useLoad(load);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await editAnnouncement(editingId, { title: form.title, message: form.message });
        toast.success('Announcement updated');
      } else {
        const { recipients } = await postAnnouncement(form);
        toast.success(`Announcement sent to ${recipients} ${recipients === 1 ? 'person' : 'people'}`);
        setPage(1);
      }
      reset();
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
    setSaving(false);
  };

  const edit = ({ _id, title, message, audience }: Announcement) => {
    setEditingId(_id);
    setForm({ title, message, audience });
    document.getElementById('title')?.focus();
  };

  const remove = async (announcement: Announcement) => {
    const sure = await confirm({
      title: 'Delete this announcement?',
      description: `"${announcement.title}" will disappear from everyone's notifications.`,
      confirmLabel: 'Delete',
    });
    if (!sure) return;
    try {
      await deleteAnnouncement(announcement._id);
      toast.success('Announcement deleted');
      if (editingId === announcement._id) reset();
    } catch (err) {
      toast.error(errorMessage(err));
    }
    await reload();
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? 'Edit announcement' : 'New announcement'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input id="title" required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="message">Message</Label>
              <Textarea id="message" required rows={5} maxLength={1000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            {editingId ? (
              <p className="text-sm text-muted-foreground">
                Sent to: {audienceLabel(form.audience)}. This can't be changed once it's posted.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Send to</span>
                <FilterSelect label="Send to" options={AUDIENCES} value={form.audience} onChange={(audience) => setForm({ ...form, audience })} />
              </div>
            )}
            <div className="flex gap-2">
              <Button type="submit" disabled={saving || !form.title.trim() || !form.message.trim()}>
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Post Announcement'}
              </Button>
              {editingId && <Button type="button" variant="outline" disabled={saving} onClick={reset}>Cancel</Button>}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Posted</CardTitle>
        </CardHeader>
        <div className="border-t">
          <ListArea loading={loading} error={error} hasData={Boolean(data)} isEmpty={data?.total === 0} empty="Nothing posted yet.">
            <ul className="divide-y">
              {data?.items.map((announcement) => (
                <li key={announcement._id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 py-3.5 sm:px-5">
                  <div className="min-w-0 flex-1 basis-64">
                    <h3 className="break-words text-sm font-medium">{announcement.title}</h3>
                    <p className="mt-0.5 whitespace-pre-line break-words text-sm text-muted-foreground">{announcement.message}</p>
                    <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">
                      {audienceLabel(announcement.audience)}. Posted by {announcement.postedByName} on {formatDateTime(announcement.createdAt)}
                      {announcement.updatedAt !== announcement.createdAt && ' (edited)'}
                    </p>
                  </div>
                  <div className="-ml-3 flex sm:-mr-3 sm:-mt-1.5 sm:ml-0">
                    <Button size="sm" variant="ghost" aria-label={`Edit ${announcement.title}`} onClick={() => edit(announcement)}>Edit</Button>
                    <Button size="sm" variant="ghost" className="hover:text-destructive" aria-label={`Delete ${announcement.title}`} onClick={() => remove(announcement)}>Delete</Button>
                  </div>
                </li>
              ))}
            </ul>
          </ListArea>
        </div>
        {data && <Pager page={filters.page} pages={data.pages} total={data.total} onChange={setPage} />}
      </Card>
    </div>
  );
};

export default AnnouncementsPage;
