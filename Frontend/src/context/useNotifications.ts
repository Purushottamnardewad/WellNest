import { createContext, useContext } from 'react';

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

export const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
}
