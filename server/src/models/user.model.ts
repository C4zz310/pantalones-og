import { query } from '../config/database.js';

export interface UserRow {
  id: number;
  role_id: number;
  role_code: 'cliente' | 'administrador';
  full_name: string;
  email: string;
  password_hash: string;
  phone: string | null;
  city: string | null;
  address: string | null;
  reset_token_hash: string | null;
  reset_token_expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export const UserModel = {
  async findByEmail(email: string): Promise<UserRow | null> {
    const res = await query<UserRow>(
      `SELECT u.*, r.code AS role_code
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE LOWER(u.email) = LOWER($1)
       LIMIT 1`,
      [email],
    );
    return res.rows[0] ?? null;
  },

  async findById(id: number): Promise<UserRow | null> {
    const res = await query<UserRow>(
      `SELECT u.*, r.code AS role_code
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1
       LIMIT 1`,
      [id],
    );
    return res.rows[0] ?? null;
  },

  async countAdmins(): Promise<number> {
    const res = await query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.code = 'administrador'`,
    );
    return Number(res.rows[0]?.count ?? 0);
  },

  async getRoleIdByCode(code: 'cliente' | 'administrador'): Promise<number> {
    const res = await query<{ id: number }>('SELECT id FROM roles WHERE code = $1 LIMIT 1', [code]);
    if (!res.rows[0]) {
      throw new Error(`Role ${code} not found`);
    }
    return res.rows[0].id;
  },

  async create(input: {
    roleCode: 'cliente' | 'administrador';
    fullName: string;
    email: string;
    passwordHash: string;
    phone?: string;
    city?: string;
    address?: string;
  }): Promise<UserRow> {
    const roleId = await this.getRoleIdByCode(input.roleCode);
    const res = await query<{ id: number }>(
      `INSERT INTO users (role_id, full_name, email, password_hash, phone, city, address)
       VALUES ($1, $2, LOWER($3), $4, $5, $6, $7)
       RETURNING id`,
      [
        roleId,
        input.fullName,
        input.email,
        input.passwordHash,
        input.phone ?? null,
        input.city ?? null,
        input.address ?? null,
      ],
    );
    const user = await this.findById(res.rows[0].id);
    if (!user) throw new Error('Error creando usuario');
    return user;
  },

  async updateProfile(
    id: number,
    input: { fullName: string; phone?: string | null; city?: string | null; address?: string | null },
  ): Promise<UserRow | null> {
    await query(
      `UPDATE users
       SET full_name = $2, phone = $3, city = $4, address = $5, updated_at = NOW()
       WHERE id = $1`,
      [id, input.fullName, input.phone ?? null, input.city ?? null, input.address ?? null],
    );
    return this.findById(id);
  },

  async setResetToken(id: number, tokenHash: string, expiresAt: Date): Promise<void> {
    await query(
      `UPDATE users SET reset_token_hash = $2, reset_token_expires_at = $3, updated_at = NOW() WHERE id = $1`,
      [id, tokenHash, expiresAt.toISOString()],
    );
  },

  async findByResetTokenHash(tokenHash: string): Promise<UserRow | null> {
    const res = await query<UserRow>(
      `SELECT u.*, r.code AS role_code
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.reset_token_hash = $1 AND u.reset_token_expires_at > NOW()
       LIMIT 1`,
      [tokenHash],
    );
    return res.rows[0] ?? null;
  },

  async updatePassword(id: number, passwordHash: string): Promise<void> {
    await query(
      `UPDATE users
       SET password_hash = $2, reset_token_hash = NULL, reset_token_expires_at = NULL, updated_at = NOW()
       WHERE id = $1`,
      [id, passwordHash],
    );
  },

  async listAllUsers(): Promise<Array<Omit<UserRow, 'password_hash' | 'reset_token_hash'>>> {
    const res = await query<Omit<UserRow, 'password_hash' | 'reset_token_hash'>>(
      `SELECT u.id, u.role_id, r.code AS role_code, u.full_name, u.email, u.phone, u.city, u.address, u.is_active, u.created_at
       FROM users u
       JOIN roles r ON r.id = u.role_id
       ORDER BY u.created_at DESC`,
    );
    return res.rows;
  },
};
