import { env } from '../config/env.js';
import type { IUserDocument } from '../models/User.js';

/**
 * Parses and normalizes the server-side ADMIN_EMAILS allowlist.
 * Never exposed to frontend clients or public API responses.
 */
export function getAdminAllowlist(rawAllowlist: string = env.ADMIN_EMAILS): string[] {
  if (!rawAllowlist || !rawAllowlist.trim()) {
    return [];
  }

  const normalized = rawAllowlist
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  return [...new Set(normalized)];
}

/**
 * Checks whether an email address is present in the configured admin allowlist.
 */
export function isEmailInAdminAllowlist(
  email: string,
  rawAllowlist: string = env.ADMIN_EMAILS
): boolean {
  const target = email.trim().toLowerCase();
  if (!target) return false;
  return getAdminAllowlist(rawAllowlist).includes(target);
}

/**
 * Evaluates whether an account is eligible for automatic admin promotion.
 *
 * Security rule: Automatic promotion requires verified email ownership.
 * Because GrowMate does not yet implement email verification, automatic
 * promotion remains disabled (`eligible: false`) until verification exists.
 */
export function canAutoPromoteAccount(
  user: Pick<IUserDocument, 'email' | 'accountStatus' | 'role'> & {
    emailVerified?: boolean;
  },
  rawAllowlist: string = env.ADMIN_EMAILS
): { eligible: boolean; reason?: string } {
  if (user.accountStatus !== 'active') {
    return { eligible: false, reason: 'ACCOUNT_NOT_ACTIVE' };
  }

  if (user.emailVerified !== true) {
    return { eligible: false, reason: 'EMAIL_VERIFICATION_REQUIRED' };
  }

  if (!isEmailInAdminAllowlist(user.email, rawAllowlist)) {
    return { eligible: false, reason: 'NOT_IN_ADMIN_ALLOWLIST' };
  }

  return { eligible: true };
}
