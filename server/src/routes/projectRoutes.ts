import { Router } from 'express';
import * as projectController from '../controllers/projectController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createProjectSchema, updateProjectSchema } from '../validators/projectValidators.js';

const router = Router();

router.get('/', projectController.list);
router.post('/', requireAuth, validateBody(createProjectSchema), projectController.create);
router.get('/:id', optionalAuth, projectController.getById);
router.patch('/:id', requireAuth, validateBody(updateProjectSchema), projectController.update);
router.delete('/:id', requireAuth, projectController.remove);

export default router;
