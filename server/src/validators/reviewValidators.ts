import { z } from 'zod';

const ratingField = z.number().int().min(1).max(5);

export const createReviewSchema = z.object({
  projectId: z.string().trim().min(1, 'Project ID is required'),
  revieweeId: z.string().trim().min(1, 'Collaborator ID is required'),
  overallRating: ratingField,
  communicationRating: ratingField,
  reliabilityRating: ratingField,
  contributionRating: ratingField,
  collaborationRating: ratingField,
  comment: z
    .string()
    .trim()
    .min(10, 'Review comment must be at least 10 characters')
    .max(1200),
});
