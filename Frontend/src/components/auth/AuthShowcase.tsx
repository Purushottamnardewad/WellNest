import { Calendar, Clock, MapPin, Pill, Users } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { FactList } from '@/components/shared/FactList';
import { QueueRing } from '@/components/shared/QueueRing';
import { StatsCard, StatsGrid } from '@/components/shared/StatsCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';

const CARD = 'rounded-lg border bg-card';

/** What WellNest looks like inside, next to the login form on large screens. The people and numbers are made up. */
export function AuthShowcase() {
  return (
    <div className="hidden h-dvh min-w-0 items-center justify-center overflow-hidden border-l bg-muted/50 px-12 py-10 lg:sticky lg:top-0 lg:flex xl:px-16">
      <div className="w-full max-w-xl">
        <p className="max-w-lg text-balance text-2xl font-semibold">
          Book doctor appointments, keep your family's medical records and pay bills in one place.
        </p>

        <div className="mt-10 select-none space-y-4" aria-hidden>
          <StatsGrid className="grid-cols-3">
            <StatsCard title="Visits" value={2} icon={<Calendar />} />
            <StatsCard title="Medicines" value={3} icon={<Pill />} />
            <StatsCard title="Family" value={4} icon={<Users />} />
          </StatsGrid>

          <div className={`flex items-center gap-3 p-4 sm:p-5 ${CARD}`}>
            <Avatar name="Asha Rao" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Dr. Asha Rao</p>
              <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                <span>Cardiology</span>
                <span className="flex items-center gap-1 tabular-nums"><Clock className="size-3.5" /> 10:30 AM</span>
                <span className="flex items-center gap-1"><MapPin className="size-3.5" /> Clinic</span>
              </p>
            </div>
            <StatusBadge status="approved" />
          </div>

          <div className={`flex items-center gap-6 p-4 sm:p-5 ${CARD}`}>
            <QueueRing position={2} total={5} isLive={false} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">Dr. Asha Rao</p>
                <Badge variant="soft" tone="info">Waiting</Badge>
              </div>
              <FactList className="mt-4" facts={[['In queue', '5'], ['Booked for', '10:30 AM']]} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
