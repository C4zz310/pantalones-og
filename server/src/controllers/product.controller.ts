import type { NextFunction, Request, Response } from 'express';
import { ProductService } from '../services/product.service.js';

export const ProductController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const products = await ProductService.listProducts({
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        cut: typeof req.query.cut === 'string' ? req.query.cut : undefined,
        material: typeof req.query.material === 'string' ? req.query.material : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
      });
      res.json({ products });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await ProductService.getProductById(Number(req.params.id));
      res.json({ product });
    } catch (err) {
      next(err);
    }
  },

  async getMetadata(_req: Request, res: Response, next: NextFunction) {
    try {
      const meta = await ProductService.getCatalogMetadata();
      res.json(meta);
    } catch (err) {
      next(err);
    }
  },
};
