/**
 * @file src/core/i18n/index.ts
 * Motor oficial de internacionalización (i18next) con carga diferida de diccionarios JSON,
 * detección automática de idioma del navegador, fallback garantizado a español y formateo Intl.
 */

import i18next, { type TOptions } from 'i18next';
import { ls } from '@core/db/storage.ts';
import esLocale from './locales/es.json';
import esSheet from './locales/es/sheet.json';
import esTabsCore from './locales/es/tabsCore.json';
import esTabsCombat from './locales/es/tabsCombat.json';
import esStudio from './locales/es/studio.json';

export type LocaleCode = 'es' | 'en' | 'pt';
export type LocalePreference = 'auto' | LocaleCode;

export interface SupportedLocaleMeta {
  code: LocaleCode;
  nativeName: string;
  shortCode: string;
  bcp47: string;
}

export const STORAGE_LOCALE_KEY = 'superficha_locale';
export const SKIP_BOOT_ONCE_KEY = 'wimsf_skip_boot_once';
export const FALLBACK_LOCALE: LocaleCode = 'es';

export const SUPPORTED_LOCALES: readonly SupportedLocaleMeta[] = [
  { code: 'es', nativeName: 'Español', shortCode: 'ES', bcp47: 'es-ES' },
  { code: 'en', nativeName: 'English', shortCode: 'EN', bcp47: 'en-US' },
  { code: 'pt', nativeName: 'Português', shortCode: 'PT', bcp47: 'pt-BR' },
] as const;

const SUPPORTED_CODE_SET = new Set<string>(SUPPORTED_LOCALES.map((l) => l.code));

function mergeLocaleModules(modules: Array<{ default?: Record<string, unknown> } | Record<string, unknown>>): Record<string, unknown> {
  const merged: Record<string, unknown> = {};
  for (const mod of modules) {
    const data = (mod && 'default' in mod && mod.default ? mod.default : mod) as Record<string, unknown>;
    Object.assign(merged, data);
  }
  return merged;
}

const ES_MERGED_BUNDLE: Record<string, unknown> = mergeLocaleModules([
  esLocale as unknown as Record<string, unknown>,
  esSheet as unknown as Record<string, unknown>,
  esTabsCore as unknown as Record<string, unknown>,
  esTabsCombat as unknown as Record<string, unknown>,
  esStudio as unknown as Record<string, unknown>,
]);

const LOCALE_LOADERS: Record<LocaleCode, () => Promise<Record<string, unknown>>> = {
  es: async () => ES_MERGED_BUNDLE,
  en: async () =>
    mergeLocaleModules(
      await Promise.all([
        import('./locales/en.json'),
        import('./locales/en/sheet.json'),
        import('./locales/en/tabsCore.json'),
        import('./locales/en/tabsCombat.json'),
        import('./locales/en/studio.json'),
      ]),
    ),
  pt: async () =>
    mergeLocaleModules(
      await Promise.all([
        import('./locales/pt.json'),
        import('./locales/pt/sheet.json'),
        import('./locales/pt/tabsCore.json'),
        import('./locales/pt/tabsCombat.json'),
        import('./locales/pt/studio.json'),
      ]),
    ),
};

let currentPreference: LocalePreference = 'auto';
let currentLocale: LocaleCode = FALLBACK_LOCALE;
let initialized = false;

/**
 * Normaliza cualquier código BCP-47 (ej: "en-GB", "pt_BR", "es-AR") a un idioma soportado.
 */
export function normalizeLocaleCode(raw: unknown): LocaleCode | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replaceAll('_', '-');
  if (!cleaned) return null;
  const base = cleaned.split('-')[0];
  return SUPPORTED_CODE_SET.has(base) ? (base as LocaleCode) : null;
}

/**
 * Detecta el idioma preferido del navegador buscando la primera coincidencia soportada.
 */
export function detectBrowserLocale(navigatorLanguages?: readonly string[] | null): LocaleCode {
  const candidates: string[] = [];
  if (Array.isArray(navigatorLanguages)) {
    candidates.push(...navigatorLanguages);
  } else if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) {
      candidates.push(...navigator.languages);
    }
    if (typeof navigator.language === 'string') {
      candidates.push(navigator.language);
    }
  }

  for (const lang of candidates) {
    const matched = normalizeLocaleCode(lang);
    if (matched) return matched;
  }
  return FALLBACK_LOCALE;
}

/**
 * Lee la preferencia guardada en localStorage ('auto' | 'es' | 'en' | 'pt').
 */
export function getStoredLocalePreference(): LocalePreference {
  const raw = ls.get(STORAGE_LOCALE_KEY);
  if (raw === 'auto') return 'auto';
  const normalized = normalizeLocaleCode(raw);
  return normalized ?? 'auto';
}

/**
 * Resuelve una preferencia ('auto' o explícita) al código de idioma efectivo.
 */
export function resolveEffectiveLocale(
  preference: LocalePreference,
  navigatorLanguages?: readonly string[] | null,
): LocaleCode {
  if (preference === 'auto') {
    return detectBrowserLocale(navigatorLanguages);
  }
  return normalizeLocaleCode(preference) ?? FALLBACK_LOCALE;
}

export function getLocaleMeta(code: LocaleCode): SupportedLocaleMeta {
  return SUPPORTED_LOCALES.find((item) => item.code === code) ?? SUPPORTED_LOCALES[0];
}

export function getLocalePreference(): LocalePreference {
  return currentPreference;
}

export function getActiveLocale(): LocaleCode {
  return currentLocale;
}

function syncDocumentLang(code: LocaleCode): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = code;
    document.documentElement.dataset.locale = code;
  }
}

async function ensureLocaleBundleLoaded(code: LocaleCode): Promise<void> {
  if (i18next.hasResourceBundle(code, 'translation')) return;
  const bundle = await LOCALE_LOADERS[code]();
  i18next.addResourceBundle(code, 'translation', bundle, true, true);
}

/**
 * Inicializa i18next antes de montar la interfaz.
 * Carga de forma diferida solo el diccionario del idioma activo (español siempre disponible como fallback).
 */
export async function initI18n(explicitPreference?: LocalePreference): Promise<LocaleCode> {
  const pref = explicitPreference ?? getStoredLocalePreference();
  const targetLocale = resolveEffectiveLocale(pref);
  currentPreference = pref;
  currentLocale = targetLocale;

  const resources: Record<string, { translation: Record<string, unknown> }> = {
    es: { translation: ES_MERGED_BUNDLE },
  };

  if (targetLocale !== 'es') {
    resources[targetLocale] = {
      translation: await LOCALE_LOADERS[targetLocale](),
    };
  }

  if (!initialized || !i18next.isInitialized) {
    await i18next.init({
      lng: targetLocale,
      fallbackLng: FALLBACK_LOCALE,
      resources,
      interpolation: {
        escapeValue: false,
      },
      returnNull: false,
      returnEmptyString: false,
    });
    initialized = true;
  } else {
    if (targetLocale !== 'es') {
      await ensureLocaleBundleLoaded(targetLocale);
    }
    await i18next.changeLanguage(targetLocale);
  }

  syncDocumentLang(targetLocale);
  return targetLocale;
}

/**
 * Guarda la preferencia de idioma, carga su diccionario y opcionalmente recarga suavemente la UI.
 */
export async function setLocalePreference(
  preference: LocalePreference,
  options: { reload?: boolean; beforeReload?: () => void } = {},
): Promise<LocaleCode> {
  const safePref: LocalePreference =
    preference === 'auto' ? 'auto' : (normalizeLocaleCode(preference) ?? FALLBACK_LOCALE);

  currentPreference = safePref;
  ls.set(STORAGE_LOCALE_KEY, safePref);

  const nextLocale = resolveEffectiveLocale(safePref);
  const changed = nextLocale !== currentLocale;
  currentLocale = nextLocale;

  if (initialized && i18next.isInitialized) {
    await ensureLocaleBundleLoaded(nextLocale);
    await i18next.changeLanguage(nextLocale);
  } else {
    await initI18n(safePref);
  }

  syncDocumentLang(nextLocale);

  if (options.reload && changed && typeof window !== 'undefined') {
    try {
      options.beforeReload?.();
    } catch {
      // No bloquear recarga por error secundario
    }
    try {
      window.sessionStorage?.setItem(SKIP_BOOT_ONCE_KEY, '1');
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
    window.location.reload();
  }

  return nextLocale;
}

/**
 * Traduce una clave semántica con interpolación y pluralización estándar de i18next.
 */
export function t(key: string, options?: TOptions): string {
  if (!i18next.isInitialized) {
    // Fallback síncrono defensivo en caso de invocación previa a initI18n()
    return key;
  }
  const translated = options ? i18next.t(key, options) : i18next.t(key);
  return typeof translated === 'string' ? translated : String(translated ?? key);
}

/**
 * Formatea una fecha usando Intl en el idioma activo.
 */
export function formatDate(
  date: Date | number | string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat(getLocaleMeta(currentLocale).bcp47, options).format(parsed);
}

/**
 * Formatea números usando Intl en el idioma activo.
 */
export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(getLocaleMeta(currentLocale).bcp47, options).format(value);
}

export { i18next };
