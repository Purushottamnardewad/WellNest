import { useEffect, useState } from 'react';
import PageTransition from '@/components/shared/PageTransition';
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
        <Star key={i} className={`w-4 h-4 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
      ))}
    </div>
  );

  if (loading) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }

  return (
    <PageTransition>
      <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle>Rating Overview</CardTitle></CardHeader>
          <CardContent className="text-center">
            <div className="text-5xl font-bold text-gray-800">{reviews.average}</div>
            <div className="flex justify-center my-2"><StarRating rating={Math.round(reviews.average)} /></div>
            <p className="text-sm text-gray-600">Based on {reviews.total} reviews</p>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Recent Reviews</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {reviews.comments.map((comment: any) => (
              <div key={comment.id} className="border-b pb-4 last:border-b-0">
                <div className="flex items-start space-x-3">
                   <div className={`w-10 h-10 ${comment.patient.avatarColor} rounded-full flex items-center justify-center shrink-0`}><span className="text-white font-semibold">{comment.patient.initials}</span></div>
                   <div className="flex-1">
                        <div className="flex items-center justify-between">
                            <p className="font-semibold">{comment.patient.name}</p>
                            <StarRating rating={comment.rating} />
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{comment.comment}</p>
                        <p className="text-xs text-gray-500 mt-2">{comment.date}</p>
                   </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
};

export default ReviewsPage;
