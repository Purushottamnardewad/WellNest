import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Calendar,
  Pill,
  Receipt,
  CreditCard,
  Clock,
  Palmtree,
  Star,
  BellRing,
  Trash2,
  Check,
  Loader2,
  Bell,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow, isToday } from "date-fns";
import { io, Socket } from "socket.io-client";
import { useAuth } from "@/context/AuthContext";
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from "@/utils/notificationApi";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5002";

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

const getIconForType = (type: string) => {
  switch (type) {
    case "appointment":
      return { Icon: Calendar, color: "text-blue-600", bg: "bg-blue-100 dark:bg-blue-900/30" };
    case "prescription":
      return { Icon: Pill, color: "text-purple-600", bg: "bg-purple-100 dark:bg-purple-900/30" };
    case "billing":
      return { Icon: Receipt, color: "text-orange-600", bg: "bg-orange-100 dark:bg-orange-900/30" };
    case "payment":
      return { Icon: CreditCard, color: "text-green-600", bg: "bg-green-100 dark:bg-green-900/30" };
    case "leave":
      return { Icon: Palmtree, color: "text-yellow-600", bg: "bg-yellow-100 dark:bg-yellow-900/30" };
    case "reminder":
      return { Icon: Clock, color: "text-indigo-600", bg: "bg-indigo-100 dark:bg-indigo-900/30" };
    case "review":
      return { Icon: Star, color: "text-yellow-500", bg: "bg-yellow-100 dark:bg-yellow-900/30" };
    default:
      return { Icon: BellRing, color: "text-teal-600", bg: "bg-teal-100 dark:bg-teal-900/30" };
  }
};

export default function RemindersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("all");
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const socketRef = useRef<Socket | null>(null);

  // Fetch notifications from backend
  const fetchData = async () => {
    if (!user) return;
    const [notifsData, count] = await Promise.all([
      getNotifications(1, 50),
      getUnreadCount(),
    ]);
    if (notifsData) setNotifications(notifsData.notifications || []);
    setUnreadCount(count || 0);
    setLoading(false);
  };

  // Initial fetch + Socket.IO real-time
  useEffect(() => {
    fetchData();

    if (user) {
      const socket = io(API_URL, { withCredentials: true });
      socketRef.current = socket;

      socket.on("connect", () => {
        socket.emit("join", user.id);
      });

      socket.on("notification:new", (notif: Notification) => {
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

      socket.on("notification:count", (data: { count: number }) => {
        setUnreadCount(data.count);
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [user]);

  // Stats computed from real data
  const stats = useMemo(() => {
    const todaysNotifs = notifications.filter((n) => isToday(new Date(n.createdAt)));
    const total = todaysNotifs.length;
    const completed = todaysNotifs.filter((n) => n.isRead).length;
    const pending = total - completed;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, progress };
  }, [notifications]);

  // Tabs
  const tabs = [
    { id: "all", label: "All" },
    { id: "appointment", label: "Appointment" },
    { id: "prescription", label: "Prescription" },
    { id: "billing", label: "Billing" },
    { id: "payment", label: "Payment" },
    { id: "other", label: "Other" },
  ];

  const knownTypes = ["appointment", "prescription", "billing", "payment"];

  const filteredNotifications = useMemo(() => {
    if (activeTab === "all") return notifications;
    if (activeTab === "other") return notifications.filter((n) => !knownTypes.includes(n.type));
    return notifications.filter((n) => n.type === activeTab);
  }, [activeTab, notifications]);

  // Handlers
  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
    }
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    }
  };

  const handleMarkAllRead = async () => {
    await markAllAsRead();
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleDelete = async (e: React.MouseEvent, id: string, isRead: boolean) => {
    e.stopPropagation();
    await deleteNotification(id);
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    if (!isRead) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto text-gray-900 dark:text-white">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">Reminders</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Stay on top of your health schedule
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm font-medium hover:bg-teal-600"
          >
            <Check className="h-4 w-4" />
            Mark All Read
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Today's Total</p>
          <p className="text-3xl font-bold">{stats.total}</p>
        </div>

        <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Completed</p>
          <p className="text-3xl font-bold text-green-600 dark:text-green-400">{stats.completed}</p>
        </div>

        <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Pending</p>
          <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">{stats.pending}</p>
        </div>

        <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Progress</p>
          <p className="text-3xl font-bold text-teal-600 dark:text-teal-400">{stats.progress}%</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-2 mb-6 inline-flex gap-1 flex-wrap">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "px-6 py-2 rounded-lg text-sm font-medium",
              activeTab === tab.id
                ? "bg-teal-500 text-white"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-4">
        {filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500 dark:text-gray-400">
            <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-lg font-medium">No notifications</p>
            <p className="text-sm mt-1">
              {activeTab === "all"
                ? "You're all caught up!"
                : `No ${activeTab} notifications yet.`}
            </p>
          </div>
        ) : (
          filteredNotifications.map((notif) => {
            const { Icon, color, bg } = getIconForType(notif.type);

            return (
              <div
                key={notif._id}
                onClick={() => handleNotificationClick(notif)}
                className={cn(
                  "bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6 flex items-center gap-4 cursor-pointer transition-all hover:shadow-md",
                  notif.isRead && "opacity-75"
                )}
              >
                <div className={cn("rounded-full p-3", bg)}>
                  <Icon className={cn("h-6 w-6", color)} />
                </div>

                <div className="flex-1">
                  <h3
                    className={cn(
                      "font-bold",
                      notif.isRead
                        ? "line-through text-gray-500 dark:text-gray-400"
                        : ""
                    )}
                  >
                    {notif.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {notif.message}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 mb-1">
                      <Clock className="h-4 w-4 text-gray-400" />
                      {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                    </div>
                    {!notif.isRead && (
                      <span className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                        Unread
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {!notif.isRead && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNotificationClick(notif);
                        }}
                        className="p-2 text-gray-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/30 rounded-lg"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={(e) => handleDelete(e, notif._id, notif.isRead)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}