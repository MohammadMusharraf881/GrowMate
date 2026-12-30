import { Router } from 'express';
import * as collaboratorController from '../controllers/collaboratorController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, collaboratorController.searchCollaborators);
router.get('/:userId', optionalAuth, collaboratorController.getCollaborator);

export default router;
