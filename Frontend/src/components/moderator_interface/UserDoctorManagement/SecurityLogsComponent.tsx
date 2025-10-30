import React, { useState } from 'react';
import './UserDoctorManagement.css'; // Reusing the existing CSS file

// --- TYPE DEFINITIONS ---
type LogEntry = {
  id: number;
  timestamp: string;
  moderator: string;
  actionType: 'ACCOUNT_SUSPEND' | 'ACCOUNT_APPROVE' | 'BILLING_REFUND' | 'DISPUTE_RESOLVE' | 'ANNOUNCEMENT_CREATE' | 'CONTENT_DELETE';
  details: string;
};

// --- MOCK DATA ---
const initialLogs: LogEntry[] = [
  { id: 1, timestamp: "2025-10-30 10:30:00", moderator: "Yash", actionType: "ACCOUNT_SUSPEND", details: "Suspended user 'Jane Smith' (ID: 4) for misconduct." },
  { id: 2, timestamp: "2025-10-30 09:15:00", moderator: "Purushottam ", actionType: "BILLING_REFUND", details: "Issued $50.00 refund for transaction #T123456." },
  { id: 3, timestamp: "2025-10-29 17:00:00", moderator: "Yash", actionType: "ANNOUNCEMENT_CREATE", details: "Created new announcement: 'System Maintenance'." },
  { id: 4, timestamp: "2025-10-29 14:30:00", moderator: "Nidhi", actionType: "ACCOUNT_APPROVE", details: "Approved doctor 'Dr. Michael Lee' (ID: 3)." },
  { id: 5, timestamp: "2025-10-28 11:00:00", moderator: "Nidhi", actionType: "DISPUTE_RESOLVE", details: "Resolved dispute #D-001 (Billing Issue)." },
  { id: 6, timestamp: "2025-10-28 10:00:00", moderator: "Yash", actionType: "CONTENT_DELETE", details: "Deleted review (ID: #R-789) for 'Dr. Johnson' due to spam." },
];

// Helper to get a unique list of moderators
const moderators = [...new Set(initialLogs.map(log => log.moderator))];
// Helper to get a unique list of action types
const actionTypes = [...new Set(initialLogs.map(log => log.actionType))];

const SecurityLogsComponent = () => {
  const [logs, setLogs] = useState<LogEntry[]>(initialLogs);
  const [modFilter, setModFilter] = useState<'all' | string>('all');
  const [actionFilter, setActionFilter] = useState<'all' | string>('all');

  const filteredLogs = logs.filter(log => {
    const modMatch = modFilter === 'all' || log.moderator === modFilter;
    const actionMatch = actionFilter === 'all' || log.actionType === actionFilter;
    return modMatch && actionMatch;
  });

  const getActionTypeClass = (action: LogEntry['actionType']) => {
    if (action.includes('ACCOUNT')) return 'log-action-account';
    if (action.includes('BILLING')) return 'log-action-billing';
    if (action.includes('DISPUTE')) return 'log-action-dispute';
    if (action.includes('CONTENT')) return 'log-action-content';
    return 'log-action-default';
  };

  return (
    <div className="management-container">
      <h1 className="header-title">Security & Logs</h1>
      <p className="header-subtitle">An audit trail of all moderator actions taken on the platform.</p>

      <div className="toolbar">
        {/* Filter by Moderator */}
        <div className="form-field">
          <label htmlFor="modFilter">Filter by Moderator</label>
          <select id="modFilter" value={modFilter} onChange={(e) => setModFilter(e.target.value)}>
            <option value="all">All Moderators</option>
            {moderators.map(mod => (
              <option key={mod} value={mod}>{mod}</option>
            ))}
          </select>
        </div>

        {/* Filter by Action Type */}
        <div className="form-field">
          <label htmlFor="actionFilter">Filter by Action</label>
          <select id="actionFilter" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
            <option value="all">All Actions</option>
            {actionTypes.map(action => (
              <option key={action} value={action}>{action}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Moderator</th>
              <th>Action Type</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map((log) => (
              <tr key={log.id}>
                <td className="log-timestamp">{log.timestamp}</td>
                <td>{log.moderator}</td>
                <td>
                  <span className={`log-action-badge ${getActionTypeClass(log.actionType)}`}>
                    {log.actionType}
                  </span>
                </td>
                <td className="log-details">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SecurityLogsComponent;
