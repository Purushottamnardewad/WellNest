import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import type { ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import {
  getNotifications,
  getUnreadCount,
  markAsRead as apiMarkAsRead,
  markAllAsRead as apiMarkAllAsRead,
  deleteNotification as apiDeleteNotification,
} from '@/utils/notificationApi';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002';

export interface Notification {
  _id: string;
  title: string;
  message: string;
  type: string;
  actionUrl?: string;
  priority: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const socketRef = useRef<Socket | null>(null);

  const fetchData = useCallback(async () => {
    if (!user) return;
    const [notifsData, count] = await Promise.all([
      getNotifications(1, 50),
      getUnreadCount(),
    ]);
    if (notifsData) setNotifications(notifsData.notifications || []);
    setUnreadCount(count || 0);
    setLoading(false);
  }, [user]);

  // Initial fetch + Socket.IO
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchData();

    const socket = io(API_URL, { withCredentials: true });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join', user.id);
      // On reconnect, refetch to catch anything missed
      fetchData();
    });

    socket.on('notification:new', (notif: Notification) => {
      setNotifications((prev) => {
        const exists = prev.find((n) => n._id === notif._id);
        if (exists) {
          return prev.map((n) => (n._id === notif._id ? notif : n));
        }
        return [notif, ...prev];
      });
      if (!notif.isRead) {
        setUnreadCount((prev) => prev + 1);
      }
    });

    socket.on('notification:count', (data: { count: number }) => {
      setUnreadCount(data.count);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, fetchData]);

  const markAsRead = useCallback(async (id: string) => {
    await apiMarkAsRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const markAllAsRead = useCallback(async () => {
    await apiMarkAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    const notif = notifications.find((n) => n._id === id);
    await apiDeleteNotification(id);
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    if (notif && !notif.isRead) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
  }, [notifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        markAsRead,
        markAllAsRead,
        deleteNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
}
