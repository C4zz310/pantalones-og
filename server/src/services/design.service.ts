import { DesignModel, type DesignPayload } from '../models/design.model.js';
import { AppError } from '../utils/errors.js';

export const DesignService = {
  async createDesign(userId: number | null, payload: DesignPayload) {
    return DesignModel.create(userId, payload);
  },

  async updateDesign(
    designId: number,
    requester: { userId: number; role: 'cliente' | 'administrador' },
    payload: DesignPayload,
  ) {
    const existing = await DesignModel.findById(designId);
    if (!existing) throw new AppError('Diseño no encontrado', 404);
    if (
      existing.userId !== null &&
      existing.userId !== requester.userId &&
      requester.role !== 'administrador'
    ) {
      throw new AppError('No tienes permisos para modificar este diseño', 403);
    }
    return DesignModel.update(designId, payload);
  },

  async getDesignById(
    designId: number,
    requester?: { userId: number; role: 'cliente' | 'administrador' },
  ) {
    const existing = await DesignModel.findById(designId);
    if (!existing) throw new AppError('Diseño no encontrado', 404);
    if (
      !existing.isPublic &&
      existing.userId !== null &&
      existing.userId !== requester?.userId &&
      requester?.role !== 'administrador'
    ) {
      throw new AppError('No tienes permisos para consultar este diseño', 403);
    }
    return existing;
  },

  async listMyDesigns(userId: number) {
    return DesignModel.findByUserId(userId);
  },

  async deleteDesign(
    designId: number,
    requester: { userId: number; role: 'cliente' | 'administrador' },
  ) {
    const existing = await DesignModel.findById(designId);
    if (!existing) throw new AppError('Diseño no encontrado', 404);
    if (existing.userId !== requester.userId && requester.role !== 'administrador') {
      throw new AppError('No tienes permisos para eliminar este diseño', 403);
    }
    await DesignModel.delete(designId);
    return { deleted: true };
  },
};
