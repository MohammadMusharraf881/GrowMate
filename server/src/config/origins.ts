import { env } from './env.js';

const DEV_VITE_ORIGIN_REGEX = /^http:\/\/(localhost|127\.0\.0\.1):517\d$/;

/**
 * Validates whether an incoming request Origin is permitted for CORS and CSRF checks.
 * - Production: strictly matches CLIENT_URL only.
 * - Development / Test: matches CLIENT_URL or local Vite dev ports (5170-5179).
 */
export function isAllowedOrigin(origin: string): boolean {
  const configuredOrigins = env.CLIENT_URL.split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (configuredOrigins.includes(origin)) {
    return true;
  }

  if (env.NODE_ENV !== 'production' && DEV_VITE_ORIGIN_REGEX.test(origin)) {
    return true;
  }

  return false;
}
