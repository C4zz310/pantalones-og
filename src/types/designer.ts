export type CutCode =
  | 'recto'
  | 'baggy'
  | 'barrel'
  | 'wide_leg'
  | 'slim'
  | 'skinny'
  | 'flare'
  | 'bootcut'
  | 'tapered'
  | 'cargo'
  | 'relaxed'
  | 'mom_jeans';

export type SizeCode = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export type MaterialCode =
  | 'denim'
  | 'dril'
  | 'canvas'
  | 'pana'
  | 'algodon'
  | 'lino'
  | 'gabardina'
  | 'sarga';

export type PocketType =
  | 'front_curved'
  | 'front_slanted'
  | 'coin_pocket'
  | 'back_patch'
  | 'back_rectangular'
  | 'back_custom'
  | 'cargo_pocket'
  | 'cargo_flap'
  | 'welt_pocket'
  | 'side_pocket'
  | 'zip_pocket';

export type FlapShape = 'rectangular' | 'pointed' | 'curved' | 'angled';
export type StitchStyle = 'single' | 'double' | 'zigzag' | 'none';
export type ViewSide = 'front' | 'back' | 'both' | 'three';

export interface GarmentMeasurements {
  waistCircumference: number; // Contorno de cintura (cm)
  hipCircumference: number; // Contorno de cadera (cm)
  frontRise: number; // Tiro delantero (cm)
  backRise: number; // Tiro trasero (cm)
  totalLength: number; // Largo total (cm)
  inseamLength: number; // Largo de entrepierna (cm)
  thighWidth: number; // Ancho de muslo (cm)
  kneeWidth: number; // Ancho de rodilla (cm)
  hemWidth: number; // Ancho de bajo (cm)
  waistHeight: number; // Altura de pretina (cm)
  kneePosition: number; // Posición de rodilla desde cintura (cm)
  hipHeight: number; // Altura de cadera desde cintura (cm)
}

export interface MeasurementBreakdown {
  body: GarmentMeasurements;
  ease: {
    waist: number;
    hip: number;
    thigh: number;
    knee: number;
    hem: number;
    riseOffset: number;
  };
  finished: GarmentMeasurements;
}

export interface PocketElement {
  uid: string;
  category: 'pocket';
  type: PocketType;
  label: string;
  viewSide: 'front' | 'back';
  /** Horizontal offset in cm from garment centerline (negative = left side on canvas, positive = right side) */
  posX: number;
  /** Vertical offset in cm downward from bottom of waistband */
  posY: number;
  widthCm: number;
  heightCm: number;
  rotationDeg: number;
  hasFlap: boolean;
  flapShape: FlapShape;
  stitchStyle: StitchStyle;
  colorHex: string | null;
  isLocked: boolean;
  isVisible: boolean;
  zIndex: number;
  properties: {
    cornerRadius?: number;
    bellowsDepth?: number;
    zipperPull?: boolean;
    rivets?: boolean;
    customAngle?: number;
  };
}

export interface DetailElement {
  uid: string;
  category: 'detail';
  type:
    | 'pretina'
    | 'trabillas'
    | 'boton'
    | 'bragueta'
    | 'cremallera'
    | 'remaches'
    | 'pespuntes'
    | 'costuras_dobles'
    | 'canesu_trasero'
    | 'pinzas'
    | 'dobladillo'
    | 'panel_decorativo'
    | 'refuerzo'
    | 'etiqueta'
    | 'cierre'
    | 'broche';
  label: string;
  viewSide: ViewSide;
  posX: number;
  posY: number;
  widthCm: number;
  heightCm: number;
  rotationDeg: number;
  hasFlap: boolean;
  flapShape: FlapShape;
  stitchStyle: StitchStyle;
  colorHex: string | null;
  isLocked: boolean;
  isVisible: boolean;
  zIndex: number;
  properties: {
    count?: number;
    style?: string;
    hardwareFinish?: 'copper' | 'brass' | 'gunmetal' | 'matte_black' | 'silver';
    text?: string;
  };
}

export type DesignElement = PocketElement | DetailElement;

export interface FabricSettings {
  materialCode: MaterialCode;
  colorHex: string;
  threadColor: string;
  stitchColor: string;
  textureIntensity: number; // 0.1 - 1.0
  weaveContrast: number; // 0.1 - 1.0
  surfaceFinish: 'matte_raw' | 'brushed' | 'textured' | 'ribbed' | 'smooth' | 'organic' | 'crisp' | 'semi_matte';
  visualThickness: number; // 0.6 - 1.6
  textureDensity: number; // 0.6 - 1.6
}

export interface ConstructionDetailsConfig {
  waistbandEnabled: boolean;
  beltLoopsCount: number;
  buttonStyle: 'metal_shank' | 'horn' | 'corozo' | 'snap';
  flyStyle: 'zip_fly' | 'button_fly' | 'concealed';
  showZipperTeeth: boolean;
  rivetsEnabled: boolean;
  topstitchVisible: boolean;
  doubleStitchSeam: boolean;
  backYokeStyle: 'v_yoke' | 'straight_yoke' | 'none';
  frontPleatsCount: 0 | 1 | 2;
  hemStyle: 'standard' | 'cuffed' | 'raw' | 'blind';
  hemHeightCm: number;
  kneeReinforcement: boolean;
  decorativePanel: boolean;
  backLabelEnabled: boolean;
  hookClosure: boolean;
  snapButtons: boolean;
  hardwareColor: string;
}

export interface TrouserDesignState {
  id?: number;
  name: string;
  cutCode: CutCode;
  sizeCode: SizeCode;
  isCustomMeasurements: boolean;
  measurements: GarmentMeasurements;
  fabric: FabricSettings;
  construction: ConstructionDetailsConfig;
  elements: DesignElement[];
  estimatedPriceCop: number;
}
