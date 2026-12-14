import { useEffect, useState } from 'react';
import { CircleAlert, Star } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StarRating } from '@/components/shared/StarRating';
import { getReviews } from '@/utils/api';
import type { DoctorReviews } from '@/utils/api';
import { formatDate } from '@/utils/clinicTime';

const ReviewsPage = () => {
  const [reviews, setReviews] = useState<DoctorReviews | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getReviews().then(setReviews).catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>;
  if (!reviews) {
    return <PageLoader />;
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Rating Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <p className="text-4xl font-semibold tabular-nums">{reviews.total > 0 ? reviews.average.toFixed(1) : '-'}</p>
            <div>
              <StarRating rating={reviews.average} className="flex" />
              <p className="mt-1 text-sm text-muted-foreground">
                Based on {reviews.total} {reviews.total === 1 ? 'review' : 'reviews'}
              </p>
            </div>
          </div>
          <ul className="mt-5 space-y-2.5 border-t pt-5 text-xs tabular-nums text-muted-foreground">
            {reviews.breakdown.map(({ stars, count }) => (
              <li key={stars} className="flex items-center gap-3">
                <span className="w-10">{stars} star</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-rating"
                    style={{ width: `${reviews.total ? (count / reviews.total) * 100 : 0}%` }}
                  />
                </span>
                <span className="w-6 text-right">{count}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Recent Reviews</CardTitle>
        </CardHeader>
        <div className="divide-y border-t">
          {reviews.comments.length === 0 && (
            <EmptyState icon={<Star />} title="Patients can review you after a completed visit." />
          )}
          {reviews.comments.map((review) => (
            <article key={review.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
              <Avatar name={review.patientName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <p className="text-sm font-medium">{review.patientName}</p>
                  <span className="text-xs tabular-nums text-muted-foreground">{formatDate(review.date)}</span>
                </div>
                <StarRating rating={review.rating} className="mt-0.5" />
                {review.comment && <p className="mt-1 break-words text-sm text-muted-foreground">{review.comment}</p>}
              </div>
            </article>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default ReviewsPage;
