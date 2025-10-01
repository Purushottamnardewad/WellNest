import React, { useState } from 'react';
import './UserDoctorManagement.css'; // Reusing the existing CSS file for consistent styling

// --- TYPE DEFINITIONS ---
type Review = {
    id: number;
    userName: string;
    doctorName: string;
    rating: number; // Rating out of 5
    comment: string;
    date: string;
    status: 'Pending' | 'Approved' | 'Rejected';
};

// --- MOCK DATA ---
const initialReviews: Review[] = [
    { id: 1, userName: "John Doe", doctorName: "Dr. Sarah Johnson", rating: 5, comment: "Dr. Johnson was incredibly attentive and helpful. I felt very well taken care of.", date: "2025-10-28", status: "Approved" },
    { id: 2, userName: "Jane Smith", doctorName: "Dr. Michael Lee", rating: 4, comment: "Good experience overall, but the wait time was a bit long. The doctor was very knowledgeable.", date: "2025-10-27", status: "Pending" },
    { id: 3, userName: "Robert Brown", doctorName: "Dr. Emily White", rating: 2, comment: "I did not have a good experience. The doctor seemed rushed and didn't listen to my concerns.", date: "2025-10-26", status: "Approved" },
    { id: 4, userName: "abusive_user", doctorName: "Dr. Sarah Johnson", rating: 1, comment: "This doctor is the worst!!! Incompetent and rude.", date: "2025-10-25", status: "Rejected" },
    { id: 5, userName: "Alice Williams", doctorName: "Dr. Michael Lee", rating: 5, comment: "Fantastic! Dr. Lee explained everything clearly and put my mind at ease.", date: "2025-10-24", status: "Pending" },
];

// --- HELPER COMPONENT for Star Ratings ---
const StarRating = ({ rating }: { rating: number }) => {
    const totalStars = 5;
    return (
        <div className="star-rating">
            {[...Array(totalStars)].map((_, index) => {
                const starClass = index < rating ? 'star-filled' : 'star-empty';
                return <span key={index} className={starClass}>★</span>;
            })}
        </div>
    );
};


const ReviewsAndFeedbackComponent = () => {
    const [reviews, setReviews] = useState<Review[]>(initialReviews);
    const [filter, setFilter] = useState<'all' | 'Pending' | 'Approved' | 'Rejected'>('all');

    const handleReviewStatusChange = (id: number, newStatus: Review['status']) => {
        setReviews(reviews.map(r => r.id === id ? { ...r, status: newStatus } : r));
        // In a real app, you would also make an API call here
    };

    const filteredReviews = reviews.filter(review => {
        if (filter === 'all') return true;
        return review.status === filter;
    });

    const getStatusClass = (status: Review['status']) => {
        switch (status) {
            case 'Approved': return 'status-approved';
            case 'Pending': return 'status-pending';
            case 'Rejected': return 'status-suspended'; // Reusing 'suspended' style for 'rejected'
            default: return '';
        }
    };

    return (
        <div className="management-container">
            <h1 className="header-title">Reviews & Feedback Management</h1>
            <p className="header-subtitle">Approve, reject, and manage all user-submitted reviews for doctors.</p>

            <div className="toolbar">
                <div className="filter-buttons">
                    <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button>
                    <button className={filter === 'Pending' ? 'active' : ''} onClick={() => setFilter('Pending')}>Pending</button>
                    <button className={filter === 'Approved' ? 'active' : ''} onClick={() => setFilter('Approved')}>Approved</button>
                    <button className={filter === 'Rejected' ? 'active' : ''} onClick={() => setFilter('Rejected')}>Rejected</button>
                </div>
            </div>

            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Doctor</th>
                            <th>Rating</th>
                            <th>Comment</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredReviews.map((review) => (
                            <tr key={review.id}>
                                <td>{review.userName}</td>
                                <td>{review.doctorName}</td>
                                <td><StarRating rating={review.rating} /></td>
                                <td className="message-cell">{review.comment}</td>
                                <td>
                                    <span className={`status-badge ${getStatusClass(review.status)}`}>{review.status}</span>
                                </td>
                                <td>
                                    <div className="action-buttons">
                                        {review.status === 'Pending' && (
                                            <>
                                                <button className="btn btn-approve" onClick={() => handleReviewStatusChange(review.id, 'Approved')}>Approve</button>
                                                <button className="btn btn-suspend" onClick={() => handleReviewStatusChange(review.id, 'Rejected')}>Reject</button>
                                            </>
                                        )}
                                        {review.status === 'Approved' && (
                                            <button className="btn btn-suspend" onClick={() => handleReviewStatusChange(review.id, 'Rejected')}>Hide</button>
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

export default ReviewsAndFeedbackComponent;
