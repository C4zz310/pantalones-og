import { query } from '../config/database.js';

export interface ProductRow {
  id: number;
  sku: string;
  slug: string;
  name: string;
  description: string;
  price_cop: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  pattern_id: number | null;
  cut_code: string | null;
  cut_name: string | null;
  material_id: number | null;
  material_code: string | null;
  material_name: string | null;
  image_url: string;
  gallery_urls: string[];
  available_sizes: string[];
  stock: number;
  is_available: boolean;
  is_featured: boolean;
  created_at: string;
}

export const ProductModel = {
  async findAll(filters?: {
    category?: string;
    cut?: string;
    material?: string;
    search?: string;
    includeUnavailable?: boolean;
  }): Promise<ProductRow[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!filters?.includeUnavailable) {
      conditions.push('p.is_available = TRUE');
    }
    if (filters?.category) {
      params.push(filters.category);
      conditions.push(`c.slug = $${params.length}`);
    }
    if (filters?.cut) {
      params.push(filters.cut);
      conditions.push(`gp.cut_code = $${params.length}`);
    }
    if (filters?.material) {
      params.push(filters.material);
      conditions.push(`m.code = $${params.length}`);
    }
    if (filters?.search) {
      params.push(`%${filters.search.trim()}%`);
      conditions.push(
        `(LOWER(p.name) LIKE LOWER($${params.length}) OR LOWER(p.description) LIKE LOWER($${params.length}) OR LOWER(p.sku) LIKE LOWER($${params.length}))`,
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await query<ProductRow>(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              gp.cut_code, gp.name AS cut_name,
              m.code AS material_code, m.name AS material_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN garment_patterns gp ON gp.id = p.pattern_id
       LEFT JOIN materials m ON m.id = p.material_id
       ${whereClause}
       ORDER BY p.is_featured DESC, p.id ASC`,
      params,
    );
    return res.rows;
  },

  async findById(id: number): Promise<ProductRow | null> {
    const res = await query<ProductRow>(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              gp.cut_code, gp.name AS cut_name,
              m.code AS material_code, m.name AS material_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN garment_patterns gp ON gp.id = p.pattern_id
       LEFT JOIN materials m ON m.id = p.material_id
       WHERE p.id = $1
       LIMIT 1`,
      [id],
    );
    return res.rows[0] ?? null;
  },

  async create(input: {
    sku: string;
    slug: string;
    name: string;
    description: string;
    priceCop: number;
    categoryId: number;
    patternId?: number | null;
    materialId?: number | null;
    imageUrl: string;
    availableSizes: string[];
    stock: number;
    isAvailable: boolean;
    isFeatured: boolean;
  }): Promise<ProductRow> {
    const res = await query<{ id: number }>(
      `INSERT INTO products (
         sku, slug, name, description, price_cop, category_id, pattern_id, material_id,
         image_url, available_sizes, stock, is_available, is_featured
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13)
       RETURNING id`,
      [
        input.sku,
        input.slug,
        input.name,
        input.description,
        input.priceCop,
        input.categoryId,
        input.patternId ?? null,
        input.materialId ?? null,
        input.imageUrl,
        JSON.stringify(input.availableSizes),
        input.stock,
        input.isAvailable,
        input.isFeatured,
      ],
    );
    const created = await this.findById(res.rows[0].id);
    if (!created) throw new Error('Error creando producto');
    return created;
  },

  async update(
    id: number,
    input: Partial<{
      sku: string;
      slug: string;
      name: string;
      description: string;
      priceCop: number;
      categoryId: number;
      patternId: number | null;
      materialId: number | null;
      imageUrl: string;
      availableSizes: string[];
      stock: number;
      isAvailable: boolean;
      isFeatured: boolean;
    }>,
  ): Promise<ProductRow | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    await query(
      `UPDATE products SET
        sku = $2,
        slug = $3,
        name = $4,
        description = $5,
        price_cop = $6,
        category_id = $7,
        pattern_id = $8,
        material_id = $9,
        image_url = $10,
        available_sizes = $11::jsonb,
        stock = $12,
        is_available = $13,
        is_featured = $14,
        updated_at = NOW()
       WHERE id = $1`,
      [
        id,
        input.sku ?? existing.sku,
        input.slug ?? existing.slug,
        input.name ?? existing.name,
        input.description ?? existing.description,
        input.priceCop ?? existing.price_cop,
        input.categoryId ?? existing.category_id,
        input.patternId !== undefined ? input.patternId : existing.pattern_id,
        input.materialId !== undefined ? input.materialId : existing.material_id,
        input.imageUrl ?? existing.image_url,
        JSON.stringify(input.availableSizes ?? existing.available_sizes),
        input.stock ?? existing.stock,
        input.isAvailable ?? existing.is_available,
        input.isFeatured ?? existing.is_featured,
      ],
    );
    return this.findById(id);
  },

  async delete(id: number): Promise<boolean> {
    const res = await query('DELETE FROM products WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  },
};
