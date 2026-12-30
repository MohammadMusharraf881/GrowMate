import {
  Project,
  ProjectCategory,
  ProjectStatus,
  PreferredExperienceLevel,
  CollaborationType,
  RecruitmentStatus,
} from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { Application } from '../models/Application.js';
import { Milestone } from '../models/Milestone.js';
import { ProjectUpdate } from '../models/ProjectUpdate.js';
import { Task } from '../models/Task.js';
import { ProjectResource } from '../models/ProjectResource.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';

export interface ProjectListQuery {
  q?: string;
  category?: ProjectCategory;
  skill?: string;
  status?: ProjectStatus;
  experienceLevel?: PreferredExperienceLevel;
  collaborationType?: CollaborationType;
  recruitmentStatus?: RecruitmentStatus;
  page?: number;
  limit?: number;
}

export async function listProjects(query: ProjectListQuery) {
  const filter: Record<string, unknown> = { visibility: 'public' };

  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.collaborationType) filter.collaborationType = query.collaborationType;
  if (query.recruitmentStatus) filter.recruitmentStatus = query.recruitmentStatus;
  if (query.experienceLevel && query.experienceLevel !== 'any') {
    filter.preferredExperienceLevel = { $in: [query.experienceLevel, 'any'] };
  }
  if (query.skill) {
    filter.requiredSkills = { $regex: new RegExp(query.skill.trim(), 'i') };
  }
  if (query.q && query.q.trim()) {
    const regex = new RegExp(query.q.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { requiredSkills: regex }];
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(24, Math.max(1, Number(query.limit) || 12));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Project.find(filter)
      .populate('organizerId', 'name avatarUrl experienceLevel')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Project.countDocuments(filter),
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function createProject(
  organizerId: string,
  input: Record<string, unknown>
) {
  const project = await Project.create({
    ...input,
    applicationDeadline: input.applicationDeadline
      ? new Date(String(input.applicationDeadline))
      : null,
    organizerId,
    activeMemberCount: 1,
    status: 'open',
    recruitmentStatus: 'open',
  });

  await TeamMembership.create({
    projectId: project._id,
    userId: organizerId,
    role: 'organizer',
    projectRole: 'Project Owner',
    status: 'active',
  });

  return project;
}

export async function getProjectDetail(projectId: string, viewerId?: string) {
  assertValidObjectId(projectId, 'project ID');
  const project = await Project.findById(projectId)
    .populate(
      'organizerId',
      'name avatarUrl bio experienceLevel skills preferredRoles githubUrl portfolioUrl'
    )
    .lean();

  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }

  let myApplicationStatus: string | null = null;
  let myMembershipRole: string | null = null;

  if (viewerId) {
    const [application, membership] = await Promise.all([
      Application.findOne({ projectId, applicantId: viewerId }).lean(),
      TeamMembership.findOne({ projectId, userId: viewerId, status: 'active' }).lean(),
    ]);
    myApplicationStatus = application ? application.status : null;
    myMembershipRole = membership ? membership.role : null;
  }

  if (project.visibility === 'private' && !myMembershipRole) {
    throw new AppError('This project is private', 403, 'FORBIDDEN');
  }

  const teamMembers = await TeamMembership.find({ projectId, status: 'active' })
    .populate('userId', 'name avatarUrl experienceLevel skills preferredRoles githubUrl')
    .sort({ role: -1, joinedAt: 1 })
    .lean();

  const teamSkillSet = new Set<string>();
  for (const m of teamMembers) {
    const memberUser = m.userId as unknown as { skills?: string[] } | null;
    for (const s of memberUser?.skills ?? []) {
      teamSkillSet.add(s.toLowerCase());
    }
  }

  const coveredSkills = project.requiredSkills.filter((s) => teamSkillSet.has(s.toLowerCase()));
  const neededSkills = project.requiredSkills.filter((s) => !teamSkillSet.has(s.toLowerCase()));

  return {
    project,
    teamMembers,
    skillCoverage: {
      coveredSkills,
      neededSkills,
      openSpots: Math.max(0, project.teamSize - project.activeMemberCount),
    },
    myApplicationStatus,
    myMembershipRole,
  };
}

export async function updateProject(
  projectId: string,
  organizerId: string,
  updates: Record<string, unknown>
) {
  assertValidObjectId(projectId, 'project ID');
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }
  if (project.organizerId.toString() !== organizerId) {
    throw new AppError('Only the project organizer can edit this project', 403, 'FORBIDDEN');
  }

  if (typeof updates.teamSize === 'number' && updates.teamSize < project.activeMemberCount) {
    throw new AppError(
      `Team size cannot be less than current active members (${project.activeMemberCount})`,
      400,
      'TEAM_SIZE_TOO_SMALL'
    );
  }

  if (updates.applicationDeadline !== undefined) {
    updates.applicationDeadline = updates.applicationDeadline
      ? new Date(String(updates.applicationDeadline))
      : null;
  }

  Object.assign(project, updates);
  if (updates.status === 'completed' && !project.completedAt) {
    project.completedAt = new Date();
    project.recruitmentStatus = 'closed';
  }

  await project.save();
  return project;
}

export async function deleteProject(projectId: string, organizerId: string): Promise<void> {
  assertValidObjectId(projectId, 'project ID');
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }
  if (project.organizerId.toString() !== organizerId) {
    throw new AppError('Only the project organizer can delete this project', 403, 'FORBIDDEN');
  }

  await Promise.all([
    Application.deleteMany({ projectId }),
    TeamMembership.deleteMany({ projectId }),
    Milestone.deleteMany({ projectId }),
    Task.deleteMany({ projectId }),
    ProjectResource.deleteMany({ projectId }),
    ProjectUpdate.deleteMany({ projectId }),
    Project.deleteOne({ _id: projectId }),
  ]);
}
