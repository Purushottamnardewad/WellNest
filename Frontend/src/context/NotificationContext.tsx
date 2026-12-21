import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import {
  getNotifications,
  getUnreadCount,
  markAsRead as apiMarkAsRead,
  markAllAsRead as apiMarkAllAsRead,
  deleteNotification as apiDeleteNotification,
} from '@/utils/notificationApi';
import { createSocket } from '@/utils/socket';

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
  /** Calls `listener` when a queue this person is in may have moved. Returns a function that stops it. */
  onQueueChange: (listener: () => void) => () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface Inbox {
  /** Whose notifications these are. */
  userId?: string;
  notifications: Notification[];
  unreadCount: number;
}

const EMPTY: Inbox = { notifications: [], unreadCount: 0 };

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [inbox, setInbox] = useState<Inbox>(EMPTY);
  const socketRef = useRef<Socket | null>(null);
  const queueListeners = useRef(new Set<() => void>());

  // Someone else's notifications never show, for example after switching roles in the demo
  const mine = userId && inbox.userId === userId ? inbox : EMPTY;
  const loading = Boolean(userId) && inbox.userId !== userId;

  const fetchData = useCallback(() => {
    if (!userId) return;
    Promise.all([getNotifications(1, 50), getUnreadCount()])
      .then(([notifsData, count]) =>
        setInbox((prev) => ({
          userId,
          notifications: notifsData ? notifsData.notifications || [] : prev.userId === userId ? prev.notifications : [],
          unreadCount: count || 0,
        }))
      )
      .catch((err) => {
        console.error(err);
        // Stop loading. What was already here stays.
        setInbox((prev) => (prev.userId === userId ? prev : { ...EMPTY, userId }));
      });
  }, [userId]);

  const onQueueChange = useCallback((listener: () => void) => {
    const listeners = queueListeners.current;
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  // Initial fetch + Socket.IO
  useEffect(() => {
    if (!userId) return;

    fetchData();

    const socket = createSocket();
    socketRef.current = socket;

    socket.on('connect', () => {
      // On reconnect, refetch to catch anything missed
      fetchData();
    });

    socket.on('notification:new', (notif: Notification) => {
      setInbox((prev) => {
        const exists = prev.notifications.some((n) => n._id === notif._id);
        const notifications = exists
          ? prev.notifications.map((n) => (n._id === notif._id ? notif : n))
          : [notif, ...prev.notifications];
        return { ...prev, notifications };
      });
    });

    // An announcement was posted, changed or removed
    socket.on('notification:refresh', fetchData);

    // The server sends the count after every change, so it's never worked out here
    socket.on('notification:count', (data: { count: number }) => {
      setInbox((prev) => ({ ...prev, unreadCount: data.count }));
    });

    const tellQueueListeners = () => queueListeners.current.forEach((listener) => listener());
    socket.on('queue:changed', tellQueueListeners);
    // The queue may have moved while the connection was down
    socket.io.on('reconnect', tellQueueListeners);

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [userId, fetchData]);

  const markAsRead = useCallback(async (id: string) => {
    await apiMarkAsRead(id);
    setInbox((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
    }));
    const unreadCount = await getUnreadCount();
    setInbox((prev) => ({ ...prev, unreadCount }));
  }, []);

  const markAllAsRead = useCallback(async () => {
    await apiMarkAllAsRead();
    setInbox((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }));
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    await apiDeleteNotification(id);
    setInbox((prev) => ({ ...prev, notifications: prev.notifications.filter((n) => n._id !== id) }));
    const unreadCount = await getUnreadCount();
    setInbox((prev) => ({ ...prev, unreadCount }));
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications: mine.notifications,
        unreadCount: mine.unreadCount,
        loading,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        onQueueChange,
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
