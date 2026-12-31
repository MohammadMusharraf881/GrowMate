import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { deleteAccountSchema, updateProfileSchema } from '../validators/userValidators.js';

const router = Router();

router.get('/collaborators', optionalAuth, userController.listCollaborators);
router.get('/me/projects', requireAuth, userController.getMyProjects);
router.get('/me/saved-projects', requireAuth, userController.getSavedProjects);
router.post('/me/saved-projects/:projectId', requireAuth, userController.saveProject);
router.delete('/me/saved-projects/:projectId', requireAuth, userController.unsaveProject);
router.patch('/me', requireAuth, validateBody(updateProfileSchema), userController.updateMe);
router.delete('/me', requireAuth, validateBody(deleteAccountSchema), userController.deleteMe);
router.get('/:id', userController.getProfile);

export default router;
