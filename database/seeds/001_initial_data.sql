-- ==============================================================================
-- PANTALONES STUDIO — Datos Iniciales de Prueba (PostgreSQL)
-- ==============================================================================

INSERT INTO roles (code, name, description) VALUES
  ('cliente', 'Cliente', 'Usuario estándar con acceso al diseñador, carrito, pedidos y perfil.'),
  ('administrador', 'Administrador', 'Acceso total al catálogo, pedidos, clientes, materiales y tablas de tallas.')
ON CONFLICT (code) DO NOTHING;

INSERT INTO categories (slug, name, description) VALUES
  ('denim-selvedge', 'Denim & Selvedge', 'Pantalones confeccionados en denim crudo, lavado y selvedge de alto gramaje.'),
  ('cargo-utilitario', 'Cargo & Utilitario', 'Siluetas amplias con bolsillos de carga funcionales, refuerzos y costuras dobles.'),
  ('sastreria-urbana', 'Sastrería Urbana', 'Gabardina, dril y pana con caída arquitectónica y acabados limpios.'),
  ('siluetas-retro', 'Siluetas Retro', 'Cortes Flare, Bootcut y Mom Jeans inspirados en patronaje clásico.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO materials (code, name, weave_type, weight_gsm, composition, price_modifier_cop, texture_intensity, surface_finish, description) VALUES
  ('denim', 'Denim Crudo 14oz', 'diagonal_twill', 420, '100% Algodón Peinado', 28000, 0.72, 'matte_raw', 'Sarga diagonal marcada con hilo de urdimbre teñido en índigo y trama cruda.'),
  ('dril', 'Dril Confección', 'fine_diagonal', 310, '98% Algodón · 2% Elastano', 12000, 0.48, 'brushed', 'Tejido compacto de alta durabilidad con diagonal fina y caída estructurada.'),
  ('canvas', 'Canvas Industrial', 'heavy_plain', 450, '100% Algodón Pato', 32000, 0.85, 'textured', 'Ligamento tafetán pesado de trama cruzada marcada, ideal para cargo y uso rudo.'),
  ('pana', 'Pana 8 Wales', 'corduroy_ribs', 380, '100% Algodón Terciopelo', 35000, 0.78, 'ribbed', 'Canales longitudinales aterciopelados de alto relieve térmico y visual.'),
  ('algodon', 'Algodón Chino', 'smooth_plain', 260, '100% Algodón Supima', 10000, 0.25, 'smooth', 'Superficie uniforme, respirable y suave para uso diario versátil.'),
  ('lino', 'Lino Europeo', 'irregular_slub', 220, '100% Lino Natural', 38000, 0.68, 'organic', 'Trama irregular orgánica con fibras de grosor variable y frescura natural.'),
  ('gabardina', 'Gabardina Sastre', 'steep_twill', 290, '70% Algodón · 30% Lana Fría', 42000, 0.55, 'crisp', 'Diagonal pronunciada de acabado limpio y caída impecable para pliegues y pinzas.'),
  ('sarga', 'Sarga Técnica', 'medium_twill', 325, '100% Algodón Mercerizado', 18000, 0.62, 'semi_matte', 'Espiga diagonal balanceada con resistencia superior a la abrasión.')
ON CONFLICT (code) DO NOTHING;

INSERT INTO fabric_options (material_id, color_name, hex_color, thread_color, stitch_color, weave_contrast, texture_density, visual_thickness, is_default)
SELECT id, 'Índigo Profundo', '#1F3047', '#D49B4B', '#D49B4B', 0.55, 1.0, 1.15, TRUE FROM materials WHERE code = 'denim'
ON CONFLICT (material_id, color_name) DO NOTHING;
INSERT INTO fabric_options (material_id, color_name, hex_color, thread_color, stitch_color, weave_contrast, texture_density, visual_thickness, is_default)
SELECT id, 'Negro Obsidiana', '#1C1D21', '#CFC6B4', '#CFC6B4', 0.35, 1.0, 0.95, TRUE FROM materials WHERE code = 'dril'
ON CONFLICT (material_id, color_name) DO NOTHING;
INSERT INTO fabric_options (material_id, color_name, hex_color, thread_color, stitch_color, weave_contrast, texture_density, visual_thickness, is_default)
SELECT id, 'Oliva Militar', '#4A543B', '#8E9378', '#B8B094', 0.68, 1.1, 1.25, TRUE FROM materials WHERE code = 'canvas'
ON CONFLICT (material_id, color_name) DO NOTHING;
INSERT INTO fabric_options (material_id, color_name, hex_color, thread_color, stitch_color, weave_contrast, texture_density, visual_thickness, is_default)
SELECT id, 'Tabaco Oscuro', '#4B3A32', '#9A7D65', '#B09278', 0.65, 1.0, 1.20, TRUE FROM materials WHERE code = 'pana'
ON CONFLICT (material_id, color_name) DO NOTHING;
INSERT INTO fabric_options (material_id, color_name, hex_color, thread_color, stitch_color, weave_contrast, texture_density, visual_thickness, is_default)
SELECT id, 'Arena Piedra', '#C9BFA9', '#8A7F6B', '#7C7260', 0.25, 0.9, 0.85, TRUE FROM materials WHERE code = 'algodon'
ON CONFLICT (material_id, color_name) DO NOTHING;
INSERT INTO fabric_options (material_id, color_name, hex_color, thread_color, stitch_color, weave_contrast, texture_density, visual_thickness, is_default)
SELECT id, 'Crudo Natural', '#DED6C6', '#9E9480', '#968B76', 0.58, 0.95, 0.90, TRUE FROM materials WHERE code = 'lino'
ON CONFLICT (material_id, color_name) DO NOTHING;
INSERT INTO fabric_options (material_id, color_name, hex_color, thread_color, stitch_color, weave_contrast, texture_density, visual_thickness, is_default)
SELECT id, 'Gris Pizarra', '#495059', '#9DA5B0', '#A4ACB8', 0.42, 1.05, 1.00, TRUE FROM materials WHERE code = 'gabardina'
ON CONFLICT (material_id, color_name) DO NOTHING;
INSERT INTO fabric_options (material_id, color_name, hex_color, thread_color, stitch_color, weave_contrast, texture_density, visual_thickness, is_default)
SELECT id, 'Azul Petróleo', '#274554', '#C4A878', '#C4A878', 0.50, 1.0, 1.05, TRUE FROM materials WHERE code = 'sarga'
ON CONFLICT (material_id, color_name) DO NOTHING;

INSERT INTO sizes (code, name, sort_order) VALUES
  ('XS', 'Extra Pequeña', 1),
  ('S', 'Pequeña', 2),
  ('M', 'Mediana (Referencia)', 3),
  ('L', 'Grande', 4),
  ('XL', 'Extra Grande', 5),
  ('XXL', 'Doble Extra Grande', 6)
ON CONFLICT (code) DO NOTHING;

INSERT INTO garment_patterns (
  cut_code, name, description,
  ease_waist_cm, ease_hip_cm, ease_thigh_cm, ease_knee_cm, ease_hem_cm,
  rise_offset_cm, leg_flare_factor, barrel_curve_cm, base_price_cop
) VALUES
  ('recto', 'Recto', 'Pierna equilibrada y caída vertical uniforme desde la rodilla hasta el bajo.', 2.0, 4.0, 3.5, 3.5, 3.0, 0.0, 0.000, 0.0, 195000),
  ('baggy', 'Baggy', 'Holgura generosa en cadera, muslos, rodillas y caída amplia urbana.', 3.0, 12.0, 11.0, 10.5, 9.5, 2.5, 0.020, 0.5, 225000),
  ('barrel', 'Barrel', 'Volumen esculpido y curvado en muslo y rodilla con estrechamiento progresivo al tobillo.', 2.0, 9.5, 10.5, 9.5, 1.5, 1.5, -0.180, 4.2, 235000),
  ('wide_leg', 'Wide Leg', 'Pierna amplia continua desde la cadera hasta la abertura inferior.', 2.0, 8.0, 9.5, 11.5, 13.0, 2.0, 0.140, 0.0, 220000),
  ('slim', 'Slim', 'Silueta limpia y entallada con reducción moderada hacia el tobillo.', 1.5, 2.0, 1.5, 0.5, -0.5, -1.0, -0.090, 0.0, 190000),
  ('skinny', 'Skinny', 'Corte ceñido en muslos, rodillas y abertura estrecha al tobillo.', 1.0, 0.5, -0.5, -2.0, -3.0, -1.5, -0.150, 0.0, 185000),
  ('flare', 'Flare', 'Ajustado en muslo y cadera con campana progresiva desde la rodilla.', 1.5, 2.5, 1.5, 0.5, 9.5, 0.5, 0.280, 0.0, 215000),
  ('bootcut', 'Bootcut', 'Rodilla estilizada con abertura inferior moderada para calzado de caña.', 1.5, 3.0, 2.5, 1.5, 5.0, 0.0, 0.120, 0.0, 205000),
  ('tapered', 'Tapered', 'Amplitud cómoda en muslo con reducción gradual y limpia hacia el bajo.', 2.0, 6.0, 6.5, 2.5, -1.0, 0.5, -0.140, 0.8, 205000),
  ('cargo', 'Cargo', 'Estructura utilitaria amplia preparada para bolsillos laterales de fuelle.', 2.5, 7.5, 7.5, 7.0, 5.5, 1.0, 0.000, 0.0, 240000),
  ('relaxed', 'Relaxed', 'Holgura moderada y ergonómica en toda la pierna para comodidad diaria.', 2.5, 6.5, 6.0, 5.5, 4.5, 0.5, 0.000, 0.0, 200000),
  ('mom_jeans', 'Mom Jeans', 'Cintura alta definida, holgura clásica en cadera y muslo, y bajo cónico.', 1.5, 7.5, 6.0, 2.0, -1.5, 3.5, -0.150, 1.2, 210000)
ON CONFLICT (cut_code) DO NOTHING;

INSERT INTO size_charts (brand_name, size_id, body_waist_cm, body_hip_cm, body_inseam_cm, body_outseam_cm, base_front_rise_cm, base_back_rise_cm, base_thigh_cm, base_knee_cm, base_hem_cm, base_waist_height_cm, base_knee_position_cm, base_hip_height_cm, notes)
SELECT 'Pantalones Studio Base', id, 68.0, 90.0, 75.0, 100.0, 25.0, 35.0, 27.5, 20.0, 17.5, 4.2, 52.0, 18.5, 'Base XS patronaje Studio' FROM sizes WHERE code = 'XS'
ON CONFLICT (brand_name, size_id) DO NOTHING;
INSERT INTO size_charts (brand_name, size_id, body_waist_cm, body_hip_cm, body_inseam_cm, body_outseam_cm, base_front_rise_cm, base_back_rise_cm, base_thigh_cm, base_knee_cm, base_hem_cm, base_waist_height_cm, base_knee_position_cm, base_hip_height_cm, notes)
SELECT 'Pantalones Studio Base', id, 74.0, 96.0, 76.5, 102.0, 26.0, 36.5, 29.0, 21.0, 18.5, 4.4, 53.0, 19.0, 'Base S patronaje Studio' FROM sizes WHERE code = 'S'
ON CONFLICT (brand_name, size_id) DO NOTHING;
INSERT INTO size_charts (brand_name, size_id, body_waist_cm, body_hip_cm, body_inseam_cm, body_outseam_cm, base_front_rise_cm, base_back_rise_cm, base_thigh_cm, base_knee_cm, base_hem_cm, base_waist_height_cm, base_knee_position_cm, base_hip_height_cm, notes)
SELECT 'Pantalones Studio Base', id, 80.0, 102.0, 78.0, 104.5, 27.0, 38.0, 30.5, 22.0, 19.5, 4.5, 54.0, 20.0, 'Talla M de referencia inicial' FROM sizes WHERE code = 'M'
ON CONFLICT (brand_name, size_id) DO NOTHING;
INSERT INTO size_charts (brand_name, size_id, body_waist_cm, body_hip_cm, body_inseam_cm, body_outseam_cm, base_front_rise_cm, base_back_rise_cm, base_thigh_cm, base_knee_cm, base_hem_cm, base_waist_height_cm, base_knee_position_cm, base_hip_height_cm, notes)
SELECT 'Pantalones Studio Base', id, 86.0, 108.0, 79.0, 106.5, 28.0, 39.5, 32.5, 23.0, 20.5, 4.6, 55.0, 21.0, 'Base L patronaje Studio' FROM sizes WHERE code = 'L'
ON CONFLICT (brand_name, size_id) DO NOTHING;
INSERT INTO size_charts (brand_name, size_id, body_waist_cm, body_hip_cm, body_inseam_cm, body_outseam_cm, base_front_rise_cm, base_back_rise_cm, base_thigh_cm, base_knee_cm, base_hem_cm, base_waist_height_cm, base_knee_position_cm, base_hip_height_cm, notes)
SELECT 'Pantalones Studio Base', id, 94.0, 116.0, 80.0, 108.5, 29.5, 41.5, 34.5, 24.5, 21.5, 4.8, 56.0, 22.0, 'Base XL patronaje Studio' FROM sizes WHERE code = 'XL'
ON CONFLICT (brand_name, size_id) DO NOTHING;
INSERT INTO size_charts (brand_name, size_id, body_waist_cm, body_hip_cm, body_inseam_cm, body_outseam_cm, base_front_rise_cm, base_back_rise_cm, base_thigh_cm, base_knee_cm, base_hem_cm, base_waist_height_cm, base_knee_position_cm, base_hip_height_cm, notes)
SELECT 'Pantalones Studio Base', id, 102.0, 124.0, 80.5, 110.0, 31.0, 43.0, 36.5, 26.0, 22.5, 5.0, 56.5, 23.0, 'Base XXL patronaje Studio' FROM sizes WHERE code = 'XXL'
ON CONFLICT (brand_name, size_id) DO NOTHING;

INSERT INTO products (sku, slug, name, description, price_cop, category_id, pattern_id, material_id, image_url, available_sizes, stock, is_available, is_featured)
SELECT 'PS-REC-001', 'selvedge-recto-indigo', 'Selvedge Recto Índigo', 'Pantalón recto confeccionado en denim crudo 14oz con remaches de cobre y pespunte tabaco.', 229000, c.id, gp.id, m.id, '/src/assets/images/product_recto_selvedge_1796241022722.jpg', '["XS","S","M","L","XL","XXL"]'::jsonb, 28, TRUE, TRUE
FROM categories c, garment_patterns gp, materials m WHERE c.slug = 'denim-selvedge' AND gp.cut_code = 'recto' AND m.code = 'denim'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, slug, name, description, price_cop, category_id, pattern_id, material_id, image_url, available_sizes, stock, is_available, is_featured)
SELECT 'PS-BAG-002', 'baggy-cargo-oliva', 'Baggy Cargo Oliva', 'Silueta baggy en canvas industrial 450gsm con bolsillos cargo de fuelle y pinzas en rodilla.', 268000, c.id, gp.id, m.id, '/src/assets/images/product_baggy_cargo_1796241023134.jpg', '["XS","S","M","L","XL","XXL"]'::jsonb, 18, TRUE, TRUE
FROM categories c, garment_patterns gp, materials m WHERE c.slug = 'cargo-utilitario' AND gp.cut_code = 'baggy' AND m.code = 'canvas'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, slug, name, description, price_cop, category_id, pattern_id, material_id, image_url, available_sizes, stock, is_available, is_featured)
SELECT 'PS-BAR-003', 'barrel-pana-tabaco', 'Barrel Pana 8 Wales', 'Corte barrel escultórico en pana de canal ancho con pinzas curvas y caída arquitectónica.', 259000, c.id, gp.id, m.id, '/src/assets/images/product_barrel_pana_1796241024007.jpg', '["XS","S","M","L","XL","XXL"]'::jsonb, 15, TRUE, TRUE
FROM categories c, garment_patterns gp, materials m WHERE c.slug = 'sastreria-urbana' AND gp.cut_code = 'barrel' AND m.code = 'pana'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, slug, name, description, price_cop, category_id, pattern_id, material_id, image_url, available_sizes, stock, is_available, is_featured)
SELECT 'PS-WID-004', 'wide-leg-gabardina-arena', 'Wide Leg Gabardina Arena', 'Pantalón amplio de sastrería urbana en gabardina fría con doble pinza frontal y pretina extendida.', 249000, c.id, gp.id, m.id, '/src/assets/images/product_wide_gabardina_1796241024112.jpg', '["XS","S","M","L","XL","XXL"]'::jsonb, 22, TRUE, TRUE
FROM categories c, garment_patterns gp, materials m WHERE c.slug = 'sastreria-urbana' AND gp.cut_code = 'wide_leg' AND m.code = 'gabardina'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, slug, name, description, price_cop, category_id, pattern_id, material_id, image_url, available_sizes, stock, is_available, is_featured)
SELECT 'PS-FLA-005', 'flare-dril-obsidiana', 'Flare Dril Obsidiana', 'Corte flare estructurado en dril negro con pespunte crudo de contraste y tiro medio-alto.', 219000, c.id, gp.id, m.id, '/src/assets/images/product_flare_dril_1796241024542.jpg', '["XS","S","M","L","XL","XXL"]'::jsonb, 20, TRUE, TRUE
FROM categories c, garment_patterns gp, materials m WHERE c.slug = 'siluetas-retro' AND gp.cut_code = 'flare' AND m.code = 'dril'
ON CONFLICT (sku) DO NOTHING;

INSERT INTO products (sku, slug, name, description, price_cop, category_id, pattern_id, material_id, image_url, available_sizes, stock, is_available, is_featured)
SELECT 'PS-TAP-006', 'tapered-sarga-petroleo', 'Tapered Sarga Petróleo', 'Muslo amplio y tobillo estilizado en sarga mercerizada resistente con doble pespunte.', 215000, c.id, gp.id, m.id, '/src/assets/images/product_recto_selvedge_1796241022722.jpg', '["XS","S","M","L","XL","XXL"]'::jsonb, 24, TRUE, FALSE
FROM categories c, garment_patterns gp, materials m WHERE c.slug = 'denim-selvedge' AND gp.cut_code = 'tapered' AND m.code = 'sarga'
ON CONFLICT (sku) DO NOTHING;
