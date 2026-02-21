import type { ReactNode } from "react";

interface ModeratorLayoutProps {
  children: ReactNode;
}

/**
 * ModeratorLayout - Minimal layout wrapper for moderator interface
 * 
 * This layout provides a basic container without interfering with
 * the existing UserDoctorManagement component's styling and structure.
 * The UserDoctorManagement has its own complete layout and sidebar.
 */
export function ModeratorLayout({ children }: ModeratorLayoutProps) {
  return (
    <div className="min-h-screen">
      {children}
    </div>
  );
}