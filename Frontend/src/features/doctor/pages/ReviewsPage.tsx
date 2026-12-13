import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StarRating } from '@/components/shared/StarRating';
import { getReviews } from '@/utils/api';
import type { DoctorReviews } from '@/utils/api';
import { formatDate } from '@/utils/clinicTime';
import { initialsOf } from '@/utils/people';

const ReviewsPage = () => {
  const [reviews, setReviews] = useState<DoctorReviews | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getReviews().then(setReviews).catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <p className="p-6 text-sm text-destructive" role="alert">{error}</p>;
  if (!reviews) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start bg-background text-foreground min-h-screen">
      <Card className="bg-card text-card-foreground border-border">
        <CardHeader>
          <CardTitle>Rating Overview</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-5xl font-bold">{reviews.total > 0 ? reviews.average.toFixed(1) : '-'}</p>
          <StarRating rating={reviews.average} className="my-2" />
          <p className="text-sm text-muted-foreground">
            Based on {reviews.total} {reviews.total === 1 ? 'review' : 'reviews'}
          </p>
          <ul className="mt-6 space-y-2 text-sm">
            {reviews.breakdown.map(({ stars, count }) => (
              <li key={stars} className="flex items-center gap-3">
                <span className="w-12 text-left text-muted-foreground">{stars} star</span>
                <span className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                  <span
                    className="block h-full bg-yellow-400"
                    style={{ width: `${reviews.total ? (count / reviews.total) * 100 : 0}%` }}
                  />
                </span>
                <span className="w-6 text-right text-muted-foreground">{count}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2 bg-card text-card-foreground border-border">
        <CardHeader>
          <CardTitle>Recent Reviews</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {reviews.comments.length === 0 && (
            <p className="text-sm text-muted-foreground">Patients can review you after a completed visit.</p>
          )}
          {reviews.comments.map((review) => (
            <article key={review.id} className="flex items-start gap-3 border-b border-border pb-4 last:border-b-0">
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shrink-0 text-primary-foreground font-semibold">
                {initialsOf(review.patientName)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{review.patientName}</p>
                  <span className="text-xs text-muted-foreground">{formatDate(review.date)}</span>
                </div>
                <StarRating rating={review.rating} />
                {review.comment && <p className="text-sm text-muted-foreground mt-1 break-words">{review.comment}</p>}
              </div>
            </article>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default ReviewsPage;
