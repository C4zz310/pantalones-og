import { query } from '../config/database.js';

export const CatalogMetaModel = {
  async getMaterials() {
    const [matsRes, optsRes] = await Promise.all([
      query('SELECT * FROM materials ORDER BY id ASC'),
      query('SELECT * FROM fabric_options ORDER BY id ASC'),
    ]);
    return matsRes.rows.map((mat) => ({
      ...mat,
      fabric_options: optsRes.rows.filter((opt) => opt.material_id === mat.id),
    }));
  },

  async updateMaterial(
    id: number,
    input: {
      name?: string;
      weightGsm?: number;
      priceModifierCop?: number;
      textureIntensity?: number;
      isActive?: boolean;
    },
  ) {
    const res = await query(
      `UPDATE materials
       SET name = COALESCE($2, name),
           weight_gsm = COALESCE($3, weight_gsm),
           price_modifier_cop = COALESCE($4, price_modifier_cop),
           texture_intensity = COALESCE($5, texture_intensity),
           is_active = COALESCE($6, is_active)
       WHERE id = $1
       RETURNING *`,
      [
        id,
        input.name ?? null,
        input.weightGsm ?? null,
        input.priceModifierCop ?? null,
        input.textureIntensity ?? null,
        input.isActive ?? null,
      ],
    );
    return res.rows[0] ?? null;
  },

  async getPatterns() {
    const res = await query('SELECT * FROM garment_patterns ORDER BY id ASC');
    return res.rows;
  },

  async getSizesAndCharts() {
    const res = await query(
      `SELECT sc.*, s.code AS size_code, s.name AS size_name, s.sort_order
       FROM size_charts sc
       JOIN sizes s ON s.id = sc.size_id
       ORDER BY s.sort_order ASC`,
    );
    return res.rows;
  },

  async updateSizeChart(
    sizeCode: string,
    input: {
      bodyWaistCm: number;
      bodyHipCm: number;
      bodyInseamCm: number;
      bodyOutseamCm: number;
      baseFrontRiseCm: number;
      baseBackRiseCm: number;
      baseThighCm: number;
      baseKneeCm: number;
      baseHemCm: number;
      baseWaistHeightCm: number;
      baseKneePositionCm: number;
      baseHipHeightCm: number;
    },
  ) {
    const res = await query(
      `UPDATE size_charts sc
       SET body_waist_cm = $2,
           body_hip_cm = $3,
           body_inseam_cm = $4,
           body_outseam_cm = $5,
           base_front_rise_cm = $6,
           base_back_rise_cm = $7,
           base_thigh_cm = $8,
           base_knee_cm = $9,
           base_hem_cm = $10,
           base_waist_height_cm = $11,
           base_knee_position_cm = $12,
           base_hip_height_cm = $13
       FROM sizes s
       WHERE sc.size_id = s.id AND s.code = $1
       RETURNING sc.*, s.code AS size_code`,
      [
        sizeCode,
        input.bodyWaistCm,
        input.bodyHipCm,
        input.bodyInseamCm,
        input.bodyOutseamCm,
        input.baseFrontRiseCm,
        input.baseBackRiseCm,
        input.baseThighCm,
        input.baseKneeCm,
        input.baseHemCm,
        input.baseWaistHeightCm,
        input.baseKneePositionCm,
        input.baseHipHeightCm,
      ],
    );
    return res.rows[0] ?? null;
  },
};
