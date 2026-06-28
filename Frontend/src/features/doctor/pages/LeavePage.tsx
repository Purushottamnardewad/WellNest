import React, { useEffect, useState } from 'react';
import PageTransition from "@/components/shared/PageTransition";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getLeaveRequests, submitLeaveRequest, API_BASE } from '@/utils/api';
import { Loader2, Plus, Clock, CheckCircle, XCircle, Info } from "lucide-react";
import { useAuth } from '@/context/AuthContext';
import { io, Socket } from 'socket.io-client';

const LeavePage = () => {
  const { user } = useAuth();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [open, setOpen] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);

  // Form state
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const newSocket = io(API_BASE.replace('/api', ''));
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log("Socket connected for doctor");
    });

    newSocket.on('leave:update', (updatedLeave) => {
      console.log("Leave status updated via socket:", updatedLeave);
      setRequests(prev => prev.map(req => req._id === updatedLeave._id ? updatedLeave : req));
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  useEffect(() => {
    console.log("Requests state updated:", requests);
  }, [requests]);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        setLoading(true);
        console.log("Fetching initial leave requests...");
        const data = await getLeaveRequests();
        console.log("Leave requests fetched:", data);
        setRequests(data || []);
      } catch (error) {
        console.error("Error fetching leave requests:", error);
        setRequests([]);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const doctorId = user?.id;
    const token = localStorage.getItem('token');
    
    console.log("=== LEAVE REQUEST DEBUG ===");
    console.log("User from context:", user);
    console.log("Doctor ID:", doctorId);
    console.log("Token in localStorage:", token ? `${token.substring(0, 20)}...` : 'NOT FOUND');
    console.log("User role:", user?.role);
    
    if (!token) {
      console.error('Token not found in localStorage');
      setError('Authentication token not found. Please log in again.');
      setTimeout(() => setError(''), 3000);
      return;
    }

    if (!doctorId) {
      console.error('Doctor ID not found in user context');
      setError('User ID not found');
      setTimeout(() => setError(''), 3000);
      return;
    }

    if (!startDate || !endDate || !reason) {
      console.error('All fields are required');
      setError('Please fill in all fields');
      setTimeout(() => setError(''), 3000);
      return;
    }

    setIsSubmitting(true);

    const payload = {
      doctorId,
      doctorName: user?.name || 'Unknown',
      startDate,
      endDate,
      reason
    };

    console.log("Submitting leave request:", payload);

    try {
      const leaveData = await submitLeaveRequest(payload);
      console.log("Leave submitted successfully:", leaveData);
      console.log("Leave data structure:", JSON.stringify(leaveData, null, 2));

      // Update UI immediately with the returned data
      console.log("Updating requests state with new leave:", leaveData);
      setRequests(prev => {
        const updated = [leaveData, ...prev];
        console.log("Updated requests list:", updated);
        return updated;
      });

      console.log("Clearing form and closing dialog");
      setIsSubmitting(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      
      setOpen(false);
      setStartDate('');
      setEndDate('');
      setReason('');
    } catch (error: any) {
      console.error('Error submitting leave request:', error);
      console.error('Error details:', error.message);
      setError(error.message || 'Failed to submit leave request');
      setTimeout(() => setError(''), 3000);
      setIsSubmitting(false);
    }
  };

  const StatusIndicator = ({ status }: { status: string }) => {
    if (status === 'Approved')
      return (
        <div className="flex items-center space-x-2 text-green-500">
          <CheckCircle className="w-4 h-4" />
          <span className="text-sm font-medium">Approved</span>
        </div>
      );

    if (status === 'Pending')
      return (
        <div className="flex items-center space-x-2 text-yellow-500">
          <Clock className="w-4 h-4" />
          <span className="text-sm font-medium">Pending</span>
        </div>
      );

    return (
      <div className="flex items-center space-x-2 text-red-500">
        <XCircle className="w-4 h-4" />
        <span className="text-sm font-medium">Rejected</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <PageTransition>
      {/* Success Notification */}
      {success && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: '#16a34a',
            color: 'white',
            padding: '14px 20px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            zIndex: 9999,
            fontWeight: 500,
            animation: 'slideIn 0.3s ease-out',
          }}
        >
          <span style={{ fontSize: '20px' }}>✓</span>
          <span>Leave request submitted</span>
        </div>
      )}

      {/* Error Notification */}
      {error && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: '#dc2626',
            color: 'white',
            padding: '14px 20px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            zIndex: 9999,
            fontWeight: 500,
            animation: 'slideIn 0.3s ease-out',
          }}
        >
          <span style={{ fontSize: '20px' }}>✕</span>
          <span>{error}</span>
        </div>
      )}

      <style>
        {`
          @keyframes slideIn {
            from {
              transform: translateX(400px);
              opacity: 0;
            }
            to {
              transform: translateX(0);
              opacity: 1;
            }
          }
        `}
      </style>
      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 bg-background text-foreground min-h-screen">

        {/* LEFT */}
        <Card className="bg-card text-card-foreground border-border">

          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>My Leave Requests</CardTitle>
              <CardDescription>
                Apply for and track your leave.
              </CardDescription>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  New Request
                </Button>
              </DialogTrigger>

              <DialogContent className="bg-card text-card-foreground">

                <DialogHeader>
                  <DialogTitle>Apply for Leave</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Start Date</Label>
                      <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
                    </div>
                    <div>
                      <Label>End Date</Label>
                      <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
                    </div>
                  </div>

                  <div>
                    <Label>Reason</Label>
                    <Textarea placeholder="Please provide a reason..." value={reason} onChange={(e) => setReason(e.target.value)} required />
                  </div>

                  {/* ALERT */}
                  <div className="bg-muted border border-border rounded-lg p-3 flex items-start space-x-2">
                    <Info className="w-4 h-4 mt-0.5 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      Your request will be sent to the moderator. Patient bookings will be blocked on approved dates.
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting && (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      )}
                      Submit
                    </Button>
                  </div>

                </form>
              </DialogContent>
            </Dialog>

          </CardHeader>

          <CardContent className="space-y-4">

            {requests.length === 0 ? (
              <p className="text-sm text-muted-foreground">No leave requests yet.</p>
            ) : (
              requests.map(req => {
                const bg =
                  req.status === 'Approved'
                    ? 'bg-green-500/10'
                    : req.status === 'Pending'
                    ? 'bg-yellow-500/10'
                    : 'bg-red-500/10';

                return (
                  <div
                    key={req._id || req.id}
                    className={`p-4 border border-border rounded-lg ${bg}`}
                  >
                    <StatusIndicator status={req.status} />

                    <p className="text-sm text-muted-foreground mt-1">
                      Dates: {req.startDate} to {req.endDate}
                    </p>
                    {req.status === 'Rejected' && req.rejectionReason && (
                      <p className="text-sm text-red-600 mt-1">
                        Reason: {req.rejectionReason}
                      </p>
                    )}
                  </div>
                );
              })
            )}

          </CardContent>

        </Card>

        {/* RIGHT */}
        <Card className="bg-card text-card-foreground border-border">
          <CardHeader>
            <CardTitle>Leave Calendar</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col items-center">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              className="rounded-md border border-border"
            />
          </CardContent>
        </Card>

      </div>
    </PageTransition>
  );
};

export default LeavePage;