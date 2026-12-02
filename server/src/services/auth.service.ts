import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { environment } from '../config/environment.js';
import { UserModel } from '../models/user.model.js';
import { AppError } from '../utils/errors.js';
import { signAuthToken } from '../utils/jwt.js';

function sanitizeUser(user: Awaited<ReturnType<typeof UserModel.findById>>) {
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role_code,
    phone: user.phone,
    city: user.city,
    address: user.address,
    createdAt: user.created_at,
  };
}

export const AuthService = {
  async register(input: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
    address?: string;
  }) {
    const existing = await UserModel.findByEmail(input.email);
    if (existing) {
      throw new AppError('Ya existe una cuenta registrada con este correo', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await UserModel.create({
      roleCode: 'cliente',
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      phone: input.phone,
      city: input.city,
      address: input.address,
    });

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role_code,
    });

    return { token, user: sanitizeUser(user) };
  },

  async login(input: { email: string; password: string }) {
    const user = await UserModel.findByEmail(input.email);
    if (!user || !user.is_active) {
      throw new AppError('Credenciales incorrectas', 401);
    }

    const isValid = await bcrypt.compare(input.password, user.password_hash);
    if (!isValid) {
      throw new AppError('Credenciales incorrectas', 401);
    }

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role_code,
    });

    return { token, user: sanitizeUser(user) };
  },

  async getAdminBootstrapStatus() {
    const adminCount = await UserModel.countAdmins();
    return {
      hasAdmin: adminCount > 0,
      requiresSetupCode: Boolean(environment.adminSetupCode),
    };
  },

  async bootstrapAdmin(input: {
    fullName: string;
    email: string;
    password: string;
    setupCode?: string;
  }) {
    const adminCount = await UserModel.countAdmins();
    if (adminCount > 0) {
      if (!environment.adminSetupCode || input.setupCode !== environment.adminSetupCode) {
        throw new AppError('Ya existe una cuenta administradora configurada', 403);
      }
    } else if (environment.adminSetupCode && input.setupCode !== environment.adminSetupCode) {
      throw new AppError('Código de configuración administrativa inválido', 403);
    }

    const existing = await UserModel.findByEmail(input.email);
    if (existing) {
      throw new AppError('El correo electrónico ya está en uso', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await UserModel.create({
      roleCode: 'administrador',
      fullName: input.fullName,
      email: input.email,
      passwordHash,
    });

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role_code,
    });

    return { token, user: sanitizeUser(user) };
  },

  async forgotPassword(email: string) {
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return {
        message: 'Si el correo está registrado, se ha generado una solicitud de recuperación.',
      };
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await UserModel.setResetToken(user.id, tokenHash, expiresAt);

    return {
      message: 'Token de recuperación generado por 30 minutos.',
      resetTokenPreview: environment.nodeEnv !== 'production' ? rawToken : undefined,
    };
  },

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await UserModel.findByResetTokenHash(tokenHash);
    if (!user) {
      throw new AppError('Token de recuperación inválido o expirado', 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await UserModel.updatePassword(user.id, passwordHash);

    return { message: 'Contraseña actualizada correctamente' };
  },

  async getCurrentUser(userId: number) {
    const user = await UserModel.findById(userId);
    if (!user) throw new AppError('Usuario no encontrado', 404);
    return sanitizeUser(user);
  },
};
