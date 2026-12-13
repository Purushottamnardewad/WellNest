import { createContext, useState, useEffect, useContext } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "@/types/auth";

/* eslint-disable @typescript-eslint/no-unused-vars, no-unused-vars */
interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateName: (name: string) => void;
}
/* eslint-enable @typescript-eslint/no-unused-vars, no-unused-vars */

// ❗ keep context internal (not directly exported as const declaration)
import { API_BASE } from "@/utils/api";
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
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        alert(errorData?.message || 'Login failed: server error');
        return;
      }

      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Login failed");
        return;
      }

      const { token, user: apiUser } = data.data;

      const userObj: User = {
        id: apiUser.id,
        name: apiUser.name,
        email: apiUser.email,
        role: apiUser.role,
        avatar: initialsOf(apiUser.name),
      };

      localStorage.setItem("wellnest.token", token);
      localStorage.setItem("wellnest.user", JSON.stringify(userObj));
      setUser(userObj);

      if (apiUser.role === "doctor") {
        navigate("/doctor/dashboard");
      } else if (apiUser.role === "moderator") {
        navigate("/moderator");
      } else if (apiUser.role === "patient") {
        navigate("/patient");
      }
    } catch (error) {
      console.error('Login failed:', error);
      alert('Login failed. Please check your network or try again.');
    }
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

// ✅ Proper hook (you were missing this — big gap)
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};