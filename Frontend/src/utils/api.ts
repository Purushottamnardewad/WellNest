<<<<<<< HEAD
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

const mockPatients = [
    { id: 'pat-001', name: 'Jonathan Amral', initials: 'JA', age: 23, gender: 'Male', condition: 'Hypertension', lastVisit: '2025-09-24', avatarColor: 'bg-blue-600' },
    { id: 'pat-002', name: 'Smriti Mandhana', initials: 'SM', age: 29, gender: 'Female', condition: 'Diabetes Type 2', lastVisit: '2025-09-19', avatarColor: 'bg-pink-600' },
    { id: 'pat-003', name: 'Virat Kohli', initials: 'VK', age: 36, gender: 'Male', condition: 'Arthritis', lastVisit: '2025-09-23', avatarColor: 'bg-green-600' },
    { id: 'pat-004', name: 'Brock Lesnar', initials: 'BL', age: 48, gender: 'Male', condition: 'Migraines', lastVisit: '2025-09-15', avatarColor: 'bg-purple-600' },
    { id: 'pat-005', name: 'Sabrina Carpenter', initials: 'SC', age: 26, gender: 'Female', condition: 'Asthma', lastVisit: '2025-08-30', avatarColor: 'bg-yellow-600' },
];

const mockAppointments = {
    upcoming: [
        { id: 'apt-101', patient: mockPatients[1], time: '10:30 AM', date: '2025-09-26', type: 'Follow-up Visit' },
        { id: 'apt-102', patient: mockPatients[2], time: '2:00 PM', date: '2025-09-26', type: 'Consultation' },
        { id: 'apt-103', patient: mockPatients[3], time: '9:00 AM', date: '2025-09-27', type: 'Routine Checkup' },
    ],
    ongoing: [ { id: 'apt-201', patient: mockPatients[4], time: '11:00 AM', date: '2025-09-26', type: 'Emergency' } ],
    completed: [
        { id: 'apt-301', patient: mockPatients[0], time: '9:00 AM', date: '2025-09-26', type: 'Routine Checkup' },
        { id: 'apt-302', patient: { name: 'Smriti Mandhana', initials: 'SM' }, time: '8:30 AM', date: '2025-09-25', type: 'Follow-up' }
    ]
};

const mockQueue = [
    { id: 'q-001', position: 1, patient: mockPatients[1], type: 'Follow-up', waitingTime: 15, status: 'Next' },
    { id: 'q-002', position: 2, patient: mockPatients[2], type: 'Consultation', waitingTime: 8, status: 'Waiting' },
    { id: 'q-003', position: 3, patient: mockPatients[3], type: 'Checkup', waitingTime: 3, status: 'Waiting' },
];

export const getDashboardStats = async () => { await delay(500); return [ { title: "Today's Appointments", value: '12', icon: 'Calendar' }, { title: 'Patients in Queue', value: '5', icon: 'Users' }, { title: 'Completed Today', value: '7', icon: 'CheckCircle' }, { title: "Today's Earnings", value: '$850', icon: 'DollarSign' } ]; };
export const getTodaysSchedule = async () => { await delay(500); return [ { id: 'sch-1', patient: { name: 'Jonathan Amral', initials: 'JA' }, type: 'Routine Checkup', time: '9:00 AM', status: 'Completed' }, { id: 'sch-2', patient: { name: 'Smriti Mandhana', initials: 'SM' }, type: 'Follow-up Visit', time: '10:30 AM', status: 'Upcoming' }, { id: 'sch-3', patient: { name: 'Sabrina Carpenter', initials: 'SC' }, type: 'Emergency', time: '11:00 AM', status: 'Ongoing' } ]; };
export const getNotifications = async () => { await delay(500); return [ { id: 'notif-1', type: 'success', title: 'Leave Request Approved', message: 'Your leave request for Sep 20-22 has been approved.', time: '2 hours ago' }, { id: 'notif-2', type: 'info', title: 'System Update', message: 'New prescription templates are now available.', time: '1 day ago' } ]; };
export const getAppointments = async () => { await delay(700); return mockAppointments; };
export const getPatientQueue = async () => { await delay(300); return mockQueue; };
export const callNextPatient = async () => { await delay(500); mockQueue.shift(); return mockQueue; };
const API_BASE = 'http://localhost:5000/api';
=======
const API_BASE = 'http://localhost:5002/api';
>>>>>>> b667897743843bfca734a0f22991b049fdab7f37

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
<<<<<<< HEAD
export const getBills = async () => { await delay(700); return [{ id: 'bill-001', patient: mockPatients[0], date: '2025-09-26', amount: 150.00, status: 'Paid' }]; };
export const getEarningsData = async () => { await delay(900); return { today: { value: 850, change: 12 }, monthly: { value: 18450, month: 'September 2025' }, total: { value: 125680 }, trend: [ { name: 'Mon', value: 600 }, { name: 'Tue', value: 800 }, { name: 'Wed', value: 1200 }, { name: 'Thu', value: 1000 }, { name: 'Fri', value: 1400 }, { name: 'Sat', value: 900 }, { name: 'Sun', value: 700 } ] }; };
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

export const submitLeaveRequest = async (data: { doctorId: string; startDate: string; endDate: string; reason: string }) => {
  const token = localStorage.getItem('token');
  
  console.log("API: submitLeaveRequest called");
  console.log("API: Token present:", !!token);
  console.log("API: Endpoint:", `${API_BASE}/leave`);
  
  const res = await fetch(`${API_BASE}/leave`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  
  console.log("API: Response status:", res.status);
  
  const body = await res.json();
  console.log("API: Response body:", body);
  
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
export const getReviews = async () => { await delay(800); return { average: 4.8, total: 127, comments: [{ id: 'rev-1', patient: mockPatients[0], rating: 5, comment: 'Excellent care and very professional.', date: '2 days ago' }] }; };
export const getDoctorProfile = async () => { await delay(400); return { name: 'Dr. Pradeep Sangnod', email: 'pradeep.sangnod@wellnest.com', specialty: 'Cardiology', phone: '+1 (555) 555-5555' }; };
export const updateDoctorProfile = async (data: any) => { await delay(1000); console.log("Updating profile:", data); return { success: true }; };
=======
>>>>>>> b667897743843bfca734a0f22991b049fdab7f37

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
    const errorBody = await res.text();
    throw new Error(errorBody || "Failed to create bill");
  }

  const payload = await res.json();
  return payload?.data;
};

// ✅ APPOINTMENTS (REAL API)
export const updateAppointmentStatus = async (appointmentId: string, status: string) => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/appointments/${appointmentId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(errorBody || "Failed to update appointment status");
  }

  const payload = await res.json();
  return payload?.data;
};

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
      console.warn("Failed to fetch dashboard stats, returning empty");
      return [];
    }

    const payload = await res.json();
    return payload?.data || [];
  } catch (error) {
    console.warn("Dashboard stats not available", error);
    return [];
  }
};

// ✅ LEAVE REQUESTS (FALLBACK - Route may not exist)
export const getLeaveRequests = async () => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/leave`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      return [];
    }

    const data = await res.json();
    return data?.data ?? [];
  } catch (error) {
    console.warn("Leave requests not available", error);
    return [];
  }
};

// ✅ SUBMIT LEAVE REQUEST (FALLBACK - Route may not exist)
export const submitLeaveRequest = async (leaveData: any) => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/leave`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(leaveData),
    });

    if (!res.ok) {
      console.warn("Failed to submit leave request");
      return null;
    }

    const data = await res.json();
    return data?.data || null;
  } catch (error) {
    console.warn("Failed to submit leave request", error);
    return null;
  }
};

// ✅ PATIENT DETAILS (FALLBACK - Route may not exist)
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

// ✅ DOCTOR PROFILE (FALLBACK - Route may not exist)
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

// ✅ UPDATE DOCTOR PROFILE (FALLBACK - Route may not exist)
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

// ✅ PATIENT QUEUE (FALLBACK - Route may not exist)
export const getPatientQueue = async () => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/queue`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      return [];
    }

    const data = await res.json();
    return data?.data || [];
  } catch (error) {
    console.warn("Failed to fetch patient queue", error);
    return [];
  }
};

// ✅ CALL NEXT PATIENT (FALLBACK - Route may not exist)
export const callNextPatient = async () => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/call-next`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      console.warn("Failed to call next patient");
      return null;
    }

    const data = await res.json();
    return data?.data || null;
  } catch (error) {
    console.warn("Failed to call next patient", error);
    return null;
  }
};

// ✅ EARNINGS DATA (FALLBACK - Route may not exist)
export const getEarningsData = async () => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/earnings`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      return { totalEarnings: 0, monthlyEarnings: 0, transactionHistory: [] };
    }

    const data = await res.json();
    return data?.data || { totalEarnings: 0, monthlyEarnings: 0, transactionHistory: [] };
  } catch (error) {
    console.warn("Failed to fetch earnings data", error);
    return { totalEarnings: 0, monthlyEarnings: 0, transactionHistory: [] };
  }
};

// ✅ REVIEWS (FALLBACK - Route may not exist)
export const getReviews = async () => {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_BASE}/doctor/reviews`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      return [];
    }

    const data = await res.json();
    return data?.data || [];
  } catch (error) {
    console.warn("Failed to fetch reviews", error);
    return [];
  }
};