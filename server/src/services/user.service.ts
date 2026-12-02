import { DesignModel } from '../models/design.model.js';
import { OrderModel } from '../models/order.model.js';
import { UserModel } from '../models/user.model.js';
import { AppError } from '../utils/errors.js';

export const UserService = {
  async getProfile(userId: number) {
    const user = await UserModel.findById(userId);
    if (!user) throw new AppError('Usuario no encontrado', 404);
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
  },

  async updateProfile(
    userId: number,
    input: { fullName: string; phone?: string | null; city?: string | null; address?: string | null },
  ) {
    const updated = await UserModel.updateProfile(userId, input);
    if (!updated) throw new AppError('Usuario no encontrado', 404);
    return {
      id: updated.id,
      fullName: updated.full_name,
      email: updated.email,
      role: updated.role_code,
      phone: updated.phone,
      city: updated.city,
      address: updated.address,
      createdAt: updated.created_at,
    };
  },

  async getUserDesigns(userId: number) {
    return DesignModel.findByUserId(userId);
  },

  async getUserOrders(userId: number) {
    return OrderModel.findByUserId(userId);
  },
};
