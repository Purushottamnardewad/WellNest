import React, { useState } from 'react';
import './UserDoctorManagement.css'; // Reusing the existing CSS file for consistent styling

// --- TYPE DEFINITIONS ---
type Appointment = {
    id: number;
    patientName: string;
    doctorName: string;
    time: string;
    status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
};

// --- MOCK DATA ---
const initialAppointments: Appointment[] = [
    { id: 1, patientName: "John Doe", doctorName: "Dr. Sarah Johnson", time: "2025-10-28 10:00 AM", status: "Confirmed" },
    { id: 2, patientName: "Jane Smith", doctorName: "Dr. Michael Lee", time: "2025-10-28 11:30 AM", status: "Pending" },
    { id: 3, patientName: "Robert Brown", doctorName: "Dr. Emily White", time: "2025-10-27 02:00 PM", status: "Completed" },
    { id: 4, patientName: "Alice Williams", doctorName: "Dr. Sarah Johnson", time: "2025-10-29 09:00 AM", status: "Confirmed" },
    { id: 5, patientName: "James Miller", doctorName: "Dr. Michael Lee", time: "2025-10-26 04:00 PM", status: "Cancelled" },
];

const AppointmentsComponent = () => {
    const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
    const [statusFilter, setStatusFilter] = useState<'all' | 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled'>('all');

    // This function is no longer needed since the action buttons are removed, but can be kept for future use.
    const handleAppointmentStatusChange = (id: number, newStatus: Appointment['status']) => {
        setAppointments(appointments.map(apt =>
            apt.id === id ? { ...apt, status: newStatus } : apt
        ));
    };

    const filteredAppointments = appointments.filter(appointment => {
        if (statusFilter === 'all') return true;
        return appointment.status === statusFilter;
    });

    const getAppointmentStatusClass = (status: Appointment['status']) => {
        switch (status) {
            case 'Confirmed': return 'status-confirmed';
            case 'Pending': return 'status-pending';
            case 'Completed': return 'status-completed';
            case 'Cancelled': return 'status-cancelled';
            default: return '';
        }
    };

    return (
        <div className="management-container">
            <h1 className="header-title">Appointments & Queue Oversight</h1>
            <p className="header-subtitle">View and manage all appointments in the system.</p>
            <div className="toolbar">
                <div className="filter-buttons">
                    <button className={statusFilter === 'all' ? 'active' : ''} onClick={() => setStatusFilter('all')}>All</button>
                    <button className={statusFilter === 'Confirmed' ? 'active' : ''} onClick={() => setStatusFilter('Confirmed')}>Confirmed</button>
                    <button className={statusFilter === 'Pending' ? 'active' : ''} onClick={() => setStatusFilter('Pending')}>Pending</button>
                    <button className={statusFilter === 'Completed' ? 'active' : ''} onClick={() => setStatusFilter('Completed')}>Completed</button>
                    <button className={statusFilter === 'Cancelled' ? 'active' : ''} onClick={() => setStatusFilter('Cancelled')}>Cancelled</button>
                </div>
            </div>
            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Patient</th>
                            <th>Doctor</th>
                            <th>Time</th>
                            <th>Status</th>
                            {/* 1. The "Actions" header has been removed from here */}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredAppointments.map((apt) => (
                            <tr key={apt.id}>
                                <td>{apt.patientName}</td>
                                <td>{apt.doctorName}</td>
                                <td>{apt.time}</td>
                                <td>
                                    <span className={`status-badge ${getAppointmentStatusClass(apt.status)}`}>{apt.status}</span>
                                </td>
                                {/* 2. The entire table cell (<td>) for the action buttons has been removed from here */}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AppointmentsComponent;
