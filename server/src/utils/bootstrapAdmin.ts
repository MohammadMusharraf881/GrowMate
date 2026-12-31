import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { AppError } from './AppError.js';

const emailSchema = z.string().trim().toLowerCase().email('A valid email address is required');

export interface BootstrapAdminResult {
  userId: string;
  email: string;
  name: string;
  alreadyAdmin: boolean;
}

/**
 * Promotes an existing active user to administrator without modifying credentials or creating accounts.
 */
export async function promoteUserToAdmin(rawEmail: string): Promise<BootstrapAdminResult> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) {
    throw new AppError(
      parsed.error.issues[0]?.message || 'Invalid email address',
      400,
      'INVALID_EMAIL'
    );
  }

  const email = parsed.data;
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

  return {
    userId: user._id.toString(),
    email: user.email,
    name: user.name,
    alreadyAdmin: false,
  };
}

function parseEmailArg(argv: string[]): string {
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
      'Usage: npm run bootstrap-admin --workspace=server -- --email user@example.com'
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

    const result = await promoteUserToAdmin(parsed.data);
    console.info(`Successfully promoted "${result.name}" (${result.email}) to administrator.`);
  } finally {
    await disconnectDatabase();
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  runCli().catch((err) => {
    console.error('Administrator bootstrap failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
