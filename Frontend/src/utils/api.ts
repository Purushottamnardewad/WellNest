const API_BASE = 'http://localhost:5002/api';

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