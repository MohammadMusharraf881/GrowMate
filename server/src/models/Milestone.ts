import mongoose, { Schema, Document, Types } from 'mongoose';

export type MilestoneStatus = 'todo' | 'in_progress' | 'done';

export interface IMilestone {
  projectId: Types.ObjectId;
  title: string;
  description?: string;
  status: MilestoneStatus;
  assigneeId?: Types.ObjectId | null;
  dueDate?: Date | null;
  completedAt?: Date | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMilestoneDocument extends IMilestone, Document {}

const milestoneSchema = new Schema<IMilestoneDocument>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'done'],
      default: 'todo',
    },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    dueDate: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

milestoneSchema.index({ projectId: 1, createdAt: 1 });

export const Milestone = mongoose.model<IMilestoneDocument>('Milestone', milestoneSchema);
