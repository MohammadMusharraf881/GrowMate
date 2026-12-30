import mongoose, { Schema, Document, Types } from 'mongoose';

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected';

export interface IApplication {
  projectId: Types.ObjectId;
  applicantId: Types.ObjectId;
  roleApplied?: string;
  relevantSkills: string[];
  introduction?: string;
  whyJoin?: string;
  experience?: string;
  portfolioUrl?: string;
  availability?: string;
  contributionNote: string;
  decisionNote?: string;
  status: ApplicationStatus;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IApplicationDocument extends IApplication, Document {}

const applicationSchema = new Schema<IApplicationDocument>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    applicantId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    roleApplied: { type: String, trim: true, maxlength: 60, default: 'Contributor' },
    relevantSkills: { type: [String], default: [] },
    introduction: { type: String, trim: true, maxlength: 800, default: '' },
    whyJoin: { type: String, trim: true, maxlength: 800, default: '' },
    experience: { type: String, trim: true, maxlength: 800, default: '' },
    portfolioUrl: { type: String, trim: true, default: '' },
    availability: { type: String, trim: true, maxlength: 80, default: '' },
    contributionNote: { type: String, required: true, trim: true, minlength: 15, maxlength: 1500 },
    decisionNote: { type: String, trim: true, maxlength: 500, default: '' },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

applicationSchema.index({ projectId: 1, applicantId: 1 }, { unique: true });
applicationSchema.index({ projectId: 1, status: 1, createdAt: -1 });
applicationSchema.index({ applicantId: 1, status: 1, createdAt: -1 });

export const Application = mongoose.model<IApplicationDocument>('Application', applicationSchema);
