import type { ReactNode } from "react";
import { PatientSidebar, PatientSidebarProvider, usePatientSidebar } from "./PatientSidebar";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { NotificationBell } from "../../../components/common/NotificationBell";

interface PatientLayoutProps {
  children: ReactNode;
}

function PatientLayoutContent({ children }: PatientLayoutProps) {
  const { isCollapsed } = usePatientSidebar();

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <PatientSidebar />

      <main
        className={`min-h-screen transition-all duration-300 ${
          isCollapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        {/* Top Right Theme Switch & Notifications */}
        <div className="flex justify-end items-center gap-4 p-4 lg:p-8 pt-16 lg:pt-6">
          <NotificationBell />
          <ThemeToggle />
        </div>

        <div className="px-4 lg:px-8 pb-8">
          {children}
        </div>
      </main>
    </div>
  );
}

export function PatientLayout({ children }: PatientLayoutProps) {
  return (
    <PatientSidebarProvider>
      <PatientLayoutContent>{children}</PatientLayoutContent>
    </PatientSidebarProvider>
  );
}