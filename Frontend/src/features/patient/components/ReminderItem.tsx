import { Bell, Clock, Check } from "lucide-react";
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
    <div
      className={cn(
        "flex items-start gap-3 p-3 rounded-lg transition-all",
        "bg-card hover:bg-muted/50", // ✅ ensure visible in both modes
        completed && "opacity-60"
      )}
    >
      <div
        className={cn(
          "w-9 h-9 rounded-lg flex items-center justify-center",
          completed
            ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
            : "bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400"
        )}
      >
        {completed ? (
          <Check className="h-4 w-4" />
        ) : (
          <Bell className="h-4 w-4" />
        )}
      </div>

      <div className="flex-1">
        <p
          className={cn(
            "font-medium text-sm text-foreground",
            completed && "line-through text-muted-foreground"
          )}
        >
          {title}
        </p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>

      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        <Clock className="h-3 w-3" />
        {time}
      </span>
    </div>
  );
}