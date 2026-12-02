import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  calculateEstimatedPriceCop,
  computeMeasurementBreakdown,
  createDefaultPockets,
  createInitialDesign,
  CUT_DEFINITIONS,
  MATERIAL_DEFINITIONS,
  type SizeChartEntry,
  BASE_SIZE_CHARTS,
} from '../features/designer/data/patternsAndSizes';
import type {
  ConstructionDetailsConfig,
  CutCode,
  DesignElement,
  FabricSettings,
  GarmentMeasurements,
  MaterialCode,
  PocketElement,
  PocketType,
  SizeCode,
  TrouserDesignState,
} from '../types/designer';

interface ModificationLog {
  id: string;
  timestamp: string;
  label: string;
}

interface DesignerContextValue {
  design: TrouserDesignState;
  sizeCharts: Record<SizeCode, SizeChartEntry>;
  selectedUid: string | null;
  clipboardElement: DesignElement | null;
  canUndo: boolean;
  canRedo: boolean;
  modifications: ModificationLog[];
  lastAutoSavedAt: string | null;
  setSelectedUid: (uid: string | null) => void;
  setDesignName: (name: string) => void;
  setCut: (cutCode: CutCode) => void;
  setSize: (sizeCode: SizeCode) => void;
  updateMeasurement: (key: keyof GarmentMeasurements, value: number) => void;
  batchUpdateMeasurements: (patch: Partial<GarmentMeasurements>, commitToHistory?: boolean) => void;
  commitHistorySnapshot: (baseline: TrouserDesignState, label: string) => void;
  setMaterial: (materialCode: MaterialCode) => void;
  updateFabric: (patch: Partial<FabricSettings>) => void;
  updateConstruction: (patch: Partial<ConstructionDetailsConfig>) => void;
  addPocket: (type: PocketType, viewSide: 'front' | 'back') => void;
  updateElement: (uid: string, patch: Partial<DesignElement>, skipHistory?: boolean) => void;
  movePocket: (uid: string, posX: number, posY: number) => void;
  duplicateElement: (uid: string) => void;
  deleteElement: (uid: string) => void;
  copyElement: (uid: string) => void;
  pasteElement: () => void;
  undo: () => void;
  redo: () => void;
  resetDesign: () => void;
  loadDesign: (loaded: TrouserDesignState) => void;
  updateSizeChartsFromApi: (rows: Array<{
    size_code: SizeCode;
    size_name: string;
    body_waist_cm: string | number;
    body_hip_cm: string | number;
    body_inseam_cm: string | number;
    body_outseam_cm: string | number;
    base_front_rise_cm: string | number;
    base_back_rise_cm: string | number;
    base_thigh_cm: string | number;
    base_knee_cm: string | number;
    base_hem_cm: string | number;
    base_waist_height_cm: string | number;
    base_knee_position_cm: string | number;
    base_hip_height_cm: string | number;
  }>) => void;
}

const POCKET_NAMES: Record<PocketType, string> = {
  front_curved: 'Bolsillo Delantero Curvo',
  front_slanted: 'Bolsillo Delantero Inclinado',
  coin_pocket: 'Bolsillo Monedero',
  back_patch: 'Bolsillo Trasero Parche',
  back_rectangular: 'Bolsillo Trasero Rectangular',
  back_custom: 'Bolsillo Trasero Personalizado',
  cargo_pocket: 'Bolsillo Cargo',
  cargo_flap: 'Bolsillo Cargo con Tapa',
  welt_pocket: 'Bolsillo de Vivo',
  side_pocket: 'Bolsillo Lateral',
  zip_pocket: 'Bolsillo con Cierre',
};

const DRAFT_STORAGE_KEY = 'pantalones_studio_cad_draft_v1';

const DesignerContext = createContext<DesignerContextValue | null>(null);

export const DesignerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sizeCharts, setSizeCharts] = useState<Record<SizeCode, SizeChartEntry>>(BASE_SIZE_CHARTS);
  const [design, setDesign] = useState<TrouserDesignState>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as TrouserDesignState;
        if (parsed?.measurements && parsed?.fabric && parsed?.construction) {
          return parsed;
        }
      }
    } catch {
      // Ignore draft parse errors
    }
    return createInitialDesign('recto', 'M', 'denim');
  });

  const [historyPast, setHistoryPast] = useState<TrouserDesignState[]>([]);
  const [historyFuture, setHistoryFuture] = useState<TrouserDesignState[]>([]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [clipboardElement, setClipboardElement] = useState<DesignElement | null>(null);
  const [modifications, setModifications] = useState<ModificationLog[]>([
    { id: 'init', timestamp: new Date().toLocaleTimeString('es-CO'), label: 'Lienzo base inicializado' },
  ]);
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<string | null>(null);

  // Auto-save design geometry draft cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(design));
        setLastAutoSavedAt(new Date().toLocaleTimeString('es-CO'));
      } catch {
        // Ignore quota errors
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [design]);

  const commitChange = useCallback(
    (updater: (prev: TrouserDesignState) => TrouserDesignState, logLabel?: string, skipHistory = false) => {
      setDesign((prev) => {
        const next = updater(prev);
        const withPrice: TrouserDesignState = {
          ...next,
          estimatedPriceCop: calculateEstimatedPriceCop(
            next.cutCode,
            next.fabric.materialCode,
            next.elements,
            next.construction,
          ),
        };
        if (!skipHistory) {
          setHistoryPast((past) => [...past.slice(-29), prev]);
          setHistoryFuture([]);
        }
        if (logLabel) {
          setModifications((logs) => [
            { id: `${Date.now()}-${Math.random()}`, timestamp: new Date().toLocaleTimeString('es-CO'), label: logLabel },
            ...logs.slice(0, 24),
          ]);
        }
        return withPrice;
      });
    },
    [],
  );

  const setDesignName = (name: string) => {
    commitChange((prev) => ({ ...prev, name }), 'Nombre actualizado', true);
  };

  const setCut = (cutCode: CutCode) => {
    const cut = CUT_DEFINITIONS[cutCode];
    commitChange((prev) => {
      const breakdown = computeMeasurementBreakdown(prev.sizeCode, cutCode, sizeCharts);
      const hasCargoAlready = prev.elements.some((e) => e.type.includes('cargo'));
      let nextElements = prev.elements;
      if (cutCode === 'cargo' && !hasCargoAlready) {
        const cargoDefaults = createDefaultPockets('cargo').filter((p) => p.type.includes('cargo'));
        nextElements = [...prev.elements, ...cargoDefaults];
      }
      return {
        ...prev,
        cutCode,
        isCustomMeasurements: false,
        measurements: breakdown.finished,
        construction: {
          ...prev.construction,
          backYokeStyle: cut.defaultBackYoke,
          frontPleatsCount: cut.defaultPleats,
          kneeReinforcement: cutCode === 'cargo' ? true : prev.construction.kneeReinforcement,
        },
        elements: nextElements,
      };
    }, `Corte cambiado a ${cut.name}`);
  };

  const setSize = (sizeCode: SizeCode) => {
    commitChange((prev) => {
      const breakdown = computeMeasurementBreakdown(sizeCode, prev.cutCode, sizeCharts);
      return {
        ...prev,
        sizeCode,
        isCustomMeasurements: false,
        measurements: breakdown.finished,
      };
    }, `Talla cambiada a ${sizeCode}`);
  };

  const updateMeasurement = (key: keyof GarmentMeasurements, value: number) => {
    commitChange((prev) => ({
      ...prev,
      isCustomMeasurements: true,
      measurements: {
        ...prev.measurements,
        [key]: Number(value.toFixed(1)),
      },
    }));
  };

  const batchUpdateMeasurements = useCallback(
    (patch: Partial<GarmentMeasurements>, commitToHistory = false) => {
      const sanitized: Partial<GarmentMeasurements> = {};
      (Object.keys(patch) as Array<keyof GarmentMeasurements>).forEach((k) => {
        const v = patch[k];
        if (typeof v === 'number' && !Number.isNaN(v)) {
          sanitized[k] = Number(v.toFixed(1));
        }
      });
      commitChange(
        (prev) => ({
          ...prev,
          isCustomMeasurements: true,
          measurements: {
            ...prev.measurements,
            ...sanitized,
          },
        }),
        commitToHistory ? 'Medidas ajustadas con vector' : undefined,
        !commitToHistory,
      );
    },
    [commitChange],
  );

  const commitHistorySnapshot = useCallback((baseline: TrouserDesignState, label: string) => {
    setHistoryPast((past) => [...past.slice(-29), baseline]);
    setHistoryFuture([]);
    setModifications((logs) => [
      { id: `${Date.now()}-${Math.random()}`, timestamp: new Date().toLocaleTimeString('es-CO'), label },
      ...logs.slice(0, 24),
    ]);
  }, []);

  const setMaterial = (materialCode: MaterialCode) => {
    const mat = MATERIAL_DEFINITIONS[materialCode];
    commitChange(
      (prev) => ({
        ...prev,
        fabric: {
          ...prev.fabric,
          materialCode,
          colorHex: mat.defaultColor,
          threadColor: mat.defaultThread,
          stitchColor: mat.defaultStitch,
          textureIntensity: mat.textureIntensity,
          weaveContrast: mat.weaveContrast,
          surfaceFinish: mat.surfaceFinish,
        },
      }),
      `Material cambiado a ${mat.name}`,
    );
  };

  const updateFabric = (patch: Partial<FabricSettings>) => {
    commitChange((prev) => ({
      ...prev,
      fabric: { ...prev.fabric, ...patch },
    }));
  };

  const updateConstruction = (patch: Partial<ConstructionDetailsConfig>) => {
    commitChange(
      (prev) => ({
        ...prev,
        construction: { ...prev.construction, ...patch },
      }),
      'Detalle de confección modificado',
    );
  };

  const addPocket = (type: PocketType, viewSide: 'front' | 'back') => {
    const uid = `pkt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const isCargo = type === 'cargo_pocket' || type === 'cargo_flap';
    const isSmall = type === 'coin_pocket' || type === 'welt_pocket';
    const newPocket: PocketElement = {
      uid,
      category: 'pocket',
      type,
      label: POCKET_NAMES[type],
      viewSide,
      posX: isCargo ? 18.5 : 13.5,
      posY: isCargo ? 32.0 : viewSide === 'front' ? 2.0 : 9.0,
      widthCm: isSmall ? 11.0 : isCargo ? 14.0 : 12.5,
      heightCm: type === 'welt_pocket' ? 3.2 : isSmall ? 6.5 : isCargo ? 17.5 : 13.5,
      rotationDeg: 0,
      hasFlap: type === 'cargo_flap',
      flapShape: 'pointed',
      stitchStyle: 'double',
      colorHex: null,
      isLocked: false,
      isVisible: true,
      zIndex: 25,
      properties: {},
    };
    commitChange(
      (prev) => ({
        ...prev,
        elements: [...prev.elements, newPocket],
      }),
      `Agregado ${POCKET_NAMES[type]}`,
    );
    setSelectedUid(uid);
  };

  const updateElement = (uid: string, patch: Partial<DesignElement>, skipHistory = false) => {
    commitChange(
      (prev) => ({
        ...prev,
        elements: prev.elements.map((el) => (el.uid === uid ? ({ ...el, ...patch } as DesignElement) : el)),
      }),
      undefined,
      skipHistory,
    );
  };

  const movePocket = (uid: string, posX: number, posY: number) => {
    setDesign((prev) => ({
      ...prev,
      elements: prev.elements.map((el) =>
        el.uid === uid && el.category === 'pocket' ? { ...el, posX, posY } : el,
      ),
    }));
  };

  const duplicateElement = (uid: string) => {
    const target = design.elements.find((e) => e.uid === uid);
    if (!target) return;
    const newUid = `el-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const clone: DesignElement = {
      ...target,
      uid: newUid,
      label: `${target.label} (Copia)`,
      posX: target.posX > 0 ? -Math.abs(target.posX) : Math.abs(target.posX),
      isLocked: false,
    };
    commitChange(
      (prev) => ({ ...prev, elements: [...prev.elements, clone] }),
      `Duplicado ${target.label}`,
    );
    setSelectedUid(newUid);
  };

  const deleteElement = (uid: string) => {
    const target = design.elements.find((e) => e.uid === uid);
    commitChange(
      (prev) => ({
        ...prev,
        elements: prev.elements.filter((el) => el.uid !== uid),
      }),
      target ? `Eliminado ${target.label}` : 'Elemento eliminado',
    );
    if (selectedUid === uid) setSelectedUid(null);
  };

  const copyElement = (uid: string) => {
    const target = design.elements.find((e) => e.uid === uid);
    if (target) setClipboardElement({ ...target });
  };

  const pasteElement = () => {
    if (!clipboardElement) return;
    const newUid = `el-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const pasted: DesignElement = {
      ...clipboardElement,
      uid: newUid,
      label: `${clipboardElement.label} (Pegado)`,
      posY: clipboardElement.posY + 3,
      isLocked: false,
    };
    commitChange(
      (prev) => ({ ...prev, elements: [...prev.elements, pasted] }),
      `Pegado ${clipboardElement.label}`,
    );
    setSelectedUid(newUid);
  };

  const undo = () => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((past) => past.slice(0, -1));
    setHistoryFuture((future) => [design, ...future]);
    setDesign(previous);
  };

  const redo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((future) => future.slice(1));
    setHistoryPast((past) => [...past, design]);
    setDesign(next);
  };

  const resetDesign = () => {
    commitChange(() => createInitialDesign('recto', 'M', 'denim'), 'Diseño restablecido');
    setSelectedUid(null);
  };

  const loadDesign = (loaded: TrouserDesignState) => {
    setHistoryPast((past) => [...past.slice(-29), design]);
    setHistoryFuture([]);
    setDesign(loaded);
    setSelectedUid(null);
    setModifications((logs) => [
      { id: `${Date.now()}`, timestamp: new Date().toLocaleTimeString('es-CO'), label: `Cargado "${loaded.name}"` },
      ...logs.slice(0, 24),
    ]);
  };

  const updateSizeChartsFromApi = (
    rows: Array<{
      size_code: SizeCode;
      size_name: string;
      body_waist_cm: string | number;
      body_hip_cm: string | number;
      body_inseam_cm: string | number;
      body_outseam_cm: string | number;
      base_front_rise_cm: string | number;
      base_back_rise_cm: string | number;
      base_thigh_cm: string | number;
      base_knee_cm: string | number;
      base_hem_cm: string | number;
      base_waist_height_cm: string | number;
      base_knee_position_cm: string | number;
      base_hip_height_cm: string | number;
    }>,
  ) => {
    if (!rows || rows.length === 0) return;
    const nextMap = { ...BASE_SIZE_CHARTS };
    for (const r of rows) {
      if (nextMap[r.size_code]) {
        nextMap[r.size_code] = {
          sizeCode: r.size_code,
          label: `${r.size_code} — ${r.size_name}`,
          bodyWaistCm: Number(r.body_waist_cm),
          bodyHipCm: Number(r.body_hip_cm),
          bodyInseamCm: Number(r.body_inseam_cm),
          bodyOutseamCm: Number(r.body_outseam_cm),
          baseFrontRiseCm: Number(r.base_front_rise_cm),
          baseBackRiseCm: Number(r.base_back_rise_cm),
          baseThighCm: Number(r.base_thigh_cm),
          baseKneeCm: Number(r.base_knee_cm),
          baseHemCm: Number(r.base_hem_cm),
          baseWaistHeightCm: Number(r.base_waist_height_cm),
          baseKneePositionCm: Number(r.base_knee_position_cm),
          baseHipHeightCm: Number(r.base_hip_height_cm),
        };
      }
    }
    setSizeCharts(nextMap);
  };

  return (
    <DesignerContext.Provider
      value={{
        design,
        sizeCharts,
        selectedUid,
        clipboardElement,
        canUndo: historyPast.length > 0,
        canRedo: historyFuture.length > 0,
        modifications,
        lastAutoSavedAt,
        setSelectedUid,
        setDesignName,
        setCut,
        setSize,
        updateMeasurement,
        batchUpdateMeasurements,
        commitHistorySnapshot,
        setMaterial,
        updateFabric,
        updateConstruction,
        addPocket,
        updateElement,
        movePocket,
        duplicateElement,
        deleteElement,
        copyElement,
        pasteElement,
        undo,
        redo,
        resetDesign,
        loadDesign,
        updateSizeChartsFromApi,
      }}
    >
      {children}
    </DesignerContext.Provider>
  );
};

export function useDesigner() {
  const ctx = useContext(DesignerContext);
  if (!ctx) throw new Error('useDesigner debe usarse dentro de DesignerProvider');
  return ctx;
}
