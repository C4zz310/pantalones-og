import { Router } from 'express';
import { ProductController } from '../controllers/product.controller.js';

const router = Router();

router.get('/metadata', ProductController.getMetadata);
router.get('/', ProductController.list);
router.get('/:id', ProductController.getById);

export default router;
