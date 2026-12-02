import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      details: err.details ?? null,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Datos de entrada inválidos',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  const pgErr = err as { code?: string; detail?: string; message?: string };
  if (pgErr?.code === '23505') {
    res.status(409).json({
      error: 'Ya existe un registro con ese identificador único',
      details: pgErr.detail ?? null,
    });
    return;
  }

  if (pgErr?.code === '23503') {
    res.status(400).json({
      error: 'Referencia relacional inválida en la base de datos',
      details: pgErr.detail ?? null,
    });
    return;
  }

  console.error('[Server Error]', err);
  res.status(500).json({
    error: 'Error interno del servidor',
  });
}
