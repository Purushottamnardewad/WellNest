import { User, Heart, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface FamilyMemberCardProps {
  name: string;
  relation: string;
  age: number;
  healthStatus: "healthy" | "monitoring" | "attention";
  lastCheckup?: string;
}

const statusStyles = {
  healthy: { bg: "bg-success/10", text: "text-success", label: "Healthy" },
  monitoring: { bg: "bg-warning/10", text: "text-warning", label: "Monitoring" },
  attention: {
    bg: "bg-destructive/10",
    text: "text-destructive",
    label: "Needs Attention",
  },
};

export function FamilyMemberCard({
  name,
  relation,
  age,
  healthStatus,
  lastCheckup,
}: FamilyMemberCardProps) {
  const status = statusStyles[healthStatus];

  return (
    <div className="p-4 rounded-xl bg-card text-card-foreground border border-border shadow-card hover:shadow-card-hover transition-all">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <User className="h-5 w-5 text-primary" />
        </div>

        <div className="flex-1">
          <h4 className="font-semibold text-foreground">
            {name}
          </h4>
          <p className="text-sm text-muted-foreground">
            {relation} • {age} years
          </p>
        </div>

        <div className={cn("p-2 rounded-lg", status.bg)}>
          <Heart className={cn("h-4 w-4", status.text)} />
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
        <div className="flex items-center gap-1.5 text-sm">
          <ShieldCheck className={cn("h-4 w-4", status.text)} />
          <span className={status.text}>{status.label}</span>
        </div>

        {lastCheckup && (
          <span className="text-xs text-muted-foreground">
            Last checkup: {lastCheckup}
          </span>
        )}
      </div>
    </div>
  );
}