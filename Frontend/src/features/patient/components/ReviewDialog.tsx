import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { StarPicker } from '@/components/shared/StarRating';
import { submitReview } from '@/utils/api';

interface ReviewDialogProps {
  appointment: { _id: string; doctorName: string };
  onClose: () => void;
  onDone: () => void;
}

export function ReviewDialog({ appointment, onClose, onDone }: ReviewDialogProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await submitReview({ appointmentId: appointment._id, rating, comment });
      toast.success('Thank you for your review');
      onDone();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send your review');
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Review {appointment.doctorName}</DialogTitle>
          <DialogDescription>The doctor sees your name and comment. Other patients only see the average rating.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <StarPicker value={rating} onChange={setRating} />
          <div className="space-y-1.5">
            <Label htmlFor="review-comment">Comment (optional)</Label>
            <Textarea id="review-comment" value={comment} maxLength={500} onChange={(e) => setComment(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving || rating === 0}>{saving ? 'Sending...' : 'Send Review'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
