import { Router } from 'express';
import * as applicationController from '../controllers/applicationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  createApplicationSchema,
  reviewApplicationSchema,
} from '../validators/applicationValidators.js';

const router = Router();

router.get('/applications/me', requireAuth, applicationController.listMine);
router.post(
  '/projects/:id/applications',
  requireAuth,
  validateBody(createApplicationSchema),
  applicationController.apply
);
router.get('/projects/:id/applications', requireAuth, applicationController.listForProject);
router.patch(
  '/applications/:appId/review',
  requireAuth,
  validateBody(reviewApplicationSchema),
  applicationController.review
);

export default router;
