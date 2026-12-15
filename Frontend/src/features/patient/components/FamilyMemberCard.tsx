import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar } from "@/components/shared/Avatar";
import type { FamilyMember } from "@/utils/api";

/** A row in a card that clips it, so the focus ring is drawn inside. */
export function FamilyMemberCard({ member }: { member: FamilyMember }) {
  return (
    <Link
      to={`/patient/records?member=${member.id}`}
      className="group flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
    >
      <Avatar name={member.name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{member.name}</p>
        <p className="text-sm text-muted-foreground">
          {member.relation}
          {member.age !== null && <><span aria-hidden> · </span>{member.age} years</>}
        </p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-subtle-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
