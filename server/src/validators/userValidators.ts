import { z } from 'zod';

const safeHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL must start with http:// or https://' }
  );

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  avatarUrl: safeHttpUrl.optional(),
  bio: z.string().trim().max(500, 'Bio cannot exceed 500 characters').optional(),
  experienceLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  interests: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  preferredRoles: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
  availability: z.string().trim().max(80).optional(),
  portfolioUrl: safeHttpUrl.optional(),
  githubUrl: safeHttpUrl.optional(),
  linkedinUrl: safeHttpUrl.optional(),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required to delete your account'),
});
