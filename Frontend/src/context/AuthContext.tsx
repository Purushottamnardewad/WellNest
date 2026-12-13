import { createContext, useState, useEffect, useContext } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "@/types/auth";

/* eslint-disable @typescript-eslint/no-unused-vars, no-unused-vars */
interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  /** Throws with a message to show if it didn't work. */
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateName: (name: string) => void;
}
/* eslint-enable @typescript-eslint/no-unused-vars, no-unused-vars */

import { API_BASE, publicRequest } from "@/utils/api";
import { initialsOf } from "@/utils/people";

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("wellnest.token");
    const stored = localStorage.getItem("wellnest.user");

    const clearSession = () => {
      localStorage.removeItem("wellnest.token");
      localStorage.removeItem("wellnest.user");
      setUser(null);
    };

    if (token && stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        clearSession();
      }

      // The saved login may have expired or lost access since the last visit.
      // Only a 401 ends the session; a network problem must not log anyone out.
      fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          if (res.status === 401 && localStorage.getItem("wellnest.token") === token) clearSession();
        })
        .catch(() => {});
    }

    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const { token, user: account } = await publicRequest<{ token: string; user: Omit<User, "avatar"> }>(
      "/auth/login",
      { email, password }
    );
    const userObj: User = { ...account, avatar: initialsOf(account.name) };

    localStorage.setItem("wellnest.token", token);
    localStorage.setItem("wellnest.user", JSON.stringify(userObj));
    setUser(userObj);
  };

  const updateName = (name: string) => {
    if (!user) return;
    const updated = { ...user, name, avatar: initialsOf(name) };
    localStorage.setItem("wellnest.user", JSON.stringify(updated));
    setUser(updated);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("wellnest.token");
    localStorage.removeItem("wellnest.user");
    navigate("/login");
  };

  return (
    <AuthContext.Provider
      value={{ isAuthenticated: !!user, user, loading, login, logout, updateName }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};