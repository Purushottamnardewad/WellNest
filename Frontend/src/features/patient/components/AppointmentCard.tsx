import { Calendar, Clock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface AppointmentCardProps {
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  location: string;
  status: "upcoming" | "completed" | "cancelled";
}

const statusStyles = {
  upcoming: "bg-info/10 text-info",
  completed: "bg-success/10 text-success",
  cancelled: "bg-destructive/10 text-destructive",
};

export function AppointmentCard({
  doctor,
  specialty,
  date,
  time,
  location,
  status,
}: AppointmentCardProps) {
  return (
    <div className="p-4 rounded-xl bg-card border border-border shadow-card hover:shadow-card-hover transition-all duration-300">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center">
          <span className="text-sm font-semibold text-primary-foreground">
            {doctor
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </span>
        </div>

        <div className="flex-1">
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-semibold text-foreground">{doctor}</h4>
              <p className="text-sm text-muted-foreground">{specialty}</p>
            </div>
            <span
              className={cn(
                "px-2.5 py-1 rounded-full text-xs font-medium capitalize",
                statusStyles[status]
              )}
            >
              {status}
            </span>
          </div>

          <div className="flex flex-wrap gap-3 mt-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {date}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {time}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              {location}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}