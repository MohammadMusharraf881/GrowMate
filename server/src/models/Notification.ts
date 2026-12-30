import mongoose, { Schema, Document, Types } from 'mongoose';

export type NotificationType =
  | 'circle_join_request'
  | 'circle_approved'
  | 'circle_rejected'
  | 'circle_announcement'
  | 'activity_upcoming'
  | 'activity_updated'
  | 'activity_cancelled'
  | 'project_application'
  | 'project_accepted'
  | 'project_rejected'
  | 'project_new_member'
  | 'project_milestone'
  | 'skill_exchange_request'
  | 'skill_exchange_accepted'
  | 'skill_exchange_rejected'
  | 'project_invitation'
  | 'invitation_accepted'
  | 'invitation_declined'
  | 'invitation_withdrawn';

export interface INotification {
  userId: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  dedupeKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface INotificationDocument extends INotification, Document {}

const notificationSchema = new Schema<INotificationDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: [
        'circle_join_request',
        'circle_approved',
        'circle_rejected',
        'circle_announcement',
        'activity_upcoming',
        'activity_updated',
        'activity_cancelled',
        'project_application',
        'project_accepted',
        'project_rejected',
        'project_new_member',
        'project_milestone',
        'skill_exchange_request',
        'skill_exchange_accepted',
        'skill_exchange_rejected',
        'project_invitation',
        'invitation_accepted',
        'invitation_declined',
        'invitation_withdrawn',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 400 },
    link: { type: String, required: true, trim: true, maxlength: 240 },
    isRead: { type: Boolean, default: false },
    dedupeKey: { type: String, trim: true },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, dedupeKey: 1 });

export const Notification = mongoose.model<INotificationDocument>(
  'Notification',
  notificationSchema
);
