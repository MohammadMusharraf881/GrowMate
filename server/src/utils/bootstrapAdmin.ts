import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { AppError } from './AppError.js';
import {
  getAdminAllowlist,
  isEmailInAdminAllowlist,
} from '../services/adminAllowlistService.js';

const emailSchema = z.string().trim().toLowerCase().email('A valid email address is required');

export interface BootstrapAdminResult {
  userId: string;
  email: string;
  name: string;
  alreadyAdmin: boolean;
}

export interface PromoteAdminOptions {
  enforceAllowlist?: boolean;
  allowlistRaw?: string;
}

/**
 * Promotes an existing active user to administrator without modifying credentials or creating accounts.
 * Enforces ADMIN_EMAILS allowlist when configured or explicitly required.
 */
export async function promoteUserToAdmin(
  rawEmail: string,
  options: PromoteAdminOptions = {}
): Promise<BootstrapAdminResult> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) {
    throw new AppError(
      parsed.error.issues[0]?.message || 'Invalid email address',
      400,
      'INVALID_EMAIL'
    );
  }

  const email = parsed.data;
  const allowlist = getAdminAllowlist(options.allowlistRaw);
  const shouldEnforceAllowlist = options.enforceAllowlist ?? allowlist.length > 0;

  if (shouldEnforceAllowlist && !isEmailInAdminAllowlist(email, options.allowlistRaw)) {
    throw new AppError(
      `Email "${email}" is not in the configured ADMIN_EMAILS allowlist.`,
      403,
      'NOT_IN_ADMIN_ALLOWLIST'
    );
  }

  const user = await User.findOne({ email, accountStatus: 'active' });
  if (!user) {
    throw new AppError(
      `No active user found with email "${email}". Register the account first.`,
      404,
      'USER_NOT_FOUND'
    );
  }

  if (user.role === 'admin') {
    return {
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      alreadyAdmin: true,
    };
  }

  await User.updateOne({ _id: user._id }, { $set: { role: 'admin' } });
  console.info(`[ADMIN_AUDIT] Promoted user ${user._id.toString()} (${user.email}) to admin.`);

  return {
    userId: user._id.toString(),
    email: user.email,
    name: user.name,
    alreadyAdmin: false,
  };
}

export function parseEmailArg(argv: string[]): string {
  const flagIdx = argv.indexOf('--email');
  if (flagIdx !== -1 && argv[flagIdx + 1]) {
    return argv[flagIdx + 1]!;
  }
  const eqArg = argv.find((a) => a.startsWith('--email='));
  if (eqArg) {
    return eqArg.slice('--email='.length);
  }
  return argv[0] ?? '';
}

async function runCli(): Promise<void> {
  const rawEmail = parseEmailArg(process.argv.slice(2));
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) {
    console.error(
      'Usage: npm run bootstrap-admin:prod --workspace=server -- --email user@example.com'
    );
    process.exit(1);
  }

  if (!isEmailInAdminAllowlist(parsed.data)) {
    console.error(
      `Email "${parsed.data}" is not in the configured ADMIN_EMAILS allowlist. Update ADMIN_EMAILS first.`
    );
    process.exit(1);
  }

  await connectDatabase();
  try {
    const existing = await User.findOne({
      email: parsed.data,
      accountStatus: 'active',
    }).select('name email role');

    if (!existing) {
      console.error(`No active user found with email "${parsed.data}".`);
      process.exitCode = 1;
      return;
    }

    if (existing.role === 'admin') {
      console.info(`User "${existing.email}" is already an administrator. No changes made.`);
      return;
    }

    const rl = readline.createInterface({ input, output });
    try {
      const answer = await rl.question(
        `Promote "${existing.name}" (${existing.email}) to administrator? Type "yes" to confirm: `
      );
      if (answer.trim().toLowerCase() !== 'yes') {
        console.info('Promotion cancelled.');
        return;
      }
    } finally {
      rl.close();
    }

    const result = await promoteUserToAdmin(parsed.data, { enforceAllowlist: true });
    console.info(`Successfully promoted "${result.name}" (${result.email}) to administrator.`);
  } finally {
    await disconnectDatabase();
  }
}

const isMain =
  Boolean(process.argv[1]) &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]!);
if (isMain) {
  runCli().catch((err) => {
    console.error('Administrator bootstrap failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
