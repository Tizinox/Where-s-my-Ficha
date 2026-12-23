/**
 * @file src/features/characters/customSectionPortability.ts
 * Motor portable de exportación e importación (.json) para Secciones y Plantillas Personalizadas.
 *
 * Garantías clave:
 * - Transporta el ícono personalizado de la sección (PNG/WebP/GIF + encuadre) incluso si el receptor
 *   no tiene desbloqueado el secreto del favicon.
 * - Transporta todos los íconos propios de Tarjetas/Grupos y TODOS los assets embebidos
 *   (imágenes, GIFs, galerías, enlaces/audios/videos y textos) de bloques protegidos contra edición
 *   incluso cuando se exporta en modo "Solo estructura / Plantilla".
 * - Preserva los candados por bloque (`locked`) y la protección de diseño de sección (`lockLayout`).
 */

import { flattenStudioFields } from './customStudioCatalog.ts';
import {
  isEmbeddedMediaImageUrl,
  isMediaGifUrl,
  collectReferencedBlobIds,
  getMediaBlobMeta,
} from '@core/db/mediaBlobStore.ts';

export const PORTABLE_SECTION_FORMAT = 'wimsf-section-package' as const;
export const PORTABLE_SECTION_VERSION = 1 as const;

export interface SectionAssetStats {
  blockCount: number;
  lockedBlockCount: number;
  embeddedAssetCount: number;
  hasCustomIcon: boolean;
  hasGifAssets: boolean;
}

export interface PortableSectionData {
  label: string;
  description: string;
  icon: string;
  customIconUrl: string;
  customIconTransform: string;
  customIconIsGif: boolean;
  accentColor: string;
  titleColor?: string;
  lockLayout: boolean;
  fields: Record<string, any>[];
}

export interface PortableSectionMeta extends SectionAssetStats {
  name: string;
  description: string;
  includeValues: boolean;
  lockLayout: boolean;
  approximateSizeBytes: number;
}

export interface PortableSectionPackage {
  format: typeof PORTABLE_SECTION_FORMAT;
  version: typeof PORTABLE_SECTION_VERSION;
  exportedAt: string;
  app: string;
  meta: PortableSectionMeta;
  section: PortableSectionData;
}

export interface ParsedPortableSectionSummary extends SectionAssetStats {
  name: string;
  description: string;
  icon: string;
  customIconUrl: string;
  customIconTransform: string;
  customIconIsGif: boolean;
  accentColor: string;
  titleColor?: string;
  includeValues: boolean;
  lockLayout: boolean;
  sizeBytes: number;
  sizeLabel: string;
}

export type ParsePortableSectionResult =
  | { ok: true; pkg: PortableSectionPackage; summary: ParsedPortableSectionSummary }
  | { ok: false; error: string };

export function isStudioFieldProtected(field: Record<string, any> | null | undefined): boolean {
  if (!field || typeof field !== 'object') return false;
  return Boolean(field.locked || field.lockMediaUrl);
}

export function isDataImageUrl(val: unknown): boolean {
  return isEmbeddedMediaImageUrl(val);
}

export function isGifDataUrl(val: unknown): boolean {
  return isMediaGifUrl(val);
}

export function formatBytesLabel(bytes: number): string {
  const n = Math.max(0, Number(bytes) || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function inspectSectionAssetsAndLocks(sectionLike: {
  customIconUrl?: string;
  customIconIsGif?: boolean;
  fields?: Record<string, any>[];
  blocks?: Array<{ fields?: Record<string, any>[] }>;
} | null | undefined): SectionAssetStats {
  if (!sectionLike || typeof sectionLike !== 'object') {
    return {
      blockCount: 0,
      lockedBlockCount: 0,
      embeddedAssetCount: 0,
      hasCustomIcon: false,
      hasGifAssets: false,
    };
  }

  let lockedBlockCount = 0;
  let embeddedAssetCount = 0;
  let hasGifAssets = false;

  const hasCustomIcon = Boolean(sectionLike.customIconUrl && String(sectionLike.customIconUrl).trim());
  if (hasCustomIcon) {
    if (isDataImageUrl(sectionLike.customIconUrl)) embeddedAssetCount++;
    if (sectionLike.customIconIsGif || isGifDataUrl(sectionLike.customIconUrl)) hasGifAssets = true;
  }

  const rootFields: Record<string, any>[] = Array.isArray(sectionLike.fields)
    ? sectionLike.fields
    : Array.isArray(sectionLike.blocks)
      ? sectionLike.blocks.flatMap((b) => (Array.isArray(b?.fields) ? b.fields : []))
      : [];

  const seenAssets = new Set<string>();
  const registerAsset = (url: unknown, isGifFlag = false) => {
    if (typeof url !== 'string' || !url.trim()) return;
    const trimmed = url.trim();
    if (isDataImageUrl(trimmed)) {
      const key = `${trimmed.length}:${trimmed.slice(0, 64)}`;
      if (!seenAssets.has(key)) {
        seenAssets.add(key);
        embeddedAssetCount++;
      }
    }
    if (isGifFlag || isGifDataUrl(trimmed)) {
      hasGifAssets = true;
    }
  };

  const visit = (list: Record<string, any>[]) => {
    if (!Array.isArray(list)) return;
    for (const f of list) {
      if (!f || typeof f !== 'object') continue;

      if (f.type === 'columns' && Array.isArray(f.columns)) {
        for (const pane of f.columns) {
          if (pane && Array.isArray(pane.fields)) visit(pane.fields);
        }
        continue;
      }

      if (f.type === 'tabs' && Array.isArray(f.tabs)) {
        if (f.tabsCustomIconUrl) {
          registerAsset(f.tabsCustomIconUrl, isGifDataUrl(f.tabsCustomIconUrl));
        }
        for (const pane of f.tabs) {
          if (pane && Array.isArray(pane.fields)) visit(pane.fields);
        }
        continue;
      }

      if (f.type === 'card') {
        if (f.cardCustomIconUrl) {
          registerAsset(f.cardCustomIconUrl, isGifDataUrl(f.cardCustomIconUrl));
        }
        if (Array.isArray(f.fields)) visit(f.fields);
        continue;
      }

      if (f.type === 'toggle') {
        if (Array.isArray(f.fields)) visit(f.fields);
        continue;
      }

      if (isStudioFieldProtected(f)) {
        lockedBlockCount++;
      }

      if (f.type === 'image' && f.value) {
        registerAsset(f.value, Boolean(f.imageIsGif));
      } else if (f.type === 'gallery' && Array.isArray(f.items)) {
        for (const item of f.items) {
          if (item?.dataUrl) {
            registerAsset(item.dataUrl, Boolean(item.isGif));
          }
        }
      } else if (f.type === 'collection') {
        if (Array.isArray(f.templateFields)) {
          for (const tf of f.templateFields) {
            if (isStudioFieldProtected(tf)) lockedBlockCount++;
            if (tf?.type === 'image' && tf.value) {
              registerAsset(tf.value, Boolean(tf.imageIsGif));
            } else if (tf?.type === 'gallery' && Array.isArray(tf.items)) {
              for (const g of tf.items) {
                if (g?.dataUrl) registerAsset(g.dataUrl, Boolean(g.isGif));
              }
            }
          }
        }
        if (Array.isArray(f.items)) {
          for (const it of f.items) {
            if (it?.image) registerAsset(it.image, Boolean(it.imageIsGif));
            if (Array.isArray(it?.fields)) {
              for (const sf of it.fields) {
                if (sf?.type === 'image' && sf.value) {
                  registerAsset(sf.value, Boolean(sf.imageIsGif));
                } else if (sf?.type === 'gallery' && Array.isArray(sf.items)) {
                  for (const g of sf.items) {
                    if (g?.dataUrl) registerAsset(g.dataUrl, Boolean(g.isGif));
                  }
                }
              }
            }
          }
        }
      }
    }
  };

  visit(rootFields);

  return {
    blockCount: flattenStudioFields(rootFields).length,
    lockedBlockCount,
    embeddedAssetCount,
    hasCustomIcon,
    hasGifAssets,
  };
}

export function buildPortableSectionPackage(options: {
  label: string;
  description?: string;
  icon?: string;
  customIconUrl?: string;
  customIconTransform?: string;
  customIconIsGif?: boolean;
  accentColor?: string;
  titleColor?: string;
  lockLayout?: boolean;
  includeValues?: boolean;
  fields: Record<string, any>[];
}): PortableSectionPackage {
  const label = String(options.label || '').trim() || 'Sección Personalizada';
  const description = String(options.description || '').trim();
  const lockLayout = Boolean(options.lockLayout);
  const includeValues = Boolean(options.includeValues);

  const section: PortableSectionData = {
    label,
    description,
    icon: String(options.icon || 'layers'),
    customIconUrl: String(options.customIconUrl || ''),
    customIconTransform: String(options.customIconTransform || ''),
    customIconIsGif: Boolean(options.customIconIsGif),
    accentColor: typeof options.accentColor === 'string' ? options.accentColor : '',
    titleColor: typeof options.titleColor === 'string' ? options.titleColor : '',
    lockLayout,
    fields: Array.isArray(options.fields) ? options.fields : [],
  };

  const stats = inspectSectionAssetsAndLocks(section);

  const pkg: PortableSectionPackage = {
    format: PORTABLE_SECTION_FORMAT,
    version: PORTABLE_SECTION_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'Where is my ficha',
    meta: {
      name: label,
      description,
      includeValues,
      lockLayout,
      ...stats,
      approximateSizeBytes: 0,
    },
    section,
  };

  const serialized = JSON.stringify(pkg);
  let extraBlobBase64Bytes = 0;
  for (const blobId of collectReferencedBlobIds(section)) {
    const meta = getMediaBlobMeta(blobId);
    if (meta && meta.size > 0) {
      extraBlobBase64Bytes += Math.ceil((meta.size * 4) / 3);
    }
  }
  pkg.meta.approximateSizeBytes = serialized.length + extraBlobBase64Bytes;
  return pkg;
}

export function sanitizePortableFilename(name: string): string {
  const base = String(name || 'seccion')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'seccion'}.section.json`;
}

export function parsePortableSectionPackage(rawInput: string | Record<string, any>): ParsePortableSectionResult {
  let parsed: any = rawInput;
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return { ok: false, error: 'El archivo está vacío.' };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { ok: false, error: 'El archivo no contiene un JSON válido.' };
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Formato de archivo no reconocido.' };
  }

  let sectionSrc: any = null;
  let includeValues = false;

  if (parsed.format === PORTABLE_SECTION_FORMAT && parsed.section && typeof parsed.section === 'object') {
    sectionSrc = parsed.section;
    includeValues = Boolean(parsed.meta?.includeValues);
  } else if (Array.isArray(parsed.fields) && (parsed.name || parsed.label)) {
    // Compatibilidad directa con objetos de plantilla guardada
    sectionSrc = {
      label: parsed.label || parsed.name,
      description: parsed.description || '',
      icon: parsed.icon || 'layers',
      customIconUrl: parsed.customIconUrl || '',
      customIconTransform: parsed.customIconTransform || '',
      customIconIsGif: Boolean(parsed.customIconIsGif),
      accentColor: typeof parsed.accentColor === 'string' ? parsed.accentColor : '',
      titleColor: typeof parsed.titleColor === 'string' ? parsed.titleColor : '',
      lockLayout: Boolean(parsed.lockLayout),
      fields: parsed.fields,
    };
    includeValues = Boolean(parsed.includeValues);
  } else if (Array.isArray(parsed.blocks) && parsed.label) {
    // Compatibilidad con un objeto customTab exportado crudo
    const fields = parsed.blocks.flatMap((b: any) => (Array.isArray(b?.fields) ? b.fields : []));
    sectionSrc = {
      label: parsed.label,
      description: parsed.description || '',
      icon: parsed.icon || 'layers',
      customIconUrl: parsed.customIconUrl || '',
      customIconTransform: parsed.customIconTransform || '',
      customIconIsGif: Boolean(parsed.customIconIsGif),
      accentColor: typeof parsed.accentColor === 'string' ? parsed.accentColor : '',
      titleColor: typeof parsed.titleColor === 'string' ? parsed.titleColor : '',
      lockLayout: Boolean(parsed.lockLayout),
      fields,
    };
    includeValues = true;
  } else {
    return {
      ok: false,
      error: 'Este JSON no corresponde a una sección o plantilla de Where is my ficha.',
    };
  }

  if (!Array.isArray(sectionSrc.fields)) {
    return { ok: false, error: 'La sección importada no contiene una lista válida de bloques.' };
  }

  const pkg = buildPortableSectionPackage({
    label: sectionSrc.label || parsed.meta?.name || 'Sección Importada',
    description: sectionSrc.description || parsed.meta?.description || '',
    icon: sectionSrc.icon || 'layers',
    customIconUrl: sectionSrc.customIconUrl || '',
    customIconTransform: sectionSrc.customIconTransform || '',
    customIconIsGif: Boolean(sectionSrc.customIconIsGif),
    accentColor: typeof sectionSrc.accentColor === 'string' ? sectionSrc.accentColor : '',
    titleColor: typeof sectionSrc.titleColor === 'string' ? sectionSrc.titleColor : '',
    lockLayout: Boolean(sectionSrc.lockLayout ?? parsed.meta?.lockLayout),
    includeValues,
    fields: sectionSrc.fields.filter(Boolean),
  });

  const sizeBytes = pkg.meta.approximateSizeBytes;
  const summary: ParsedPortableSectionSummary = {
    name: pkg.section.label,
    description: pkg.section.description,
    icon: pkg.section.icon,
    customIconUrl: pkg.section.customIconUrl,
    customIconTransform: pkg.section.customIconTransform,
    customIconIsGif: pkg.section.customIconIsGif,
    accentColor: pkg.section.accentColor,
    titleColor: pkg.section.titleColor || '',
    includeValues: pkg.meta.includeValues,
    lockLayout: pkg.section.lockLayout,
    blockCount: pkg.meta.blockCount,
    lockedBlockCount: pkg.meta.lockedBlockCount,
    embeddedAssetCount: pkg.meta.embeddedAssetCount,
    hasCustomIcon: pkg.meta.hasCustomIcon,
    hasGifAssets: pkg.meta.hasGifAssets,
    sizeBytes,
    sizeLabel: formatBytesLabel(sizeBytes),
  };

  return { ok: true, pkg, summary };
}
