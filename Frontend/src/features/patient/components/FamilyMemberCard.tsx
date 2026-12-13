import { Link } from "react-router-dom";
import type { FamilyMember } from "@/utils/api";
import { initialsOf } from "@/utils/people";

export function FamilyMemberCard({ member }: { member: FamilyMember }) {
  return (
    <Link
      to={`/patient/records?member=${member.id}`}
      className="flex items-center gap-3 p-4 rounded-xl bg-card text-card-foreground border border-border shadow-card hover:shadow-card-hover transition-all"
    >
      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary font-semibold flex items-center justify-center">
        {initialsOf(member.name)}
      </div>
      <div className="min-w-0">
        <p className="font-semibold text-foreground truncate">{member.name}</p>
        <p className="text-sm text-muted-foreground">
          {member.relation}
          {member.age !== null && ` • ${member.age} years`}
        </p>
      </div>
    </Link>
  );
}
