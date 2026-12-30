import { Application } from '../models/Application.js';
import { Project } from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';
import { createNotification } from './notificationService.js';

export interface ApplyInput {
  roleApplied?: string;
  relevantSkills?: string[];
  introduction?: string;
  whyJoin?: string;
  experience?: string;
  portfolioUrl?: string;
  availability?: string;
  contributionNote: string;
}

export async function applyToProject(projectId: string, applicantId: string, input: ApplyInput) {
  assertValidObjectId(projectId, 'project ID');

  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }
  if (project.status !== 'open' || project.recruitmentStatus !== 'open') {
    throw new AppError('This project is not accepting new applications', 400, 'PROJECT_NOT_OPEN');
  }
  if (project.organizerId.toString() === applicantId) {
    throw new AppError('You cannot apply to your own project', 400, 'SELF_APPLICATION_FORBIDDEN');
  }
  if (project.activeMemberCount >= project.teamSize) {
    throw new AppError('This project team is already full', 400, 'TEAM_FULL');
  }

  const existingMember = await TeamMembership.findOne({
    projectId,
    userId: applicantId,
    status: 'active',
  });
  if (existingMember) {
    throw new AppError('You are already a member of this project', 409, 'ALREADY_MEMBER');
  }

  const existingApp = await Application.findOne({ projectId, applicantId });
  if (existingApp) {
    throw new AppError('You have already applied to this project', 409, 'DUPLICATE_APPLICATION');
  }

  const app = await Application.create({
    projectId,
    applicantId,
    ...input,
    status: 'pending',
  });

  await createNotification({
    userId: project.organizerId,
    type: 'project_application',
    title: 'New Project Application',
    message: `Someone applied for ${input.roleApplied || 'Contributor'} on "${project.title}".`,
    link: `/projects/${project._id}`,
    dedupeKey: `proj_app_${project._id}_${applicantId}`,
  });

  return app;
}

export async function getProjectApplications(projectId: string, organizerId: string) {
  assertValidObjectId(projectId, 'project ID');
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }
  if (project.organizerId.toString() !== organizerId) {
    throw new AppError('Only the organizer can view project applications', 403, 'FORBIDDEN');
  }

  return Application.find({ projectId })
    .populate(
      'applicantId',
      'name avatarUrl bio experienceLevel skills interests preferredRoles githubUrl portfolioUrl'
    )
    .sort({ createdAt: -1 })
    .lean();
}

export async function getMyApplications(applicantId: string) {
  return Application.find({ applicantId })
    .populate('projectId', 'title category status expectedDuration teamSize activeMemberCount')
    .sort({ createdAt: -1 })
    .lean();
}

export async function reviewApplication(
  applicationId: string,
  organizerId: string,
  decision: 'accepted' | 'rejected',
  decisionNote = ''
) {
  assertValidObjectId(applicationId, 'application ID');

  const application = await Application.findById(applicationId);
  if (!application) {
    throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
  }

  const project = await Project.findById(application.projectId);
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }
  if (project.organizerId.toString() !== organizerId) {
    throw new AppError('Only the organizer can review applications', 403, 'FORBIDDEN');
  }
  if (application.status !== 'pending') {
    throw new AppError('This application has already been reviewed', 400, 'ALREADY_REVIEWED');
  }

  if (decision === 'accepted') {
    const updatedProject = await Project.findOneAndUpdate(
      {
        _id: project._id,
        $expr: { $lt: ['$activeMemberCount', '$teamSize'] },
      },
      { $inc: { activeMemberCount: 1 } },
      { new: true }
    );

    if (!updatedProject) {
      throw new AppError('Team has reached maximum capacity', 409, 'TEAM_FULL');
    }

    await TeamMembership.findOneAndUpdate(
      { projectId: project._id, userId: application.applicantId },
      {
        $set: {
          role: 'member',
          projectRole: application.roleApplied || 'Contributor',
          status: 'active',
          joinedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );
  }

  application.status = decision;
  application.decisionNote = decisionNote;
  application.reviewedAt = new Date();
  await application.save();

  await createNotification({
    userId: application.applicantId,
    type: decision === 'accepted' ? 'project_accepted' : 'project_rejected',
    title: decision === 'accepted' ? 'Project Application Accepted' : 'Project Application Update',
    message:
      decision === 'accepted'
        ? `You were accepted into "${project.title}"!`
        : `Your application to "${project.title}" was not accepted.`,
    link: decision === 'accepted' ? `/projects/${project._id}/workspace` : `/projects/${project._id}`,
  });

  return application;
}
