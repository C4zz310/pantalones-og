import { query } from '../config/database.js';
import { CatalogMetaModel } from '../models/catalogMeta.model.js';
import { CategoryModel } from '../models/category.model.js';
import { DesignModel } from '../models/design.model.js';
import { OrderModel } from '../models/order.model.js';
import { ProductModel } from '../models/product.model.js';
import { UserModel } from '../models/user.model.js';
import { AppError } from '../utils/errors.js';

export const AdminService = {
  async getDashboardSummary() {
    const [ordersRes, usersRes, productsRes, designsRes, salesRes] = await Promise.all([
      query<{ count: string }>('SELECT COUNT(*)::text AS count FROM orders'),
      query<{ count: string }>('SELECT COUNT(*)::text AS count FROM users'),
      query<{ count: string }>('SELECT COUNT(*)::text AS count FROM products WHERE is_available = TRUE'),
      query<{ count: string }>('SELECT COUNT(*)::text AS count FROM designs'),
      query<{ total: string }>(
        "SELECT COALESCE(SUM(total_cop), 0)::text AS total FROM orders WHERE status <> 'cancelado'",
      ),
    ]);

    return {
      totalOrders: Number(ordersRes.rows[0]?.count ?? 0),
      totalUsers: Number(usersRes.rows[0]?.count ?? 0),
      availableProducts: Number(productsRes.rows[0]?.count ?? 0),
      customDesigns: Number(designsRes.rows[0]?.count ?? 0),
      totalSalesCop: Number(salesRes.rows[0]?.total ?? 0),
    };
  },

  async listProducts() {
    return ProductModel.findAll({ includeUnavailable: true });
  },

  async createProduct(input: Parameters<typeof ProductModel.create>[0]) {
    return ProductModel.create(input);
  },

  async updateProduct(id: number, input: Parameters<typeof ProductModel.update>[1]) {
    const updated = await ProductModel.update(id, input);
    if (!updated) throw new AppError('Producto no encontrado', 404);
    return updated;
  },

  async deleteProduct(id: number) {
    const deleted = await ProductModel.delete(id);
    if (!deleted) throw new AppError('Producto no encontrado', 404);
    return { deleted: true };
  },

  async createCategory(input: { slug: string; name: string; description?: string }) {
    return CategoryModel.create(input);
  },

  async deleteCategory(id: number) {
    await CategoryModel.delete(id);
    return { deleted: true };
  },

  async updateSizeChart(
    sizeCode: string,
    input: Parameters<typeof CatalogMetaModel.updateSizeChart>[1],
  ) {
    const updated = await CatalogMetaModel.updateSizeChart(sizeCode, input);
    if (!updated) throw new AppError('Talla no encontrada', 404);
    return updated;
  },

  async updateMaterial(id: number, input: Parameters<typeof CatalogMetaModel.updateMaterial>[1]) {
    const updated = await CatalogMetaModel.updateMaterial(id, input);
    if (!updated) throw new AppError('Material no encontrado', 404);
    return updated;
  },

  async listOrders() {
    return OrderModel.findAll();
  },

  async updateOrderStatus(orderId: number, status: string, adminUserId: number, note?: string) {
    const updated = await OrderModel.updateStatus(orderId, status, adminUserId, note);
    if (!updated) throw new AppError('Pedido no encontrado', 404);
    return updated;
  },

  async listUsers() {
    return UserModel.listAllUsers();
  },

  async listDesigns() {
    return DesignModel.findAllForAdmin();
  },
};
