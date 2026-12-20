/**
 * @file src/features/settings/fontLoader.js
 * Normalización de nombres de fuente (sistema + Google Fonts) y carga
 * aislada por familia vía Google Fonts CSS v1 (sin error 400 por pesos inexistentes).
 */

const BUNDLED_FONTS = new Map([
  ['barlow condensed', 'Barlow Condensed'],
  ['inter tight', 'Inter Tight'],
  ['jetbrains mono', 'JetBrains Mono'],
  ['chakra petch', 'Chakra Petch'],
]);

// Fuentes locales subidas desde la PC del usuario (Easter Egg "Living Fonts")
const REGISTERED_LOCAL_FONTS = new Map();

export function setRegisteredLocalFonts(fontNames = []) {
  REGISTERED_LOCAL_FONTS.clear();
  if (!Array.isArray(fontNames)) return;
  for (const raw of fontNames) {
    const cleaned = String(raw || '').trim().replace(/['"]/g, '').replace(/\s+/g, ' ');
    if (cleaned) {
      REGISTERED_LOCAL_FONTS.set(cleaned.toLowerCase(), cleaned);
    }
  }
}

export function isRegisteredLocalFont(rawName) {
  const cleaned = String(rawName || '').trim().replace(/['"]/g, '').replace(/\s+/g, ' ');
  if (!cleaned) return false;
  return REGISTERED_LOCAL_FONTS.has(cleaned.toLowerCase());
}

const SYSTEM_FONT_ALIASES = new Map([
  ['comic sans', 'Comic Sans MS'],
  ['comic sans ms', 'Comic Sans MS'],
  ['times', 'Times New Roman'],
  ['times new roman', 'Times New Roman'],
  ['courier', 'Courier New'],
  ['courier new', 'Courier New'],
  ['trebuchet', 'Trebuchet MS'],
  ['trebuchet ms', 'Trebuchet MS'],
  ['arial', 'Arial'],
  ['arial black', 'Arial Black'],
  ['georgia', 'Georgia'],
  ['verdana', 'Verdana'],
  ['impact', 'Impact'],
  ['tahoma', 'Tahoma'],
  ['segoe ui', 'Segoe UI'],
  ['calibri', 'Calibri'],
  ['cambria', 'Cambria'],
  ['consolas', 'Consolas'],
  ['garamond', 'Garamond'],
  ['palatino', 'Palatino Linotype'],
  ['palatino linotype', 'Palatino Linotype'],
  ['lucida console', 'Lucida Console'],
  ['lucida sans unicode', 'Lucida Sans Unicode'],
  ['century gothic', 'Century Gothic'],
  ['book antiqua', 'Book Antiqua'],
  ['papyrus', 'Papyrus'],
  ['helvetica', 'Helvetica'],
  ['helvetica neue', 'Helvetica Neue'],
  ['sans-serif', 'sans-serif'],
  ['serif', 'serif'],
  ['monospace', 'monospace'],
  ['system-ui', 'system-ui'],
  ['cursive', 'cursive'],
  ['fantasy', 'fantasy'],
]);

const GOOGLE_FONT_SPECIAL_CASE = new Map([
  ['eb garamond', 'EB Garamond'],
  ['pt sans', 'PT Sans'],
  ['pt serif', 'PT Serif'],
  ['pt mono', 'PT Mono'],
  ['dm sans', 'DM Sans'],
  ['dm serif display', 'DM Serif Display'],
  ['dm mono', 'DM Mono'],
  ['ibm plex sans', 'IBM Plex Sans'],
  ['ibm plex mono', 'IBM Plex Mono'],
  ['ibm plex serif', 'IBM Plex Serif'],
  ['vt323', 'VT323'],
  ['press start 2p', 'Press Start 2P'],
  ['exo 2', 'Exo 2'],
  ['noto sans jp', 'Noto Sans JP'],
  ['noto serif jp', 'Noto Serif JP'],
  ['m plus 1p', 'M PLUS 1p'],
  ['bungee shade', 'Bungee Shade'],
  ['comic neue', 'Comic Neue'],
]);

/**
 * Normaliza un nombre de fuente introducido por el usuario:
 * - Limpia comillas y espacios extra
 * - Resuelve alias comunes de fuentes del sistema ("Comic sans" -> "Comic Sans MS")
 * - Convierte fuentes de Google a Title Case válido ("comic neue" -> "Comic Neue")
 */
export function normalizeFontFamilyName(rawName) {
  const cleaned = String(rawName || '')
    .trim()
    .replace(/['"]/g, '')
    .replace(/\s+/g, ' ');
  if (!cleaned) return '';

  const lower = cleaned.toLowerCase();
  if (REGISTERED_LOCAL_FONTS.has(lower)) return REGISTERED_LOCAL_FONTS.get(lower);
  if (BUNDLED_FONTS.has(lower)) return BUNDLED_FONTS.get(lower);
  if (SYSTEM_FONT_ALIASES.has(lower)) return SYSTEM_FONT_ALIASES.get(lower);
  if (GOOGLE_FONT_SPECIAL_CASE.has(lower)) return GOOGLE_FONT_SPECIAL_CASE.get(lower);

  // Title Case preservando siglas cortas que el usuario ya escribió en mayúsculas (ej: "IBM", "PT")
  return cleaned
    .split(' ')
    .map((word) => {
      if (!word) return '';
      if (/^[A-Z0-9]{2,4}$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * Clasifica el origen esperado de una fuente.
 * @returns {'empty' | 'local' | 'bundled' | 'system' | 'google'}
 */
export function getFontSourceKind(rawName) {
  const cleaned = String(rawName || '')
    .trim()
    .replace(/['"]/g, '')
    .replace(/\s+/g, ' ');
  if (!cleaned) return 'empty';
  const lower = cleaned.toLowerCase();
  if (REGISTERED_LOCAL_FONTS.has(lower)) return 'local';
  if (BUNDLED_FONTS.has(lower)) return 'bundled';
  if (SYSTEM_FONT_ALIASES.has(lower)) return 'system';
  return 'google';
}

function toFontSlug(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Construye una URL de Google Fonts CSS v1 para UNA sola familia.
 * CSS v1 ignora pesos inexistentes y devuelve 200 OK con todos los pesos disponibles
 * de la familia (evita el HTTP 400 de CSS2 cuando falta un peso como 300 o 900).
 */
export function buildGoogleFontStylesheetUrl(normalizedName) {
  const familyParam = encodeURIComponent(normalizedName).replace(/%20/g, '+');
  return `https://fonts.googleapis.com/css?family=${familyParam}:300,400,500,600,700,800,900&display=swap`;
}

// Estado compartido en memoria por familia normalizada: 'loading' | 'loaded' | 'error'
const loadedGoogleFontStates = new Map();

/**
 * Inyecta un <link> independiente por cada fuente de Google solicitada.
 * Si una fuente falla o tiene un typo, las demás siguen cargando con normalidad.
 */
export function loadGoogleFontFamilies(fontNames, onStatusChange = null) {
  if (typeof document === 'undefined' || !Array.isArray(fontNames) || fontNames.length === 0) {
    return [];
  }

  const normalizedList = [];
  const seen = new Set();

  for (const raw of fontNames) {
    const kind = getFontSourceKind(raw);
    const normalized = normalizeFontFamilyName(raw);
    if (!normalized || seen.has(normalized.toLowerCase())) continue;
    seen.add(normalized.toLowerCase());

    if (kind === 'local' || kind === 'bundled' || kind === 'system') {
      if (typeof onStatusChange === 'function') {
        onStatusChange(normalized, kind);
      }
      continue;
    }

    normalizedList.push(normalized);
  }

  for (const family of normalizedList) {
    const key = family.toLowerCase();
    const slug = toFontSlug(family);
    if (!slug) continue;

    const linkId = `wimsf-gfont-${slug}`;
    const existing = document.getElementById(linkId);
    const cachedState = loadedGoogleFontStates.get(key);

    if (existing && cachedState === 'loaded') {
      if (typeof onStatusChange === 'function') onStatusChange(family, 'loaded');
      continue;
    }

    if (existing && cachedState === 'error') {
      // Si falló antes (ej. sin red o typo previo), reintentar recreando el link
      existing.remove();
    }

    loadedGoogleFontStates.set(key, 'loading');
    if (typeof onStatusChange === 'function') onStatusChange(family, 'loading');

    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.dataset.wimsfFont = family;

    link.onload = () => {
      loadedGoogleFontStates.set(key, 'loaded');
      if (typeof onStatusChange === 'function') onStatusChange(family, 'loaded');
      try {
        document.fonts?.load?.(`400 16px "${family}"`);
        document.fonts?.load?.(`700 16px "${family}"`);
      } catch {
        // Ignorar en entornos sin FontFaceSet (jsdom)
      }
    };

    link.onerror = () => {
      loadedGoogleFontStates.set(key, 'error');
      if (typeof onStatusChange === 'function') onStatusChange(family, 'error');
    };

    link.href = buildGoogleFontStylesheetUrl(family);
    document.head.appendChild(link);
  }

  return normalizedList;
}

export function getCachedGoogleFontState(rawName) {
  const kind = getFontSourceKind(rawName);
  if (kind === 'empty' || kind === 'local' || kind === 'bundled' || kind === 'system') return kind;
  const normalized = normalizeFontFamilyName(rawName);
  return loadedGoogleFontStates.get(normalized.toLowerCase()) || 'idle';
}
