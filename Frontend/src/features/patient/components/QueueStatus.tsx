import { Users, Clock } from "lucide-react";
import type { QueuePlace } from "@/utils/api";

/** The patient's next queue today, or a note that there isn't one. */
export function QueueStatus({ queue }: { queue?: QueuePlace }) {
  if (!queue) {
    return (
      <div className="p-5 rounded-xl bg-card border border-border shadow-card text-sm text-muted-foreground">
        You're not in a queue today. You join automatically on the day of a confirmed appointment.
      </div>
    );
  }

  return (
    <div className="p-5 rounded-xl bg-card border border-border shadow-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground">{queue.doctorName}</h3>
        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-info/10 text-info">
          {queue.isLive ? "Your turn" : "Waiting"}
        </span>
      </div>

      <div className="text-center py-4">
        <div className="w-24 h-24 mx-auto rounded-full gradient-primary flex items-center justify-center mb-4">
          <span className="text-3xl font-bold text-primary-foreground">
            {queue.isLive ? "Now" : `#${queue.position}`}
          </span>
        </div>
        {queue.specialty && <p className="text-sm text-muted-foreground">{queue.specialty}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-border">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
            <Users className="h-4 w-4" />
            <span className="text-xs">In queue</span>
          </div>
          <p className="font-semibold text-foreground">{queue.total}</p>
        </div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
            <Clock className="h-4 w-4" />
            <span className="text-xs">Booked for</span>
          </div>
          <p className="font-semibold text-foreground">{queue.time}</p>
        </div>
      </div>
    </div>
  );
}
