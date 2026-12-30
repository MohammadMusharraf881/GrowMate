import mongoose, { Schema, Document, Types } from 'mongoose';

export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'expired';

export interface IInvitation {
  projectId: Types.ObjectId;
  inviterId: Types.ObjectId;
  inviteeId: Types.ObjectId;
  roleTitle: string;
  message: string;
  status: InvitationStatus;
  respondedAt?: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IInvitationDocument extends IInvitation, Document {}

const invitationSchema = new Schema<IInvitationDocument>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    inviterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    inviteeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    roleTitle: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 1200 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'withdrawn', 'expired'],
      default: 'pending',
    },
    respondedAt: { type: Date },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

invitationSchema.index({ inviteeId: 1, status: 1, createdAt: -1 });
invitationSchema.index({ inviterId: 1, status: 1, createdAt: -1 });
invitationSchema.index({ projectId: 1, status: 1 });
invitationSchema.index(
  { projectId: 1, inviteeId: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);

export const Invitation = mongoose.model<IInvitationDocument>('Invitation', invitationSchema);
