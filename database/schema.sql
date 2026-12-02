-- ==============================================================================
-- PANTALONES STUDIO — Esquema Relacional PostgreSQL Completo
-- Ejecutar en DBeaver sobre la base de datos: pantalones
-- ==============================================================================

-- 1. ROLES Y USUARIOS
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(40),
  city VARCHAR(100),
  address TEXT,
  reset_token_hash VARCHAR(255),
  reset_token_expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);

-- 2. CATEGORÍAS, MATERIALES, OPCIONES DE TELA Y TALLAS
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS materials (
  id SERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  weave_type VARCHAR(40) NOT NULL,
  weight_gsm INTEGER NOT NULL CHECK (weight_gsm > 0),
  composition VARCHAR(160) NOT NULL,
  price_modifier_cop INTEGER NOT NULL DEFAULT 0,
  texture_intensity NUMERIC(4,2) NOT NULL DEFAULT 0.65,
  surface_finish VARCHAR(60) NOT NULL DEFAULT 'matte',
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fabric_options (
  id SERIAL PRIMARY KEY,
  material_id INTEGER NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  color_name VARCHAR(80) NOT NULL,
  hex_color VARCHAR(16) NOT NULL,
  thread_color VARCHAR(16) NOT NULL,
  stitch_color VARCHAR(16) NOT NULL,
  weave_contrast NUMERIC(4,2) NOT NULL DEFAULT 0.45,
  texture_density NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  visual_thickness NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE(material_id, color_name)
);

CREATE TABLE IF NOT EXISTS sizes (
  id SERIAL PRIMARY KEY,
  code VARCHAR(16) NOT NULL UNIQUE,
  name VARCHAR(50) NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 3. PATRONES DE CORTE Y TABLAS DE TALLAS CONFIGURABLES
CREATE TABLE IF NOT EXISTS garment_patterns (
  id SERIAL PRIMARY KEY,
  cut_code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  ease_waist_cm NUMERIC(5,2) NOT NULL DEFAULT 2.00,
  ease_hip_cm NUMERIC(5,2) NOT NULL DEFAULT 4.00,
  ease_thigh_cm NUMERIC(5,2) NOT NULL DEFAULT 3.00,
  ease_knee_cm NUMERIC(5,2) NOT NULL DEFAULT 3.00,
  ease_hem_cm NUMERIC(5,2) NOT NULL DEFAULT 2.50,
  rise_offset_cm NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  leg_flare_factor NUMERIC(5,3) NOT NULL DEFAULT 0.000,
  barrel_curve_cm NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  base_price_cop INTEGER NOT NULL DEFAULT 189000 CHECK (base_price_cop >= 0),
  geometry_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS size_charts (
  id SERIAL PRIMARY KEY,
  brand_name VARCHAR(120) NOT NULL DEFAULT 'Pantalones Studio Base',
  size_id INTEGER NOT NULL REFERENCES sizes(id) ON DELETE CASCADE,
  body_waist_cm NUMERIC(5,2) NOT NULL,
  body_hip_cm NUMERIC(5,2) NOT NULL,
  body_inseam_cm NUMERIC(5,2) NOT NULL,
  body_outseam_cm NUMERIC(5,2) NOT NULL,
  base_front_rise_cm NUMERIC(5,2) NOT NULL,
  base_back_rise_cm NUMERIC(5,2) NOT NULL,
  base_thigh_cm NUMERIC(5,2) NOT NULL,
  base_knee_cm NUMERIC(5,2) NOT NULL,
  base_hem_cm NUMERIC(5,2) NOT NULL,
  base_waist_height_cm NUMERIC(5,2) NOT NULL DEFAULT 4.50,
  base_knee_position_cm NUMERIC(5,2) NOT NULL DEFAULT 54.00,
  base_hip_height_cm NUMERIC(5,2) NOT NULL DEFAULT 20.00,
  notes TEXT,
  UNIQUE(brand_name, size_id)
);

-- 4. CATÁLOGO DE PRODUCTOS
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  sku VARCHAR(48) NOT NULL UNIQUE,
  slug VARCHAR(140) NOT NULL UNIQUE,
  name VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  price_cop INTEGER NOT NULL CHECK (price_cop >= 0),
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  pattern_id INTEGER REFERENCES garment_patterns(id) ON DELETE SET NULL,
  material_id INTEGER REFERENCES materials(id) ON DELETE SET NULL,
  image_url TEXT NOT NULL,
  gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  available_sizes JSONB NOT NULL DEFAULT '["XS","S","M","L","XL","XXL"]'::jsonb,
  stock INTEGER NOT NULL DEFAULT 25 CHECK (stock >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_available ON products(is_available);

-- 5. DISEÑOS PERSONALIZADOS DEL EDITOR 2D
CREATE TABLE IF NOT EXISTS designs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name VARCHAR(180) NOT NULL,
  cut_code VARCHAR(40) NOT NULL,
  size_code VARCHAR(16) NOT NULL,
  is_custom_measurements BOOLEAN NOT NULL DEFAULT FALSE,
  material_code VARCHAR(40) NOT NULL,
  color_hex VARCHAR(16) NOT NULL,
  thread_color VARCHAR(16) NOT NULL DEFAULT '#D6A85A',
  stitch_color VARCHAR(16) NOT NULL DEFAULT '#D6A85A',
  fabric_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  construction_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  editor_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  estimated_price_cop INTEGER NOT NULL DEFAULT 215000 CHECK (estimated_price_cop >= 0),
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_designs_user_id ON designs(user_id);

CREATE TABLE IF NOT EXISTS garment_measurements (
  id SERIAL PRIMARY KEY,
  design_id INTEGER NOT NULL UNIQUE REFERENCES designs(id) ON DELETE CASCADE,
  waist_circumference_cm NUMERIC(6,2) NOT NULL,
  hip_circumference_cm NUMERIC(6,2) NOT NULL,
  front_rise_cm NUMERIC(6,2) NOT NULL,
  back_rise_cm NUMERIC(6,2) NOT NULL,
  total_length_cm NUMERIC(6,2) NOT NULL,
  inseam_length_cm NUMERIC(6,2) NOT NULL,
  thigh_width_cm NUMERIC(6,2) NOT NULL,
  knee_width_cm NUMERIC(6,2) NOT NULL,
  hem_width_cm NUMERIC(6,2) NOT NULL,
  waist_height_cm NUMERIC(6,2) NOT NULL,
  knee_position_cm NUMERIC(6,2) NOT NULL,
  hip_height_cm NUMERIC(6,2) NOT NULL,
  body_measurements JSONB NOT NULL DEFAULT '{}'::jsonb,
  ease_measurements JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS design_elements (
  id SERIAL PRIMARY KEY,
  design_id INTEGER NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  element_uid VARCHAR(64) NOT NULL,
  element_category VARCHAR(32) NOT NULL, -- 'pocket' | 'detail'
  element_type VARCHAR(64) NOT NULL,
  view_side VARCHAR(16) NOT NULL CHECK (view_side IN ('front', 'back', 'both')),
  pos_x NUMERIC(8,3) NOT NULL DEFAULT 0,
  pos_y NUMERIC(8,3) NOT NULL DEFAULT 0,
  width_cm NUMERIC(6,2) NOT NULL DEFAULT 14.0,
  height_cm NUMERIC(6,2) NOT NULL DEFAULT 15.0,
  rotation_deg NUMERIC(6,2) NOT NULL DEFAULT 0,
  has_flap BOOLEAN NOT NULL DEFAULT FALSE,
  flap_shape VARCHAR(32) NOT NULL DEFAULT 'pointed',
  stitch_style VARCHAR(32) NOT NULL DEFAULT 'double',
  color_hex VARCHAR(16),
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  z_index INTEGER NOT NULL DEFAULT 10,
  properties JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_design_elements_design ON design_elements(design_id);

-- 6. CARRITO Y PEDIDOS
CREATE TABLE IF NOT EXISTS carts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  session_key VARCHAR(128) UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  cart_id INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  design_id INTEGER REFERENCES designs(id) ON DELETE CASCADE,
  item_type VARCHAR(24) NOT NULL CHECK (item_type IN ('product', 'custom_design')),
  size_code VARCHAR(16) NOT NULL DEFAULT 'M',
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_cop INTEGER NOT NULL CHECK (unit_price_cop >= 0),
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_email VARCHAR(180) NOT NULL,
  customer_phone VARCHAR(40) NOT NULL,
  shipping_city VARCHAR(100) NOT NULL,
  shipping_address TEXT NOT NULL,
  notes TEXT,
  subtotal_cop INTEGER NOT NULL CHECK (subtotal_cop >= 0),
  shipping_cop INTEGER NOT NULL DEFAULT 0 CHECK (shipping_cop >= 0),
  total_cop INTEGER NOT NULL CHECK (total_cop >= 0),
  currency VARCHAR(8) NOT NULL DEFAULT 'COP',
  status VARCHAR(40) NOT NULL DEFAULT 'pendiente_de_pago',
  payment_status VARCHAR(40) NOT NULL DEFAULT 'pendiente_de_pago',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  design_id INTEGER REFERENCES designs(id) ON DELETE SET NULL,
  item_type VARCHAR(24) NOT NULL CHECK (item_type IN ('product', 'custom_design')),
  title VARCHAR(200) NOT NULL,
  size_code VARCHAR(16) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cop INTEGER NOT NULL CHECK (unit_price_cop >= 0),
  total_price_cop INTEGER NOT NULL CHECK (total_price_cop >= 0),
  configuration_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_status_history (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  previous_status VARCHAR(40),
  new_status VARCHAR(40) NOT NULL,
  changed_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
