import type { ReactNode } from "react";

interface ModeratorLayoutProps {
  children: ReactNode;
}

export function ModeratorLayout({ children }: ModeratorLayoutProps) {
  return (
    <div className="min-h-screen bg-[#f4f7fc]">
      {children}
    </div>
  );
}