import { StarRating } from '@/components/shared/StarRating';
import type { Doctor } from '@/utils/api';
import { workingDaysText } from '@/utils/availability';
import { formatMoney } from '@/utils/money';

/** What helps a patient choose a doctor. */
export function DoctorSummary({ doctor }: { doctor: Doctor }) {
  const background = [
    doctor.qualifications,
    doctor.experienceYears != null && `${doctor.experienceYears} years of experience`,
  ].filter(Boolean);

  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <StarRating rating={doctor.rating.average} />
          <span className="text-muted-foreground">
            {doctor.rating.total > 0 ? `${doctor.rating.average.toFixed(1)} (${doctor.rating.total})` : 'No reviews yet'}
          </span>
        </span>
        {doctor.consultationFee != null && <span className="font-medium">Fee: {formatMoney(doctor.consultationFee)}</span>}
      </div>
      {background.length > 0 && <p className="text-muted-foreground">{background.join(', ')}</p>}
      <p className="text-muted-foreground">Sees patients: {workingDaysText(doctor.availability)}</p>
      {doctor.bio && <p className="break-words">{doctor.bio}</p>}
    </div>
  );
}
