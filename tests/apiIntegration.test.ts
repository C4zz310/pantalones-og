import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApiApp } from '../server/src/app';
import { createInitialDesign } from '../src/features/designer/data/patternsAndSizes';

let app: Awaited<ReturnType<typeof createApiApp>>;
let clientToken = '';
let adminToken = '';
let savedDesignId = 0;

describe('API REST & PostgreSQL Integration — Pantalones Studio', () => {
  beforeAll(async () => {
    process.env.PG_MEM_FALLBACK = 'true';
    app = await createApiApp();
  });

  it('responde /api/health y entrega catálogo semilla y metadatos', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);

    const prods = await request(app).get('/api/products');
    expect(prods.status).toBe(200);
    expect(prods.body.products.length).toBeGreaterThanOrEqual(6);

    const meta = await request(app).get('/api/products/metadata');
    expect(meta.status).toBe(200);
    expect(meta.body.materials).toHaveLength(8);
    expect(meta.body.patterns).toHaveLength(12);
    expect(meta.body.sizeCharts).toHaveLength(6);
  });

  it('registra usuario cliente, inicia sesión, bloquea rutas admin y soporta recuperación', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      fullName: 'Camila Patronista',
      email: 'camila@pantalones.co',
      password: 'PasswordSegura123',
      city: 'Medellín',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.role).toBe('cliente');
    clientToken = reg.body.token;

    const login = await request(app).post('/api/auth/login').send({
      email: 'camila@pantalones.co',
      password: 'PasswordSegura123',
    });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();

    // Cliente no puede entrar a rutas de administrador
    const forbidden = await request(app)
      .get('/api/admin/summary')
      .set('Authorization', `Bearer ${clientToken}`);
    expect(forbidden.status).toBe(403);

    // Flujo de recuperación de contraseña
    const forgot = await request(app).post('/api/auth/forgot-password').send({
      email: 'camila@pantalones.co',
    });
    expect(forgot.status).toBe(200);
    expect(forgot.body.resetTokenPreview).toBeTruthy();

    const reset = await request(app).post('/api/auth/reset-password').send({
      token: forgot.body.resetTokenPreview,
      newPassword: 'NuevaPassword456',
    });
    expect(reset.status).toBe(200);
  });

  it('guarda y recupera un diseño 2D completo con todas sus medidas y bolsillos', async () => {
    const initial = createInitialDesign('cargo', 'L', 'canvas');
    const res = await request(app)
      .post('/api/designs')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        name: 'Cargo Oliva Taller',
        cutCode: initial.cutCode,
        sizeCode: initial.sizeCode,
        isCustomMeasurements: true,
        materialCode: initial.fabric.materialCode,
        colorHex: initial.fabric.colorHex,
        threadColor: initial.fabric.threadColor,
        stitchColor: initial.fabric.stitchColor,
        fabricSettings: initial.fabric,
        constructionDetails: initial.construction,
        editorMeta: { version: 1 },
        estimatedPriceCop: initial.estimatedPriceCop,
        isPublic: false,
        measurements: {
          ...initial.measurements,
          waistCircumference: 91.5,
        },
        elements: initial.elements,
      });

    expect(res.status).toBe(201);
    savedDesignId = res.body.design.id;
    expect(res.body.design.measurements.waistCircumference).toBe(91.5);
    expect(res.body.design.elements.length).toBe(initial.elements.length);

    const fetched = await request(app)
      .get(`/api/designs/${savedDesignId}`)
      .set('Authorization', `Bearer ${clientToken}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.design.name).toBe('Cargo Oliva Taller');
    expect(fetched.body.design.cutCode).toBe('cargo');
    expect(fetched.body.design.elements.length).toBe(initial.elements.length);
  });

  it('permite agregar diseño personalizado al carrito y crear pedido en estado pendiente_de_pago (COP)', async () => {
    const addRes = await request(app)
      .post('/api/orders/cart/items')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        itemType: 'custom_design',
        designId: savedDesignId,
        sizeCode: 'L',
        quantity: 1,
      });
    expect(addRes.status).toBe(201);
    expect(addRes.body.items).toHaveLength(1);

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        customerName: 'Camila Patronista',
        customerEmail: 'camila@pantalones.co',
        customerPhone: '3001234567',
        shippingCity: 'Medellín',
        shippingAddress: 'Cra 43A # 10-20',
      });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.order.currency).toBe('COP');
    expect(orderRes.body.order.status).toBe('pendiente_de_pago');
    expect(orderRes.body.order.items).toHaveLength(1);
  });

  it('configura administrador inicial y ejecuta operaciones administrativas reales', async () => {
    const boot = await request(app).post('/api/auth/admin-bootstrap').send({
      fullName: 'Director Taller',
      email: 'admin@pantalones.co',
      password: 'AdminPassword123',
    });
    expect(boot.status).toBe(201);
    expect(boot.body.user.role).toBe('administrador');
    adminToken = boot.body.token;

    const summary = await request(app)
      .get('/api/admin/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(summary.status).toBe(200);
    expect(summary.body.summary.totalOrders).toBeGreaterThanOrEqual(1);
    expect(summary.body.summary.customDesigns).toBeGreaterThanOrEqual(1);

    const newProd = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: 'PS-ADM-999',
        slug: 'mom-jeans-indigo-prueba',
        name: 'Mom Jeans Prueba Admin',
        description: 'Producto creado en prueba de integración',
        priceCop: 230000,
        categoryId: 1,
        imageUrl: '/src/assets/images/product_recto_selvedge_1796241022722.jpg',
        stock: 10,
      });
    expect(newProd.status).toBe(201);
    expect(newProd.body.product.sku).toBe('PS-ADM-999');
  });
});
