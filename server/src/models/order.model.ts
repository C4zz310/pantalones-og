import { getClient, query } from '../config/database.js';

export const OrderModel = {
  async getOrCreateCart(owner: { userId?: number; sessionKey?: string }): Promise<number> {
    if (owner.userId) {
      const existing = await query<{ id: number }>('SELECT id FROM carts WHERE user_id = $1 LIMIT 1', [
        owner.userId,
      ]);
      if (existing.rows[0]) return existing.rows[0].id;
      const inserted = await query<{ id: number }>(
        'INSERT INTO carts (user_id) VALUES ($1) RETURNING id',
        [owner.userId],
      );
      return inserted.rows[0].id;
    }

    const key = owner.sessionKey || 'default-session';
    const existing = await query<{ id: number }>('SELECT id FROM carts WHERE session_key = $1 LIMIT 1', [
      key,
    ]);
    if (existing.rows[0]) return existing.rows[0].id;
    const inserted = await query<{ id: number }>(
      'INSERT INTO carts (session_key) VALUES ($1) RETURNING id',
      [key],
    );
    return inserted.rows[0].id;
  },

  async getCartItems(cartId: number) {
    const res = await query(
      `SELECT ci.*, p.name AS product_name, p.image_url AS product_image, p.sku AS product_sku,
              d.name AS design_name, d.cut_code AS design_cut_code, d.material_code AS design_material_code,
              d.color_hex AS design_color_hex
       FROM cart_items ci
       LEFT JOIN products p ON p.id = ci.product_id
       LEFT JOIN designs d ON d.id = ci.design_id
       WHERE ci.cart_id = $1
       ORDER BY ci.created_at ASC`,
      [cartId],
    );
    return res.rows;
  },

  async addCartItem(input: {
    cartId: number;
    itemType: 'product' | 'custom_design';
    productId?: number | null;
    designId?: number | null;
    sizeCode: string;
    quantity: number;
    unitPriceCop: number;
    snapshot: Record<string, unknown>;
  }) {
    if (input.itemType === 'product' && input.productId) {
      const existing = await query<{ id: number; quantity: number }>(
        `SELECT id, quantity FROM cart_items
         WHERE cart_id = $1 AND item_type = 'product' AND product_id = $2 AND size_code = $3
         LIMIT 1`,
        [input.cartId, input.productId, input.sizeCode],
      );
      if (existing.rows[0]) {
        await query('UPDATE cart_items SET quantity = $2 WHERE id = $1', [
          existing.rows[0].id,
          existing.rows[0].quantity + input.quantity,
        ]);
        return;
      }
    }

    await query(
      `INSERT INTO cart_items (
         cart_id, product_id, design_id, item_type, size_code, quantity, unit_price_cop, snapshot
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)`,
      [
        input.cartId,
        input.productId ?? null,
        input.designId ?? null,
        input.itemType,
        input.sizeCode,
        input.quantity,
        input.unitPriceCop,
        JSON.stringify(input.snapshot),
      ],
    );
  },

  async updateCartItemQuantity(cartId: number, itemId: number, quantity: number) {
    const res = await query(
      'UPDATE cart_items SET quantity = $3 WHERE id = $1 AND cart_id = $2 RETURNING id',
      [itemId, cartId, quantity],
    );
    return (res.rowCount ?? 0) > 0;
  },

  async removeCartItem(cartId: number, itemId: number) {
    const res = await query('DELETE FROM cart_items WHERE id = $1 AND cart_id = $2', [itemId, cartId]);
    return (res.rowCount ?? 0) > 0;
  },

  async clearCart(cartId: number) {
    await query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);
  },

  async createOrderFromCart(input: {
    cartId: number;
    userId: number | null;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingCity: string;
    shippingAddress: string;
    notes?: string;
  }) {
    const items = await this.getCartItems(input.cartId);
    if (items.length === 0) return null;

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.unit_price_cop) * Number(item.quantity),
      0,
    );
    const shipping = subtotal >= 350000 ? 0 : 15000;
    const total = subtotal + shipping;
    const orderNumber = `PS-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const client = await getClient();
    try {
      await client.query('BEGIN');
      const orderRes = await client.query<{ id: number }>(
        `INSERT INTO orders (
           order_number, user_id, customer_name, customer_email, customer_phone,
           shipping_city, shipping_address, notes, subtotal_cop, shipping_cop, total_cop,
           currency, status, payment_status
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'COP','pendiente_de_pago','pendiente_de_pago')
         RETURNING id`,
        [
          orderNumber,
          input.userId,
          input.customerName,
          input.customerEmail,
          input.customerPhone,
          input.shippingCity,
          input.shippingAddress,
          input.notes ?? null,
          subtotal,
          shipping,
          total,
        ],
      );
      const orderId = orderRes.rows[0].id;

      for (const item of items) {
        const title =
          item.item_type === 'product'
            ? item.product_name || 'Producto Catálogo'
            : item.design_name || (item.snapshot?.name as string) || 'Diseño Personalizado';
        const totalLine = Number(item.unit_price_cop) * Number(item.quantity);
        await client.query(
          `INSERT INTO order_items (
             order_id, product_id, design_id, item_type, title, size_code,
             quantity, unit_price_cop, total_price_cop, configuration_snapshot
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb)`,
          [
            orderId,
            item.product_id ?? null,
            item.design_id ?? null,
            item.item_type,
            title,
            item.size_code,
            item.quantity,
            item.unit_price_cop,
            totalLine,
            JSON.stringify(item.snapshot ?? {}),
          ],
        );
      }

      await client.query(
        `INSERT INTO order_status_history (order_id, previous_status, new_status, changed_by_user_id, note)
         VALUES ($1, NULL, 'pendiente_de_pago', $2, 'Pedido registrado en plataforma sin cobro automático.')`,
        [orderId, input.userId],
      );

      await client.query('DELETE FROM cart_items WHERE cart_id = $1', [input.cartId]);
      await client.query('COMMIT');
      return this.findById(orderId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async findById(orderId: number) {
    const orderRes = await query<{
      id: number;
      order_number: string;
      user_id: number | null;
      customer_name: string;
      customer_email: string;
      customer_phone: string;
      shipping_city: string;
      shipping_address: string;
      notes: string | null;
      subtotal_cop: number;
      shipping_cop: number;
      total_cop: number;
      currency: string;
      status: string;
      payment_status: string;
      created_at: string;
      updated_at: string;
    }>('SELECT * FROM orders WHERE id = $1 LIMIT 1', [orderId]);
    const order = orderRes.rows[0];
    if (!order) return null;

    const itemsRes = await query('SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC', [
      orderId,
    ]);
    const histRes = await query(
      'SELECT * FROM order_status_history WHERE order_id = $1 ORDER BY created_at ASC',
      [orderId],
    );

    return {
      ...order,
      items: itemsRes.rows,
      history: histRes.rows,
    };
  },

  async findByUserId(userId: number) {
    const res = await query<{ id: number }>(
      'SELECT id FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [userId],
    );
    const list = [];
    for (const row of res.rows) {
      const full = await this.findById(row.id);
      if (full) list.push(full);
    }
    return list;
  },

  async findAll() {
    const res = await query<{ id: number }>('SELECT id FROM orders ORDER BY created_at DESC');
    const list = [];
    for (const row of res.rows) {
      const full = await this.findById(row.id);
      if (full) list.push(full);
    }
    return list;
  },

  async updateStatus(orderId: number, newStatus: string, changedByUserId: number, note?: string) {
    const existing = await this.findById(orderId);
    if (!existing) return null;

    await query('UPDATE orders SET status = $2, updated_at = NOW() WHERE id = $1', [
      orderId,
      newStatus,
    ]);
    await query(
      `INSERT INTO order_status_history (order_id, previous_status, new_status, changed_by_user_id, note)
       VALUES ($1, $2, $3, $4, $5)`,
      [orderId, existing.status, newStatus, changedByUserId, note ?? null],
    );
    return this.findById(orderId);
  },
};
