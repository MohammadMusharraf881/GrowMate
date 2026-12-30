import { Project } from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { Milestone, MilestoneStatus } from '../models/Milestone.js';
import { Task, TaskPriority, TaskStatus } from '../models/Task.js';
import { ProjectResource, ResourceType } from '../models/ProjectResource.js';
import { ProjectUpdate } from '../models/ProjectUpdate.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';
import { createNotification } from './notificationService.js';

export async function getWorkspace(projectId: string) {
  assertValidObjectId(projectId, 'project ID');

  const [project, teamMembers, milestones, tasks, resources, updates] = await Promise.all([
    Project.findById(projectId).populate('organizerId', 'name avatarUrl').lean(),
    TeamMembership.find({ projectId, status: 'active' })
      .populate('userId', 'name avatarUrl experienceLevel skills preferredRoles githubUrl')
      .sort({ role: -1, joinedAt: 1 })
      .lean(),
    Milestone.find({ projectId })
      .populate('assigneeId', 'name avatarUrl')
      .sort({ createdAt: 1 })
      .lean(),
    Task.find({ projectId })
      .populate('assigneeId', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .lean(),
    ProjectResource.find({ projectId })
      .populate('addedBy', 'name')
      .sort({ createdAt: -1 })
      .lean(),
    ProjectUpdate.find({ projectId })
      .populate('authorId', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }

  const totalMilestones = milestones.length;
  const completedMilestones = milestones.filter((m) => m.status === 'done').length;
  const progressPercent =
    totalMilestones === 0 ? 0 : Math.round((completedMilestones / totalMilestones) * 100);

  return {
    project,
    teamMembers,
    milestones,
    tasks,
    resources,
    updates,
    progress: {
      total: totalMilestones,
      completed: completedMilestones,
      percent: progressPercent,
    },
  };
}

export async function createProjectUpdate(projectId: string, authorId: string, content: string) {
  assertValidObjectId(projectId, 'project ID');
  const update = await ProjectUpdate.create({ projectId, authorId, content });
  return update.populate('authorId', 'name avatarUrl');
}

export async function removeTeamMember(
  projectId: string,
  organizerId: string,
  targetUserId: string
): Promise<void> {
  assertValidObjectId(projectId, 'project ID');
  assertValidObjectId(targetUserId, 'user ID');

  if (organizerId === targetUserId) {
    throw new AppError('The organizer cannot be removed from the team', 400, 'CANNOT_REMOVE_ORGANIZER');
  }

  const membership = await TeamMembership.findOneAndUpdate(
    { projectId, userId: targetUserId, role: 'member', status: 'active' },
    { $set: { status: 'removed' } },
    { new: true }
  );

  if (!membership) {
    throw new AppError('Active team member not found', 404, 'MEMBER_NOT_FOUND');
  }

  await Promise.all([
    Project.updateOne(
      { _id: projectId, activeMemberCount: { $gt: 1 } },
      { $inc: { activeMemberCount: -1 } }
    ),
    Milestone.updateMany(
      { projectId, assigneeId: targetUserId, status: { $ne: 'done' } },
      { $set: { assigneeId: null } }
    ),
    Task.updateMany(
      { projectId, assigneeId: targetUserId, status: { $ne: 'done' } },
      { $set: { assigneeId: null } }
    ),
  ]);
}

export async function updateMemberContribution(
  projectId: string,
  actorId: string,
  targetUserId: string,
  updates: { projectRole?: string; contributionSummary?: string }
) {
  assertValidObjectId(projectId, 'project ID');
  assertValidObjectId(targetUserId, 'user ID');

  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }
  const isOrganizer = project.organizerId.toString() === actorId;
  if (!isOrganizer && actorId !== targetUserId) {
    throw new AppError('Not authorized to update member contribution', 403, 'FORBIDDEN');
  }

  const setFields: Record<string, string> = {};
  if (isOrganizer && updates.projectRole !== undefined) {
    setFields.projectRole = updates.projectRole;
  }
  if (updates.contributionSummary !== undefined) {
    setFields.contributionSummary = updates.contributionSummary;
  }

  const membership = await TeamMembership.findOneAndUpdate(
    { projectId, userId: targetUserId, status: 'active' },
    { $set: setFields },
    { new: true }
  ).populate('userId', 'name avatarUrl');

  if (!membership) {
    throw new AppError('Active team member not found', 404, 'MEMBER_NOT_FOUND');
  }
  return membership;
}

export async function createMilestone(
  projectId: string,
  organizerId: string,
  input: {
    title: string;
    description?: string;
    assigneeId?: string | null;
    dueDate?: string | null;
  }
) {
  assertValidObjectId(projectId, 'project ID');

  if (input.assigneeId) {
    assertValidObjectId(input.assigneeId, 'assignee ID');
    const isMember = await TeamMembership.findOne({
      projectId,
      userId: input.assigneeId,
      status: 'active',
    });
    if (!isMember) {
      throw new AppError('Assignee must be an active team member', 400, 'INVALID_ASSIGNEE');
    }
  }

  const milestone = await Milestone.create({
    projectId,
    title: input.title,
    description: input.description ?? '',
    assigneeId: input.assigneeId || null,
    dueDate: input.dueDate ? new Date(input.dueDate) : null,
    createdBy: organizerId,
  });

  if (input.assigneeId && input.assigneeId !== organizerId) {
    await createNotification({
      userId: input.assigneeId,
      type: 'project_milestone',
      title: 'Milestone Assigned',
      message: `You were assigned milestone "${milestone.title}".`,
      link: `/projects/${projectId}/workspace`,
    });
  }

  return milestone.populate('assigneeId', 'name avatarUrl');
}

export async function updateMilestone(
  projectId: string,
  milestoneId: string,
  updates: {
    title?: string;
    description?: string;
    assigneeId?: string | null;
    dueDate?: string | null;
    status?: MilestoneStatus;
  }
) {
  assertValidObjectId(projectId, 'project ID');
  assertValidObjectId(milestoneId, 'milestone ID');

  const milestone = await Milestone.findOne({ _id: milestoneId, projectId });
  if (!milestone) {
    throw new AppError('Milestone not found', 404, 'MILESTONE_NOT_FOUND');
  }

  if (updates.assigneeId) {
    assertValidObjectId(updates.assigneeId, 'assignee ID');
    const isMember = await TeamMembership.findOne({
      projectId,
      userId: updates.assigneeId,
      status: 'active',
    });
    if (!isMember) {
      throw new AppError('Assignee must be an active team member', 400, 'INVALID_ASSIGNEE');
    }
  }

  if (updates.title !== undefined) milestone.title = updates.title;
  if (updates.description !== undefined) milestone.description = updates.description;
  if (updates.assigneeId !== undefined) {
    milestone.assigneeId = updates.assigneeId
      ? (updates.assigneeId as unknown as typeof milestone.assigneeId)
      : null;
  }
  if (updates.dueDate !== undefined) {
    milestone.dueDate = updates.dueDate ? new Date(updates.dueDate) : null;
  }
  if (updates.status !== undefined) {
    milestone.status = updates.status;
    milestone.completedAt = updates.status === 'done' ? new Date() : null;
  }

  await milestone.save();
  return milestone.populate('assigneeId', 'name avatarUrl');
}

export async function updateAssignedMilestoneStatus(
  projectId: string,
  milestoneId: string,
  userId: string,
  status: MilestoneStatus
) {
  assertValidObjectId(projectId, 'project ID');
  assertValidObjectId(milestoneId, 'milestone ID');

  const [project, milestone] = await Promise.all([
    Project.findById(projectId),
    Milestone.findOne({ _id: milestoneId, projectId }),
  ]);

  if (!project || !milestone) {
    throw new AppError('Milestone not found', 404, 'MILESTONE_NOT_FOUND');
  }

  const isOrganizer = project.organizerId.toString() === userId;
  const isAssignee = milestone.assigneeId?.toString() === userId;

  if (!isOrganizer && !isAssignee) {
    throw new AppError(
      'You can only update the status of milestones assigned to you',
      403,
      'FORBIDDEN'
    );
  }

  milestone.status = status;
  milestone.completedAt = status === 'done' ? new Date() : null;
  await milestone.save();

  return milestone.populate('assigneeId', 'name avatarUrl');
}

export async function deleteMilestone(projectId: string, milestoneId: string): Promise<void> {
  assertValidObjectId(projectId, 'project ID');
  assertValidObjectId(milestoneId, 'milestone ID');

  const deleted = await Milestone.findOneAndDelete({ _id: milestoneId, projectId });
  if (!deleted) {
    throw new AppError('Milestone not found', 404, 'MILESTONE_NOT_FOUND');
  }
}

/* --- Task Management --- */
export async function createTask(
  projectId: string,
  creatorId: string,
  input: {
    title: string;
    description?: string;
    assigneeId?: string | null;
    priority?: TaskPriority;
    dueDate?: string | null;
  }
) {
  assertValidObjectId(projectId, 'project ID');

  if (input.assigneeId) {
    assertValidObjectId(input.assigneeId, 'assignee ID');
    const isMember = await TeamMembership.findOne({
      projectId,
      userId: input.assigneeId,
      status: 'active',
    });
    if (!isMember) {
      throw new AppError('Task assignee must be an active team member', 400, 'INVALID_ASSIGNEE');
    }
  }

  const task = await Task.create({
    projectId,
    title: input.title,
    description: input.description ?? '',
    assigneeId: input.assigneeId || null,
    priority: input.priority ?? 'medium',
    dueDate: input.dueDate ? new Date(input.dueDate) : null,
    createdBy: creatorId,
  });

  return task.populate('assigneeId', 'name avatarUrl');
}

export async function updateTaskStatus(
  projectId: string,
  taskId: string,
  userId: string,
  status: TaskStatus
) {
  assertValidObjectId(projectId, 'project ID');
  assertValidObjectId(taskId, 'task ID');

  const [project, task] = await Promise.all([
    Project.findById(projectId),
    Task.findOne({ _id: taskId, projectId }),
  ]);

  if (!project || !task) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }

  const isOrganizer = project.organizerId.toString() === userId;
  const isAssignee = task.assigneeId?.toString() === userId;
  if (!isOrganizer && !isAssignee && task.assigneeId !== null) {
    throw new AppError('Only the organizer or assigned member can update this task', 403, 'FORBIDDEN');
  }

  task.status = status;
  task.completedAt = status === 'done' ? new Date() : null;
  await task.save();
  return task.populate('assigneeId', 'name avatarUrl');
}

export async function deleteTask(projectId: string, taskId: string, userId: string): Promise<void> {
  assertValidObjectId(projectId, 'project ID');
  assertValidObjectId(taskId, 'task ID');

  const [project, task] = await Promise.all([
    Project.findById(projectId),
    Task.findOne({ _id: taskId, projectId }),
  ]);
  if (!project || !task) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }
  if (project.organizerId.toString() !== userId && task.createdBy.toString() !== userId) {
    throw new AppError('Only the organizer or task creator can delete this task', 403, 'FORBIDDEN');
  }
  await Task.deleteOne({ _id: taskId });
}

export async function getMyAssignedTasks(userId: string) {
  return Task.find({ assigneeId: userId, status: { $ne: 'done' } })
    .populate('projectId', 'title')
    .sort({ dueDate: 1, createdAt: -1 })
    .limit(20)
    .lean();
}

/* --- Resources --- */
export async function createResource(
  projectId: string,
  addedBy: string,
  input: { title: string; type: ResourceType; url: string }
) {
  assertValidObjectId(projectId, 'project ID');
  const resDoc = await ProjectResource.create({
    projectId,
    title: input.title,
    type: input.type,
    url: input.url,
    addedBy,
  });
  return resDoc.populate('addedBy', 'name');
}

export async function deleteResource(projectId: string, resourceId: string): Promise<void> {
  assertValidObjectId(projectId, 'project ID');
  assertValidObjectId(resourceId, 'resource ID');
  const deleted = await ProjectResource.findOneAndDelete({ _id: resourceId, projectId });
  if (!deleted) {
    throw new AppError('Resource not found', 404, 'RESOURCE_NOT_FOUND');
  }
}
