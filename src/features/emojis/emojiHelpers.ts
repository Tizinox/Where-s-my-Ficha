/**
 * @file src/features/emojis/emojiHelpers.ts
 * Utilidades puras y testeables para el sistema de Emojis Personalizados:
 * - Calibración de tamaños inline y escala por emoji.
 * - Sanitización de encuadres CSS para GIFs/WebPs animados.
 * - Construcción unificada de HTML y nodos DOM para texto enriquecido y exportación.
 * - Auto-recorte de márgenes transparentes en canvas (imágenes estáticas).
 * - Escaneo de uso y propagación segura de renombrado `:shortcode:` en todas las fichas.
 */

import { escapeHtml, sanitizeImageUrl } from '@core/security/sanitize.ts';

export type EmojiDisplaySizeKey = 'compact' | 'normal' | 'large';

export interface CustomEmojiLike {
  id?: string;
  shortcode: string;
  name?: string;
  url: string;
  sourceUrl?: string;
  category?: string;
  isAnimated?: boolean;
  scale?: number;
  cropTransform?: string;
  sizeBytes?: number;
}

export const EMOJI_DISPLAY_SIZE_MAP: Record<EmojiDisplaySizeKey, string> = {
  compact: '1.1em',
  normal: '1.28em',
  large: '1.48em',
};

export const EMOJI_SCALE_PRESETS = [
  { value: 0.85, label: '0.85×' },
  { value: 1, label: '1×' },
  { value: 1.2, label: '1.2×' },
] as const;

export const EMOJI_SHORTCODE_RE = /:([a-zA-Z0-9_ñÑ-]{2,32}):/g;

const ALLOWED_CROP_PROPS = new Set([
  'position',
  'width',
  'height',
  'left',
  'top',
  'right',
  'bottom',
  'max-width',
  'max-height',
  'transform',
  'transform-origin',
  'pointer-events',
  'user-select',
  '-webkit-user-drag',
  'user-drag',
]);

const UNSAFE_CSS_VALUE_RE = /url\s*\(|expression\s*\(|@import|javascript:|["<>`\\]/i;
const SKIP_OBJECT_KEYS = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'avatar',
  'banner',
  'icon',
  'url',
  'src',
  'image',
  'imageUrl',
  'coverUrl',
  'sourceUrl',
  'cropTransform',
  'avatarTransform',
  'bannerTransform',
  'iconTransform',
  'bgImage',
  'bgTransform',
]);

/**
 * Resuelve el valor CSS `em` calibrado para el tamaño global de emojis inline.
 */
export function getEmojiDisplaySizeCss(size: unknown): string {
  if (size === 'compact' || size === 'normal' || size === 'large') {
    return EMOJI_DISPLAY_SIZE_MAP[size];
  }
  return EMOJI_DISPLAY_SIZE_MAP.normal;
}

/**
 * Normaliza el multiplicador individual de escala de un emoji (rango seguro 0.7..1.4).
 */
export function normalizeEmojiScale(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.round(Math.max(0.7, Math.min(1.4, n)) * 100) / 100;
}

/**
 * Valida y sanitiza un encuadre CSS absoluto de GIF/WebP animado generado por `mediaCropper.js`.
 * Devuelve cadena vacía si no es un encuadre absoluto válido o si contiene tokens inseguros.
 */
export function sanitizeEmojiCropTransform(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || UNSAFE_CSS_VALUE_RE.test(trimmed)) return '';
  if (!/(?:^|;)\s*position\s*:\s*absolute\b/i.test(trimmed)) return '';

  const safeDecls: string[] = [];
  const decls = trimmed.split(';');
  for (const part of decls) {
    const clean = part.trim();
    if (!clean) continue;
    const colonIdx = clean.indexOf(':');
    if (colonIdx <= 0) continue;
    const prop = clean.slice(0, colonIdx).trim().toLowerCase();
    const val = clean.slice(colonIdx + 1).trim();
    if (!ALLOWED_CROP_PROPS.has(prop) || !val || UNSAFE_CSS_VALUE_RE.test(val)) continue;
    safeDecls.push(`${prop}:${val}`);
  }

  if (!safeDecls.some((d) => d.startsWith('position:absolute'))) return '';
  if (!safeDecls.some((d) => d.startsWith('right:'))) safeDecls.push('right:auto!important');
  if (!safeDecls.some((d) => d.startsWith('bottom:'))) safeDecls.push('bottom:auto!important');
  if (!safeDecls.some((d) => d.startsWith('max-width:'))) safeDecls.push('max-width:none!important');
  if (!safeDecls.some((d) => d.startsWith('max-height:'))) safeDecls.push('max-height:none!important');
  return `${safeDecls.join(';')};`;
}

/**
 * Indica si un emoji cuenta con un encuadre CSS absoluto activo (ej. GIF animado encuadrado 1:1).
 */
export function hasEmojiCropTransform(emoji: Pick<CustomEmojiLike, 'cropTransform'> | null | undefined): boolean {
  return Boolean(emoji && sanitizeEmojiCropTransform(emoji.cropTransform));
}

/**
 * Construye el HTML seguro para renderizar un emoji personalizado inline
 * (tanto para imágenes normales como para GIFs animados con encuadre CSS recortado).
 */
export function buildInlineEmojiHtml(
  emoji: CustomEmojiLike | null | undefined,
  options: { eager?: boolean } = {}
): string {
  if (!emoji || !emoji.url || !emoji.shortcode) return '';
  const safeUrl = sanitizeImageUrl(emoji.url);
  if (!safeUrl) return '';

  const safeCode = escapeHtml(emoji.shortcode);
  const scale = normalizeEmojiScale(emoji.scale);
  const scaleVar = scale !== 1 ? `--emoji-scale:${scale};` : '';
  const crop = sanitizeEmojiCropTransform(emoji.cropTransform);

  const loadingAttrs = options.eager ? 'loading="eager" decoding="sync"' : 'loading="lazy"';
  const crossOriginAttr =
    options.eager && /^https?:\/\//i.test(safeUrl) ? ' crossorigin="anonymous"' : '';

  if (crop) {
    const frameStyleAttr = scaleVar ? ` style="${scaleVar}"` : '';
    return `<span class="custom-inline-emoji-frame" contenteditable="false" data-shortcode="${safeCode}" title=":${safeCode}:"${frameStyleAttr}><img class="custom-inline-emoji-cropped" src="${escapeHtml(safeUrl)}" alt=":${safeCode}:" data-shortcode="${safeCode}" style="${escapeHtml(crop)}" ${loadingAttrs}${crossOriginAttr} /></span>`;
  }

  const styleAttr = scaleVar ? ` style="${scaleVar}"` : '';
  return `<img class="custom-inline-emoji" src="${escapeHtml(safeUrl)}" alt=":${safeCode}:" title=":${safeCode}:" data-shortcode="${safeCode}"${styleAttr} ${loadingAttrs}${crossOriginAttr} />`;
}

/**
 * Crea el nodo DOM equivalente a `buildInlineEmojiHtml` para inserción directa en editores contenteditable.
 */
export function createInlineEmojiElement(
  emoji: CustomEmojiLike | null | undefined
): HTMLElement | null {
  if (typeof document === 'undefined' || !emoji || !emoji.url || !emoji.shortcode) return null;
  const safeUrl = sanitizeImageUrl(emoji.url);
  if (!safeUrl) return null;

  const scale = normalizeEmojiScale(emoji.scale);
  const crop = sanitizeEmojiCropTransform(emoji.cropTransform);

  if (crop) {
    const frame = document.createElement('span');
    frame.className = 'custom-inline-emoji-frame';
    frame.setAttribute('contenteditable', 'false');
    frame.dataset.shortcode = emoji.shortcode;
    frame.title = `:${emoji.shortcode}:`;
    if (scale !== 1) {
      frame.style.setProperty('--emoji-scale', String(scale));
    }

    const img = document.createElement('img');
    img.className = 'custom-inline-emoji-cropped';
    img.src = safeUrl;
    img.alt = `:${emoji.shortcode}:`;
    img.dataset.shortcode = emoji.shortcode;
    img.setAttribute('style', crop);
    img.loading = 'lazy';
    frame.appendChild(img);
    return frame;
  }

  const img = document.createElement('img');
  img.className = 'custom-inline-emoji';
  img.src = safeUrl;
  img.alt = `:${emoji.shortcode}:`;
  img.title = `:${emoji.shortcode}:`;
  img.dataset.shortcode = emoji.shortcode;
  if (scale !== 1) {
    img.style.setProperty('--emoji-scale', String(scale));
  }
  img.loading = 'lazy';
  return img;
}

export interface TrimTransparentResult {
  trimmed: boolean;
  dataUrl: string | null;
  savedPct: number;
  width: number;
  height: number;
}

/**
 * Recorta automáticamente los márgenes transparentes sobrantes de una imagen estática
 * (alpha <= 10) dejando un margen respirable de 2px y reescalando a un máximo de `maxSize`px.
 */
export async function trimTransparentImage(
  imageUrl: string,
  maxSize = 128
): Promise<TrimTransparentResult> {
  if (typeof document === 'undefined' || !imageUrl) {
    return { trimmed: false, dataUrl: null, savedPct: 0, width: 0, height: 0 };
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    if (/^https?:\/\//i.test(imageUrl)) {
      el.crossOrigin = 'anonymous';
    }
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = imageUrl;
  });

  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (natW < 4 || natH < 4) {
    return { trimmed: false, dataUrl: null, savedPct: 0, width: natW, height: natH };
  }

  const probeLimit = 512;
  let probeW = natW;
  let probeH = natH;
  if (probeW > probeLimit || probeH > probeLimit) {
    const factor = probeLimit / Math.max(probeW, probeH);
    probeW = Math.max(1, Math.round(probeW * factor));
    probeH = Math.max(1, Math.round(probeH * factor));
  }

  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = probeW;
  probeCanvas.height = probeH;
  const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });
  if (!probeCtx) {
    return { trimmed: false, dataUrl: null, savedPct: 0, width: natW, height: natH };
  }

  probeCtx.clearRect(0, 0, probeW, probeH);
  probeCtx.drawImage(img, 0, 0, probeW, probeH);

  let pixels: Uint8ClampedArray;
  try {
    pixels = probeCtx.getImageData(0, 0, probeW, probeH).data;
  } catch {
    probeCanvas.width = 0;
    probeCanvas.height = 0;
    return { trimmed: false, dataUrl: null, savedPct: 0, width: natW, height: natH };
  }

  let minX = probeW;
  let minY = probeH;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < probeH; y++) {
    const rowOffset = y * probeW * 4;
    for (let x = 0; x < probeW; x++) {
      const alpha = pixels[rowOffset + x * 4 + 3];
      if (alpha > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  probeCanvas.width = 0;
  probeCanvas.height = 0;

  if (maxX < minX || maxY < minY) {
    return { trimmed: false, dataUrl: null, savedPct: 0, width: natW, height: natH };
  }

  // Margen respirable (~2% o mínimo 1px) para no cortar antialiasing
  const pad = Math.max(1, Math.round(Math.max(probeW, probeH) * 0.02));
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(probeW - 1, maxX + pad);
  maxY = Math.min(probeH - 1, maxY + pad);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const areaRatio = (cropW * cropH) / (probeW * probeH);
  if (areaRatio >= 0.94) {
    return { trimmed: false, dataUrl: null, savedPct: 0, width: natW, height: natH };
  }

  // Mapear coordenadas de recorte de vuelta a la imagen natural
  const sx = Math.floor((minX / probeW) * natW);
  const sy = Math.floor((minY / probeH) * natH);
  const sw = Math.max(1, Math.min(natW - sx, Math.ceil((cropW / probeW) * natW)));
  const sh = Math.max(1, Math.min(natH - sy, Math.ceil((cropH / probeH) * natH)));

  let outW = sw;
  let outH = sh;
  if (outW > maxSize || outH > maxSize) {
    if (outW >= outH) {
      outH = Math.max(1, Math.round((outH / outW) * maxSize));
      outW = maxSize;
    } else {
      outW = Math.max(1, Math.round((outW / outH) * maxSize));
      outH = maxSize;
    }
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    outCanvas.width = 0;
    outCanvas.height = 0;
    return { trimmed: false, dataUrl: null, savedPct: 0, width: natW, height: natH };
  }

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.clearRect(0, 0, outW, outH);
  outCtx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

  let dataUrl = outCanvas.toDataURL('image/webp', 0.92);
  if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
    dataUrl = outCanvas.toDataURL('image/png');
  }
  outCanvas.width = 0;
  outCanvas.height = 0;

  return {
    trimmed: true,
    dataUrl,
    savedPct: Math.max(1, Math.round((1 - areaRatio) * 100)),
    width: outW,
    height: outH,
  };
}

function isMediaOrUrlString(val: string): boolean {
  const s = val.trim();
  return (
    s.startsWith('data:') ||
    s.startsWith('blob:') ||
    s.startsWith('idb-blob://') ||
    s.startsWith('http://') ||
    s.startsWith('https://')
  );
}

/**
 * Recorre todas las fichas y recoge el conjunto de shortcodes (en minúsculas)
 * referenciados al menos una vez como `:codigo:`.
 */
export function collectUsedEmojiShortcodes(charactersList: unknown): Set<string> {
  const used = new Set<string>();
  if (!Array.isArray(charactersList) || charactersList.length === 0) return used;

  const visited = new WeakSet<object>();
  const walk = (node: unknown): void => {
    if (typeof node === 'string') {
      if (!node.includes(':') || node.length > 250_000 || isMediaOrUrlString(node)) return;
      EMOJI_SHORTCODE_RE.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = EMOJI_SHORTCODE_RE.exec(node)) !== null) {
        if (match[1]) used.add(match[1].toLowerCase());
      }
      return;
    }
    if (!node || typeof node !== 'object') return;
    if (visited.has(node)) return;
    visited.add(node);

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) walk(node[i]);
      return;
    }

    const record = node as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (SKIP_OBJECT_KEYS.has(key)) continue;
      walk(record[key]);
    }
  };

  for (const char of charactersList) {
    walk(char);
  }
  return used;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Reemplaza `:oldCode:` por `:newCode:` (sin distinguir mayúsculas) de forma segura
 * en todos los textos de un objeto de personaje, ignorando URLs/medios binarios.
 * Muta el objeto in-place y devuelve cuántas menciones se sustituyeron.
 */
export function replaceShortcodeInObject(
  root: unknown,
  oldCode: string,
  newCode: string
): { replacements: number } {
  const from = String(oldCode || '').trim();
  const to = String(newCode || '').trim();
  if (!root || typeof root !== 'object' || !from || !to || from.toLowerCase() === to.toLowerCase()) {
    return { replacements: 0 };
  }

  const pattern = new RegExp(`:${escapeRegExp(from)}:`, 'gi');
  const replacementToken = `:${to}:`;
  let replacements = 0;
  const visited = new WeakSet<object>();

  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    if (visited.has(node)) return;
    visited.add(node);

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const val = node[i];
        if (typeof val === 'string') {
          if (!val.includes(':') || val.length > 250_000 || isMediaOrUrlString(val)) continue;
          let hits = 0;
          const next = val.replace(pattern, () => {
            hits++;
            return replacementToken;
          });
          if (hits > 0) {
            node[i] = next;
            replacements += hits;
          }
        } else if (val && typeof val === 'object') {
          walk(val);
        }
      }
      return;
    }

    const record = node as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (SKIP_OBJECT_KEYS.has(key)) continue;
      const val = record[key];
      if (typeof val === 'string') {
        if (!val.includes(':') || val.length > 250_000 || isMediaOrUrlString(val)) continue;
        let hits = 0;
        const next = val.replace(pattern, () => {
          hits++;
          return replacementToken;
        });
        if (hits > 0) {
          record[key] = next;
          replacements += hits;
        }
      } else if (val && typeof val === 'object') {
        walk(val);
      }
    }
  };

  walk(root);
  return { replacements };
}

/**
 * Formatea un tamaño en bytes de forma legible (B / KB / MB).
 */
export function formatEmojiBytes(bytes: number): string {
  const n = Math.max(0, Math.round(Number(bytes) || 0));
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
