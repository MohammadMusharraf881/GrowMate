import mongoose, { Schema, Document, Types } from 'mongoose';

export type TeamRole = 'organizer' | 'member';
export type MembershipStatus = 'active' | 'removed' | 'left';

export interface ITeamMembership {
  projectId: Types.ObjectId;
  userId: Types.ObjectId;
  role: TeamRole;
  projectRole?: string;
  contributionSummary?: string;
  status: MembershipStatus;
  joinedAt: Date;
}

export interface ITeamMembershipDocument extends ITeamMembership, Document {}

const teamMembershipSchema = new Schema<ITeamMembershipDocument>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['organizer', 'member'], required: true },
  projectRole: { type: String, trim: true, maxlength: 60, default: '' },
  contributionSummary: { type: String, trim: true, maxlength: 500, default: '' },
  status: { type: String, enum: ['active', 'removed', 'left'], default: 'active' },
  joinedAt: { type: Date, default: Date.now },
});

teamMembershipSchema.index({ projectId: 1, userId: 1 }, { unique: true });
teamMembershipSchema.index({ userId: 1, status: 1 });

export const TeamMembership = mongoose.model<ITeamMembershipDocument>(
  'TeamMembership',
  teamMembershipSchema
);
