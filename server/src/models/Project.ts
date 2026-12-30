import mongoose, { Schema, Document, Types } from 'mongoose';

export type ProjectCategory =
  | 'web_development'
  | 'mobile_applications'
  | 'ai_ml'
  | 'data_science'
  | 'open_source'
  | 'startup_ideas'
  | 'research'
  | 'creative_projects'
  | 'content_media'
  | 'social_impact'
  | 'other'
  // Legacy values preserved for backward compatibility with existing DB records
  | 'technology'
  | 'creative'
  | 'business'
  | 'community'
  | 'hobby';

export type ProjectStatus = 'open' | 'in_progress' | 'completed';
export type RecruitmentStatus = 'open' | 'paused' | 'closed';
export type CollaborationType =
  | 'voluntary'
  | 'paid'
  | 'open_source'
  | 'startup_exploration'
  | 'other';
export type PreferredExperienceLevel = 'any' | 'beginner' | 'intermediate' | 'advanced';
export type ProjectStage = 'idea' | 'planning' | 'building' | 'testing' | 'launched';
export type ProjectVisibility = 'public' | 'private';

export interface IRequiredRole {
  title: string;
  count: number;
}

export interface IProject {
  organizerId: Types.ObjectId;
  title: string;
  description: string;
  problemStatement?: string;
  proposedSolution?: string;
  category: ProjectCategory;
  requiredSkills: string[];
  requiredRoles: IRequiredRole[];
  preferredExperienceLevel: PreferredExperienceLevel;
  preferredAvailability?: string;
  weeklyCommitment?: string;
  collaborationType: CollaborationType;
  termsDetails?: string;
  whatYouGain?: string;
  goals: string[];
  expectedDuration: string;
  teamSize: number;
  activeMemberCount: number;
  applicationDeadline?: Date | null;
  stage: ProjectStage;
  recruitmentStatus: RecruitmentStatus;
  visibility: ProjectVisibility;
  coverImageUrl?: string;
  githubUrl?: string;
  demoUrl?: string;
  referenceUrl?: string;
  status: ProjectStatus;
  outcomeSummary?: string;
  outcomeUrl?: string;
  showcaseScreenshots: string[];
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProjectDocument extends IProject, Document {}

const requiredRoleSchema = new Schema<IRequiredRole>(
  {
    title: { type: String, required: true, trim: true, maxlength: 60 },
    count: { type: Number, default: 1, min: 1, max: 10 },
  },
  { _id: false }
);

const projectSchema = new Schema<IProjectDocument>(
  {
    organizerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 5000 },
    problemStatement: { type: String, trim: true, maxlength: 2000, default: '' },
    proposedSolution: { type: String, trim: true, maxlength: 2000, default: '' },
    category: {
      type: String,
      enum: [
        'web_development',
        'mobile_applications',
        'ai_ml',
        'data_science',
        'open_source',
        'startup_ideas',
        'research',
        'creative_projects',
        'content_media',
        'social_impact',
        'other',
        'technology',
        'creative',
        'business',
        'community',
        'hobby',
      ],
      required: true,
    },
    requiredSkills: { type: [String], default: [] },
    requiredRoles: { type: [requiredRoleSchema], default: [] },
    preferredExperienceLevel: {
      type: String,
      enum: ['any', 'beginner', 'intermediate', 'advanced'],
      default: 'any',
    },
    preferredAvailability: { type: String, trim: true, maxlength: 80, default: '' },
    weeklyCommitment: { type: String, trim: true, maxlength: 60, default: '' },
    collaborationType: {
      type: String,
      enum: ['voluntary', 'paid', 'open_source', 'startup_exploration', 'other'],
      default: 'voluntary',
    },
    termsDetails: { type: String, trim: true, maxlength: 1000, default: '' },
    whatYouGain: { type: String, trim: true, maxlength: 1500, default: '' },
    goals: { type: [String], default: [] },
    expectedDuration: { type: String, required: true, trim: true, maxlength: 60 },
    teamSize: { type: Number, required: true, min: 2, max: 20 },
    activeMemberCount: { type: Number, default: 1, min: 1 },
    applicationDeadline: { type: Date, default: null },
    stage: {
      type: String,
      enum: ['idea', 'planning', 'building', 'testing', 'launched'],
      default: 'idea',
    },
    recruitmentStatus: {
      type: String,
      enum: ['open', 'paused', 'closed'],
      default: 'open',
    },
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
    },
    coverImageUrl: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    demoUrl: { type: String, trim: true, default: '' },
    referenceUrl: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'completed'],
      default: 'open',
    },
    outcomeSummary: { type: String, trim: true, maxlength: 2000 },
    outcomeUrl: { type: String, trim: true },
    showcaseScreenshots: { type: [String], default: [] },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

projectSchema.index({ visibility: 1, status: 1, category: 1, createdAt: -1 });
projectSchema.index({ collaborationType: 1, recruitmentStatus: 1 });
projectSchema.index({ organizerId: 1, status: 1 });
projectSchema.index({ requiredSkills: 1 });
projectSchema.index({ title: 'text', description: 'text', requiredSkills: 'text' });

export const Project = mongoose.model<IProjectDocument>('Project', projectSchema);
