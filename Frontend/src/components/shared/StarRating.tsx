import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  rating: number;
  className?: string;
  /** One star instead of five, for when the number is written next to it. */
  compact?: boolean;
}

export function StarRating({ rating, className, compact }: StarRatingProps) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className={cn('inline-flex gap-0.5', className)}>
      {(compact ? [1] : [1, 2, 3, 4, 5]).map((star) => (
        <Star
          key={star}
          aria-hidden
          className={cn('size-4', star <= Math.round(rating) ? 'fill-rating text-rating' : 'fill-border text-border')}
        />
      ))}
    </span>
  );
}

const LABELS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export function StarPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium mb-2">How was your visit?</legend>
      <div className="flex items-center gap-1">
        {LABELS.map((label, index) => {
          const star = index + 1;
          return (
            <label key={label} className="cursor-pointer">
              <input
                type="radio"
                name="rating"
                value={star}
                checked={value === star}
                onChange={() => onChange(star)}
                className="sr-only peer"
              />
              <span className="sr-only">{`${star} out of 5, ${label}`}</span>
              <Star
                aria-hidden
                className={cn(
                  'size-7 rounded-sm transition-transform duration-150 hover:scale-110 peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
                  star <= value ? 'fill-rating text-rating' : 'text-subtle-foreground'
                )}
              />
            </label>
          );
        })}
        {value > 0 && <span className="ml-2 text-sm text-muted-foreground">{LABELS[value - 1]}</span>}
      </div>
    </fieldset>
  );
}
