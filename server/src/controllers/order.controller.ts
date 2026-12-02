import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { OrderService } from '../services/order.service.js';

function getCartOwner(req: AuthenticatedRequest) {
  if (req.user?.userId) {
    return { userId: req.user.userId };
  }
  const sessionKey = (req.headers['x-cart-session'] as string | undefined) || 'guest-default';
  return { sessionKey };
}

export const OrderController = {
  async getCart(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const cart = await OrderService.getCart(getCartOwner(req));
      res.json(cart);
    } catch (err) {
      next(err);
    }
  },

  async addToCart(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const cart = await OrderService.addToCart(getCartOwner(req), req.body);
      res.status(201).json(cart);
    } catch (err) {
      next(err);
    }
  },

  async updateCartItem(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const cart = await OrderService.updateCartItem(
        getCartOwner(req),
        Number(req.params.itemId),
        req.body.quantity,
      );
      res.json(cart);
    } catch (err) {
      next(err);
    }
  },

  async removeCartItem(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const cart = await OrderService.removeCartItem(getCartOwner(req), Number(req.params.itemId));
      res.json(cart);
    } catch (err) {
      next(err);
    }
  },

  async createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const order = await OrderService.createOrder(getCartOwner(req), req.body);
      res.status(201).json({ order });
    } catch (err) {
      next(err);
    }
  },

  async getOrderById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const order = await OrderService.getOrderById(
        Number(req.params.id),
        req.user ? { userId: req.user.userId, role: req.user.role } : undefined,
      );
      res.json({ order });
    } catch (err) {
      next(err);
    }
  },

  async listMyOrders(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const orders = await OrderService.listUserOrders(req.user!.userId);
      res.json({ orders });
    } catch (err) {
      next(err);
    }
  },
};
