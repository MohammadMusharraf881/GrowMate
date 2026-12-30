import { User } from '../models/User.js';
import { Project } from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';
import { sanitizeUser } from './authService.js';
import { getCollaboratorStatsMap, searchCollaborators } from './collaboratorService.js';
import type { ExperienceLevel } from '../models/User.js';

export async function getUserProfile(userId: string) {
  assertValidObjectId(userId, 'user ID');
  const user = await User.findById(userId);
  if (!user || user.accountStatus === 'suspended') {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const createdProjects = await Project.find({ organizerId: user._id, visibility: 'public' })
    .sort({ createdAt: -1 })
    .lean();

  const memberships = await TeamMembership.find({
    userId: user._id,
    status: 'active',
  })
    .populate('projectId', 'title category status visibility requiredSkills expectedDuration')
    .lean();

  const joinedMemberships = memberships.filter(
    (m) => m.role === 'member' && m.projectId && (m.projectId as unknown as { visibility: string }).visibility === 'public'
  );
  const joinedProjects = joinedMemberships.map((m) => m.projectId);

  const contributions = memberships
    .filter((m) => m.projectId && (m.projectId as unknown as { visibility: string }).visibility === 'public')
    .map((m) => ({
      project: m.projectId,
      role: m.role,
      projectRole: m.projectRole || (m.role === 'organizer' ? 'Project Owner' : 'Contributor'),
      contributionSummary: m.contributionSummary || '',
    }));

  const { completedMap, reviewMap } = await getCollaboratorStatsMap([user._id]);
  const idStr = user._id.toString();
  const reviewStats = reviewMap.get(idStr) ?? { averageRating: null, reviewCount: 0 };

  return {
    user: sanitizeUser(user),
    createdProjects,
    joinedProjects,
    contributions,
    completedCollaborations: completedMap.get(idStr) ?? 0,
    averageRating: reviewStats.averageRating,
    reviewCount: reviewStats.reviewCount,
  };
}

export async function updateMyProfile(
  userId: string,
  updates: {
    name?: string;
    avatarUrl?: string;
    bio?: string;
    experienceLevel?: ExperienceLevel;
    skills?: string[];
    interests?: string[];
    preferredRoles?: string[];
    availability?: string;
    portfolioUrl?: string;
    githubUrl?: string;
    linkedinUrl?: string;
  }
) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  return sanitizeUser(user);
}

export async function getMyProjects(userId: string) {
  const memberships = await TeamMembership.find({ userId, status: 'active' }).lean();
  const projectIds = memberships.map((m) => m.projectId);
  const roleMap = new Map(memberships.map((m) => [m.projectId.toString(), m.role]));

  const projects = await Project.find({ _id: { $in: projectIds } })
    .populate('organizerId', 'name avatarUrl')
    .sort({ updatedAt: -1 })
    .lean();

  return projects.map((p) => ({
    ...p,
    myRole: roleMap.get(p._id.toString()) ?? 'member',
  }));
}

export async function listCollaborators(
  query: { q?: string; skill?: string; role?: string; experienceLevel?: ExperienceLevel },
  viewerId?: string
) {
  const result = await searchCollaborators(query, viewerId);
  return result.users;
}

export async function toggleSavedProject(userId: string, projectId: string, save: boolean) {
  assertValidObjectId(projectId, 'project ID');
  const project = await Project.findById(projectId).lean();
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }

  const update = save
    ? { $addToSet: { savedProjectIds: projectId } }
    : { $pull: { savedProjectIds: projectId } };

  const user = await User.findByIdAndUpdate(userId, update, { new: true });
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  return sanitizeUser(user);
}

export async function getSavedProjects(userId: string) {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  if (!user.savedProjectIds || user.savedProjectIds.length === 0) {
    return [];
  }
  return Project.find({ _id: { $in: user.savedProjectIds }, visibility: 'public' })
    .populate('organizerId', 'name avatarUrl experienceLevel')
    .sort({ createdAt: -1 })
    .lean();
}
