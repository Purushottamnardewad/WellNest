import { Bell, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReminderItemProps {
  title: string;
  description: string;
  time: string;
  completed?: boolean;
}

export function ReminderItem({
  title,
  description,
  time,
  completed = false,
}: ReminderItemProps) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md",
          completed ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"
        )}
      >
        {completed ? (
          <Check className="size-4" aria-hidden />
        ) : (
          <Bell className="size-4" aria-hidden />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className={cn("break-words text-sm font-medium", completed && "text-muted-foreground line-through")}>
          {title}
        </p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{time}</span>
    </div>
  );
}
