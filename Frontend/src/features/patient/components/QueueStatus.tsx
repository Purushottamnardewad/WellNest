import { Clock } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { FactList } from "@/components/shared/FactList";
import { QueueRing } from "@/components/shared/QueueRing";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { QueuePlace } from "@/utils/api";

/** The patient's next queue today, or a note that there isn't one. */
export function QueueStatus({ queue }: { queue?: QueuePlace }) {
  if (!queue) {
    return (
      <Card>
        <EmptyState
          icon={<Clock />}
          title="You're not in a queue today."
          description="You join automatically on the day of a confirmed appointment."
        />
      </Card>
    );
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{queue.doctorName}</h3>
          {queue.specialty && <p className="text-sm text-muted-foreground">{queue.specialty}</p>}
        </div>
        <Badge variant="soft" tone={queue.isLive ? "success" : "info"}>
          {queue.isLive ? "Your turn" : "Waiting"}
        </Badge>
      </div>

      <div className="flex justify-center py-6">
        <QueueRing position={queue.position} total={queue.total} isLive={queue.isLive} />
      </div>

      <FactList className="border-t pt-4 tabular-nums" facts={[["In queue", queue.total], ["Booked for", queue.time]]} />
    </Card>
  );
}
