/**
 * @file src/features/export/unifiedSheetVisualExporter.ts
 * Motor de exportación visual de alta fidelidad para Ficha A (Unificada)
 * impulsado por `@zumer/snapdom` + `pdf-lib` (misma tecnología que Tier Lists).
 *
 * Ventajas clave sobre el antiguo Canvas 2D:
 * - Preserva 100% el formato de texto enriquecido: colores (<span style="color:...">),
 *   negrita, cursiva, subrayado, tachado, saltos de línea y listas.
 * - Preserva emojis personalizados (:shortcode:) y emojis nativos del sistema.
 * - Respeta los colores, bordes y tipografías del Tema / Kit activo (incluyendo Living Fonts).
 * - Soporta PNG lossless, WebP HD, portapapeles y PDF lossless con `pdf-lib`.
 */

import { parseMarkdownToHtml, sanitizeCorruptedTokens } from '@core/rich-text/textFormatterEngine.js';
import { escapeHtml, sanitizeImageUrl } from '@core/security/sanitize.ts';
import { getEmojiDisplaySizeCss } from '@features/emojis/emojiHelpers.ts';
import {
  hasAbsoluteCropTransform,
  normalizeExportImgStyle,
  bakeAbsoluteCroppedImagesInStage,
} from './exportMediaFrame.ts';
import {
  resolveSafeExportScale,
  buildLosslessPdfFromPngBytes,
  triggerBlobDownload,
  copyPngBlobToClipboard,
  type TierlistVisualScale,
} from '@features/tierlist/tierlistVisualExporter.ts';
import {
  getEffectiveUnifiedLayout,
  type UnifiedBoxItem,
} from '@features/characters/unifiedLayout.ts';

export type UnifiedExportPreset = 'complete' | 'compact';
export type UnifiedExportTheme = 'theme' | 'dark' | 'light';
export type UnifiedExportBackground = 'sheet' | 'solid' | 'transparent';
export type UnifiedExportFormat = 'png' | 'webp' | 'pdf';

export interface UnifiedVisualExportOptions {
  preset?: UnifiedExportPreset;
  theme?: UnifiedExportTheme;
  background?: UnifiedExportBackground;
  format?: UnifiedExportFormat;
  scale?: TierlistVisualScale;
  includeImages?: boolean;
  hideTierBadge?: boolean;
}

export interface ResolvedCharacterBackground {
  kind: 'image' | 'pattern';
  imageUrl: string;
  scrim: number;
  blur: number;
  zoom: number;
  posX: number;
  posY: number;
}

export interface UnifiedVisualExportResult {
  canvas: HTMLCanvasElement;
  blob: Blob;
  mimeType: string;
  extension: UnifiedExportFormat;
  width: number;
  height: number;
  effectiveScale: number;
  clampedScale: boolean;
}

interface ResolvedSheetThemePalette {
  bgOuter: string;
  bgCanvas: string;
  bgElevated: string;
  border: string;
  borderStrong: string;
  accent: string;
  accentDim: string;
  textMain: string;
  textMuted: string;
  textDim: string;
  fontDisplay: string;
  fontHeading: string;
  fontSerif: string;
  fontHud: string;
  fontInput: string;
  fontBody: string;
  borderWidth: string;
  radiusMd: string;
  radiusLg: string;
  isLight: boolean;
}

function unwrapRaw<T>(val: T): T {
  if (typeof window !== 'undefined' && (window as any).Alpine?.raw) {
    try {
      return (window as any).Alpine.raw(val);
    } catch {
      return val;
    }
  }
  return val;
}

function resolveOptimizedAssetUrl(rawUrl: unknown): string {
  const safe = sanitizeImageUrl(String(rawUrl || '').trim());
  if (!safe) return '';
  try {
    const app = (window as any)?.Alpine?.store?.('app');
    if (typeof app?.getOptimizedImageUrl === 'function') {
      return sanitizeImageUrl(app.getOptimizedImageUrl(safe)) || safe;
    }
  } catch {
    // Fallback al URL saneado
  }
  return safe;
}

/**
 * Convierte texto de ficha (Markdown, HTML seguro heredado, colores <span style="color:...">,
 * emojis personalizados :codigo: y emojis del sistema) en HTML seguro y listo para SnapDOM.
 */
export function formatUnifiedExportRichText(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  let text = sanitizeCorruptedTokens(String(raw)).trim();
  if (!text) return '';

  // Proteger bloques de alineación seguros <div|p style="text-align: ..."> antes de normalizar etiquetas heredadas
  const alignExportTokens: Array<{ align: string; inner: string }> = [];
  text = text.replace(
    /<(?:div|p)\b[^>]*?\bstyle=["'][^"']*?\btext-align:\s*(left|center|right|justify|start|end)\b[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|p)>/gi,
    (_m, alignRaw, inner) => {
      const a = String(alignRaw || '').trim().toLowerCase();
      const norm = a === 'start' ? 'left' : (a === 'end' ? 'right' : a);
      if (!norm || norm === 'left') return `\n${inner}\n`;
      const idx = alignExportTokens.length;
      alignExportTokens.push({ align: norm, inner });
      return `\n\uE010EXALIGN${idx}\uE011\n`;
    },
  );

  // Convertir etiquetas HTML de formato seguro heredadas (<b>, <i>, <u>, <s>, <p>, <br>, <li>)
  // a su forma canónica antes de pasar por parseMarkdownToHtml (que preserva <span style="color:..."> y alineación).
  text = text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div)>/gi, '\n')
    .replace(/<(p|div)(?:\s[^>]*)?>/gi, '')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<\/?(?:ul|ol)(?:\s[^>]*)?>/gi, '')
    .replace(/<(?:strong|b)>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
    .replace(/<(?:em|i)>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
    .replace(/<u>([\s\S]*?)<\/u>/gi, '__$1__')
    .replace(/<(?:s|del|strike)>([\s\S]*?)<\/(?:s|del|strike)>/gi, '~~$1~~')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Restaurar los bloques de alineación canónicos para que parseMarkdownToHtml los renderice con fidelidad
  alignExportTokens.forEach((tok, idx) => {
    const cleanInner = tok.inner
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<(?:strong|b)>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
      .replace(/<(?:em|i)>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
      .replace(/<u>([\s\S]*?)<\/u>/gi, '__$1__')
      .replace(/<(?:s|del|strike)>([\s\S]*?)<\/(?:s|del|strike)>/gi, '~~$1~~')
      .replace(/&nbsp;/gi, ' ')
      .trim();
    text = text.replaceAll(`\uE010EXALIGN${idx}\uE011`, `<div style="text-align: ${tok.align};">${cleanInner}</div>`);
  });

  let html = parseMarkdownToHtml(text);

  // Asegurar carga síncrona/eager (y crossorigin para URLs externas) en emojis personalizados para SnapDOM
  html = html.replace(
    /<img class="(custom-inline-emoji(?:-cropped)?)"([^>]*?)loading="lazy"([^>]*?)\/?>/gi,
    (_m, cls, pre, post) => {
      const attrs = `${pre}loading="eager" decoding="sync"${post}`;
      const isExternal = /src="https?:\/\//i.test(attrs) && !/crossorigin=/i.test(attrs);
      return `<img class="${cls}"${attrs}${isExternal ? ' crossorigin="anonymous"' : ''}/>`;
    },
  );

  return html;
}

/**
 * Comprueba si un valor tiene contenido visible tras limpieza.
 */
function hasVisibleContent(raw: unknown): boolean {
  if (raw === null || raw === undefined) return false;
  const cleaned = sanitizeCorruptedTokens(String(raw)).replace(/<[^>]+>/g, '').trim();
  return cleaned.length > 0;
}

/**
 * Lee los tokens visuales del tema actual o construye las paletas editoriales Oscuro / Papel Claro.
 */
export function resolveUnifiedExportPalette(theme: UnifiedExportTheme = 'theme'): ResolvedSheetThemePalette {
  let rootStyle: CSSStyleDeclaration | null = null;
  try {
    if (typeof document !== 'undefined' && typeof getComputedStyle === 'function') {
      rootStyle = getComputedStyle(document.documentElement);
    }
  } catch {
    rootStyle = null;
  }

  const readVar = (name: string, fallback: string): string => {
    const val = rootStyle?.getPropertyValue(name)?.trim();
    return val || fallback;
  };

  const fontDisplay = readVar('--font-display', '"Barlow Condensed", sans-serif');
  const fontHeading = readVar('--font-wiki-heading', '"Source Serif 4", Georgia, serif');
  const fontSerif = readVar('--font-wiki-serif', '"Source Serif 4", Georgia, serif');
  const fontHud = readVar('--font-hud', '"Inter Tight", sans-serif');
  const fontInput = readVar('--font-input', '"Inter Tight", sans-serif');
  const fontBody = readVar('--font-body', '"Inter Tight", system-ui, sans-serif');
  const borderWidth = readVar('--border-width', '1px');
  const radiusMd = readVar('--wiki-radius-md', '6px');
  const radiusLg = readVar('--wiki-radius-lg', '10px');

  if (theme === 'light') {
    return {
      bgOuter: '#e8e2d5',
      bgCanvas: '#faf7f0',
      bgElevated: '#f0ebe0',
      border: '#cfc7b6',
      borderStrong: '#9f947e',
      accent: '#8a5a1e',
      accentDim: 'rgba(138, 90, 30, 0.12)',
      textMain: '#1c1b18',
      textMuted: '#575147',
      textDim: '#7c7569',
      fontDisplay,
      fontHeading,
      fontSerif,
      fontHud,
      fontInput,
      fontBody,
      borderWidth: '1px',
      radiusMd: '6px',
      radiusLg: '10px',
      isLight: true,
    };
  }

  if (theme === 'dark') {
    return {
      bgOuter: '#0e1015',
      bgCanvas: '#161820',
      bgElevated: '#1f222d',
      border: '#2e3242',
      borderStrong: '#464b60',
      accent: '#C8AA6E',
      accentDim: 'rgba(200, 170, 110, 0.14)',
      textMain: '#f0f1f5',
      textMuted: '#a6abc0',
      textDim: '#757a8f',
      fontDisplay,
      fontHeading,
      fontSerif,
      fontHud,
      fontInput,
      fontBody,
      borderWidth: '1px',
      radiusMd: '6px',
      radiusLg: '10px',
      isLight: false,
    };
  }

  // 'theme': respetar fielmente el Tema / Kit activo en la aplicación
  const bgOuter = readVar('--wiki-bg-outer', '#14151b');
  const bgCanvas = readVar('--wiki-bg-canvas', '#1c1e26');
  const bgElevated = readVar('--wiki-bg-elevated', '#242733');
  const border = readVar('--wiki-border', '#35394a');
  const borderStrong = readVar('--wiki-border-strong', '#4c5168');
  const accent = readVar('--wiki-accent', '#C8AA6E');
  const accentDim = readVar('--wiki-accent-dim', 'rgba(200, 170, 110, 0.14)');
  const textMain = readVar('--wiki-text-main', '#f0f1f5');
  const textMuted = readVar('--wiki-text-muted', '#a0a4b8');
  const textDim = readVar('--wiki-text-dim', '#717589');
  const isLight = typeof document !== 'undefined' && document.documentElement?.getAttribute('data-theme') === 'light';

  return {
    bgOuter,
    bgCanvas,
    bgElevated,
    border,
    borderStrong,
    accent,
    accentDim,
    textMain,
    textMuted,
    textDim,
    fontDisplay,
    fontHeading,
    fontSerif,
    fontHud,
    fontInput,
    fontBody,
    borderWidth,
    radiusMd,
    radiusLg,
    isLight,
  };
}

function resolveAvatarBorderRadius(char: any): string {
  const b = char?.basics || {};
  if (typeof b.avatarRadius === 'number') {
    if (b.avatarRadius <= 0) return '0px';
    if (b.avatarRadius >= 50) return '50%';
    return `${Math.round(b.avatarRadius * 0.6)}px`;
  }
  if (b.avatarShape === 'square') return '0px';
  if (b.avatarShape === 'circle') return '50%';
  return '14px';
}

/**
 * Resuelve el fondo real configurado para la ficha (imagen/GIF propio, sincronizado con el Panel o cuadrícula).
 */
export function resolveCharacterSheetBackground(rawChar: any): ResolvedCharacterBackground {
  const char = unwrapRaw(rawChar) || {};
  const bg = char?.presentation?.background || {};
  const mode = bg.mode || 'pattern';

  const clamp = (n: unknown, min: number, max: number, fb: number) => {
    const v = Number(n);
    return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fb;
  };

  const settingsForCheck = typeof window !== 'undefined' ? (window as any)?.Alpine?.store?.('settings') : null;
  const isSpecialBgUrl = (u: unknown) =>
    typeof u === 'string' && (u.startsWith('anim:') || Boolean(settingsForCheck?.isVideoBg?.(u)));

  if (mode === 'custom' && bg.image && !isSpecialBgUrl(bg.image)) {
    const resolved = resolveOptimizedAssetUrl(bg.image);
    if (resolved) {
      return {
        kind: 'image',
        imageUrl: resolved,
        scrim: clamp(bg.scrim, 0, 95, 22),
        blur: clamp(bg.blur, 0, 32, 0),
        zoom: clamp(bg.zoom, 50, 250, 100),
        posX: clamp(bg.posX, 0, 100, 50),
        posY: clamp(bg.posY, 0, 100, 50),
      };
    }
  }

  if (mode === 'sync') {
    const settings = typeof window !== 'undefined' ? (window as any)?.Alpine?.store?.('settings') : null;
    const dashMode = settings?.dashboardBgMode || 'pattern';
    let syncRaw = '';
    if (dashMode === 'custom' && settings?.dashboardBgUrl) {
      syncRaw = settings.dashboardBgUrl;
    } else if (dashMode === 'dynamic') {
      syncRaw = bg.image || char?.basics?.bannerDataUrl || '';
    }
    const safeSyncRaw = isSpecialBgUrl(syncRaw) ? '' : syncRaw;
    const resolved = resolveOptimizedAssetUrl(safeSyncRaw);
    if (resolved) {
      return {
        kind: 'image',
        imageUrl: resolved,
        scrim: clamp(settings?.dashboardBgOpacity, 0, 95, 55),
        blur: clamp(settings?.dashboardBgBlur, 0, 32, 0),
        zoom: clamp(settings?.dashboardBgZoom, 50, 250, 100),
        posX: clamp(settings?.dashboardBgPosX, 0, 100, 50),
        posY: clamp(settings?.dashboardBgPosY, 0, 100, 50),
      };
    }
  }

  return {
    kind: 'pattern',
    imageUrl: '',
    scrim: 0,
    blur: 0,
    zoom: 100,
    posX: 50,
    posY: 50,
  };
}

function buildSectionBox(
  title: string,
  bodyHtml: string,
  badgeText = '',
): string {
  return `
    <section class="wimsf-exp-box">
      <header class="wimsf-exp-box-head">
        <span>${escapeHtml(title)}</span>
        ${badgeText ? `<span class="wimsf-exp-box-meta">${escapeHtml(badgeText)}</span>` : ''}
      </header>
      <div class="wimsf-exp-box-body">
        ${bodyHtml}
      </div>
    </section>
  `;
}

/**
 * Construye el HTML editorial autocontenido de Ficha A listo para captura fiel con SnapDOM.
 */
export function buildUnifiedSheetExportHtml(
  rawChar: any,
  options: UnifiedVisualExportOptions = {},
): { html: string; width: number } {
  const char = unwrapRaw(rawChar) || {};
  const preset: UnifiedExportPreset = options.preset === 'compact' ? 'compact' : 'complete';
  const theme: UnifiedExportTheme = options.theme || 'theme';
  const format: UnifiedExportFormat = options.format || 'png';
  const requestedBg: UnifiedExportBackground = options.background || 'sheet';
  const background: UnifiedExportBackground =
    format === 'pdf' && requestedBg === 'transparent' ? 'solid' : requestedBg;
  const includeImages = options.includeImages !== false;
  const hideTierBadge = Boolean(options.hideTierBadge);

  const pal = resolveUnifiedExportPalette(theme);
  const layout = getEffectiveUnifiedLayout(char);
  const sheetBg = background === 'sheet' ? resolveCharacterSheetBackground(char) : null;
  const hasWallpaperBg = Boolean(sheetBg && sheetBg.kind === 'image' && sheetBg.imageUrl);
  const hasPatternBg = Boolean(sheetBg && sheetBg.kind === 'pattern');
  const b = char.basics || {};
  const bo = char.body || {};
  const m = char.mind || {};
  const be = char.beliefs || {};
  const ps = char.powerScaling || {};
  const ex = char.extras || {};
  const skills: any[] = Array.isArray(char.skills) ? char.skills.filter(Boolean) : [];
  const weapons: any[] = Array.isArray(char.weapons) ? char.weapons.filter(Boolean) : [];
  const quotes: string[] = Array.isArray(b.quotes)
    ? b.quotes.filter((q: unknown) => hasVisibleContent(q))
    : [];

  const nameRaw = b.fullName || char.name || 'Personaje sin título';
  const nameHtml = formatUnifiedExportRichText(nameRaw);
  const roleHtml = formatUnifiedExportRichText(b.role);
  const raceHtml = formatUnifiedExportRichText(b.race);
  const alignmentHtml = formatUnifiedExportRichText(b.alignment);
  const aliasHtml = formatUnifiedExportRichText(b.nickname || b.alias);

  const bannerUrl = includeImages ? resolveOptimizedAssetUrl(b.bannerDataUrl) : '';
  const iconUrl = includeImages ? resolveOptimizedAssetUrl(b.iconDataUrl) : '';
  const avatarUrl = includeImages
    ? resolveOptimizedAssetUrl(b.useIconForPfp ? (b.iconDataUrl || b.avatarDataUrl) : (b.avatarDataUrl || b.iconDataUrl))
    : '';
  const isSquarePortrait = Boolean(b.useIconForPfp && b.iconDataUrl) || (!b.avatarDataUrl && Boolean(b.iconDataUrl));
  const defaultCoverStyle = 'width:100%;height:100%;object-fit:cover;display:block;';
  const avatarTransform = normalizeExportImgStyle(
    isSquarePortrait ? b.iconTransform : b.avatarTransform,
    defaultCoverStyle,
  );
  const bannerImgStyle = normalizeExportImgStyle(b.bannerTransform, defaultCoverStyle);
  const iconImgStyle = normalizeExportImgStyle(b.iconTransform, defaultCoverStyle);
  const avatarRadiusCss = resolveAvatarBorderRadius(char);
  const steamFrameUrl =
    includeImages && isSquarePortrait && b.avatarFrame?.url
      ? resolveOptimizedAssetUrl(b.avatarFrame.url)
      : '';

  const imgCrossOrigin = (url: string) => (url.startsWith('data:') || url.startsWith('blob:') ? '' : ' crossorigin="anonymous"');

  // ── 1. Banner panorámico ──
  const bannerHtml = bannerUrl
    ? `
      <div class="wimsf-exp-banner">
        <img src="${escapeHtml(bannerUrl)}" alt="Báner"${imgCrossOrigin(bannerUrl)}
          style="${escapeHtml(bannerImgStyle)}" />
      </div>
    `
    : '';

  // ── 2. Cabecera editorial (respeta etiquetas personalizadas y campos ocultos de unifiedLayout) ──
  const headerValueById: Record<string, { html: string; italic?: boolean }> = {
    role: { html: roleHtml },
    race: { html: raceHtml },
    alignment: { html: alignmentHtml },
    nickname: { html: aliasHtml ? `«${aliasHtml}»` : '', italic: true },
  };
  const headerFields: Array<{ label: string; html: string; italic?: boolean }> = [];
  for (const hf of layout.headerFields) {
    if (hf.hidden) continue;
    const entry = headerValueById[hf.id];
    if (entry && entry.html) {
      headerFields.push({ label: hf.label, html: entry.html, italic: entry.italic });
    }
  }

  const headerHtml = `
    <div class="wimsf-exp-header-grid" style="grid-template-columns: ${
      headerFields.length === 0
        ? '1fr'
        : headerFields.length <= 2
          ? `2fr repeat(${headerFields.length}, 1fr)`
          : `1.85fr repeat(${headerFields.length}, 1fr)`
    };">
      <div class="wimsf-exp-hfield is-title">
        <div class="wimsf-exp-title-row">
          ${
            iconUrl
              ? `<div class="wimsf-exp-icon-box"><img src="${escapeHtml(iconUrl)}" alt=""${imgCrossOrigin(iconUrl)} style="${escapeHtml(iconImgStyle)}" /></div>`
              : ''
          }
          <div class="wimsf-exp-title-text">
            <span class="wimsf-exp-hlabel">${escapeHtml(layout.headerNameLabel || 'Nombre del Personaje')}</span>
            <div class="wimsf-exp-hval is-name wimsf-rich">${nameHtml}</div>
          </div>
        </div>
      </div>
      ${headerFields
        .map(
          (f) => `
        <div class="wimsf-exp-hfield">
          <span class="wimsf-exp-hlabel">${escapeHtml(f.label)}</span>
          <div class="wimsf-exp-hval wimsf-rich${f.italic ? ' is-italic' : ''}">${f.html}</div>
        </div>
      `,
        )
        .join('')}
    </div>
  `;

  // ── Renderizador unificado por caja (respeta títulos, slots editados y cajas personalizadas) ──
  const renderBox = (box: UnifiedBoxItem): string => {
    if (!box || box.hidden) return '';
    const title = box.title || 'Sección';

    if (box.kind === 'builtin') {
      switch (box.id) {
        case 'power_stats': {
          const powerStats: Array<{ label: string; html: string; highlight?: boolean }> = [];
          for (const slot of layout.statSlots) {
            if (slot.hidden) continue;
            if (slot.builtinKey === 'tier') {
              const tierVal = ps.tier || ps.overallTier;
              if (!hideTierBadge && hasVisibleContent(tierVal)) {
                powerStats.push({ label: slot.label, html: formatUnifiedExportRichText(tierVal), highlight: true });
              }
            } else if (slot.builtinKey === 'ap') {
              const apVal = ps.strikingStrength || ps.dc;
              if (hasVisibleContent(apVal)) powerStats.push({ label: slot.label, html: formatUnifiedExportRichText(apVal) });
            } else if (slot.builtinKey === 'speed') {
              if (hasVisibleContent(ps.speed)) powerStats.push({ label: slot.label, html: formatUnifiedExportRichText(ps.speed) });
            } else if (slot.builtinKey === 'durability') {
              if (hasVisibleContent(ps.durability)) powerStats.push({ label: slot.label, html: formatUnifiedExportRichText(ps.durability) });
            } else if (slot.builtinKey === 'range') {
              if (hasVisibleContent(ps.range)) powerStats.push({ label: slot.label, html: formatUnifiedExportRichText(ps.range) });
            } else if (slot.builtinKey === 'stamina') {
              if (hasVisibleContent(ps.stamina)) powerStats.push({ label: slot.label, html: formatUnifiedExportRichText(ps.stamina) });
            } else if (hasVisibleContent(slot.value)) {
              powerStats.push({ label: slot.label, html: formatUnifiedExportRichText(slot.value) });
            }
          }
          if (powerStats.length === 0) return '';
          return buildSectionBox(
            title,
            `<div class="wimsf-exp-stat-grid">${powerStats
              .map(
                (st) => `
              <div class="wimsf-exp-stat-bubble${st.highlight ? ' is-accent' : ''}">
                <span class="wimsf-exp-stat-label">${escapeHtml(st.label)}</span>
                <div class="wimsf-exp-stat-val wimsf-rich">${st.html}</div>
              </div>
            `,
              )
              .join('')}</div>`,
          );
        }

        case 'skills': {
          const visibleSkills = skills
            .map((sk) => ({
              title: formatUnifiedExportRichText(sk.title || sk.name),
              summary: formatUnifiedExportRichText(sk.summary || sk.description),
            }))
            .filter((sk) => sk.title || sk.summary);
          const skillsToShow = preset === 'compact' ? visibleSkills.slice(0, 4) : visibleSkills;
          if (skillsToShow.length === 0) return '';
          return buildSectionBox(
            title,
            `<div class="wimsf-exp-item-list">${skillsToShow
              .map(
                (sk) => `
              <div class="wimsf-exp-item">
                ${sk.title ? `<div class="wimsf-exp-item-title wimsf-rich">${sk.title}</div>` : ''}
                ${sk.summary ? `<div class="wimsf-exp-item-desc wimsf-rich">${sk.summary}</div>` : ''}
              </div>
            `,
              )
              .join('')}${
              preset === 'compact' && visibleSkills.length > skillsToShow.length
                ? `<div class="wimsf-exp-more">+ ${visibleSkills.length - skillsToShow.length} habilidad(es) más</div>`
                : ''
            }</div>`,
            `${visibleSkills.length} ${visibleSkills.length === 1 ? 'registrada' : 'registradas'}`,
          );
        }

        case 'weapons': {
          const visibleWeapons = weapons
            .map((w) => ({
              name: formatUnifiedExportRichText(w.name),
              type: formatUnifiedExportRichText(w.weaponType || w.type),
              desc: formatUnifiedExportRichText(w.description),
            }))
            .filter((w) => w.name || w.type || w.desc);
          const weaponsToShow = preset === 'compact' ? visibleWeapons.slice(0, 3) : visibleWeapons;
          if (weaponsToShow.length === 0) return '';
          return buildSectionBox(
            title,
            `<div class="wimsf-exp-item-list">${weaponsToShow
              .map(
                (w) => `
              <div class="wimsf-exp-item">
                <div class="wimsf-exp-item-head">
                  ${w.name ? `<div class="wimsf-exp-item-title wimsf-rich">${w.name}</div>` : ''}
                  ${w.type ? `<span class="wimsf-exp-pill wimsf-rich">${w.type}</span>` : ''}
                </div>
                ${w.desc ? `<div class="wimsf-exp-item-desc wimsf-rich">${w.desc}</div>` : ''}
              </div>
            `,
              )
              .join('')}</div>`,
            `${visibleWeapons.length} ${visibleWeapons.length === 1 ? 'arma' : 'armas'}`,
          );
        }

        case 'inventory': {
          const inventoryHtml = formatUnifiedExportRichText(ex.sentimentalItems);
          if (preset !== 'complete' || !inventoryHtml) return '';
          return buildSectionBox(title, `<div class="wimsf-exp-prose wimsf-rich">${inventoryHtml}</div>`);
        }

        case 'visual_identity': {
          if (!avatarUrl) return '';
          return buildSectionBox(
            title,
            `
            <div class="wimsf-exp-portrait-frame">
              <div class="wimsf-exp-portrait-stage ${isSquarePortrait ? 'is-square' : 'is-vertical'}">
                <div class="wimsf-exp-portrait-mask" style="border-radius: ${avatarRadiusCss};">
                  <img src="${escapeHtml(avatarUrl)}" alt="Retrato"${imgCrossOrigin(avatarUrl)}
                    style="${escapeHtml(avatarTransform)}" />
                </div>
                ${
                  steamFrameUrl
                    ? `<img src="${escapeHtml(steamFrameUrl)}" alt=""${imgCrossOrigin(steamFrameUrl)} class="wimsf-exp-steam-frame" />`
                    : ''
                }
              </div>
            </div>
            `,
            isSquarePortrait ? 'Ícono 1:1' : 'Retrato',
          );
        }

        case 'physical_traits': {
          const physicalTraits: Array<{ label: string; html: string }> = [];
          for (const trait of layout.traitSlots) {
            if (trait.hidden) continue;
            if (trait.builtinKey === 'height') {
              if (hasVisibleContent(bo.height)) physicalTraits.push({ label: trait.label, html: formatUnifiedExportRichText(bo.height) });
            } else if (trait.builtinKey === 'weight') {
              const weightBuildRaw = [bo.weight, bo.build].filter((v) => hasVisibleContent(v)).join(' · ');
              if (weightBuildRaw) physicalTraits.push({ label: trait.label, html: formatUnifiedExportRichText(weightBuildRaw) });
            } else if (trait.builtinKey === 'eyeColor') {
              if (hasVisibleContent(bo.eyeColor)) physicalTraits.push({ label: trait.label, html: formatUnifiedExportRichText(bo.eyeColor) });
            } else if (trait.builtinKey === 'hairColor') {
              if (hasVisibleContent(bo.hairColor)) physicalTraits.push({ label: trait.label, html: formatUnifiedExportRichText(bo.hairColor) });
            } else if (hasVisibleContent(trait.value)) {
              physicalTraits.push({ label: trait.label, html: formatUnifiedExportRichText(trait.value) });
            }
          }
          if (physicalTraits.length === 0) return '';
          return buildSectionBox(
            title,
            `<div class="wimsf-exp-trait-grid">${physicalTraits
              .map(
                (tr) => `
              <div class="wimsf-exp-trait-tile">
                <span class="wimsf-exp-trait-label">${escapeHtml(tr.label)}</span>
                <div class="wimsf-exp-trait-val wimsf-rich">${tr.html}</div>
              </div>
            `,
              )
              .join('')}</div>`,
          );
        }

        case 'personality': {
          const personalityHtml = formatUnifiedExportRichText(m.personalitySummary);
          const virtuesHtml = formatUnifiedExportRichText(m.virtues);
          const flawsHtml = formatUnifiedExportRichText(m.flaws);
          const personalityParts: string[] = [];
          if (personalityHtml) {
            personalityParts.push(`
              <div>
                <span class="wimsf-exp-sublabel">Resumen de Personalidad</span>
                <div class="wimsf-exp-prose wimsf-rich">${personalityHtml}</div>
              </div>
            `);
          }
          if (virtuesHtml) {
            personalityParts.push(`
              <div class="wimsf-exp-divider-top">
                <span class="wimsf-exp-sublabel is-emerald">Virtudes / Ideales</span>
                <div class="wimsf-exp-prose wimsf-rich">${virtuesHtml}</div>
              </div>
            `);
          }
          if (flawsHtml) {
            personalityParts.push(`
              <div class="wimsf-exp-divider-top">
                <span class="wimsf-exp-sublabel is-rose">Defectos / Flaws</span>
                <div class="wimsf-exp-prose wimsf-rich">${flawsHtml}</div>
              </div>
            `);
          }
          if (personalityParts.length === 0) return '';
          return buildSectionBox(title, `<div class="wimsf-exp-stack">${personalityParts.join('')}</div>`);
        }

        case 'lore': {
          const loreHtml = formatUnifiedExportRichText(be.originEvent);
          if (preset !== 'complete' || !loreHtml) return '';
          return buildSectionBox(
            title,
            `<div class="wimsf-exp-prose wimsf-exp-lore wimsf-rich">${loreHtml}</div>`,
            'Crónica Completa',
          );
        }

        case 'quotes': {
          const quotesToShow = preset === 'compact' ? quotes.slice(0, 2) : quotes;
          if (quotesToShow.length === 0) return '';
          return buildSectionBox(
            title,
            `<div class="wimsf-exp-quote-list">${quotesToShow
              .map((q) => `<blockquote class="wimsf-exp-quote wimsf-rich">${formatUnifiedExportRichText(q)}</blockquote>`)
              .join('')}</div>`,
          );
        }

        case 'curiosities': {
          const curiositiesHtml = formatUnifiedExportRichText(ex.curiosities);
          if (preset !== 'complete' || !curiositiesHtml) return '';
          return buildSectionBox(title, `<div class="wimsf-exp-prose wimsf-rich">${curiositiesHtml}</div>`);
        }

        default:
          return '';
      }
    }

    // ── Cajas personalizadas ligeras de Ficha A ──
    if (box.kind === 'text') {
      const contentHtml = formatUnifiedExportRichText(box.content);
      if (!contentHtml) return '';
      return buildSectionBox(title, `<div class="wimsf-exp-prose wimsf-rich">${contentHtml}</div>`);
    }

    if (box.kind === 'fields') {
      const rows = (box.entries || [])
        .map((e) => ({
          label: formatUnifiedExportRichText(e.label),
          value: formatUnifiedExportRichText(e.value),
        }))
        .filter((e) => e.label || e.value);
      if (rows.length === 0) return '';
      return buildSectionBox(
        title,
        `<div class="wimsf-exp-trait-grid">${rows
          .map(
            (r) => `
          <div class="wimsf-exp-trait-tile">
            ${r.label ? `<span class="wimsf-exp-trait-label wimsf-rich">${r.label}</span>` : ''}
            ${r.value ? `<div class="wimsf-exp-trait-val wimsf-rich">${r.value}</div>` : ''}
          </div>
        `,
          )
          .join('')}</div>`,
      );
    }

    if (box.kind === 'tags') {
      const tags = (box.tags || []).map((t) => formatUnifiedExportRichText(t)).filter(Boolean);
      if (tags.length === 0) return '';
      return buildSectionBox(
        title,
        `<div class="wimsf-exp-tag-row">${tags.map((t) => `<span class="wimsf-exp-tag-chip wimsf-rich">${t}</span>`).join('')}</div>`,
      );
    }

    if (box.kind === 'stats') {
      const bars = (box.bars || []).filter((br) => hasVisibleContent(br.label));
      if (bars.length === 0) return '';
      return buildSectionBox(
        title,
        `<div class="wimsf-exp-bar-list">${bars
          .map((br) => {
            const max = Math.max(1, Number(br.max) || 10);
            const val = Math.max(0, Math.min(max, Number(br.value) || 0));
            const pct = Math.round((val / max) * 100);
            return `
              <div class="wimsf-exp-bar-row">
                <div class="wimsf-exp-bar-head">
                  <span class="wimsf-rich">${formatUnifiedExportRichText(br.label)}</span>
                  <span class="wimsf-exp-bar-num">${val} / ${max}</span>
                </div>
                <div class="wimsf-exp-bar-track"><div class="wimsf-exp-bar-fill" style="width:${pct}%;"></div></div>
              </div>
            `;
          })
          .join('')}</div>`,
      );
    }

    if (box.kind === 'checklist') {
      const checks = (box.checks || []).filter((c) => hasVisibleContent(c.text));
      if (checks.length === 0) return '';
      return buildSectionBox(
        title,
        `<div class="wimsf-exp-check-list">${checks
          .map(
            (c) => `
          <div class="wimsf-exp-check-row${c.done ? ' is-done' : ''}">
            <span class="wimsf-exp-check-mark">${c.done ? '✓' : '○'}</span>
            <span class="wimsf-rich">${formatUnifiedExportRichText(c.text)}</span>
          </div>
        `,
          )
          .join('')}</div>`,
      );
    }

    if (box.kind === 'image') {
      if (!includeImages || !box.imageUrl) return '';
      const resolvedUrl = resolveOptimizedAssetUrl(box.imageUrl);
      if (!resolvedUrl) return '';
      const captionHtml = formatUnifiedExportRichText(box.imageCaption);
      const rawRefTransform = (box as any).imageTransform;
      const hasAbsCrop = hasAbsoluteCropTransform(rawRefTransform);
      const refImgHtml = hasAbsCrop
        ? `<div class="wimsf-exp-ref-frame"><img src="${escapeHtml(resolvedUrl)}" alt="${escapeHtml(title)}"${imgCrossOrigin(resolvedUrl)} style="${escapeHtml(normalizeExportImgStyle(rawRefTransform, 'width:100%;height:100%;object-fit:cover;display:block;'))}" /></div>`
        : `<img src="${escapeHtml(resolvedUrl)}" alt="${escapeHtml(title)}"${imgCrossOrigin(resolvedUrl)} class="wimsf-exp-ref-img" />`;
      return buildSectionBox(
        title,
        `
        <div class="wimsf-exp-ref-wrap">
          ${refImgHtml}
          ${captionHtml ? `<p class="wimsf-exp-ref-cap wimsf-rich">${captionHtml}</p>` : ''}
        </div>
        `,
      );
    }

    return '';
  };

  // ── Ensamblaje de columnas respetando el orden y columnas personalizadas ──
  let columnsHtml = '';
  let logicalWidth = 1240;

  if (preset === 'compact') {
    logicalWidth = 960;
    const findBox = (id: string) => layout.boxes.find((bx) => bx.id === id);
    const leftIds = ['visual_identity', 'power_stats', 'physical_traits'];
    const rightIds = ['personality', 'skills', 'weapons', 'quotes'];
    const leftCompact = leftIds.map((id) => {
      const bx = findBox(id);
      return bx ? renderBox(bx) : '';
    }).filter(Boolean).join('');
    const customCompact = layout.boxes
      .filter((bx) => bx.kind !== 'builtin' && !bx.hidden)
      .map(renderBox)
      .filter(Boolean)
      .slice(0, 2);
    const rightCompact = [
      ...rightIds.map((id) => {
        const bx = findBox(id);
        return bx ? renderBox(bx) : '';
      }),
      ...customCompact,
    ].filter(Boolean).join('');

    const cols = [
      leftCompact ? `<div class="wimsf-exp-col">${leftCompact}</div>` : '',
      rightCompact ? `<div class="wimsf-exp-col">${rightCompact}</div>` : '',
    ].filter(Boolean);

    columnsHtml =
      cols.length > 0
        ? `<div class="wimsf-exp-grid" style="grid-template-columns: ${cols.length === 2 ? 'minmax(0, 0.92fr) minmax(0, 1.35fr)' : '1fr'};">${cols.join('')}</div>`
        : '';
  } else {
    const colHtmls = ([0, 1, 2] as const).map((colIdx) =>
      layout.boxes
        .filter((bx) => bx.col === colIdx && !bx.hidden)
        .map(renderBox)
        .filter(Boolean)
        .join(''),
    );
    const colWeights = ['minmax(0, 1.02fr)', 'minmax(0, 1.05fr)', 'minmax(0, 1.25fr)'];
    const activeCols = colHtmls
      .map((htmlChunk, i) => (htmlChunk ? { weight: colWeights[i], html: htmlChunk, colIdx: i } : null))
      .filter(Boolean) as Array<{ weight: string; html: string; colIdx: number }>;

    if (activeCols.length === 0) {
      columnsHtml = '';
    } else {
      const templateCols = activeCols.map((c) => c.weight).join(' ');
      columnsHtml = `<div class="wimsf-exp-grid" style="grid-template-columns: ${templateCols};">${activeCols
        .map((c) => `<div class="wimsf-exp-col" data-unified-export-col="${c.colIdx}">${c.html}</div>`)
        .join('')}</div>`;
    }
  }

  const stampDate = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' });
  const modeLabel = preset === 'compact' ? 'TARJETA DE PERSONAJE' : 'FICHA UNIFICADA · DOSSIER';

  const rootPadding = background === 'transparent' ? '12px' : (hasWallpaperBg ? '38px' : '26px');
  const rootBgCss =
    background === 'transparent'
      ? 'transparent'
      : hasPatternBg
        ? `${pal.bgOuter}; background-image: linear-gradient(to right, ${pal.isLight ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.045)'} 1px, transparent 1px), linear-gradient(to bottom, ${pal.isLight ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.045)'} 1px, transparent 1px); background-size: 24px 24px`
        : pal.bgOuter;
  const shellBgCss = hasWallpaperBg
    ? `color-mix(in srgb, ${pal.bgCanvas} ${pal.isLight ? '91%' : '87%'}, transparent)`
    : pal.bgCanvas;
  const boxBgCss = hasWallpaperBg
    ? `color-mix(in srgb, ${pal.bgCanvas} ${pal.isLight ? '90%' : '84%'}, transparent)`
    : pal.bgCanvas;
  const bgLayerHtml = hasWallpaperBg && sheetBg
    ? `
      <div class="wimsf-exp-bg-layer" data-unified-export-bg="image">
        <img src="${escapeHtml(sheetBg.imageUrl)}" alt=""${imgCrossOrigin(sheetBg.imageUrl)}
          style="width:100%;height:100%;object-fit:cover;object-position:${sheetBg.posX}% ${sheetBg.posY}%;transform:scale(${(sheetBg.zoom / 100).toFixed(3)});filter:${sheetBg.blur > 0 ? `blur(${sheetBg.blur}px)` : 'none'};display:block;" />
        <div class="wimsf-exp-bg-scrim" style="background:${pal.isLight ? 'rgba(250, 247, 240, ' + (sheetBg.scrim / 100).toFixed(2) + ')' : 'rgba(8, 10, 13, ' + (sheetBg.scrim / 100).toFixed(2) + ')'};"></div>
      </div>
    `
    : '';

  const emojiSizeCss =
    (typeof window !== 'undefined' && (window as any)?.Alpine?.store?.('customEmojis')?.getDisplaySizeCssValue?.()) ||
    getEmojiDisplaySizeCss('normal');

  const html = `
    <div class="wimsf-exp-root" data-unified-export-root="true" data-unified-export-bg-mode="${background}" style="width: ${logicalWidth}px; --custom-emoji-size: ${emojiSizeCss};">
      <style>
        .wimsf-exp-root {
          box-sizing: border-box;
          position: relative;
          overflow: hidden;
          background: ${rootBgCss};
          color: ${pal.textMain};
          font-family: ${pal.fontBody};
          padding: ${rootPadding};
          -webkit-font-smoothing: antialiased;
          text-rendering: geometricPrecision;
        }
        .wimsf-exp-root *, .wimsf-exp-root *::before, .wimsf-exp-root *::after {
          box-sizing: border-box;
        }
        .wimsf-exp-bg-layer {
          position: absolute;
          inset: 0;
          z-index: 0;
          overflow: hidden;
          pointer-events: none;
        }
        .wimsf-exp-bg-scrim {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        .wimsf-exp-shell {
          position: relative;
          z-index: 1;
          background: ${shellBgCss};
          border: 2px solid ${pal.borderStrong};
          outline: 1px solid ${pal.border};
          outline-offset: -6px;
          border-radius: ${pal.radiusLg};
          padding: 26px 28px 20px;
          box-shadow: 0 22px 54px rgba(0, 0, 0, ${pal.isLight ? '0.12' : '0.52'});
        }
        .wimsf-exp-banner {
          width: 100%;
          height: ${preset === 'compact' ? '156px' : '188px'};
          border: 1px solid ${pal.borderStrong};
          border-radius: ${pal.radiusMd};
          overflow: hidden;
          margin-bottom: 18px;
          position: relative;
          isolation: isolate;
          background: ${pal.bgElevated};
        }
        .wimsf-exp-header-grid {
          display: grid;
          gap: 10px;
          padding-bottom: 16px;
          margin-bottom: 18px;
          border-bottom: 2px solid ${pal.borderStrong};
        }
        .wimsf-exp-hfield {
          background: ${pal.bgElevated};
          border: ${pal.borderWidth} solid ${pal.borderStrong};
          border-radius: ${pal.radiusMd};
          padding: 9px 12px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          min-width: 0;
        }
        .wimsf-exp-title-row {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }
        .wimsf-exp-icon-box {
          position: relative;
          isolation: isolate;
          width: 46px;
          height: 46px;
          border: 1px solid ${pal.borderStrong};
          border-radius: ${pal.radiusMd};
          overflow: hidden;
          flex-shrink: 0;
          background: ${pal.bgOuter};
        }
        .wimsf-exp-title-text {
          min-width: 0;
          flex: 1;
        }
        .wimsf-exp-hlabel {
          display: block;
          font-family: ${pal.fontHud};
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.09em;
          color: ${pal.accent};
          margin-bottom: 3px;
        }
        .wimsf-exp-hval {
          font-family: ${pal.fontHeading};
          font-size: 15px;
          font-weight: 600;
          color: ${pal.textMain};
          line-height: 1.25;
          word-break: break-word;
        }
        .wimsf-exp-hval.is-name {
          font-size: 22px;
          font-weight: 700;
          letter-spacing: 0.01em;
        }
        .wimsf-exp-hval.is-italic {
          font-style: italic;
        }
        .wimsf-exp-grid {
          display: grid;
          gap: 18px;
          align-items: start;
        }
        .wimsf-exp-col {
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 0;
        }
        .wimsf-exp-box {
          background: ${boxBgCss};
          border: ${pal.borderWidth} solid ${pal.borderStrong};
          border-radius: ${pal.radiusLg};
          overflow: hidden;
          min-width: 0;
        }
        .wimsf-exp-box-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 8px 13px;
          background: ${pal.bgElevated};
          border-bottom: 1px solid ${pal.borderStrong};
          font-family: ${pal.fontHud};
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: ${pal.accent};
        }
        .wimsf-exp-box-meta {
          font-size: 10px;
          font-weight: 500;
          letter-spacing: 0.04em;
          color: ${pal.textMuted};
          text-transform: none;
        }
        .wimsf-exp-box-body {
          padding: 13px 14px;
          min-width: 0;
        }
        .wimsf-exp-stat-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }
        .wimsf-exp-stat-bubble {
          background: ${pal.bgElevated};
          border: ${pal.borderWidth} solid ${pal.border};
          border-radius: ${pal.radiusMd};
          padding: 8px 10px;
          text-align: center;
          min-width: 0;
        }
        .wimsf-exp-stat-bubble.is-accent {
          border-color: ${pal.accent};
          background: ${pal.accentDim};
        }
        .wimsf-exp-stat-label {
          display: block;
          font-family: ${pal.fontDisplay};
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: ${pal.textMuted};
        }
        .wimsf-exp-stat-val {
          font-family: ${pal.fontInput};
          font-size: 13.5px;
          font-weight: 700;
          color: ${pal.accent};
          margin-top: 3px;
          line-height: 1.25;
          word-break: break-word;
        }
        .wimsf-exp-item-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .wimsf-exp-item {
          background: ${pal.bgElevated};
          border: 1px solid ${pal.border};
          border-radius: ${pal.radiusMd};
          padding: 9px 11px;
        }
        .wimsf-exp-item-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }
        .wimsf-exp-item-title {
          font-family: ${pal.fontSerif};
          font-size: 13.5px;
          font-weight: 700;
          color: ${pal.textMain};
          line-height: 1.3;
        }
        .wimsf-exp-item-desc {
          font-family: ${pal.fontInput};
          font-size: 12px;
          color: ${pal.textMuted};
          margin-top: 4px;
          line-height: 1.48;
          word-break: break-word;
        }
        .wimsf-exp-pill {
          font-family: ${pal.fontHud};
          font-size: 10px;
          padding: 1px 7px;
          border-radius: 999px;
          background: ${pal.accentDim};
          color: ${pal.accent};
          border: 1px solid ${pal.border};
        }
        .wimsf-exp-more {
          font-family: ${pal.fontHud};
          font-size: 11px;
          color: ${pal.textMuted};
          text-align: center;
          padding-top: 2px;
        }
        .wimsf-exp-portrait-frame {
          background: ${pal.bgOuter};
          border: 1px solid ${pal.borderStrong};
          border-radius: ${pal.radiusMd};
          padding: 10px;
          display: flex;
          justify-content: center;
        }
        .wimsf-exp-portrait-stage {
          position: relative;
          margin: 0 auto;
        }
        .wimsf-exp-portrait-stage.is-vertical {
          width: 248px;
          height: 318px;
        }
        .wimsf-exp-portrait-stage.is-square {
          width: 210px;
          height: 210px;
        }
        .wimsf-exp-portrait-mask {
          width: 100%;
          height: 100%;
          overflow: hidden;
          position: relative;
          isolation: isolate;
          background: transparent;
        }
        .wimsf-exp-steam-frame {
          position: absolute;
          inset: -11%;
          width: 122%;
          height: 122%;
          object-fit: contain;
          pointer-events: none;
        }
        .wimsf-exp-trait-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }
        .wimsf-exp-trait-tile {
          background: ${pal.bgElevated};
          border: 1px solid ${pal.border};
          border-radius: ${pal.radiusMd};
          padding: 8px 10px;
          min-width: 0;
        }
        .wimsf-exp-trait-label {
          display: block;
          font-family: ${pal.fontDisplay};
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: ${pal.textMuted};
          margin-bottom: 2px;
        }
        .wimsf-exp-trait-val {
          font-family: ${pal.fontInput};
          font-size: 12.5px;
          font-weight: 600;
          color: ${pal.textMain};
          line-height: 1.35;
          word-break: break-word;
        }
        .wimsf-exp-stack {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .wimsf-exp-divider-top {
          padding-top: 10px;
          border-top: 1px solid ${pal.border};
        }
        .wimsf-exp-sublabel {
          display: block;
          font-family: ${pal.fontDisplay};
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: ${pal.textMuted};
          margin-bottom: 4px;
        }
        .wimsf-exp-sublabel.is-emerald {
          color: ${pal.isLight ? '#047857' : '#34d399'};
        }
        .wimsf-exp-sublabel.is-rose {
          color: ${pal.isLight ? '#be123c' : '#fb7185'};
        }
        .wimsf-exp-prose {
          font-family: ${pal.fontInput};
          font-size: 13px;
          line-height: 1.58;
          color: ${pal.textMain};
          word-break: break-word;
        }
        .wimsf-exp-lore {
          font-family: ${pal.fontSerif};
          font-size: 13.5px;
          line-height: 1.66;
        }
        .wimsf-exp-quote-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .wimsf-exp-quote {
          margin: 0;
          padding: 8px 12px;
          border-left: 3px solid ${pal.accent};
          background: ${pal.bgElevated};
          border-radius: 0 ${pal.radiusMd} ${pal.radiusMd} 0;
          font-family: ${pal.fontSerif};
          font-style: italic;
          font-size: 13px;
          line-height: 1.5;
          color: ${pal.textMain};
          word-break: break-word;
        }
        .wimsf-rich strong {
          font-weight: 700;
        }
        .wimsf-rich em {
          font-style: italic;
        }
        .wimsf-rich u {
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .wimsf-rich s {
          text-decoration: line-through;
          opacity: 0.85;
        }
        .wimsf-rich img.custom-inline-emoji {
          height: min(calc(var(--custom-emoji-size, 1.28em) * var(--emoji-scale, 1)), 42px);
          width: auto;
          max-width: min(calc(var(--custom-emoji-size, 1.28em) * var(--emoji-scale, 1) * 1.65), 68px);
          display: inline-block;
          vertical-align: -0.2em;
          object-fit: contain;
          margin: 0 2px;
        }
        .wimsf-rich .custom-inline-emoji-frame {
          display: inline-block;
          position: relative;
          overflow: hidden;
          isolation: isolate;
          vertical-align: -0.2em;
          width: min(calc(var(--custom-emoji-size, 1.28em) * var(--emoji-scale, 1)), 42px);
          height: min(calc(var(--custom-emoji-size, 1.28em) * var(--emoji-scale, 1)), 42px);
          margin: 0 2px;
        }
        .wimsf-rich .custom-inline-emoji-cropped {
          display: block;
        }
        .wimsf-exp-tag-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .wimsf-exp-tag-chip {
          display: inline-flex;
          align-items: center;
          padding: 3px 10px;
          border-radius: 999px;
          font-family: ${pal.fontHud};
          font-size: 11.5px;
          font-weight: 600;
          background: ${pal.accentDim};
          color: ${pal.textMain};
          border: 1px solid ${pal.border};
        }
        .wimsf-exp-bar-list {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }
        .wimsf-exp-bar-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 12px;
          font-weight: 600;
          color: ${pal.textMain};
          margin-bottom: 4px;
        }
        .wimsf-exp-bar-num {
          font-family: ${pal.fontHud};
          font-size: 11px;
          color: ${pal.accent};
        }
        .wimsf-exp-bar-track {
          width: 100%;
          height: 7px;
          border-radius: 999px;
          overflow: hidden;
          background: ${pal.bgElevated};
          border: 1px solid ${pal.border};
        }
        .wimsf-exp-bar-fill {
          height: 100%;
          border-radius: 999px;
          background: ${pal.accent};
        }
        .wimsf-exp-check-list {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        .wimsf-exp-check-row {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          font-family: ${pal.fontInput};
          font-size: 12.5px;
          line-height: 1.45;
          color: ${pal.textMain};
        }
        .wimsf-exp-check-row.is-done {
          opacity: 0.65;
          text-decoration: line-through;
        }
        .wimsf-exp-check-mark {
          color: ${pal.accent};
          font-weight: 700;
          flex-shrink: 0;
        }
        .wimsf-exp-ref-wrap {
          text-align: center;
        }
        .wimsf-exp-ref-img {
          max-width: 100%;
          max-height: 300px;
          object-fit: contain;
          display: block;
          margin: 0 auto;
          border-radius: ${pal.radiusMd};
          border: 1px solid ${pal.border};
        }
        .wimsf-exp-ref-frame {
          position: relative;
          isolation: isolate;
          width: 100%;
          aspect-ratio: 16 / 9;
          max-height: 300px;
          overflow: hidden;
          border-radius: ${pal.radiusMd};
          border: 1px solid ${pal.border};
          background: ${pal.bgOuter};
        }
        .wimsf-exp-ref-cap {
          margin: 8px 0 0;
          font-family: ${pal.fontInput};
          font-size: 11.5px;
          color: ${pal.textMuted};
          font-style: italic;
        }
        .wimsf-exp-footer {
          margin-top: 18px;
          padding-top: 11px;
          border-top: 1px solid ${pal.border};
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          font-family: ${pal.fontHud};
          font-size: 10px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: ${pal.textDim};
        }
      </style>

      ${bgLayerHtml}
      <div class="wimsf-exp-shell">
        ${bannerHtml}
        ${headerHtml}
        ${columnsHtml}
        <footer class="wimsf-exp-footer">
          <span>WHERE'S MY FICHA // ${modeLabel}</span>
          <span>${escapeHtml(stampDate)}</span>
        </footer>
      </div>
    </div>
  `;

  return { html, width: logicalWidth };
}

/**
 * Espera a que fuentes web/locales e imágenes/emojis del escenario off-screen estén decodificados.
 */
async function waitForStageAssetsReady(stageEl: HTMLElement): Promise<void> {
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1800)),
      ]);
    }
  } catch {
    // Continuar con las fuentes ya listas
  }

  const imgs = Array.from(stageEl.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 2200);
          const done = () => {
            clearTimeout(timer);
            resolve();
          };
          if (!img.getAttribute('src')) {
            done();
            return;
          }
          if (img.complete && img.naturalWidth > 0) {
            if (typeof img.decode === 'function') {
              img.decode().then(done).catch(done);
            } else {
              done();
            }
            return;
          }
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        }),
    ),
  );
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error('El navegador no pudo codificar la imagen generada.'));
      },
      mimeType,
      quality,
    );
  });
}

async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    const buf = await blob.arrayBuffer();
    return new Uint8Array(buf);
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer el PNG.'));
    reader.readAsArrayBuffer(blob);
  });
}

export function buildUnifiedExportFilename(rawChar: any, extension: UnifiedExportFormat): string {
  const char = unwrapRaw(rawChar) || {};
  const rawName = String(char?.basics?.fullName || char?.name || 'ficha');
  const safe = rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `${safe || 'ficha'}_ficha_a.${extension}`;
}

/**
 * Captura la Ficha A editorial mediante `@zumer/snapdom` y genera PNG, WebP o PDF lossless (`pdf-lib`).
 */
export async function renderUnifiedSheetVisual(
  rawChar: any,
  options: UnifiedVisualExportOptions = {},
): Promise<UnifiedVisualExportResult> {
  if (typeof document === 'undefined' || !document.body) {
    throw new Error('No hay DOM disponible para renderizar la Ficha A.');
  }

  const format: UnifiedExportFormat = options.format || 'png';
  const requestedScale: TierlistVisualScale = options.scale || 2;
  const { html, width } = buildUnifiedSheetExportHtml(rawChar, options);

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText =
    'position:fixed;left:-99999px;top:0;pointer-events:none;z-index:-1;opacity:1;visibility:visible;';
  host.innerHTML = html;
  document.body.appendChild(host);

  try {
    const rootEl = host.firstElementChild as HTMLElement | null;
    if (!rootEl) {
      throw new Error('No se pudo construir el escenario de exportación de la Ficha A.');
    }

    await waitForStageAssetsReady(rootEl);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const rect = rootEl.getBoundingClientRect();
    const logicalW = Math.max(320, Math.round(rect.width || width));
    const logicalH = Math.max(200, Math.round(rect.height || rootEl.scrollHeight || 700));
    const { effectiveScale, clamped } = resolveSafeExportScale(logicalW, logicalH, requestedScale);

    await bakeAbsoluteCroppedImagesInStage(rootEl, effectiveScale);
    await new Promise((resolve) => requestAnimationFrame(resolve));

    const { snapdom } = await import('@zumer/snapdom');
    const capture = await snapdom(rootEl, {
      scale: effectiveScale,
      dpr: 1,
      backgroundColor: null,
      embedFonts: true,
      reconcile: true,
      compress: false,
      fast: true,
      invalidate: true,
    });

    const finalCanvas = await capture.toCanvas();

    if (format === 'webp') {
      const blob = await canvasToBlob(finalCanvas, 'image/webp', 0.94);
      return {
        canvas: finalCanvas,
        blob,
        mimeType: 'image/webp',
        extension: 'webp',
        width: finalCanvas.width,
        height: finalCanvas.height,
        effectiveScale,
        clampedScale: clamped,
      };
    }

    const pngBlob = await canvasToBlob(finalCanvas, 'image/png');

    if (format === 'pdf') {
      const pngBytes = await blobToUint8Array(pngBlob);
      const charName = String(unwrapRaw(rawChar)?.basics?.fullName || unwrapRaw(rawChar)?.name || 'Ficha A');
      const pdfBlob = await buildLosslessPdfFromPngBytes(
        pngBytes,
        finalCanvas.width,
        finalCanvas.height,
        effectiveScale,
        charName,
      );
      return {
        canvas: finalCanvas,
        blob: pdfBlob,
        mimeType: 'application/pdf',
        extension: 'pdf',
        width: finalCanvas.width,
        height: finalCanvas.height,
        effectiveScale,
        clampedScale: clamped,
      };
    }

    return {
      canvas: finalCanvas,
      blob: pngBlob,
      mimeType: 'image/png',
      extension: 'png',
      width: finalCanvas.width,
      height: finalCanvas.height,
      effectiveScale,
      clampedScale: clamped,
    };
  } finally {
    host.remove();
  }
}

export { triggerBlobDownload, copyPngBlobToClipboard };
