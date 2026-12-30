import { Types } from 'mongoose';
import { User, type ExperienceLevel } from '../models/User.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { Project } from '../models/Project.js';
import { Review } from '../models/Review.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';
import { sanitizeUser } from './authService.js';

export type CollaboratorSort = 'relevance' | 'rating' | 'collaborations' | 'recent';

export interface CollaboratorSearchQuery {
  q?: string;
  skill?: string;
  role?: string;
  availability?: string;
  category?: string;
  interest?: string;
  experienceLevel?: ExperienceLevel;
  sort?: CollaboratorSort;
  page?: number;
  limit?: number;
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenizeQuery(input?: string): string[] {
  if (!input) return [];
  return input
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 8);
}

export async function getCollaboratorStatsMap(userIds: Types.ObjectId[]) {
  if (userIds.length === 0) {
    return {
      completedMap: new Map<string, number>(),
      reviewMap: new Map<string, { averageRating: number | null; reviewCount: number }>(),
    };
  }

  const completedProjects = await Project.find({ status: 'completed' }).select('_id').lean();
  const completedProjectIds = completedProjects.map((p) => p._id);

  const [completedAgg, reviewAgg] = await Promise.all([
    completedProjectIds.length > 0
      ? TeamMembership.aggregate<{ _id: Types.ObjectId; count: number }>([
          {
            $match: {
              userId: { $in: userIds },
              projectId: { $in: completedProjectIds },
              status: 'active',
            },
          },
          { $group: { _id: '$userId', count: { $sum: 1 } } },
        ])
      : Promise.resolve([]),
    Review.aggregate<{ _id: Types.ObjectId; avg: number; count: number }>([
      {
        $match: {
          revieweeId: { $in: userIds },
          status: 'approved',
        },
      },
      {
        $group: {
          _id: '$revieweeId',
          avg: { $avg: '$overallRating' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const completedMap = new Map(completedAgg.map((r) => [r._id.toString(), r.count]));
  const reviewMap = new Map(
    reviewAgg.map((r) => [
      r._id.toString(),
      { averageRating: Math.round(r.avg * 10) / 10, reviewCount: r.count },
    ])
  );

  return { completedMap, reviewMap };
}

function computeRelevanceScore(
  user: {
    name?: string;
    bio?: string;
    skills?: string[];
    preferredRoles?: string[];
    interests?: string[];
  },
  tokens: string[],
  skillTokens: string[]
): number {
  let score = 0;
  const skillsLower = (user.skills || []).map((s) => s.toLowerCase());
  const rolesLower = (user.preferredRoles || []).map((r) => r.toLowerCase());
  const interestsLower = (user.interests || []).map((i) => i.toLowerCase());
  const nameLower = (user.name || '').toLowerCase();
  const bioLower = (user.bio || '').toLowerCase();

  for (const token of [...tokens, ...skillTokens]) {
    const t = token.toLowerCase();
    if (skillsLower.some((s) => s === t)) score += 10;
    else if (skillsLower.some((s) => s.includes(t))) score += 6;
    if (rolesLower.some((r) => r.includes(t))) score += 5;
    if (interestsLower.some((i) => i.includes(t))) score += 3;
    if (nameLower.includes(t)) score += 4;
    if (bioLower.includes(t)) score += 2;
  }
  return score;
}

export async function searchCollaborators(query: CollaboratorSearchQuery, viewerId?: string) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(36, Math.max(1, Number(query.limit) || 12));
  const sort: CollaboratorSort = query.sort || 'relevance';

  const andClauses: Record<string, unknown>[] = [{ accountStatus: { $ne: 'suspended' } }];

  if (viewerId) {
    andClauses.push({ _id: { $ne: new Types.ObjectId(viewerId) } });
  }
  if (query.experienceLevel) {
    andClauses.push({ experienceLevel: query.experienceLevel });
  }
  if (query.availability && query.availability.trim()) {
    andClauses.push({
      availability: { $regex: new RegExp(escapeRegex(query.availability.trim()), 'i') },
    });
  }
  if (query.role && query.role.trim()) {
    andClauses.push({
      preferredRoles: { $regex: new RegExp(escapeRegex(query.role.trim()), 'i') },
    });
  }
  if (query.category && query.category.trim()) {
    const catRegex = new RegExp(escapeRegex(query.category.trim().replace(/_/g, ' ')), 'i');
    andClauses.push({
      $or: [{ interests: catRegex }, { preferredRoles: catRegex }, { bio: catRegex }],
    });
  }
  if (query.interest && query.interest.trim()) {
    andClauses.push({
      interests: { $regex: new RegExp(escapeRegex(query.interest.trim()), 'i') },
    });
  }

  const skillTokens = tokenizeQuery(query.skill);
  for (const st of skillTokens) {
    const rx = new RegExp(escapeRegex(st), 'i');
    andClauses.push({ skills: rx });
  }

  const qTokens = tokenizeQuery(query.q);
  for (const qt of qTokens) {
    const rx = new RegExp(escapeRegex(qt), 'i');
    andClauses.push({
      $or: [
        { name: rx },
        { bio: rx },
        { skills: rx },
        { preferredRoles: rx },
        { interests: rx },
      ],
    });
  }

  const filter: Record<string, unknown> =
    andClauses.length === 1 ? (andClauses[0] ?? {}) : { $and: andClauses };

  const candidates = await User.find(filter)
    .select(
      'name avatarUrl bio experienceLevel skills interests preferredRoles availability portfolioUrl githubUrl linkedinUrl updatedAt createdAt'
    )
    .sort({ updatedAt: -1 })
    .lean();

  const userIds = candidates.map((u) => u._id);
  const { completedMap, reviewMap } = await getCollaboratorStatsMap(userIds);

  const enriched = candidates.map((u) => {
    const idStr = u._id.toString();
    const reviewStats = reviewMap.get(idStr) ?? { averageRating: null, reviewCount: 0 };
    const completedCollaborations = completedMap.get(idStr) ?? 0;
    const relevanceScore = computeRelevanceScore(u, qTokens, skillTokens);
    return {
      ...u,
      completedCollaborations,
      averageRating: reviewStats.averageRating,
      reviewCount: reviewStats.reviewCount,
      _relevanceScore: relevanceScore,
    };
  });

  enriched.sort((a, b) => {
    if (sort === 'rating') {
      const aHas = a.reviewCount > 0 ? 1 : 0;
      const bHas = b.reviewCount > 0 ? 1 : 0;
      if (bHas !== aHas) return bHas - aHas;
      const ratingDiff = (b.averageRating ?? 0) - (a.averageRating ?? 0);
      if (ratingDiff !== 0) return ratingDiff;
      if (b.reviewCount !== a.reviewCount) return b.reviewCount - a.reviewCount;
      return b.completedCollaborations - a.completedCollaborations;
    }
    if (sort === 'collaborations') {
      const collabDiff = b.completedCollaborations - a.completedCollaborations;
      if (collabDiff !== 0) return collabDiff;
      return (b.averageRating ?? 0) - (a.averageRating ?? 0);
    }
    if (sort === 'recent') {
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
    // relevance
    if (b._relevanceScore !== a._relevanceScore) return b._relevanceScore - a._relevanceScore;
    if (b.completedCollaborations !== a.completedCollaborations) {
      return b.completedCollaborations - a.completedCollaborations;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const total = enriched.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const skip = (page - 1) * limit;
  const users = enriched.slice(skip, skip + limit).map(({ _relevanceScore: _r, ...rest }) => rest);

  return {
    users,
    meta: { page, limit, total, totalPages },
  };
}

export async function getCollaboratorById(userId: string) {
  assertValidObjectId(userId, 'user ID');
  const user = await User.findById(userId);
  if (!user || user.accountStatus === 'suspended') {
    throw new AppError('Collaborator not found', 404, 'USER_NOT_FOUND');
  }
  const { completedMap, reviewMap } = await getCollaboratorStatsMap([user._id]);
  const idStr = user._id.toString();
  const reviewStats = reviewMap.get(idStr) ?? { averageRating: null, reviewCount: 0 };

  return {
    user: sanitizeUser(user),
    completedCollaborations: completedMap.get(idStr) ?? 0,
    averageRating: reviewStats.averageRating,
    reviewCount: reviewStats.reviewCount,
  };
}
