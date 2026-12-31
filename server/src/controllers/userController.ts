import { Request, Response, NextFunction } from 'express';
import * as userService from '../services/userService.js';
import { deleteUserAccount } from '../services/accountDeletionService.js';
import { clearAuthCookies } from '../utils/jwt.js';
import type { ExperienceLevel } from '../models/User.js';
import { getParam } from '../utils/objectId.js';

export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await userService.getUserProfile(getParam(req.params.id));
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.updateMyProfile(req.user!.id, req.body);
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}

export async function deleteMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await deleteUserAccount(req.user!.id, {
      actorRole: 'self',
      password: req.body.password,
    });
    clearAuthCookies(res);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getMyProjects(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const projects = await userService.getMyProjects(req.user!.id);
    res.status(200).json({ success: true, data: { projects } });
  } catch (err) {
    next(err);
  }
}

export async function listCollaborators(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const users = await userService.listCollaborators(
      {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        skill: typeof req.query.skill === 'string' ? req.query.skill : undefined,
        role: typeof req.query.role === 'string' ? req.query.role : undefined,
        experienceLevel:
          typeof req.query.experienceLevel === 'string'
            ? (req.query.experienceLevel as ExperienceLevel)
            : undefined,
      },
      req.user?.id
    );
    res.status(200).json({ success: true, data: { users } });
  } catch (err) {
    next(err);
  }
}

export async function getSavedProjects(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projects = await userService.getSavedProjects(req.user!.id);
    res.status(200).json({ success: true, data: { projects } });
  } catch (err) {
    next(err);
  }
}

export async function saveProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.toggleSavedProject(
      req.user!.id,
      getParam(req.params.projectId),
      true
    );
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}

export async function unsaveProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await userService.toggleSavedProject(
      req.user!.id,
      getParam(req.params.projectId),
      false
    );
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}
