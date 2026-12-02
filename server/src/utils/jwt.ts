import jwt from 'jsonwebtoken';
import { environment } from '../config/environment.js';

export interface AuthTokenPayload {
  userId: number;
  email: string;
  role: 'cliente' | 'administrador';
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, environment.jwtSecret, {
    expiresIn: environment.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  return jwt.verify(token, environment.jwtSecret) as AuthTokenPayload;
}
