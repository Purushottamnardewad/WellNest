import { useEffect, useState } from 'react';
import { X, Calendar, User, Phone, Mail, Activity, FileText } from 'lucide-react';
import { getAppointmentById } from '@/utils/api';
import { appointmentDay, formatDateTime, formatDay } from '@/utils/clinicTime';
import { personLabel } from '@/utils/people';
import { VisitNotesForm } from './VisitNotesForm';

interface AppointmentDetailsModalProps {
  appointmentId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function AppointmentDetailsModal({ appointmentId, isOpen, onClose }: AppointmentDetailsModalProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !appointmentId) return;

    let mounted = true;
    setLoading(true);
    setError(null);
    setData(null);

    getAppointmentById(appointmentId)
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Failed to load details');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [appointmentId, isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const renderBadge = (status: string) => {
    const s = status?.toLowerCase();
    let bg = 'bg-gray-100 text-gray-700';
    if (s === 'pending') bg = 'bg-yellow-100 text-yellow-700';
    if (s === 'approved') bg = 'bg-green-100 text-green-700';
    if (s === 'rejected' || s === 'cancelled') bg = 'bg-red-100 text-red-700';
    if (s === 'completed') bg = 'bg-blue-100 text-blue-700';
    if (s === 'ongoing') bg = 'bg-purple-100 text-purple-700';

    return (
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${bg}`}>
        {status}
      </span>
    );
  };

  const getVal = (val: any) => val || <span className="text-muted-foreground italic">Not provided</span>;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      {/* Click outside to close */}
      <div className="absolute inset-0" onClick={onClose}></div>

      <div className="relative bg-card text-card-foreground w-full max-w-2xl max-h-[90vh] rounded-xl shadow-lg flex flex-col border border-border animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-xl font-semibold">Appointment Details</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-muted text-muted-foreground transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-8">
          
          {loading ? (
            <div className="space-y-6">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-muted rounded w-1/4"></div>
                <div className="h-20 bg-muted rounded w-full"></div>
              </div>
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-muted rounded w-1/4"></div>
                <div className="h-20 bg-muted rounded w-full"></div>
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-8 text-destructive flex flex-col items-center">
              <div className="bg-destructive/10 p-3 rounded-full mb-3">
                <X className="w-6 h-6" />
              </div>
              <p className="font-medium">{error}</p>
            </div>
          ) : data ? (
            <>
              {/* Appointment Information */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Appointment Information
                </h3>
                <div className="bg-muted/30 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Appointment ID</p>
                    <p className="text-sm font-medium font-mono">{data.appointmentId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Status</p>
                    <div>{renderBadge(data.status)}</div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Date</p>
                    <p className="text-sm font-medium">
                      {formatDay(appointmentDay(data))}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Time</p>
                    <p className="text-sm font-medium">{getVal(data.time)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Type</p>
                    <p className="text-sm font-medium capitalize">{getVal(data.appointmentType)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Created On</p>
                    <p className="text-sm font-medium">
                      {formatDateTime(data.createdAt)}
                    </p>
                  </div>
                </div>
              </section>

              {/* Patient Information */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Patient Information
                </h3>
                <div className="bg-muted/30 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground mb-1">Patient Name</p>
                    <p className="text-sm font-medium">
                      {data.patient ? personLabel(data.patient) : 'Not available'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Age</p>
                    <p className="text-sm font-medium">{getVal(data.patient?.age)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Gender</p>
                    <p className="text-sm font-medium capitalize">{getVal(data.patient?.gender)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Blood group</p>
                    <p className="text-sm font-medium">{getVal(data.patient?.bloodGroup)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Allergies</p>
                    <p className="text-sm font-medium">{getVal(data.patient?.allergies)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Phone</p>
                    <p className="text-sm font-medium flex items-center gap-1">
                      {data.patient?.phone ? (
                        <>
                          <Phone className="w-3 h-3 text-muted-foreground" />
                          {data.patient.phone}
                        </>
                      ) : <span className="text-muted-foreground italic">Not provided</span>}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Email</p>
                    <p className="text-sm font-medium flex items-center gap-1">
                      {data.patient?.email ? (
                        <>
                          <Mail className="w-3 h-3 text-muted-foreground" />
                          {data.patient.email}
                        </>
                      ) : <span className="text-muted-foreground italic">Not provided</span>}
                    </p>
                  </div>
                </div>
              </section>

              {!data.patient?.patientId && (
                <p className="text-sm text-muted-foreground">
                  Contact and health details appear once you approve the appointment.
                </p>
              )}

              {/* Medical Information */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Medical Information
                </h3>
                <div className="space-y-4">
                  <div className="bg-muted/30 rounded-lg p-4">
                    <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                      <FileText className="w-3 h-3" /> Reason for Visit
                    </p>
                    <p className="text-sm font-medium whitespace-pre-wrap">{getVal(data.reason)}</p>
                  </div>
                  
                </div>
              </section>

              {['ongoing', 'completed'].includes(data.status) && (
                <section>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Visit Notes
                  </h3>
                  <VisitNotesForm key={data.appointmentId} appointmentId={data.appointmentId} initial={data} />
                </section>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
