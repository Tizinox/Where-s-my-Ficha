/**
 * @file src/features/settings/headerLayoutMath.ts
 * Geometría pura para:
 *  1) Mantener el bloque de logo/título estrictamente dentro de la cabecera.
 *  2) Calcular la relación de aspecto real de la portada de cabecera para encuadre 1:1.
 */

export type HeroAlignX = 'left' | 'center' | 'right';
export type HeroAlignY = 'top' | 'center' | 'bottom';

export interface HeroBoundsInput {
  alignX: HeroAlignX;
  alignY: HeroAlignY;
  offsetX: number;
  offsetY: number;
  stageWidth: number;
  stageHeight: number;
  brandWidth: number;
  brandHeight: number;
  padX?: number;
  padY?: number;
  anchorEdgeX?: number;
  anchorEdgeY?: number;
  snapThreshold?: number;
}

export interface HeroBoundsResult {
  offsetX: number;
  offsetY: number;
  minOX: number;
  maxOX: number;
  minOY: number;
  maxOY: number;
  isCenteredX: boolean;
  isCenteredY: boolean;
}

function clamp(val: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.max(min, Math.min(max, val));
}

function snapValue(val: number, targets: number[], min: number, max: number, threshold: number): number {
  if (threshold <= 0) return val;
  for (const target of targets) {
    if (target >= min && target <= max && Math.abs(val - target) <= threshold) {
      return target;
    }
  }
  return val;
}

/**
 * Calcula los offsets (X, Y) permitidos para que el bloque de marca (emblema + título)
 * permanezca 100 % dentro del área visible de la cabecera, sin importar anclaje,
 * tamaño del emblema/título, altura de portada o ancho de ventana.
 */
export function computeClampedHeroOffset(input: HeroBoundsInput): HeroBoundsResult {
  const {
    alignX = 'left',
    alignY = 'bottom',
    offsetX = 0,
    offsetY = 0,
    stageWidth,
    stageHeight,
    brandWidth,
    brandHeight,
    padX = 12,
    padY = 8,
    anchorEdgeX = 22,
    anchorEdgeY = 18,
    snapThreshold = 6,
  } = input;

  const sw = Math.max(1, Number(stageWidth) || 0);
  const sh = Math.max(1, Number(stageHeight) || 0);
  const bw = Math.max(0, Number(brandWidth) || 0);
  const bh = Math.max(0, Number(brandHeight) || 0);

  // Posición base (offset = 0) del borde superior-izquierdo del bloque en el escenario
  const baseX =
    alignX === 'center'
      ? (sw - bw) / 2
      : alignX === 'right'
        ? sw - anchorEdgeX - bw
        : anchorEdgeX;

  const baseY =
    alignY === 'center'
      ? (sh - bh) / 2
      : alignY === 'bottom'
        ? sh - anchorEdgeY - bh
        : anchorEdgeY;

  // Rango permitido en X: mantener [baseX + ox, baseX + ox + bw] dentro de [padX, sw - padX]
  let minOX: number;
  let maxOX: number;
  if (bw >= sw - padX * 2) {
    const centeredOX = (sw - bw) / 2 - baseX;
    minOX = centeredOX;
    maxOX = centeredOX;
  } else {
    minOX = padX - baseX;
    maxOX = sw - padX - bw - baseX;
  }

  // Rango permitido en Y: mantener [baseY + oy, baseY + oy + bh] dentro de [padY, sh - padY]
  let minOY: number;
  let maxOY: number;
  if (bh >= sh - padY * 2) {
    const centeredOY = (sh - bh) / 2 - baseY;
    minOY = centeredOY;
    maxOY = centeredOY;
  } else {
    minOY = padY - baseY;
    maxOY = sh - padY - bh - baseY;
  }

  const centerOX = (sw - bw) / 2 - baseX;
  const centerOY = (sh - bh) / 2 - baseY;

  let clampedX = clamp(Number(offsetX) || 0, minOX, maxOX);
  let clampedY = clamp(Number(offsetY) || 0, minOY, maxOY);

  clampedX = snapValue(clampedX, [centerOX, 0], minOX, maxOX, snapThreshold);
  clampedY = snapValue(clampedY, [centerOY, 0], minOY, maxOY, snapThreshold);

  const finalX = Math.round(clamp(clampedX, minOX, maxOX));
  const finalY = Math.round(clamp(clampedY, minOY, maxOY));

  const isCenteredX = Math.abs(finalX - centerOX) <= 2;
  const isCenteredY = Math.abs(finalY - centerOY) <= 2;

  return {
    offsetX: finalX,
    offsetY: finalY,
    minOX: Math.round(minOX),
    maxOX: Math.round(maxOX),
    minOY: Math.round(minOY),
    maxOY: Math.round(maxOY),
    isCenteredX,
    isCenteredY,
  };
}

export interface WikiCoverAspectInput {
  stageWidth?: number;
  stageHeight?: number;
  heroHeight?: number;
  viewportWidth?: number;
}

export interface WikiCoverAspectResult {
  ratio: number;
  width: number;
  height: number;
  label: string;
}

/**
 * Calcula la relación de aspecto real de la cabecera visible para que el recorte
 * de portada en el Cropper coincida 1:1 con lo que se renderiza en el banner.
 */
export function computeWikiCoverTargetAspect(input: WikiCoverAspectInput): WikiCoverAspectResult {
  const sw = Number(input.stageWidth) || 0;
  const sh = Number(input.stageHeight) || 0;

  let width: number;
  let height: number;

  if (sw >= 240 && sh >= 60) {
    const minHeroH = Math.max(104, Math.min(360, Number(input.heroHeight) || 136));
    width = Math.round(sw);
    // Si aún no hay portada aplicada, el banner mide ~88px antes de activar minHeight: wikiHeroHeight
    height = Math.round(Math.max(sh, minHeroH));
  } else {
    const vw = Number(input.viewportWidth) || 1280;
    width = Math.round(Math.max(720, Math.min(1440, vw - 96)));
    height = Math.round(Math.max(104, Math.min(360, Number(input.heroHeight) || 136)));
  }

  const rawRatio = width / Math.max(1, height);
  const ratio = Math.max(1.8, Math.min(16, rawRatio));

  return {
    ratio: Number(ratio.toFixed(4)),
    width,
    height,
    label: `${width} × ${height} px`,
  };
}
