import { getClient, query } from '../config/database.js';

export interface DesignPayload {
  name: string;
  cutCode: string;
  sizeCode: string;
  isCustomMeasurements: boolean;
  materialCode: string;
  colorHex: string;
  threadColor: string;
  stitchColor: string;
  fabricSettings: Record<string, unknown>;
  constructionDetails: Record<string, unknown>;
  editorMeta: Record<string, unknown>;
  estimatedPriceCop: number;
  isPublic: boolean;
  measurements: {
    waistCircumference: number;
    hipCircumference: number;
    frontRise: number;
    backRise: number;
    totalLength: number;
    inseamLength: number;
    thighWidth: number;
    kneeWidth: number;
    hemWidth: number;
    waistHeight: number;
    kneePosition: number;
    hipHeight: number;
    bodyMeasurements?: Record<string, number>;
    easeMeasurements?: Record<string, number>;
  };
  elements: Array<{
    uid: string;
    category: 'pocket' | 'detail';
    type: string;
    viewSide: 'front' | 'back' | 'both';
    posX: number;
    posY: number;
    widthCm: number;
    heightCm: number;
    rotationDeg: number;
    hasFlap: boolean;
    flapShape: string;
    stitchStyle: string;
    colorHex?: string | null;
    isLocked: boolean;
    isVisible: boolean;
    zIndex: number;
    properties: Record<string, unknown>;
  }>;
}

export const DesignModel = {
  async create(userId: number | null, payload: DesignPayload) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const designRes = await client.query<{ id: number }>(
        `INSERT INTO designs (
           user_id, name, cut_code, size_code, is_custom_measurements,
           material_code, color_hex, thread_color, stitch_color,
           fabric_settings, construction_details, editor_meta, estimated_price_cop, is_public
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12::jsonb,$13,$14)
         RETURNING id`,
        [
          userId,
          payload.name,
          payload.cutCode,
          payload.sizeCode,
          payload.isCustomMeasurements,
          payload.materialCode,
          payload.colorHex,
          payload.threadColor,
          payload.stitchColor,
          JSON.stringify(payload.fabricSettings),
          JSON.stringify(payload.constructionDetails),
          JSON.stringify(payload.editorMeta),
          payload.estimatedPriceCop,
          payload.isPublic,
        ],
      );
      const designId = designRes.rows[0].id;

      const m = payload.measurements;
      await client.query(
        `INSERT INTO garment_measurements (
           design_id, waist_circumference_cm, hip_circumference_cm, front_rise_cm, back_rise_cm,
           total_length_cm, inseam_length_cm, thigh_width_cm, knee_width_cm, hem_width_cm,
           waist_height_cm, knee_position_cm, hip_height_cm, body_measurements, ease_measurements
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb)`,
        [
          designId,
          m.waistCircumference,
          m.hipCircumference,
          m.frontRise,
          m.backRise,
          m.totalLength,
          m.inseamLength,
          m.thighWidth,
          m.kneeWidth,
          m.hemWidth,
          m.waistHeight,
          m.kneePosition,
          m.hipHeight,
          JSON.stringify(m.bodyMeasurements ?? {}),
          JSON.stringify(m.easeMeasurements ?? {}),
        ],
      );

      for (const el of payload.elements) {
        await client.query(
          `INSERT INTO design_elements (
             design_id, element_uid, element_category, element_type, view_side,
             pos_x, pos_y, width_cm, height_cm, rotation_deg, has_flap, flap_shape,
             stitch_style, color_hex, is_locked, is_visible, z_index, properties
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18::jsonb)`,
          [
            designId,
            el.uid,
            el.category,
            el.type,
            el.viewSide,
            el.posX,
            el.posY,
            el.widthCm,
            el.heightCm,
            el.rotationDeg,
            el.hasFlap,
            el.flapShape,
            el.stitchStyle,
            el.colorHex ?? null,
            el.isLocked,
            el.isVisible,
            el.zIndex,
            JSON.stringify(el.properties ?? {}),
          ],
        );
      }

      await client.query('COMMIT');
      return this.findById(designId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async update(designId: number, payload: DesignPayload) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      await client.query(
        `UPDATE designs SET
          name = $2,
          cut_code = $3,
          size_code = $4,
          is_custom_measurements = $5,
          material_code = $6,
          color_hex = $7,
          thread_color = $8,
          stitch_color = $9,
          fabric_settings = $10::jsonb,
          construction_details = $11::jsonb,
          editor_meta = $12::jsonb,
          estimated_price_cop = $13,
          is_public = $14,
          updated_at = NOW()
         WHERE id = $1`,
        [
          designId,
          payload.name,
          payload.cutCode,
          payload.sizeCode,
          payload.isCustomMeasurements,
          payload.materialCode,
          payload.colorHex,
          payload.threadColor,
          payload.stitchColor,
          JSON.stringify(payload.fabricSettings),
          JSON.stringify(payload.constructionDetails),
          JSON.stringify(payload.editorMeta),
          payload.estimatedPriceCop,
          payload.isPublic,
        ],
      );

      const m = payload.measurements;
      await client.query(
        `UPDATE garment_measurements SET
          waist_circumference_cm = $2,
          hip_circumference_cm = $3,
          front_rise_cm = $4,
          back_rise_cm = $5,
          total_length_cm = $6,
          inseam_length_cm = $7,
          thigh_width_cm = $8,
          knee_width_cm = $9,
          hem_width_cm = $10,
          waist_height_cm = $11,
          knee_position_cm = $12,
          hip_height_cm = $13,
          body_measurements = $14::jsonb,
          ease_measurements = $15::jsonb
         WHERE design_id = $1`,
        [
          designId,
          m.waistCircumference,
          m.hipCircumference,
          m.frontRise,
          m.backRise,
          m.totalLength,
          m.inseamLength,
          m.thighWidth,
          m.kneeWidth,
          m.hemWidth,
          m.waistHeight,
          m.kneePosition,
          m.hipHeight,
          JSON.stringify(m.bodyMeasurements ?? {}),
          JSON.stringify(m.easeMeasurements ?? {}),
        ],
      );

      await client.query('DELETE FROM design_elements WHERE design_id = $1', [designId]);
      for (const el of payload.elements) {
        await client.query(
          `INSERT INTO design_elements (
             design_id, element_uid, element_category, element_type, view_side,
             pos_x, pos_y, width_cm, height_cm, rotation_deg, has_flap, flap_shape,
             stitch_style, color_hex, is_locked, is_visible, z_index, properties
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18::jsonb)`,
          [
            designId,
            el.uid,
            el.category,
            el.type,
            el.viewSide,
            el.posX,
            el.posY,
            el.widthCm,
            el.heightCm,
            el.rotationDeg,
            el.hasFlap,
            el.flapShape,
            el.stitchStyle,
            el.colorHex ?? null,
            el.isLocked,
            el.isVisible,
            el.zIndex,
            JSON.stringify(el.properties ?? {}),
          ],
        );
      }

      await client.query('COMMIT');
      return this.findById(designId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async findById(id: number) {
    const designRes = await query('SELECT * FROM designs WHERE id = $1 LIMIT 1', [id]);
    const design = designRes.rows[0];
    if (!design) return null;

    const measRes = await query('SELECT * FROM garment_measurements WHERE design_id = $1 LIMIT 1', [id]);
    const elemRes = await query(
      'SELECT * FROM design_elements WHERE design_id = $1 ORDER BY z_index ASC, id ASC',
      [id],
    );

    const m = measRes.rows[0];
    return {
      id: design.id,
      userId: design.user_id,
      name: design.name,
      cutCode: design.cut_code,
      sizeCode: design.size_code,
      isCustomMeasurements: design.is_custom_measurements,
      materialCode: design.material_code,
      colorHex: design.color_hex,
      threadColor: design.thread_color,
      stitchColor: design.stitch_color,
      fabricSettings: design.fabric_settings,
      constructionDetails: design.construction_details,
      editorMeta: design.editor_meta,
      estimatedPriceCop: design.estimated_price_cop,
      isPublic: design.is_public,
      createdAt: design.created_at,
      updatedAt: design.updated_at,
      measurements: m
        ? {
            waistCircumference: Number(m.waist_circumference_cm),
            hipCircumference: Number(m.hip_circumference_cm),
            frontRise: Number(m.front_rise_cm),
            backRise: Number(m.back_rise_cm),
            totalLength: Number(m.total_length_cm),
            inseamLength: Number(m.inseam_length_cm),
            thighWidth: Number(m.thigh_width_cm),
            kneeWidth: Number(m.knee_width_cm),
            hemWidth: Number(m.hem_width_cm),
            waistHeight: Number(m.waist_height_cm),
            kneePosition: Number(m.knee_position_cm),
            hipHeight: Number(m.hip_height_cm),
            bodyMeasurements: m.body_measurements ?? {},
            easeMeasurements: m.ease_measurements ?? {},
          }
        : null,
      elements: elemRes.rows.map((el) => ({
        id: el.id,
        uid: el.element_uid,
        category: el.element_category,
        type: el.element_type,
        viewSide: el.view_side,
        posX: Number(el.pos_x),
        posY: Number(el.pos_y),
        widthCm: Number(el.width_cm),
        heightCm: Number(el.height_cm),
        rotationDeg: Number(el.rotation_deg),
        hasFlap: Boolean(el.has_flap),
        flapShape: el.flap_shape,
        stitchStyle: el.stitch_style,
        colorHex: el.color_hex,
        isLocked: Boolean(el.is_locked),
        isVisible: Boolean(el.is_visible),
        zIndex: Number(el.z_index),
        properties: el.properties ?? {},
      })),
    };
  },

  async findByUserId(userId: number) {
    const res = await query<{ id: number }>(
      'SELECT id FROM designs WHERE user_id = $1 ORDER BY updated_at DESC',
      [userId],
    );
    const results = [];
    for (const row of res.rows) {
      const full = await this.findById(row.id);
      if (full) results.push(full);
    }
    return results;
  },

  async findAllForAdmin() {
    const res = await query(
      `SELECT d.*, u.full_name AS author_name, u.email AS author_email
       FROM designs d
       LEFT JOIN users u ON u.id = d.user_id
       ORDER BY d.updated_at DESC`,
    );
    return res.rows;
  },

  async delete(id: number): Promise<boolean> {
    const res = await query('DELETE FROM designs WHERE id = $1', [id]);
    return (res.rowCount ?? 0) > 0;
  },
};
