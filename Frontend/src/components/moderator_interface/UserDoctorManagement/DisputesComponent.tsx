import React, { useState } from 'react';
import './UserDoctorManagement.css'; // Reusing the existing CSS file

// --- TYPE DEFINITIONS ---
type Dispute = {
  id: string;
  date: string;
  complainant: string;
  defendant: string;
  category: 'Billing' | 'Conduct' | 'No-show' | 'Other';
  status: 'Pending' | 'In Progress' | 'Resolved' | 'Escalated';
  summary: string;
};

// --- MOCK DATA ---
const initialDisputes: Dispute[] = [
  { id: 'D-001', date: '2025-10-30', complainant: 'John Doe', defendant: 'Dr. Sarah Johnson', category: 'Billing', status: 'Pending', summary: 'Patient claims they were double-charged for the visit on Oct 28th.' },
  { id: 'D-002', date: '2025-10-29', complainant: 'Dr. Michael Lee', defendant: 'Jane Smith', category: 'No-show', status: 'Pending', summary: 'Doctor claims patient did not show up for the scheduled appointment.' },
  { id: 'D-003', date: '2025-10-28', complainant: 'Alice Williams', defendant: 'Dr. Emily White', category: 'Conduct', status: 'In Progress', summary: 'Patient alleges rude and unprofessional behavior from the doctor.' },
  { id: 'D-004', date: '2025-10-27', complainant: 'Robert Brown', defendant: 'Billing Dept.', category: 'Billing', status: 'Resolved', summary: 'Incorrect invoice amount. Corrected and re-issued.' },
  { id: 'D-005', date: '2025-10-26', complainant: 'Jane Smith', defendant: 'Dr. Michael Lee', category: 'Other', status: 'Escalated', summary: 'Patient disputes diagnosis and requests a formal review.' },
];

const DisputesComponent = () => {
  const [disputes, setDisputes] = useState<Dispute[]>(initialDisputes);
  const [filter, setFilter] = useState<'all' | 'Pending' | 'In Progress' | 'Resolved' | 'Escalated'>('all');

  const handleSetStatus = (id: string, newStatus: Dispute['status']) => {
    setDisputes(disputes.map(d => d.id === id ? { ...d, status: newStatus } : d));
    // In a real app, this would also trigger an API call.
  };

  const filteredDisputes = disputes.filter(dispute => {
    if (filter === 'all') return true;
    return dispute.status === filter;
  });

  const getStatusClass = (status: Dispute['status']) => {
    switch (status) {
      case 'Pending': return 'status-pending';
      case 'In Progress': return 'status-in-progress';
      case 'Resolved': return 'status-completed'; // Reusing 'completed' style
      case 'Escalated': return 'status-suspended'; // Reusing 'suspended' style
      default: return '';
    }
  };

  return (
    <div className="management-container">
      <h1 className="header-title">Dispute Resolution</h1>
      <p className="header-subtitle">Manage, track, and resolve all user and doctor complaints.</p>

      <div className="toolbar">
        <div className="filter-buttons">
          <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button>
          <button className={filter === 'Pending' ? 'active' : ''} onClick={() => setFilter('Pending')}>Pending</button>
          <button className={filter === 'In Progress' ? 'active' : ''} onClick={() => setFilter('In Progress')}>In Progress</button>
          <button className={filter === 'Resolved' ? 'active' : ''} onClick={() => setFilter('Resolved')}>Resolved</button>
          <button className={filter === 'Escalated' ? 'active' : ''} onClick={() => setFilter('Escalated')}>Escalated</button>
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Ticket ID</th>
              <th>Complainant</th>
              <th>Defendant</th>
              <th>Summary</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredDisputes.map((dispute) => (
              <tr key={dispute.id}>
                <td>{dispute.id}</td>
                <td>{dispute.complainant}</td>
                <td>{dispute.defendant}</td>
                <td className="message-cell">{dispute.summary}</td>
                <td>
                  <span className={`status-badge ${getStatusClass(dispute.status)}`}>{dispute.status}</span>
                </td>
                <td>
                  <div className="action-buttons">
                    {dispute.status === 'Pending' && (
                      <button className="btn btn-approve" onClick={() => handleSetStatus(dispute.id, 'In Progress')}>
                        Investigate
                      </button>
                    )}
                    {dispute.status === 'In Progress' && (
                      <button className="btn btn-neutral" onClick={() => handleSetStatus(dispute.id, 'Resolved')}>
                        Resolve
                      </button>
                    )}
                    {dispute.status !== 'Resolved' && dispute.status !== 'Escalated' && (
                      <button className="btn btn-suspend" onClick={() => handleSetStatus(dispute.id, 'Escalated')}>
                        Escalate
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DisputesComponent;
