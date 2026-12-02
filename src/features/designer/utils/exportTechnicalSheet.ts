import { jsPDF } from 'jspdf';
import type { TrouserDesignState } from '../../../types/designer';
import { CUT_DEFINITIONS, MATERIAL_DEFINITIONS } from '../data/patternsAndSizes';

function cloneCleanSvg(svgElement: SVGSVGElement): string {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  // Remove interactive grid background rectangle if present so exported SVG stays clean
  const rects = clone.querySelectorAll('rect[fill*="grid"]');
  rects.forEach((r) => r.remove());
  return new XMLSerializer().serializeToString(clone);
}

export function exportEditableSvg(svgElement: SVGSVGElement, fileNameBase: string): void {
  const svgString = cloneCleanSvg(svgElement);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileNameBase}.svg`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function svgToPngDataUrl(svgElement: SVGSVGElement, width = 2000, height = 1400): Promise<string> {
  const svgString = cloneCleanSvg(svgElement);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo inicializar el contexto 2D para PNG'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png', 1.0));
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export async function exportHighResPng(
  svgElement: SVGSVGElement,
  fileNameBase: string,
): Promise<void> {
  const dataUrl = await svgToPngDataUrl(svgElement, 2200, 1500);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${fileNameBase}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function exportTechnicalSheetPdf(
  design: TrouserDesignState,
  svgElement: SVGSVGElement,
  options: { technicalMonochrome: boolean },
): Promise<void> {
  const cut = CUT_DEFINITIONS[design.cutCode];
  const mat = MATERIAL_DEFINITIONS[design.fabric.materialCode];
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Header
  pdf.setFillColor(20, 20, 19);
  pdf.rect(0, 0, 210, 24, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text('PANTALONES STUDIO — FICHA TÉCNICA DE CONFECCIÓN', 14, 11);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text(
    `Diseño: ${design.name}   |   Modo: ${options.technicalMonochrome ? 'Líneas de Confección (Sin Color)' : 'Acabado Completo'}`,
    14,
    18,
  );

  // Meta grid
  pdf.setTextColor(20, 20, 19);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.text('1. Especificaciones Generales', 14, 34);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text(`Corte: ${cut.name}`, 14, 41);
  pdf.text(`Talla Base: ${design.sizeCode}${design.isCustomMeasurements ? ' (Personalizada)' : ''}`, 70, 41);
  pdf.text(`Material: ${mat.name} (${mat.weightGsm} gsm)`, 130, 41);
  pdf.text(`Color Base: ${design.fabric.colorHex}`, 14, 47);
  pdf.text(`Hilo / Pespunte: ${design.fabric.stitchColor}`, 70, 47);
  pdf.text(`Precio Estimado: $${design.estimatedPriceCop.toLocaleString('es-CO')} COP`, 130, 47);

  // Embedded Front & Back Drawing
  const pngUrl = await svgToPngDataUrl(svgElement, 1860, 1280);
  pdf.setDrawColor(210, 210, 205);
  pdf.rect(14, 52, 182, 112);
  pdf.addImage(pngUrl, 'PNG', 16, 54, 178, 108);

  // Measurements Table
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.text('2. Tabla de Medidas Terminadas (cm)', 14, 173);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);

  const m = design.measurements;
  const measRows = [
    ['Contorno cintura', `${m.waistCircumference} cm`, 'Largo total', `${m.totalLength} cm`, 'Ancho rodilla', `${m.kneeWidth} cm`],
    ['Contorno cadera', `${m.hipCircumference} cm`, 'Entrepierna', `${m.inseamLength} cm`, 'Ancho bajo', `${m.hemWidth} cm`],
    ['Tiro delantero', `${m.frontRise} cm`, 'Altura cintura', `${m.waistHeight} cm`, 'Posición rodilla', `${m.kneePosition} cm`],
    ['Tiro trasero', `${m.backRise} cm`, 'Ancho muslo', `${m.thighWidth} cm`, 'Altura cadera', `${m.hipHeight} cm`],
  ];

  let y = 180;
  for (const row of measRows) {
    pdf.setFont('helvetica', 'bold');
    pdf.text(row[0], 14, y);
    pdf.text(row[2], 76, y);
    pdf.text(row[4], 138, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(row[1], 48, y);
    pdf.text(row[3], 110, y);
    pdf.text(row[5], 172, y);
    y += 6.5;
  }

  // Construction details + pockets list
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.text('3. Detalles de Confección y Bolsillos', 14, 212);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);

  const c = design.construction;
  const detailLines = [
    `Pretina: ${c.waistbandEnabled ? 'Integrada' : 'Omitida'}   |   Trabillas: ${c.beltLoopsCount}   |   Botón: ${c.buttonStyle}   |   Bragueta: ${c.flyStyle}`,
    `Canesú trasero: ${c.backYokeStyle}   |   Pinzas frontales: ${c.frontPleatsCount}   |   Dobladillo: ${c.hemStyle} (${c.hemHeightCm} cm)`,
    `Remaches: ${c.rivetsEnabled ? 'Sí' : 'No'}   |   Costura doble: ${c.doubleStitchSeam ? 'Sí' : 'No'}   |   Refuerzo rodilla: ${c.kneeReinforcement ? 'Sí' : 'No'}   |   Etiqueta trasera: ${c.backLabelEnabled ? 'Sí' : 'No'}`,
  ];

  let dy = 219;
  for (const line of detailLines) {
    pdf.text(line, 14, dy);
    dy += 6;
  }

  const pockets = design.elements.filter((el) => el.category === 'pocket' && el.isVisible);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`Bolsillos activos (${pockets.length}):`, 14, dy + 2);
  pdf.setFont('helvetica', 'normal');
  dy += 8;
  for (const pkt of pockets.slice(0, 8)) {
    pdf.text(
      `• ${pkt.label} [${pkt.viewSide === 'front' ? 'Frente' : 'Espalda'}] — Tipo: ${pkt.type}, ${pkt.widthCm}x${pkt.heightCm} cm, Tapa: ${pkt.hasFlap ? pkt.flapShape : 'No'}, Costura: ${pkt.stitchStyle}`,
      16,
      dy,
    );
    dy += 5.5;
  }

  const suffix = options.technicalMonochrome ? 'ficha-tecnica-lineas' : 'ficha-tecnica';
  pdf.save(`${design.name.toLowerCase().replace(/\s+/g, '-')}-${suffix}.pdf`);
}
