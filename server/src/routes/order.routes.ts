import { Router } from 'express';
import { OrderController } from '../controllers/order.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validation.middleware.js';
import {
  addCartItemSchema,
  createOrderSchema,
  updateCartItemSchema,
} from '../validators/order.validator.js';

const router = Router();

router.get('/cart', optionalAuth, OrderController.getCart);
router.post('/cart/items', optionalAuth, validateBody(addCartItemSchema), OrderController.addToCart);
router.patch(
  '/cart/items/:itemId',
  optionalAuth,
  validateBody(updateCartItemSchema),
  OrderController.updateCartItem,
);
router.delete('/cart/items/:itemId', optionalAuth, OrderController.removeCartItem);

router.get('/mine', requireAuth, OrderController.listMyOrders);
router.post('/', optionalAuth, validateBody(createOrderSchema), OrderController.createOrder);
router.get('/:id', optionalAuth, OrderController.getOrderById);

export default router;
