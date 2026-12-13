import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Calendar,
  Pill,
  ReceiptIndianRupee,
  CreditCard,
  Clock,
  Palmtree,
  Star,
  BellRing,
  Trash2,
  Check,
  Loader2,
  Bell,
  XCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow, isToday, isFuture } from "date-fns";
import { useNotifications } from "@/context/NotificationContext";
import type { Notification } from "@/context/NotificationContext";
import { getPatientReminders, updateReminderStatus } from "@/utils/reminderApi";
import type { MedicationReminder } from "@/utils/reminderApi";

const getIconForType = (type: string) => {
  switch (type) {
    case "appointment":
      return { Icon: Calendar, color: "text-blue-600", bg: "bg-blue-100 dark:bg-blue-900/30" };
    case "prescription":
      return { Icon: Pill, color: "text-purple-600", bg: "bg-purple-100 dark:bg-purple-900/30" };
    case "billing":
      return { Icon: ReceiptIndianRupee, color: "text-orange-600", bg: "bg-orange-100 dark:bg-orange-900/30" };
    case "payment":
      return { Icon: CreditCard, color: "text-green-600", bg: "bg-green-100 dark:bg-green-900/30" };
    case "leave":
      return { Icon: Palmtree, color: "text-yellow-600", bg: "bg-yellow-100 dark:bg-yellow-900/30" };
    case "reminder":
      return { Icon: Clock, color: "text-indigo-600", bg: "bg-indigo-100 dark:bg-indigo-900/30" };
    case "review":
      return { Icon: Star, color: "text-yellow-500", bg: "bg-yellow-100 dark:bg-yellow-900/30" };
    case "medication":
      return { Icon: Pill, color: "text-teal-600", bg: "bg-teal-100 dark:bg-teal-900/30" };
    default:
      return { Icon: BellRing, color: "text-gray-600", bg: "bg-gray-100 dark:bg-gray-900/30" };
  }
};

type DisplayItem = {
  id: string;
  isMedication: boolean;
  title: string;
  message: string;
  date: Date;
  type: string;
  status: string;
  originalNotif?: Notification;
  originalMed?: MedicationReminder;
};

export default function RemindersPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("all");
  
  const {
    notifications,
    unreadCount,
    loading: notifLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const [medications, setMedications] = useState<MedicationReminder[]>([]);
  const [medLoading, setMedLoading] = useState(true);

  const fetchMedications = async () => {
    setMedLoading(true);
    const meds = await getPatientReminders();
    setMedications(meds);
    setMedLoading(false);
  };

  useEffect(() => {
    fetchMedications();
  }, []);

  // Merge and format data
  const items = useMemo<DisplayItem[]>(() => {
    const list: DisplayItem[] = [];

    // Notifications
    notifications.forEach(n => {
      // Don't duplicate the emitted medication reminder if we are already showing it via medication logic
      // Actually, if it's emitted, it's a notification. But we'll just show the MedicationReminder object for medications.
      // So we filter out notifications of type 'reminder' that are linked to medications IF we want to strictly use MedicationReminder for medications.
      // But we can just hide notifications of type 'reminder' that have entityType === 'MedicationReminder'
      if ((n as any).entityType === 'MedicationReminder') return;

      list.push({
        id: n._id,
        isMedication: false,
        title: n.title,
        message: n.message,
        date: new Date(n.createdAt),
        type: n.type,
        status: n.isRead ? 'Read' : 'Unread',
        originalNotif: n
      });
    });

    // Medications
    medications.forEach(m => {
      list.push({
        id: m._id,
        isMedication: true,
        title: m.familyMemberName ? `${m.medicineName} (for ${m.familyMemberName})` : m.medicineName,
        message: `${m.dosage} - ${m.instructions}`,
        date: new Date(m.scheduledFor),
        type: 'medication',
        status: m.status,
        originalMed: m
      });
    });

    // Sort by date descending (newest / furthest future first) 
    // Or maybe closest to now first? Let's do descending so newest notifications are top, and future are at very top.
    return list.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [notifications, medications]);

  // Stats computed from real data (combining both)
  const stats = useMemo(() => {
    const todaysItems = items.filter((n) => isToday(n.date));
    const total = todaysItems.length;
    const completed = todaysItems.filter((n) => 
      n.status === 'Read' || n.status === 'Taken' || n.status === 'Skipped'
    ).length;
    const pending = total - completed;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, progress };
  }, [items]);

  // Tabs
  const tabs = [
    { id: "all", label: "All" },
    { id: "medication", label: "Medications" },
    { id: "appointment", label: "Appointment" },
    { id: "prescription", label: "Prescription" },
    { id: "billing", label: "Billing" },
    { id: "payment", label: "Payment" },
    { id: "other", label: "Other" },
  ];

  const knownTypes = ["appointment", "prescription", "billing", "payment", "medication"];

  const filteredItems = useMemo(() => {
    if (activeTab === "all") return items;
    if (activeTab === "other") return items.filter((n) => !knownTypes.includes(n.type));
    return items.filter((n) => n.type === activeTab);
  }, [activeTab, items]);

  // Handlers
  const handleNotifClick = async (notif: Notification) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
    }
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    }
  };

  const handleNotifDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteNotification(id);
  };

  const handleMedStatus = async (e: React.MouseEvent, id: string, status: 'Taken' | 'Skipped') => {
    e.stopPropagation();
    const updated = await updateReminderStatus(id, status);
    if (updated) {
      setMedications(prev => prev.map(m => m._id === id ? updated : m));
    }
  };

  if (notifLoading || medLoading) {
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
            Stay on top of your health schedule and medications
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={() => markAllAsRead()}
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
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500 dark:text-gray-400">
            <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-lg font-medium">No reminders</p>
            <p className="text-sm mt-1">
              {activeTab === "all"
                ? "You're all caught up!"
                : `No ${activeTab} items yet.`}
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const { Icon, color, bg } = getIconForType(item.type);
            const isDimmed = item.status === 'Read' || item.status === 'Taken' || item.status === 'Skipped';

            return (
              <div
                key={item.id}
                onClick={() => {
                  if (!item.isMedication && item.originalNotif) {
                    handleNotifClick(item.originalNotif);
                  }
                }}
                className={cn(
                  "bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6 flex items-center gap-4 transition-all hover:shadow-md",
                  !item.isMedication && "cursor-pointer",
                  isDimmed && "opacity-70"
                )}
              >
                <div className={cn("rounded-full p-3", bg)}>
                  <Icon className={cn("h-6 w-6", color)} />
                </div>

                <div className="flex-1">
                  <h3
                    className={cn(
                      "font-bold",
                      isDimmed ? "text-gray-500 dark:text-gray-400" : ""
                    )}
                  >
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {item.message}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 mb-1">
                      <Clock className="h-4 w-4 text-gray-400" />
                      {isFuture(item.date) 
                        ? format(item.date, "MMM d, h:mm a") 
                        : formatDistanceToNow(item.date, { addSuffix: true })}
                    </div>
                    
                    {/* Status Badge */}
                    <span className={cn(
                      "text-xs font-medium px-2 py-0.5 rounded-full inline-block mt-1",
                      item.status === 'Unread' && "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
                      item.status === 'Upcoming' && "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
                      item.status === 'Due' && "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 animate-pulse",
                      item.status === 'Taken' && "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
                      item.status === 'Skipped' && "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
                      item.status === 'Missed' && "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    )}>
                      {item.status}
                      {item.status === 'Taken' && item.originalMed?.takenAt && (
                        <span className="ml-1 text-[10px] opacity-70">
                          at {format(new Date(item.originalMed.takenAt), "h:mm a")}
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    
                    {/* General Notification Actions */}
                    {!item.isMedication && item.status === 'Unread' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.originalNotif) markAsRead(item.originalNotif._id);
                        }}
                        className="p-2 text-gray-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/30 rounded-lg"
                        title="Mark as Read"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    )}
                    {!item.isMedication && (
                      <button
                        onClick={(e) => handleNotifDelete(e, item.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}

                    {/* Medication Actions */}
                    {item.isMedication && item.status === 'Due' && (
                      <>
                        <button
                          onClick={(e) => handleMedStatus(e, item.id, 'Taken')}
                          className="p-2 text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/30 rounded-lg flex items-center gap-1 text-xs font-semibold"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Taken
                        </button>
                        <button
                          onClick={(e) => handleMedStatus(e, item.id, 'Skipped')}
                          className="p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 rounded-lg flex items-center gap-1 text-xs font-semibold"
                        >
                          <XCircle className="h-4 w-4" /> Skip
                        </button>
                      </>
                    )}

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