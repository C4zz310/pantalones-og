import { z } from 'zod';

export const createProductSchema = z.object({
  sku: z.string().trim().min(2).max(48),
  slug: z.string().trim().min(2).max(140),
  name: z.string().trim().min(2).max(180),
  description: z.string().trim().min(5).max(2000),
  priceCop: z.number().int().min(0),
  categoryId: z.number().int().positive(),
  patternId: z.number().int().positive().nullable().optional(),
  materialId: z.number().int().positive().nullable().optional(),
  imageUrl: z.string().trim().min(1).max(500),
  availableSizes: z.array(z.string()).min(1).default(['XS', 'S', 'M', 'L', 'XL', 'XXL']),
  stock: z.number().int().min(0).default(20),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export const updateProductSchema = createProductSchema.partial();

export const createCategorySchema = z.object({
  slug: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
});

export const updateSizeChartSchema = z.object({
  bodyWaistCm: z.number().positive(),
  bodyHipCm: z.number().positive(),
  bodyInseamCm: z.number().positive(),
  bodyOutseamCm: z.number().positive(),
  baseFrontRiseCm: z.number().positive(),
  baseBackRiseCm: z.number().positive(),
  baseThighCm: z.number().positive(),
  baseKneeCm: z.number().positive(),
  baseHemCm: z.number().positive(),
  baseWaistHeightCm: z.number().positive(),
  baseKneePositionCm: z.number().positive(),
  baseHipHeightCm: z.number().positive(),
});

export const updateMaterialSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  weightGsm: z.number().int().positive().optional(),
  priceModifierCop: z.number().int().min(0).optional(),
  textureIntensity: z.number().min(0).max(1).optional(),
  isActive: z.boolean().optional(),
});
