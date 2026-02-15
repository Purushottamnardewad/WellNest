import { useState, useEffect } from "react";
import { PatientLayout } from "../layouts/PatientLayout";
import { Plus, CheckCircle2, AlertCircle, Calendar, Pill, Edit2, Trash2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddReminderForm } from "../components/AddReminderForm";

export default function RemindersPage() {
  const [activeTab, setActiveTab] = useState("all");
  const [isReminderOpen, setIsReminderOpen] = useState(false);

  // Handle ESC key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsReminderOpen(false);
      }
    };

    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  // Handle body scroll lock
  useEffect(() => {
    document.body.style.overflow = isReminderOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isReminderOpen]);

  const reminders = [
    {
      id: 1,
      title: "Take morning medication",
      description: "Lisinopril 10mg, Metformin 500mg",
      time: "8:00 AM",
      recurring: "Daily",
      type: "medication",
      icon: CheckCircle2,
      iconColor: "text-green-600",
      bgColor: "bg-green-100",
      completed: true,
    },
    {
      id: 2,
      title: "Blood pressure check",
      description: "Record your BP reading in the health log",
      time: "12:00 PM",
      recurring: "Daily",
      type: "test",
      icon: AlertCircle,
      iconColor: "text-amber-600",
      bgColor: "bg-amber-100",
      completed: false,
    },
    {
      id: 3,
      title: "Cardiology appointment",
      description: "Dr. Priya Sharma - Building A, Room 204",
      time: "10:00 AM",
      recurring: undefined,
      type: "appointment",
      icon: Calendar,
      iconColor: "text-blue-600",
      bgColor: "bg-blue-100",
      completed: false,
    },
    {
      id: 4,
      title: "Take evening medication",
      description: "Lisinopril 10mg",
      time: "8:00 PM",
      recurring: "Daily",
      type: "medication",
      icon: Pill,
      iconColor: "text-orange-600",
      bgColor: "bg-orange-100",
      completed: false,
    },
  ];

  const stats = {
    total: 6,
    completed: 1,
    pending: 5,
    progress: 17,
  };

  const tabs = [
    { id: "all", label: "All" },
    { id: "medication", label: "Medication" },
    { id: "appointment", label: "Appointment" },
    { id: "test", label: "Test" },
  ];

  const filteredReminders =
    activeTab === "all"
      ? reminders
      : reminders.filter((r) => r.type === activeTab);

  return (
    <PatientLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Reminders</h1>
            <p className="text-gray-500 mt-1">Stay on top of your health schedule</p>
          </div>
          <button 
            onClick={() => setIsReminderOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm font-medium hover:bg-teal-600 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Reminder
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          {/* Today's Total */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <p className="text-sm text-gray-600 mb-2">Today's Total</p>
            <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
          </div>

          {/* Completed */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <p className="text-sm text-gray-600 mb-2">Completed</p>
            <p className="text-3xl font-bold text-green-600">{stats.completed}</p>
          </div>

          {/* Pending */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <p className="text-sm text-gray-600 mb-2">Pending</p>
            <p className="text-3xl font-bold text-amber-600">{stats.pending}</p>
          </div>

          {/* Progress */}
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <p className="text-sm text-gray-600 mb-2">Progress</p>
            <p className="text-3xl font-bold text-teal-600">{stats.progress}%</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-xl border shadow-sm p-2 mb-6 inline-flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-6 py-2 rounded-lg text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "bg-teal-500 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Reminders List */}
        <div className="space-y-4">
          {filteredReminders.map((reminder) => {
            const Icon = reminder.icon;
            return (
              <div
                key={reminder.id}
                className={cn(
                  "bg-white rounded-xl border shadow-sm p-6 flex items-center gap-4",
                  reminder.completed && "opacity-75"
                )}
              >
                {/* Icon */}
                <div className={cn("rounded-full p-3 flex-shrink-0", reminder.bgColor)}>
                  <Icon className={cn("h-6 w-6", reminder.iconColor)} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h3
                    className={cn(
                      "font-bold text-gray-900 mb-1",
                      reminder.completed && "line-through text-gray-500"
                    )}
                  >
                    {reminder.title}
                  </h3>
                  <p className="text-sm text-gray-600">{reminder.description}</p>
                </div>

                {/* Time & Recurring */}
                <div className="flex items-center gap-4 flex-shrink-0">
                  <div className="text-right">
                    <div className="flex items-center gap-2 text-sm text-gray-700 mb-1">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <span className="font-medium">{reminder.time}</span>
                    </div>
                    {reminder.recurring && (
                      <span className="text-xs text-gray-500">{reminder.recurring}</span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button className="p-2 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Reminder Modal */}
      {isReminderOpen && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          onClick={() => setIsReminderOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 relative mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <AddReminderForm onClose={() => setIsReminderOpen(false)} />
          </div>
        </div>
      )}
    </PatientLayout>
  );
}