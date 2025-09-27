import StatCard from "@/components/shared/StatCard";
import PageTransition from "@/components/shared/PageTransition";
import { stats, schedule } from "@/data/mockData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Clock, FilePlus, Search, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const DashboardPage = () => {
  const navigate = useNavigate();

  const getStatusIndicator = (status: string) => {
    switch (status) {
      case 'ongoing':
        return <span className="inline-block w-2 h-2 bg-orange-500 rounded-full animate-pulse-dot"></span>;
      case 'completed':
        return <span className="inline-block w-2 h-2 bg-gray-400 rounded-full"></span>;
      default:
        return <span className="inline-block w-2 h-2 bg-blue-500 rounded-full"></span>;
    }
  };

  return (
    <PageTransition>
      <div className="p-6 space-y-6">
        {/* Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => (
            <StatCard key={stat.title} title={stat.title} value={stat.value} iconName={stat.icon as any} />
          ))}
        </div>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
              <div className="w-2 h-2 bg-green-500 rounded-full mt-2 shrink-0"></div>
              <div>
                <p className="text-sm font-medium text-green-800">Leave Request Approved</p>
                <p className="text-xs text-green-600">Your leave request for Sep 20-22 has been approved.</p>
                <p className="text-xs text-gray-500 mt-1">2 hours ago</p>
              </div>
            </div>
            <div className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 shrink-0"></div>
              <div>
                <p className="text-sm font-medium text-blue-800">System Update</p>
                <p className="text-xs text-blue-600">New prescription templates are now available.</p>
                <p className="text-xs text-gray-500 mt-1">1 day ago</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Today's Schedule */}
          <Card>
            <CardHeader><CardTitle>Today's Schedule</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {schedule.map((item) => (
                <div key={item.name} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-teal-600 rounded-full flex items-center justify-center shrink-0">
                    <span className="text-white font-semibold text-sm">{item.initials}</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-800">{item.name}</p>
                    <p className="text-sm text-gray-600">{item.type}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-700">{item.time}</p>
                    {getStatusIndicator(item.status)}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <Button variant="outline" className="h-24 flex flex-col items-center justify-center space-y-1 bg-teal-50 hover:bg-teal-100" onClick={() => navigate('/prescriptions')}>
                <FilePlus className="w-8 h-8 text-teal-600"/>
                <p className="text-sm font-medium text-teal-800">New Prescription</p>
              </Button>
              <Button variant="outline" className="h-24 flex flex-col items-center justify-center space-y-1 bg-orange-50 hover:bg-orange-100" onClick={() => navigate('/queue')}>
                <Clock className="w-8 h-8 text-orange-600"/>
                <p className="text-sm font-medium text-orange-800">View Queue</p>
              </Button>
              <Button variant="outline" className="h-24 flex flex-col items-center justify-center space-y-1 bg-blue-50 hover:bg-blue-100" onClick={() => navigate('/patients')}>
                <Search className="w-8 h-8 text-blue-600"/>
                <p className="text-sm font-medium text-blue-800">Find Patient</p>
              </Button>
              <Button variant="outline" className="h-24 flex flex-col items-center justify-center space-y-1 bg-purple-50 hover:bg-purple-100" onClick={() => navigate('/reviews')}>
                <Star className="w-8 h-8 text-purple-600"/>
                <p className="text-sm font-medium text-purple-800">View Reviews</p>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
};

export default DashboardPage;