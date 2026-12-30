import { Request, Response, NextFunction } from 'express';
import * as applicationService from '../services/applicationService.js';
import { getParam } from '../utils/objectId.js';

export async function apply(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const application = await applicationService.applyToProject(
      getParam(req.params.id),
      req.user!.id,
      req.body
    );
    res.status(201).json({ success: true, data: { application } });
  } catch (err) {
    next(err);
  }
}

export async function listForProject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const applications = await applicationService.getProjectApplications(
      getParam(req.params.id),
      req.user!.id
    );
    res.status(200).json({ success: true, data: { applications } });
  } catch (err) {
    next(err);
  }
}

export async function listMine(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const applications = await applicationService.getMyApplications(req.user!.id);
    res.status(200).json({ success: true, data: { applications } });
  } catch (err) {
    next(err);
  }
}

export async function review(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const application = await applicationService.reviewApplication(
      getParam(req.params.appId),
      req.user!.id,
      req.body.decision,
      req.body.decisionNote
    );
    res.status(200).json({ success: true, data: { application } });
  } catch (err) {
    next(err);
  }
}
