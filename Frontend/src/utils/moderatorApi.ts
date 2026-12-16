import { request } from '@/utils/api';

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

type Filters = Record<string, string | number | undefined>;

const list = <T>(path: string, filters: Filters) => {
  const set = Object.entries(filters).filter(([, value]) => value !== undefined && value !== '');
  return request<T>(`/moderator/${path}?${new URLSearchParams(set.map(([key, value]) => [key, String(value)]))}`);
};

// OVERVIEW
export interface DayValue {
  day: string;
  value: number;
}

export interface Report {
  from: string;
  to: string;
  people: { patients: number; doctors: number };
  waiting: { doctors: number; leaves: number };
  appointments: { total: number; byDay: DayValue[]; byStatus: { status: AppointmentStatus; count: number }[] };
  revenue: { total: number; byDay: DayValue[] };
  unpaid: { amount: number; count: number };
  topDoctors: { id: string; name: string; completed: number; rating: { average: number; total: number } }[];
  reviews: { id: string; patientName: string; doctorName: string; rating: number; comment: string; date: string }[];
}

export const getReport = (days: number) => list<Report>('reports', { days });

// DOCTOR APPROVALS
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface DoctorForApproval {
  _id: string;
  name: string;
  email: string;
  specialty?: string;
  licenseNumber?: string;
  approvalStatus: ApprovalStatus;
  createdAt?: string;
}

export const getDoctorsForApproval = (status: ApprovalStatus) => list<DoctorForApproval[]>('doctors', { status });
export const setDoctorApproval = (id: string, status: 'approved' | 'rejected') =>
  request<DoctorForApproval>(`/moderator/doctors/${id}/approval`, 'PATCH', { status });

// USERS
export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'patient' | 'doctor';
  specialty: string | null;
  status: 'active' | 'pending' | 'rejected' | 'suspended';
  createdAt?: string;
}

export const getUsers = (filters: Filters) => list<Page<ManagedUser>>('users', filters);
export const setUserActive = (id: string, isActive: boolean) =>
  request<ManagedUser & { upcomingAppointments: number }>(`/moderator/users/${id}/status`, 'PATCH', { isActive });
export const deleteUser = (id: string) =>
  request<{ cancelledAppointments: number }>(`/moderator/users/${id}`, 'DELETE');

// APPOINTMENTS
export type AppointmentStatus = 'pending' | 'approved' | 'ongoing' | 'completed' | 'rejected' | 'cancelled';

export interface ManagedAppointment {
  id: string;
  patientName: string;
  accountName: string | null;
  accountEmail: string | null;
  doctorName: string;
  specialty?: string;
  type: string;
  date: string;
  time: string;
  status: AppointmentStatus;
  cancelReason?: string;
}

export const getAppointments = (filters: Filters) => list<Page<ManagedAppointment>>('appointments', filters);
export const cancelAppointment = (id: string, reason: string) =>
  request<void>(`/moderator/appointments/${id}/cancel`, 'PATCH', { reason });

// BILLING
export interface ManagedBill {
  _id: string;
  patientName: string;
  doctorName: string;
  totalAmount: number;
  status: 'paid' | 'unpaid';
  paymentId?: string;
  paidAt?: string;
  createdAt: string;
}

interface BillTotal {
  amount: number;
  count: number;
}

export const getBills = (filters: Filters) =>
  list<Page<ManagedBill> & { totals: { paid: BillTotal; unpaid: BillTotal } }>('bills', filters);

// ANNOUNCEMENTS
export type Audience = 'all' | 'doctors' | 'patients';

export interface Announcement {
  _id: string;
  title: string;
  message: string;
  audience: Audience;
  postedByName: string;
  recipients: number;
  createdAt: string;
  updatedAt: string;
}

export const getAnnouncements = (filters: Filters) => list<Page<Announcement>>('announcements', filters);
export const postAnnouncement = (details: { title: string; message: string; audience: Audience }) =>
  request<Announcement>('/moderator/announcements', 'POST', details);
export const editAnnouncement = (id: string, details: { title: string; message: string }) =>
  request<Announcement>(`/moderator/announcements/${id}`, 'PUT', details);
export const deleteAnnouncement = (id: string) => request<void>(`/moderator/announcements/${id}`, 'DELETE');

// ACTIVITY LOG
export interface Activity {
  _id: string;
  moderatorName: string;
  action: string;
  details: string;
  createdAt: string;
}

export const getActivity = (filters: Filters) =>
  list<Page<Activity> & { moderators: { id: string; name: string }[] }>('activity', filters);
