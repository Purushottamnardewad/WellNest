import React, { createContext, useState, ReactNode, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { decodeToken, isValidToken } from '@/utils/jwt';
import type { UserRole, User } from '@/types/auth';

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (role: Exclude<UserRole, null>) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token && isValidToken(token)) {
      const decodedUser = decodeToken(token);
      setUser(decodedUser as User);
    }
  }, []);

  const login = (role: Exclude<UserRole, null>) => {
    // In a real app, you would get a token from your backend.
    // Here, we simulate creating a token with a 24-hour expiry.
    const mockToken = btoa(JSON.stringify({ 
        id: 'doc-123', 
        name: 'Dr. Pradeep Sangnod', 
        email: 'pradeep.sangnod@wellnest.com', 
        role: role,
        avatar: 'PS',
        exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24) 
    }));

    localStorage.setItem('authToken', mockToken);
    const decodedUser = decodeToken(mockToken);
    setUser(decodedUser as User);

    // Navigate based on role after successful login
    if (role === 'doctor') {
      navigate('/doctor/dashboard');
    } else if (role === 'moderator') {
      navigate('/moderator');
    } else if (role === 'patient') {
      navigate('/patient');
    } else {
      // For this project, we only handle doctor, moderator, and patient roles.
      alert(`Login successful as ${role}. This prototype is for Doctor, Moderator, and Patient interfaces only.`);
      // In a real app, you'd navigate to other dashboards
      logout(); // Log them out as we don't have other pages to show
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('authToken');
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated: !!user, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
