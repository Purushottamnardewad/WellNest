import type { ReactNode } from "react";
import { Calendar, Clock, MapPin } from "lucide-react";
import { Avatar } from "@/components/shared/Avatar";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface AppointmentCardProps {
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  location: string;
  status: string;
  countdownText?: string;
  /** Shown above the name. */
  chip?: ReactNode;
}

export function AppointmentCard({ doctor, specialty, date, time, location, status, countdownText, chip }: AppointmentCardProps) {
  return (
    <div className="flex items-start gap-3">
      <Avatar name={doctor} className="hidden sm:inline-flex" />
      <div className="min-w-0 flex-1">
        {chip && <div className="mb-1.5">{chip}</div>}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">{doctor}</h3>
            <p className="text-sm text-muted-foreground">{specialty}</p>
          </div>
          <StatusBadge status={status} />
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-muted-foreground">
          {[[Calendar, date], [Clock, time], [MapPin, location]].map(([Icon, text]) => {
            const Mark = Icon as typeof Calendar;
            return (
              <span key={text as string} className="flex items-center gap-1.5">
                <Mark className="size-3.5" aria-hidden /> {text as string}
              </span>
            );
          })}
        </div>
        {countdownText && <p className="mt-1.5 text-xs font-medium text-primary">{countdownText}</p>}
      </div>
    </div>
  );
}
