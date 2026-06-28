import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };
};

export const getNotifications = async (page = 1, limit = 20) => {
  try {
    const res = await axios.get(`${API_URL}/notifications?page=${page}&limit=${limit}`, getAuthHeaders());
    return res.data.data;
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return null;
  }
};

export const getUnreadCount = async () => {
  try {
    const res = await axios.get(`${API_URL}/notifications/unread-count`, getAuthHeaders());
    return res.data.data.count;
  } catch (error) {
    console.error('Error fetching unread count:', error);
    return 0;
  }
};

export const markAsRead = async (id: string) => {
  try {
    const res = await axios.patch(`${API_URL}/notifications/${id}/read`, {}, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return null;
  }
};

export const markAllAsRead = async () => {
  try {
    const res = await axios.patch(`${API_URL}/notifications/read-all`, {}, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return null;
  }
};

export const deleteNotification = async (id: string) => {
  try {
    const res = await axios.delete(`${API_URL}/notifications/${id}`, getAuthHeaders());
    return res.data;
  } catch (error) {
    console.error('Error deleting notification:', error);
    return null;
  }
};
