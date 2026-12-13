import { formatMoney } from '@/utils/money';
import type { PatientOfDoctor, Person } from '@/utils/people';

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';

/** Calls the API as the logged-in user. Throws with the server's own message. */
const request = async <T>(path: string, method = 'GET', body?: unknown): Promise<T> => {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await res.json().catch(() => null);
  if (!res.ok) throw new Error(payload?.message || 'Something went wrong. Please try again.');
  return payload?.data;
};

// ✅ PRESCRIPTIONS (REAL API)
export interface Prescription {
  id: string;
  patientName: string;
  familyMemberId: string | null;
  doctorName: string;
  medications: {
    name: string;
    dosage: string;
    duration: string;
    instructions: string;
    remindersEnabled?: boolean;
  }[];
  notes: string;
  createdAt: string;
  /** Last day of the longest course (YYYY-MM-DD), or null if unknown. */
  activeUntil: string | null;
}

export const getPrescriptions = () => request<Prescription[]>('/prescriptions');

export const getPrescriptionPdf = async (id: string, mode: 'view' | 'download') => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/prescriptions/${mode}/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) throw new Error(`Failed to ${mode} prescription PDF`);

  return res.blob();
};

export const createPrescription = (data: object) => request<Prescription>('/prescriptions', 'POST', data);

// ✅ BILLS (REAL API)
export const getPatientBills = () =>
  request<{ id: string; status: string; amount: number; patientName: string }[]>('/patient/bills');

export const getBills = async () => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/billing`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(errorBody || "Failed to fetch bills");
  }

  const payload = await res.json();
  return payload?.data ?? [];
};

export const createBill = async (billData: any) => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/billing`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(billData),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => null);
    throw new Error(errorBody?.message || "Failed to create bill");
  }

  const payload = await res.json();
  return payload?.data;
};

// APPOINTMENTS
export interface DaySlots {
  onLeave: boolean;
  slots: { time: string; available: boolean }[];
}

export const getSlots = (doctorId: string, date: string) =>
  request<DaySlots>(`/appointments/slots?${new URLSearchParams({ doctorId, date })}`);

export const bookAppointment = (data: Record<string, unknown>) =>
  request<any>('/appointments', 'POST', data);

export const cancelAppointment = (id: string) =>
  request<any>(`/appointments/${id}/cancel`, 'PATCH');

export const rescheduleAppointment = (id: string, slot: { date: string; time: string }) =>
  request<any>(`/appointments/${id}/reschedule`, 'PATCH', slot);

export const updateAppointmentStatus = (id: string, status: string) =>
  request<any>(`/appointments/${id}/status`, 'PATCH', { status });

export const getAppointmentById = (id: string) => request<any>(`/appointments/${id}`);

export const saveVisitNotes = (id: string, notes: { diagnosis: string; visitNotes: string }) =>
  request<{ diagnosis: string; visitNotes: string }>(`/appointments/${id}/notes`, 'PUT', notes);

export interface Doctor {
  _id: string;
  name: string;
  specialty?: string;
  qualifications?: string | null;
  experienceYears?: number | null;
  consultationFee?: number | null;
  bio?: string | null;
  rating: { average: number; total: number };
}

export const getDoctors = () => request<Doctor[]>('/doctor/all');

/** Everyone the logged-in doctor treats, family members included. */
export const getPatients = () => request<PatientOfDoctor[]>('/doctor/patients');

// PROFILE
export const getProfile = () => request<any>('/profile');
export const updateProfile = (details: object) => request<any>('/profile', 'PUT', details);

// FAMILY
export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  phone?: string | null;
  dateOfBirth?: string | null;
  age: number | null;
  gender?: string | null;
  bloodGroup?: string | null;
  allergies?: string | null;
}

export const getFamily = () => request<FamilyMember[]>('/family');
export const saveFamilyMember = (details: object, id?: string) =>
  id
    ? request<FamilyMember>(`/family/${id}`, 'PUT', details)
    : request<FamilyMember>('/family', 'POST', details);
export const removeFamilyMember = (id: string) => request<void>(`/family/${id}`, 'DELETE');

// MEDICAL RECORDS
type PersonRef = Pick<Person, 'patientId' | 'familyMemberId'>;

export interface MedicalDocument {
  id: string;
  name: string;
  contentType: string;
  size: number;
  uploaderName: string;
  canDelete: boolean;
  createdAt: string;
}

export interface MedicalRecords {
  person: Person;
  visits: {
    id: string;
    date: string;
    time: string;
    doctorName: string;
    specialty?: string;
    reason?: string;
    diagnosis: string | null;
    visitNotes: string | null;
  }[];
  prescriptions: {
    id: string;
    createdAt: string;
    doctorName: string;
    medications: { name: string; dosage: string; duration: string }[];
  }[];
  documents: MedicalDocument[];
}

const personQuery = ({ patientId, familyMemberId }: PersonRef, extra: Record<string, string> = {}) =>
  new URLSearchParams({ patientId, ...(familyMemberId ? { familyMemberId } : {}), ...extra });

export const getRecords = (person: PersonRef) =>
  request<MedicalRecords>(`/records?${personQuery(person)}`);

/** Sends the file itself as the request body. */
export const uploadDocument = async (person: PersonRef, file: File) => {
  const res = await fetch(`${API_BASE}/records/documents?${personQuery(person, { name: file.name })}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      'Content-Type': file.type,
    },
    body: file,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || 'Upload failed');
  }
};

export const saveFile = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

export const downloadDocument = async ({ id, name }: MedicalDocument) => {
  const res = await fetch(`${API_BASE}/records/documents/${id}/file`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  });
  if (!res.ok) throw new Error('Download failed');
  saveFile(await res.blob(), name);
};

export const deleteDocument = (id: string) => request<void>(`/records/documents/${id}`, 'DELETE');

// REVIEWS
export interface DoctorReviews {
  average: number;
  total: number;
  breakdown: { stars: number; count: number }[];
  comments: { id: string; patientName: string; rating: number; comment: string; date: string }[];
}

export const getReviews = () => request<DoctorReviews>('/doctor/reviews');
export const submitReview = (review: { appointmentId: string; rating: number; comment: string }) =>
  request<{ rating: number }>('/reviews', 'POST', review);

// QUEUES
export interface QueuePlace {
  appointmentId: string;
  doctorName: string;
  specialty?: string;
  bookedForName?: string;
  time: string;
  isLive: boolean;
  position: number;
  total: number;
}

export interface QueueEntry {
  id: string;
  patient: { id: string | null; name: string; initials: string };
  type: string;
  time: string;
  status: 'approved' | 'ongoing';
  position: number;
}

/** The patient's own place in each doctor's queue today. */
export const getMyQueues = async () =>
  (await request<{ queues: QueuePlace[] }>('/patient/queue')).queues;

/** Everyone waiting for the logged-in doctor today. */
export const getPatientQueue = () => request<QueueEntry[]>('/doctor/queue');

export const callNextPatient = () =>
  request<{ completedAppointmentId: string | null; nextAppointmentId: string | null }>(
    '/doctor/call-next',
    'POST'
  );

// ✅ DASHBOARD STATS (REAL API)
export const getDashboardStats = async () => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/stats`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      console.warn("Failed to fetch dashboard stats, returning empty array");
      return [];
    }

    const payload = await res.json();
    const data = payload?.data;
    
    if (!data) return [];

    return [
      { title: "Today's Appointments", value: data.todayAppointments?.toString() || "0", icon: "Calendar" },
      { title: "Patients in Queue", value: data.patientsInQueue?.toString() || "0", icon: "Users" },
      { title: "Completed Today", value: data.completedToday?.toString() || "0", icon: "CheckCircle" },
      { title: "Today's Earnings", value: formatMoney(data.todayEarnings), icon: "IndianRupee" },
    ];
  } catch (error) {
    console.warn("Dashboard stats not available", error);
    return [];
  }
};

// ✅ LEAVE REQUESTS (REAL API)
export const getLeaveRequests = async () => {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE}/leave`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    throw new Error('Failed to fetch leave requests');
  }
  const body = await res.json();
  return body.data || [];
};

export const submitLeaveRequest = async (data: { startDate: string; endDate: string; reason: string }) => {
  const token = localStorage.getItem('token');
  
  
  const res = await fetch(`${API_BASE}/leave`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  
  
  const body = await res.json();
  
  if (!res.ok) {
    throw new Error(body.message || `Failed to submit leave request (${res.status})`);
  }
  
  return body.data;
};

export const updateLeaveStatus = async (id: string, data: { status: string; rejectionReason?: string }) => {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE}/leave/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.message || 'Failed to update leave status');
  }
  return body.data;
};

// DOCTOR APPROVALS (moderator)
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

export const getDoctorsForApproval = async (status: ApprovalStatus): Promise<DoctorForApproval[]> => {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE}/moderator/doctors?status=${status}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.message || 'Failed to load doctors');
  return body.data || [];
};

export const setDoctorApproval = async (id: string, status: 'approved' | 'rejected') => {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE}/moderator/doctors/${id}/approval`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.message || 'Failed to update doctor');
  return body.data;
};

// ✅ EARNINGS DATA (REAL API)
export const getEarningsData = async () => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/earnings`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    return data?.data || null;
  } catch (error) {
    console.warn("Failed to fetch earnings data", error);
    return null;
  }
};

// ✅ PAYMENTS (REAL API)
export const createPaymentOrder = async (billId: string) => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/payments/create-order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ billId }),
  });
  const body = await res.json();
  if (!res.ok || !body.success) {
    throw new Error(body.message || "Failed to create payment order");
  }
  return body.data;
};

export const verifyPayment = async (verifyData: any) => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/payments/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(verifyData),
  });
  const body = await res.json();
  if (!res.ok || !body.success) {
    throw new Error(body.message || "Payment verification failed");
  }
  return body.data;
};