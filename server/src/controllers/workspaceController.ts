import { Request, Response, NextFunction } from 'express';
import * as workspaceService from '../services/workspaceService.js';
import { Report } from '../models/Report.js';
import { assertValidObjectId, getParam } from '../utils/objectId.js';

export async function getWorkspace(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await workspaceService.getWorkspace(getParam(req.params.id));
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function removeMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await workspaceService.removeTeamMember(
      getParam(req.params.id),
      req.user!.id,
      getParam(req.params.userId)
    );
    res.status(200).json({ success: true, data: { message: 'Member removed from team' } });
  } catch (err) {
    next(err);
  }
}

export async function updateMemberContribution(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const membership = await workspaceService.updateMemberContribution(
      getParam(req.params.id),
      req.user!.id,
      getParam(req.params.userId),
      req.body
    );
    res.status(200).json({ success: true, data: { membership } });
  } catch (err) {
    next(err);
  }
}

export async function createMilestone(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const milestone = await workspaceService.createMilestone(
      getParam(req.params.id),
      req.user!.id,
      req.body
    );
    res.status(201).json({ success: true, data: { milestone } });
  } catch (err) {
    next(err);
  }
}

export async function updateMilestone(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const milestone = await workspaceService.updateMilestone(
      getParam(req.params.id),
      getParam(req.params.milestoneId),
      req.body
    );
    res.status(200).json({ success: true, data: { milestone } });
  } catch (err) {
    next(err);
  }
}

export async function updateMilestoneStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const milestone = await workspaceService.updateAssignedMilestoneStatus(
      getParam(req.params.id),
      getParam(req.params.milestoneId),
      req.user!.id,
      req.body.status
    );
    res.status(200).json({ success: true, data: { milestone } });
  } catch (err) {
    next(err);
  }
}

export async function deleteMilestone(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await workspaceService.deleteMilestone(
      getParam(req.params.id),
      getParam(req.params.milestoneId)
    );
    res.status(200).json({ success: true, data: { message: 'Milestone deleted' } });
  } catch (err) {
    next(err);
  }
}

export async function createUpdate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const update = await workspaceService.createProjectUpdate(
      getParam(req.params.id),
      req.user!.id,
      req.body.content
    );
    res.status(201).json({ success: true, data: { update } });
  } catch (err) {
    next(err);
  }
}

export async function createTask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const task = await workspaceService.createTask(getParam(req.params.id), req.user!.id, req.body);
    res.status(201).json({ success: true, data: { task } });
  } catch (err) {
    next(err);
  }
}

export async function updateTaskStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const task = await workspaceService.updateTaskStatus(
      getParam(req.params.id),
      getParam(req.params.taskId),
      req.user!.id,
      req.body.status
    );
    res.status(200).json({ success: true, data: { task } });
  } catch (err) {
    next(err);
  }
}

export async function deleteTask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await workspaceService.deleteTask(
      getParam(req.params.id),
      getParam(req.params.taskId),
      req.user!.id
    );
    res.status(200).json({ success: true, data: { message: 'Task deleted' } });
  } catch (err) {
    next(err);
  }
}

export async function getMyTasks(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tasks = await workspaceService.getMyAssignedTasks(req.user!.id);
    res.status(200).json({ success: true, data: { tasks } });
  } catch (err) {
    next(err);
  }
}

export async function createResource(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const resource = await workspaceService.createResource(
      getParam(req.params.id),
      req.user!.id,
      req.body
    );
    res.status(201).json({ success: true, data: { resource } });
  } catch (err) {
    next(err);
  }
}

export async function deleteResource(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await workspaceService.deleteResource(
      getParam(req.params.id),
      getParam(req.params.resourceId)
    );
    res.status(200).json({ success: true, data: { message: 'Resource removed' } });
  } catch (err) {
    next(err);
  }
}

export async function createReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    assertValidObjectId(req.body.targetId, 'target ID');
    const report = await Report.create({
      reporterId: req.user!.id,
      targetType: req.body.targetType,
      targetId: req.body.targetId,
      reason: req.body.reason,
      details: req.body.details ?? '',
    });
    res.status(201).json({ success: true, data: { report } });
  } catch (err) {
    next(err);
  }
}
