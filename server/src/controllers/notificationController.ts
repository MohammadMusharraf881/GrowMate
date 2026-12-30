import { Request, Response, NextFunction } from 'express';
import * as notificationService from '../services/notificationService.js';
import { getParam } from '../utils/objectId.js';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : 1;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 20;
    const data = await notificationService.listNotifications(req.user!.id, page, limit);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const notification = await notificationService.markNotificationRead(
      getParam(req.params.id),
      req.user!.id
    );
    res.status(200).json({ success: true, data: { notification } });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await notificationService.markAllNotificationsRead(req.user!.id);
    res.status(200).json({ success: true, data: { message: 'All notifications marked read' } });
  } catch (err) {
    next(err);
  }
}
