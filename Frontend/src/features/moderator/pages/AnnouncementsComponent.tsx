import React, { useState } from 'react';
import './UserDoctorManagement.css'; // Reusing the existing CSS file

// --- TYPE DEFINITIONS ---
type Announcement = {
  id: number;
  title: string;
  message: string;
  targetAudience: 'All' | 'Doctors' | 'Users';
  datePosted: string;
};

type AnnouncementFormState = {
  title: string;
  message: string;
  targetAudience: 'All' | 'Doctors' | 'Users';
};

// --- MOCK DATA ---
const initialAnnouncements: Announcement[] = [
  { id: 1, title: "System Maintenance", message: "The platform will be down for scheduled maintenance tonight from 12:00 AM to 1:00 AM.", targetAudience: "All", datePosted: "2025-10-29" },
  { id: 2, title: "New Billing Feature", message: "Doctors: Please note the new invoicing feature in your billing dashboard.", targetAudience: "Doctors", datePosted: "2025-10-28" },
  { id: 3, title: "Flu Shot Reminder", message: "Flu season is here. Ask your doctor about getting a flu shot at your next visit.", targetAudience: "Users", datePosted: "2025-10-27" },
];

const newAnnouncementTemplate: AnnouncementFormState = {
  title: "",
  message: "",
  targetAudience: "All",
};

const AnnouncementsComponent = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>(initialAnnouncements);
  const [isEditing, setIsEditing] = useState<number | null>(null);
  const [formData, setFormData] = useState<AnnouncementFormState>(newAnnouncementTemplate);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // 🔥 ONLY CHANGE IS INSIDE handleSubmit

const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault();

  if (!formData.title || !formData.message) {
    alert("Please fill in both title and message.");
    return;
  }

  const today = new Date().toISOString().split('T')[0];

  let updatedAnnouncements: Announcement[];

  if (isEditing) {
    updatedAnnouncements = announcements.map(ann =>
      ann.id === isEditing
        ? {
            id: ann.id,
            ...formData,
            datePosted: ann.datePosted,
          }
        : ann
    );
  } else {
    const newAnnouncement: Announcement = {
      id: Date.now(),
      ...formData,
      datePosted: today,
    };

    updatedAnnouncements = [newAnnouncement, ...announcements];
  }

  // ✅ UPDATE STATE
  setAnnouncements(updatedAnnouncements);

  // 🔥🔥 NEW LINE (IMPORTANT)
  localStorage.setItem("announcements", JSON.stringify(updatedAnnouncements));

  // Reset
  setFormData(newAnnouncementTemplate);
  setIsEditing(null);
};
  const handleEdit = (announcement: Announcement) => {
    setIsEditing(announcement.id);
    setFormData({
      title: announcement.title,
      message: announcement.message,
      targetAudience: announcement.targetAudience,
    });
  };

  const handleDelete = (id: number) => {
    // Replaced window.confirm with a simpler check for this context
    // In a real app, you'd use a custom modal
    if (confirm("Are you sure you want to delete this announcement?")) {
      setAnnouncements(announcements.filter(ann => ann.id !== id));
    }
  };
  
  const handleCancelEdit = () => {
    setFormData(newAnnouncementTemplate);
    setIsEditing(null);
  };

  return (
    <div className="management-container">
      <h1 className="header-title">Notifications & Announcements</h1>
      <p className="header-subtitle">Create, edit, and send announcements to all users or specific groups.</p>

      {/* --- Create/Edit Form --- */}
      <div className="form-container">
        <h3 className="chart-title">{isEditing ? "Edit Announcement" : "Create New Announcement"}</h3>
        <form onSubmit={handleSubmit}>

  {/* 🔥 ROW 1: TITLE + MESSAGE */}
  <div style={{
    display: "grid",
    gridTemplateColumns: "1fr 2fr",
    gap: "20px",
    marginBottom: "20px"
  }}>

    {/* TITLE */}
    <div>
      <label style={{
        display: "block",
        marginBottom: "6px",
        fontWeight: 500,
        color: "#1e293b"
      }}>
        Title
      </label>

      <input
        type="text"
        name="title"
        value={formData.title}
        onChange={handleInputChange}
        placeholder="e.g., System Maintenance"
        style={{
          width: "100%",
          padding: "10px",
          borderRadius: "6px",
          border: "1px solid #e2e8f0",
          color: "#1e293b",            // 🔥 FIX TEXT VISIBILITY
          backgroundColor: "#ffffff"
        }}
      />
    </div>

    {/* MESSAGE */}
    <div>
      <label style={{
        display: "block",
        marginBottom: "6px",
        fontWeight: 500,
        color: "#1e293b"
      }}>
        Message
      </label>

      <textarea
        name="message"
        rows={4}
        value={formData.message}
        onChange={handleInputChange}
        placeholder="Enter the full announcement message..."
        style={{
          width: "100%",
          padding: "10px",
          borderRadius: "6px",
          border: "1px solid #e2e8f0",
          resize: "none",
          color: "#1e293b",            // 🔥 FIX TEXT VISIBILITY
          backgroundColor: "#ffffff"
        }}
      />
    </div>

  </div>

  {/* 🔥 ROW 2 */}
  <div style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px"
  }}>

    {/* TARGET */}
    <div style={{ flex: 1 }}>
      <label style={{
        display: "block",
        marginBottom: "6px",
        fontWeight: 500,
        color: "#1e293b"
      }}>
        Target Audience
      </label>

      <select
        name="targetAudience"
        value={formData.targetAudience}
        onChange={handleInputChange}
        style={{
          width: "100%",
          padding: "10px",
          borderRadius: "6px",
          border: "1px solid #e2e8f0",
          color: "#1e293b",
          backgroundColor: "#ffffff"
        }}
      >
        <option value="All">All Users</option>
        <option value="Doctors">Doctors Only</option>
        <option value="Users">Patients Only</option>
      </select>
    </div>

    {/* BUTTONS */}
    <div style={{ display: "flex", gap: "10px", marginTop: "22px" }}>
      <button type="submit" className="btn btn-approve">
        {isEditing ? "Update" : "Create"}
      </button>

      {isEditing && (
        <button type="button" className="btn btn-neutral" onClick={handleCancelEdit}>
          Cancel
        </button>
      )}
    </div>

  </div>

</form>
      </div>

      {/* --- Existing Announcements Table --- */}
      <h3 className="chart-title" style={{ marginTop: '32px' }}>Posted Announcements</h3>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Target</th>
              <th>Date Posted</th>
              <th>Message</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {announcements.map((ann) => (
              <tr key={ann.id}>
                <td>{ann.title}</td>
                <td>
                  <span className={`role-badge ${
                    ann.targetAudience === 'Doctors' ? 'role-doctor' : 
                    ann.targetAudience === 'Users' ? 'role-user' : 'role-all'
                  }`}>
                    {ann.targetAudience}
                  </span>
                </td>
                <td>{ann.datePosted}</td>
                <td className="message-cell">{ann.message}</td>
                <td>
                  <div className="action-buttons">
                    <button className="btn btn-neutral" onClick={() => handleEdit(ann)}>Edit</button>
                    <button className="btn btn-suspend" onClick={() => handleDelete(ann.id)}>Delete</button>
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

export default AnnouncementsComponent;

