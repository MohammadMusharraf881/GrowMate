import { z } from 'zod';

const safeHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL must start with http:// or https://' }
  );

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Task title must be at least 3 characters').max(140),
  description: z.string().trim().max(1000).optional(),
  assigneeId: z.string().trim().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().max(1000).optional(),
  assigneeId: z.string().trim().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

export const updateTaskStatusSchema = z.object({
  status: z.enum(['todo', 'in_progress', 'done']),
});

export const createResourceSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(100),
  type: z.enum(['github', 'figma', 'docs', 'demo', 'other']).default('other'),
  url: safeHttpUrl,
});

export const updateMemberContributionSchema = z.object({
  projectRole: z.string().trim().max(60).optional(),
  contributionSummary: z.string().trim().max(500).optional(),
});

export const createReportSchema = z.object({
  targetType: z.enum(['project', 'user']),
  targetId: z.string().trim().min(1),
  reason: z.enum(['spam', 'harassment', 'misleading', 'inappropriate', 'other']),
  details: z.string().trim().max(1000).optional(),
});
