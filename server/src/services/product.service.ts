import { CatalogMetaModel } from '../models/catalogMeta.model.js';
import { CategoryModel } from '../models/category.model.js';
import { ProductModel } from '../models/product.model.js';
import { AppError } from '../utils/errors.js';

export const ProductService = {
  async listProducts(filters?: {
    category?: string;
    cut?: string;
    material?: string;
    search?: string;
    includeUnavailable?: boolean;
  }) {
    return ProductModel.findAll(filters);
  },

  async getProductById(id: number) {
    const product = await ProductModel.findById(id);
    if (!product) throw new AppError('Producto no encontrado', 404);
    return product;
  },

  async getCatalogMetadata() {
    const [categories, materials, patterns, sizeCharts] = await Promise.all([
      CategoryModel.findAll(),
      CatalogMetaModel.getMaterials(),
      CatalogMetaModel.getPatterns(),
      CatalogMetaModel.getSizesAndCharts(),
    ]);
    return { categories, materials, patterns, sizeCharts };
  },
};
