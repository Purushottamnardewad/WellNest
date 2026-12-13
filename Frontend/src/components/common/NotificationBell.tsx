import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Calendar, Pill, ReceiptIndianRupee, CreditCard, Clock, Palmtree, Star, BellRing, Check, Megaphone, Trash2 } from 'lucide-react';
import { formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import { useNotifications } from '@/context/NotificationContext';
import type { Notification } from '@/context/NotificationContext';

export function NotificationBell() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    const handleEscape = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false);
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await markAllAsRead();
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
    }
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
      setIsOpen(false);
    } else {
      // Nowhere to go, so show the whole message here
      setExpandedId((current) => (current === notif._id ? null : notif._id));
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteNotification(id);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'appointment': return <Calendar className="w-4 h-4 text-blue-500" />;
      case 'prescription': return <Pill className="w-4 h-4 text-purple-500" />;
      case 'billing': return <ReceiptIndianRupee className="w-4 h-4 text-orange-500" />;
      case 'payment': return <CreditCard className="w-4 h-4 text-green-500" />;
      case 'leave': return <Palmtree className="w-4 h-4 text-yellow-500" />;
      case 'reminder': return <Clock className="w-4 h-4 text-indigo-500" />;
      case 'announcement': return <Megaphone className="w-4 h-4 text-primary" />;
      case 'review': return <Star className="w-4 h-4 text-yellow-400" />;
      default: return <BellRing className="w-4 h-4 text-gray-500" />;
    }
  };

  const groupNotifications = () => {
    const today: Notification[] = [];
    const yesterday: Notification[] = [];
    const earlier: Notification[] = [];

    // Only show first 20 in the dropdown
    const displayed = notifications.slice(0, 20);

    displayed.forEach(n => {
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
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
          {title}
        </h3>
        <div className="space-y-1">
          {list.map(notif => (
            <div
              key={notif._id}
              className={`p-3 rounded-lg flex items-start gap-3 transition-colors hover:bg-muted/50 ${
                !notif.isRead ? 'bg-primary/5' : ''
              }`}
            >
              <div className={`p-2 rounded-full flex-shrink-0 ${!notif.isRead ? 'bg-background shadow-sm' : 'bg-muted'}`}>
                {getIcon(notif.type)}
              </div>
              <button type="button" onClick={() => handleNotificationClick(notif)} className="flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
                <span className="flex justify-between items-start mb-0.5">
                  <span className={`text-sm ${expandedId === notif._id ? 'break-words' : 'truncate'} ${!notif.isRead ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground'}`}>
                    {notif.title}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                    {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                  </span>
                </span>
                <span className={`text-xs ${expandedId === notif._id ? 'block whitespace-pre-line break-words' : 'line-clamp-2'} ${!notif.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {notif.message}
                </span>
              </button>
              <div className="flex flex-col gap-2 items-end justify-start ml-2 h-full pt-1">
                {!notif.isRead && (
                  <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                )}
                <button 
                  type="button"
                  aria-label={`Delete notification: ${notif.title}`}
                  onClick={(e) => handleDelete(e, notif._id)}
                  className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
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
        type="button"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-muted-foreground hover:bg-muted rounded-lg relative transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full animate-pulse border border-background shadow-sm" />
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-x-4 top-16 z-50 flex max-h-[80dvh] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="p-4 border-b border-border flex justify-between items-center bg-muted/20">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              Notifications
              {unreadCount > 0 && (
                <span className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full font-medium">
                  {unreadCount} new
                </span>
              )}
            </h2>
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
                <p className="text-xs mt-1 text-muted-foreground">We'll let you know when something arrives</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
