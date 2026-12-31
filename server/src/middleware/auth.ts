import { Request, Response, NextFunction } from 'express';
import { ACCESS_TOKEN_COOKIE, verifyAccessToken } from '../utils/jwt.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';
import { Project } from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { User } from '../models/User.js';

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined;
  if (!token) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const dbUser = await User.findById(payload.id)
      .select('role accountStatus email name')
      .lean();

    if (!dbUser || dbUser.accountStatus !== 'active') {
      next(new AppError('Invalid or inactive account session', 401, 'UNAUTHORIZED'));
      return;
    }

    req.user = {
      id: payload.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role ?? 'user',
    };
    next();
  } catch {
    next(new AppError('Invalid or expired session', 401, 'INVALID_TOKEN'));
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    return;
  }
  if (req.user.role !== 'admin') {
    next(new AppError('Administrator privileges required', 403, 'ADMIN_REQUIRED'));
    return;
  }
  next();
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined;
  if (token) {
    try {
      req.user = verifyAccessToken(token);
    } catch {
      // Ignore invalid optional token
    }
  }
  next();
}

export async function requireProjectOrganizer(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const projectId = assertValidObjectId(req.params.id, 'project ID');
    const project = await Project.findById(projectId);
    if (!project) {
      throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
    }

    if (project.organizerId.toString() !== req.user.id) {
      throw new AppError('Only the project organizer can perform this action', 403, 'FORBIDDEN');
    }

    req.project = project;
    next();
  } catch (err) {
    next(err);
  }
}

export async function requireProjectMember(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const projectId = assertValidObjectId(req.params.id, 'project ID');
    const membership = await TeamMembership.findOne({
      projectId,
      userId: req.user.id,
      status: 'active',
    });

    if (!membership) {
      throw new AppError('Active team membership required', 403, 'FORBIDDEN');
    }

    next();
  } catch (err) {
    next(err);
  }
}
