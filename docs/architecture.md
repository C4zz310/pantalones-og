# Arquitectura del Sistema — Pantalones Studio

## Visión General
Pantalones Studio implementa una arquitectura Full Stack separada por capas bajo el patrón MVC en el backend y arquitectura modular por dominio en el frontend.

### Frontend (`src/`)
- **Editor 2D Paramétrico (`src/features/designer/`)**:
  - `geometry/trouserGeometry.ts`: Motor matemático en centímetros (`cm`) proyectado a unidades SVG (`SVG_PX_PER_CM`) que calcula simultáneamente vista frontal y vista posterior mediante curvas Bezier continuas, pinzas, canesú, pretina integrada y límites de contención para bolsillos.
  - `textures/fabricPatterns.tsx`: 8 patrones `<pattern>` SVG diferenciados para Denim, Dril, Canvas, Pana, Algodón, Lino, Gabardina y Sarga, más modo técnico de líneas sin color.
  - `components/TrouserSvgCanvas.tsx`: Lienzo SVG interactivo con zoom, paneo, cotas en centímetros, selección y arrastre directo de bolsillos con restricción anatómica.
  - `utils/exportTechnicalSheet.ts`: Exportación a SVG editable, PNG de alta resolución y ficha técnica PDF (completa y monocromática).
- **Estado Global (`src/store/`)**: `DesignerProvider` (deshacer/rehacer, copiar/pegar, capas, auto-guardado) y `AppProvider` (navegación, sesión en memoria, carrito).
- **Tienda, Cuenta y Admin**: Catálogo con filtros reales, carrito con precios en COP y pedidos en estado `pendiente_de_pago`, cuenta con recuperación de contraseña y panel administrativo conectado a PostgreSQL.

### Backend MVC (`server/src/`)
- `config/`: Carga de entorno (`dotenv`) y pool de PostgreSQL (`pg.Pool`).
- `models/`: Consultas SQL parametrizadas sobre `users`, `roles`, `products`, `categories`, `materials`, `fabric_options`, `sizes`, `size_charts`, `garment_patterns`, `designs`, `garment_measurements`, `design_elements`, `carts`, `cart_items`, `orders`, `order_items`, `order_status_history`.
- `services/` y `controllers/`: Lógica de negocio, transacciones (`BEGIN`/`COMMIT`/`ROLLBACK`) y respuestas HTTP REST.
- `middleware/`: Autenticación JWT (`requireAuth`), control de acceso por rol (`requireRole`), validación (`Zod`) y manejo centralizado de errores.
