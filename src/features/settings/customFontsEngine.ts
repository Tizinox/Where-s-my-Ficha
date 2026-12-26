/**
 * @file src/features/settings/customFontsEngine.ts
 * Motor de fuentes tipográficas locales subidas desde la PC del usuario
 * (desbloqueado mediante el Easter Egg de consola "Living Fonts").
 * Soporta .woff2, .woff, .ttf, .otf (.oft), .svg y .eot con persistencia en IndexedDB
 * e inyección dinámica de reglas @font-face compatibles con toda la app y SnapDOM.
 */

import { db } from '@core/db/dexie.ts';
import { ls } from '@core/db/storage.ts';

export interface CustomFontFormatSpec {
  ext: string;
  cssFormat: string;
  mimeType: string;
  badge: string;
}

export interface CustomLocalFont {
  id: string;
  name: string;
  fileName: string;
  ext: string;
  cssFormat: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  createdAt: number;
  favorite?: boolean;
}

export const CUSTOM_FONTS_DB_KEY = 'custom_local_fonts';
export const CUSTOM_FONTS_NAMES_LS_KEY = 'superficha_custom_font_names';
export const CUSTOM_FONTS_STYLE_ID = 'wimsf-custom-local-fonts-style';
export const MAX_FONT_FILE_BYTES = 12 * 1024 * 1024; // 12 MB

export const SUPPORTED_FONT_FORMATS: Record<string, CustomFontFormatSpec> = {
  woff2: { ext: 'woff2', cssFormat: 'woff2', mimeType: 'font/woff2', badge: 'WOFF2' },
  woff: { ext: 'woff', cssFormat: 'woff', mimeType: 'font/woff', badge: 'WOFF' },
  ttf: { ext: 'ttf', cssFormat: 'truetype', mimeType: 'font/ttf', badge: 'TTF' },
  otf: { ext: 'otf', cssFormat: 'opentype', mimeType: 'font/otf', badge: 'OTF' },
  oft: { ext: 'otf', cssFormat: 'opentype', mimeType: 'font/otf', badge: 'OTF' },
  svg: { ext: 'svg', cssFormat: 'svg', mimeType: 'image/svg+xml', badge: 'SVG' },
  eot: { ext: 'eot', cssFormat: 'embedded-opentype', mimeType: 'application/vnd.ms-fontobject', badge: 'EOT' },
};

export const FONT_FILE_ACCEPT =
  '.woff2,.woff,.ttf,.otf,.oft,.svg,.eot,font/woff2,font/woff,font/ttf,font/otf,application/font-woff,application/font-woff2,application/x-font-ttf,application/x-font-opentype';

/**
 * Extrae extensión, formato CSS y nombre sugerido de familia a partir del archivo.
 */
export function parseCustomFontFileMetadata(fileName: string): {
  spec: CustomFontFormatSpec | null;
  suggestedName: string;
} {
  const safeFile = String(fileName || '').trim();
  const dotIdx = safeFile.lastIndexOf('.');
  const rawExt = dotIdx >= 0 ? safeFile.slice(dotIdx + 1).toLowerCase() : '';
  const baseName = dotIdx >= 0 ? safeFile.slice(0, dotIdx) : safeFile;
  const spec = SUPPORTED_FONT_FORMATS[rawExt] || null;

  const cleaned = baseName
    .replace(/[_-]+/g, ' ')
    .replace(/['"\\<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const suggestedName = cleaned || 'Fuente Personalizada';
  return { spec, suggestedName };
}

/**
 * Sanitiza un nombre de familia CSS para que sea seguro dentro de @font-face y style="font-family: ...".
 */
export function sanitizeCustomFontFamilyName(rawName: string, existingNames: string[] = []): string {
  const base = String(rawName || '')
    .replace(/['"\\;{}()<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60) || 'Fuente Local';

  const usedLower = new Set(existingNames.map((n) => String(n || '').trim().toLowerCase()));
  if (!usedLower.has(base.toLowerCase())) {
    return base;
  }

  let suffix = 2;
  while (usedLower.has(`${base} ${suffix}`.toLowerCase()) && suffix < 500) {
    suffix++;
  }
  return `${base} ${suffix}`;
}

/**
 * Formatea tamaño en bytes a KB / MB legible.
 */
export function formatFontFileSize(bytes: number): string {
  const safe = Math.max(0, Number(bytes) || 0);
  if (safe < 1024) return `${safe} B`;
  if (safe < 1024 * 1024) return `${Math.max(1, Math.round(safe / 1024))} KB`;
  return `${(safe / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Normaliza el dataURL de una fuente asegurando un MIME válido (en Windows FileReader suele devolver application/octet-stream).
 */
export function normalizeFontDataUrl(rawDataUrl: string, mimeType: string): string {
  const str = String(rawDataUrl || '');
  if (!str.startsWith('data:')) return '';
  const commaIdx = str.indexOf(',');
  if (commaIdx === -1) return '';
  const header = str.slice(0, commaIdx);
  const payload = str.slice(commaIdx + 1);
  if (!payload) return '';

  // Reemplazar MIME vacío o genérico application/octet-stream por el MIME real del formato de fuente
  if (/^data:(application\/octet-stream|);base64$/i.test(header)) {
    return `data:${mimeType};base64,${payload}`;
  }
  return str;
}

/**
 * Lee un archivo de fuente del navegador como data URL base64.
 */
export function readFontFileAsDataUrl(file: File, mimeType: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const normalized = normalizeFontDataUrl(String(reader.result || ''), mimeType);
      if (!normalized) {
        reject(new Error('El archivo de fuente está vacío o dañado.'));
        return;
      }
      resolve(normalized);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de fuente desde el disco.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Genera el bloque CSS con reglas @font-face para todas las fuentes locales subidas.
 */
export function buildCustomFontsCss(fonts: CustomLocalFont[]): string {
  if (!Array.isArray(fonts) || fonts.length === 0) return '';
  return fonts
    .filter((f) => f && f.name && f.dataUrl && f.dataUrl.startsWith('data:'))
    .map((f) => {
      const safeFamily = sanitizeCustomFontFamilyName(f.name);
      const cssFormat = f.cssFormat || SUPPORTED_FONT_FORMATS[f.ext]?.cssFormat || 'truetype';
      const safeUrl = f.dataUrl.replace(/"/g, '%22');
      return [
        '@font-face {',
        `  font-family: "${safeFamily}";`,
        `  src: url("${safeUrl}") format("${cssFormat}");`,
        '  font-weight: 100 900;',
        '  font-style: normal;',
        '  font-display: swap;',
        '}',
      ].join('\n');
    })
    .join('\n\n');
}

/**
 * Sincroniza el tag <style id="wimsf-custom-local-fonts-style"> en document.head.
 */
export function syncCustomFontsStyleTag(fonts: CustomLocalFont[]): void {
  if (typeof document === 'undefined' || !document.head) return;
  const css = buildCustomFontsCss(fonts);
  let styleEl = document.getElementById(CUSTOM_FONTS_STYLE_ID) as HTMLStyleElement | null;

  if (!css) {
    if (styleEl) styleEl.remove();
    return;
  }

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = CUSTOM_FONTS_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  if (styleEl.textContent !== css) {
    styleEl.textContent = css;
  }

  // Solicitar precarga al FontFaceSet nativo si está disponible
  for (const font of fonts) {
    try {
      document.fonts?.load?.(`400 16px "${font.name}"`);
      document.fonts?.load?.(`700 16px "${font.name}"`);
    } catch {
      // Ignorar en entornos sin FontFaceSet (jsdom)
    }
  }
}

/**
 * Guarda la lista ligera de nombres en localStorage para reconocimiento síncrono al arrancar.
 */
export function cacheCustomFontNamesToLs(fonts: CustomLocalFont[]): void {
  const names = (Array.isArray(fonts) ? fonts : [])
    .map((f) => String(f?.name || '').trim())
    .filter(Boolean);
  ls.setJSON(CUSTOM_FONTS_NAMES_LS_KEY, names);
}

/**
 * Lee los nombres en caché síncronamente al arrancar la app.
 */
export function readCachedCustomFontNamesFromLs(): string[] {
  const cached = ls.getJSON(CUSTOM_FONTS_NAMES_LS_KEY);
  return Array.isArray(cached) ? cached.filter((n) => typeof n === 'string' && n.trim()) : [];
}

/**
 * Carga las fuentes locales completas desde IndexedDB (Dexie db.meta).
 */
export async function loadCustomFontsFromDb(): Promise<CustomLocalFont[]> {
  try {
    const rec = await db.meta.get(CUSTOM_FONTS_DB_KEY);
    if (rec && Array.isArray(rec.value)) {
      return rec.value.filter(
        (item: any): item is CustomLocalFont =>
          Boolean(item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.dataUrl === 'string'),
      );
    }
  } catch {
    // Entornos sin IndexedDB (ej. tests jsdom) caen suavemente a []
  }
  return [];
}

/**
 * Persiste el catálogo completo de fuentes locales en IndexedDB (Dexie db.meta).
 */
export async function saveCustomFontsToDb(fonts: CustomLocalFont[]): Promise<void> {
  const plain = (Array.isArray(fonts) ? fonts : []).map((f) => ({
    id: String(f.id),
    name: String(f.name),
    fileName: String(f.fileName || ''),
    ext: String(f.ext || 'ttf'),
    cssFormat: String(f.cssFormat || 'truetype'),
    mimeType: String(f.mimeType || 'font/ttf'),
    dataUrl: String(f.dataUrl || ''),
    sizeBytes: Number(f.sizeBytes) || 0,
    createdAt: Number(f.createdAt) || Date.now(),
    favorite: Boolean(f.favorite),
  }));

  cacheCustomFontNamesToLs(plain);
  try {
    await db.meta.put({ key: CUSTOM_FONTS_DB_KEY, value: plain });
  } catch {
    // Entornos sin IndexedDB mantienen la caché en memoria
  }
}
