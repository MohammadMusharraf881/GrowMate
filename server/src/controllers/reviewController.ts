import { Request, Response, NextFunction } from 'express';
import * as reviewService from '../services/reviewService.js';
import { getParam } from '../utils/objectId.js';

export async function createReview(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const review = await reviewService.createReview(req.user!.id, req.body);
    res.status(201).json({ success: true, data: { review } });
  } catch (err) {
    next(err);
  }
}

export async function getUserReviews(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await reviewService.getUserReviews(getParam(req.params.userId));
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getProjectReviews(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await reviewService.getProjectReviews(getParam(req.params.projectId));
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function reportReview(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await reviewService.reportReview(getParam(req.params.id), req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
