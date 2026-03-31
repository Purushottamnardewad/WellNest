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
<div style={{
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "20px",
  marginBottom: "32px"
}}>

  {/* CARD 1 */}
  <div style={{
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.05)"
  }}>
    <div style={{
      width: "44px",
      height: "44px",
      borderRadius: "10px",
      background: "#dbeafe",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}>
      <svg width="20" height="20" fill="none" stroke="#3b82f6" strokeWidth="2">
        <circle cx="10" cy="6" r="4"></circle>
      </svg>
    </div>
    <div>
      <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#1e293b" }}>1,480</div>
      <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Total Users</div>
    </div>
  </div>

  {/* CARD 2 */}
  <div style={{
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.05)"
  }}>
    <div style={{
      width: "44px",
      height: "44px",
      borderRadius: "10px",
      background: "#d1fae5",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}>
      <svg width="20" height="20" fill="none" stroke="#10b981" strokeWidth="2">
        <circle cx="10" cy="6" r="4"></circle>
      </svg>
    </div>
    <div>
      <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#1e293b" }}>320</div>
      <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Total Doctors</div>
    </div>
  </div>

  {/* CARD 3 */}
  <div style={{
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.05)"
  }}>
    <div style={{
      width: "44px",
      height: "44px",
      borderRadius: "10px",
      background: "#fef3c7",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}>
      <svg width="20" height="20" fill="none" stroke="#f59e0b" strokeWidth="2">
        <circle cx="10" cy="6" r="4"></circle>
      </svg>
    </div>
    <div>
      <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#1e293b" }}>12</div>
      <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Pending Verifications</div>
    </div>
  </div>

  {/* CARD 4 */}
  <div style={{
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "20px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.05)"
  }}>
    <div style={{
      width: "44px",
      height: "44px",
      borderRadius: "10px",
      background: "#e0e7ff",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}>
      <svg width="20" height="20" fill="none" stroke="#6366f1" strokeWidth="2">
        <line x1="10" y1="2" x2="10" y2="18"></line>
      </svg>
    </div>
    <div>
      <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#1e293b" }}>$15,200</div>
      <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Revenue (This Month)</div>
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

