import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Always load server/.env regardless of the working directory
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z
    .string()
    .trim()
    .transform((val) => (val === '' ? 'http://localhost:5173' : val))
    .default('http://localhost:5173')
    .refine(
      (val) =>
        val
          .split(',')
          .map((u) => u.trim())
          .filter(Boolean)
          .every((u) => z.string().url().safeParse(u).success),
      { message: 'CLIENT_URL must contain valid http(s) URLs (comma-separated if multiple)' }
    ),
  MONGODB_URI: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (process.env.NODE_ENV === 'test') return true;
        return Boolean(val && (val.startsWith('mongodb://') || val.startsWith('mongodb+srv://')));
      },
      { message: 'MONGODB_URI must be a valid mongodb:// or mongodb+srv:// connection string' }
    ),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev-growmate-access-secret-change-in-prod'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev-growmate-refresh-secret-change-in-prod'),
  ADMIN_EMAILS: z
    .string()
    .optional()
    .default('')
    .refine(
      (val) => {
        const entries = val
          .split(',')
          .map((e) => e.trim())
          .filter(Boolean);
        return entries.every((e) => z.string().email().safeParse(e).success);
      },
      { message: 'ADMIN_EMAILS must be a comma-separated list of valid email addresses' }
    ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
