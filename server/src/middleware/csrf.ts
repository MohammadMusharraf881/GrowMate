import { Request, Response, NextFunction } from 'express';
import { isAllowedOrigin } from '../config/origins.js';
import { AppError } from '../utils/AppError.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * CSRF protection for cookie-authenticated endpoints:
 * 1. Validates Origin against allowed origins when present.
 * 2. Requires a custom non-simple header (X-Requested-With: XMLHttpRequest).
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (origin && !isAllowedOrigin(origin)) {
    next(new AppError('Invalid request origin', 403, 'CSRF_ORIGIN_MISMATCH'));
    return;
  }

  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith !== 'XMLHttpRequest') {
    next(new AppError('Missing required CSRF header', 403, 'CSRF_HEADER_MISSING'));
    return;
  }

  next();
}
