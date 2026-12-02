import React, { useMemo, useState } from 'react';
import {
  Clipboard,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Lock,
  Maximize2,
  Plus,
  Redo2,
  RotateCcw,
  Ruler,
  Save,
  Scissors,
  ShoppingBag,
  Sliders,
  Trash2,
  Undo2,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { formatCop, useApp } from '../../store/appStore';
import { useDesigner } from '../../store/designerStore';
import type {
  CutCode,
  FlapShape,
  GarmentMeasurements,
  MaterialCode,
  PocketElement,
  PocketType,
  SizeCode,
  StitchStyle,
  ViewSide,
} from '../../types/designer';
import { TrouserSvgCanvas } from './components/TrouserSvgCanvas';
import {
  computeMeasurementBreakdown,
  CUT_DEFINITIONS,
  MATERIAL_DEFINITIONS,
} from './data/patternsAndSizes';
import {
  exportEditableSvg,
  exportHighResPng,
  exportTechnicalSheetPdf,
} from './utils/exportTechnicalSheet';

type ToolTab = 'cuts' | 'measurements' | 'fabrics' | 'pockets' | 'details' | 'layers';

const MEASUREMENT_FIELDS: Array<{
  key: keyof GarmentMeasurements;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: 'waistCircumference', label: 'Contorno cintura', min: 58, max: 140, step: 0.5 },
  { key: 'hipCircumference', label: 'Contorno cadera', min: 76, max: 155, step: 0.5 },
  { key: 'frontRise', label: 'Tiro delantero', min: 19, max: 42, step: 0.5 },
  { key: 'backRise', label: 'Tiro trasero', min: 27, max: 52, step: 0.5 },
  { key: 'totalLength', label: 'Largo total', min: 82, max: 124, step: 0.5 },
  { key: 'inseamLength', label: 'Entrepierna', min: 60, max: 96, step: 0.5 },
  { key: 'thighWidth', label: 'Ancho muslo', min: 20, max: 45, step: 0.5 },
  { key: 'kneeWidth', label: 'Ancho rodilla', min: 14, max: 38, step: 0.5 },
  { key: 'hemWidth', label: 'Ancho bajo', min: 12, max: 40, step: 0.5 },
  { key: 'waistHeight', label: 'Altura pretina', min: 2.8, max: 8.5, step: 0.2 },
  { key: 'kneePosition', label: 'Posición rodilla', min: 40, max: 66, step: 0.5 },
  { key: 'hipHeight', label: 'Altura cadera', min: 14, max: 28, step: 0.5 },
];

const POCKET_CATALOG: Array<{ type: PocketType; label: string; defaultSide: 'front' | 'back' }> = [
  { type: 'front_curved', label: 'Delantero curvo', defaultSide: 'front' },
  { type: 'front_slanted', label: 'Delantero inclinado', defaultSide: 'front' },
  { type: 'coin_pocket', label: 'Monedero', defaultSide: 'front' },
  { type: 'back_patch', label: 'Trasero parche', defaultSide: 'back' },
  { type: 'back_rectangular', label: 'Trasero rectangular', defaultSide: 'back' },
  { type: 'back_custom', label: 'Trasero personalizado', defaultSide: 'back' },
  { type: 'cargo_pocket', label: 'Cargo estándar', defaultSide: 'front' },
  { type: 'cargo_flap', label: 'Cargo con tapa', defaultSide: 'front' },
  { type: 'welt_pocket', label: 'Bolsillo de vivo', defaultSide: 'back' },
  { type: 'side_pocket', label: 'Bolsillo lateral', defaultSide: 'front' },
  { type: 'zip_pocket', label: 'Bolsillo con cierre', defaultSide: 'front' },
];

export const DesignerWorkspace: React.FC = () => {
  const {
    design,
    sizeCharts,
    selectedUid,
    clipboardElement,
    canUndo,
    canRedo,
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
  } = useDesigner();

  const { notify, refreshCart, setCartDrawerOpen } = useApp();

  const [activeTab, setActiveTab] = useState<ToolTab>('cuts');
  const [displayView, setDisplayView] = useState<ViewSide>('both');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [technicalMode, setTechnicalMode] = useState<boolean>(false);
  const [vectorEditMode, setVectorEditMode] = useState<boolean>(true);
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [savingDb, setSavingDb] = useState<boolean>(false);
  const [addingCart, setAddingCart] = useState<boolean>(false);
  const [pocketAddSide, setPocketAddSide] = useState<'front' | 'back'>('front');

  const breakdown = useMemo(
    () => computeMeasurementBreakdown(design.sizeCode, design.cutCode, sizeCharts),
    [design.sizeCode, design.cutCode, sizeCharts],
  );

  const selectedElement = useMemo(
    () => design.elements.find((el) => el.uid === selectedUid) ?? null,
    [design.elements, selectedUid],
  );

  const selectedPocket =
    selectedElement && selectedElement.category === 'pocket'
      ? (selectedElement as PocketElement)
      : null;

  const fitCanvas = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleSaveToDatabase = async () => {
    setSavingDb(true);
    try {
      const res = await apiClient.saveDesign(design);
      const savedId = Number((res.design as { id?: number }).id);
      if (savedId && savedId !== design.id) {
        loadDesign({ ...design, id: savedId });
      }
      notify('Diseño guardado en PostgreSQL correctamente', 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSavingDb(false);
    }
  };

  const handleAddCustomToCart = async () => {
    setAddingCart(true);
    try {
      let designId = design.id;
      if (!designId) {
        const res = await apiClient.saveDesign(design);
        designId = Number((res.design as { id?: number }).id);
        if (designId) loadDesign({ ...design, id: designId });
      } else {
        await apiClient.saveDesign(design);
      }
      await apiClient.addToCart({
        itemType: 'custom_design',
        designId,
        sizeCode: design.sizeCode,
        quantity: 1,
        unitPriceCop: design.estimatedPriceCop,
        customSnapshot: design as unknown as Record<string, unknown>,
      });
      await refreshCart();
      setCartDrawerOpen(true);
      notify('Pantalón personalizado agregado al carrito', 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setAddingCart(false);
    }
  };

  const getMainSvg = () => document.getElementById('pantalones-cad-svg') as SVGSVGElement | null;

  const handleExportSvg = () => {
    const svg = getMainSvg();
    if (!svg) return;
    exportEditableSvg(svg, design.name.toLowerCase().replace(/\s+/g, '-'));
    notify('SVG editable descargado', 'success');
  };

  const handleExportPng = async () => {
    const svg = getMainSvg();
    if (!svg) return;
    try {
      await exportHighResPng(svg, design.name.toLowerCase().replace(/\s+/g, '-'));
      notify('Imagen PNG de alta resolución exportada', 'success');
    } catch {
      notify('No se pudo exportar el PNG', 'error');
    }
  };

  const handleExportPdf = async (monochrome: boolean) => {
    if (monochrome) {
      setTechnicalMode(true);
      await new Promise((r) => setTimeout(r, 80));
    }
    const svg = getMainSvg();
    if (!svg) return;
    try {
      await exportTechnicalSheetPdf(design, svg, { technicalMonochrome: monochrome });
      notify(
        monochrome
          ? 'Ficha técnica PDF de líneas de confección generada'
          : 'Ficha técnica PDF completa generada',
        'success',
      );
    } catch {
      notify('Error al generar la ficha técnica PDF', 'error');
    } finally {
      if (monochrome) {
        setTechnicalMode(false);
      }
    }
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#F8F7F4]">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 lg:px-6 py-2.5 bg-white border-b border-[#E4E2DC]">
        <div className="flex items-center gap-3 min-w-0">
          <input
            type="text"
            value={design.name}
            onChange={(e) => setDesignName(e.target.value)}
            aria-label="Nombre del diseño"
            className="text-sm font-semibold text-[#141413] bg-[#F8F7F4] border border-[#E4E2DC] rounded-md px-3 py-1.5 w-48 sm:w-60 focus:outline-none focus:border-[#1E3A5F]"
          />
          <div className="hidden md:flex items-center gap-2 text-xs text-[#6B6A65] font-mono tabular-nums">
            <span>{CUT_DEFINITIONS[design.cutCode].name}</span>
            <span>·</span>
            <span>
              Talla {design.sizeCode}
              {design.isCustomMeasurements ? ' (Personalizada)' : ''}
            </span>
            {lastAutoSavedAt && (
              <>
                <span>·</span>
                <span>Borrador {lastAutoSavedAt}</span>
              </>
            )}
          </div>
        </div>

        {/* Canvas View & History Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-0.5 bg-[#F2F0EB] rounded-lg border border-[#E4E2DC]">
            {(
              [
                { id: 'both', label: 'Frente y Espalda' },
                { id: 'three', label: '3 Vistas' },
                { id: 'front', label: 'Frente' },
                { id: 'back', label: 'Espalda' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setDisplayView(v.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  displayView === v.id
                    ? 'bg-white text-[#141413] shadow-xs'
                    : 'text-[#5C5B56] hover:text-[#141413]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setVectorEditMode((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              vectorEditMode
                ? 'bg-[#B87D32]/15 border-[#B87D32] text-[#8A5A1E]'
                : 'bg-white border-[#E4E2DC] text-[#5C5B56]'
            }`}
          >
            Nodos Vectores
          </button>

          <button
            type="button"
            onClick={() => setShowGuides((s) => !s)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              showGuides
                ? 'bg-[#1E3A5F]/10 border-[#1E3A5F] text-[#1E3A5F]'
                : 'bg-white border-[#E4E2DC] text-[#5C5B56]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            Cotas
          </button>

          <button
            type="button"
            onClick={() => setTechnicalMode((t) => !t)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              technicalMode
                ? 'bg-[#141413] border-[#141413] text-white'
                : 'bg-white border-[#E4E2DC] text-[#5C5B56]'
            }`}
          >
            Modo Líneas
          </button>

          <div className="flex items-center border border-[#E4E2DC] rounded-md bg-white">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title="Deshacer"
              className="p-1.5 text-[#141413] disabled:opacity-35 hover:bg-[#F2F0EB]"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              title="Rehacer"
              className="p-1.5 text-[#141413] disabled:opacity-35 hover:bg-[#F2F0EB] border-l border-[#E4E2DC]"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={resetDesign}
              title="Restablecer diseño"
              className="p-1.5 text-[#141413] hover:bg-[#F2F0EB] border-l border-[#E4E2DC]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#E4E2DC] bg-white text-[#141413] hover:bg-[#F2F0EB] flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            Vista Previa
          </button>

          <button
            type="button"
            onClick={handleSaveToDatabase}
            disabled={savingDb}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#141413] bg-white text-[#141413] hover:bg-[#F2F0EB] flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            {savingDb ? 'Guardando...' : 'Guardar'}
          </button>

          <button
            type="button"
            onClick={handleAddCustomToCart}
            disabled={addingCart}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#1E3A5F] text-white hover:bg-[#162C49] flex items-center gap-1.5 whitespace-nowrap shrink-0 font-mono tabular-nums"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {addingCart ? 'Agregando...' : `Agregar · ${formatCop(design.estimatedPriceCop)}`}
          </button>
        </div>
      </div>

      {/* Main 3-Pane CAD Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[340px_1fr_300px] min-h-0">
        {/* LEFT PANEL: Parametric Controls */}
        <aside className="bg-white border-b lg:border-b-0 lg:border-r border-[#E4E2DC] flex flex-col lg:h-[calc(100vh-120px)]">
          {/* Tool Tabs */}
          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-1 p-2 border-b border-[#E4E2DC] bg-[#F8F7F4]">
            {(
              [
                { id: 'cuts', label: 'Corte', icon: Scissors },
                { id: 'measurements', label: 'Medidas', icon: Ruler },
                { id: 'fabrics', label: 'Telas', icon: Sliders },
                { id: 'pockets', label: 'Bolsillos', icon: Plus },
                { id: 'details', label: 'Detalles', icon: Sliders },
                { id: 'layers', label: 'Capas', icon: Layers },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    activeTab === t.id
                      ? 'bg-[#141413] text-white'
                      : 'text-[#5C5B56] hover:bg-white hover:text-[#141413]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {/* TAB 1: CUTS & SIZE SYSTEM */}
            {activeTab === 'cuts' && (
              <>
                <div>
                  <h3 className="text-sm font-semibold text-[#141413] mb-2">Talla Base de Patronaje</h3>
                  <div className="grid grid-cols-6 gap-1.5">
                    {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as SizeCode[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSize(sz)}
                        className={`py-2 text-xs font-mono font-semibold rounded-md border transition-colors ${
                          design.sizeCode === sz
                            ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                            : 'bg-white text-[#141413] border-[#E4E2DC] hover:border-[#141413]'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-[#5C5B56] font-mono tabular-nums">
                    Cintura corporal: {breakdown.body.waistCircumference} cm · Holgura:{' '}
                    +{breakdown.ease.waist} cm · Prenda: {design.measurements.waistCircumference} cm
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#141413] mb-2">
                    12 Cortes Anatómicos
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(CUT_DEFINITIONS) as CutCode[]).map((code) => {
                      const cut = CUT_DEFINITIONS[code];
                      const active = design.cutCode === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setCut(code)}
                          className={`text-left p-2.5 rounded-lg border transition-colors ${
                            active
                              ? 'border-[#1E3A5F] bg-[#1E3A5F]/5'
                              : 'border-[#E4E2DC] bg-white hover:border-[#A8A59E]'
                          }`}
                        >
                          <div className="text-xs font-semibold text-[#141413]">{cut.name}</div>
                          <div className="text-[11px] text-[#6B6A65] mt-0.5 line-clamp-2">
                            {cut.summary}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: 12 PARAMETRIC MEASUREMENTS + BODY/EASE/GARMENT BREAKDOWN */}
            {activeTab === 'measurements' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#141413]">Medidas Paramétricas (cm)</h3>
                  {design.isCustomMeasurements && (
                    <button
                      type="button"
                      onClick={() => setSize(design.sizeCode)}
                      className="text-xs text-[#1E3A5F] underline hover:no-underline"
                    >
                      Restaurar talla {design.sizeCode}
                    </button>
                  )}
                </div>

                <div className="p-3 rounded-lg bg-[#F8F7F4] border border-[#E4E2DC] text-xs space-y-1.5 font-mono tabular-nums">
                  <div className="flex justify-between font-semibold text-[#141413]">
                    <span>Zona</span>
                    <span>Cuerpo / Holgura / Final</span>
                  </div>
                  <div className="flex justify-between text-[#5C5B56]">
                    <span>Cintura</span>
                    <span>
                      {breakdown.body.waistCircumference} / +{breakdown.ease.waist} /{' '}
                      <strong className="text-[#141413]">{design.measurements.waistCircumference}</strong>
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C5B56]">
                    <span>Cadera</span>
                    <span>
                      {breakdown.body.hipCircumference} / +{breakdown.ease.hip} /{' '}
                      <strong className="text-[#141413]">{design.measurements.hipCircumference}</strong>
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C5B56]">
                    <span>Muslo</span>
                    <span>
                      {breakdown.body.thighWidth} / {breakdown.ease.thigh >= 0 ? `+${breakdown.ease.thigh}` : breakdown.ease.thigh} /{' '}
                      <strong className="text-[#141413]">{design.measurements.thighWidth}</strong>
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {MEASUREMENT_FIELDS.map((field) => {
                    const val = design.measurements[field.key];
                    return (
                      <div key={field.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor={`m-${field.key}`} className="font-medium text-[#141413]">
                            {field.label}
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              id={`m-${field.key}`}
                              type="number"
                              min={field.min}
                              max={field.max}
                              step={field.step}
                              value={val}
                              onChange={(e) => {
                                const parsed = Number(e.target.value);
                                if (!Number.isNaN(parsed)) {
                                  updateMeasurement(
                                    field.key,
                                    Math.max(field.min, Math.min(field.max, parsed)),
                                  );
                                }
                              }}
                              className="w-16 px-1.5 py-0.5 text-right font-mono tabular-nums text-xs border border-[#E4E2DC] rounded bg-white"
                            />
                            <span className="text-[11px] text-[#6B6A65] font-mono">cm</span>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={field.min}
                          max={field.max}
                          step={field.step}
                          value={val}
                          onChange={(e) => updateMeasurement(field.key, Number(e.target.value))}
                          className="w-full accent-[#1E3A5F]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: 8 SVG TEXTILES & FINISHES */}
            {activeTab === 'fabrics' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#141413] mb-2">Material Textil (8 Tramas)</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(MATERIAL_DEFINITIONS) as MaterialCode[]).map((code) => {
                      const mat = MATERIAL_DEFINITIONS[code];
                      const active = design.fabric.materialCode === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setMaterial(code)}
                          className={`text-left p-2.5 rounded-lg border transition-colors ${
                            active
                              ? 'border-[#1E3A5F] bg-[#1E3A5F]/5'
                              : 'border-[#E4E2DC] bg-white hover:border-[#A8A59E]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-semibold text-[#141413]">{mat.name}</span>
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-black/20 shrink-0"
                              style={{ backgroundColor: mat.defaultColor }}
                            />
                          </div>
                          <div className="text-[11px] text-[#6B6A65] mt-0.5">
                            {mat.weaveLabel} · {mat.weightGsm} gsm
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-[#141413] mb-2">
                    Paleta del Tejido y Color Libre
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    {MATERIAL_DEFINITIONS[design.fabric.materialCode].palette.map((sw) => (
                      <button
                        key={sw.name}
                        type="button"
                        onClick={() =>
                          updateFabric({
                            colorHex: sw.hex,
                            stitchColor: sw.stitch,
                            threadColor: sw.stitch,
                          })
                        }
                        title={sw.name}
                        className={`w-8 h-8 rounded-md border-2 transition-transform ${
                          design.fabric.colorHex.toLowerCase() === sw.hex.toLowerCase()
                            ? 'border-[#141413] scale-105'
                            : 'border-white shadow-xs'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                    <label className="flex items-center gap-1.5 text-xs text-[#5C5B56] ml-auto">
                      <span>Tela:</span>
                      <input
                        type="color"
                        value={design.fabric.colorHex}
                        onChange={(e) => updateFabric({ colorHex: e.target.value })}
                        className="w-7 h-7 rounded border border-[#E4E2DC] cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center justify-between text-xs p-2 rounded border border-[#E4E2DC] bg-[#F8F7F4]">
                      <span>Costuras</span>
                      <input
                        type="color"
                        value={design.fabric.stitchColor}
                        onChange={(e) => updateFabric({ stitchColor: e.target.value })}
                        className="w-6 h-6 rounded cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between text-xs p-2 rounded border border-[#E4E2DC] bg-[#F8F7F4]">
                      <span>Hilo</span>
                      <input
                        type="color"
                        value={design.fabric.threadColor}
                        onChange={(e) => updateFabric({ threadColor: e.target.value })}
                        className="w-6 h-6 rounded cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Intensidad de trama</span>
                      <span className="font-mono">{Math.round(design.fabric.textureIntensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={design.fabric.textureIntensity}
                      onChange={(e) => updateFabric({ textureIntensity: Number(e.target.value) })}
                      className="w-full accent-[#1E3A5F]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Contraste del tejido</span>
                      <span className="font-mono">{Math.round(design.fabric.weaveContrast * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={design.fabric.weaveContrast}
                      onChange={(e) => updateFabric({ weaveContrast: Number(e.target.value) })}
                      className="w-full accent-[#1E3A5F]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Densidad de textura</span>
                      <span className="font-mono">{design.fabric.textureDensity.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.6}
                      step={0.05}
                      value={design.fabric.textureDensity}
                      onChange={(e) => updateFabric({ textureDensity: Number(e.target.value) })}
                      className="w-full accent-[#1E3A5F]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Grosor visual</span>
                      <span className="font-mono">{design.fabric.visualThickness.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.6}
                      step={0.05}
                      value={design.fabric.visualThickness}
                      onChange={(e) => updateFabric({ visualThickness: Number(e.target.value) })}
                      className="w-full accent-[#1E3A5F]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: ADD & SELECT POCKETS */}
            {activeTab === 'pockets' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#141413]">Añadir Bolsillo</h3>
                  <div className="flex p-0.5 bg-[#F2F0EB] rounded-md border border-[#E4E2DC]">
                    <button
                      type="button"
                      onClick={() => setPocketAddSide('front')}
                      className={`px-2 py-1 text-xs rounded ${
                        pocketAddSide === 'front' ? 'bg-white font-semibold' : 'text-[#5C5B56]'
                      }`}
                    >
                      Frente
                    </button>
                    <button
                      type="button"
                      onClick={() => setPocketAddSide('back')}
                      className={`px-2 py-1 text-xs rounded ${
                        pocketAddSide === 'back' ? 'bg-white font-semibold' : 'text-[#5C5B56]'
                      }`}
                    >
                      Espalda
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  {POCKET_CATALOG.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => addPocket(item.type, pocketAddSide)}
                      className="flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md border border-[#E4E2DC] bg-white hover:border-[#1E3A5F] hover:bg-[#1E3A5F]/5 text-left"
                    >
                      <span>{item.label}</span>
                      <Plus className="w-3.5 h-3.5 text-[#1E3A5F]" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: CONSTRUCTION DETAILS */}
            {activeTab === 'details' && (
              <div className="space-y-4 text-xs">
                <h3 className="text-sm font-semibold text-[#141413]">Detalles de Confección</h3>

                <div className="space-y-2">
                  {[
                    { key: 'waistbandEnabled', label: 'Pretina integrada' },
                    { key: 'topstitchVisible', label: 'Pespuntes visibles' },
                    { key: 'doubleStitchSeam', label: 'Costuras dobles' },
                    { key: 'rivetsEnabled', label: 'Remaches metálicos' },
                    { key: 'showZipperTeeth', label: 'Cremallera expuesta' },
                    { key: 'kneeReinforcement', label: 'Refuerzos en rodilla' },
                    { key: 'decorativePanel', label: 'Paneles laterales decorativos' },
                    { key: 'backLabelEnabled', label: 'Etiqueta trasera de marca' },
                    { key: 'hookClosure', label: 'Cierre de gancho sastre' },
                    { key: 'snapButtons', label: 'Broches en tapas' },
                  ].map((toggle) => {
                    const k = toggle.key as keyof typeof design.construction;
                    return (
                      <label
                        key={toggle.key}
                        className="flex items-center justify-between p-2 rounded border border-[#E4E2DC] bg-white cursor-pointer"
                      >
                        <span className="font-medium text-[#141413]">{toggle.label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(design.construction[k])}
                          onChange={(e) => updateConstruction({ [k]: e.target.checked })}
                          className="accent-[#1E3A5F] w-4 h-4"
                        />
                      </label>
                    );
                  })}
                </div>

                <div className="space-y-2 pt-2 border-t border-[#E4E2DC]">
                  <label className="block">
                    <span className="font-medium text-[#141413]">
                      Trabillas ({design.construction.beltLoopsCount})
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={7}
                      step={1}
                      value={design.construction.beltLoopsCount}
                      onChange={(e) => updateConstruction({ beltLoopsCount: Number(e.target.value) })}
                      className="w-full accent-[#1E3A5F] mt-1"
                    />
                  </label>

                  <label className="block">
                    <span className="font-medium text-[#141413]">Canesú trasero</span>
                    <select
                      value={design.construction.backYokeStyle}
                      onChange={(e) =>
                        updateConstruction({
                          backYokeStyle: e.target.value as 'v_yoke' | 'straight_yoke' | 'none',
                        })
                      }
                      className="w-full mt-1 p-2 rounded border border-[#E4E2DC] bg-white"
                    >
                      <option value="v_yoke">Canesú en V clásico</option>
                      <option value="straight_yoke">Canesú recto utilitario</option>
                      <option value="none">Sin canesú</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="font-medium text-[#141413]">Pinzas frontales</span>
                    <select
                      value={design.construction.frontPleatsCount}
                      onChange={(e) =>
                        updateConstruction({ frontPleatsCount: Number(e.target.value) as 0 | 1 | 2 })
                      }
                      className="w-full mt-1 p-2 rounded border border-[#E4E2DC] bg-white"
                    >
                      <option value={0}>Sin pinzas (frente liso)</option>
                      <option value={1}>1 pinza por pierna</option>
                      <option value={2}>2 pinzas sastre por pierna</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="font-medium text-[#141413]">Acabado de dobladillo</span>
                    <select
                      value={design.construction.hemStyle}
                      onChange={(e) =>
                        updateConstruction({
                          hemStyle: e.target.value as 'standard' | 'cuffed' | 'raw' | 'blind',
                        })
                      }
                      className="w-full mt-1 p-2 rounded border border-[#E4E2DC] bg-white"
                    >
                      <option value="standard">Dobladillo pespunte estándar</option>
                      <option value="cuffed">Vuelta / Puño doblado</option>
                      <option value="blind">Puntada invisible</option>
                      <option value="raw">Corte vivo</option>
                    </select>
                  </label>

                  <label className="flex items-center justify-between p-2 rounded border border-[#E4E2DC] bg-[#F8F7F4]">
                    <span className="font-medium">Color de herrajes y botones</span>
                    <input
                      type="color"
                      value={design.construction.hardwareColor}
                      onChange={(e) => updateConstruction({ hardwareColor: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* TAB 6: LAYERS & MODIFICATION HISTORY */}
            {activeTab === 'layers' && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-[#141413]">
                      Panel de Capas ({design.elements.length})
                    </h3>
                    {clipboardElement && (
                      <button
                        type="button"
                        onClick={pasteElement}
                        className="text-xs text-[#1E3A5F] flex items-center gap-1 hover:underline"
                      >
                        <Clipboard className="w-3.5 h-3.5" />
                        Pegar
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {design.elements.map((el) => (
                      <div
                        key={el.uid}
                        onClick={() => setSelectedUid(el.uid)}
                        className={`flex items-center justify-between p-2 rounded-md border text-xs cursor-pointer ${
                          selectedUid === el.uid
                            ? 'border-[#1E3A5F] bg-[#1E3A5F]/5'
                            : 'border-[#E4E2DC] bg-white'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-medium text-[#141413] truncate">{el.label}</div>
                          <div className="text-[11px] text-[#6B6A65]">
                            {el.viewSide === 'front' ? 'Frente' : 'Espalda'} · {el.widthCm}x{el.heightCm} cm
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateElement(el.uid, { isVisible: !el.isVisible });
                            }}
                            title={el.isVisible ? 'Ocultar' : 'Mostrar'}
                            className="p-1 text-[#5C5B56] hover:text-[#141413]"
                          >
                            {el.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateElement(el.uid, { isLocked: !el.isLocked });
                            }}
                            title={el.isLocked ? 'Desbloquear' : 'Bloquear'}
                            className="p-1 text-[#5C5B56] hover:text-[#141413]"
                          >
                            {el.isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteElement(el.uid);
                            }}
                            title="Eliminar"
                            className="p-1 text-[#B91C1C] hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E4E2DC]">
                  <h4 className="text-xs font-semibold text-[#141413] mb-2">
                    Historial de Modificaciones
                  </h4>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {modifications.map((m) => (
                      <div key={m.id} className="text-[11px] flex justify-between text-[#5C5B56] gap-2">
                        <span className="truncate">{m.label}</span>
                        <span className="font-mono shrink-0">{m.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CENTER PANEL: 2D Interactive SVG Drafting Canvas */}
        <main className="relative bg-[#F4F3EF] flex flex-col min-h-[540px] lg:h-[calc(100vh-120px)] overflow-hidden">
          <div className="flex-1 w-full h-full">
            <TrouserSvgCanvas
              design={design}
              displayView={displayView}
              selectedUid={selectedUid}
              zoom={zoom}
              pan={pan}
              showGuides={showGuides}
              technicalMode={technicalMode}
              vectorEditMode={vectorEditMode}
              onSelectElement={setSelectedUid}
              onMovePocket={movePocket}
              onResizePocket={(uid, widthCm, heightCm) =>
                updateElement(uid, { widthCm, heightCm }, true)
              }
              onRotatePocket={(uid, rotationDeg) =>
                updateElement(uid, { rotationDeg }, true)
              }
              onVectorDragMeasurement={(patch, commitToHistory) =>
                batchUpdateMeasurements(patch, commitToHistory)
              }
              onDragCommit={commitHistorySnapshot}
              onPanChange={setPan}
              onZoomChange={setZoom}
            />
          </div>

          {/* Floating Bottom-Left Zoom Controls */}
          <div className="absolute bottom-4 left-4 flex items-center gap-1 bg-white/95 border border-[#E4E2DC] rounded-lg p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              title="Alejar"
              className="p-1.5 rounded hover:bg-[#F2F0EB]"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-[#141413]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))))}
              title="Acercar"
              className="p-1.5 rounded hover:bg-[#F2F0EB]"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={fitCanvas}
              title="Ajustar al área de trabajo"
              className="p-1.5 rounded hover:bg-[#F2F0EB] border-l border-[#E4E2DC]"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Floating Bottom-Right Export Controls */}
          <div className="absolute bottom-4 right-4 flex flex-wrap items-center gap-1.5 bg-white/95 border border-[#E4E2DC] rounded-lg p-1.5 shadow-xs">
            <button
              type="button"
              onClick={handleExportSvg}
              className="px-2.5 py-1.5 text-xs font-medium rounded hover:bg-[#F2F0EB] flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              SVG
            </button>
            <button
              type="button"
              onClick={handleExportPng}
              className="px-2.5 py-1.5 text-xs font-medium rounded hover:bg-[#F2F0EB] flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              PNG
            </button>
            <button
              type="button"
              onClick={() => handleExportPdf(false)}
              className="px-2.5 py-1.5 text-xs font-medium rounded bg-[#141413] text-white hover:bg-[#2A2A28] flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5" />
              Ficha PDF
            </button>
            <button
              type="button"
              onClick={() => handleExportPdf(true)}
              className="px-2.5 py-1.5 text-xs font-medium rounded border border-[#E4E2DC] hover:bg-[#F2F0EB] flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5" />
              PDF Líneas
            </button>
          </div>
        </main>

        {/* RIGHT PANEL: Contextual Element Inspector */}
        <aside className="bg-white border-t lg:border-t-0 lg:border-l border-[#E4E2DC] p-4 overflow-y-auto lg:h-[calc(100vh-120px)]">
          {selectedPocket ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E4E2DC]">
                <div>
                  <h3 className="text-sm font-semibold text-[#141413]">{selectedPocket.label}</h3>
                  <p className="text-xs text-[#6B6A65]">
                    Vista: {selectedPocket.viewSide === 'front' ? 'Frontal' : 'Posterior'} · Arrastra sobre el lienzo o ajusta valores
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => copyElement(selectedPocket.uid)}
                    title="Copiar"
                    className="p-1.5 rounded border border-[#E4E2DC] hover:bg-[#F2F0EB]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateElement(selectedPocket.uid)}
                    title="Duplicar espejo"
                    className="p-1.5 rounded border border-[#E4E2DC] hover:bg-[#F2F0EB]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteElement(selectedPocket.uid)}
                    title="Eliminar"
                    className="p-1.5 rounded border border-[#E4E2DC] text-[#B91C1C] hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <label className="block">
                  <span className="font-medium text-[#141413]">Tipo de bolsillo</span>
                  <select
                    value={selectedPocket.type}
                    onChange={(e) =>
                      updateElement(selectedPocket.uid, { type: e.target.value as PocketType })
                    }
                    className="w-full mt-1 p-2 rounded border border-[#E4E2DC] bg-white"
                  >
                    {POCKET_CATALOG.map((p) => (
                      <option key={p.type} value={p.type}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-medium text-[#141413]">Vista asignada</span>
                  <select
                    value={selectedPocket.viewSide}
                    onChange={(e) =>
                      updateElement(selectedPocket.uid, {
                        viewSide: e.target.value as 'front' | 'back',
                      })
                    }
                    className="w-full mt-1 p-2 rounded border border-[#E4E2DC] bg-white"
                  >
                    <option value="front">Vista Frontal</option>
                    <option value="back">Vista Posterior</option>
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="font-medium text-[#141413]">Pos. X (cm)</span>
                    <input
                      type="number"
                      step={0.5}
                      value={selectedPocket.posX}
                      onChange={(e) =>
                        updateElement(selectedPocket.uid, { posX: Number(e.target.value) })
                      }
                      className="w-full mt-1 p-1.5 font-mono rounded border border-[#E4E2DC]"
                    />
                  </label>
                  <label className="block">
                    <span className="font-medium text-[#141413]">Pos. Y (cm)</span>
                    <input
                      type="number"
                      step={0.5}
                      min={0.5}
                      max={85}
                      value={selectedPocket.posY}
                      onChange={(e) =>
                        updateElement(selectedPocket.uid, { posY: Number(e.target.value) })
                      }
                      className="w-full mt-1 p-1.5 font-mono rounded border border-[#E4E2DC]"
                    />
                  </label>
                  <label className="block">
                    <span className="font-medium text-[#141413]">Ancho (cm)</span>
                    <input
                      type="number"
                      step={0.5}
                      min={4}
                      max={22}
                      value={selectedPocket.widthCm}
                      onChange={(e) =>
                        updateElement(selectedPocket.uid, {
                          widthCm: Math.max(4, Math.min(22, Number(e.target.value))),
                        })
                      }
                      className="w-full mt-1 p-1.5 font-mono rounded border border-[#E4E2DC]"
                    />
                  </label>
                  <label className="block">
                    <span className="font-medium text-[#141413]">Alto (cm)</span>
                    <input
                      type="number"
                      step={0.5}
                      min={2}
                      max={26}
                      value={selectedPocket.heightCm}
                      onChange={(e) =>
                        updateElement(selectedPocket.uid, {
                          heightCm: Math.max(2, Math.min(26, Number(e.target.value))),
                        })
                      }
                      className="w-full mt-1 p-1.5 font-mono rounded border border-[#E4E2DC]"
                    />
                  </label>
                </div>

                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-[#141413]">Inclinación</span>
                    <span className="font-mono">{selectedPocket.rotationDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-35}
                    max={35}
                    step={1}
                    value={selectedPocket.rotationDeg}
                    onChange={(e) =>
                      updateElement(selectedPocket.uid, { rotationDeg: Number(e.target.value) })
                    }
                    className="w-full accent-[#1E3A5F]"
                  />
                </label>

                <label className="flex items-center justify-between p-2 rounded border border-[#E4E2DC]">
                  <span className="font-medium text-[#141413]">Incluir tapa superior</span>
                  <input
                    type="checkbox"
                    checked={selectedPocket.hasFlap}
                    onChange={(e) =>
                      updateElement(selectedPocket.uid, { hasFlap: e.target.checked })
                    }
                    className="accent-[#1E3A5F] w-4 h-4"
                  />
                </label>

                {selectedPocket.hasFlap && (
                  <label className="block">
                    <span className="font-medium text-[#141413]">Forma de la tapa</span>
                    <select
                      value={selectedPocket.flapShape}
                      onChange={(e) =>
                        updateElement(selectedPocket.uid, {
                          flapShape: e.target.value as FlapShape,
                        })
                      }
                      className="w-full mt-1 p-2 rounded border border-[#E4E2DC] bg-white"
                    >
                      <option value="pointed">En punta clásica</option>
                      <option value="rectangular">Rectangular recta</option>
                      <option value="curved">Curva suave</option>
                      <option value="angled">Diagonal asimétrica</option>
                    </select>
                  </label>
                )}

                <label className="block">
                  <span className="font-medium text-[#141413]">Estilo de costura</span>
                  <select
                    value={selectedPocket.stitchStyle}
                    onChange={(e) =>
                      updateElement(selectedPocket.uid, {
                        stitchStyle: e.target.value as StitchStyle,
                      })
                    }
                    className="w-full mt-1 p-2 rounded border border-[#E4E2DC] bg-white"
                  >
                    <option value="double">Pespunte doble</option>
                    <option value="single">Pespunte sencillo</option>
                    <option value="zigzag">Zigzag reforzado</option>
                    <option value="none">Sin pespunte visible</option>
                  </select>
                </label>

                <div className="flex items-center justify-between p-2 rounded border border-[#E4E2DC]">
                  <span className="font-medium text-[#141413]">Color propio del bolsillo</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedPocket.colorHex || design.fabric.colorHex}
                      onChange={(e) =>
                        updateElement(selectedPocket.uid, { colorHex: e.target.value })
                      }
                      className="w-6 h-6 rounded cursor-pointer"
                    />
                    {selectedPocket.colorHex && (
                      <button
                        type="button"
                        onClick={() => updateElement(selectedPocket.uid, { colorHex: null })}
                        className="text-[11px] text-[#1E3A5F] underline"
                      >
                        Igual a tela
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="pb-3 border-b border-[#E4E2DC]">
                <h3 className="text-sm font-semibold text-[#141413]">Inspector Técnico</h3>
                <p className="text-xs text-[#6B6A65] mt-1">
                  Haz clic en cualquier bolsillo del lienzo para editar sus dimensiones, inclinación,
                  tapa y costuras, o arrástralo directamente sobre el pantalón.
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#F2F0EB]">
                  <span className="text-[#5C5B56]">Corte activo</span>
                  <span className="font-semibold text-[#141413]">
                    {CUT_DEFINITIONS[design.cutCode].name}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F2F0EB]">
                  <span className="text-[#5C5B56]">Material</span>
                  <span className="font-semibold text-[#141413]">
                    {MATERIAL_DEFINITIONS[design.fabric.materialCode].name}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F2F0EB]">
                  <span className="text-[#5C5B56]">Cintura / Cadera</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {design.measurements.waistCircumference} / {design.measurements.hipCircumference} cm
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F2F0EB]">
                  <span className="text-[#5C5B56]">Largo / Entrepierna</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {design.measurements.totalLength} / {design.measurements.inseamLength} cm
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F2F0EB]">
                  <span className="text-[#5C5B56]">Muslo / Rodilla / Bajo</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {design.measurements.thighWidth} / {design.measurements.kneeWidth} / {design.measurements.hemWidth}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#5C5B56]">Precio estimado</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1E3A5F]">
                    {formatCop(design.estimatedPriceCop)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="bg-white rounded-xl border border-[#E4E2DC] max-w-4xl w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3">
              <div>
                <h3 className="text-lg font-semibold text-[#141413]">{design.name}</h3>
                <p className="text-xs text-[#5C5B56] font-mono">
                  {CUT_DEFINITIONS[design.cutCode].name} · Talla {design.sizeCode} ·{' '}
                  {MATERIAL_DEFINITIONS[design.fabric.materialCode].name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#E4E2DC] hover:bg-[#F2F0EB]"
              >
                Cerrar
              </button>
            </div>
            <div className="h-[540px] bg-[#F8F7F4] rounded-lg border border-[#E4E2DC]">
              <TrouserSvgCanvas
                design={design}
                displayView="both"
                selectedUid={null}
                zoom={1}
                pan={{ x: 0, y: 0 }}
                showGuides={true}
                technicalMode={technicalMode}
                interactive={false}
                svgId="pantalones-preview-svg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
