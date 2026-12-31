import bcrypt from 'bcryptjs';
import { User, IUserDocument } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { AppError } from '../utils/AppError.js';
import { canAutoPromoteAccount } from './adminAllowlistService.js';
import {
  generateRefreshToken,
  hashToken,
  REFRESH_TOKEN_DAYS,
  signAccessToken,
} from '../utils/jwt.js';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export function sanitizeUser(user: IUserDocument) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl || '',
    bio: user.bio || '',
    experienceLevel: user.experienceLevel,
    skills: user.skills,
    interests: user.interests,
    preferredRoles: user.preferredRoles ?? [],
    availability: user.availability || '',
    portfolioUrl: user.portfolioUrl || '',
    githubUrl: user.githubUrl || '',
    linkedinUrl: user.linkedinUrl || '',
    savedProjectIds: (user.savedProjectIds ?? []).map((id) => id.toString()),
    role: user.role ?? 'user',
    accountStatus: user.accountStatus ?? 'active',
    createdAt: user.createdAt,
  };
}

async function issueTokens(user: IUserDocument): Promise<AuthTokens> {
  const accessToken = signAccessToken({
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role ?? 'user',
  });

  const refreshToken = generateRefreshToken();
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    expiresAt,
  });

  return { accessToken, refreshToken };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}) {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: 'user',
  });

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), tokens };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user || user.accountStatus !== 'active') {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(input.password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Automatic allowlist promotion remains disabled until email verification is implemented.
  // Existing admins are never downgraded if removed from ADMIN_EMAILS.
  canAutoPromoteAccount(user);

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), tokens };
}

export async function rotateRefreshToken(rawToken: string | undefined) {
  if (!rawToken) {
    throw new AppError('Refresh token missing', 401, 'UNAUTHORIZED');
  }

  const tokenHash = hashToken(rawToken);
  const existing = await RefreshToken.findOne({
    tokenHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!existing) {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  existing.revokedAt = new Date();
  await existing.save();

  const user = await User.findById(existing.userId);
  if (!user || user.accountStatus !== 'active') {
    throw new AppError('Account is no longer active', 401, 'UNAUTHORIZED');
  }

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), tokens };
}

export async function revokeRefreshToken(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await RefreshToken.updateOne({ tokenHash, revokedAt: null }, { revokedAt: new Date() });
}

export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId);
  if (!user || user.accountStatus !== 'active') {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  return sanitizeUser(user);
}
