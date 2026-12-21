const Notification = require('./notification.model');
const User = require('../users/user.model');

let io = null;

const setIO = (ioInstance) => {
  io = ioInstance;
};

/**
 * Reusable helper to emit the unread count to a user.
 */
const emitUnreadCount = async (userId) => {
  if (!io) return;
  try {
    const count = await getUnreadCount(userId);
    io.to(userId.toString()).emit('notification:count', { count });
  } catch (error) {
    console.error(`[NotificationService] Error emitting unread count for user ${userId}:`, error);
  }
};

/**
 * Create a new notification (or update existing identical unread one to prevent spam).
 * All modules should use this helper.
 */
const notifyUser = async (data) => {
  try {
    const {
      userId,
      title,
      message,
      type,
      entityType,
      entityId,
      actionUrl,
      priority = 'normal',
      expiresAt,
      scheduledFor,
    } = data;

    // Paying or reviewing a doctor whose account was deleted has nobody to tell
    if (!(await User.exists({ _id: userId }))) return undefined;

    // Prevent duplicate unread notifications for same entity (e.g., rapid appointment status changes)
    if (entityId && type && userId) {
      const existing = await Notification.findOne({
        userId,
        entityId,
        type,
        isRead: false,
        isDeleted: false
      });

      if (existing) {
        // Update the existing unread notification instead of creating a duplicate
        existing.title = title;
        existing.message = message;
        existing.priority = priority;
        existing.actionUrl = actionUrl || existing.actionUrl;
        if (expiresAt) existing.expiresAt = expiresAt;
        if (scheduledFor) existing.scheduledFor = scheduledFor;
        
        await existing.save();

        if (io) {
          io.to(userId.toString()).emit('notification:new', existing);
          await emitUnreadCount(userId);
        }
        return existing;
      }
    }

    // Create new notification
    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      entityType,
      entityId,
      actionUrl,
      priority,
      expiresAt,
      scheduledFor,
    });

    if (io) {
      io.to(userId.toString()).emit('notification:new', notification);
      await emitUnreadCount(userId);
    }

    return notification;
  } catch (error) {
    // Fire-and-forget: catch and log the error, don't throw to avoid breaking business logic
    console.error(`[NotificationService] Error creating notification for user ${data.userId}:`, error);
  }
};

// Tells open pages to load their notifications again
const emitRefresh = (userIds) => {
  // With no rooms, socket.io would send to everyone
  if (io && userIds.length > 0) io.to(userIds.map(String)).emit('notification:refresh');
};

// Tells open pages to load their place in the queue again. It carries no
// details, because everyone may only see their own.
const emitQueueChange = (userIds) => {
  if (io && userIds.length > 0) io.to(userIds.map(String)).emit('queue:changed');
};

/** The same notification for many people at once. */
const notifyMany = async (userIds, data) => {
  await Notification.insertMany(userIds.map((userId) => ({ ...data, userId })));
  emitRefresh(userIds);
};

/** Changes every copy of a notification about one thing, such as an edited announcement. */
const updateAbout = async (entityId, changes) => {
  const userIds = await Notification.distinct('userId', { entityId, isDeleted: false });
  await Notification.updateMany({ entityId, isDeleted: false }, { $set: changes });
  emitRefresh(userIds);
};

const getNotifications = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const notifications = await Notification.find({ userId, isDeleted: false })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  
  const total = await Notification.countDocuments({ userId, isDeleted: false });
  
  return {
    notifications,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / limit)
  };
};

const getUnreadCount = async (userId) => {
  return await Notification.countDocuments({ userId, isRead: false, isDeleted: false });
};

const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId, isDeleted: false },
    { $set: { isRead: true, readAt: new Date() } },
    { returnDocument: 'after' }
  );
  
  if (notification) {
    await emitUnreadCount(userId);
  }
  return notification;
};

const markAllAsRead = async (userId) => {
  await Notification.updateMany(
    { userId, isRead: false, isDeleted: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  await emitUnreadCount(userId);
};

// Use soft deletes for future auditing
const deleteNotification = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isDeleted: true, deletedAt: new Date() } },
    { returnDocument: 'after' }
  );
  
  if (notification && !notification.isRead) {
    await emitUnreadCount(userId);
  }
  return notification;
};

module.exports = {
  setIO,
  notifyUser,
  notifyMany,
  updateAbout,
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  emitUnreadCount,
  emitQueueChange,
};
