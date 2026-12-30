import { z } from 'zod';

const safeOptionalUrl = z
  .string()
  .trim()
  .optional()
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

export const createApplicationSchema = z.object({
  roleApplied: z.string().trim().max(60).optional(),
  relevantSkills: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  introduction: z.string().trim().max(800).optional(),
  whyJoin: z.string().trim().max(800).optional(),
  experience: z.string().trim().max(800).optional(),
  portfolioUrl: safeOptionalUrl,
  availability: z.string().trim().max(80).optional(),
  contributionNote: z
    .string()
    .trim()
    .min(15, 'Please explain how you can contribute (at least 15 characters)')
    .max(1500),
});

export const reviewApplicationSchema = z.object({
  decision: z.enum(['accepted', 'rejected']),
  decisionNote: z.string().trim().max(500).optional(),
});
