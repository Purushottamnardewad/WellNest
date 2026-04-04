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