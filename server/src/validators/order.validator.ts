import { z } from 'zod';

export const addCartItemSchema = z.object({
  itemType: z.enum(['product', 'custom_design']),
  productId: z.number().int().positive().optional(),
  designId: z.number().int().positive().optional(),
  sizeCode: z.string().min(1).max(16).default('M'),
  quantity: z.number().int().min(1).max(50).default(1),
  customSnapshot: z.record(z.string(), z.unknown()).optional(),
  unitPriceCop: z.number().int().min(0).optional(),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(50),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(150),
  customerEmail: z.string().trim().email().max(180),
  customerPhone: z.string().trim().min(6).max(40),
  shippingCity: z.string().trim().min(2).max(100),
  shippingAddress: z.string().trim().min(5).max(300),
  notes: z.string().trim().max(500).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'pendiente_de_pago',
    'confirmado',
    'en_confeccion',
    'control_de_calidad',
    'enviado',
    'entregado',
    'cancelado',
  ]),
  note: z.string().trim().max(300).optional(),
});
