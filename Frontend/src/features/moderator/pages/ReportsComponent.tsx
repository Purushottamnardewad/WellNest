import React from 'react';
import './UserDoctorManagement.css';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell,
} from 'recharts';

// --- TYPE DEFINITIONS ---
const appointmentData = [
    { name: 'Mon', appointments: 30 },
    { name: 'Tue', appointments: 45 },
    { name: 'Wed', appointments: 50 },
    { name: 'Thu', appointments: 42 },
    { name: 'Fri', appointments: 65 },
    { name: 'Sat', appointments: 25 },
    { name: 'Sun', appointments: 18 },
];

const transactionData = [
    { name: 'Paid', value: 400 },
    { name: 'Pending', value: 75 },
    { name: 'Failed', value: 25 },
];
const PIE_COLORS = ['#22c55e', '#f59e0b', '#ef4444']; // Green, Yellow, Red

const topDoctors = [
    { rank: 1, name: 'Dr. Sarah Johnson', appointments: 42 },
    { rank: 2, name: 'Dr. Michael Lee', appointments: 38 },
    { rank: 3, name: 'Dr. Emily White', appointments: 31 },
];

// --- NEW MOCK DATA FOR RECENT REVIEWS ---
const recentReviews = [
    { id: 1, userName: "John D.", forDoctor: "Dr. Sarah Johnson", rating: 5, comment: "Fantastic experience. Dr. Johnson was very attentive." },
    { id: 2, userName: "Alice W.", forDoctor: "Dr. Michael Lee", rating: 4, comment: "Good visit, but the wait time was a bit long." },
    { id: 3, userName: "Robert B.", forDoctor: "Dr. Emily White", rating: 5, comment: "Very professional and helpful. Highly recommend!" },
];

// --- Custom Tooltip for Charts ---
const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="chart-tooltip">
                <p className="label">{`${label} : ${payload[0].value}`}</p>
            </div>
        );
    }
    return null;
};

// --- Custom Legend for Pie Chart ---
const CustomPieLegend = () => (
    <div className="pie-legend">
        {transactionData.map((entry, index) => (
            <div key={`legend-${index}`} className="pie-legend-item">
                <div className="legend-color-box" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                <span className="legend-label">{entry.name}</span>
            </div>
        ))}
    </div>
);

// --- Star Rating Component ---
const StarRating = ({ rating }: { rating: number }) => (
    <div className="star-rating">
        {[...Array(5)].map((_, i) => (
            <span key={i} className={`star ${i < rating ? 'filled' : ''}`}>★</span>
        ))}
    </div>
);


const ReportsComponent = () => {
    return (
        <div className="management-container">
            <h1 className="header-title">Reports & Analytics</h1>
            <p className="header-subtitle">View key metrics and trends across the platform.</p>

            {/* --- KPI Grid --- */}
            <div className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-icon-container"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg></div>
                    <div className="kpi-text">
                        <span className="kpi-value">1,480</span>
                        <span className="kpi-title">Total Users</span>
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-icon-container"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></div>
                    <div className="kpi-text">
                        <span className="kpi-value">320</span>
                        <span className="kpi-title">Total Doctors</span>
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-icon-container"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.72"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.72-1.72"></path></svg></div>
                    <div className="kpi-text">
                        <span className="kpi-value">12</span>
                        <span className="kpi-title">Pending Verifications</span>
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-icon-container"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg></div>
                    <div className="kpi-text">
                        <span className="kpi-value">$15,200</span>
                        <span className="kpi-title">Revenue (This Month)</span>
                    </div>
                </div>
            </div>

            {/* --- Main Grid Layout (Charts, Lists) --- */}
            <div className="reports-grid-layout">
                {/* --- Main Column (Left) --- */}
                <div className="reports-main-column">
                    {/* Appointment Trends Chart */}
                    <div className="chart-container">
                        <h3 className="chart-title">Appointment Trends (Last 7 Days)</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={appointmentData} margin={{ top: 5, right: 0, left: -20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                                <XAxis dataKey="name" stroke="#6b7280" />
                                <YAxis stroke="#6b7280" />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />
                                <Bar dataKey="appointments" fill="#6a5af9" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* --- NEW: Recent Reviews List --- */}
                    <div className="list-container">
                        <h3 className="chart-title">Recent Reviews</h3>
                        <ul className="recent-reviews-list">
                            {recentReviews.map((review) => (
                                <li key={review.id} className="recent-review-item">
                                    <div className="review-content">
                                        <div className="review-header">
                                            <span className="review-user">{review.userName}</span>
                                            <span className="review-doctor">for {review.forDoctor}</span>
                                        </div>
                                        <p className="review-comment">"{review.comment}"</p>
                                    </div>
                                    <div className="review-rating">
                                        <StarRating rating={review.rating} />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>

                </div>

                {/* --- Sidebar Column (Right) --- */}
                <div className="reports-sidebar-column">
                    {/* Transaction Status Pie Chart */}
                    <div className="chart-container">
                        <h3 className="chart-title">Transaction Status (This Month)</h3>
                        <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                                <Pie
                                    data={transactionData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    paddingAngle={5}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {transactionData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <CustomPieLegend />
                    </div>

                    {/* Top Doctors List */}
                    <div className="list-container">
                        <h3 className="chart-title">Top Doctors (This Month)</h3>
                        <ol className="top-doctors-list">
                            {topDoctors.map((doctor) => (
                                <li key={doctor.rank}>
                                    <div className="doctor-info">
                                        <span className="doctor-rank">{doctor.rank}.</span>
                                        <span className="doctor-name">{doctor.name}</span>
                                    </div>
                                    <span className="doctor-appointments">{doctor.appointments} Appts</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default ReportsComponent;

