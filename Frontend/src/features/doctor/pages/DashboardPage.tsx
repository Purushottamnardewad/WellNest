import { useEffect, useState } from 'react';
import StatCard from '@/components/shared/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { API_BASE, getDashboardStats, updateAppointmentStatus } from '@/utils/api';
import { Search, Star, Sun, Moon, Monitor, Bell } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

const DashboardPage = () => {
  const { theme, setTheme } = useTheme();

  const SkeletonCard = () => (
    <div className="animate-pulse bg-muted rounded-lg h-20 w-full"></div>
  );

  const [stats, setStats] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [showReminders, setShowReminders] = useState(false);
  const [loading, setLoading] = useState(true);

  const toMinutes = (time: string) => {
    if (!time) return Number.MAX_SAFE_INTEGER;

    const [t, modifier] = time.split(" ");
    let [hours, minutes] = t.split(":").map(Number);

    if (modifier === "PM" && hours !== 12) hours += 12;
    if (modifier === "AM" && hours === 12) hours = 0;

    return hours * 60 + minutes;
  };

  const fetchData = async (showLoader = false) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const statsData = await getDashboardStats();

      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/doctor/appointments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      const allAppointments = data.success ? data.data : [];
      const today = new Date().toISOString().split("T")[0];

      const scheduleData = allAppointments.filter((item: any) => {
        const itemDate = new Date(item.date).toISOString().split("T")[0];
        return itemDate === today;
      }).sort((a: any, b: any) => {
        if (a.status === "ongoing" && b.status !== "ongoing") return -1;
        if (b.status === "ongoing" && a.status !== "ongoing") return 1;
        return toMinutes(a.time) - toMinutes(b.time);
      });

      const todaysAppointmentsCount = scheduleData.length;
      const completedCount = allAppointments.filter((item: any) => {
        const itemDate = new Date(item.date).toISOString().split("T")[0];
        return itemDate === today && (item.status === "completed" || item.status === "rejected");
      }).length;
      const queueCount = allAppointments.filter((item: any) => item.status === "pending").length;

      const reactiveStats = statsData.map((stat: any) => {
        if (stat.title === "Today's Appointments") {
          return { ...stat, value: String(todaysAppointmentsCount) };
        }
        if (stat.title === "Patients in Queue") {
          return { ...stat, value: String(queueCount) };
        }
        if (stat.title === "Completed Today") {
          return { ...stat, value: String(completedCount) };
        }
        return stat;
      });

      setStats(reactiveStats);
      setSchedule(scheduleData);

      const stored = localStorage.getItem("announcements");
      if (stored) {
        setReminders(JSON.parse(stored));
      }

    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchData(true);

    const interval = setInterval(() => {
      fetchData(false);
    }, 25000);

    return () => clearInterval(interval);
  }, []);

  const callNext = async () => {
    const token = localStorage.getItem("token");

    await fetch(`${API_BASE}/doctor/call-next`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    fetchData();
  };

  const completeCurrentPatient = async () => {
    const current = schedule.find((a: any) => a.status === "ongoing");

    if (!current) return;

    await updateAppointmentStatus(current._id, "completed");
    fetchData();
  };

  const getStatusIndicator = (status: string) => {
    if (status === 'approved') return <span className="inline-block w-2 h-2 bg-green-500 rounded-full"></span>;
    if (status === 'pending') return <span className="inline-block w-2 h-2 bg-yellow-500 rounded-full"></span>;
    if (status === 'rejected') return <span className="inline-block w-2 h-2 bg-red-500 rounded-full"></span>;
    return <span className="inline-block w-2 h-2 bg-primary rounded-full"></span>;
  };

  const currentPatientId = schedule.find((item: any) => item.status === "ongoing")?._id;

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  return (
    <>
      <div className="p-6 space-y-6 bg-background text-foreground min-h-screen">

        {/* HEADER */}
        <div className="flex justify-between items-center">

          <h1 className="text-2xl font-bold">Dashboard</h1>

          {/* RIGHT SIDE */}
          <div className="flex items-center gap-4 relative">

            {/* 🔔 SINGLE BELL */}
            <button
              onClick={() => setShowReminders(prev => !prev)}
              className="p-2 rounded-md hover:bg-accent"
            >
              <Bell className="w-5 h-5" />
            </button>

            {/* 🔽 DROPDOWN */}
            {showReminders && (
              <div className="absolute top-12 right-0 bg-card border border-border rounded-lg shadow-lg w-64 p-4 z-50">

                {reminders.length === 0 ? (
                  <p className="text-sm text-green-400 text-center">
                    No reminders for now
                  </p>
                ) : (
                  reminders.slice(0, 3).map((ann: any) => (
                    <div key={ann.id} className="mb-2 border-b pb-2">
                      <p className="font-semibold text-sm">{ann.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {ann.message}
                      </p>
                    </div>
                  ))
                )}

              </div>
            )}

            {/* THEME TOGGLE */}
            <div className="flex items-center bg-muted rounded-lg p-1">

              <button
                onClick={() => setTheme("light")}
                className={`p-2 rounded-md transition ${
                  theme === "light"
                    ? "bg-card shadow"
                    : "hover:bg-accent"
                }`}
              >
                <Sun className="w-4 h-4" />
              </button>

              <button
                onClick={() => setTheme("dark")}
                className={`p-2 rounded-md transition ${
                  theme === "dark"
                    ? "bg-card shadow"
                    : "hover:bg-accent"
                }`}
              >
                <Moon className="w-4 h-4" />
              </button>

              <button
                onClick={() => setTheme("default")}
                className={`p-2 rounded-md transition ${
                  theme === "default"
                    ? "bg-card shadow"
                    : "hover:bg-accent"
                }`}
              >
                <Monitor className="w-4 h-4" />
              </button>

            </div>

          </div>
        </div>

        {/* STATS */}
        {stats.length === 0 ? (
          <div className="w-full p-6 bg-card border border-border rounded-lg text-center">
            <p className="text-muted-foreground">Dashboard stats are currently not implemented on the server.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <StatCard key={stat.title} {...stat} iconName={stat.icon as any} />
            ))}
          </div>
        )}

        {/* MAIN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* SCHEDULE */}
          <Card className="bg-card text-card-foreground border-border">
            <CardHeader>
              <CardTitle>Today's Schedule</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {schedule.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center">No appointments for today</p>
              ) : schedule.map((item) => (
                <div
                  key={item._id}
                  className={`flex items-center space-x-4 p-3 rounded-lg transition-all duration-200 ${
                    item._id === currentPatientId
                      ? "bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 scale-[1.02] shadow-[0_0_0_1px_rgba(34,197,94,0.2),0_8px_24px_-12px_rgba(34,197,94,0.65)]"
                      : "bg-muted"
                  }`}
                >

                  <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shrink-0">
                    <span className="text-primary-foreground font-semibold text-sm">
                      {(item.bookedForName || item.patientId?.name || item.patient?.name || "Self").charAt(0)}
                    </span>
                  </div>

                  <div className="flex-1">
                    <p className="font-medium">
                      {item.bookedForName || item.patientId?.name || item.patient?.name || "Self"}
                      {item.status === "ongoing" && (
                        <span className="text-xs bg-red-500 text-white px-2 py-1 rounded-full ml-2">
                          Live
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">{item.type}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-medium">{item.time}</p>
                    {getStatusIndicator(item.status)}
                  </div>

                </div>
              ))}
            </CardContent>
          </Card>

          {/* QUICK ACTIONS */}
          <Card className="bg-card text-card-foreground border-border">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>

            <CardContent className="grid grid-cols-2 gap-4">

              <div className="flex gap-2 col-span-2">
                <Button onClick={callNext}>Call Next</Button>
                <Button variant="outline" onClick={completeCurrentPatient}>
                  Mark Completed
                </Button>
              </div>

              <Button variant="outline" className="h-24 flex flex-col items-center justify-center">
                <Search className="w-8 h-8 text-blue-500 mb-2"/>
                <p>Find Patient</p>
              </Button>

              <Button variant="outline" className="h-24 flex flex-col items-center justify-center">
                <Star className="w-8 h-8 text-purple-500 mb-2"/>
                <p>View Reviews</p>
              </Button>

            </CardContent>
          </Card>

        </div>

      </div>
    </>
  );
};

export default DashboardPage;