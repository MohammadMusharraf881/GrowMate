import { z } from 'zod';

export const createInvitationSchema = z.object({
  projectId: z.string().trim().min(1, 'Project is required'),
  inviteeId: z.string().trim().min(1, 'Collaborator is required'),
  roleTitle: z.string().trim().min(2, 'Role title must be at least 2 characters').max(60),
  message: z
    .string()
    .trim()
    .min(10, 'Personal message must be at least 10 characters')
    .max(1200),
});
