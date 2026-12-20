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
import {
  resolveSafeExportScale,
  buildLosslessPdfFromPngBytes,
  triggerBlobDownload,
  copyPngBlobToClipboard,
  type TierlistVisualScale,
} from '@features/tierlist/tierlistVisualExporter.ts';

export type UnifiedExportPreset = 'complete' | 'compact';
export type UnifiedExportTheme = 'theme' | 'dark' | 'light';
export type UnifiedExportFormat = 'png' | 'webp' | 'pdf';

export interface UnifiedVisualExportOptions {
  preset?: UnifiedExportPreset;
  theme?: UnifiedExportTheme;
  format?: UnifiedExportFormat;
  scale?: TierlistVisualScale;
  includeImages?: boolean;
  hideTierBadge?: boolean;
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

  // Convertir etiquetas HTML de formato seguro heredadas (<b>, <i>, <u>, <s>, <p>, <br>, <li>)
  // a su forma canónica antes de pasar por parseMarkdownToHtml (que preserva <span style="color:..."> y escapa el resto).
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

  let html = parseMarkdownToHtml(text);

  // Asegurar carga síncrona/eager (y crossorigin para URLs externas) en emojis personalizados para SnapDOM
  html = html.replace(
    /<img class="custom-inline-emoji"([^>]*?)loading="lazy"([^>]*?)\/?>/gi,
    (_m, pre, post) => {
      const attrs = `${pre}loading="eager" decoding="sync"${post}`;
      const isExternal = /src="https?:\/\//i.test(attrs) && !/crossorigin=/i.test(attrs);
      return `<img class="custom-inline-emoji"${attrs}${isExternal ? ' crossorigin="anonymous"' : ''}/>`;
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
  const includeImages = options.includeImages !== false;
  const hideTierBadge = Boolean(options.hideTierBadge);

  const pal = resolveUnifiedExportPalette(theme);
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
  const avatarTransform = isSquarePortrait
    ? (b.iconTransform || 'width:100%;height:100%;object-fit:cover;display:block;')
    : (b.avatarTransform || 'width:100%;height:100%;object-fit:cover;display:block;');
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
          style="${escapeHtml(b.bannerTransform || 'width:100%;height:100%;object-fit:cover;display:block;')}" />
      </div>
    `
    : '';

  // ── 2. Cabecera editorial (idéntica a la barra de 5 bloques de Ficha A) ──
  const headerFields: Array<{ label: string; html: string; italic?: boolean }> = [];
  if (roleHtml) headerFields.push({ label: 'Clase / Rol', html: roleHtml });
  if (raceHtml) headerFields.push({ label: 'Especie / Raza', html: raceHtml });
  if (alignmentHtml) headerFields.push({ label: 'Alineamiento', html: alignmentHtml });
  if (aliasHtml) headerFields.push({ label: 'Título / Alias', html: `«${aliasHtml}»`, italic: true });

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
              ? `<div class="wimsf-exp-icon-box"><img src="${escapeHtml(iconUrl)}" alt=""${imgCrossOrigin(iconUrl)} style="${escapeHtml(b.iconTransform || 'width:100%;height:100%;object-fit:cover;display:block;')}" /></div>`
              : ''
          }
          <div class="wimsf-exp-title-text">
            <span class="wimsf-exp-hlabel">Nombre del Personaje</span>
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

  // ── 3. Atributos y Escala de Poder ──
  const powerStats: Array<{ label: string; html: string; highlight?: boolean }> = [];
  const tierVal = ps.tier || ps.overallTier;
  if (!hideTierBadge && hasVisibleContent(tierVal)) {
    powerStats.push({ label: 'Tier General', html: formatUnifiedExportRichText(tierVal), highlight: true });
  }
  const apVal = ps.strikingStrength || ps.dc;
  if (hasVisibleContent(apVal)) powerStats.push({ label: 'Potencia (AP)', html: formatUnifiedExportRichText(apVal) });
  if (hasVisibleContent(ps.speed)) powerStats.push({ label: 'Velocidad', html: formatUnifiedExportRichText(ps.speed) });
  if (hasVisibleContent(ps.durability)) powerStats.push({ label: 'Durabilidad', html: formatUnifiedExportRichText(ps.durability) });
  if (hasVisibleContent(ps.range)) powerStats.push({ label: 'Rango', html: formatUnifiedExportRichText(ps.range) });
  if (hasVisibleContent(ps.stamina)) powerStats.push({ label: 'Estamina', html: formatUnifiedExportRichText(ps.stamina) });

  const statsBoxHtml =
    powerStats.length > 0
      ? buildSectionBox(
          'Atributos & Escala de Poder',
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
        )
      : '';

  // ── 4. Habilidades & Poderes ──
  const visibleSkills = skills
    .map((sk) => ({
      title: formatUnifiedExportRichText(sk.title || sk.name),
      summary: formatUnifiedExportRichText(sk.summary || sk.description),
    }))
    .filter((sk) => sk.title || sk.summary);

  const skillsToShow = preset === 'compact' ? visibleSkills.slice(0, 4) : visibleSkills;
  const skillsBoxHtml =
    skillsToShow.length > 0
      ? buildSectionBox(
          'Habilidades & Poderes',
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
        )
      : '';

  // ── 5. Armas & Ataques ──
  const visibleWeapons = weapons
    .map((w) => ({
      name: formatUnifiedExportRichText(w.name),
      type: formatUnifiedExportRichText(w.weaponType || w.type),
      desc: formatUnifiedExportRichText(w.description),
    }))
    .filter((w) => w.name || w.type || w.desc);

  const weaponsToShow = preset === 'compact' ? visibleWeapons.slice(0, 3) : visibleWeapons;
  const weaponsBoxHtml =
    weaponsToShow.length > 0
      ? buildSectionBox(
          'Armas & Ataques',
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
        )
      : '';

  // ── 6. Inventario & Objetos ──
  const inventoryHtml = formatUnifiedExportRichText(ex.sentimentalItems);
  const inventoryBoxHtml =
    preset === 'complete' && inventoryHtml
      ? buildSectionBox(
          'Inventario & Objetos',
          `<div class="wimsf-exp-prose wimsf-rich">${inventoryHtml}</div>`,
        )
      : '';

  // ── 7. Identidad Visual (Retrato / Ícono) ──
  const portraitBoxHtml = avatarUrl
    ? buildSectionBox(
        'Identidad Visual',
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
      )
    : '';

  // ── 8. Rasgos Físicos ──
  const physicalTraits: Array<{ label: string; html: string }> = [];
  if (hasVisibleContent(bo.height)) physicalTraits.push({ label: 'Estatura', html: formatUnifiedExportRichText(bo.height) });
  const weightBuildRaw = [bo.weight, bo.build].filter((v) => hasVisibleContent(v)).join(' · ');
  if (weightBuildRaw) physicalTraits.push({ label: 'Peso / Complexión', html: formatUnifiedExportRichText(weightBuildRaw) });
  if (hasVisibleContent(bo.eyeColor)) physicalTraits.push({ label: 'Ojos', html: formatUnifiedExportRichText(bo.eyeColor) });
  if (hasVisibleContent(bo.hairColor)) physicalTraits.push({ label: 'Cabello', html: formatUnifiedExportRichText(bo.hairColor) });

  const physicalBoxHtml =
    physicalTraits.length > 0
      ? buildSectionBox(
          'Condición & Rasgos Físicos',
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
        )
      : '';

  // ── 9. Personalidad & Conducta ──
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
  const personalityBoxHtml =
    personalityParts.length > 0
      ? buildSectionBox('Personalidad & Rasgos', `<div class="wimsf-exp-stack">${personalityParts.join('')}</div>`)
      : '';

  // ── 10. Historia, Lore & Trasfondo ──
  const loreHtml = formatUnifiedExportRichText(be.originEvent);
  const loreBoxHtml =
    preset === 'complete' && loreHtml
      ? buildSectionBox(
          'Historia, Lore & Trasfondo',
          `<div class="wimsf-exp-prose wimsf-exp-lore wimsf-rich">${loreHtml}</div>`,
          'Crónica Completa',
        )
      : '';

  // ── 11. Citas Célebres & Lemas ──
  const quotesToShow = preset === 'compact' ? quotes.slice(0, 2) : quotes;
  const quotesBoxHtml =
    quotesToShow.length > 0
      ? buildSectionBox(
          'Citas Célebres & Lemas',
          `<div class="wimsf-exp-quote-list">${quotesToShow
            .map((q) => `<blockquote class="wimsf-exp-quote wimsf-rich">${formatUnifiedExportRichText(q)}</blockquote>`)
            .join('')}</div>`,
        )
      : '';

  // ── 12. Notas & Curiosidades ──
  const curiositiesHtml = formatUnifiedExportRichText(ex.curiosities);
  const curiositiesBoxHtml =
    preset === 'complete' && curiositiesHtml
      ? buildSectionBox(
          'Notas & Curiosidades',
          `<div class="wimsf-exp-prose wimsf-rich">${curiositiesHtml}</div>`,
        )
      : '';

  // ── Ensamblaje de columnas (equilibrado y sin columnas vacías) ──
  let columnsHtml = '';
  let logicalWidth = 1240;

  if (preset === 'compact') {
    logicalWidth = 960;
    const leftCompact = [portraitBoxHtml, statsBoxHtml, physicalBoxHtml].filter(Boolean).join('');
    const rightCompact = [personalityBoxHtml, skillsBoxHtml, weaponsBoxHtml, quotesBoxHtml].filter(Boolean).join('');
    const cols = [
      leftCompact ? `<div class="wimsf-exp-col">${leftCompact}</div>` : '',
      rightCompact ? `<div class="wimsf-exp-col">${rightCompact}</div>` : '',
    ].filter(Boolean);

    columnsHtml =
      cols.length > 0
        ? `<div class="wimsf-exp-grid" style="grid-template-columns: ${cols.length === 2 ? 'minmax(0, 0.92fr) minmax(0, 1.35fr)' : '1fr'};">${cols.join('')}</div>`
        : '';
  } else {
    const col1 = [statsBoxHtml, skillsBoxHtml, weaponsBoxHtml, inventoryBoxHtml].filter(Boolean).join('');
    const col2 = [portraitBoxHtml, physicalBoxHtml].filter(Boolean).join('');
    const col3 = [personalityBoxHtml, loreBoxHtml, quotesBoxHtml, curiositiesBoxHtml].filter(Boolean).join('');

    const activeCols: Array<{ weight: string; html: string }> = [];
    if (col1) activeCols.push({ weight: 'minmax(0, 1.02fr)', html: col1 });
    if (col2) activeCols.push({ weight: 'minmax(0, 1.05fr)', html: col2 });
    if (col3) activeCols.push({ weight: 'minmax(0, 1.25fr)', html: col3 });

    if (activeCols.length === 0) {
      columnsHtml = '';
    } else {
      const templateCols = activeCols.map((c) => c.weight).join(' ');
      columnsHtml = `<div class="wimsf-exp-grid" style="grid-template-columns: ${templateCols};">${activeCols
        .map((c) => `<div class="wimsf-exp-col">${c.html}</div>`)
        .join('')}</div>`;
    }
  }

  const stampDate = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' });
  const modeLabel = preset === 'compact' ? 'TARJETA DE PERSONAJE' : 'FICHA UNIFICADA · DOSSIER';

  const html = `
    <div class="wimsf-exp-root" data-unified-export-root="true" style="width: ${logicalWidth}px;">
      <style>
        .wimsf-exp-root {
          box-sizing: border-box;
          background: ${pal.bgOuter};
          color: ${pal.textMain};
          font-family: ${pal.fontBody};
          padding: 26px;
          -webkit-font-smoothing: antialiased;
          text-rendering: geometricPrecision;
        }
        .wimsf-exp-root *, .wimsf-exp-root *::before, .wimsf-exp-root *::after {
          box-sizing: border-box;
        }
        .wimsf-exp-shell {
          background: ${pal.bgCanvas};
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
          background: ${pal.bgCanvas};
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
          height: 1.3em;
          width: auto;
          max-width: 2.2em;
          display: inline-block;
          vertical-align: -0.24em;
          object-fit: contain;
          margin: 0 1px;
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
