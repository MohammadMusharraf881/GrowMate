import { Router } from 'express';
import * as reviewController from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createReviewSchema } from '../validators/reviewValidators.js';

const router = Router();

router.post(
  '/reviews',
  requireAuth,
  validateBody(createReviewSchema),
  reviewController.createReview
);
router.get('/users/:userId/reviews', reviewController.getUserReviews);
router.get('/projects/:projectId/reviews', reviewController.getProjectReviews);
router.patch('/reviews/:id/report', requireAuth, reviewController.reportReview);

export default router;
