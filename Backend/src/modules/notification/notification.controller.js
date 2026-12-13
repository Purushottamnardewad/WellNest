const notificationService = require('./notification.service');
const { sendSuccess, sendError } = require('../../utils/response');

const getNotifications = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const result = await notificationService.getNotifications(req.user.id, page, limit);
    return sendSuccess(res, 200, "Notifications fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

const getUnreadCount = async (req, res, next) => {
  try {
    const count = await notificationService.getUnreadCount(req.user.id);
    return sendSuccess(res, 200, "Unread count fetched", { count });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const notification = await notificationService.markAsRead(req.params.id, req.user.id);
    if (!notification) {
      return sendError(res, 404, "Notification not found");
    }
    return sendSuccess(res, 200, "Notification marked as read", notification);
  } catch (error) {
    next(error);
  }
};

const markAllAsRead = async (req, res, next) => {
  try {
    await notificationService.markAllAsRead(req.user.id);
    return sendSuccess(res, 200, "All notifications marked as read");
  } catch (error) {
    next(error);
  }
};

const deleteNotification = async (req, res, next) => {
  try {
    const notification = await notificationService.deleteNotification(req.params.id, req.user.id);
    if (!notification) {
      return sendError(res, 404, "Notification not found");
    }
    return sendSuccess(res, 200, "Notification deleted");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification
};
