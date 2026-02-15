import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddReminderFormProps {
  onClose: () => void;
}

export function AddReminderForm({ onClose }: AddReminderFormProps) {
  const [reminderType, setReminderType] = useState("medication");

  return (
    <>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Add New Reminder</h2>
          <p className="text-sm text-gray-500 mt-1">
            Create a reminder to stay on top of your health
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Form */}
      <form className="space-y-4">
        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Title
          </label>
          <input
            type="text"
            placeholder="e.g., Take morning medication"
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>
          <input
            type="text"
            placeholder="e.g., Lisinopril 10mg"
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          />
        </div>

        {/* Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Type
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setReminderType("medication")}
              className={cn(
                "px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors",
                reminderType === "medication"
                  ? "bg-teal-50 border-teal-500 text-teal-700"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              )}
            >
              Medication
            </button>
            <button
              type="button"
              onClick={() => setReminderType("appointment")}
              className={cn(
                "px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors",
                reminderType === "appointment"
                  ? "bg-teal-50 border-teal-500 text-teal-700"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              )}
            >
              Appointment
            </button>
            <button
              type="button"
              onClick={() => setReminderType("test")}
              className={cn(
                "px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors",
                reminderType === "test"
                  ? "bg-teal-50 border-teal-500 text-teal-700"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              )}
            >
              Test
            </button>
            <button
              type="button"
              onClick={() => setReminderType("general")}
              className={cn(
                "px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors",
                reminderType === "general"
                  ? "bg-teal-50 border-teal-500 text-teal-700"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              )}
            >
              General
            </button>
          </div>
        </div>

        {/* Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Time
          </label>
          <input
            type="time"
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          />
        </div>

        {/* Recurring */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Recurring
          </label>
          <select className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-teal-500 focus:border-teal-500">
            <option>One-time</option>
            <option>Daily</option>
            <option>Weekly</option>
            <option>Monthly</option>
          </select>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full bg-teal-500 text-white py-3 rounded-lg font-medium hover:bg-teal-600 transition-colors"
        >
          Add Reminder
        </button>
      </form>
    </>
  );
}
