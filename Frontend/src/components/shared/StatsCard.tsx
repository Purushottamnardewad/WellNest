import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  /** A small line under the number. */
  note?: ReactNode;
  variant?: "default" | "primary" | "success" | "warning";
}

const DOT = {
  default: "",
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-rating",
};

/** One strip of numbers. `className` sets the columns. */
export function StatsGrid({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("grid gap-px overflow-hidden rounded-lg border bg-card", className)}>{children}</div>;
}

/** One number in a StatsGrid. Its ring draws the line to the next one, so a short last row leaves no gap. */
export function StatsCard({ title, value, icon, note, variant = "default" }: StatsCardProps) {
  return (
    <div className="flex items-start justify-between gap-3 p-4 ring-1 ring-border sm:p-5">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">
          {variant !== "default" && (
            <span className={cn("mr-2 inline-block size-1.5 rounded-full align-middle", DOT[variant])} aria-hidden />
          )}
          {title}
        </p>
        <p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</p>
        {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
      </div>
      <div aria-hidden className="hidden h-5 shrink-0 items-center text-subtle-foreground sm:flex [&_svg]:size-4">
        {icon}
      </div>
    </div>
  );
}
