import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/users', adminController.listUsers);
router.get('/users/:userId', adminController.getUser);
router.delete('/users/:userId', adminController.deleteUser);

export default router;
