import { Request, Response, NextFunction } from 'express';
import * as collaboratorService from '../services/collaboratorService.js';
import type { ExperienceLevel } from '../models/User.js';
import type { CollaboratorSort } from '../services/collaboratorService.js';
import { getParam } from '../utils/objectId.js';

export async function searchCollaborators(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await collaboratorService.searchCollaborators(
      {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        skill: typeof req.query.skill === 'string' ? req.query.skill : undefined,
        role: typeof req.query.role === 'string' ? req.query.role : undefined,
        availability: typeof req.query.availability === 'string' ? req.query.availability : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        interest: typeof req.query.interest === 'string' ? req.query.interest : undefined,
        experienceLevel:
          typeof req.query.experienceLevel === 'string'
            ? (req.query.experienceLevel as ExperienceLevel)
            : undefined,
        sort:
          typeof req.query.sort === 'string'
            ? (req.query.sort as CollaboratorSort)
            : undefined,
        page: typeof req.query.page === 'string' ? Number(req.query.page) : 1,
        limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : 12,
      },
      req.user?.id
    );
    res.status(200).json({ success: true, data: result.users, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getCollaborator(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await collaboratorService.getCollaboratorById(getParam(req.params.userId));
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
