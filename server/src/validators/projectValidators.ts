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

export const projectCategoryEnum = z.enum([
  'web_development',
  'mobile_applications',
  'ai_ml',
  'data_science',
  'open_source',
  'startup_ideas',
  'research',
  'creative_projects',
  'content_media',
  'social_impact',
  'other',
  'technology',
  'creative',
  'business',
  'community',
  'hobby',
]);

const requiredRoleSchema = z.object({
  title: z.string().trim().min(1).max(60),
  count: z.coerce.number().int().min(1).max(10).default(1),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(120),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(5000),
  problemStatement: z.string().trim().max(2000).optional(),
  proposedSolution: z.string().trim().max(2000).optional(),
  category: projectCategoryEnum,
  requiredSkills: z.array(z.string().trim().min(1).max(40)).min(1, 'Add at least 1 skill').max(15),
  requiredRoles: z.array(requiredRoleSchema).max(10).optional(),
  preferredExperienceLevel: z.enum(['any', 'beginner', 'intermediate', 'advanced']).optional(),
  preferredAvailability: z.string().trim().max(80).optional(),
  weeklyCommitment: z.string().trim().max(60).optional(),
  collaborationType: z
    .enum(['voluntary', 'paid', 'open_source', 'startup_exploration', 'other'])
    .optional(),
  termsDetails: z.string().trim().max(1000).optional(),
  whatYouGain: z.string().trim().max(1500).optional(),
  goals: z.array(z.string().trim().min(1).max(160)).max(10).optional(),
  expectedDuration: z.string().trim().min(2, 'Expected duration is required').max(60),
  teamSize: z.coerce.number().int().min(2, 'Team size must be at least 2').max(20),
  applicationDeadline: z.string().datetime().nullable().optional(),
  stage: z.enum(['idea', 'planning', 'building', 'testing', 'launched']).optional(),
  visibility: z.enum(['public', 'private']).optional(),
  coverImageUrl: safeOptionalUrl,
  githubUrl: safeOptionalUrl,
  demoUrl: safeOptionalUrl,
  referenceUrl: safeOptionalUrl,
});

export const updateProjectSchema = z.object({
  title: z.string().trim().min(5).max(120).optional(),
  description: z.string().trim().min(20).max(5000).optional(),
  problemStatement: z.string().trim().max(2000).optional(),
  proposedSolution: z.string().trim().max(2000).optional(),
  category: projectCategoryEnum.optional(),
  requiredSkills: z.array(z.string().trim().min(1).max(40)).min(1).max(15).optional(),
  requiredRoles: z.array(requiredRoleSchema).max(10).optional(),
  preferredExperienceLevel: z.enum(['any', 'beginner', 'intermediate', 'advanced']).optional(),
  preferredAvailability: z.string().trim().max(80).optional(),
  weeklyCommitment: z.string().trim().max(60).optional(),
  collaborationType: z
    .enum(['voluntary', 'paid', 'open_source', 'startup_exploration', 'other'])
    .optional(),
  termsDetails: z.string().trim().max(1000).optional(),
  whatYouGain: z.string().trim().max(1500).optional(),
  goals: z.array(z.string().trim().min(1).max(160)).max(10).optional(),
  expectedDuration: z.string().trim().min(2).max(60).optional(),
  teamSize: z.coerce.number().int().min(2).max(20).optional(),
  applicationDeadline: z.string().datetime().nullable().optional(),
  stage: z.enum(['idea', 'planning', 'building', 'testing', 'launched']).optional(),
  recruitmentStatus: z.enum(['open', 'paused', 'closed']).optional(),
  visibility: z.enum(['public', 'private']).optional(),
  coverImageUrl: safeOptionalUrl,
  githubUrl: safeOptionalUrl,
  demoUrl: safeOptionalUrl,
  referenceUrl: safeOptionalUrl,
  status: z.enum(['open', 'in_progress', 'completed']).optional(),
  outcomeSummary: z.string().trim().max(2000).optional(),
  outcomeUrl: safeOptionalUrl,
  showcaseScreenshots: z.array(z.string().trim().url()).max(6).optional(),
});

export const createProjectUpdateSchema = z.object({
  content: z.string().trim().min(2, 'Update cannot be empty').max(2000),
});
