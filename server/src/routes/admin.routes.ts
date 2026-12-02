import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validateBody } from '../middleware/validation.middleware.js';
import { updateOrderStatusSchema } from '../validators/order.validator.js';
import {
  createCategorySchema,
  createProductSchema,
  updateMaterialSchema,
  updateProductSchema,
  updateSizeChartSchema,
} from '../validators/product.validator.js';

const router = Router();

router.use(requireAuth, requireRole('administrador'));

router.get('/summary', AdminController.summary);
router.get('/products', AdminController.listProducts);
router.post('/products', validateBody(createProductSchema), AdminController.createProduct);
router.put('/products/:id', validateBody(updateProductSchema), AdminController.updateProduct);
router.delete('/products/:id', AdminController.deleteProduct);

router.post('/categories', validateBody(createCategorySchema), AdminController.createCategory);
router.delete('/categories/:id', AdminController.deleteCategory);

router.put(
  '/size-charts/:sizeCode',
  validateBody(updateSizeChartSchema),
  AdminController.updateSizeChart,
);
router.put('/materials/:id', validateBody(updateMaterialSchema), AdminController.updateMaterial);

router.get('/orders', AdminController.listOrders);
router.patch(
  '/orders/:id/status',
  validateBody(updateOrderStatusSchema),
  AdminController.updateOrderStatus,
);

router.get('/users', AdminController.listUsers);
router.get('/designs', AdminController.listDesigns);

export default router;
