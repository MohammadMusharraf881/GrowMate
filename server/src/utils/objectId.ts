import mongoose from 'mongoose';
import { AppError } from './AppError.js';

export function getParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

export function assertValidObjectId(id: string | string[] | undefined, label = 'ID'): string {
  const normalized = getParam(id);
  if (!normalized || !mongoose.Types.ObjectId.isValid(normalized)) {
    throw new AppError(`Invalid ${label}`, 400, 'INVALID_ID');
  }
  return normalized;
}
