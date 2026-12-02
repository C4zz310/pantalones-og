import { Router } from 'express';
import { DesignController } from '../controllers/design.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validation.middleware.js';
import { saveDesignSchema } from '../validators/design.validator.js';

const router = Router();

router.get('/mine', requireAuth, DesignController.listMine);
router.post('/', optionalAuth, validateBody(saveDesignSchema), DesignController.create);
router.get('/:id', optionalAuth, DesignController.getById);
router.put('/:id', requireAuth, validateBody(saveDesignSchema), DesignController.update);
router.delete('/:id', requireAuth, DesignController.remove);

export default router;
