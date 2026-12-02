import type { NextFunction, Response } from 'express';
import { AppError } from '../utils/errors.js';
import type { AuthenticatedRequest } from './auth.middleware.js';

export function requireRole(...allowedRoles: Array<'cliente' | 'administrador'>) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Autenticación requerida', 401));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError('No tienes permisos para realizar esta operación', 403));
      return;
    }
    next();
  };
}
