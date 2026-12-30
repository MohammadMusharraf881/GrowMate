import { Types } from 'mongoose';
import { Notification, NotificationType } from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';

export interface CreateNotificationInput {
  userId: string | Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  dedupeKey?: string;
}

export async function createNotification(input: CreateNotificationInput): Promise<void> {
  if (input.dedupeKey) {
    const existing = await Notification.findOne({
      userId: input.userId,
      dedupeKey: input.dedupeKey,
      isRead: false,
    }).lean();
    if (existing) return;
  }

  await Notification.create({
    userId: input.userId,
    type: input.type,
    title: input.title,
    message: input.message,
    link: input.link,
    dedupeKey: input.dedupeKey,
  });
}

export async function notifyMany(
  userIds: Array<string | Types.ObjectId>,
  payload: Omit<CreateNotificationInput, 'userId'>
): Promise<void> {
  const uniqueIds = [...new Set(userIds.map((id) => id.toString()))];
  if (uniqueIds.length === 0) return;

  await Notification.insertMany(
    uniqueIds.map((userId) => ({
      userId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      link: payload.link,
      dedupeKey: payload.dedupeKey,
    }))
  );
}

export async function listNotifications(userId: string, page = 1, limit = 20) {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(50, Math.max(1, limit));
  const skip = (safePage - 1) * safeLimit;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Notification.countDocuments({ userId }),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return {
    items,
    unreadCount,
    meta: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

export async function markNotificationRead(notificationId: string, userId: string) {
  assertValidObjectId(notificationId, 'notification ID');
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isRead: true } },
    { new: true }
  ).lean();

  if (!updated) {
    throw new AppError('Notification not found', 404, 'NOTIFICATION_NOT_FOUND');
  }
  return updated;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
}
