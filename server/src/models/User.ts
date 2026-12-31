import mongoose, { Schema, Document, Types } from 'mongoose';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type UserRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'deleted';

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
  role: UserRole;
  accountStatus: AccountStatus;
  deletedAt?: Date | null;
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
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'deleted'],
      default: 'active',
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.index({ skills: 1 });
userSchema.index({ preferredRoles: 1 });
userSchema.index({ accountStatus: 1, role: 1, createdAt: -1 });
userSchema.index({ accountStatus: 1, experienceLevel: 1, updatedAt: -1 });
userSchema.index({ interests: 1 });

export const User = mongoose.model<IUserDocument>('User', userSchema);
