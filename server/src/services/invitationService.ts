import { Invitation, type InvitationStatus } from '../models/Invitation.js';
import { Project } from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';
import { createNotification } from './notificationService.js';

export interface SendInvitationInput {
  projectId: string;
  inviteeId: string;
  roleTitle: string;
  message: string;
}

async function expireStaleInvitations(filter: Record<string, unknown>) {
  await Invitation.updateMany(
    { ...filter, status: 'pending', expiresAt: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );
}

export async function sendInvitation(inviterId: string, input: SendInvitationInput) {
  assertValidObjectId(input.projectId, 'project ID');
  assertValidObjectId(input.inviteeId, 'collaborator ID');

  if (inviterId === input.inviteeId) {
    throw new AppError('You cannot invite yourself to a project', 400, 'SELF_INVITATION_FORBIDDEN');
  }

  const [project, invitee, inviter] = await Promise.all([
    Project.findById(input.projectId),
    User.findById(input.inviteeId).select('name accountStatus'),
    User.findById(inviterId).select('name'),
  ]);

  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }
  if (!invitee || invitee.accountStatus === 'suspended') {
    throw new AppError('Collaborator not found or unavailable', 404, 'USER_NOT_FOUND');
  }
  if (project.organizerId.toString() !== inviterId) {
    throw new AppError(
      'Only the project owner can send invitations for this project',
      403,
      'FORBIDDEN'
    );
  }
  if (project.status === 'completed' || project.recruitmentStatus !== 'open') {
    throw new AppError(
      'This project is not currently open to recruitment',
      400,
      'PROJECT_NOT_OPEN'
    );
  }
  if (project.activeMemberCount >= project.teamSize) {
    throw new AppError('This project team is already at full capacity', 409, 'TEAM_FULL');
  }

  const roleDef = (project.requiredRoles || []).find(
    (r) => r.title.toLowerCase() === input.roleTitle.trim().toLowerCase()
  );
  if (roleDef) {
    const filledCount = await TeamMembership.countDocuments({
      projectId: project._id,
      status: 'active',
      projectRole: { $regex: new RegExp(`^${roleDef.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (filledCount >= roleDef.count) {
      throw new AppError(
        `The "${roleDef.title}" role has no remaining capacity`,
        409,
        'ROLE_FULL'
      );
    }
  }

  const existingMember = await TeamMembership.findOne({
    projectId: project._id,
    userId: input.inviteeId,
    status: 'active',
  });
  if (existingMember) {
    throw new AppError('This user is already an active member of the project', 409, 'ALREADY_MEMBER');
  }

  await expireStaleInvitations({ projectId: project._id, inviteeId: input.inviteeId });

  const existingPending = await Invitation.findOne({
    projectId: project._id,
    inviteeId: input.inviteeId,
    status: 'pending',
  });
  if (existingPending) {
    throw new AppError(
      'A pending invitation has already been sent to this user for this project',
      409,
      'DUPLICATE_INVITATION'
    );
  }

  const invitation = await Invitation.create({
    projectId: project._id,
    inviterId,
    inviteeId: input.inviteeId,
    roleTitle: roleDef ? roleDef.title : input.roleTitle.trim(),
    message: input.message.trim(),
    status: 'pending',
  });

  await createNotification({
    userId: input.inviteeId,
    type: 'project_invitation',
    title: 'New Project Invitation',
    message: `${inviter?.name || 'A project owner'} invited you to join "${project.title}" as ${invitation.roleTitle}.`,
    link: '/invitations',
    dedupeKey: `inv_${invitation._id}`,
  });

  return Invitation.findById(invitation._id)
    .populate(
      'projectId',
      'title description category collaborationType weeklyCommitment expectedDuration recruitmentStatus status teamSize activeMemberCount'
    )
    .populate('inviterId', 'name avatarUrl experienceLevel')
    .populate('inviteeId', 'name avatarUrl experienceLevel skills')
    .lean();
}

export async function listReceivedInvitations(userId: string, status?: InvitationStatus) {
  await expireStaleInvitations({ inviteeId: userId });
  const filter: Record<string, unknown> = { inviteeId: userId };
  if (status) filter.status = status;

  return Invitation.find(filter)
    .populate(
      'projectId',
      'title description category collaborationType weeklyCommitment expectedDuration recruitmentStatus status teamSize activeMemberCount'
    )
    .populate('inviterId', 'name avatarUrl bio experienceLevel')
    .sort({ createdAt: -1 })
    .lean();
}

export async function listSentInvitations(
  userId: string,
  status?: InvitationStatus,
  projectId?: string
) {
  await expireStaleInvitations({ inviterId: userId });
  const filter: Record<string, unknown> = { inviterId: userId };
  if (status) filter.status = status;
  if (projectId) {
    assertValidObjectId(projectId, 'project ID');
    filter.projectId = projectId;
  }

  return Invitation.find(filter)
    .populate(
      'projectId',
      'title description category collaborationType weeklyCommitment expectedDuration recruitmentStatus status teamSize activeMemberCount'
    )
    .populate('inviteeId', 'name avatarUrl bio experienceLevel skills preferredRoles')
    .sort({ createdAt: -1 })
    .lean();
}

export async function acceptInvitation(invitationId: string, userId: string) {
  assertValidObjectId(invitationId, 'invitation ID');

  const invitation = await Invitation.findById(invitationId);
  if (!invitation) {
    throw new AppError('Invitation not found', 404, 'INVITATION_NOT_FOUND');
  }
  if (invitation.inviteeId.toString() !== userId) {
    throw new AppError('You are not authorized to accept this invitation', 403, 'FORBIDDEN');
  }
  if (invitation.status !== 'pending') {
    throw new AppError(`This invitation is already ${invitation.status}`, 400, 'INVITATION_NOT_PENDING');
  }
  if (invitation.expiresAt && invitation.expiresAt.getTime() < Date.now()) {
    invitation.status = 'expired';
    await invitation.save();
    throw new AppError('This invitation has expired', 400, 'INVITATION_EXPIRED');
  }

  const project = await Project.findById(invitation.projectId);
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }
  if (project.status === 'completed' || project.recruitmentStatus !== 'open') {
    throw new AppError('This project is no longer open for new members', 400, 'PROJECT_NOT_OPEN');
  }

  const existingMember = await TeamMembership.findOne({
    projectId: project._id,
    userId,
    status: 'active',
  });
  if (existingMember) {
    throw new AppError('You are already a member of this project', 409, 'ALREADY_MEMBER');
  }

  const roleDef = (project.requiredRoles || []).find(
    (r) => r.title.toLowerCase() === invitation.roleTitle.toLowerCase()
  );
  if (roleDef) {
    const filledCount = await TeamMembership.countDocuments({
      projectId: project._id,
      status: 'active',
      projectRole: { $regex: new RegExp(`^${roleDef.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (filledCount >= roleDef.count) {
      throw new AppError(
        `The "${roleDef.title}" role is already full`,
        409,
        'ROLE_FULL'
      );
    }
  }

  // Claim invitation atomically so concurrent accepts cannot double-increment capacity
  const claimed = await Invitation.findOneAndUpdate(
    { _id: invitationId, inviteeId: userId, status: 'pending' },
    { $set: { status: 'accepted', respondedAt: new Date() } },
    { new: true }
  );
  if (!claimed) {
    throw new AppError('This invitation has already been processed', 409, 'INVITATION_NOT_PENDING');
  }

  const updatedProject = await Project.findOneAndUpdate(
    {
      _id: project._id,
      status: { $ne: 'completed' },
      recruitmentStatus: 'open',
      $expr: { $lt: ['$activeMemberCount', '$teamSize'] },
    },
    { $inc: { activeMemberCount: 1 } },
    { new: true }
  );

  if (!updatedProject) {
    await Invitation.updateOne(
      { _id: invitationId },
      { $set: { status: 'pending' }, $unset: { respondedAt: 1 } }
    );
    throw new AppError(
      'This project has reached maximum team capacity and cannot accept more members.',
      409,
      'TEAM_FULL'
    );
  }

  await TeamMembership.findOneAndUpdate(
    { projectId: project._id, userId },
    {
      $set: {
        role: 'member',
        projectRole: invitation.roleTitle,
        status: 'active',
        joinedAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  const acceptor = await User.findById(userId).select('name').lean();
  await createNotification({
    userId: project.organizerId,
    type: 'invitation_accepted',
    title: 'Invitation Accepted',
    message: `${acceptor?.name || 'A collaborator'} accepted your invitation to join "${project.title}" as ${invitation.roleTitle}.`,
    link: `/projects/${project._id}/workspace`,
    dedupeKey: `inv_acc_${invitation._id}`,
  });

  return claimed;
}

export async function declineInvitation(invitationId: string, userId: string) {
  assertValidObjectId(invitationId, 'invitation ID');

  const invitation = await Invitation.findById(invitationId);
  if (!invitation) {
    throw new AppError('Invitation not found', 404, 'INVITATION_NOT_FOUND');
  }
  if (invitation.inviteeId.toString() !== userId) {
    throw new AppError('You are not authorized to decline this invitation', 403, 'FORBIDDEN');
  }
  if (invitation.status !== 'pending') {
    throw new AppError(`This invitation is already ${invitation.status}`, 400, 'INVITATION_NOT_PENDING');
  }

  invitation.status = 'declined';
  invitation.respondedAt = new Date();
  await invitation.save();

  const [project, invitee] = await Promise.all([
    Project.findById(invitation.projectId).select('title organizerId').lean(),
    User.findById(userId).select('name').lean(),
  ]);

  if (project) {
    await createNotification({
      userId: project.organizerId,
      type: 'invitation_declined',
      title: 'Invitation Declined',
      message: `${invitee?.name || 'A collaborator'} declined your invitation for "${project.title}".`,
      link: '/invitations',
      dedupeKey: `inv_dec_${invitation._id}`,
    });
  }

  return invitation;
}

export async function withdrawInvitation(invitationId: string, userId: string) {
  assertValidObjectId(invitationId, 'invitation ID');

  const invitation = await Invitation.findById(invitationId);
  if (!invitation) {
    throw new AppError('Invitation not found', 404, 'INVITATION_NOT_FOUND');
  }
  if (invitation.inviterId.toString() !== userId) {
    throw new AppError('Only the sender can withdraw this invitation', 403, 'FORBIDDEN');
  }
  if (invitation.status !== 'pending') {
    throw new AppError(`Cannot withdraw an invitation that is ${invitation.status}`, 400, 'INVITATION_NOT_PENDING');
  }

  invitation.status = 'withdrawn';
  invitation.respondedAt = new Date();
  await invitation.save();

  return invitation;
}
