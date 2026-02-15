import { PatientLayout } from "../layouts/PatientLayout";
import { RefreshCw, Clock, Users, MapPin, AlertCircle, CheckCircle2 } from "lucide-react";

export default function QueuePage() {
  const activeQueues = [
    {
      id: 1,
      position: 3,
      department: "Cardiology",
      location: "Building A, Floor 2",
      estimatedWait: "~25 mins",
      totalWaiting: 12,
      ticketTime: "9:15 AM",
      ticketId: "Q-2024-1234",
      status: "waiting" as const,
    },
    {
      id: 2,
      position: 1,
      department: "Laboratory",
      location: "Building B, Ground Floor",
      estimatedWait: "~5 mins",
      totalWaiting: 8,
      ticketTime: "8:45 AM",
      ticketId: "Q-2024-1180",
      status: "next" as const,
    },
  ];

  const completedToday = [
    {
      id: 1,
      department: "Pharmacy",
      location: "Building A, Ground Floor",
      time: "8:00 AM",
    },
  ];

  return (
    <PatientLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Queue Status</h1>
            <p className="text-gray-500 mt-1">Track your position in waiting queues</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-teal-600 bg-teal-50 rounded-lg text-sm font-medium hover:bg-teal-100 transition-colors">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {/* Active Queues */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Active Queues</h2>
          <div className="space-y-6">
            {activeQueues.map((queue) => (
              <div key={queue.id} className="bg-white rounded-xl border shadow-sm overflow-hidden">
                {/* Next in line alert */}
                {queue.status === "next" && (
                  <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-amber-600" />
                    <p className="text-amber-800 font-medium">Please proceed to the counter!</p>
                  </div>
                )}

                <div className="p-6">
                  <div className="flex items-start gap-6">
                    {/* Position Badge */}
                    <div
                      className={`rounded-2xl p-6 flex flex-col items-center justify-center min-w-[120px] ${
                        queue.status === "next"
                          ? "bg-orange-500"
                          : "bg-teal-500"
                      }`}
                    >
                      <div className="text-white text-4xl font-bold mb-1">
                        #{queue.position}
                      </div>
                      <div className="text-white/90 text-sm">Position</div>
                    </div>

                    {/* Queue Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 mb-1">
                            {queue.department}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <MapPin className="h-4 w-4" />
                            {queue.location}
                          </div>
                        </div>
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                            queue.status === "next"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {queue.status === "next" ? "You're Next!" : "Waiting"}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-6 mb-4">
                        <div>
                          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <Clock className="h-4 w-4" />
                            Est. Wait
                          </div>
                          <div className="text-lg font-bold text-gray-900">
                            {queue.estimatedWait}
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <Users className="h-4 w-4" />
                            Total Waiting
                          </div>
                          <div className="text-lg font-bold text-gray-900">
                            {queue.totalWaiting}
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <Clock className="h-4 w-4" />
                            Ticket Time
                          </div>
                          <div className="text-lg font-bold text-gray-900">
                            {queue.ticketTime}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t">
                        <p className="text-sm text-gray-500">
                          Ticket ID: {queue.ticketId}
                        </p>
                        <button className="px-4 py-2 text-red-600 border border-red-300 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors">
                          Leave Queue
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Completed Today */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Completed Today</h2>
          <div className="space-y-3">
            {completedToday.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border shadow-sm p-6 flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="bg-green-100 rounded-full p-3">
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 mb-1">
                      {item.department}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {item.location} • {item.time}
                    </p>
                  </div>
                </div>
                <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">
                  Completed
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PatientLayout>
  );
}