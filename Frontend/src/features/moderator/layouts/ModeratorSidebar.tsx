import { useState, createContext, useContext } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/moderator" },
];

interface SidebarContextType {
  isCollapsed: boolean;
  setIsCollapsed: (value: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType>({
  isCollapsed: false,
  setIsCollapsed: () => {},
});

export const useModeratorSidebar = () => useContext(SidebarContext);

export function ModeratorSidebarProvider({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  return (
    <SidebarContext.Provider value={{ isCollapsed, setIsCollapsed }}>
      {children}
    </SidebarContext.Provider>
  );
}

/**
 * ModeratorSidebar - Minimal placeholder sidebar
 * 
 * Note: This is currently not used since UserDoctorManagement 
 * has its own complete sidebar implementation. This exists
 * to maintain structural consistency with Doctor/Patient layouts.
 */
export function ModeratorSidebar() {
  const location = useLocation();
  const { isCollapsed, setIsCollapsed } = useModeratorSidebar();

  return (
    <div className="hidden">
      {/* 
        Sidebar is hidden because UserDoctorManagement 
        provides its own complete sidebar implementation.
        This maintains layout structure consistency.
      */}
    </div>
  );
}