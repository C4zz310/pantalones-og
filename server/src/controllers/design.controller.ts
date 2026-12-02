import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { DesignService } from '../services/design.service.js';

export const DesignController = {
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const design = await DesignService.createDesign(req.user?.userId ?? null, req.body);
      res.status(201).json({ design });
    } catch (err) {
      next(err);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const design = await DesignService.updateDesign(
        Number(req.params.id),
        { userId: req.user!.userId, role: req.user!.role },
        req.body,
      );
      res.json({ design });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const design = await DesignService.getDesignById(
        Number(req.params.id),
        req.user ? { userId: req.user.userId, role: req.user.role } : undefined,
      );
      res.json({ design });
    } catch (err) {
      next(err);
    }
  },

  async listMine(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const designs = await DesignService.listMyDesigns(req.user!.userId);
      res.json({ designs });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await DesignService.deleteDesign(Number(req.params.id), {
        userId: req.user!.userId,
        role: req.user!.role,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};
