import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as invitationController from '../controllers/invitationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createInvitationSchema } from '../validators/invitationValidators.js';
import { env } from '../config/env.js';

const router = Router();

const inviteLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    success: false,
    error: {
      code: 'INVITATION_RATE_LIMIT',
      message: 'Too many invitations sent. Please wait before sending more.',
    },
  },
});

router.post(
  '/',
  requireAuth,
  inviteLimiter,
  validateBody(createInvitationSchema),
  invitationController.sendInvitation
);
router.get('/received', requireAuth, invitationController.getReceivedInvitations);
router.get('/sent', requireAuth, invitationController.getSentInvitations);
router.patch('/:id/accept', requireAuth, invitationController.acceptInvitation);
router.patch('/:id/decline', requireAuth, invitationController.declineInvitation);
router.patch('/:id/withdraw', requireAuth, invitationController.withdrawInvitation);

export default router;
