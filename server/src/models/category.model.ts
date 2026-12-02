import { query } from '../config/database.js';

export interface CategoryRow {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  is_active: boolean;
}

export const CategoryModel = {
  async findAll(): Promise<CategoryRow[]> {
    const res = await query<CategoryRow>(
      'SELECT id, slug, name, description, is_active FROM categories WHERE is_active = TRUE ORDER BY id ASC',
    );
    return res.rows;
  },

  async create(input: { slug: string; name: string; description?: string }): Promise<CategoryRow> {
    const res = await query<CategoryRow>(
      `INSERT INTO categories (slug, name, description)
       VALUES ($1, $2, $3)
       RETURNING id, slug, name, description, is_active`,
      [input.slug, input.name, input.description ?? null],
    );
    return res.rows[0];
  },

  async delete(id: number): Promise<void> {
    await query('UPDATE categories SET is_active = FALSE WHERE id = $1', [id]);
  },
};
