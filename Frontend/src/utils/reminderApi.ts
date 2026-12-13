import { API_BASE } from './api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('wellnest.token');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };
};

export interface MedicationReminder {
  _id: string;
  patientId: string;
  prescriptionId: string;
  medicineName: string;
  familyMemberName?: string;
  dosage: string;
  instructions: string;
  scheduledFor: string;
  status: 'Upcoming' | 'Due' | 'Taken' | 'Skipped' | 'Missed' | 'Expired';
  notificationEmitted: boolean;
  takenAt?: string;
}

export const getPatientReminders = async (): Promise<MedicationReminder[]> => {
  try {
    const res = await fetch(`${API_BASE}/reminders`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return data.data || [];
  } catch (error) {
    return [];
  }
};

export const updateReminderStatus = async (id: string, status: 'Taken' | 'Skipped'): Promise<MedicationReminder | null> => {
  try {
    const res = await fetch(`${API_BASE}/reminders/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();
    return data.data;
  } catch (error) {
    return null;
  }
};
