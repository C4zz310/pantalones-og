import React from 'react';
import type { FabricSettings } from '../../../types/designer';

interface FabricPatternDefsProps {
  fabric: FabricSettings;
  technicalMode?: boolean;
  prefix?: string;
}

export const FabricPatternDefs: React.FC<FabricPatternDefsProps> = ({
  fabric,
  technicalMode = false,
  prefix = 'ps',
}) => {
  const {
    materialCode,
    colorHex,
    weaveContrast,
    textureIntensity,
    textureDensity,
    visualThickness,
  } = fabric;

  const scale = 1 / Math.max(0.6, Math.min(1.6, textureDensity));
  // Subtle, natural garment micro-weave (keeps fabric color clean & legible)
  const strokeOpacity = Number((0.025 + weaveContrast * textureIntensity * 0.11).toFixed(3));
  const highlightOpacity = Number((0.015 + weaveContrast * textureIntensity * 0.065).toFixed(3));
  const strokeW = Number((0.45 * visualThickness).toFixed(2));

  return (
    <defs>
      {/* Natural soft cylindrical leg shading */}
      <linearGradient id={`${prefix}-leg-shading`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.065" />
        <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.035" />
        <stop offset="50%" stopColor="#000000" stopOpacity="0.0" />
        <stop offset="82%" stopColor="#FFFFFF" stopOpacity="0.035" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.07" />
      </linearGradient>

      {/* Soft top-to-bottom natural daylight falloff */}
      <linearGradient id={`${prefix}-vertical-sheen`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.035" />
        <stop offset="45%" stopColor="#000000" stopOpacity="0.0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.055" />
      </linearGradient>

      {technicalMode ? (
        <pattern id={`${prefix}-fabric-fill`} width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="#FFFFFF" />
        </pattern>
      ) : (
        <>
          {/* 1. DENIM: Fine 45-degree diagonal micro-twill */}
          {materialCode === 'denim' && (
            <pattern
              id={`${prefix}-fabric-fill`}
              width={7 * scale}
              height={7 * scale}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width={7 * scale} height={7 * scale} fill={colorHex} />
              <line
                x1="0"
                y1={1.8 * scale}
                x2={7 * scale}
                y2={1.8 * scale}
                stroke="#FFFFFF"
                strokeWidth={strokeW * 0.75}
                strokeOpacity={highlightOpacity}
              />
              <line
                x1="0"
                y1={4.6 * scale}
                x2={7 * scale}
                y2={4.6 * scale}
                stroke="#000000"
                strokeWidth={strokeW * 0.85}
                strokeOpacity={strokeOpacity}
              />
            </pattern>
          )}

          {/* 2. DRIL: Compact subtle 30-degree brushed twill */}
          {materialCode === 'dril' && (
            <pattern
              id={`${prefix}-fabric-fill`}
              width={6 * scale}
              height={6 * scale}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(30)"
            >
              <rect width={6 * scale} height={6 * scale} fill={colorHex} />
              <line
                x1="0"
                y1={2.8 * scale}
                x2={6 * scale}
                y2={2.8 * scale}
                stroke="#FFFFFF"
                strokeWidth={strokeW * 0.65}
                strokeOpacity={highlightOpacity * 0.75}
              />
              <line
                x1="0"
                y1={0.8 * scale}
                x2={6 * scale}
                y2={0.8 * scale}
                stroke="#000000"
                strokeWidth={strokeW * 0.65}
                strokeOpacity={strokeOpacity * 0.85}
              />
            </pattern>
          )}

          {/* 3. CANVAS: Fine balanced orthogonal basket weave */}
          {materialCode === 'canvas' && (
            <pattern
              id={`${prefix}-fabric-fill`}
              width={6 * scale}
              height={6 * scale}
              patternUnits="userSpaceOnUse"
            >
              <rect width={6 * scale} height={6 * scale} fill={colorHex} />
              <path
                d={`M 0 ${2 * scale} H ${6 * scale} M 0 ${5 * scale} H ${6 * scale}`}
                stroke="#000000"
                strokeWidth={strokeW * 0.75}
                strokeOpacity={strokeOpacity * 0.9}
              />
              <path
                d={`M ${2 * scale} 0 V ${6 * scale} M ${5 * scale} 0 V ${6 * scale}`}
                stroke="#FFFFFF"
                strokeWidth={strokeW * 0.65}
                strokeOpacity={highlightOpacity * 0.85}
              />
            </pattern>
          )}

          {/* 4. PANA: Subtle longitudinal vertical corduroy wales */}
          {materialCode === 'pana' && (
            <pattern
              id={`${prefix}-fabric-fill`}
              width={5.5 * scale}
              height={10 * scale}
              patternUnits="userSpaceOnUse"
            >
              <rect width={5.5 * scale} height={10 * scale} fill={colorHex} />
              <rect
                x="0"
                y="0"
                width={1.8 * scale}
                height={10 * scale}
                fill="#FFFFFF"
                fillOpacity={highlightOpacity * 0.95}
              />
              <rect
                x={2.7 * scale}
                y="0"
                width={1.5 * scale}
                height={10 * scale}
                fill="#000000"
                fillOpacity={strokeOpacity * 0.95}
              />
            </pattern>
          )}

          {/* 5. ALGODÓN: Ultra-smooth matte cotton finish */}
          {materialCode === 'algodon' && (
            <pattern
              id={`${prefix}-fabric-fill`}
              width={5 * scale}
              height={5 * scale}
              patternUnits="userSpaceOnUse"
            >
              <rect width={5 * scale} height={5 * scale} fill={colorHex} />
              <circle
                cx={1.5 * scale}
                cy={1.5 * scale}
                r={0.38 * visualThickness}
                fill="#000000"
                fillOpacity={strokeOpacity * 0.6}
              />
              <circle
                cx={4 * scale}
                cy={4 * scale}
                r={0.38 * visualThickness}
                fill="#FFFFFF"
                fillOpacity={highlightOpacity * 0.65}
              />
            </pattern>
          )}

          {/* 6. LINO: Soft organic slub fiber weave */}
          {materialCode === 'lino' && (
            <pattern
              id={`${prefix}-fabric-fill`}
              width={14 * scale}
              height={14 * scale}
              patternUnits="userSpaceOnUse"
            >
              <rect width={14 * scale} height={14 * scale} fill={colorHex} />
              <path
                d={`M 1 ${2.5 * scale} H ${8 * scale} M ${9 * scale} ${6 * scale} H ${13 * scale} M 2 ${10 * scale} H ${11 * scale}`}
                stroke="#000000"
                strokeWidth={strokeW * 0.7}
                strokeOpacity={strokeOpacity * 0.8}
                strokeLinecap="round"
              />
              <path
                d={`M ${3 * scale} 1 V ${7 * scale} M ${9 * scale} ${3 * scale} V ${12 * scale}`}
                stroke="#FFFFFF"
                strokeWidth={strokeW * 0.6}
                strokeOpacity={highlightOpacity * 0.9}
                strokeLinecap="round"
              />
            </pattern>
          )}

          {/* 7. GABARDINA: Fine steep 63-degree tailoring twill */}
          {materialCode === 'gabardina' && (
            <pattern
              id={`${prefix}-fabric-fill`}
              width={6 * scale}
              height={6 * scale}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(63)"
            >
              <rect width={6 * scale} height={6 * scale} fill={colorHex} />
              <line
                x1="0"
                y1={1.6 * scale}
                x2={6 * scale}
                y2={1.6 * scale}
                stroke="#FFFFFF"
                strokeWidth={strokeW * 0.6}
                strokeOpacity={highlightOpacity * 0.9}
              />
              <line
                x1="0"
                y1={4.4 * scale}
                x2={6 * scale}
                y2={4.4 * scale}
                stroke="#000000"
                strokeWidth={strokeW * 0.65}
                strokeOpacity={strokeOpacity * 0.8}
              />
            </pattern>
          )}

          {/* 8. SARGA: Soft herringbone / structured diagonal weave */}
          {materialCode === 'sarga' && (
            <pattern
              id={`${prefix}-fabric-fill`}
              width={9 * scale}
              height={9 * scale}
              patternUnits="userSpaceOnUse"
            >
              <rect width={9 * scale} height={9 * scale} fill={colorHex} />
              <path
                d={`M 0 ${4.5 * scale} L ${4.5 * scale} 0 L ${9 * scale} ${4.5 * scale} M 0 ${9 * scale} L ${4.5 * scale} ${4.5 * scale} L ${9 * scale} ${9 * scale}`}
                fill="none"
                stroke="#000000"
                strokeWidth={strokeW * 0.65}
                strokeOpacity={strokeOpacity * 0.75}
              />
              <path
                d={`M 0 ${6.8 * scale} L ${4.5 * scale} ${2.3 * scale} L ${9 * scale} ${6.8 * scale}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={strokeW * 0.5}
                strokeOpacity={highlightOpacity * 0.75}
              />
            </pattern>
          )}
        </>
      )}
    </defs>
  );
};
