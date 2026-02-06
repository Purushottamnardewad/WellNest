import React, { useEffect, useState } from 'react';
import PageTransition from "@/components/shared/PageTransition";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getLeaveRequests, submitLeaveRequest } from '@/utils/api';
import { Loader2, Plus, Clock, CheckCircle, XCircle, Info } from "lucide-react";

const LeavePage = () => {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const fetchRequests = async () => {
      setLoading(true);
      const data = await getLeaveRequests();
      setRequests(data);
      setLoading(false);
    };
    fetchRequests();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await submitLeaveRequest({ startDate: '2025-11-01', endDate: '2025-11-03', reason: 'Personal' });
    const data = await getLeaveRequests(); // Refetch
    setRequests(data);
    setIsSubmitting(false);
    setOpen(false);
  };
  
  const StatusIndicator = ({ status }: { status: string }) => {
    if (status === 'Approved') return <div className="flex items-center space-x-2"><CheckCircle className="w-4 h-4 text-green-600" /><span className="text-sm font-medium text-green-800">Approved</span></div>;
    if (status === 'Pending') return <div className="flex items-center space-x-2"><Clock className="w-4 h-4 text-yellow-600" /><span className="text-sm font-medium text-yellow-800">Pending</span></div>;
    return <div className="flex items-center space-x-2"><XCircle className="w-4 h-4 text-red-600" /><span className="text-sm font-medium text-red-800">Rejected</span></div>;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }
  
  return (
    <PageTransition>
      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div><CardTitle>My Leave Requests</CardTitle><CardDescription>Apply for and track your leave.</CardDescription></div>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild><Button><Plus className="w-4 h-4 mr-2" />New Request</Button></DialogTrigger>
                <DialogContent>
                    <DialogHeader><DialogTitle>Apply for Leave</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div><Label>Start Date</Label><Input type="date" /></div>
                            <div><Label>End Date</Label><Input type="date" /></div>
                        </div>
                        <div><Label>Reason</Label><Textarea placeholder="Please provide a reason..." /></div>
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-yellow-800 flex items-start space-x-2">
                           <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                           <p className="text-xs">Your request will be sent to the moderator. Patient bookings will be blocked on approved dates.</p>
                        </div>
                        <div className="flex justify-end"><Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Submit</Button></div>
                    </form>
                </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="space-y-4">
            {requests.map(req => (
              <div key={req.id} className={`p-4 border rounded-lg ${req.status === 'Approved' ? 'bg-green-50' : req.status === 'Pending' ? 'bg-yellow-50' : 'bg-red-50'}`}>
                <StatusIndicator status={req.status} />
                <p className="text-sm text-gray-700 mt-1">Dates: {req.startDate} to {req.endDate}</p>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
            <CardHeader><CardTitle>Leave Calendar</CardTitle></CardHeader>
            <CardContent className="flex flex-col items-center"><Calendar mode="single" selected={date} onSelect={setDate} className="rounded-md" /></CardContent>
        </Card>
      </div>
    </PageTransition>
  );
};

export default LeavePage;
