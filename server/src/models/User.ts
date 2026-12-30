import mongoose, { Schema, Document, Types } from 'mongoose';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  avatarUrl?: string;
  bio?: string;
  experienceLevel: ExperienceLevel;
  skills: string[];
  interests: string[];
  preferredRoles: string[];
  availability?: string;
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  savedProjectIds: Types.ObjectId[];
  accountStatus: 'active' | 'suspended';
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {}

const userSchema = new Schema<IUserDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    avatarUrl: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    experienceLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    preferredRoles: { type: [String], default: [] },
    availability: { type: String, trim: true, maxlength: 80, default: '' },
    portfolioUrl: { type: String, trim: true, default: '' },
    githubUrl: { type: String, trim: true, default: '' },
    linkedinUrl: { type: String, trim: true, default: '' },
    savedProjectIds: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
  },
  { timestamps: true }
);

userSchema.index({ skills: 1 });
userSchema.index({ preferredRoles: 1 });
userSchema.index({ accountStatus: 1, experienceLevel: 1, updatedAt: -1 });
userSchema.index({ interests: 1 });

export const User = mongoose.model<IUserDocument>('User', userSchema);
