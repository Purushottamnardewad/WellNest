import { Calendar, Clock, MapPin } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { initialsOf } from "@/utils/people";

interface AppointmentCardProps {
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  location: string;
  status: string;
  countdownText?: string;
}

export function AppointmentCard({ doctor, specialty, date, time, location, status, countdownText }: AppointmentCardProps) {
  return (
    <div className="flex items-start gap-4">
      <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground sm:flex">
        {initialsOf(doctor)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold">{doctor}</h3>
            <p className="text-sm text-muted-foreground">{specialty}</p>
          </div>
          <StatusBadge status={status} />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {[[Calendar, date], [Clock, time], [MapPin, location]].map(([Icon, text]) => {
            const Mark = Icon as typeof Calendar;
            return (
              <span key={text as string} className="flex items-center gap-1.5">
                <Mark className="h-3.5 w-3.5" aria-hidden /> {text as string}
              </span>
            );
          })}
        </div>
        {countdownText && <p className="mt-2 text-sm font-medium text-primary">{countdownText}</p>}
      </div>
    </div>
  );
}
