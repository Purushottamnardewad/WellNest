import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface BookAppointmentFormProps {
  onClose: () => void;
}

export function BookAppointmentForm({ onClose }: BookAppointmentFormProps) {
  const [appointmentType, setAppointmentType] = useState("in-person");

  return (
    <>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Book New Appointment</h2>
          <p className="text-sm text-gray-500 mt-1">
            Select a doctor, date, and time for your appointment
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
        {/* Select Doctor */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Doctor
          </label>
          <select className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-teal-500 focus:border-teal-500">
            <option>Choose a doctor...</option>
            <option>Dr. Priya Sharma - Cardiologist</option>
            <option>Dr. Arun Patel - General Physician</option>
            <option>Dr. Meera Iyer - Dermatologist</option>
          </select>
        </div>

        {/* Appointment Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Appointment Type
          </label>
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setAppointmentType("in-person")}
              className={cn(
                "px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors",
                appointmentType === "in-person"
                  ? "bg-teal-50 border-teal-500 text-teal-700"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              )}
            >
              In-Person
            </button>
            <button
              type="button"
              onClick={() => setAppointmentType("video")}
              className={cn(
                "px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors",
                appointmentType === "video"
                  ? "bg-teal-50 border-teal-500 text-teal-700"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              )}
            >
              Video Call
            </button>
            <button
              type="button"
              onClick={() => setAppointmentType("phone")}
              className={cn(
                "px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors",
                appointmentType === "phone"
                  ? "bg-teal-50 border-teal-500 text-teal-700"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              )}
            >
              Phone Call
            </button>
          </div>
        </div>

        {/* Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Date
          </label>
          <input
            type="date"
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            placeholder="dd-mm-yyyy"
          />
        </div>

        {/* Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Time
          </label>
          <select className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-teal-500 focus:border-teal-500">
            <option>Choose a time...</option>
            <option>09:00 AM</option>
            <option>10:00 AM</option>
            <option>11:00 AM</option>
            <option>02:00 PM</option>
            <option>03:00 PM</option>
            <option>04:00 PM</option>
          </select>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full bg-teal-500 text-white py-3 rounded-lg font-medium hover:bg-teal-600 transition-colors"
        >
          Book Appointment
        </button>
      </form>
    </>
  );
}
