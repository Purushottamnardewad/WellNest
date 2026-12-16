import { useEffect, useState } from 'react';
import { Calendar, Pill } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { QueueRing } from '@/components/shared/QueueRing';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const CARD = 'relative flex items-center rounded-xl border bg-card text-card-foreground shadow-lg';
const ENTER = 'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-6 motion-safe:fill-mode-backwards motion-safe:duration-700 motion-safe:ease-out-expo';

// Only on the first page someone opens, not again on the way to sign up
let hasEntered = false;

/** One visit, as a patient sees it in the app. On large screens, next to the form. The people are made up. */
export function AuthShowcase() {
  const [entering] = useState(!hasEntered);
  useEffect(() => {
    hasEntered = true;
  }, []);
  const card = (position: string, delay: string) => cn(CARD, position, entering && [ENTER, delay]);

  return (
    <div className="sticky top-0 hidden h-dvh min-w-0 p-3 pl-0 lg:block">
      <div className="relative isolate flex h-full items-center justify-center overflow-hidden rounded-2xl bg-brand px-10 py-8 text-brand-foreground xl:px-16">
        {/* Rings like the one around a place in the queue */}
        <svg viewBox="0 0 400 400" fill="none" aria-hidden className="absolute -right-48 -top-48 -z-10 size-[46rem] stroke-brand-foreground/10">
          {[70, 115, 160, 199].map((radius) => <circle key={radius} cx="200" cy="200" r={radius} />)}
        </svg>

        <div className="w-full max-w-lg">
          <p className="text-balance text-3xl font-semibold">
            Book doctor appointments, keep your family's medical records and pay bills in one place.
          </p>

          <div className="mt-10 select-none" aria-hidden>
            <div className={card('mr-10 gap-3 p-4 pb-7 xl:mr-16', 'motion-safe:delay-100')}>
              <Avatar name="Asha Rao" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Dr. Asha Rao</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                  <Calendar className="size-3.5" /> Today at 10:30 AM
                </p>
              </div>
              <StatusBadge status="approved" />
            </div>

            <div className={card('-mt-3 ml-10 gap-5 p-5 pb-8 xl:ml-16', 'motion-safe:delay-200')}>
              <QueueRing position={2} total={5} isLive={false} />
              <div className="min-w-0 flex-1 space-y-2">
                <Badge variant="soft" tone="info">Waiting</Badge>
                <div>
                  <p className="text-md font-semibold">Almost your turn</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">1 person is ahead of you</p>
                </div>
              </div>
            </div>

            <div className={card('-mt-3 mr-10 gap-3 p-4 xl:mr-16', 'motion-safe:delay-300')}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Pill className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Paracetamol 500 mg</p>
                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">After dinner, 9:00 PM</p>
              </div>
              <StatusBadge status="upcoming" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
