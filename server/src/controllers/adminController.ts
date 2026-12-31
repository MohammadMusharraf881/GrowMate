import { Request, Response, NextFunction } from 'express';
import * as adminService from '../services/adminService.js';
import type { UserRole } from '../models/User.js';
import { getParam } from '../utils/objectId.js';

export async function listUsers(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const roleParam = req.query.role;
    const role: UserRole | undefined =
      roleParam === 'admin' || roleParam === 'user' ? roleParam : undefined;
    const sort = req.query.sort === 'oldest' ? 'oldest' : 'newest';

    const result = await adminService.listAdminUsers({
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
      role,
      sort,
      page: typeof req.query.page === 'string' ? Number(req.query.page) : 1,
      limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : 10,
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await adminService.getAdminUserDetails(getParam(req.params.userId));
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const targetId = getParam(req.params.userId);
    const result = await adminService.deleteUserByAdmin(targetId, req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
