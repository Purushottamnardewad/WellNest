import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getDoctorsForApproval, setDoctorApproval } from '@/utils/api';
import type { ApprovalStatus, DoctorForApproval } from '@/utils/api';
import './UserDoctorManagement.css';

const FILTERS: { value: ApprovalStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const DoctorApprovals = () => {
  const [filter, setFilter] = useState<ApprovalStatus>('pending');
  const [doctors, setDoctors] = useState<DoctorForApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async (status: ApprovalStatus, isCurrent: () => boolean) => {
    setLoading(true);
    setError('');
    try {
      const data = await getDoctorsForApproval(status);
      if (isCurrent()) setDoctors(data);
    } catch (err) {
      if (isCurrent()) {
        setDoctors([]);
        setError(err instanceof Error ? err.message : 'Failed to load doctors');
      }
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let current = true;
    load(filter, () => current);
    return () => {
      current = false;
    };
  }, [filter, load]);

  const decide = async (doctor: DoctorForApproval, status: 'approved' | 'rejected') => {
    if (status === 'rejected' && !confirm(`Reject ${doctor.name}? They won't be able to log in.`)) return;

    setSavingId(doctor._id);
    try {
      await setDoctorApproval(doctor._id, status);
      setDoctors((prev) => prev.filter((d) => d._id !== doctor._id));
      toast.success(`${doctor.name} ${status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update doctor');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="management-container">
      <h1 className="header-title">Doctor Approvals</h1>
      <p className="header-subtitle">
        Check each doctor's license before approving. Only approved doctors can log in or be booked.
      </p>

      <div className="toolbar">
        <div className="filter-buttons">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={filter === value ? 'active' : ''}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="header-subtitle">Loading doctors...</p>}
      {!loading && error && <p className="header-subtitle" role="alert">{error}</p>}
      {!loading && !error && doctors.length === 0 && (
        <p className="header-subtitle">No {filter} doctors.</p>
      )}

      {!loading && doctors.length > 0 && (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th align="left">Doctor</th>
                <th align="left">Specialty</th>
                <th align="left">License number</th>
                <th align="left">Registered</th>
                <th align="left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((doctor) => (
                <tr key={doctor._id}>
                  <td>
                    <div>{doctor.name}</div>
                    <small>{doctor.email}</small>
                  </td>
                  <td>{doctor.specialty || 'Not provided'}</td>
                  <td>{doctor.licenseNumber || 'Not provided'}</td>
                  <td>{doctor.createdAt ? new Date(doctor.createdAt).toLocaleDateString('en-IN') : '-'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {filter !== 'approved' && (
                        <button
                          type="button"
                          className="btn btn-approve"
                          disabled={savingId !== null}
                          onClick={() => decide(doctor, 'approved')}
                        >
                          Approve
                        </button>
                      )}
                      {filter !== 'rejected' && (
                        <button
                          type="button"
                          className="btn btn-suspend"
                          disabled={savingId !== null}
                          onClick={() => decide(doctor, 'rejected')}
                        >
                          {filter === 'approved' ? 'Revoke' : 'Reject'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DoctorApprovals;
