import { DesignModel } from '../models/design.model.js';
import { OrderModel } from '../models/order.model.js';
import { ProductModel } from '../models/product.model.js';
import { AppError } from '../utils/errors.js';

export const OrderService = {
  async getCart(owner: { userId?: number; sessionKey?: string }) {
    const cartId = await OrderModel.getOrCreateCart(owner);
    const items = await OrderModel.getCartItems(cartId);
    const subtotalCop = items.reduce(
      (sum, item) => sum + Number(item.unit_price_cop) * Number(item.quantity),
      0,
    );
    const shippingCop = subtotalCop === 0 || subtotalCop >= 350000 ? 0 : 15000;
    return {
      cartId,
      items,
      subtotalCop,
      shippingCop,
      totalCop: subtotalCop + shippingCop,
    };
  },

  async addToCart(
    owner: { userId?: number; sessionKey?: string },
    input: {
      itemType: 'product' | 'custom_design';
      productId?: number;
      designId?: number;
      sizeCode: string;
      quantity: number;
      customSnapshot?: Record<string, unknown>;
      unitPriceCop?: number;
    },
  ) {
    const cartId = await OrderModel.getOrCreateCart(owner);

    if (input.itemType === 'product') {
      if (!input.productId) throw new AppError('productId requerido', 400);
      const product = await ProductModel.findById(input.productId);
      if (!product || !product.is_available) {
        throw new AppError('Producto no disponible', 404);
      }
      await OrderModel.addCartItem({
        cartId,
        itemType: 'product',
        productId: product.id,
        sizeCode: input.sizeCode,
        quantity: input.quantity,
        unitPriceCop: product.price_cop,
        snapshot: {
          name: product.name,
          sku: product.sku,
          imageUrl: product.image_url,
          cutCode: product.cut_code,
          materialCode: product.material_code,
        },
      });
    } else {
      let snapshot = input.customSnapshot ?? {};
      let unitPrice = input.unitPriceCop ?? 225000;
      if (input.designId) {
        const design = await DesignModel.findById(input.designId);
        if (!design) throw new AppError('Diseño personalizado no encontrado', 404);
        snapshot = design as unknown as Record<string, unknown>;
        unitPrice = design.estimatedPriceCop;
      }
      await OrderModel.addCartItem({
        cartId,
        itemType: 'custom_design',
        designId: input.designId ?? null,
        sizeCode: input.sizeCode,
        quantity: input.quantity,
        unitPriceCop: unitPrice,
        snapshot,
      });
    }

    return this.getCart(owner);
  },

  async updateCartItem(
    owner: { userId?: number; sessionKey?: string },
    itemId: number,
    quantity: number,
  ) {
    const cartId = await OrderModel.getOrCreateCart(owner);
    const updated = await OrderModel.updateCartItemQuantity(cartId, itemId, quantity);
    if (!updated) throw new AppError('Elemento del carrito no encontrado', 404);
    return this.getCart(owner);
  },

  async removeCartItem(owner: { userId?: number; sessionKey?: string }, itemId: number) {
    const cartId = await OrderModel.getOrCreateCart(owner);
    const removed = await OrderModel.removeCartItem(cartId, itemId);
    if (!removed) throw new AppError('Elemento del carrito no encontrado', 404);
    return this.getCart(owner);
  },

  async createOrder(
    owner: { userId?: number; sessionKey?: string },
    input: {
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      shippingCity: string;
      shippingAddress: string;
      notes?: string;
    },
  ) {
    const cartId = await OrderModel.getOrCreateCart(owner);
    const order = await OrderModel.createOrderFromCart({
      cartId,
      userId: owner.userId ?? null,
      ...input,
    });
    if (!order) {
      throw new AppError('El carrito está vacío', 400);
    }
    return order;
  },

  async getOrderById(
    orderId: number,
    requester?: { userId: number; role: 'cliente' | 'administrador' },
  ) {
    const order = await OrderModel.findById(orderId);
    if (!order) throw new AppError('Pedido no encontrado', 404);
    if (
      order.user_id !== null &&
      order.user_id !== requester?.userId &&
      requester?.role !== 'administrador'
    ) {
      throw new AppError('No tienes permisos para ver este pedido', 403);
    }
    return order;
  },

  async listUserOrders(userId: number) {
    return OrderModel.findByUserId(userId);
  },
};
