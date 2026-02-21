import type { ReactNode } from "react";
import { PatientSidebar, PatientSidebarProvider, usePatientSidebar } from "./PatientSidebar";

interface PatientLayoutProps {
  children: ReactNode;
}

function PatientLayoutContent({ children }: PatientLayoutProps) {
  const { isCollapsed } = usePatientSidebar();

  return (
    <div className="min-h-screen bg-background">
      <PatientSidebar />
      <main
        className={`min-h-screen transition-all duration-300 ${
          isCollapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        <div className="p-4 lg:p-8 pt-16 lg:pt-8">{children}</div>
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