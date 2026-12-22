import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Calendar, Pill, ReceiptIndianRupee, CreditCard, Clock, Palmtree, Star, BellRing, Check, Megaphone, Trash2 } from 'lucide-react';
import { formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { useNotifications } from '@/context/useNotifications';
import type { Notification } from '@/context/useNotifications';
import { cn } from '@/lib/utils';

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
      case 'appointment': return <Calendar />;
      case 'prescription': return <Pill />;
      case 'billing': return <ReceiptIndianRupee />;
      case 'payment': return <CreditCard />;
      case 'leave': return <Palmtree />;
      case 'reminder': return <Clock />;
      case 'announcement': return <Megaphone />;
      case 'review': return <Star />;
      default: return <BellRing />;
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
      <div className="mb-3 last:mb-0">
        <h3 className="px-2 pb-1 pt-1 text-xs font-medium text-subtle-foreground">
          {title}
        </h3>
        <div className="space-y-0.5">
          {list.map(notif => (
            <div
              key={notif._id}
              className="flex items-start gap-2.5 rounded-md px-2 py-2 transition-colors hover:bg-accent"
            >
              <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-foreground/[0.06] text-muted-foreground [&_svg]:size-3.5">
                {getIcon(notif.type)}
              </div>
              <button type="button" onClick={() => handleNotificationClick(notif)} className="focus-ring min-w-0 flex-1 rounded-sm text-left">
                <span className="flex items-center gap-2">
                  <span className={cn('min-w-0 text-sm', expandedId === notif._id ? 'break-words' : 'truncate', !notif.isRead ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                    {notif.title}
                  </span>
                  {!notif.isRead && (
                    <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                  )}
                </span>
                <span className={cn('mt-0.5 text-xs', expandedId === notif._id ? 'block whitespace-pre-line break-words' : 'line-clamp-2', !notif.isRead ? 'text-foreground' : 'text-muted-foreground')}>
                  {notif.message}
                </span>
                <span className="mt-1 block text-xs tabular-nums text-muted-foreground">
                  {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete notification: ${notif.title}`}
                onClick={(e) => handleDelete(e, notif._id)}
                className="focus-ring inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-background hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="relative -mr-3 sm:mr-0" ref={dropdownRef}>
      <button
        type="button"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'relative')}
      >
        <Bell />
        {unreadCount > 0 && (
          <span className="absolute right-2.5 top-2.5 size-2 rounded-full sm:right-2 sm:top-2 bg-destructive ring-2 ring-background" />
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-x-4 top-16 z-50 flex max-h-[80dvh] flex-col origin-top-right overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-md duration-150 ease-out-expo animate-in fade-in-0 zoom-in-95 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex min-h-12 shrink-0 items-center justify-between gap-2 border-b py-1.5 pl-4 pr-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              Notifications
              {unreadCount > 0 && (
                <Badge variant="soft" className="tabular-nums">
                  {unreadCount} new
                </Badge>
              )}
            </h2>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllRead}
                className="gap-1.5 px-2 text-xs sm:px-2 [&_svg]:size-3.5"
              >
                <Check /> Mark all read
              </Button>
            )}
          </div>

          <div className="overflow-y-auto p-2">
            {notifications.length > 0 ? (
              <>
                {renderGroup('Today', today)}
                {renderGroup('Yesterday', yesterday)}
                {renderGroup('Earlier', earlier)}
              </>
            ) : (
              <EmptyState
                icon={<BellRing />}
                title="No notifications yet"
                description="We'll let you know when something arrives"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
