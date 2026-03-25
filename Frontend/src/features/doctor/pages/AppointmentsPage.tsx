import { useEffect, useState } from 'react';
import PageTransition from '@/components/shared/PageTransition';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { getAppointments } from '@/utils/api';
import { Loader2, Video, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

const AppointmentsPage = () => {
  const [appointments, setAppointments] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      const data = await getAppointments();
      setAppointments(data);
      setLoading(false);
    };
    fetchAppointments();
  }, []);

  const AppointmentCard = ({ appointment }: { appointment: any }) => (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="border border-border bg-card rounded-lg p-4 hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between">

        {/* LEFT */}
        <div className="flex items-center space-x-4">

          <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
            <span className="text-primary-foreground font-semibold">
              {appointment.patient.initials}
            </span>
          </div>

          <div>
            <p className="font-semibold text-foreground">
              {appointment.patient.name}
            </p>
            <p className="text-sm text-muted-foreground">
              {appointment.type} • {appointment.time}
            </p>
          </div>

        </div>

        {/* RIGHT */}
        <div className="flex space-x-2">

          <Button variant="outline" size="sm">
            <FileText className="w-4 h-4 mr-2" />
            Details
          </Button>

          <Button size="sm">
            <Video className="w-4 h-4 mr-2" />
            Start Call
          </Button>

        </div>

      </div>
    </motion.div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="p-6 bg-background text-foreground min-h-screen">

        <Card className="bg-card text-card-foreground border-border">

          <CardHeader>
            <CardTitle>Manage Appointments</CardTitle>
          </CardHeader>

          <CardContent>

            <Tabs defaultValue="upcoming">

              <TabsList className="grid w-full grid-cols-3 bg-muted">

                <TabsTrigger value="upcoming">
                  Upcoming ({appointments.upcoming.length})
                </TabsTrigger>

                <TabsTrigger value="ongoing">
                  Ongoing ({appointments.ongoing.length})
                </TabsTrigger>

                <TabsTrigger value="completed">
                  Completed ({appointments.completed.length})
                </TabsTrigger>

              </TabsList>

              <TabsContent value="upcoming" className="mt-4 space-y-4">
                {appointments.upcoming.map((apt: any) => (
                  <AppointmentCard key={apt.id} appointment={apt} />
                ))}
              </TabsContent>

              <TabsContent value="ongoing" className="mt-4 space-y-4">
                {appointments.ongoing.map((apt: any) => (
                  <AppointmentCard key={apt.id} appointment={apt} />
                ))}
              </TabsContent>

              <TabsContent value="completed" className="mt-4 space-y-4">
                {appointments.completed.map((apt: any) => (
                  <AppointmentCard key={apt.id} appointment={apt} />
                ))}
              </TabsContent>

            </Tabs>

          </CardContent>

        </Card>

      </div>
    </PageTransition>
  );
};

export default AppointmentsPage;