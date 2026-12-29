/**
 * @file src/features/export/exportMediaFrame.ts
 * Helpers puros para garantizar que los encuadres CSS de GIFs/WebPs animados
 * (`position: absolute; width: XXX%; ...`) queden estrictamente contenidos y recortados
 * dentro de su marco al exportar en Ficha A, Ficha B y secciones personalizadas.
 */

const ABSOLUTE_POS_RE = /(?:^|;)\s*position\s*:\s*absolute\b/i;
const RIGHT_PROP_RE = /(?:^|;)\s*right\s*:/i;
const BOTTOM_PROP_RE = /(?:^|;)\s*bottom\s*:/i;
const MAX_W_PROP_RE = /(?:^|;)\s*max-width\s*:/i;
const MAX_H_PROP_RE = /(?:^|;)\s*max-height\s*:/i;

export interface ParsedAbsoluteCrop {
  widthPct: number;
  heightPct: number;
  leftPct: number;
  topPct: number;
  rotateDeg: number;
  scaleX: number;
  scaleY: number;
}

/**
 * Indica si una cadena de estilo inline corresponde a un encuadre absoluto de GIF/WebP animado.
 */
export function hasAbsoluteCropTransform(rawTransform: unknown): boolean {
  if (typeof rawTransform !== 'string') return false;
  return ABSOLUTE_POS_RE.test(rawTransform);
}

/**
 * Parsea un estilo inline de encuadre absoluto generado por `mediaCropper.js`
 * (`position:absolute; width:X%; height:Y%; left:L%; top:T%; transform:rotate(...) scaleX(...) scaleY(...);`).
 */
export function parseAbsoluteCropTransform(rawTransform: unknown): ParsedAbsoluteCrop | null {
  if (!hasAbsoluteCropTransform(rawTransform) || typeof rawTransform !== 'string') return null;
  const readPct = (prop: string, fallback: number): number => {
    const m = rawTransform.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*(-?\\d+(?:\\.\\d+)?)%`, 'i'));
    if (!m) return fallback;
    const n = Number(m[1]);
    return Number.isFinite(n) ? n : fallback;
  };
  const widthPct = readPct('width', 100);
  const heightPct = readPct('height', 100);
  if (!(widthPct > 0 && heightPct > 0)) return null;

  const leftPct = readPct('left', 0);
  const topPct = readPct('top', 0);

  const rotMatch = rawTransform.match(/rotate\(\s*(-?\d+(?:\.\d+)?)deg\s*\)/i);
  const sxMatch = rawTransform.match(/scaleX\(\s*(-?\d+(?:\.\d+)?)\s*\)/i);
  const syMatch = rawTransform.match(/scaleY\(\s*(-?\d+(?:\.\d+)?)\s*\)/i);

  const rotateDeg = rotMatch && Number.isFinite(Number(rotMatch[1])) ? Number(rotMatch[1]) : 0;
  const scaleX = sxMatch && Number.isFinite(Number(sxMatch[1])) ? Number(sxMatch[1]) : 1;
  const scaleY = syMatch && Number.isFinite(Number(syMatch[1])) ? Number(syMatch[1]) : 1;

  return { widthPct, heightPct, leftPct, topPct, rotateDeg, scaleX, scaleY };
}

/**
 * Normaliza el atributo `style` de un `<img>` dentro de un contenedor de exportación
 * (`position: relative; overflow: hidden;`).
 *
 * - Si el transform es un encuadre absoluto de GIF (`position: absolute; width: X%; ...`),
 *   se elimina cualquier `width:100%;height:auto;max-height:...` en conflicto y se garantizan
 *   `right:auto!important;bottom:auto!important;max-width:none!important;max-height:none!important;display:block;`.
 * - Si no hay encuadre absoluto, devuelve el estilo base estándar (más cualquier transform extra no absoluto).
 */
export function normalizeExportImgStyle(rawTransform: unknown, fallbackStyle: string): string {
  const clean = typeof rawTransform === 'string' ? rawTransform.trim() : '';
  if (!clean) return fallbackStyle;

  if (hasAbsoluteCropTransform(clean)) {
    const parts: string[] = [clean.replace(/;\s*$/, '')];
    if (!RIGHT_PROP_RE.test(clean)) parts.push('right:auto!important');
    if (!BOTTOM_PROP_RE.test(clean)) parts.push('bottom:auto!important');
    if (!MAX_W_PROP_RE.test(clean)) parts.push('max-width:none!important');
    if (!MAX_H_PROP_RE.test(clean)) parts.push('max-height:none!important');
    parts.push('display:block');
    return `${parts.join(';')};`;
  }

  const base = fallbackStyle.trim().replace(/;\s*$/, '');
  return base ? `${base};${clean}` : clean;
}

/**
 * Hornea en un `<canvas>` off-screen cada `<img>` con encuadre absoluto de GIF dentro del escenario
 * de exportación antes de la captura con `@zumer/snapdom`, eliminando cualquier posibilidad de
 * desbordamiento, error de medición porcentual o distorsión por rotación en `<foreignObject>`.
 */
export async function bakeAbsoluteCroppedImagesInStage(stageEl: HTMLElement, scaleFactor = 2): Promise<void> {
  if (typeof document === 'undefined' || !stageEl) return;
  const imgs = Array.from(stageEl.querySelectorAll('img'));
  const dpr = Math.max(1, Math.min(3, Number(scaleFactor) || 2));
  const pendingDecodes: Promise<void>[] = [];

  for (const img of imgs) {
    const rawStyle = img.getAttribute('style') || '';
    const parsed = parseAbsoluteCropTransform(rawStyle);
    if (!parsed) continue;
    if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) continue;

    const frameEl = img.parentElement;
    if (!frameEl) continue;

    const frameRect = frameEl.getBoundingClientRect();
    const boxW = Math.round(frameRect.width);
    const boxH = Math.round(frameRect.height);
    if (boxW < 2 || boxH < 2) continue;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(2, Math.round(boxW * dpr));
      canvas.height = Math.max(2, Math.round(boxH * dpr));
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.save();
      ctx.scale(dpr, dpr);

      const drawW = (parsed.widthPct / 100) * boxW;
      const drawH = (parsed.heightPct / 100) * boxH;
      const drawX = (parsed.leftPct / 100) * boxW;
      const drawY = (parsed.topPct / 100) * boxH;

      const cx = drawX + drawW / 2;
      const cy = drawY + drawH / 2;
      ctx.translate(cx, cy);
      if (parsed.rotateDeg) {
        ctx.rotate((parsed.rotateDeg * Math.PI) / 180);
      }
      ctx.scale(parsed.scaleX, parsed.scaleY);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const bakedUrl = canvas.toDataURL('image/png');
      canvas.width = 0;
      canvas.height = 0;

      if (bakedUrl && bakedUrl.startsWith('data:image/png')) {
        img.src = bakedUrl;
        img.setAttribute('style', 'width:100%;height:100%;object-fit:fill;display:block;');
        if (typeof img.decode === 'function') {
          pendingDecodes.push(img.decode().catch(() => {}));
        }
      }
    } catch {
      // Si la imagen externa no permite canvas (CORS tainted), mantener la contención CSS ya saneada.
    }
  }

  if (pendingDecodes.length > 0) {
    await Promise.all(pendingDecodes);
  }
}
