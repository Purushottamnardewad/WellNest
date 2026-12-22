import { createContext, useContext } from "react";
import type { User } from "@/types/auth";
import type { DemoRole } from "@/utils/demo";

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  /** Throws with a message to show if it didn't work. */
  login: (email: string, password: string) => Promise<void>;
  /** Logs in as someone in a private demo, starting one if needed. */
  enterDemo: (role: DemoRole) => Promise<void>;
  logout: () => void;
  updateName: (name: string) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
