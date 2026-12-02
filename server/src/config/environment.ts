import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const rawJwtSecret = process.env.JWT_SECRET;
const ephemeralFallbackSecret = crypto.randomBytes(32).toString('hex');

const resolvedPort = (() => {
  if (process.env.DEFAULT_APP_PORT) return Number(process.env.DEFAULT_APP_PORT);
  if (process.env.NGINX_PORT && process.env.PORT === process.env.NGINX_PORT) return 3000;
  return Number(process.env.PORT || 3000);
})();

export const environment = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: resolvedPort,
  clientOrigin: process.env.CLIENT_ORIGIN || '',
  pg: {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'pantalones',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '',
    sslMode: process.env.PGSSLMODE || 'disable',
  },
  jwtSecret:
    rawJwtSecret &&
    rawJwtSecret !== 'CAMBIAR_POR_UNA_CLAVE_SEGURA' &&
    rawJwtSecret !== 'CAMBIA_ESTA_CLAVE_POR_UNA_CADENA_LARGA_Y_PRIVADA'
      ? rawJwtSecret
      : ephemeralFallbackSecret,
  jwtExpiresIn: '7d',
  adminSetupCode: process.env.ADMIN_SETUP_CODE || '',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
};
