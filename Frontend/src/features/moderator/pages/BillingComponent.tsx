import React from 'react';
import './UserDoctorManagement.css'; // Reusing the existing CSS file for consistent styling

// --- TYPE DEFINITIONS ---
type Transaction = {
    id: string;
    date: string;
    patientName: string;
    doctorName: string;
    amount: number;
    status: 'Paid' | 'Pending' | 'Refunded' | 'Failed';
    paymentMethod: string;
};

// --- MOCK DATA ---
const initialTransactions: Transaction[] = [
    { id: 'TXN75638', date: '2025-10-28', patientName: 'John Doe', doctorName: 'Dr. Sarah Johnson', amount: 150.00, status: 'Paid', paymentMethod: 'Credit Card' },
    { id: 'TXN75639', date: '2025-10-27', patientName: 'Jane Smith', doctorName: 'Dr. Michael Lee', amount: 75.50, status: 'Pending', paymentMethod: 'PayPal' },
    { id: 'TXN75640', date: '2025-10-27', patientName: 'Robert Brown', doctorName: 'Dr. Emily White', amount: 200.00, status: 'Paid', paymentMethod: 'Credit Card' },
    { id: 'TXN75641', date: '2025-10-26', patientName: 'Alice Williams', doctorName: 'Dr. Sarah Johnson', amount: 150.00, status: 'Refunded', paymentMethod: 'Credit Card' },
    { id: 'TXN75642', date: '2025-10-25', patientName: 'James Miller', doctorName: 'Dr. Michael Lee', amount: 50.00, status: 'Failed', paymentMethod: 'Debit Card' },
    { id: 'TXN75643', date: '2025-10-25', patientName: 'John Doe', doctorName: 'Dr. Sarah Johnson', amount: 25.00, status: 'Paid', paymentMethod: 'Credit Card' },
];

const BillingComponent = () => {
    // In a real app, you would manage state for transactions, filters, etc.
    // For this example, we'll just display the mock data.

    const getStatusClass = (status: Transaction['status']) => {
        switch (status) {
            case 'Paid': return 'status-approved'; // Reusing approved style
            case 'Pending': return 'status-pending';
            case 'Refunded': return 'status-completed'; // Reusing completed style
            case 'Failed': return 'status-suspended'; // Reusing suspended style
            default: return '';
        }
    };

    return (
        <div className="management-container">
            <h1 className="header-title">Billing & Transactions Supervision</h1>
            <p className="header-subtitle">Monitor, verify, and manage all financial transactions on the platform.</p>

            <div className="toolbar">
                {/* Placeholder for future filter controls */}
                <div className="filter-buttons">
                    <button className="active">All Transactions</button>
                    {/* Add more filter buttons here e.g., Pending, Failed */}
                </div>
                 <input
                    type="text"
                    placeholder="Search by Patient, Doctor, or ID..."
                    className="search-input"
                />
            </div>

            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Transaction ID</th>
                            <th>Date</th>
                            <th>Patient / Doctor</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {initialTransactions.map((tx) => (
                            <tr key={tx.id}>
                                <td><span className="transaction-id">{tx.id}</span></td>
                                <td>{tx.date}</td>
                                <td>
                                    <div className="email-role">
                                        <span>{tx.patientName}</span>
                                        <span className="td-subtext">{tx.doctorName}</span>
                                    </div>
                                </td>
                                <td>${tx.amount.toFixed(2)}</td>
                                <td>
                                    <span className={`status-badge ${getStatusClass(tx.status)}`}>{tx.status}</span>
                                </td>
                                <td>
                                    <div className="action-buttons">
                                        {(tx.status === 'Paid' || tx.status === 'Pending') && (
                                            <button className="btn btn-reactivate">Issue Refund</button>
                                        )}
                                        {tx.status === 'Failed' && (
                                            <button className="btn">Retry</button>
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

export default BillingComponent;
