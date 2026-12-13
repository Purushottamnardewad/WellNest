import React, { useState, type JSX } from 'react';
import { useAuth } from '@/context/AuthContext';
import './UserDoctorManagement.css';
import AppointmentsComponent from './AppointmentsComponent'; 
import ContentControlComponent from './ContentControlComponent';
import BillingComponent from './BillingComponent'; 
import ReportsComponent from './ReportsComponent'; // 1. Import the new Reports component
import DisputesComponent from './DisputesComponent';
import AnnouncementsComponent from './AnnouncementsComponent';
import SecurityLogsComponent from './SecurityLogsComponent';
import LeaveManagement from './LeaveManagement';
import DoctorApprovals from './DoctorApprovals';

// --- TYPE DEFINITIONS ---
type User = {
  id: number;
  name: string;
  email: string;
  role: "User" | "Doctor";
  status: "Approved" | "Pending" | "Suspended";
  location: string;
  joined: string;
  license?: string;
};

// --- MOCK DATA ---
const initialUsers: User[] = [
    { id: 1, name: "Dr. Sarah Johnson", email: "sarah.j@clinic.com", role: "Doctor", status: "Approved", location: "New York, USA", joined: "2023-01-15", license: "MD-12345" },
    { id: 2, name: "John Doe", email: "john.doe@email.com", role: "User", status: "Approved", location: "London, UK", joined: "2023-02-20" },
    { id: 3, name: "Dr. Michael Lee", email: "michael.l@clinic.com", role: "Doctor", status: "Pending", location: "Toronto, CA", joined: "2023-03-10", license: "MD-67890" },
    { id: 4, name: "Jane Smith", email: "jane.smith@email.com", role: "User", status: "Suspended", location: "Sydney, AU", joined: "2023-04-05" },
    { id: 5, name: "Dr. Emily White", email: "emily.w@clinic.com", role: "Doctor", status: "Approved", location: "New York, USA", joined: "2023-05-12", license: "MD-54321" },
];


// --- HELPER & CORE COMPONENTS ---

const UserManagementComponent = () => {
    const [users, setUsers] = useState<User[]>(initialUsers);
    const [searchTerm, setSearchTerm] = useState("");
    const [roleFilter, setRoleFilter] = useState<'Doctor' | 'User'>('Doctor');
    

    const handleStatusChange = (id: number, newStatus: User["status"]) => {
        setUsers(users.map((user) => (user.id === id ? { ...user, status: newStatus } : user)));
    };

    const filteredUsers = users
        .filter((user) => user.role === roleFilter)
        .filter(
            (user) =>
                user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email.toLowerCase().includes(searchTerm.toLowerCase())
        );

    const getStatusClass = (status: User["status"]) => {
        switch (status) {
            case "Approved": return "status-approved";
            case "Pending": return "status-pending";
            case "Suspended": return "status-suspended";
            default: return "";
        }
    };

    return (
      <div className="management-container">
        <h1 className="header-title">User & Doctor Management</h1>
        <p className="header-subtitle">View, search, and manage all platform accounts.</p>

        <div className="toolbar">
           <div className="filter-buttons">
              <button className={roleFilter === 'Doctor' ? 'active' : ''} onClick={() => setRoleFilter('Doctor')}>Doctors</button>
              <button className={roleFilter === 'User' ? 'active' : ''} onClick={() => setRoleFilter('User')}>Users</button>
            </div>
          <input
            type="text"
            placeholder="Search by name or email..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email & Role</th>
                <th>Location</th>
                <th>Status</th>
                {roleFilter === 'Doctor' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>
                    <div className="email-role">
                      <span>{user.email}</span>
                      <span className={`role-badge role-${user.role.toLowerCase()}`}>{user.role}</span>
                    </div>
                  </td>
                  <td>{user.location}</td>
                  <td>
                    <span className={`status-badge ${getStatusClass(user.status)}`}>{user.status}</span>
                  </td>
                  {roleFilter === 'Doctor' && (
                    <td>
                        <div className="action-buttons">
                        {user.status === "Pending" && (
                            <button className="btn btn-approve" onClick={() => handleStatusChange(user.id, "Approved")}>
                            Approve
                            </button>
                        )}
                        {user.status === "Approved" && (
                            <button className="btn btn-suspend" onClick={() => handleStatusChange(user.id, "Suspended")}>
                            Suspend
                            </button>
                        )}
                        {user.status === "Suspended" && (
                            <button className="btn btn-reactivate" onClick={() => handleStatusChange(user.id, "Approved")}>
                            Reactivate
                            </button>
                        )}
                        </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
};


const Icon = ({ name }: { name: string }) => {
    const icons: Record<string, JSX.Element> = {
        'users': <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></>,
        'calendar': <><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></>,
        'edit-3': <><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></>,
        'credit-card': <><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></>,
        'bar-chart-2': <><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></>,
        'shield': <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>,
        'bell': <><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></>,
        'activity': <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>,
    };
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="sidebar-icon"
        >
            {icons[name]}
        </svg>
    );
};


const UserDoctorManagement = () => {
    const [activeTab, setActiveTab] = useState('doctor-approvals');
    const [theme, setTheme] = useState<"light" | "dark" | "default">("default");
    const { logout } = useAuth();

    const renderContent = () => {
        switch (activeTab) {
            case 'doctor-approvals': return <DoctorApprovals />;
            case 'user-management': return <UserManagementComponent />;
            case 'appointments': return <AppointmentsComponent />;
            case 'content-control': return <ContentControlComponent />; // Changed this line
            case 'billing': return <BillingComponent />;
            case 'reports': return <ReportsComponent />; // 2. Replaced placeholder
            case 'disputes': return <DisputesComponent />;
            case 'announcements': return <AnnouncementsComponent />;
            case 'security': return <SecurityLogsComponent/>;
            case 'leave-management': return <LeaveManagement />;
            default: return <UserManagementComponent />;
        }
    };

    return (
        <div className="moderator-dashboard">
            <aside className="sidebar">
                <div className="sidebar-header">Moderator Panel</div>
                <nav className="sidebar-nav">
                    <a href="#" className={activeTab === 'doctor-approvals' ? 'active' : ''} onClick={() => setActiveTab('doctor-approvals')}><Icon name="shield" /> Doctor Approvals</a>
                    <a href="#" className={activeTab === 'user-management' ? 'active' : ''} onClick={() => setActiveTab('user-management')}><Icon name="users" /> User Management</a>
                    <a href="#" className={activeTab === 'appointments' ? 'active' : ''} onClick={() => setActiveTab('appointments')}><Icon name="calendar" /> Appointments</a>
                    <a href="#" className={activeTab === 'leave-management' ? 'active' : ''} onClick={() => setActiveTab('leave-management')}><Icon name="calendar" /> Leave Requests</a>
                    <a href="#" className={activeTab === 'content-control' ? 'active' : ''} onClick={() => setActiveTab('content-control')}><Icon name="edit-3" /> Content Control</a> 
                    <a href="#" className={activeTab === 'billing' ? 'active' : ''} onClick={() => setActiveTab('billing')}><Icon name="credit-card" /> Billing</a>
                    <a href="#" className={activeTab === 'reports' ? 'active' : ''} onClick={() => setActiveTab('reports')}><Icon name="bar-chart-2" /> Reports</a>
                    <a href="#" className={activeTab === 'disputes' ? 'active' : ''} onClick={() => setActiveTab('disputes')}><Icon name="shield" /> Disputes</a>
                    <a href="#" className={activeTab === 'announcements' ? 'active' : ''} onClick={() => setActiveTab('announcements')}><Icon name="bell" /> Announcements</a>
                    <a href="#" className={activeTab === 'security' ? 'active' : ''} onClick={() => setActiveTab('security')}><Icon name="activity" /> Security & Logs</a>
                </nav>
                <div className="logout-container">
                    <button className="logout-btn" onClick={logout}>
                        Logout
                    </button>
                </div>
            </aside>
            <main className="main-content">
              <div style={{
  position: "absolute",
  top: "20px",
  right: "30px",
  display: "flex",
  alignItems: "center",
  background: "#1e293b",
  borderRadius: "10px",
  padding: "4px",
  gap: "4px"
}}>

  <button
    onClick={() => setTheme("light")}
    style={{
      padding: "6px",
      borderRadius: "6px",
      border: "none",
      background: theme === "light" ? "#0f172a" : "transparent",
      color: "#cbd5e1",
      cursor: "pointer"
    }}
  >
    ☀️
  </button>

  <button
    onClick={() => setTheme("dark")}
    style={{
      padding: "6px",
      borderRadius: "6px",
      border: "none",
      background: theme === "dark" ? "#0f172a" : "transparent",
      color: "#cbd5e1",
      cursor: "pointer"
    }}
  >
    🌙
  </button>

  <button
    onClick={() => setTheme("default")}
    style={{
      padding: "6px",
      borderRadius: "6px",
      border: "none",
      background: theme === "default" ? "#0f172a" : "transparent",
      color: "#cbd5e1",
      cursor: "pointer"
    }}
  >
    💻
  </button>

</div>
                {renderContent()}
            </main>
        </div>
    );
};

export default UserDoctorManagement;