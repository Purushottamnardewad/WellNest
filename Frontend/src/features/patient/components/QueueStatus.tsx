import { Users, Clock } from "lucide-react";

interface QueueStatusProps {
  position: number;
  totalWaiting: number;
  estimatedWait: string;
  department: string;
}

export function QueueStatus({
  position,
  totalWaiting,
  estimatedWait,
  department,
}: QueueStatusProps) {
  return (
    <div className="p-5 rounded-xl bg-card border border-border shadow-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground">Queue Status</h3>
        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-info/10 text-info">
          Live
        </span>
      </div>

      <div className="text-center py-4">
        <div className="w-24 h-24 mx-auto rounded-full gradient-primary flex items-center justify-center mb-4">
          <span className="text-3xl font-bold text-primary-foreground">
            #{position}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Department: {department}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-border">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
            <Users className="h-4 w-4" />
            <span className="text-xs">Waiting</span>
          </div>
          <p className="font-semibold text-foreground">{totalWaiting}</p>
        </div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
            <Clock className="h-4 w-4" />
            <span className="text-xs">Est. Wait</span>
          </div>
          <p className="font-semibold text-foreground">{estimatedWait}</p>
        </div>
      </div>
    </div>
  );
}