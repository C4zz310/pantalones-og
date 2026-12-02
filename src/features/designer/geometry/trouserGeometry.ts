import type {
  CutCode,
  GarmentMeasurements,
  PocketElement,
} from '../../../types/designer';
import { CUT_DEFINITIONS } from '../data/patternsAndSizes';

/** Scale factor converting physical centimeters (cm) to relative SVG user units */
export const SVG_PX_PER_CM = 5.0;
export const SVG_TOP_OFFSET = 44;

export interface Point2D {
  x: number;
  y: number;
}

export interface VectorNodeSpec {
  id: 'waist' | 'hip' | 'crotch' | 'thigh' | 'knee' | 'hem';
  label: string;
  x: number;
  y: number;
  axis: 'x' | 'y' | 'xy';
  mirrorX?: number;
}

export interface ViewGeometry {
  side: 'front' | 'back';
  centerX: number;
  silhouettePath: string;
  backWaistInnerRimPath: string;
  waistbandPath: string;
  waistbandStitchPath: string;
  centerSeamPath: string;
  flyCurvePath: string;
  yokePath: string;
  yokeStitchPath: string;
  hemLeftPath: string;
  hemRightPath: string;
  hemDartPaths: string[];
  thighCutSeamPath: string;
  crotchWhiskerPaths: string[];
  kneeTickPaths: string[];
  outseamStitchLeft: string;
  outseamStitchRight: string;
  inseamStitchLeft: string;
  inseamStitchRight: string;
  beltLoopAnchors: Array<{ x: number; y: number; height: number }>;
  pleatPaths: string[];
  vectorNodes: VectorNodeSpec[];
  landmarksCm: {
    waistTopCenter: number;
    waistTopEdge: number;
    waistBottom: number;
    hip: number;
    crotchFork: number;
    thigh: number;
    knee: number;
    hem: number;
    halfWaist: number;
    halfHip: number;
    thighOuter: number;
    thighInner: number;
    kneeOuter: number;
    kneeInner: number;
    hemOuter: number;
    hemInner: number;
  };
  sampleHalfCrossSection: (yCm: number) => { innerCm: number; outerCm: number };
}

export interface SideProfileGeometry {
  centerX: number;
  silhouettePath: string;
  waistbandPath: string;
  waistbandStitchPath: string;
  sideSeamPath: string;
  sideSeamStitchPath: string;
  yokePath: string;
  pocketFrontPath: string;
  pocketBackPath: string;
  cargoPocketPath: string;
  cargoZipPath: string;
  hemPath: string;
  hemDartPath: string;
  thighCutPath: string;
  beltLoopAnchors: Array<{ x: number; y: number; height: number }>;
}

export interface ComputedTrouserGeometry {
  viewBox: { width: number; height: number };
  front: ViewGeometry;
  back: ViewGeometry;
  sideProfile: SideProfileGeometry;
  scale: number;
}

function p(cx: number, xCm: number, yCm: number): Point2D {
  return {
    x: Number((cx + xCm * SVG_PX_PER_CM).toFixed(2)),
    y: Number((SVG_TOP_OFFSET + yCm * SVG_PX_PER_CM).toFixed(2)),
  };
}

function ptStr(pt: Point2D): string {
  return `${pt.x},${pt.y}`;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function buildSideView(
  side: 'front' | 'back',
  centerX: number,
  m: GarmentMeasurements,
  cutCode: CutCode,
): ViewGeometry {
  const cut = CUT_DEFINITIONS[cutCode] ?? CUT_DEFINITIONS.recto;

  const totalLen = clamp(m.totalLength, 78, 130);
  const waistH = clamp(m.waistHeight, 2.5, 9.5);
  const hipH = clamp(m.hipHeight, waistH + 7, totalLen * 0.34);

  const riseBase = side === 'front' ? m.frontRise : m.backRise * 0.78;
  const inseamSuggestedFork = totalLen - m.inseamLength;
  const rawFork = riseBase * 0.75 + inseamSuggestedFork * 0.25;
  const yFork = clamp(rawFork, hipH + 4.0, totalLen - 34);
  const yThigh = yFork + 5.5;
  const yKnee = clamp(waistH + m.kneePosition, yThigh + 10, totalLen - 14);
  const yHem = totalLen;

  const panelFactor = side === 'front' ? 0.975 : 1.025;
  const halfWaist = clamp((m.waistCircumference / 4) * panelFactor, 13, 38);
  const halfHip = clamp(
    (m.hipCircumference / 4) * (side === 'front' ? 0.96 : 1.04),
    halfWaist + 1.5,
    44,
  );

  const thighW = clamp(m.thighWidth, 18, 46);
  const kneeW = clamp(m.kneeWidth, 13, 40);
  const hemW = clamp(m.hemWidth, 11, 42);

  const thighInner = 1.2;
  const thighOuter = Math.max(halfHip + 0.5, thighInner + thighW * 0.92);

  const barrelBow = cut.barrelCurveCm;
  const kneeCenter = clamp(halfHip * 0.56 + barrelBow * 0.45, kneeW * 0.5 + 2.2, 26);
  const kneeInner = Math.max(2.1, kneeCenter - kneeW / 2);
  const kneeOuter = kneeInner + kneeW;

  const hemCenter = clamp(
    halfHip * 0.6 + (cut.legFlareFactor > 0.1 ? 0.8 : -0.2),
    hemW * 0.5 + 2.8,
    27,
  );
  const hemInner = Math.max(2.6, hemCenter - hemW / 2);
  const hemOuter = hemInner + hemW;

  const waistEdgeY = side === 'front' ? 0.2 : 0.0;
  const waistCenterTopY = side === 'front' ? 1.5 : -0.9;
  const waistCenterBotY = waistCenterTopY + waistH;
  const waistEdgeBotY = waistEdgeY + waistH;

  const sampleHalfCrossSection = (yCm: number) => {
    if (yCm <= waistEdgeBotY) {
      return { innerCm: 0, outerCm: halfWaist };
    }
    if (yCm <= hipH) {
      const t = (yCm - waistEdgeBotY) / Math.max(1, hipH - waistEdgeBotY);
      const smoothT = t * t * (3 - 2 * t);
      return { innerCm: 0, outerCm: lerp(halfWaist, halfHip, smoothT) };
    }
    if (yCm <= yThigh) {
      const t = clamp((yCm - yFork) / Math.max(1, yThigh - yFork), 0, 1);
      const outerT = (yCm - hipH) / Math.max(1, yThigh - hipH);
      return {
        innerCm: yCm <= yFork ? 0 : lerp(0, thighInner, t),
        outerCm: lerp(halfHip, thighOuter, outerT),
      };
    }
    if (yCm <= yKnee) {
      const t = (yCm - yThigh) / Math.max(1, yKnee - yThigh);
      return {
        innerCm: lerp(thighInner, kneeInner, t),
        outerCm: lerp(thighOuter, kneeOuter, t) + Math.sin(t * Math.PI) * barrelBow * 0.35,
      };
    }
    const t = clamp((yCm - yKnee) / Math.max(1, yHem - yKnee), 0, 1);
    return {
      innerCm: lerp(kneeInner, hemInner, t),
      outerCm: lerp(kneeOuter, hemOuter, t),
    };
  };

  const wTopL = p(centerX, -halfWaist, waistEdgeY);
  const wTopC = p(centerX, 0, waistCenterTopY);
  const wTopR = p(centerX, halfWaist, waistEdgeY);

  const hipR = p(centerX, halfHip, hipH);
  const hipL = p(centerX, -halfHip, hipH);

  const thighOutR = p(centerX, thighOuter, yThigh);
  const thighOutL = p(centerX, -thighOuter, yThigh);

  const kneeOutR = p(centerX, kneeOuter, yKnee);
  const kneeOutL = p(centerX, -kneeOuter, yKnee);

  const hemOutR = p(centerX, hemOuter, yHem);
  const hemOutL = p(centerX, -hemOuter, yHem);

  const hemInR = p(centerX, hemInner, yHem);
  const hemInL = p(centerX, -hemInner, yHem);

  const kneeInR = p(centerX, kneeInner, yKnee);
  const kneeInL = p(centerX, -kneeInner, yKnee);

  const thighInR = p(centerX, thighInner, yThigh);
  const thighInL = p(centerX, -thighInner, yThigh);

  const forkC = p(centerX, 0, yFork);

  const wEdgeBotR = p(centerX, halfWaist + (halfHip - halfWaist) * 0.17, waistEdgeBotY);
  const wEdgeBotL = p(centerX, -(halfWaist + (halfHip - halfWaist) * 0.17), waistEdgeBotY);
  const barrelMidCtrlX = barrelBow * 0.7 * SVG_PX_PER_CM;

  const silhouettePath = [
    `M ${ptStr(wTopL)}`,
    `Q ${ptStr(p(centerX, -halfWaist * 0.5, waistEdgeY + (waistCenterTopY - waistEdgeY) * 0.65))} ${ptStr(wTopC)}`,
    `Q ${ptStr(p(centerX, halfWaist * 0.5, waistEdgeY + (waistCenterTopY - waistEdgeY) * 0.65))} ${ptStr(wTopR)}`,
    `L ${ptStr(wEdgeBotR)}`,
    `C ${hipR.x - (halfHip - halfWaist) * 0.35},${wEdgeBotR.y + (hipR.y - wEdgeBotR.y) * 0.35} ${hipR.x},${wEdgeBotR.y + (hipR.y - wEdgeBotR.y) * 0.68} ${ptStr(hipR)}`,
    `C ${hipR.x},${hipR.y + (thighOutR.y - hipR.y) * 0.45} ${thighOutR.x},${hipR.y + (thighOutR.y - hipR.y) * 0.65} ${ptStr(thighOutR)}`,
    `C ${thighOutR.x + barrelMidCtrlX * 0.5},${thighOutR.y + (kneeOutR.y - thighOutR.y) * 0.35} ${kneeOutR.x + barrelMidCtrlX},${thighOutR.y + (kneeOutR.y - thighOutR.y) * 0.7} ${ptStr(kneeOutR)}`,
    `C ${kneeOutR.x + barrelMidCtrlX * 0.2},${kneeOutR.y + (hemOutR.y - kneeOutR.y) * 0.35} ${hemOutR.x},${kneeOutR.y + (hemOutR.y - kneeOutR.y) * 0.72} ${ptStr(hemOutR)}`,
    `Q ${(hemOutR.x + hemInR.x) / 2},${hemOutR.y + 3.0} ${ptStr(hemInR)}`,
    `C ${hemInR.x},${kneeInR.y + (hemInR.y - kneeInR.y) * 0.68} ${kneeInR.x},${kneeInR.y + (hemInR.y - kneeInR.y) * 0.32} ${ptStr(kneeInR)}`,
    `C ${kneeInR.x},${thighInR.y + (kneeInR.y - thighInR.y) * 0.65} ${thighInR.x},${thighInR.y + (kneeInR.y - thighInR.y) * 0.35} ${ptStr(thighInR)}`,
    `Q ${thighInR.x * 0.55 + forkC.x * 0.45},${forkC.y + 4.2} ${ptStr(forkC)}`,
    `Q ${thighInL.x * 0.55 + forkC.x * 0.45},${forkC.y + 4.2} ${ptStr(thighInL)}`,
    `C ${thighInL.x},${thighInL.y + (kneeInL.y - thighInL.y) * 0.35} ${kneeInL.x},${thighInL.y + (kneeInL.y - thighInL.y) * 0.65} ${ptStr(kneeInL)}`,
    `C ${kneeInL.x},${kneeInL.y + (hemInL.y - kneeInL.y) * 0.32} ${hemInL.x},${kneeInL.y + (hemInL.y - kneeInL.y) * 0.68} ${ptStr(hemInL)}`,
    `Q ${(hemInL.x + hemOutL.x) / 2},${hemOutL.y + 3.0} ${ptStr(hemOutL)}`,
    `C ${hemOutL.x},${kneeOutL.y + (hemOutL.y - kneeOutL.y) * 0.72} ${kneeOutL.x - barrelMidCtrlX * 0.2},${kneeOutL.y + (hemOutL.y - kneeOutL.y) * 0.35} ${ptStr(kneeOutL)}`,
    `C ${kneeOutL.x - barrelMidCtrlX},${thighOutL.y + (kneeOutL.y - thighOutL.y) * 0.7} ${thighOutL.x - barrelMidCtrlX * 0.5},${thighOutL.y + (kneeOutL.y - thighOutL.y) * 0.35} ${ptStr(thighOutL)}`,
    `C ${thighOutL.x},${hipL.y + (thighOutL.y - hipL.y) * 0.65} ${hipL.x},${hipL.y + (thighOutL.y - hipL.y) * 0.45} ${ptStr(hipL)}`,
    `C ${hipL.x},${wEdgeBotL.y + (hipL.y - wEdgeBotL.y) * 0.68} ${hipL.x + (halfHip - halfWaist) * 0.35},${wEdgeBotL.y + (hipL.y - wEdgeBotL.y) * 0.35} ${ptStr(wEdgeBotL)}`,
    'Z',
  ].join(' ');

  const backRimPeak = p(centerX, 0, -1.05);
  const backWaistInnerRimPath =
    side === 'front'
      ? `M ${ptStr(wTopL)} Q ${ptStr(backRimPeak)} ${ptStr(wTopR)} Q ${ptStr(p(centerX, halfWaist * 0.5, waistEdgeY + (waistCenterTopY - waistEdgeY) * 0.65))} ${ptStr(wTopC)} Q ${ptStr(p(centerX, -halfWaist * 0.5, waistEdgeY + (waistCenterTopY - waistEdgeY) * 0.65))} ${ptStr(wTopL)} Z`
      : '';

  const wBotC = p(centerX, 0, waistCenterBotY);
  const waistbandPath = [
    `M ${ptStr(wTopL)}`,
    `Q ${ptStr(p(centerX, -halfWaist * 0.5, waistEdgeY + (waistCenterTopY - waistEdgeY) * 0.65))} ${ptStr(wTopC)}`,
    `Q ${ptStr(p(centerX, halfWaist * 0.5, waistEdgeY + (waistCenterTopY - waistEdgeY) * 0.65))} ${ptStr(wTopR)}`,
    `L ${ptStr(wEdgeBotR)}`,
    `Q ${ptStr(p(centerX, halfWaist * 0.5, waistEdgeBotY + (waistCenterBotY - waistEdgeBotY) * 0.65))} ${ptStr(wBotC)}`,
    `Q ${ptStr(p(centerX, -halfWaist * 0.5, waistEdgeBotY + (waistCenterBotY - waistEdgeBotY) * 0.65))} ${ptStr(wEdgeBotL)}`,
    'Z',
  ].join(' ');

  const stitchOffset = 0.6;
  const waistbandStitchPath = [
    `M ${ptStr(p(centerX, -halfWaist - 0.1, waistEdgeBotY - stitchOffset))}`,
    `Q ${ptStr(p(centerX, -halfWaist * 0.5, waistEdgeBotY + (waistCenterBotY - waistEdgeBotY) * 0.65 - stitchOffset))} ${ptStr(p(centerX, 0, waistCenterBotY - stitchOffset))}`,
    `Q ${ptStr(p(centerX, halfWaist * 0.5, waistEdgeBotY + (waistCenterBotY - waistEdgeBotY) * 0.65 - stitchOffset))} ${ptStr(p(centerX, halfWaist + 0.1, waistEdgeBotY - stitchOffset))}`,
  ].join(' ');

  const centerSeamPath = `M ${ptStr(wBotC)} L ${ptStr(forkC)}`;
  const flyLengthCm = Math.max(10, (yFork - waistCenterBotY) * 0.68);
  const flyBotY = waistCenterBotY + flyLengthCm;
  const flyCurvePath =
    side === 'front'
      ? `M ${centerX},${wBotC.y} L ${centerX},${SVG_TOP_OFFSET + (flyBotY - 3) * SVG_PX_PER_CM} Q ${centerX},${SVG_TOP_OFFSET + flyBotY * SVG_PX_PER_CM} ${centerX - 3.3 * SVG_PX_PER_CM},${SVG_TOP_OFFSET + flyBotY * SVG_PX_PER_CM} M ${centerX - 3.3 * SVG_PX_PER_CM},${SVG_TOP_OFFSET + flyBotY * SVG_PX_PER_CM} L ${centerX - 3.3 * SVG_PX_PER_CM},${wBotC.y}`
      : '';

  const yokeSideY = waistEdgeBotY + 3.2;
  const yokeCenterY = waistCenterBotY + 6.4;
  const yokeLeftPt = p(centerX, -(halfWaist + (halfHip - halfWaist) * 0.25), yokeSideY);
  const yokeRightPt = p(centerX, halfWaist + (halfHip - halfWaist) * 0.25, yokeSideY);
  const yokeMidPt = p(centerX, 0, yokeCenterY);
  const yokePath =
    side === 'back' ? `M ${ptStr(yokeLeftPt)} L ${ptStr(yokeMidPt)} L ${ptStr(yokeRightPt)}` : '';
  const yokeStitchPath =
    side === 'back'
      ? `M ${yokeLeftPt.x},${yokeLeftPt.y + 3.0} L ${yokeMidPt.x},${yokeMidPt.y + 3.0} L ${yokeRightPt.x},${yokeRightPt.y + 3.0}`
      : '';

  const hemOffsetPx = 2.2 * SVG_PX_PER_CM;
  const hemLeftPath = `M ${hemOutL.x + 1},${hemOutL.y - hemOffsetPx} Q ${(hemInL.x + hemOutL.x) / 2},${hemOutL.y - hemOffsetPx + 2.5} ${hemInL.x - 1},${hemInL.y - hemOffsetPx}`;
  const hemRightPath = `M ${hemInR.x + 1},${hemInR.y - hemOffsetPx} Q ${(hemInR.x + hemOutR.x) / 2},${hemOutR.y - hemOffsetPx + 2.5} ${hemOutR.x - 1},${hemOutR.y - hemOffsetPx}`;

  const hemDartH = 10.5 * SVG_PX_PER_CM;
  const leftLegHemCx = (hemInL.x + hemOutL.x) / 2;
  const rightLegHemCx = (hemInR.x + hemOutR.x) / 2;
  const hemDartPaths = [
    `M ${leftLegHemCx},${hemOutL.y - hemOffsetPx} L ${leftLegHemCx},${hemOutL.y - hemDartH}`,
    `M ${rightLegHemCx},${hemOutR.y - hemOffsetPx} L ${rightLegHemCx},${hemOutR.y - hemDartH}`,
  ];

  const yCutSeam = yFork + 3.5;
  const cutSec = sampleHalfCrossSection(yCutSeam);
  const yCutPx = SVG_TOP_OFFSET + yCutSeam * SVG_PX_PER_CM;
  const thighCutSeamPath = `M ${centerX - cutSec.outerCm * SVG_PX_PER_CM},${yCutPx} L ${centerX - cutSec.innerCm * SVG_PX_PER_CM},${yCutPx} M ${centerX + cutSec.innerCm * SVG_PX_PER_CM},${yCutPx} L ${centerX + cutSec.outerCm * SVG_PX_PER_CM},${yCutPx}`;

  const crotchWhiskerPaths = [
    `M ${forkC.x - 3},${forkC.y - 6} Q ${forkC.x - 11},${forkC.y - 4} ${forkC.x - 16},${forkC.y - 1}`,
    `M ${forkC.x + 3},${forkC.y - 6} Q ${forkC.x + 11},${forkC.y - 4} ${forkC.x + 16},${forkC.y - 1}`,
  ];
  const kneeTickPaths = [
    `M ${kneeInL.x - 2},${kneeInL.y} Q ${kneeInL.x - 9},${kneeInL.y - 2.5} ${kneeInL.x - 14},${kneeInL.y - 1.5}`,
    `M ${kneeInR.x + 2},${kneeInR.y} Q ${kneeInR.x + 9},${kneeInR.y - 2.5} ${kneeInR.x + 14},${kneeInR.y - 1.5}`,
  ];

  const stIn = 3.0;
  const outseamStitchRight = `M ${wEdgeBotR.x - stIn},${wEdgeBotR.y + 2} C ${hipR.x - stIn},${wEdgeBotR.y + (hipR.y - wEdgeBotR.y) * 0.68} ${hipR.x - stIn},${hipR.y} ${hipR.x - stIn},${hipR.y} L ${thighOutR.x - stIn},${thighOutR.y} L ${kneeOutR.x - stIn},${kneeOutR.y} L ${hemOutR.x - stIn},${hemOutR.y - 3}`;
  const outseamStitchLeft = `M ${wEdgeBotL.x + stIn},${wEdgeBotL.y + 2} C ${hipL.x + stIn},${wEdgeBotL.y + (hipL.y - wEdgeBotL.y) * 0.68} ${hipL.x + stIn},${hipL.y} ${hipL.x + stIn},${hipL.y} L ${thighOutL.x + stIn},${thighOutL.y} L ${kneeOutL.x + stIn},${kneeOutL.y} L ${hemOutL.x + stIn},${hemOutL.y - 3}`;
  const inseamStitchRight = `M ${forkC.x + 2},${forkC.y + 2} Q ${thighInR.x + stIn},${forkC.y + 8} ${thighInR.x + stIn},${thighInR.y} L ${kneeInR.x + stIn},${kneeInR.y} L ${hemInR.x + stIn},${hemInR.y - 3}`;
  const inseamStitchLeft = `M ${forkC.x - 2},${forkC.y + 2} Q ${thighInL.x - stIn},${forkC.y + 8} ${thighInL.x - stIn},${thighInL.y} L ${kneeInL.x - stIn},${kneeInL.y} L ${hemInL.x - stIn},${hemInL.y - 3}`;

  const beltPositions = [-0.8, -0.35, 0.35, 0.8];
  if (side === 'back') {
    beltPositions.splice(2, 0, 0);
  }
  const beltLoopAnchors = beltPositions.map((frac) => {
    const xCm = halfWaist * frac;
    const t = Math.abs(frac);
    const topYCm = lerp(waistCenterTopY, waistEdgeY, t);
    return {
      x: centerX + xCm * SVG_PX_PER_CM,
      y: SVG_TOP_OFFSET + topYCm * SVG_PX_PER_CM,
      height: waistH * SVG_PX_PER_CM + 3.0,
    };
  });

  const pleatPaths: string[] = [];
  if (side === 'front') {
    const p1L = p(centerX, -halfWaist * 0.42, waistEdgeBotY);
    const p1LEnd = p(centerX, -halfWaist * 0.45, waistEdgeBotY + 11.5);
    const p1R = p(centerX, halfWaist * 0.42, waistEdgeBotY);
    const p1REnd = p(centerX, halfWaist * 0.45, waistEdgeBotY + 11.5);
    pleatPaths.push(`M ${ptStr(p1L)} L ${ptStr(p1LEnd)}`, `M ${ptStr(p1R)} L ${ptStr(p1REnd)}`);
  } else {
    const dL = p(centerX, -halfWaist * 0.48, waistEdgeBotY);
    const dLEnd = p(centerX, -halfWaist * 0.46, waistEdgeBotY + 9.5);
    const dR = p(centerX, halfWaist * 0.48, waistEdgeBotY);
    const dREnd = p(centerX, halfWaist * 0.46, waistEdgeBotY + 9.5);
    pleatPaths.push(`M ${ptStr(dL)} L ${ptStr(dLEnd)}`, `M ${ptStr(dR)} L ${ptStr(dREnd)}`);
  }

  // Stabilized vector anchor nodes with deterministic single-axis or orthogonal axes
  const vectorNodes: VectorNodeSpec[] = [
    { id: 'waist', label: 'Cintura', x: wTopR.x, y: wTopR.y, axis: 'x', mirrorX: wTopL.x },
    { id: 'hip', label: 'Cadera', x: hipR.x, y: hipR.y, axis: 'x', mirrorX: hipL.x },
    { id: 'crotch', label: 'Tiro', x: forkC.x, y: forkC.y, axis: 'y' },
    { id: 'thigh', label: 'Muslo', x: thighOutR.x, y: thighOutR.y, axis: 'x', mirrorX: thighOutL.x },
    { id: 'knee', label: 'Rodilla', x: kneeOutR.x, y: kneeOutR.y, axis: 'xy', mirrorX: kneeOutL.x },
    { id: 'hem', label: 'Bajo / Largo', x: hemOutR.x, y: hemOutR.y, axis: 'xy', mirrorX: hemOutL.x },
  ];

  return {
    side,
    centerX,
    silhouettePath,
    backWaistInnerRimPath,
    waistbandPath,
    waistbandStitchPath,
    centerSeamPath,
    flyCurvePath,
    yokePath,
    yokeStitchPath,
    hemLeftPath,
    hemRightPath,
    hemDartPaths,
    thighCutSeamPath,
    crotchWhiskerPaths,
    kneeTickPaths,
    outseamStitchLeft,
    outseamStitchRight,
    inseamStitchLeft,
    inseamStitchRight,
    beltLoopAnchors,
    pleatPaths,
    vectorNodes,
    landmarksCm: {
      waistTopCenter: waistCenterTopY,
      waistTopEdge: waistEdgeY,
      waistBottom: waistEdgeBotY,
      hip: hipH,
      crotchFork: yFork,
      thigh: yThigh,
      knee: yKnee,
      hem: yHem,
      halfWaist,
      halfHip,
      thighOuter,
      thighInner,
      kneeOuter,
      kneeInner,
      hemOuter,
      hemInner,
    },
    sampleHalfCrossSection,
  };
}

function buildSideProfileView(
  centerX: number,
  m: GarmentMeasurements,
): SideProfileGeometry {
  const totalLen = clamp(m.totalLength, 78, 130);
  const waistH = clamp(m.waistHeight, 2.5, 9.5);
  const hipH = clamp(m.hipHeight, waistH + 7, totalLen * 0.34);
  const yKnee = clamp(waistH + m.kneePosition, hipH + 14, totalLen - 14);
  const yHem = totalLen;

  const waistDepth = clamp(m.waistCircumference * 0.14, 9, 22);
  const hipDepth = clamp(m.hipCircumference * 0.16, 12, 26);
  const kneeDepth = clamp(m.kneeWidth * 0.72, 10, 22);
  const hemDepth = clamp(m.hemWidth * 0.76, 9, 22);

  const wFront = p(centerX, -waistDepth * 0.45, 1.0);
  const wBack = p(centerX, waistDepth * 0.55, -1.2);
  const wBotFront = p(centerX, -waistDepth * 0.48, 1.0 + waistH);
  const wBotBack = p(centerX, waistDepth * 0.58, -1.2 + waistH);

  const hipFront = p(centerX, -hipDepth * 0.46, hipH);
  const hipBack = p(centerX, hipDepth * 0.64, hipH);

  const kneeFront = p(centerX, -kneeDepth * 0.44, yKnee);
  const kneeBack = p(centerX, kneeDepth * 0.56, yKnee);

  const hemFront = p(centerX, -hemDepth * 0.42, yHem);
  const hemBack = p(centerX, hemDepth * 0.52, yHem);

  const silhouettePath = [
    `M ${ptStr(wFront)}`,
    `L ${ptStr(wBack)}`,
    `C ${hipBack.x + 4},${wBotBack.y + (hipBack.y - wBotBack.y) * 0.45} ${hipBack.x + 2},${hipBack.y - 10} ${ptStr(hipBack)}`,
    `C ${hipBack.x},${hipBack.y + 45} ${kneeBack.x + 2},${kneeBack.y - 35} ${ptStr(kneeBack)}`,
    `L ${ptStr(hemBack)}`,
    `Q ${(hemFront.x + hemBack.x) / 2},${hemBack.y + 3} ${ptStr(hemFront)}`,
    `L ${ptStr(kneeFront)}`,
    `C ${kneeFront.x - 2},${kneeFront.y - 35} ${hipFront.x},${hipFront.y + 40} ${ptStr(hipFront)}`,
    `L ${ptStr(wBotFront)}`,
    'Z',
  ].join(' ');

  const waistbandPath = `M ${ptStr(wFront)} L ${ptStr(wBack)} L ${ptStr(wBotBack)} L ${ptStr(wBotFront)} Z`;
  const waistbandStitchPath = `M ${wBotFront.x},${wBotFront.y - 3} L ${wBotBack.x},${wBotBack.y - 3}`;
  const sideSeamPath = `M ${centerX},${(wBotFront.y + wBotBack.y) / 2} L ${centerX + 2},${hipFront.y} L ${centerX + 4},${hemFront.y}`;
  const sideSeamStitchPath = `M ${centerX + 3},${(wBotFront.y + wBotBack.y) / 2} L ${centerX + 5},${hipFront.y} L ${centerX + 7},${hemFront.y - 3}`;
  const yokePath = `M ${centerX},${wBotBack.y + 12} L ${hipBack.x},${wBotBack.y + 20}`;
  const pocketFrontPath = `M ${wBotFront.x + 12},${wBotFront.y} Q ${wBotFront.x + 18},${wBotFront.y + 45} ${centerX},${wBotFront.y + 72}`;
  const pocketBackPath = `M ${centerX + 18},${wBotBack.y + 38} L ${hipBack.x - 10},${wBotBack.y + 38} L ${hipBack.x - 12},${wBotBack.y + 92} L ${centerX + 38},${wBotBack.y + 98} L ${centerX + 18},${wBotBack.y + 90} Z`;

  const cargoTopY = hipFront.y + 36;
  const cargoH = 84;
  const cargoPocketPath = `M ${centerX - 30},${cargoTopY} L ${centerX + 32},${cargoTopY} L ${centerX + 32},${cargoTopY + cargoH} L ${centerX - 30},${cargoTopY + cargoH} Z`;
  const cargoZipPath = `M ${centerX - 6},${cargoTopY + 2} V ${cargoTopY + cargoH - 2}`;
  const thighCutPath = `M ${hipFront.x + 1},${cargoTopY} L ${hipBack.x - 4},${cargoTopY}`;
  const hemPath = `M ${hemFront.x + 1},${hemFront.y - 11} L ${hemBack.x - 1},${hemBack.y - 11}`;
  const hemDartPath = `M ${centerX + 12},${hemBack.y - 11} V ${hemBack.y - 45}`;

  const beltLoopAnchors = [
    { x: wFront.x + 6, y: wFront.y, height: waistH * SVG_PX_PER_CM + 2 },
    { x: centerX, y: (wFront.y + wBack.y) / 2, height: waistH * SVG_PX_PER_CM + 2 },
    { x: wBack.x - 12, y: wBack.y, height: waistH * SVG_PX_PER_CM + 2 },
  ];

  return {
    centerX,
    silhouettePath,
    waistbandPath,
    waistbandStitchPath,
    sideSeamPath,
    sideSeamStitchPath,
    yokePath,
    pocketFrontPath,
    pocketBackPath,
    cargoPocketPath,
    cargoZipPath,
    hemPath,
    hemDartPath,
    thighCutPath,
    beltLoopAnchors,
  };
}

export function computeTrouserGeometry(
  measurements: GarmentMeasurements,
  cutCode: CutCode,
  includeSideProfile = false,
): ComputedTrouserGeometry {
  // Constant viewBox height keeps CTM scale locked 1:1 even while dragging hem/totalLength
  const stableHeightPx = 700;
  const frontCenterX = includeSideProfile ? 210 : 240;
  const sideCenterX = 560;
  const backCenterX = includeSideProfile ? 900 : 690;

  return {
    viewBox: {
      width: includeSideProfile ? 1140 : 930,
      height: stableHeightPx,
    },
    front: buildSideView('front', frontCenterX, measurements, cutCode),
    back: buildSideView('back', backCenterX, measurements, cutCode),
    sideProfile: buildSideProfileView(sideCenterX, measurements),
    scale: SVG_PX_PER_CM,
  };
}

export function clampPocketToGarment(
  pocket: PocketElement,
  view: ViewGeometry,
): { posX: number; posY: number; widthCm: number; heightCm: number } {
  const lm = view.landmarksCm;
  const minY = lm.waistBottom + 0.5;
  const maxY = Math.max(minY + 2, lm.hem - pocket.heightCm - 3.0);
  const clampedY = clamp(pocket.posY, minY, maxY);

  const topBounds = view.sampleHalfCrossSection(clampedY);
  const botBounds = view.sampleHalfCrossSection(clampedY + pocket.heightCm);
  const safeInner = Math.max(topBounds.innerCm, botBounds.innerCm) + 0.8;
  const safeOuter = Math.min(topBounds.outerCm, botBounds.outerCm) - 0.8;

  const availableSpan = Math.max(4, safeOuter - safeInner);
  const clampedWidth = Math.min(pocket.widthCm, availableSpan);
  const sign = pocket.posX < 0 ? -1 : 1;

  const minAbsCenter = safeInner + clampedWidth / 2;
  const maxAbsCenter = Math.max(
    minAbsCenter,
    safeOuter - clampedWidth / 2 + (pocket.type.includes('cargo') || pocket.type === 'side_pocket' ? 0.6 : 0),
  );
  const clampedAbsX = clamp(Math.abs(pocket.posX), minAbsCenter, maxAbsCenter);

  return {
    posX: Number((sign * clampedAbsX).toFixed(2)),
    posY: Number(clampedY.toFixed(2)),
    widthCm: Number(clampedWidth.toFixed(2)),
    heightCm: Number(pocket.heightCm.toFixed(2)),
  };
}

export function buildPocketLocalPath(pocket: PocketElement): {
  bodyPath: string;
  stitchPath: string;
  flapPath: string | null;
  openingPath: string | null;
  trimBandPath: string | null;
} {
  const w = pocket.widthCm * SVG_PX_PER_CM;
  const h = pocket.heightCm * SVG_PX_PER_CM;
  const hw = w / 2;
  const hh = h / 2;
  const isRightSide = pocket.posX >= 0;

  if (pocket.type === 'front_curved') {
    const sign = isRightSide ? 1 : -1;
    const bodyPath = `M ${-hw},${-hh} Q ${-sign * hw * 0.1},${hh * 0.45} ${hw},${-hh * 0.1} L ${hw},${-hh} Z`;
    const stitchPath = `M ${-hw + 2.5},${-hh + 3.0} Q ${-sign * hw * 0.1},${hh * 0.45 + 3.4} ${hw - 2.5},${-hh * 0.1 + 3.0}`;
    return { bodyPath, stitchPath, flapPath: null, openingPath: null, trimBandPath: null };
  }

  if (pocket.type === 'front_slanted') {
    const openX1 = isRightSide ? -hw * 0.55 : hw * 0.55;
    const openX2 = isRightSide ? hw * 0.92 : -hw * 0.92;
    const openingPath = `M ${openX1},${-hh} L ${openX2},${hh * 0.72}`;
    const stitchPath = `M ${openX1 + (isRightSide ? -3.0 : 3.0)},${-hh + 2} L ${openX2 + (isRightSide ? -3.0 : 3.0)},${hh * 0.72 + 2}`;
    const trimBandPath = `M ${openX1 + (isRightSide ? -5.0 : 5.0)},${-hh + 2} L ${openX2 + (isRightSide ? -5.0 : 5.0)},${hh * 0.72 + 2}`;
    return { bodyPath: openingPath, stitchPath, flapPath: null, openingPath, trimBandPath };
  }

  if (pocket.type === 'coin_pocket') {
    const r = 3;
    const bodyPath = `M ${-hw},${-hh} L ${hw},${-hh} L ${hw},${hh - r} Q ${hw},${hh} ${hw - r},${hh} L ${-hw + r},${hh} Q ${-hw},${hh} ${-hw},${hh - r} Z`;
    const stitchPath = `M ${-hw + 2.5},${-hh + 2.5} L ${hw - 2.5},${-hh + 2.5} M ${-hw + 2.5},${-hh} L ${-hw + 2.5},${hh - 2.5} L ${hw - 2.5},${hh - 2.5} L ${hw - 2.5},${-hh}`;
    return { bodyPath, stitchPath, flapPath: null, openingPath: null, trimBandPath: null };
  }

  if (pocket.type === 'welt_pocket') {
    const bodyPath = `M ${-hw},${-hh * 0.5} L ${hw},${-hh * 0.5} L ${hw},${hh * 0.5} L ${-hw},${hh * 0.5} Z`;
    const stitchPath = `M ${-hw - 2},${-hh * 0.5 - 2} L ${hw + 2},${-hh * 0.5 - 2} L ${hw + 2},${hh * 0.5 + 2} L ${-hw - 2},${hh * 0.5 + 2} Z`;
    return { bodyPath, stitchPath, flapPath: null, openingPath: `M ${-hw},${0} L ${hw},${0}`, trimBandPath: null };
  }

  if (pocket.type === 'zip_pocket') {
    const bodyPath = `M ${-hw},${-hh} L ${hw},${-hh} L ${hw},${hh} L ${-hw},${hh} Z`;
    const stitchPath = `M ${-hw + 2.5},${-hh + 2.5} L ${hw - 2.5},${-hh + 2.5} L ${hw - 2.5},${hh - 2.5} L ${-hw + 2.5},${hh - 2.5} Z`;
    const openingPath = `M ${0},${-hh + 3} V ${hh - 3}`;
    return { bodyPath, stitchPath, flapPath: null, openingPath, trimBandPath: null };
  }

  let bodyPath = '';
  let stitchPath = '';
  let trimBandPath: string | null = null;

  if (pocket.type === 'back_patch' || pocket.type === 'back_custom') {
    const tipDrop = pocket.type === 'back_custom' ? hh * 0.28 : hh * 0.16;
    const cornerY = hh - tipDrop;
    bodyPath = `M ${-hw},${-hh} L ${hw},${-hh} L ${hw * 0.94},${cornerY} L 0,${hh} L ${-hw * 0.94},${cornerY} Z`;
    stitchPath = `M ${-hw + 2.8},${-hh + 2.8} L ${hw - 2.8},${-hh + 2.8} M ${-hw + 2.8},${-hh} L ${-hw * 0.94 + 2.8},${cornerY - 2} L 0,${hh - 3.2} L ${hw * 0.94 - 2.8},${cornerY - 2} L ${hw - 2.8},${-hh}`;
    trimBandPath = `M ${-hw * 0.68},${-hh * 0.55} H ${hw * 0.68} V ${-hh * 0.28} H ${-hw * 0.68} Z`;
  } else {
    const r = pocket.properties?.cornerRadius ?? 2.5;
    bodyPath = `M ${-hw + r},${-hh} L ${hw - r},${-hh} Q ${hw},${-hh} ${hw},${-hh + r} L ${hw},${hh - r} Q ${hw},${hh} ${hw - r},${hh} L ${-hw + r},${hh} Q ${-hw},${hh} ${-hw},${hh - r} L ${-hw},${-hh + r} Q ${-hw},${-hh} ${-hw + r},${-hh} Z`;
    stitchPath = `M ${-hw + 2.8},${-hh + 2.8} L ${hw - 2.8},${-hh + 2.8} L ${hw - 2.8},${hh - 2.8} L ${-hw + 2.8},${hh - 2.8} Z`;
    if (pocket.type === 'cargo_pocket' || pocket.type === 'cargo_flap') {
      trimBandPath = `M 0,${-hh + 2} V ${hh - 2}`;
    }
  }

  let flapPath: string | null = null;
  if (pocket.hasFlap || pocket.type === 'cargo_flap') {
    const fh = Math.min(hh * 0.58, 18);
    const fTop = -hh - 1;
    if (pocket.flapShape === 'pointed') {
      flapPath = `M ${-hw - 1.5},${fTop} L ${hw + 1.5},${fTop} L ${hw + 1.5},${fTop + fh * 0.65} L 0,${fTop + fh + 4} L ${-hw - 1.5},${fTop + fh * 0.65} Z`;
    } else if (pocket.flapShape === 'curved') {
      flapPath = `M ${-hw - 1.5},${fTop} L ${hw + 1.5},${fTop} L ${hw + 1.5},${fTop + fh * 0.55} Q 0,${fTop + fh + 7} ${-hw - 1.5},${fTop + fh * 0.55} Z`;
    } else if (pocket.flapShape === 'angled') {
      flapPath = `M ${-hw - 1.5},${fTop} L ${hw + 1.5},${fTop} L ${hw + 1.5},${fTop + fh * 1.05} L ${-hw - 1.5},${fTop + fh * 0.55} Z`;
    } else {
      flapPath = `M ${-hw - 1.5},${fTop} L ${hw + 1.5},${fTop} L ${hw + 1.5},${fTop + fh} L ${-hw - 1.5},${fTop + fh} Z`;
    }
  }

  return { bodyPath, stitchPath, flapPath, openingPath: null, trimBandPath };
}
