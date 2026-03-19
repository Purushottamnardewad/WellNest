import { useState, useEffect } from "react";
import { PatientLayout } from "../layouts/PatientLayout";
import {
  RefreshCw,
  Plus,
} from "lucide-react";

type QueueStatus = "waiting" | "next";

interface QueueItem {
  id: number;
  department: string;
  doctor: string;
  location: string;
  position: number;
  totalWaiting: number;
  estimatedWait: number;
  ticketTime: string;
  status: QueueStatus;
}

export default function QueuePage() {
  const departmentDoctors: Record<string, string[]> = {
    Cardiology: ["Dr. Mehta", "Dr. Sharma"],
    Neurology: ["Dr. Iyer", "Dr. Rao"],
    Laboratory: ["Dr. Khan"],
  };

  const [activeQueues, setActiveQueues] = useState<QueueItem[]>([]);
  const [completedToday, setCompletedToday] = useState([
    {
      id: 10,
      department: "Pharmacy",
      location: "Building A, Ground Floor",
      time: "8:00 AM",
    },
  ]);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveQueues((prev) =>
        prev.map((q) => {
          const newPos = q.position > 0 ? q.position - 1 : 0;

          return {
            ...q,
            position: newPos,
            estimatedWait: Math.max(0, q.estimatedWait - 2),
            status: newPos <= 1 ? "next" : "waiting",
          };
        })
      );
    }, 6000);

    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setActiveQueues((prev) =>
      prev.map((q) => ({
        ...q,
        estimatedWait: q.position * 5,
      }))
    );
  };

  const handleLeaveQueue = (id: number) => {
    const queue = activeQueues.find((q) => q.id === id);
    if (!queue) return;

    setActiveQueues((prev) => prev.filter((q) => q.id !== id));

    setCompletedToday((prev) => [
      ...prev,
      {
        id: Date.now(),
        department: queue.department,
        location: queue.location,
        time: queue.ticketTime,
      },
    ]);
  };

  const handleCreateQueue = () => {
    if (!selectedDept || !selectedDoctor) return;

    const newQueue: QueueItem = {
      id: Date.now(),
      department: selectedDept,
      doctor: selectedDoctor,
      location: "Building C, Floor 1",
      position: activeQueues.length + 1,
      totalWaiting: 5,
      estimatedWait: (activeQueues.length + 1) * 5,
      ticketTime: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      status: "waiting",
    };

    setActiveQueues((prev) => [...prev, newQueue]);

    setSelectedDept("");
    setSelectedDoctor("");
    setIsCreateOpen(false);
  };

  return (
    <PatientLayout>
      <div className="max-w-7xl mx-auto text-gray-900 dark:text-white">
        
        {/* HEADER */}
        <div className="flex justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Queue Status
            </h1>
            <p className="text-gray-500 dark:text-gray-400">
              Track your position in waiting queues
            </p>
          </div>

          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-4 py-2 text-teal-600 bg-teal-50 dark:bg-teal-900/30 rounded-lg"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {/* CREATE QUEUE BUTTON */}
        <div
          onClick={() => setIsCreateOpen((p) => !p)}
          className="mb-4 cursor-pointer border-2 border-dashed dark:border-gray-700 rounded-xl p-6 flex items-center justify-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <Plus className="h-6 w-6 text-teal-600" />
          Create New Queue
        </div>

        {/* CREATE CARD */}
        {isCreateOpen && (
          <div className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl p-6 mb-8 shadow-sm">
            <h3 className="font-bold mb-4">Join Queue</h3>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <select
                value={selectedDept}
                onChange={(e) => {
                  setSelectedDept(e.target.value);
                  setSelectedDoctor("");
                }}
                className="border dark:border-gray-700 rounded-lg px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              >
                <option value="">Select Department</option>
                {Object.keys(departmentDoctors).map((dept) => (
                  <option key={dept}>{dept}</option>
                ))}
              </select>

              <select
                value={selectedDoctor}
                onChange={(e) => setSelectedDoctor(e.target.value)}
                disabled={!selectedDept}
                className="border dark:border-gray-700 rounded-lg px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              >
                <option value="">Select Doctor</option>
                {selectedDept &&
                  departmentDoctors[selectedDept].map((doc) => (
                    <option key={doc}>{doc}</option>
                  ))}
              </select>
            </div>

            <div className="flex gap-3">
              <button
  onClick={handleCreateQueue}
  className="px-4 py-2 bg-teal-600 text-white rounded-lg"
>
  Join Queue
</button>

              <button
                onClick={() => setIsCreateOpen(false)}
                className="px-4 py-2 border dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* ACTIVE QUEUES */}
        <div className="space-y-6">
          {activeQueues.map((queue) => (
            <div
              key={queue.id}
              className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6 flex gap-6"
            >
              <div
                className={`rounded-2xl p-6 min-w-[110px] flex flex-col items-center ${
                  queue.status === "next"
                    ? "bg-orange-500"
                    : "bg-teal-500"
                }`}
              >
                <div className="text-white text-3xl font-bold">
                  #{queue.position}
                </div>
                <div className="text-white/90 text-sm">Position</div>
              </div>

              <div className="flex-1">
                <div className="flex justify-between">
                  <div>
                    <h3 className="font-bold text-lg">
                      {queue.department} — {queue.doctor}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {queue.location}
                    </p>
                  </div>

                  <button
                    onClick={() => handleLeaveQueue(queue.id)}
                    className="px-4 py-2 text-red-600 border border-red-300 dark:border-red-700 rounded-lg"
                  >
                    Leave Queue
                  </button>
                </div>

                <div className="mt-4 flex gap-6 text-sm text-gray-700 dark:text-gray-300">
                  <span>~{queue.estimatedWait} mins</span>
                  <span>Total Waiting: {queue.totalWaiting}</span>
                  <span>{queue.ticketTime}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* COMPLETED */}
        <div className="mt-10">
          <h2 className="text-xl font-bold mb-4">Completed Today</h2>

          {completedToday.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-sm p-6 flex justify-between"
            >
              <div>
                <h3 className="font-bold">{item.department}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {item.location} • {item.time}
                </p>
              </div>

              <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm">
                Completed
              </span>
            </div>
          ))}
        </div>

      </div>
    </PatientLayout>
  );
}