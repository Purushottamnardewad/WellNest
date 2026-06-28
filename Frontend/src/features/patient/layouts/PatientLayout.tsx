import type { ReactNode } from "react";
import { PatientSidebar, PatientSidebarProvider, usePatientSidebar } from "./PatientSidebar";
import { useTheme } from "../../../context/ThemeContext";
import { Sun, Moon, Monitor } from "lucide-react";
import { NotificationBell } from "../../../components/common/NotificationBell";

interface PatientLayoutProps {
  children: ReactNode;
}

function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex items-center gap-2 bg-card border rounded-lg px-3 py-2 shadow-sm">
      <button
        onClick={() => setTheme("light")}
        className={`p-2 rounded-md transition ${
          theme === "light"
            ? "bg-muted text-foreground"
            : "hover:bg-muted"
        }`}
      >
        <Sun className="h-4 w-4" />
      </button>

      <button
        onClick={() => setTheme("dark")}
        className={`p-2 rounded-md transition ${
          theme === "dark"
            ? "bg-muted text-foreground"
            : "hover:bg-muted"
        }`}
      >
        <Moon className="h-4 w-4" />
      </button>

      <button
        onClick={() => setTheme("default")}
        className={`p-2 rounded-md transition ${
          theme === "default"
            ? "bg-muted text-foreground"
            : "hover:bg-muted"
        }`}
      >
        <Monitor className="h-4 w-4" />
      </button>
    </div>
  );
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
          <ThemeSwitcher />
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