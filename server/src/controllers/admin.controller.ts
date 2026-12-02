import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AdminService } from '../services/admin.service.js';

export const AdminController = {
  async summary(_req: Request, res: Response, next: NextFunction) {
    try {
      const summary = await AdminService.getDashboardSummary();
      res.json({ summary });
    } catch (err) {
      next(err);
    }
  },

  async listProducts(_req: Request, res: Response, next: NextFunction) {
    try {
      const products = await AdminService.listProducts();
      res.json({ products });
    } catch (err) {
      next(err);
    }
  },

  async createProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await AdminService.createProduct(req.body);
      res.status(201).json({ product });
    } catch (err) {
      next(err);
    }
  },

  async updateProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await AdminService.updateProduct(Number(req.params.id), req.body);
      res.json({ product });
    } catch (err) {
      next(err);
    }
  },

  async deleteProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AdminService.deleteProduct(Number(req.params.id));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async createCategory(req: Request, res: Response, next: NextFunction) {
    try {
      const category = await AdminService.createCategory(req.body);
      res.status(201).json({ category });
    } catch (err) {
      next(err);
    }
  },

  async deleteCategory(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AdminService.deleteCategory(Number(req.params.id));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async updateSizeChart(req: Request, res: Response, next: NextFunction) {
    try {
      const sizeChart = await AdminService.updateSizeChart(String(req.params.sizeCode), req.body);
      res.json({ sizeChart });
    } catch (err) {
      next(err);
    }
  },

  async updateMaterial(req: Request, res: Response, next: NextFunction) {
    try {
      const material = await AdminService.updateMaterial(Number(req.params.id), req.body);
      res.json({ material });
    } catch (err) {
      next(err);
    }
  },

  async listOrders(_req: Request, res: Response, next: NextFunction) {
    try {
      const orders = await AdminService.listOrders();
      res.json({ orders });
    } catch (err) {
      next(err);
    }
  },

  async updateOrderStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const order = await AdminService.updateOrderStatus(
        Number(req.params.id),
        req.body.status,
        req.user!.userId,
        req.body.note,
      );
      res.json({ order });
    } catch (err) {
      next(err);
    }
  },

  async listUsers(_req: Request, res: Response, next: NextFunction) {
    try {
      const users = await AdminService.listUsers();
      res.json({ users });
    } catch (err) {
      next(err);
    }
  },

  async listDesigns(_req: Request, res: Response, next: NextFunction) {
    try {
      const designs = await AdminService.listDesigns();
      res.json({ designs });
    } catch (err) {
      next(err);
    }
  },
};
