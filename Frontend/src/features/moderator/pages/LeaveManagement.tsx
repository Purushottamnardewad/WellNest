import React, { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getLeaveRequests, updateLeaveStatus, API_BASE } from '@/utils/api';
import { Loader2, Clock, CheckCircle, XCircle } from "lucide-react";
import { io, Socket } from 'socket.io-client';

const LeaveManagement = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; leaveId: string | null }>({ open: false, leaveId: null });
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    const newSocket = io(API_BASE.replace('/api', ''));
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log("Socket connected for moderator");
    });

    newSocket.on('leave:new', (newLeave) => {
      console.log("New leave request received via socket:", newLeave);
      setRequests(prev => [newLeave, ...prev]);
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
    const fetchRequests = async () => {
      try {
        setLoading(true);
        console.log("Fetching leave requests...");
        const data = await getLeaveRequests();
        console.log("Leave requests fetched:", data);
        setRequests(data);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching leave requests:", error);
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  const handleApprove = async (leaveId: string) => {
    try {
      console.log("Approving leave:", leaveId);
      const updatedLeave = await updateLeaveStatus(leaveId, { status: 'Approved' });
      console.log("Leave approved:", updatedLeave);
      setRequests(prev => prev.map(req => req._id === leaveId ? updatedLeave : req));
    } catch (error) {
      console.error('Error approving leave:', error);
    }
  };

  const handleReject = async () => {
    if (!rejectDialog.leaveId) return;
    try {
      console.log("Rejecting leave:", rejectDialog.leaveId);
      const updatedLeave = await updateLeaveStatus(rejectDialog.leaveId, { status: 'Rejected', rejectionReason });
      console.log("Leave rejected:", updatedLeave);
      setRequests(prev => prev.map(req => req._id === rejectDialog.leaveId ? updatedLeave : req));
      setRejectDialog({ open: false, leaveId: null });
      setRejectionReason('');
    } catch (error) {
      console.error('Error rejecting leave:', error);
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
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Leave Management</h1>

      <Card>
        <CardHeader>
          <CardTitle>Leave Requests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {requests.map(req => {
            const bg =
              req.status === 'Approved'
                ? 'bg-green-500/10'
                : req.status === 'Pending'
                ? 'bg-yellow-500/10'
                : 'bg-red-500/10';

            return (
              <div
                key={req._id}
                className={`p-4 border border-border rounded-lg ${bg}`}
              >
                <StatusIndicator status={req.status} />

                <p className="text-sm text-muted-foreground mt-1">
                  Dates: {req.startDate} to {req.endDate}
                </p>
                <p className="text-sm text-muted-foreground">
                  Reason: {req.reason}
                </p>
                {req.status === 'Rejected' && req.rejectionReason && (
                  <p className="text-sm text-red-600">
                    Rejection Reason: {req.rejectionReason}
                  </p>
                )}

                {req.status === 'Pending' && (
                  <div className="flex space-x-2 mt-2">
                    <Button onClick={() => handleApprove(req._id)} size="sm">
                      Approve
                    </Button>
                    <Button
                      onClick={() => setRejectDialog({ open: true, leaveId: req._id })}
                      variant="destructive"
                      size="sm"
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Dialog open={rejectDialog.open} onOpenChange={(open) => setRejectDialog({ open, leaveId: rejectDialog.leaveId })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Rejection Reason</Label>
              <Textarea
                placeholder="Please provide a reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                required
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setRejectDialog({ open: false, leaveId: null })}>
                Cancel
              </Button>
              <Button onClick={handleReject} disabled={!rejectionReason.trim()}>
                Reject
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LeaveManagement;