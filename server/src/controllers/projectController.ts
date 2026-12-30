import { Request, Response, NextFunction } from 'express';
import * as projectService from '../services/projectService.js';
import type {
  CollaborationType,
  PreferredExperienceLevel,
  ProjectCategory,
  ProjectStatus,
  RecruitmentStatus,
} from '../models/Project.js';
import { getParam } from '../utils/objectId.js';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await projectService.listProjects({
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
      category: typeof req.query.category === 'string' ? (req.query.category as ProjectCategory) : undefined,
      skill: typeof req.query.skill === 'string' ? req.query.skill : undefined,
      status: typeof req.query.status === 'string' ? (req.query.status as ProjectStatus) : undefined,
      experienceLevel:
        typeof req.query.experienceLevel === 'string'
          ? (req.query.experienceLevel as PreferredExperienceLevel)
          : undefined,
      collaborationType:
        typeof req.query.collaborationType === 'string'
          ? (req.query.collaborationType as CollaborationType)
          : undefined,
      recruitmentStatus:
        typeof req.query.recruitmentStatus === 'string'
          ? (req.query.recruitmentStatus as RecruitmentStatus)
          : undefined,
      page: typeof req.query.page === 'string' ? Number(req.query.page) : undefined,
      limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined,
    });
    res.status(200).json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await projectService.createProject(req.user!.id, req.body);
    res.status(201).json({ success: true, data: { project } });
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const detail = await projectService.getProjectDetail(getParam(req.params.id), req.user?.id);
    res.status(200).json({ success: true, data: detail });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const project = await projectService.updateProject(getParam(req.params.id), req.user!.id, req.body);
    res.status(200).json({ success: true, data: { project } });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await projectService.deleteProject(getParam(req.params.id), req.user!.id);
    res.status(200).json({ success: true, data: { message: 'Project deleted' } });
  } catch (err) {
    next(err);
  }
}
