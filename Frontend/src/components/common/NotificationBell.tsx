import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Calendar, Pill, Receipt, CreditCard, Clock, Palmtree, Star, BellRing, Check, Trash2 } from 'lucide-react';
import { formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '@/context/AuthContext';
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead, deleteNotification } from '@/utils/notificationApi';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002';

interface Notification {
  _id: string;
  title: string;
  message: string;
  type: string;
  actionUrl?: string;
  priority: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  const fetchInitialData = async () => {
    if (!user) return;
    const [notifsData, count] = await Promise.all([
      getNotifications(1, 20),
      getUnreadCount()
    ]);
    if (notifsData) setNotifications(notifsData.notifications || []);
    setUnreadCount(count || 0);
  };

  useEffect(() => {
    fetchInitialData();

    if (user) {
      const socket = io(API_URL, { withCredentials: true });
      socketRef.current = socket;

      socket.on('connect', () => {
        socket.emit('join', user.id);
        // On reconnect, we might have missed some, so fetch again
        fetchInitialData();
      });

      socket.on('notification:new', (notif: Notification) => {
        setNotifications((prev) => {
          // Prevent duplicates if we already have it
          const exists = prev.find(n => n._id === notif._id);
          if (exists) {
            return prev.map(n => n._id === notif._id ? notif : n);
          }
          return [notif, ...prev].slice(0, 20); // Keep max 20 in state
        });
      });

      socket.on('notification:count', (data: { count: number }) => {
        setUnreadCount(data.count);
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [user]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await markAllAsRead();
    setUnreadCount(0);
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
      setUnreadCount(prev => Math.max(0, prev - 1));
      setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, isRead: true } : n));
    }
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
      setIsOpen(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string, isRead: boolean) => {
    e.stopPropagation();
    await deleteNotification(id);
    setNotifications(prev => prev.filter(n => n._id !== id));
    if (!isRead) {
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'appointment': return <Calendar className="w-4 h-4 text-blue-500" />;
      case 'prescription': return <Pill className="w-4 h-4 text-purple-500" />;
      case 'billing': return <Receipt className="w-4 h-4 text-orange-500" />;
      case 'payment': return <CreditCard className="w-4 h-4 text-green-500" />;
      case 'leave': return <Palmtree className="w-4 h-4 text-yellow-500" />;
      case 'reminder': return <Clock className="w-4 h-4 text-indigo-500" />;
      case 'review': return <Star className="w-4 h-4 text-yellow-400" />;
      default: return <BellRing className="w-4 h-4 text-gray-500" />;
    }
  };

  const groupNotifications = () => {
    const today: Notification[] = [];
    const yesterday: Notification[] = [];
    const earlier: Notification[] = [];

    notifications.forEach(n => {
      const date = new Date(n.createdAt);
      if (isToday(date)) today.push(n);
      else if (isYesterday(date)) yesterday.push(n);
      else earlier.push(n);
    });
    return { today, yesterday, earlier };
  };

  const { today, yesterday, earlier } = groupNotifications();

  const renderGroup = (title: string, list: Notification[]) => {
    if (list.length === 0) return null;
    return (
      <div className="mb-4 last:mb-0">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
          {title}
        </h4>
        <div className="space-y-1">
          {list.map(notif => (
            <div
              key={notif._id}
              onClick={() => handleNotificationClick(notif)}
              className={`p-3 rounded-lg flex items-start gap-3 cursor-pointer transition-colors hover:bg-muted/50 ${
                !notif.isRead ? 'bg-primary/5' : ''
              }`}
            >
              <div className={`p-2 rounded-full flex-shrink-0 ${!notif.isRead ? 'bg-background shadow-sm' : 'bg-muted'}`}>
                {getIcon(notif.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start mb-0.5">
                  <p className={`text-sm truncate ${!notif.isRead ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground'}`}>
                    {notif.title}
                  </p>
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                    {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className={`text-xs line-clamp-2 ${!notif.isRead ? 'text-foreground/80' : 'text-muted-foreground'}`}>
                  {notif.message}
                </p>
              </div>
              <div className="flex flex-col gap-2 items-end justify-start ml-2 h-full pt-1">
                {!notif.isRead && (
                  <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                )}
                <button 
                  onClick={(e) => handleDelete(e, notif._id, notif.isRead)}
                  className="text-muted-foreground hover:text-destructive transition-colors shrink-0 opacity-0 group-hover:opacity-100 md:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-muted-foreground hover:bg-muted rounded-lg relative transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full animate-pulse border border-background shadow-sm" />
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden flex flex-col max-h-[85vh]">
          <div className="p-4 border-b border-border flex justify-between items-center bg-muted/20">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              Notifications
              {unreadCount > 0 && (
                <span className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full font-medium">
                  {unreadCount} new
                </span>
              )}
            </h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-primary hover:text-primary/80 font-medium flex items-center gap-1 transition-colors"
              >
                <Check className="w-3 h-3" /> Mark all read
              </button>
            )}
          </div>

          <div className="overflow-y-auto p-4 custom-scrollbar">
            {notifications.length > 0 ? (
              <>
                {renderGroup('Today', today)}
                {renderGroup('Yesterday', yesterday)}
                {renderGroup('Earlier', earlier)}
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                <BellRing className="w-8 h-8 text-muted-foreground/30 mb-3" />
                <p className="text-sm font-medium">No notifications yet</p>
                <p className="text-xs mt-1 text-muted-foreground/80">We'll let you know when something arrives</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
