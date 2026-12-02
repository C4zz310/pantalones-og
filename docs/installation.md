# Guía de Instalación Local, PostgreSQL y DBeaver — Pantalones Studio

## Requisitos Previos
- Node.js 20 o superior.
- PostgreSQL 15 o superior instalado localmente en `localhost:5432`.
- DBeaver Community (para administración visual de la base de datos).

## 1. Crear la base de datos `pantalones`
En PostgreSQL (`psql`) o desde DBeaver:
```sql
CREATE DATABASE pantalones;
```

## 2. Conectar desde DBeaver
1. Abrir DBeaver → **Nueva Conexión** → **PostgreSQL**.
2. Configurar:
   - Host: `localhost`
   - Puerto: `5432`
   - Base de datos: `pantalones`
   - Usuario: `postgres` (o tu usuario local)
   - Contraseña: tu contraseña de PostgreSQL
3. Pulsar **Probar conexión** y **Finalizar**.

## 3. Ejecutar el esquema SQL y datos iniciales
1. Abrir el Editor SQL conectado a la base `pantalones` en DBeaver.
2. Abrir y ejecutar completo el archivo `database/schema.sql`.
3. Abrir y ejecutar completo el archivo `database/seeds/001_initial_data.sql`.
4. Verificar que existan las 17 tablas (`roles`, `users`, `categories`, `materials`, `fabric_options`, `sizes`, `garment_patterns`, `size_charts`, `products`, `designs`, `garment_measurements`, `design_elements`, `carts`, `cart_items`, `orders`, `order_items`, `order_status_history`).

## 4. Configurar el archivo `.env`
Copiar `.env.example` a `.env` en la raíz del proyecto y completar tus credenciales locales:
```env
PORT=3000
PGHOST=localhost
PGPORT=5432
PGDATABASE=pantalones
PGUSER=postgres
PGPASSWORD=TU_CONTRASEÑA_LOCAL
PGSSLMODE=disable
JWT_SECRET=GENERA_UNA_CLAVE_LARGA_Y_SEGURA
```

## 5. Instalar dependencias
```bash
npm install
```

## 6. Ejecutar backend y frontend
```bash
npm run dev
```
Abrir en el navegador: `http://localhost:3000`.

## 7. Comprobar conexión servidor ↔ PostgreSQL
Visitar `http://localhost:3000/api/health`. Debe responder:
```json
{ "ok": true, "service": "pantalones-studio-api", "dbMode": "postgres" }
```

## 8. Pruebas, Lint y Build de producción
```bash
npm run lint
npm run test
npm run build
```
