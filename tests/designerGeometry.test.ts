import { describe, expect, it } from 'vitest';
import {
  BASE_SIZE_CHARTS,
  computeMeasurementBreakdown,
  createInitialDesign,
  CUT_DEFINITIONS,
  MATERIAL_DEFINITIONS,
} from '../src/features/designer/data/patternsAndSizes';
import {
  buildPocketLocalPath,
  clampPocketToGarment,
  computeTrouserGeometry,
} from '../src/features/designer/geometry/trouserGeometry';
import type { CutCode, MaterialCode, PocketElement, PocketType, SizeCode } from '../src/types/designer';

describe('Geometría Paramétrica 2D y Patronaje de Pantalones', () => {
  it('genera contornos SVG válidos de frente y espalda para los 12 cortes', () => {
    const cuts = Object.keys(CUT_DEFINITIONS) as CutCode[];
    expect(cuts).toHaveLength(12);

    const silhouettes = new Set<string>();
    for (const cut of cuts) {
      const design = createInitialDesign(cut, 'M', 'denim');
      const geo = computeTrouserGeometry(design.measurements, cut);
      expect(geo.front.silhouettePath).toMatch(/^M /);
      expect(geo.front.silhouettePath).toContain('Z');
      expect(geo.back.silhouettePath).toMatch(/^M /);
      expect(geo.back.silhouettePath).toContain('Z');
      expect(geo.front.silhouettePath).not.toContain('NaN');
      expect(geo.back.silhouettePath).not.toContain('NaN');
      silhouettes.add(geo.front.silhouettePath);
    }
    // Every cut must yield a genuinely distinct geometry
    expect(silhouettes.size).toBe(12);
  });

  it('distingue medidas corporales, holgura de confección y prenda terminada en tallas XS a XXL', () => {
    const sizes: SizeCode[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
    for (const sz of sizes) {
      const baggy = computeMeasurementBreakdown(sz, 'baggy', BASE_SIZE_CHARTS);
      const slim = computeMeasurementBreakdown(sz, 'slim', BASE_SIZE_CHARTS);
      expect(baggy.body.waistCircumference).toBe(slim.body.waistCircumference);
      expect(baggy.finished.hipCircumference).toBeGreaterThan(slim.finished.hipCircumference);
      expect(baggy.finished.thighWidth).toBeGreaterThan(slim.finished.thighWidth);
    }
  });

  it('recalcula cintura, cadera, tiro y piernas sin romper el contorno al variar medidas', () => {
    const base = createInitialDesign('barrel', 'M', 'pana');
    const modified = {
      ...base.measurements,
      waistCircumference: 96,
      hipCircumference: 122,
      frontRise: 33,
      backRise: 44,
      thighWidth: 37,
      kneeWidth: 31,
      hemWidth: 20,
      totalLength: 112,
    };
    const geo = computeTrouserGeometry(modified, 'barrel');
    expect(geo.front.landmarksCm.halfHip).toBeGreaterThan(geo.front.landmarksCm.halfWaist);
    expect(geo.front.landmarksCm.kneeOuter).toBeGreaterThan(geo.front.landmarksCm.kneeInner);
    expect(geo.front.landmarksCm.hemOuter).toBeGreaterThan(geo.front.landmarksCm.hemInner);
    expect(geo.front.silhouettePath).not.toContain('NaN');
  });

  it('mantiene bolsillos delanteros, traseros y cargo dentro de los límites de la prenda', () => {
    const design = createInitialDesign('cargo', 'M', 'canvas');
    const geo = computeTrouserGeometry(design.measurements, 'cargo');

    const extremePocket: PocketElement = {
      uid: 'test-extreme',
      category: 'pocket',
      type: 'cargo_flap',
      label: 'Cargo Prueba',
      viewSide: 'front',
      posX: 90, // far outside right leg
      posY: -10, // above waistband
      widthCm: 14,
      heightCm: 18,
      rotationDeg: 0,
      hasFlap: true,
      flapShape: 'pointed',
      stitchStyle: 'double',
      colorHex: null,
      isLocked: false,
      isVisible: true,
      zIndex: 20,
      properties: {},
    };

    const clamped = clampPocketToGarment(extremePocket, geo.front);
    expect(clamped.posY).toBeGreaterThanOrEqual(geo.front.landmarksCm.waistBottom);
    expect(Math.abs(clamped.posX)).toBeLessThan(geo.front.landmarksCm.thighOuter + 5);
  });

  it('genera trazos vectoriales para los 11 tipos de bolsillos y 8 materiales', () => {
    const pocketTypes: PocketType[] = [
      'front_curved',
      'front_slanted',
      'coin_pocket',
      'back_patch',
      'back_rectangular',
      'back_custom',
      'cargo_pocket',
      'cargo_flap',
      'welt_pocket',
      'side_pocket',
      'zip_pocket',
    ];
    for (const type of pocketTypes) {
      const paths = buildPocketLocalPath({
        uid: type,
        category: 'pocket',
        type,
        label: type,
        viewSide: 'front',
        posX: 12,
        posY: 8,
        widthCm: 12,
        heightCm: 13,
        rotationDeg: 0,
        hasFlap: type === 'cargo_flap',
        flapShape: 'pointed',
        stitchStyle: 'double',
        colorHex: null,
        isLocked: false,
        isVisible: true,
        zIndex: 20,
        properties: {},
      });
      expect(paths.bodyPath.length).toBeGreaterThan(5);
      expect(paths.stitchPath.length).toBeGreaterThan(5);
    }

    const materials = Object.keys(MATERIAL_DEFINITIONS) as MaterialCode[];
    expect(materials).toHaveLength(8);
  });

  it('genera vista lateral completa y nodos vectoriales interactivos para edición con mouse', () => {
    const design = createInitialDesign('cargo', 'M', 'gabardina');
    const geo = computeTrouserGeometry(design.measurements, 'cargo', true);

    expect(geo.viewBox.width).toBe(1140);
    expect(geo.sideProfile.silhouettePath).toMatch(/^M /);
    expect(geo.sideProfile.silhouettePath).toContain('Z');
    expect(geo.sideProfile.silhouettePath).not.toContain('NaN');
    expect(geo.sideProfile.cargoPocketPath).toMatch(/^M /);
    expect(geo.sideProfile.hemDartPath).toMatch(/^M /);

    expect(geo.front.backWaistInnerRimPath).toMatch(/^M /);
    expect(geo.front.hemDartPaths).toHaveLength(2);
    expect(geo.front.vectorNodes.map((n) => n.id)).toEqual([
      'waist',
      'hip',
      'crotch',
      'thigh',
      'knee',
      'hem',
    ]);
  });
});

