# Documentación API REST — Pantalones Studio

Base URL: `http://localhost:3000/api`

## Autenticación y Usuarios
- `POST /api/auth/register` — Registro de cliente (`bcrypt` + JWT).
- `POST /api/auth/login` — Inicio de sesión.
- `POST /api/auth/forgot-password` — Genera token criptográfico de recuperación (expira en 30 min).
- `POST /api/auth/reset-password` — Restablece contraseña mediante token.
- `GET /api/auth/admin-bootstrap/status` — Consulta si existe administrador inicial.
- `POST /api/auth/admin-bootstrap` — Crea el primer administrador del sistema.
- `GET /api/auth/me` — Usuario autenticado (`Bearer <token>`).
- `GET/PUT /api/users/profile` — Consulta y actualización de perfil.
- `GET /api/users/designs` — Diseños guardados del usuario.
- `GET /api/users/orders` — Historial de pedidos del usuario.

## Catálogo y Patronaje
- `GET /api/products` — Lista productos con filtros `?category=&cut=&material=&search=`.
- `GET /api/products/:id` — Detalle de producto.
- `GET /api/products/metadata` — Categorías, materiales, cortes y tablas de tallas `XS`–`XXL`.

## Diseños 2D
- `POST /api/designs` — Guarda un diseño completo (corte, talla, 12 medidas y elementos/bolsillos).
- `GET /api/designs/:id` — Recupera un diseño por ID verificando permisos.
- `PUT /api/designs/:id` — Actualiza un diseño existente del propietario.
- `DELETE /api/designs/:id` — Elimina un diseño propio.

## Carrito y Pedidos (COP)
- `GET /api/orders/cart` — Obtiene el carrito activo.
- `POST /api/orders/cart/items` — Agrega producto de catálogo o diseño personalizado.
- `PATCH /api/orders/cart/items/:itemId` — Actualiza cantidad.
- `DELETE /api/orders/cart/items/:itemId` — Elimina ítem.
- `POST /api/orders` — Registra pedido en COP con estado `pendiente_de_pago`.

## Administración (`role === 'administrador'`)
- `GET /api/admin/summary` — KPIs reales desde PostgreSQL.
- `GET/POST/PUT/DELETE /api/admin/products` — Gestión de catálogo.
- `POST/DELETE /api/admin/categories` — Gestión de categorías.
- `PUT /api/admin/size-charts/:sizeCode` — Edición de tabla base de tallas.
- `PUT /api/admin/materials/:id` — Edición de materiales.
- `GET /api/admin/orders` y `PATCH /api/admin/orders/:id/status` — Gestión de pedidos.
- `GET /api/admin/users` y `GET /api/admin/designs` — Consulta de clientes y diseños.
