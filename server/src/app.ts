import fs from 'fs';
import path from 'path';
import express from 'express';
import { getDbMode, initDatabase } from './config/database.js';
import { environment } from './config/environment.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import adminRoutes from './routes/admin.routes.js';
import authRoutes from './routes/auth.routes.js';
import designRoutes from './routes/design.routes.js';
import orderRoutes from './routes/order.routes.js';
import productRoutes from './routes/product.routes.js';
import userRoutes from './routes/user.routes.js';

export async function createApiApp() {
  await initDatabase();

  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && environment.clientOrigin && origin === environment.clientOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-cart-session');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.get('/api/health', async (_req, res) => {
    const dbMode = await getDbMode();
    res.json({ ok: true, service: 'pantalones-studio-api', dbMode });
  });

  app.get('/api/download-zip', (_req, res) => {
    const zipPath = path.resolve(process.cwd(), 'PANTALONES_STUDIO.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Archivo ZIP no encontrado' });
      return;
    }
    res.download(zipPath, 'PANTALONES_STUDIO.zip');
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/designs', designRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ruta API no encontrada' });
  });

  app.use(errorMiddleware);
  return app;
}
