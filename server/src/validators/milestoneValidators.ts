import { z } from 'zod';

export const createMilestoneSchema = z.object({
  title: z.string().trim().min(3, 'Milestone title must be at least 3 characters').max(140),
  description: z.string().trim().max(1000).optional(),
  assigneeId: z.string().trim().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

export const updateMilestoneSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().max(1000).optional(),
  assigneeId: z.string().trim().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
});

export const updateMilestoneStatusSchema = z.object({
  status: z.enum(['todo', 'in_progress', 'done']),
});
