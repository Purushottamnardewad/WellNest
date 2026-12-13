import { formatMoney } from '@/utils/money';

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';

// ✅ PRESCRIPTIONS (REAL API)
export const getPrescriptions = async (patientId?: string) => {
  const token = localStorage.getItem("token");

  const url = new URL(`${API_BASE}/prescriptions`);
  if (patientId) url.searchParams.append('patientId', patientId);

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) throw new Error('Failed to fetch prescriptions');

  const body = await res.json();
  return body.data || [];
};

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

export const createPrescription = async (data: any) => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/prescriptions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const body = await res.json();
  if (!res.ok) throw new Error(body.message || 'Failed to create prescription');

  return body.data;
};

// ✅ PATIENTS (REAL API)
export const getPatients = async () => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/doctor/patients`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) throw new Error('Failed to fetch patients');

  const body = await res.json();
  return body.data || [];
};

// ✅ BILLS (REAL API)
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

// ✅ PATIENT DETAILS (REAL API)
export const getPatientDetails = async (patientId: string) => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/patients/${patientId}`, {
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
    console.warn("Failed to fetch patient details", error);
    return null;
  }
};

// ✅ DOCTOR PROFILE (REAL API)
export const getDoctorProfile = async () => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/profile`, {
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
    console.warn("Failed to fetch doctor profile", error);
    return null;
  }
};

// ✅ UPDATE DOCTOR PROFILE (REAL API)
export const updateDoctorProfile = async (profileData: any) => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profileData),
    });

    if (!res.ok) {
      console.warn("Failed to update doctor profile");
      return null;
    }

    const data = await res.json();
    return data?.data || null;
  } catch (error) {
    console.warn("Failed to update doctor profile", error);
    return null;
  }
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

// ✅ REVIEWS (REAL API)
export const getReviews = async () => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/reviews`, {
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
    console.warn("Failed to fetch reviews", error);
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