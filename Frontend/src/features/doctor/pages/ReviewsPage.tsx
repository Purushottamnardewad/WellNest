import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getReviews } from '@/utils/api';
import { Loader2, Star } from 'lucide-react';

const ReviewsPage = () => {
  const [reviews, setReviews] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true);
      const data = await getReviews();
      setReviews(data);
      setLoading(false);
    };
    fetchReviews();
  }, []);

  const StarRating = ({ rating }: { rating: number }) => (
    <div className="flex space-x-1">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${
            i < rating
              ? 'text-yellow-400 fill-yellow-400'
              : 'text-muted-foreground'
          }`}
        />
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!reviews) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-background p-6">
        <Star className="w-16 h-16 text-muted-foreground/50 mb-4" />
        <h2 className="text-2xl font-bold text-foreground">Reviews Not Available</h2>
        <p className="text-muted-foreground text-center mt-2 max-w-md">
          The reviews feature is currently not implemented on the server. Please check back later once this module goes live.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 bg-background text-foreground min-h-screen">

        {/* OVERVIEW */}
        <Card className="lg:col-span-1 bg-card text-card-foreground border-border">

          <CardHeader>
            <CardTitle>Rating Overview</CardTitle>
          </CardHeader>

          <CardContent className="text-center">

            <div className="text-5xl font-bold text-foreground">
              {reviews?.average || 0}
            </div>

            <div className="flex justify-center my-2">
              <StarRating rating={Math.round(reviews?.average || 0)} />
            </div>

            <p className="text-sm text-muted-foreground">
              Based on {reviews?.total || 0} reviews
            </p>

          </CardContent>

        </Card>

        {/* REVIEWS */}
        <Card className="lg:col-span-2 bg-card text-card-foreground border-border">

          <CardHeader>
            <CardTitle>Recent Reviews</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">

            {(reviews?.comments || []).map((comment: any) => (
              <div
                key={comment.id}
                className="border-b border-border pb-4 last:border-b-0"
              >

                <div className="flex items-start space-x-3">

                  {/* AVATAR */}
                  <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shrink-0">
                    <span className="text-primary-foreground font-semibold">
                      {comment?.patient?.initials || 'U'}
                    </span>
                  </div>

                  {/* CONTENT */}
                  <div className="flex-1">

                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-foreground">
                        {comment?.patient?.name || 'Unknown Patient'}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {comment?.date || 'Unknown Date'}
                      </span>

                      <StarRating rating={comment.rating} />
                    </div>

                    <p className="text-sm text-muted-foreground mt-1">
                      {comment.comment}
                    </p>

                  </div>

                </div>

              </div>
            ))}

          </CardContent>

        </Card>

      </div>
    </>
  );
};

export default ReviewsPage;