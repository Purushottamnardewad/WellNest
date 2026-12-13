import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  variant?: "default" | "primary" | "success" | "warning";
}

const variantStyles = {
  default: "bg-card",
  primary: "bg-primary/5 border-primary/20",
  success: "bg-success/5 border-success/20",
  warning: "bg-warning/5 border-warning/20",
};

export function StatsCard({ title, value, icon, variant = "default" }: StatsCardProps) {
  return (
    <div className={cn("flex items-center justify-between gap-3 rounded-xl border border-border p-4 shadow-card sm:p-5", variantStyles[variant])}>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-xl font-bold text-foreground sm:text-2xl">{value}</p>
      </div>
      <div aria-hidden data-icon className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex">
        {icon}
      </div>
    </div>
  );
}
