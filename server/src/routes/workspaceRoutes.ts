import { Router } from 'express';
import * as workspaceController from '../controllers/workspaceController.js';
import {
  requireAuth,
  requireProjectMember,
  requireProjectOrganizer,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  createMilestoneSchema,
  updateMilestoneSchema,
  updateMilestoneStatusSchema,
} from '../validators/milestoneValidators.js';
import { createProjectUpdateSchema } from '../validators/projectValidators.js';
import {
  createReportSchema,
  createResourceSchema,
  createTaskSchema,
  updateMemberContributionSchema,
  updateTaskStatusSchema,
} from '../validators/workspaceValidators.js';

const router = Router();

router.get('/tasks/me', requireAuth, workspaceController.getMyTasks);
router.post('/reports', requireAuth, validateBody(createReportSchema), workspaceController.createReport);

router.get('/projects/:id/workspace', requireAuth, requireProjectMember, workspaceController.getWorkspace);

router.delete(
  '/projects/:id/team/:userId',
  requireAuth,
  requireProjectOrganizer,
  workspaceController.removeMember
);

router.patch(
  '/projects/:id/team/:userId/contribution',
  requireAuth,
  requireProjectMember,
  validateBody(updateMemberContributionSchema),
  workspaceController.updateMemberContribution
);

router.post(
  '/projects/:id/milestones',
  requireAuth,
  requireProjectOrganizer,
  validateBody(createMilestoneSchema),
  workspaceController.createMilestone
);

router.patch(
  '/projects/:id/milestones/:milestoneId',
  requireAuth,
  requireProjectOrganizer,
  validateBody(updateMilestoneSchema),
  workspaceController.updateMilestone
);

router.patch(
  '/projects/:id/milestones/:milestoneId/status',
  requireAuth,
  requireProjectMember,
  validateBody(updateMilestoneStatusSchema),
  workspaceController.updateMilestoneStatus
);

router.delete(
  '/projects/:id/milestones/:milestoneId',
  requireAuth,
  requireProjectOrganizer,
  workspaceController.deleteMilestone
);

router.post(
  '/projects/:id/tasks',
  requireAuth,
  requireProjectMember,
  validateBody(createTaskSchema),
  workspaceController.createTask
);

router.patch(
  '/projects/:id/tasks/:taskId/status',
  requireAuth,
  requireProjectMember,
  validateBody(updateTaskStatusSchema),
  workspaceController.updateTaskStatus
);

router.delete(
  '/projects/:id/tasks/:taskId',
  requireAuth,
  requireProjectMember,
  workspaceController.deleteTask
);

router.post(
  '/projects/:id/resources',
  requireAuth,
  requireProjectMember,
  validateBody(createResourceSchema),
  workspaceController.createResource
);

router.delete(
  '/projects/:id/resources/:resourceId',
  requireAuth,
  requireProjectMember,
  workspaceController.deleteResource
);

router.post(
  '/projects/:id/updates',
  requireAuth,
  requireProjectMember,
  validateBody(createProjectUpdateSchema),
  workspaceController.createUpdate
);

export default router;
