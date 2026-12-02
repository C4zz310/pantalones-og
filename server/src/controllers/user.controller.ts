import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { UserService } from '../services/user.service.js';

export const UserController = {
  async getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const profile = await UserService.getProfile(req.user!.userId);
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const profile = await UserService.updateProfile(req.user!.userId, req.body);
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  },

  async getDesigns(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const designs = await UserService.getUserDesigns(req.user!.userId);
      res.json({ designs });
    } catch (err) {
      next(err);
    }
  },

  async getOrders(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const orders = await UserService.getUserOrders(req.user!.userId);
      res.json({ orders });
    } catch (err) {
      next(err);
    }
  },
};
