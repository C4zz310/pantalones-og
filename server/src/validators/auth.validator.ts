import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(150),
  email: z.string().trim().email('Correo electrónico inválido').max(180),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(128),
  phone: z.string().trim().max(40).optional(),
  city: z.string().trim().max(100).optional(),
  address: z.string().trim().max(300).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

export const adminBootstrapSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(128),
  setupCode: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, 'Token inválido'),
  newPassword: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres').max(128),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  phone: z.string().trim().max(40).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
});
