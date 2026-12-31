import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose, { type ClientSession } from 'mongoose';
import { User } from '../models/User.js';
import { Project } from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { Application } from '../models/Application.js';
import { Invitation } from '../models/Invitation.js';
import { Milestone } from '../models/Milestone.js';
import { Task } from '../models/Task.js';
import { Notification } from '../models/Notification.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';

function isStandaloneTopologyError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: number; message?: string };
  return (
    e.code === 20 ||
    (typeof e.message === 'string' &&
      (e.message.includes('Transaction numbers are only allowed') ||
        e.message.includes('replica set')))
  );
}

async function runWithOptionalTransaction<T>(
  work: (session: ClientSession | null) => Promise<T>
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const result = await work(session);
    await session.commitTransaction();
    return result;
  } catch (err) {
    try {
      await session.abortTransaction();
    } catch {
      // Ignore abort error if transaction never started on standalone topology
    }
    if (env.NODE_ENV === 'test' && isStandaloneTopologyError(err)) {
      return work(null);
    }
    if (isStandaloneTopologyError(err)) {
      throw new AppError(
        'Account deletion aborted: database transactions are required in non-test environments.',
        503,
        'TRANSACTION_UNAVAILABLE'
      );
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

export interface DeleteAccountOptions {
  actorRole: 'self' | 'admin';
  password?: string;
}

export async function deleteUserAccount(targetUserId: string, options: DeleteAccountOptions) {
  assertValidObjectId(targetUserId, 'user ID');

  const user = await User.findById(targetUserId).select('+passwordHash');
  if (!user || user.accountStatus === 'deleted') {
    throw new AppError('User account not found', 404, 'USER_NOT_FOUND');
  }

  if (options.actorRole === 'self') {
    if (!options.password) {
      throw new AppError('Password is required to delete your account', 400, 'PASSWORD_REQUIRED');
    }
    const valid = await bcrypt.compare(options.password, user.passwordHash);
    if (!valid) {
      throw new AppError('Incorrect password', 401, 'INVALID_PASSWORD');
    }
  }

  if (user.role === 'admin') {
    const otherAdmins = await User.countDocuments({
      _id: { $ne: user._id },
      role: 'admin',
      accountStatus: 'active',
    });
    if (otherAdmins < 1) {
      throw new AppError(
        'Cannot delete the final remaining administrator account',
        409,
        'LAST_ADMIN_FORBIDDEN'
      );
    }
  }

  // Inspect owned projects and ensure every owned project can safely transfer ownership
  const ownedProjects = await Project.find({ organizerId: user._id }).lean();
  const transferPlan: Array<{
    projectId: mongoose.Types.ObjectId;
    projectTitle: string;
    nextOwnerId: mongoose.Types.ObjectId;
    nextMembershipId: mongoose.Types.ObjectId;
  }> = [];
  const soloProjectTitles: string[] = [];

  for (const proj of ownedProjects) {
    const nextMember = await TeamMembership.findOne({
      projectId: proj._id,
      userId: { $ne: user._id },
      status: 'active',
    })
      .sort({ joinedAt: 1 })
      .lean();

    if (!nextMember) {
      soloProjectTitles.push(proj.title);
    } else {
      transferPlan.push({
        projectId: proj._id,
        projectTitle: proj.title,
        nextOwnerId: nextMember.userId,
        nextMembershipId: nextMember._id,
      });
    }
  }

  if (soloProjectTitles.length > 0) {
    throw new AppError(
      `Cannot delete account while sole member of project(s): ${soloProjectTitles.join(', ')}. Delete those projects or add another team member for ownership transfer first.`,
      409,
      'OWNERSHIP_TRANSFER_REQUIRED'
    );
  }

  const unusablePasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
  const deletedEmail = `deleted_${user._id.toString()}_${Date.now()}@deleted.growmate.local`;

  await runWithOptionalTransaction(async (session) => {
    const sOpt = session ? { session } : {};

    // Atomically claim and anonymize the user first so concurrent deletions abort safely
    const claimedUser = await User.findOneAndUpdate(
      { _id: user._id, accountStatus: { $ne: 'deleted' } },
      {
        $set: {
          name: 'Deleted User',
          email: deletedEmail,
          passwordHash: unusablePasswordHash,
          avatarUrl: '',
          bio: '',
          skills: [],
          interests: [],
          preferredRoles: [],
          availability: '',
          portfolioUrl: '',
          githubUrl: '',
          linkedinUrl: '',
          savedProjectIds: [],
          role: 'user',
          accountStatus: 'deleted',
          deletedAt: new Date(),
        },
      },
      { ...sOpt, new: true }
    );

    if (!claimedUser) {
      throw new AppError('User account has already been deleted', 404, 'USER_NOT_FOUND');
    }

    // 1. Transfer ownership of multi-member owned projects
    for (const plan of transferPlan) {
      await Project.updateOne(
        { _id: plan.projectId },
        { $set: { organizerId: plan.nextOwnerId } },
        sOpt
      );
      await TeamMembership.updateOne(
        { _id: plan.nextMembershipId },
        { $set: { role: 'organizer' } },
        sOpt
      );
      await Notification.create(
        [
          {
            userId: plan.nextOwnerId,
            type: 'project_new_member',
            title: 'Project Ownership Transferred',
            message: `You are now the project organizer for "${plan.projectTitle}".`,
            link: `/projects/${plan.projectId.toString()}/workspace`,
          },
        ],
        sOpt
      );
    }

    // 2. Remove active team memberships & decrement activeMemberCount safely
    const activeMemberships = await TeamMembership.find(
      { userId: user._id, status: 'active' },
      null,
      sOpt
    ).lean();

    if (activeMemberships.length > 0) {
      const projectIds = activeMemberships.map((m) => m.projectId);
      await TeamMembership.updateMany(
        { userId: user._id, status: 'active' },
        { $set: { status: 'left' } },
        sOpt
      );
      await Project.updateMany(
        { _id: { $in: projectIds }, activeMemberCount: { $gt: 1 } },
        { $inc: { activeMemberCount: -1 } },
        sOpt
      );
    }

    // 3. Clean up pending applications & pending invitations
    await Application.deleteMany({ applicantId: user._id, status: 'pending' }, sOpt);
    await Invitation.updateMany(
      {
        $or: [{ inviterId: user._id }, { inviteeId: user._id }],
        status: 'pending',
      },
      { $set: { status: 'withdrawn', respondedAt: new Date() } },
      sOpt
    );

    // 4. Unassign milestones & tasks while preserving project history
    await Milestone.updateMany({ assigneeId: user._id }, { $set: { assigneeId: null } }, sOpt);
    await Task.updateMany({ assigneeId: user._id }, { $set: { assigneeId: null } }, sOpt);

    // 5. Delete user's notifications
    await Notification.deleteMany({ userId: user._id }, sOpt);

    // 6. Revoke all refresh tokens
    await RefreshToken.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      sOpt
    );
  });

  return {
    deletedUserId: user._id.toString(),
    transferredProjects: transferPlan.length,
  };
}
