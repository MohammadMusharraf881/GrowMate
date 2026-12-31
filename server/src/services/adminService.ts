import { User, type UserRole } from '../models/User.js';
import { Project } from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { Review } from '../models/Review.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';
import { sanitizeUser } from './authService.js';
import { deleteUserAccount } from './accountDeletionService.js';

export interface AdminUserQuery {
  q?: string;
  role?: UserRole;
  sort?: 'newest' | 'oldest';
  page?: number;
  limit?: number;
}

export async function listAdminUsers(query: AdminUserQuery) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;
  const sortOrder = query.sort === 'oldest' ? 1 : -1;

  const filter: Record<string, unknown> = {
    accountStatus: { $ne: 'deleted' },
  };

  if (query.role) {
    filter.role = query.role;
  }

  if (query.q && query.q.trim()) {
    const escaped = query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [users, total, totalUsers, activeUsers, adminCount, recentUsers] = await Promise.all([
    User.find(filter)
      .select('name email avatarUrl role accountStatus experienceLevel skills createdAt')
      .sort({ createdAt: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
    User.countDocuments({ accountStatus: { $ne: 'deleted' } }),
    User.countDocuments({ accountStatus: 'active' }),
    User.countDocuments({ accountStatus: 'active', role: 'admin' }),
    User.countDocuments({ accountStatus: { $ne: 'deleted' }, createdAt: { $gte: sevenDaysAgo } }),
  ]);

  return {
    stats: {
      totalUsers,
      activeUsers,
      adminCount,
      recentUsers,
    },
    users: users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl || '',
      role: u.role ?? 'user',
      accountStatus: u.accountStatus ?? 'active',
      experienceLevel: u.experienceLevel,
      skillsCount: (u.skills ?? []).length,
      createdAt: u.createdAt,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getAdminUserDetails(userId: string) {
  assertValidObjectId(userId, 'user ID');
  const user = await User.findById(userId);
  if (!user || user.accountStatus === 'deleted') {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const [ownedProjectsCount, activeMembershipsCount, reviewsCount] = await Promise.all([
    Project.countDocuments({ organizerId: user._id }),
    TeamMembership.countDocuments({ userId: user._id, status: 'active' }),
    Review.countDocuments({ revieweeId: user._id, status: 'approved' }),
  ]);

  return {
    user: sanitizeUser(user),
    activity: {
      ownedProjectsCount,
      activeMembershipsCount,
      reviewsCount,
    },
  };
}

export async function deleteUserByAdmin(targetUserId: string, actingAdminId: string) {
  if (targetUserId === actingAdminId) {
    throw new AppError(
      'Administrators cannot delete their own account from the Admin Panel. Use Account Settings instead.',
      400,
      'ADMIN_SELF_DELETE_FORBIDDEN'
    );
  }
  return deleteUserAccount(targetUserId, { actorRole: 'admin' });
}
