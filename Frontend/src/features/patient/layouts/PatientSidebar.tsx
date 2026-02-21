import { useState, createContext, useContext } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Receipt,
  Pill,
  Clock,
  Calendar,
  Bell,
  Users,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Stethoscope,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ================= NAV ITEMS ================= */

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/patient/dashboard" },
  { icon: Calendar, label: "Appointments", path: "/patient/appointments" },
  { icon: Pill, label: "Prescriptions", path: "/patient/prescriptions" },
  { icon: Receipt, label: "Bills", path: "/patient/bills" },
  { icon: Clock, label: "Queue", path: "/patient/queue" },
  { icon: Bell, label: "Reminders", path: "/patient/reminders" },
  { icon: Users, label: "Family", path: "/patient/family" },
];

/* ================= CONTEXT ================= */

interface SidebarContextType {
  isCollapsed: boolean;
  setIsCollapsed: (value: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType>({
  isCollapsed: false,
  setIsCollapsed: () => {},
});

export const usePatientSidebar = () => useContext(SidebarContext);

export function PatientSidebarProvider({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  return (
    <SidebarContext.Provider value={{ isCollapsed, setIsCollapsed }}>
      {children}
    </SidebarContext.Provider>
  );
}

/* ================= SIDEBAR ================= */

export function PatientSidebar() {
  const location = useLocation();
  const navigate = useNavigate(); // ✅ navigation added
  const [isOpen, setIsOpen] = useState(false);
  const { isCollapsed, setIsCollapsed } = usePatientSidebar();

  /* ===== LOGOUT HANDLER ===== */
  const handleLogout = () => {
    // 🔥 remove stored auth (edit keys if your app uses different names)
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    // close sidebar on mobile
    setIsOpen(false);

    // redirect to login
    navigate("/login", { replace: true });
  };

  return (
    <>
      {/* MOBILE MENU BUTTON */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-white shadow-md lg:hidden"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* MOBILE OVERLAY */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={cn(
          "fixed left-0 top-0 h-full bg-white border-r border-slate-200 z-40 transition-all duration-300 flex flex-col",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          isCollapsed ? "w-20" : "w-64"
        )}
      >
        {/* ===== HEADER ===== */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-100">
          <div className="h-10 w-10 rounded-lg bg-emerald-500 flex items-center justify-center text-white">
            <Stethoscope className="h-5 w-5" />
          </div>

          {!isCollapsed && (
            <div>
              <h2 className="font-semibold text-slate-800">WellNest</h2>
              <p className="text-xs text-slate-400">Patient Portal</p>
            </div>
          )}
        </div>

        {/* ===== NAVIGATION ===== */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                  isActive
                    ? "bg-emerald-50 text-emerald-600"
                    : "text-slate-600 hover:bg-slate-50",
                  isCollapsed && "justify-center px-0"
                )}
              >
                <item.icon className="h-5 w-5" />
                {!isCollapsed && item.label}
              </Link>
            );
          })}
        </nav>

        {/* ===== FOOTER ===== */}
        <div className="border-t border-slate-100 p-3 space-y-2">
          <button
            onClick={handleLogout} // ✅ logout connected
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition"
          >
            <LogOut className="h-5 w-5" />
            {!isCollapsed && "Logout"}
          </button>

          {/* COLLAPSE BUTTON */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex w-full items-center justify-center px-3 py-2 rounded-lg text-muted-foreground hover:bg-slate-50"
          >
            {isCollapsed ? <ChevronRight /> : <ChevronLeft />}
          </button>
        </div>
      </aside>
    </>
  );
}