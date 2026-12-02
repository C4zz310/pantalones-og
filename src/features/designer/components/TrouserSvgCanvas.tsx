import React, { useMemo, useRef, useState } from 'react';
import type {
  DesignElement,
  GarmentMeasurements,
  PocketElement,
  TrouserDesignState,
  ViewSide,
} from '../../../types/designer';
import {
  buildPocketLocalPath,
  clampPocketToGarment,
  computeTrouserGeometry,
  SVG_PX_PER_CM,
  SVG_TOP_OFFSET,
  type SideProfileGeometry,
  type VectorNodeSpec,
  type ViewGeometry,
} from '../geometry/trouserGeometry';
import { FabricPatternDefs } from '../textures/fabricPatterns';

interface TrouserSvgCanvasProps {
  design: TrouserDesignState;
  displayView: ViewSide;
  selectedUid: string | null;
  zoom: number;
  pan: { x: number; y: number };
  showGuides: boolean;
  technicalMode?: boolean;
  vectorEditMode?: boolean;
  interactive?: boolean;
  svgId?: string;
  onSelectElement?: (uid: string | null) => void;
  onMovePocket?: (uid: string, posX: number, posY: number) => void;
  onResizePocket?: (uid: string, widthCm: number, heightCm: number) => void;
  onRotatePocket?: (uid: string, rotationDeg: number) => void;
  onVectorDragMeasurement?: (patch: Partial<GarmentMeasurements>, commitToHistory?: boolean) => void;
  onDragCommit?: (baseline: TrouserDesignState, label: string) => void;
  onPanChange?: (pan: { x: number; y: number }) => void;
  onZoomChange?: (zoom: number) => void;
}

export const TrouserSvgCanvas: React.FC<TrouserSvgCanvasProps> = ({
  design,
  displayView,
  selectedUid,
  zoom,
  pan,
  showGuides,
  technicalMode = false,
  vectorEditMode = true,
  interactive = true,
  svgId = 'pantalones-cad-svg',
  onSelectElement,
  onMovePocket,
  onResizePocket,
  onRotatePocket,
  onVectorDragMeasurement,
  onDragCommit,
  onPanChange,
  onZoomChange,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<VectorNodeSpec['id'] | null>(null);

  const [draggingPocket, setDraggingPocket] = useState<{
    uid: string;
    label: string;
    startSvgX: number;
    startSvgY: number;
    origPosX: number;
    origPosY: number;
    view: ViewGeometry;
    pocket: PocketElement;
    baselineDesign: TrouserDesignState;
  } | null>(null);

  const [resizingPocket, setResizingPocket] = useState<{
    uid: string;
    label: string;
    corner: 'nw' | 'ne' | 'sw' | 'se';
    startSvgX: number;
    startSvgY: number;
    origWidth: number;
    origHeight: number;
    baselineDesign: TrouserDesignState;
  } | null>(null);

  const [rotatingPocket, setRotatingPocket] = useState<{
    uid: string;
    label: string;
    centerSvgX: number;
    centerSvgY: number;
    baselineDesign: TrouserDesignState;
  } | null>(null);

  const [draggingNode, setDraggingNode] = useState<{
    nodeId: VectorNodeSpec['id'];
    label: string;
    startSvgX: number;
    startSvgY: number;
    origMeasurements: GarmentMeasurements;
    baselineDesign: TrouserDesignState;
  } | null>(null);

  const [panning, setPanning] = useState<{
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const includeSide = displayView === 'three';
  const geometry = useMemo(
    () => computeTrouserGeometry(design.measurements, design.cutCode, includeSide),
    [design.measurements, design.cutCode, includeSide],
  );

  const baseViewBox = useMemo(() => {
    if (displayView === 'front') {
      return { x: 20, y: 0, w: 440, h: geometry.viewBox.height };
    }
    if (displayView === 'back') {
      return { x: 470, y: 0, w: 440, h: geometry.viewBox.height };
    }
    return { x: 0, y: 0, w: geometry.viewBox.width, h: geometry.viewBox.height };
  }, [displayView, geometry.viewBox]);

  const zoomedW = baseViewBox.w / zoom;
  const zoomedH = baseViewBox.h / zoom;
  const zoomedX = baseViewBox.x + (baseViewBox.w - zoomedW) / 2 + pan.x;
  const zoomedY = baseViewBox.y + (baseViewBox.h - zoomedH) / 2 + pan.y;

  const strokeInk = technicalMode ? '#141413' : '#18181B';
  const stitchInk = technicalMode ? '#4A4A4F' : design.fabric.stitchColor;
  const hardwareColor = technicalMode ? '#18181B' : design.construction.hardwareColor;
  const patternPrefix = `${svgId}-pat`;

  /** Exact CTM-inverse projection from browser viewport px to SVG coordinates */
  const clientToSvgPoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: clientX, y: clientY };
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: clientX, y: clientY };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  };

  const clampNum = (v: number, min: number, max: number) =>
    Number(Math.max(min, Math.min(max, v)).toFixed(1));

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingNode && onVectorDragMeasurement) {
      const curSvg = clientToSvgPoint(e.clientX, e.clientY);
      const dCmX = (curSvg.x - draggingNode.startSvgX) / SVG_PX_PER_CM;
      const dCmY = (curSvg.y - draggingNode.startSvgY) / SVG_PX_PER_CM;
      const orig = draggingNode.origMeasurements;

      // Exact inverse partial derivatives matching buildSideView formulas (1:1 with cursor)
      if (draggingNode.nodeId === 'waist') {
        const nextWaist = clampNum(orig.waistCircumference + dCmX * (4 / 0.975), 58, 140);
        const minHipNeeded = clampNum((nextWaist * 0.975 + 6) / 0.96, 76, 155);
        const patch: Partial<GarmentMeasurements> = { waistCircumference: nextWaist };
        if (orig.hipCircumference < minHipNeeded) {
          patch.hipCircumference = minHipNeeded;
        }
        onVectorDragMeasurement(patch, false);
      } else if (draggingNode.nodeId === 'hip') {
        const minHip = clampNum((orig.waistCircumference * 0.975 + 6) / 0.96, 76, 155);
        onVectorDragMeasurement(
          {
            hipCircumference: clampNum(orig.hipCircumference + dCmX * (4 / 0.96), minHip, 155),
          },
          false,
        );
      } else if (draggingNode.nodeId === 'crotch') {
        const maxRise = Math.min(42, orig.totalLength - 34);
        const minRise = Math.max(19, orig.hipHeight + 4.5);
        const nextFront = clampNum(orig.frontRise + dCmY, minRise, maxRise);
        const deltaRise = nextFront - orig.frontRise;
        onVectorDragMeasurement(
          {
            frontRise: nextFront,
            backRise: clampNum(orig.backRise + deltaRise * 0.9, 27, 52),
            inseamLength: clampNum(orig.inseamLength - deltaRise, 56, 98),
          },
          false,
        );
      } else if (draggingNode.nodeId === 'thigh') {
        onVectorDragMeasurement(
          {
            thighWidth: clampNum(orig.thighWidth + dCmX / 0.92, 20, 45),
          },
          false,
        );
      } else if (draggingNode.nodeId === 'knee') {
        onVectorDragMeasurement(
          {
            kneeWidth: clampNum(orig.kneeWidth + dCmX * 2.0, 14, 38),
            kneePosition: clampNum(orig.kneePosition + dCmY, 40, 66),
          },
          false,
        );
      } else if (draggingNode.nodeId === 'hem') {
        const nextTotal = clampNum(orig.totalLength + dCmY, 82, 124);
        const deltaLen = nextTotal - orig.totalLength;
        onVectorDragMeasurement(
          {
            hemWidth: clampNum(orig.hemWidth + dCmX * 2.0, 12, 40),
            totalLength: nextTotal,
            inseamLength: clampNum(orig.inseamLength + deltaLen, 58, 98),
          },
          false,
        );
      }
      return;
    }

    if (resizingPocket && onResizePocket) {
      const curSvg = clientToSvgPoint(e.clientX, e.clientY);
      const dx = curSvg.x - resizingPocket.startSvgX;
      const dy = curSvg.y - resizingPocket.startSvgY;
      const signX = resizingPocket.corner.includes('e') ? 1 : -1;
      const signY = resizingPocket.corner.includes('s') ? 1 : -1;
      const nextW = clampNum(resizingPocket.origWidth + (dx * signX * 2) / SVG_PX_PER_CM, 4, 22);
      const nextH = clampNum(resizingPocket.origHeight + (dy * signY * 2) / SVG_PX_PER_CM, 2.5, 26);
      onResizePocket(resizingPocket.uid, nextW, nextH);
      return;
    }

    if (rotatingPocket && onRotatePocket) {
      const curSvg = clientToSvgPoint(e.clientX, e.clientY);
      const angleRad = Math.atan2(
        curSvg.y - rotatingPocket.centerSvgY,
        curSvg.x - rotatingPocket.centerSvgX,
      );
      const deg = Math.round((angleRad * 180) / Math.PI) + 90;
      const normalized = Math.max(-35, Math.min(35, deg > 180 ? deg - 360 : deg));
      onRotatePocket(rotatingPocket.uid, normalized);
      return;
    }

    if (draggingPocket && onMovePocket) {
      const curSvg = clientToSvgPoint(e.clientX, e.clientY);
      const dx = curSvg.x - draggingPocket.startSvgX;
      const dy = curSvg.y - draggingPocket.startSvgY;
      const rawX = draggingPocket.origPosX + dx / SVG_PX_PER_CM;
      const rawY = draggingPocket.origPosY + dy / SVG_PX_PER_CM;
      const clamped = clampPocketToGarment(
        { ...draggingPocket.pocket, posX: rawX, posY: rawY },
        draggingPocket.view,
      );
      onMovePocket(draggingPocket.uid, clamped.posX, clamped.posY);
      return;
    }

    if (panning && onPanChange && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        // Respect preserveAspectRatio="xMidYMid meet" uniform scaling
        const pxPerSvgUnit = Math.min(rect.width / zoomedW, rect.height / zoomedH);
        const dxSvg = (e.clientX - panning.startClientX) / pxPerSvgUnit;
        const dySvg = (e.clientY - panning.startClientY) / pxPerSvgUnit;
        onPanChange({
          x: panning.origPanX - dxSvg,
          y: panning.origPanY - dySvg,
        });
      }
    }
  };

  const handlePointerUp = () => {
    if (draggingNode && onDragCommit) {
      onDragCommit(draggingNode.baselineDesign, `Ajuste vectorial (${draggingNode.label})`);
    } else if (draggingPocket && onDragCommit) {
      onDragCommit(draggingPocket.baselineDesign, `Movido ${draggingPocket.label}`);
    } else if (resizingPocket && onDragCommit) {
      onDragCommit(resizingPocket.baselineDesign, `Redimensionado ${resizingPocket.label}`);
    } else if (rotatingPocket && onDragCommit) {
      onDragCommit(rotatingPocket.baselineDesign, `Rotado ${rotatingPocket.label}`);
    }

    setDraggingPocket(null);
    setResizingPocket(null);
    setRotatingPocket(null);
    setDraggingNode(null);
    setPanning(null);
  };

  const renderPocket = (pocket: PocketElement, view: ViewGeometry) => {
    if (!pocket.isVisible) return null;
    const clamped = clampPocketToGarment(pocket, view);
    const px = view.centerX + clamped.posX * SVG_PX_PER_CM;
    const py = SVG_TOP_OFFSET + (clamped.posY + clamped.heightCm / 2) * SVG_PX_PER_CM;

    const { bodyPath, stitchPath, flapPath, openingPath, trimBandPath } = buildPocketLocalPath({
      ...pocket,
      posX: clamped.posX,
      posY: clamped.posY,
      widthCm: clamped.widthCm,
      heightCm: clamped.heightCm,
    });

    const isSelected = selectedUid === pocket.uid;
    const fillPaint = technicalMode
      ? '#FFFFFF'
      : pocket.colorHex
        ? pocket.colorHex
        : `url(#${patternPrefix}-fabric-fill)`;

    const dashArray =
      pocket.stitchStyle === 'single'
        ? '2.2,1.6'
        : pocket.stitchStyle === 'double'
          ? '2.0,1.4'
          : pocket.stitchStyle === 'zigzag'
            ? '1.3,1.3'
            : undefined;

    const hw = (clamped.widthCm * SVG_PX_PER_CM) / 2;
    const hh = (clamped.heightCm * SVG_PX_PER_CM) / 2;

    return (
      <g
        key={pocket.uid}
        transform={`translate(${px}, ${py}) rotate(${pocket.rotationDeg})`}
        className={
          interactive
            ? pocket.isLocked
              ? 'cursor-not-allowed'
              : 'cursor-grab active:cursor-grabbing'
            : ''
        }
        onPointerDown={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          onSelectElement?.(pocket.uid);
          if (!pocket.isLocked) {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            const startSvg = clientToSvgPoint(e.clientX, e.clientY);
            setDraggingPocket({
              uid: pocket.uid,
              label: pocket.label,
              startSvgX: startSvg.x,
              startSvgY: startSvg.y,
              origPosX: clamped.posX,
              origPosY: clamped.posY,
              view,
              pocket,
              baselineDesign: design,
            });
          }
        }}
      >
        {/* Ultra-soft CAD seam shadow on patch pockets only */}
        {!technicalMode &&
          pocket.type !== 'front_curved' &&
          pocket.type !== 'front_slanted' &&
          pocket.type !== 'welt_pocket' && (
            <path
              d={bodyPath}
              transform="translate(0.7, 1.0)"
              fill="#000000"
              fillOpacity={0.06}
            />
          )}

        {/* Pocket body */}
        {pocket.type === 'front_slanted' ? (
          <path
            d={bodyPath}
            fill="none"
            stroke={strokeInk}
            strokeWidth={1.15}
            strokeLinecap="round"
          />
        ) : (
          <path
            d={bodyPath}
            fill={fillPaint}
            stroke={strokeInk}
            strokeWidth={0.95}
            strokeLinejoin="round"
          />
        )}

        {/* Pocket inner trim band (back pocket welt, cargo vertical zip, slanted facing) */}
        {trimBandPath && (
          <>
            {pocket.type === 'cargo_pocket' || pocket.type === 'cargo_flap' ? (
              <g>
                <path
                  d={trimBandPath}
                  fill="none"
                  stroke={hardwareColor}
                  strokeWidth={1.8}
                  strokeDasharray="1.3,1.2"
                />
                <rect x={-2.2} y={-hh + 7} width={4.4} height={6.2} rx={1} fill={hardwareColor} />
              </g>
            ) : (
              <path
                d={trimBandPath}
                fill={pocket.type.includes('back') ? fillPaint : 'none'}
                stroke={strokeInk}
                strokeWidth={0.75}
                strokeDasharray={pocket.type === 'front_slanted' ? '2.0,1.4' : undefined}
              />
            )}
          </>
        )}

        {/* Cargo bellows side gusset */}
        {(pocket.type === 'cargo_pocket' || pocket.type === 'cargo_flap') && (
          <path
            d={`M ${-hw + 2.8},${-hh + 3} V ${hh - 3} M ${hw - 2.8},${-hh + 3} V ${hh - 3}`}
            fill="none"
            stroke={strokeInk}
            strokeWidth={0.55}
            strokeOpacity={0.5}
          />
        )}

        {/* Zipper teeth on zip_pocket */}
        {pocket.type === 'zip_pocket' && openingPath && (
          <g>
            <path
              d={openingPath}
              fill="none"
              stroke={hardwareColor}
              strokeWidth={1.8}
              strokeDasharray="1.3,1.2"
            />
            <rect x={-2.2} y={-hh + 6} width={4.4} height={6.2} rx={1} fill={hardwareColor} />
          </g>
        )}

        {/* Welt slit opening */}
        {pocket.type === 'welt_pocket' && openingPath && (
          <path d={openingPath} stroke={strokeInk} strokeWidth={1.25} />
        )}

        {/* Fine Topstitching */}
        {pocket.stitchStyle !== 'none' && design.construction.topstitchVisible && (
          <path
            d={stitchPath}
            fill="none"
            stroke={stitchInk}
            strokeWidth={0.75}
            strokeDasharray={dashArray}
            strokeLinecap="round"
          />
        )}

        {/* Pocket Flap */}
        {flapPath && (
          <g>
            <path
              d={flapPath}
              fill={fillPaint}
              stroke={strokeInk}
              strokeWidth={0.95}
              strokeLinejoin="round"
            />
            {design.construction.topstitchVisible && (
              <path
                d={flapPath}
                transform="scale(0.92)"
                fill="none"
                stroke={stitchInk}
                strokeWidth={0.7}
                strokeDasharray="2.0,1.4"
              />
            )}
            {design.construction.snapButtons && (
              <circle
                cx={0}
                cy={-hh + 7}
                r={2.0}
                fill={hardwareColor}
                stroke={strokeInk}
                strokeWidth={0.5}
              />
            )}
          </g>
        )}

        {/* Corner Rivets */}
        {design.construction.rivetsEnabled &&
          (pocket.type === 'front_curved' || pocket.type === 'coin_pocket') && (
            <g>
              <circle
                cx={-hw + 2}
                cy={-hh + 3}
                r={1.6}
                fill={hardwareColor}
                stroke={strokeInk}
                strokeWidth={0.45}
              />
              <circle
                cx={hw - 2}
                cy={-hh + 3}
                r={1.6}
                fill={hardwareColor}
                stroke={strokeInk}
                strokeWidth={0.45}
              />
            </g>
          )}

        {/* Interactive Selection Box + CTM Mouse Resize & Rotate Handles */}
        {isSelected && interactive && !pocket.isLocked && (
          <g>
            <rect
              x={-hw - 4}
              y={-hh - 4}
              width={clamped.widthCm * SVG_PX_PER_CM + 8}
              height={clamped.heightCm * SVG_PX_PER_CM + 8}
              fill="none"
              stroke="#1E3A5F"
              strokeWidth={1.15}
              strokeDasharray="3.2,2"
              rx={2}
            />
            <line x1={0} y1={-hh - 4} x2={0} y2={-hh - 16} stroke="#1E3A5F" strokeWidth={1.0} />
            <circle
              cx={0}
              cy={-hh - 18}
              r={4.0}
              fill="#B87D32"
              stroke="#FFFFFF"
              strokeWidth={1.2}
              className="cursor-pointer"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setRotatingPocket({
                  uid: pocket.uid,
                  label: pocket.label,
                  centerSvgX: px,
                  centerSvgY: py,
                  baselineDesign: design,
                });
              }}
            />

            {(
              [
                { corner: 'nw', cx: -hw - 4, cy: -hh - 4, cur: 'cursor-nwse-resize' },
                { corner: 'ne', cx: hw + 4, cy: -hh - 4, cur: 'cursor-nesw-resize' },
                { corner: 'sw', cx: -hw - 4, cy: hh + 4, cur: 'cursor-nesw-resize' },
                { corner: 'se', cx: hw + 4, cy: hh + 4, cur: 'cursor-nwse-resize' },
              ] as const
            ).map((h) => (
              <rect
                key={h.corner}
                x={h.cx - 3.4}
                y={h.cy - 3.4}
                width={6.8}
                height={6.8}
                rx={1.4}
                fill="#1E3A5F"
                stroke="#FFFFFF"
                strokeWidth={1.0}
                className={h.cur}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  const startSvg = clientToSvgPoint(e.clientX, e.clientY);
                  setResizingPocket({
                    uid: pocket.uid,
                    label: pocket.label,
                    corner: h.corner,
                    startSvgX: startSvg.x,
                    startSvgY: startSvg.y,
                    origWidth: clamped.widthCm,
                    origHeight: clamped.heightCm,
                    baselineDesign: design,
                  });
                }}
              />
            ))}
          </g>
        )}
      </g>
    );
  };

  const getNodeReadout = (nodeId: VectorNodeSpec['id']): string => {
    const m = design.measurements;
    switch (nodeId) {
      case 'waist':
        return `Cintura ${m.waistCircumference.toFixed(1)} cm`;
      case 'hip':
        return `Cadera ${m.hipCircumference.toFixed(1)} cm`;
      case 'crotch':
        return `Tiro ${m.frontRise.toFixed(1)} cm`;
      case 'thigh':
        return `Muslo ${m.thighWidth.toFixed(1)} cm`;
      case 'knee':
        return `Rodilla ${m.kneeWidth.toFixed(1)} cm`;
      case 'hem':
        return `Bajo ${m.hemWidth.toFixed(1)} · Largo ${m.totalLength.toFixed(1)} cm`;
    }
  };

  const renderGarmentView = (view: ViewGeometry) => {
    const isFront = view.side === 'front';
    const clipId = `${svgId}-clip-${view.side}`;
    const lm = view.landmarksCm;
    const pockets = design.elements
      .filter((el): el is PocketElement => el.category === 'pocket' && el.viewSide === view.side)
      .sort((a, b) => a.zIndex - b.zIndex);

    const hasCargo = pockets.some((p) => p.type.includes('cargo') && p.isVisible);
    const kneeY = SVG_TOP_OFFSET + lm.knee * SVG_PX_PER_CM;
    const waistBotY = SVG_TOP_OFFSET + lm.waistBottom * SVG_PX_PER_CM;

    return (
      <g key={view.side}>
        <defs>
          <clipPath id={clipId}>
            <path d={view.silhouettePath} />
          </clipPath>
        </defs>

        <text
          x={view.centerX}
          y={20}
          textAnchor="middle"
          className="fill-[#52524E] text-[10.5px] font-medium tracking-[0.14em] uppercase"
          style={{ fontFamily: 'JetBrains Mono, monospace' }}
        >
          {isFront ? 'Vista Frontal' : 'Vista Posterior'}
        </text>

        {/* Inner back waistband rim visible behind front waistband dip */}
        {isFront && view.backWaistInnerRimPath && (
          <path
            d={view.backWaistInnerRimPath}
            fill={technicalMode ? '#E4E4E7' : '#262626'}
            fillOpacity={technicalMode ? 0.5 : 0.22}
            stroke={strokeInk}
            strokeWidth={1.05}
          />
        )}

        <g clipPath={`url(#${clipId})`}>
          <path d={view.silhouettePath} fill={`url(#${patternPrefix}-fabric-fill)`} />

          {!technicalMode && (
            <>
              <path d={view.silhouettePath} fill={`url(#${patternPrefix}-leg-shading)`} />
              <path d={view.silhouettePath} fill={`url(#${patternPrefix}-vertical-sheen)`} />
            </>
          )}

          {/* Optional decorative side seam panels */}
          {design.construction.decorativePanel && (
            <g opacity={technicalMode ? 0.28 : 0.18}>
              <rect
                x={view.centerX - lm.thighOuter * SVG_PX_PER_CM - 4}
                y={waistBotY}
                width={13}
                height={(lm.hem - lm.waistBottom) * SVG_PX_PER_CM}
                fill={technicalMode ? '#D4D4D8' : design.fabric.threadColor}
                stroke={strokeInk}
                strokeWidth={0.7}
              />
              <rect
                x={view.centerX + lm.thighOuter * SVG_PX_PER_CM - 9}
                y={waistBotY}
                width={13}
                height={(lm.hem - lm.waistBottom) * SVG_PX_PER_CM}
                fill={technicalMode ? '#D4D4D8' : design.fabric.threadColor}
                stroke={strokeInk}
                strokeWidth={0.7}
              />
            </g>
          )}

          {/* Horizontal upper thigh cut seam on cargo silhouettes */}
          {(hasCargo || design.cutCode === 'cargo') && (
            <g>
              <path d={view.thighCutSeamPath} fill="none" stroke={strokeInk} strokeWidth={0.95} />
              {design.construction.topstitchVisible && (
                <path
                  d={view.thighCutSeamPath}
                  transform="translate(0, -2.0)"
                  fill="none"
                  stroke={stitchInk}
                  strokeWidth={0.7}
                  strokeDasharray="2.0,1.4"
                />
              )}
            </g>
          )}

          {/* Knee reinforcement panels */}
          {isFront && design.construction.kneeReinforcement && (
            <g>
              {[-1, 1].map((dir) => {
                const legCx = view.centerX + dir * ((lm.kneeInner + lm.kneeOuter) / 2) * SVG_PX_PER_CM;
                const kw = (lm.kneeOuter - lm.kneeInner) * SVG_PX_PER_CM * 0.86;
                const kh = 14 * SVG_PX_PER_CM;
                return (
                  <g key={dir} transform={`translate(${legCx}, ${kneeY})`}>
                    <rect
                      x={-kw / 2}
                      y={-kh / 2}
                      width={kw}
                      height={kh}
                      rx={2}
                      fill={technicalMode ? '#F4F4F5' : `url(#${patternPrefix}-fabric-fill)`}
                      stroke={strokeInk}
                      strokeWidth={0.9}
                    />
                    <rect
                      x={-kw / 2 + 3}
                      y={-kh / 2 + 3}
                      width={kw - 6}
                      height={kh - 6}
                      rx={1.5}
                      fill="none"
                      stroke={stitchInk}
                      strokeWidth={0.7}
                      strokeDasharray="2.0,1.4"
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Front Pleats / Back Darts */}
          {((isFront && design.construction.frontPleatsCount > 0) || !isFront) && (
            <g>
              {view.pleatPaths.map((d, idx) => (
                <path key={idx} d={d} fill="none" stroke={strokeInk} strokeWidth={0.8} strokeOpacity={0.65} />
              ))}
              {isFront &&
                design.construction.frontPleatsCount === 2 &&
                view.pleatPaths.map((d, idx) => (
                  <path
                    key={`p2-${idx}`}
                    d={d}
                    transform={`translate(${idx === 0 ? -12 : 12}, 0)`}
                    fill="none"
                    stroke={strokeInk}
                    strokeWidth={0.75}
                    strokeOpacity={0.6}
                  />
                ))}
            </g>
          )}

          {/* Outseam & Inseam fine topstitching */}
          {design.construction.topstitchVisible && (
            <g
              fill="none"
              stroke={stitchInk}
              strokeWidth={design.construction.doubleStitchSeam ? 0.85 : 0.65}
              strokeDasharray="2.2,1.5"
              strokeOpacity={0.78}
            >
              <path d={view.outseamStitchLeft} />
              <path d={view.outseamStitchRight} />
              <path d={view.inseamStitchLeft} />
              <path d={view.inseamStitchRight} />
              {design.construction.doubleStitchSeam && (
                <>
                  <path d={view.outseamStitchLeft} transform="translate(2.0, 0)" />
                  <path d={view.outseamStitchRight} transform="translate(-2.0, 0)" />
                </>
              )}
            </g>
          )}

          {/* Delicate anatomical crotch whiskers & knee articulation ticks */}
          <g fill="none" stroke={strokeInk} strokeWidth={0.65} strokeOpacity={0.34} strokeLinecap="round">
            {view.crotchWhiskerPaths.map((d, idx) => (
              <path key={`w-${idx}`} d={d} />
            ))}
            {view.kneeTickPaths.map((d, idx) => (
              <path key={`k-${idx}`} d={d} />
            ))}
          </g>

          {/* Back Yoke */}
          {!isFront && design.construction.backYokeStyle !== 'none' && (
            <g>
              <path d={view.yokePath} fill="none" stroke={strokeInk} strokeWidth={1.05} />
              {design.construction.topstitchVisible && (
                <path
                  d={view.yokeStitchPath}
                  fill="none"
                  stroke={stitchInk}
                  strokeWidth={0.75}
                  strokeDasharray="2.0,1.4"
                />
              )}
            </g>
          )}

          {/* Center seam & Front J-Fly */}
          <path d={view.centerSeamPath} fill="none" stroke={strokeInk} strokeWidth={1.05} />
          {isFront && (
            <g>
              <path
                d={view.flyCurvePath}
                fill="none"
                stroke={design.construction.topstitchVisible ? stitchInk : strokeInk}
                strokeWidth={0.85}
                strokeDasharray={design.construction.flyStyle === 'concealed' ? '2,3' : '2.2,1.4'}
              />
              {design.construction.showZipperTeeth && (
                <path
                  d={view.centerSeamPath}
                  stroke={hardwareColor}
                  strokeWidth={2.0}
                  strokeDasharray="1.3,1.4"
                />
              )}
            </g>
          )}

          {/* Integrated Waistband */}
          {design.construction.waistbandEnabled && (
            <g>
              <path
                d={view.waistbandPath}
                fill={technicalMode ? '#FAFAFA' : `url(#${patternPrefix}-fabric-fill)`}
                stroke={strokeInk}
                strokeWidth={1.05}
              />
              {design.construction.topstitchVisible && (
                <path
                  d={view.waistbandStitchPath}
                  fill="none"
                  stroke={stitchInk}
                  strokeWidth={0.75}
                  strokeDasharray="2.2,1.4"
                />
              )}
            </g>
          )}

          {/* Hem topstitching & ankle darts on utility/tapered/cargo */}
          <g>
            <path
              d={view.hemLeftPath}
              fill="none"
              stroke={design.construction.hemStyle === 'cuffed' ? strokeInk : stitchInk}
              strokeWidth={design.construction.hemStyle === 'cuffed' ? 1.25 : 0.85}
              strokeDasharray={design.construction.hemStyle === 'cuffed' ? undefined : '2.2,1.4'}
            />
            <path
              d={view.hemRightPath}
              fill="none"
              stroke={design.construction.hemStyle === 'cuffed' ? strokeInk : stitchInk}
              strokeWidth={design.construction.hemStyle === 'cuffed' ? 1.25 : 0.85}
              strokeDasharray={design.construction.hemStyle === 'cuffed' ? undefined : '2.2,1.4'}
            />
            {(hasCargo || design.cutCode === 'cargo' || design.cutCode === 'tapered' || design.cutCode === 'barrel') &&
              view.hemDartPaths.map((d, idx) => (
                <path
                  key={`hd-${idx}`}
                  d={d}
                  fill="none"
                  stroke={strokeInk}
                  strokeWidth={0.75}
                  strokeDasharray="1.8,1.4"
                  strokeOpacity={0.55}
                />
              ))}
          </g>

          {/* Pockets */}
          {pockets.map((pkt) => renderPocket(pkt, view))}

          {/* Back Label */}
          {!isFront && design.construction.backLabelEnabled && (
            <g
              transform={`translate(${view.centerX + lm.halfWaist * 0.44 * SVG_PX_PER_CM}, ${
                SVG_TOP_OFFSET + (lm.waistTopEdge + 0.8) * SVG_PX_PER_CM
              })`}
            >
              <rect
                x={-14}
                y={0}
                width={28}
                height={13}
                rx={1.5}
                fill={technicalMode ? '#FFFFFF' : '#7D5838'}
                stroke={strokeInk}
                strokeWidth={0.75}
              />
              <text
                x={0}
                y={8.8}
                textAnchor="middle"
                style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '5.2px', fontWeight: 600 }}
                fill={technicalMode ? '#141413' : '#FAF5EB'}
              >
                P.STUDIO
              </text>
            </g>
          )}

          {/* Belt Loops */}
          {design.construction.beltLoopsCount > 0 &&
            view.beltLoopAnchors.slice(0, design.construction.beltLoopsCount).map((anchor, i) => (
              <g key={i}>
                <rect
                  x={anchor.x - 2.9}
                  y={anchor.y - 1}
                  width={5.8}
                  height={anchor.height}
                  rx={0.7}
                  fill={technicalMode ? '#FFFFFF' : `url(#${patternPrefix}-fabric-fill)`}
                  stroke={strokeInk}
                  strokeWidth={0.85}
                />
                {design.construction.topstitchVisible && (
                  <line
                    x1={anchor.x}
                    y1={anchor.y + 1}
                    x2={anchor.x}
                    y2={anchor.y + anchor.height - 2}
                    stroke={stitchInk}
                    strokeWidth={0.6}
                    strokeDasharray="1.6,1.3"
                  />
                )}
              </g>
            ))}

          {/* Front Button & Hook */}
          {isFront && (
            <g
              transform={`translate(${view.centerX}, ${
                SVG_TOP_OFFSET + (lm.waistTopCenter + lm.waistBottom) * 0.5 * SVG_PX_PER_CM
              })`}
            >
              {design.construction.hookClosure && (
                <rect
                  x={-11}
                  y={-2}
                  width={8}
                  height={4}
                  rx={1}
                  fill={hardwareColor}
                  stroke={strokeInk}
                  strokeWidth={0.55}
                />
              )}
              <circle
                cx={-4.5}
                cy={0}
                r={4.7}
                fill={design.construction.buttonStyle === 'horn' ? '#4A392B' : hardwareColor}
                stroke={strokeInk}
                strokeWidth={0.85}
              />
              <circle
                cx={-4.5}
                cy={0}
                r={1.9}
                fill="none"
                stroke={strokeInk}
                strokeWidth={0.45}
                strokeOpacity={0.5}
              />
            </g>
          )}
        </g>

        {/* Crisp outer garment contour */}
        <path
          d={view.silhouettePath}
          fill="none"
          stroke={strokeInk}
          strokeWidth={1.55}
          strokeLinejoin="round"
        />

        {/* Interactive CTM-Stabilized Vector Control Nodes (clean handles, tooltip on hover/drag only) */}
        {interactive && vectorEditMode && isFront && (
          <g>
            {view.vectorNodes.map((node) => {
              const isActive = draggingNode?.nodeId === node.id;
              const isHovered = hoveredNodeId === node.id;
              const showBadge = isActive || isHovered;

              return (
                <g key={node.id}>
                  {/* Horizontal alignment CAD guideline when hovering or dragging this node */}
                  {showBadge && node.mirrorX !== undefined && (
                    <line
                      x1={node.mirrorX}
                      y1={node.y}
                      x2={node.x}
                      y2={node.y}
                      stroke="#1E3A5F"
                      strokeWidth={0.8}
                      strokeDasharray="3,2.5"
                      strokeOpacity={0.55}
                      pointerEvents="none"
                    />
                  )}

                  {/* Symmetric mirror anchor dot on left edge */}
                  {node.mirrorX !== undefined && (
                    <circle
                      cx={node.mirrorX}
                      cy={node.y}
                      r={isActive ? 3.5 : 2.6}
                      fill="#FFFFFF"
                      stroke="#1E3A5F"
                      strokeWidth={1.0}
                      strokeOpacity={isActive ? 0.9 : 0.45}
                      pointerEvents="none"
                    />
                  )}

                  {/* Draggable vector anchor point */}
                  <g
                    transform={`translate(${node.x}, ${node.y})`}
                    className={
                      node.axis === 'x'
                        ? 'cursor-ew-resize'
                        : node.axis === 'y'
                          ? 'cursor-ns-resize'
                          : 'cursor-move'
                    }
                    onPointerEnter={() => setHoveredNodeId(node.id)}
                    onPointerLeave={() =>
                      setHoveredNodeId((prev) => (prev === node.id ? null : prev))
                    }
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      const startSvg = clientToSvgPoint(e.clientX, e.clientY);
                      setDraggingNode({
                        nodeId: node.id,
                        label: node.label,
                        startSvgX: startSvg.x,
                        startSvgY: startSvg.y,
                        origMeasurements: { ...design.measurements },
                        baselineDesign: design,
                      });
                    }}
                  >
                    {/* Generous invisible hit target for easy grabbing */}
                    <circle r={12} fill="transparent" />

                    <circle
                      r={isActive ? 6.2 : isHovered ? 5.2 : 4.2}
                      fill={isActive ? '#B87D32' : '#1E3A5F'}
                      stroke="#FFFFFF"
                      strokeWidth={1.4}
                    />
                    <circle r={1.5} fill="#FFFFFF" pointerEvents="none" />

                    {showBadge && (
                      <g transform="translate(11, 3)" pointerEvents="none">
                        <rect
                          x={-3}
                          y={-11}
                          width={node.id === 'hem' ? 148 : 114}
                          height={15}
                          rx={3}
                          fill="#141413"
                          fillOpacity={0.9}
                        />
                        <text
                          x={3}
                          y={0}
                          className="fill-white text-[8.5px]"
                          style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          {getNodeReadout(node.id)}
                        </text>
                      </g>
                    )}
                  </g>
                </g>
              );
            })}
          </g>
        )}

        {/* Dimension Callout Guides */}
        {showGuides && (
          <g style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '8.5px' }} className="fill-[#1E3A5F]">
            <line
              x1={view.centerX - lm.halfWaist * SVG_PX_PER_CM}
              y1={32}
              x2={view.centerX + lm.halfWaist * SVG_PX_PER_CM}
              y2={32}
              stroke="#1E3A5F"
              strokeWidth={0.8}
              strokeDasharray="3,2"
            />
            <text x={view.centerX} y={29} textAnchor="middle">
              Cintura {design.measurements.waistCircumference.toFixed(1)} cm
            </text>
            <line
              x1={view.centerX + lm.hemInner * SVG_PX_PER_CM}
              y1={SVG_TOP_OFFSET + lm.hem * SVG_PX_PER_CM + 12}
              x2={view.centerX + lm.hemOuter * SVG_PX_PER_CM}
              y2={SVG_TOP_OFFSET + lm.hem * SVG_PX_PER_CM + 12}
              stroke="#1E3A5F"
              strokeWidth={0.8}
            />
            <text
              x={view.centerX + ((lm.hemInner + lm.hemOuter) / 2) * SVG_PX_PER_CM}
              y={SVG_TOP_OFFSET + lm.hem * SVG_PX_PER_CM + 24}
              textAnchor="middle"
            >
              Bajo {design.measurements.hemWidth.toFixed(1)} cm
            </text>
          </g>
        )}
      </g>
    );
  };

  const renderSideProfileView = (sp: SideProfileGeometry) => {
    const clipId = `${svgId}-clip-side`;
    return (
      <g key="side-profile">
        <defs>
          <clipPath id={clipId}>
            <path d={sp.silhouettePath} />
          </clipPath>
        </defs>

        <text
          x={sp.centerX}
          y={20}
          textAnchor="middle"
          className="fill-[#52524E] text-[10.5px] font-medium tracking-[0.14em] uppercase"
          style={{ fontFamily: 'JetBrains Mono, monospace' }}
        >
          Vista Lateral
        </text>

        <g clipPath={`url(#${clipId})`}>
          <path d={sp.silhouettePath} fill={`url(#${patternPrefix}-fabric-fill)`} />
          {!technicalMode && <path d={sp.silhouettePath} fill={`url(#${patternPrefix}-leg-shading)`} />}

          <path d={sp.sideSeamPath} fill="none" stroke={strokeInk} strokeWidth={0.9} />
          {design.construction.topstitchVisible && (
            <path
              d={sp.sideSeamStitchPath}
              fill="none"
              stroke={stitchInk}
              strokeWidth={0.7}
              strokeDasharray="2.2,1.4"
            />
          )}
          <path d={sp.yokePath} fill="none" stroke={strokeInk} strokeWidth={0.95} />
          <path d={sp.pocketFrontPath} fill="none" stroke={strokeInk} strokeWidth={0.95} />
          <path
            d={sp.pocketBackPath}
            fill={technicalMode ? '#FFFFFF' : `url(#${patternPrefix}-fabric-fill)`}
            stroke={strokeInk}
            strokeWidth={0.9}
          />
          {(design.cutCode === 'cargo' ||
            design.elements.some((el) => el.category === 'pocket' && el.type.includes('cargo') && el.isVisible)) && (
            <g>
              <path d={sp.thighCutPath} fill="none" stroke={strokeInk} strokeWidth={0.85} />
              <path
                d={sp.cargoPocketPath}
                fill={technicalMode ? '#FFFFFF' : `url(#${patternPrefix}-fabric-fill)`}
                stroke={strokeInk}
                strokeWidth={0.95}
              />
              <path
                d={sp.cargoZipPath}
                fill="none"
                stroke={hardwareColor}
                strokeWidth={1.8}
                strokeDasharray="1.3,1.2"
              />
            </g>
          )}

          {design.construction.waistbandEnabled && (
            <g>
              <path
                d={sp.waistbandPath}
                fill={technicalMode ? '#FAFAFA' : `url(#${patternPrefix}-fabric-fill)`}
                stroke={strokeInk}
                strokeWidth={1.0}
              />
              <path
                d={sp.waistbandStitchPath}
                fill="none"
                stroke={stitchInk}
                strokeWidth={0.75}
                strokeDasharray="2.0,1.4"
              />
            </g>
          )}
          <path d={sp.hemPath} fill="none" stroke={stitchInk} strokeWidth={0.85} strokeDasharray="2.2,1.4" />
          <path d={sp.hemDartPath} fill="none" stroke={strokeInk} strokeWidth={0.75} strokeDasharray="1.8,1.4" />

          {design.construction.beltLoopsCount > 0 &&
            sp.beltLoopAnchors.map((a, idx) => (
              <rect
                key={idx}
                x={a.x - 2.9}
                y={a.y}
                width={5.8}
                height={a.height}
                rx={0.7}
                fill={technicalMode ? '#FFFFFF' : `url(#${patternPrefix}-fabric-fill)`}
                stroke={strokeInk}
                strokeWidth={0.85}
              />
            ))}
        </g>

        <path
          d={sp.silhouettePath}
          fill="none"
          stroke={strokeInk}
          strokeWidth={1.55}
          strokeLinejoin="round"
        />
      </g>
    );
  };

  return (
    <svg
      ref={svgRef}
      id={svgId}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${zoomedX.toFixed(2)} ${zoomedY.toFixed(2)} ${zoomedW.toFixed(2)} ${zoomedH.toFixed(2)}`}
      className="w-full h-full select-none touch-none"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onPointerDown={(e) => {
        if (!interactive) return;
        onSelectElement?.(null);
        setPanning({
          startClientX: e.clientX,
          startClientY: e.clientY,
          origPanX: pan.x,
          origPanY: pan.y,
        });
      }}
      onWheel={(e) => {
        if (!interactive || !onZoomChange) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.08 : 0.92;
        onZoomChange(Number(Math.max(0.6, Math.min(2.4, zoom * factor)).toFixed(2)));
      }}
    >
      <FabricPatternDefs
        fabric={design.fabric}
        technicalMode={technicalMode}
        prefix={patternPrefix}
      />

      {interactive && !technicalMode && (
        <g opacity={0.14}>
          <defs>
            <pattern id={`${svgId}-grid`} width="25" height="25" patternUnits="userSpaceOnUse">
              <path d="M 25 0 L 0 0 0 25" fill="none" stroke="#C8C4BA" strokeWidth="0.55" />
            </pattern>
          </defs>
          <rect
            x={zoomedX - 300}
            y={zoomedY - 300}
            width={zoomedW + 600}
            height={zoomedH + 600}
            fill={`url(#${svgId}-grid)`}
          />
        </g>
      )}

      {(displayView === 'both' || displayView === 'front' || displayView === 'three') &&
        renderGarmentView(geometry.front)}
      {displayView === 'three' && renderSideProfileView(geometry.sideProfile)}
      {(displayView === 'both' || displayView === 'back' || displayView === 'three') &&
        renderGarmentView(geometry.back)}
    </svg>
  );
};
