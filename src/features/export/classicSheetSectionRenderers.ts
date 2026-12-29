/**
 * @file src/features/export/classicSheetSectionRenderers.ts
 * Fase 2 — Renderers editoriales ricos por sección para Ficha B (Clásica).
 *
 * Preserva:
 * - Emojis personalizados (:codigo:) y emojis nativos del sistema en títulos, campos y etiquetas.
 * - Formato enriquecido: colores (<span style="color:...">), negrita, cursiva, subrayado, tachado y alineación.
 * - Todos los parámetros canónicos de `schema.js` y `submodels.js` (ejes de personalidad, swatches de color,
 *   habilidades con coste/CD/duración/alcance/condición/debilidad, armas con rareza coloreada y habilidad vinculada,
 *   Power-Scaling completo con sub-velocidades/Hax/resistencias/hazañas, Extras con multimedia/galería, y Steam).
 */

import { DEFAULT_RARITY_COLORS } from '@app/constants.ts';
import { escapeHtml, sanitizeImageUrl } from '@core/security/sanitize.ts';
import { POWER_SCALING_LABELS } from '@features/characters/data/powerScalingDict.js';
import { formatUnifiedExportRichText } from './unifiedSheetVisualExporter.ts';
import { hasAbsoluteCropTransform, normalizeExportImgStyle } from './exportMediaFrame.ts';
import type { ClassicExportOrientation, ClassicExportSectionItem } from './classicSheetExportModel.ts';

export interface ClassicThemeTokens {
  bgOuter: string;
  bgCanvas: string;
  bgCard: string;
  border: string;
  accent: string;
  textMain: string;
  textMuted: string;
  textDim: string;
  fontDisplay: string;
  fontBody: string;
  radius: string;
}

const SKILL_TYPE_META: Record<string, { label: string; color: string }> = {
  active: { label: 'Activa', color: '#38bdf8' },
  passive: { label: 'Pasiva', color: '#22c55e' },
  ultimate: { label: 'Definitiva', color: '#f59e0b' },
  reaction: { label: 'Reacción', color: '#a855f7' },
  transformation: { label: 'Transformación', color: '#f43f5e' },
};

function rich(val: unknown): string {
  return formatUnifiedExportRichText(val);
}

/**
 * Formatea texto en línea preservando emojis (:shortcode: y nativos) y colores sin saltos de párrafo extra.
 */
export function richInline(val: unknown): string {
  const html = formatUnifiedExportRichText(val);
  if (!html) return '';
  return html.replace(/^<p[^>]*>([\s\S]*?)<\/p>$/i, '$1');
}

function safeAsset(raw: unknown): string {
  const safe = sanitizeImageUrl(String(raw || '').trim());
  if (!safe) return '';
  try {
    const app = (window as any)?.Alpine?.store?.('app');
    if (typeof app?.getOptimizedImageUrl === 'function') {
      return sanitizeImageUrl(app.getOptimizedImageUrl(safe)) || safe;
    }
  } catch {
    // Fallback
  }
  return safe;
}

function renderFieldBlock(label: string, rawVal: unknown, tokens: ClassicThemeTokens): string {
  const html = rich(rawVal);
  if (!html) return '';
  return `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
    <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:6px;">${escapeHtml(label)}</div>
    <div style="font-size:13.5px;line-height:1.58;color:${tokens.textMain};word-break:break-word;">${html}</div>
  </div>`;
}

function renderKeyValueGrid(
  pairs: Array<[string, unknown, string?]>,
  tokens: ClassicThemeTokens,
  cols = 2
): string {
  const items = pairs
    .map(([label, val, swatchHex]) => {
      const html = richInline(val);
      if (!html) return '';
      const safeHex =
        swatchHex && /^#[0-9a-f]{3,8}$/i.test(swatchHex.trim())
          ? `<span style="display:inline-block;width:11px;height:11px;border-radius:2px;background:${escapeHtml(swatchHex.trim())};border:1px solid ${tokens.border};vertical-align:middle;margin-right:6px;"></span>`
          : '';
      return `<div style="padding:10px 12px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
        <div style="font-size:9.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${tokens.textMuted};margin-bottom:3px;">${escapeHtml(label)}</div>
        <div style="font-size:13px;font-weight:600;color:${tokens.textMain};word-break:break-word;">${safeHex}${html}</div>
      </div>`;
    })
    .filter(Boolean);
  if (items.length === 0) return '';
  return `<div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:10px;">${items.join('')}</div>`;
}

function renderBadgeRow(tags: unknown[], tokens: ClassicThemeTokens, accentColor?: string): string {
  const clean = (Array.isArray(tags) ? tags : [])
    .map((t) => richInline(t))
    .filter(Boolean);
  if (clean.length === 0) return '';
  const borderCol = accentColor || tokens.border;
  return `<div style="display:flex;flex-wrap:wrap;gap:6px;">${clean
    .map(
      (html) =>
        `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;font-size:11px;font-weight:600;border:1px solid ${borderCol};color:${tokens.textMain};background:${tokens.bgOuter};border-radius:${tokens.radius};">${html}</span>`
    )
    .join('')}</div>`;
}

function resolvePowerLabel(code: unknown, customNote?: unknown): string {
  const raw = String(code || '').trim();
  const custom = String(customNote || '').trim();
  const dictLabel = raw ? ((POWER_SCALING_LABELS as Record<string, string>)[raw] || raw) : '';
  if (dictLabel && custom) return `${dictLabel} — ${custom}`;
  return dictLabel || custom;
}

// ── Secciones Personalizadas (Custom Tabs — soporte completo de todos los bloques del Estudio) ──

const RARITY_KEY_META: Record<string, { label: string; color: string }> = {
  comun: { label: 'Común', color: '#94a3b8' },
  poco_comun: { label: 'Poco común', color: '#22c55e' },
  raro: { label: 'Raro', color: '#38bdf8' },
  epico: { label: 'Épico', color: '#a855f7' },
  legendario: { label: 'Legendario', color: '#f59e0b' },
  mitico: { label: 'Mítico', color: '#f43f5e' },
};

function getFieldColSpan(width: unknown, type: string): number {
  if (['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar', 'matrix', 'columns', 'collection', 'card', 'group', 'toggle', 'tabs'].includes(type)) {
    return 12;
  }
  switch (width) {
    case 'quarter':
      return 3;
    case 'third':
      return 4;
    case 'half':
      return 6;
    case 'two-thirds':
      return 8;
    case 'three-quarters':
      return 9;
    default:
      return 12;
  }
}

function buildCustomTypographyStyle(f: Record<string, unknown>, fallbackColor?: string): string {
  const styles: string[] = [];
  if (typeof f.textAlign === 'string' && ['left', 'center', 'right', 'justify'].includes(f.textAlign)) {
    styles.push(`text-align:${f.textAlign};`);
  }
  if (typeof f.textColor === 'string' && f.textColor.trim()) {
    styles.push(`color:${escapeHtml(f.textColor.trim())};`);
  } else if (fallbackColor) {
    styles.push(`color:${fallbackColor};`);
  }
  const px = Number(f.fontSizePx);
  if (Number.isFinite(px) && px >= 9 && px <= 72) {
    styles.push(`font-size:${Math.round(px)}px;`);
  } else if (f.fontSize === 'sm') {
    styles.push('font-size:12px;');
  } else if (f.fontSize === 'lg') {
    styles.push('font-size:16px;');
  }
  const lh = Number(f.lineHeight);
  if (Number.isFinite(lh) && lh >= 1 && lh <= 3) {
    styles.push(`line-height:${lh};`);
  }
  if (f.textBold) styles.push('font-weight:700;');
  if (f.textItalic) styles.push('font-style:italic;');
  if (f.textUnderline && f.textStrike) styles.push('text-decoration:underline line-through;');
  else if (f.textUnderline) styles.push('text-decoration:underline;');
  else if (f.textStrike) styles.push('text-decoration:line-through;');
  return styles.join('');
}

function resolveLinkedCharLabels(links: unknown): string[] {
  if (!Array.isArray(links) || links.length === 0) return [];
  let charList: any[] = [];
  try {
    const store = (window as any)?.Alpine?.store?.('characters');
    if (Array.isArray(store?.list)) charList = store.list;
  } catch {
    // ignore
  }
  return links
    .map((lk: any) => {
      if (typeof lk === 'string') {
        const hit = charList.find((c) => c?.id === lk);
        return hit?.basics?.fullName || hit?.name || lk;
      }
      if (lk && typeof lk === 'object') {
        const hit = lk.charId ? charList.find((c) => c?.id === lk.charId) : null;
        return hit?.basics?.fullName || hit?.name || lk.name || lk.label || '';
      }
      return '';
    })
    .filter(Boolean);
}

function renderInlineLinksFooter(links: unknown, tokens: ClassicThemeTokens): string {
  const names = resolveLinkedCharLabels(links);
  if (names.length === 0) return '';
  return `<div style="margin-top:8px;padding-top:6px;border-top:1px dashed ${tokens.border};display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
    <span style="font-size:9.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${tokens.textMuted};">Vínculos:</span>
    ${renderBadgeRow(names.map((n) => `@${n}`), tokens, tokens.accent)}
  </div>`;
}

function getCustomAspectCss(aspectRatio: unknown): string {
  switch (aspectRatio) {
    case '1/1':
      return 'aspect-ratio:1/1;';
    case '3/4':
      return 'aspect-ratio:3/4;';
    case '4/3':
      return 'aspect-ratio:4/3;';
    case '16/9':
      return 'aspect-ratio:16/9;';
    case '21/9':
      return 'aspect-ratio:21/9;';
    default:
      return '';
  }
}

function renderCustomSingleField(
  f: Record<string, unknown>,
  tokens: ClassicThemeTokens,
  includeImages: boolean,
  sectionAccent: string
): string {
  const type = String(f.type || 'textarea');
  const label = String(f.label || '').trim();
  const fieldAccent = (typeof f.color === 'string' && f.color.trim()) || sectionAccent || tokens.accent;

  // 1. Contenedor Tarjeta / Grupo ('card' o legado 'group')
  if ((type === 'card' || type === 'group') && Array.isArray(f.fields)) {
    const inner = renderCustomFieldsHtml(f.fields, tokens, includeImages, fieldAccent, true);
    const subtitle = String(f.cardSubtitle || '').trim();
    if (!inner && !subtitle) return '';
    const cardCol = (typeof f.cardColor === 'string' && f.cardColor.trim()) || fieldAccent;
    const styleKind = String(f.cardStyle || 'framed');
    const barSide = String(f.cardBarSide || 'left');
    const showHeader = f.showHeader !== false && (Boolean(label) || Boolean(subtitle));
    const iconUrl = includeImages && typeof f.cardCustomIconUrl === 'string' ? safeAsset(f.cardCustomIconUrl) : '';
    const iconTransform = normalizeExportImgStyle(
      f.cardCustomIconTransform,
      'width:100%;height:100%;object-fit:contain;display:block;'
    );
    const borderCss =
      styleKind === 'transparent'
        ? `${barSide === 'top' ? `border-top:3px solid ${escapeHtml(cardCol)};padding-top:12px;` : `border-left:3px solid ${escapeHtml(cardCol)};padding-left:14px;`}`
        : `padding:16px 18px;background:${tokens.bgCard};border:1px solid ${tokens.border};${barSide === 'top' ? `border-top:3px solid ${escapeHtml(cardCol)};` : `border-left:3px solid ${escapeHtml(cardCol)};`}border-radius:${tokens.radius};`;

    return `<section style="${borderCss}display:flex;flex-direction:column;gap:12px;">
      ${
        showHeader
          ? `<div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid ${tokens.border};padding-bottom:8px;">
              ${iconUrl ? `<div style="position:relative;isolation:isolate;width:22px;height:22px;overflow:hidden;border-radius:4px;flex-shrink:0;"><img src="${escapeHtml(iconUrl)}" alt="" style="${escapeHtml(iconTransform)}" /></div>` : ''}
              <div style="min-width:0;flex:1;">
                ${label ? `<div style="font-family:${tokens.fontDisplay};font-size:15px;font-weight:700;color:${escapeHtml(cardCol)};line-height:1.25;">${richInline(label)}</div>` : ''}
                ${subtitle ? `<div style="font-size:11.5px;color:${tokens.textMuted};margin-top:2px;">${richInline(subtitle)}</div>` : ''}
              </div>
            </div>`
          : ''
      }
      ${inner}
    </section>`;
  }

  // 2. Acordeón / Desplegable ('toggle') -> siempre desplegado al exportar para no perder contenido
  if (type === 'toggle' && Array.isArray(f.fields)) {
    const inner = renderCustomFieldsHtml(f.fields, tokens, includeImages, fieldAccent, true);
    if (!inner) return '';
    return `<section style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:10px;">
      ${label ? `<div style="font-size:13px;font-weight:700;color:${escapeHtml(fieldAccent)};border-bottom:1px solid ${tokens.border};padding-bottom:6px;">▸ ${richInline(label)}</div>` : ''}
      ${inner}
    </section>`;
  }

  // 3. Columnas reales respetando los pesos configurados (ej. 35/65, 50/50, 33/33/33)
  if (type === 'columns' && Array.isArray(f.columns)) {
    const rawCols = (f.columns as Array<Record<string, unknown>>)
      .map((c) => ({
        weight: Math.max(10, Math.round(Number(c?.width) || 50)),
        html: renderCustomFieldsHtml(c?.fields, tokens, includeImages, fieldAccent, false),
      }))
      .filter((c) => Boolean(c.html));
    if (rawCols.length === 0) return '';
    const templateCols = rawCols.map((c) => `minmax(0,${c.weight}fr)`).join(' ');
    return `<div style="display:grid;grid-template-columns:${templateCols};gap:12px;align-items:stretch;">
      ${rawCols
        .map((c) => `<div style="display:flex;flex-direction:column;gap:10px;min-width:0;">${c.html}</div>`)
        .join('')}
    </div>`;
  }

  // 4. Fases / Sub-pestañas ('tabs') -> imprime cada fase con contenido para no perder información
  if (type === 'tabs' && Array.isArray(f.tabs)) {
    const tabColor = (typeof f.tabsColor === 'string' && f.tabsColor.trim()) || fieldAccent;
    const renderedTabs = (f.tabs as Array<Record<string, unknown>>)
      .map((tab) => {
        const inner = renderCustomFieldsHtml(tab?.fields, tokens, includeImages, tabColor, true);
        if (!inner) return '';
        return `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-top:2px solid ${escapeHtml(tabColor)};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:11.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(tabColor)};">${richInline(String(tab?.label || 'Fase'))}</div>
          ${inner}
        </div>`;
      })
      .filter(Boolean);
    if (renderedTabs.length === 0) return '';
    return `<div style="display:flex;flex-direction:column;gap:10px;">
      ${label ? `<div style="font-family:${tokens.fontDisplay};font-size:15px;font-weight:700;color:${escapeHtml(tabColor)};">${richInline(label)}</div>` : ''}
      ${renderedTabs.join('')}
    </div>`;
  }

  // 5. Encabezados (H1 / H2 / H3)
  if (type === 'heading') {
    if (!label) return '';
    const level = Number(f.level) || 1;
    const defaultSize = level === 1 ? '19px' : level === 2 ? '16px' : '13.5px';
    const defaultColor = level === 1 ? escapeHtml(fieldAccent) : tokens.textMain;
    const typo = buildCustomTypographyStyle(f, defaultColor);
    return `<div style="font-family:${tokens.fontDisplay};font-size:${defaultSize};font-weight:700;line-height:1.3;${level === 1 ? `border-bottom:1px solid ${tokens.border};padding-bottom:6px;` : ''}${typo}">${richInline(label)}</div>`;
  }

  // 6. Texto libre ('text_block')
  if (type === 'text_block') {
    const textHtml = rich(f.value);
    if (!textHtml) return '';
    const typo = buildCustomTypographyStyle(f, tokens.textMain);
    return `<div style="font-size:13.5px;line-height:1.6;word-break:break-word;${typo}">${textHtml}</div>`;
  }

  // 7. Nota destacada ('callout')
  if (type === 'callout') {
    const val = f.value || (f.locked ? f.placeholder : '');
    const body = rich(val);
    if (!body && !label) return '';
    const typo = buildCustomTypographyStyle(f, tokens.textMain);
    return `<div style="padding:12px 15px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-left:3px solid ${escapeHtml(fieldAccent)};border-radius:${tokens.radius};">
      ${label ? `<div style="font-size:10.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};margin-bottom:${body ? '5px' : '0'};">${richInline(label)}</div>` : ''}
      ${body ? `<div style="font-size:13px;line-height:1.58;word-break:break-word;${typo}">${body}</div>` : ''}
      ${renderInlineLinksFooter(f.links, tokens)}
    </div>`;
  }

  // 8. Divisor / Barra de acento / Espaciador
  if (type === 'divider') {
    const barCol = (typeof f.barColor === 'string' && f.barColor.trim()) || tokens.border;
    const thick = Math.max(1, Math.min(8, Number(f.barThickness) || 1));
    const st = String(f.barStyle || 'solid');
    if (label) {
      return `<div style="display:flex;align-items:center;gap:10px;padding:4px 0;">
        <div style="flex:1;border-top:${thick}px ${escapeHtml(st)} ${escapeHtml(barCol)};"></div>
        <span style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.textMuted};">${richInline(label)}</span>
        <div style="flex:1;border-top:${thick}px ${escapeHtml(st)} ${escapeHtml(barCol)};"></div>
      </div>`;
    }
    return `<div style="border-top:${thick}px ${escapeHtml(st)} ${escapeHtml(barCol)};margin:4px 0;"></div>`;
  }
  if (type === 'accent_bar') {
    const barCol = (typeof f.barColor === 'string' && f.barColor.trim()) || fieldAccent;
    const thick = Math.max(2, Math.min(10, Number(f.barThickness) || 3));
    const note = richInline(f.value);
    return `<div style="display:flex;flex-direction:column;gap:5px;">
      <div style="height:${thick}px;background:${escapeHtml(barCol)};border-radius:999px;"></div>
      ${note ? `<div style="font-size:11.5px;color:${tokens.textMuted};">${note}</div>` : ''}
    </div>`;
  }
  if (type === 'spacer') {
    return `<div style="height:10px;"></div>`;
  }

  // 9. Imagen individual ('image')
  if (type === 'image') {
    if (!includeImages) return '';
    const rawImg = String(f.imageUrl || f.dataUrl || f.value || '').trim();
    const safe = safeAsset(rawImg);
    if (!safe) return '';
    const fit = f.imageFit === 'contain' ? 'contain' : 'cover';
    const aspectCss = getCustomAspectCss(f.aspectRatio);
    const hasAbsCrop = hasAbsoluteCropTransform(f.imageTransform);
    const effectiveAspectCss = aspectCss || (hasAbsCrop ? 'aspect-ratio:16/9;' : '');
    const imgStyle = normalizeExportImgStyle(
      f.imageTransform,
      `width:100%;height:${effectiveAspectCss ? '100%' : 'auto'};max-height:420px;object-fit:${fit};display:block;`
    );
    return `<div style="overflow:hidden;border:1px solid ${tokens.border};border-radius:${tokens.radius};background:${tokens.bgCard};">
      ${label ? `<div style="padding:8px 12px;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};border-bottom:1px solid ${tokens.border};">${richInline(label)}</div>` : ''}
      <div style="position:relative;isolation:isolate;width:100%;overflow:hidden;${effectiveAspectCss || 'max-height:380px;'}background:${tokens.bgOuter};">
        <img src="${escapeHtml(safe)}" alt="" style="${escapeHtml(imgStyle)}" />
      </div>
    </div>`;
  }

  // 10. Galería visual ('gallery')
  if (type === 'gallery') {
    if (!includeImages || !Array.isArray(f.items)) return '';
    const imgs = (f.items as any[])
      .map((it) => ({
        url: safeAsset(typeof it === 'string' ? it : it?.url || it?.dataUrl || it?.imageUrl),
        caption: typeof it === 'object' ? String(it?.caption || it?.title || '') : '',
        transform: typeof it === 'object' ? it?.imageTransform : '',
      }))
      .filter((it) => Boolean(it.url));
    if (imgs.length === 0) return '';
    const cols = Math.max(2, Math.min(4, Number(f.columns) || 3));
    return `<div style="display:flex;flex-direction:column;gap:8px;">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};">${richInline(label)}</div>` : ''}
      <div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:8px;">
        ${imgs
          .map(
            (g) => `<div style="overflow:hidden;border:1px solid ${tokens.border};border-radius:${tokens.radius};background:${tokens.bgCard};">
              <div style="position:relative;isolation:isolate;width:100%;height:140px;overflow:hidden;background:${tokens.bgOuter};">
                <img src="${escapeHtml(g.url)}" alt="" style="${escapeHtml(normalizeExportImgStyle(g.transform, 'width:100%;height:100%;object-fit:cover;display:block;'))}" />
              </div>
              ${g.caption ? `<div style="padding:5px 8px;font-size:10.5px;color:${tokens.textMuted};">${richInline(g.caption)}</div>` : ''}
            </div>`
          )
          .join('')}
      </div>
    </div>`;
  }

  // 11. Medidor / Barra ('stat')
  if (type === 'stat') {
    const cur = Number(f.current ?? 0);
    const max = Math.max(1, Number(f.max ?? 100));
    const pct = Math.max(0, Math.min(100, Math.round((cur / max) * 100)));
    const unit = String(f.unit || '').trim();
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px;">
        <span style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};">${richInline(label || 'Medidor')}</span>
        <span style="font-family:monospace;font-size:12px;font-weight:700;color:${tokens.textMain};">${cur} / ${max}${unit ? ` ${escapeHtml(unit)}` : ''}</span>
      </div>
      <div style="height:6px;background:${tokens.border};border-radius:999px;overflow:hidden;">
        <div style="height:100%;width:${pct}%;background:${escapeHtml(fieldAccent)};"></div>
      </div>
    </div>`;
  }

  // 12. Escala / Eje ('scale')
  if (type === 'scale') {
    const mode = String(f.mode || 'discrete');
    const min = Number(f.min ?? (mode === 'continuous' ? 0 : 1));
    const max = Number(f.max ?? (mode === 'continuous' ? 100 : 5));
    const val = Number(f.value ?? Math.round((min + max) / 2));
    const pct = Math.max(0, Math.min(100, Math.round(((val - min) / Math.max(1, max - min)) * 100)));
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};margin-bottom:6px;">${richInline(label)}</div>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:11px;color:${tokens.textMuted};margin-bottom:5px;">
        <span>${richInline(f.leftLabel || '')}</span>
        <span style="font-family:monospace;font-weight:700;color:${escapeHtml(fieldAccent)};">${mode === 'continuous' ? `${val}%` : `${val} / ${max}`}</span>
        <span>${richInline(f.rightLabel || '')}</span>
      </div>
      <div style="height:6px;background:${tokens.border};border-radius:999px;overflow:hidden;">
        <div style="height:100%;width:${pct}%;background:${escapeHtml(fieldAccent)};"></div>
      </div>
    </div>`;
  }

  // 13. Puntuación con estrellas ('rating')
  if (type === 'rating') {
    const max = Math.max(1, Math.min(10, Number(f.max) || 5));
    const val = Math.max(0, Math.min(max, Math.round(Number(f.value) || 0)));
    const stars = Array.from({ length: max }, (_, idx) =>
      `<span style="color:${idx < val ? escapeHtml(fieldAccent) : tokens.border};font-size:16px;line-height:1;">${idx < val ? '★' : '☆'}</span>`
    ).join('');
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;align-items:center;justify-content:space-between;gap:10px;">
      ${label ? `<span style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};">${richInline(label)}</span>` : ''}
      <div style="display:inline-flex;align-items:center;gap:3px;">${stars}<span style="margin-left:6px;font-family:monospace;font-size:11px;color:${tokens.textMuted};">${val}/${max}</span></div>
    </div>`;
  }

  // 14. Checklist ('checklist')
  if (type === 'checklist' && Array.isArray(f.items)) {
    const items = (f.items as any[]).filter((it) => it && String(it.text || '').trim());
    if (items.length === 0) return '';
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:6px;">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};margin-bottom:2px;">${richInline(label)}</div>` : ''}
      ${items
        .map((it) => {
          const done = Boolean(it.done || it.checked);
          return `<div style="display:flex;align-items:flex-start;gap:8px;font-size:13px;line-height:1.45;color:${done ? tokens.textMuted : tokens.textMain};${done ? 'text-decoration:line-through;opacity:0.8;' : ''}">
            <span style="color:${done ? escapeHtml(fieldAccent) : tokens.textDim};font-weight:700;flex-shrink:0;">${done ? '☑' : '☐'}</span>
            <span>${richInline(it.text)}</span>
          </div>`;
        })
        .join('')}
    </div>`;
  }

  // 15. Ranking / Prioridades ('ranking')
  if (type === 'ranking' && Array.isArray(f.items)) {
    const items = (f.items as any[]).map((it) => String(typeof it === 'string' ? it : it?.text || '').trim()).filter(Boolean);
    if (items.length === 0) return '';
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:5px;">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};margin-bottom:2px;">${richInline(label)}</div>` : ''}
      ${items
        .map(
          (text, idx) => `<div style="display:flex;align-items:baseline;gap:8px;font-size:13px;color:${tokens.textMain};">
            <span style="font-family:monospace;font-size:11px;font-weight:700;color:${escapeHtml(fieldAccent)};width:18px;flex-shrink:0;">${idx + 1}.</span>
            <span>${richInline(text)}</span>
          </div>`
        )
        .join('')}
    </div>`;
  }

  // 16. Tabla / Matriz ('matrix')
  if (type === 'matrix' && Array.isArray(f.rows)) {
    const cols = Array.isArray(f.columns) ? (f.columns as string[]) : [];
    const rows = (f.rows as any[]).filter(
      (r) =>
        r &&
        (String(r.label || '').trim() ||
          (Array.isArray(r.cells) && r.cells.some((c: unknown) => Boolean(String(c || '').trim()))))
    );
    if (rows.length === 0) return '';
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:8px;">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};">${richInline(label)}</div>` : ''}
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead>
          <tr>
            <th style="text-align:left;padding:6px 8px;border-bottom:1px solid ${tokens.border};color:${tokens.textMuted};font-size:10.5px;text-transform:uppercase;"></th>
            ${cols.map((c) => `<th style="text-align:left;padding:6px 8px;border-bottom:1px solid ${tokens.border};color:${escapeHtml(fieldAccent)};font-size:10.5px;text-transform:uppercase;">${richInline(c)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) => `<tr>
                <td style="padding:6px 8px;border-bottom:1px solid ${tokens.border};font-weight:600;color:${tokens.textMain};">${richInline(r.label || '')}</td>
                ${cols
                  .map((_, ci) => `<td style="padding:6px 8px;border-bottom:1px solid ${tokens.border};color:${tokens.textMain};">${richInline(r.cells?.[ci] || '')}</td>`)
                  .join('')}
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>`;
  }

  // 17. Paleta de color ('color_palette')
  if (type === 'color_palette' && Array.isArray(f.swatches)) {
    const swatches = (f.swatches as any[]).filter((s) => s && s.hex);
    if (swatches.length === 0) return '';
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:8px;">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};">${richInline(label)}</div>` : ''}
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        ${swatches
          .map(
            (sw) => `<div style="display:inline-flex;align-items:center;gap:7px;padding:4px 9px;border:1px solid ${tokens.border};border-radius:${tokens.radius};background:${tokens.bgOuter};">
              <span style="width:14px;height:14px;border-radius:3px;background:${escapeHtml(String(sw.hex))};border:1px solid rgba(255,255,255,0.2);display:inline-block;"></span>
              <span style="font-size:11.5px;font-weight:600;color:${tokens.textMain};">${richInline(sw.label || '')}</span>
              <span style="font-size:10px;font-family:monospace;color:${tokens.textMuted};">${escapeHtml(String(sw.hex))}</span>
            </div>`
          )
          .join('')}
      </div>
    </div>`;
  }

  // 18. Etiquetas / Opción múltiple ('badge_select')
  if (type === 'badge_select') {
    const vals = Array.isArray(f.selectedValues) && f.selectedValues.length > 0
      ? f.selectedValues
      : String(f.value || '').trim()
        ? [f.value]
        : [];
    if (vals.length === 0) return '';
    const optColors = (f.optionColors && typeof f.optionColors === 'object' ? f.optionColors : {}) as Record<string, string>;
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};margin-bottom:7px;">${richInline(label)}</div>` : ''}
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${vals
          .map((v) => {
            const key = String(v || '');
            const col = optColors[key] || fieldAccent;
            return `<span style="display:inline-flex;align-items:center;padding:3px 10px;font-size:11.5px;font-weight:600;border:1px solid ${escapeHtml(col)};color:${escapeHtml(col)};background:${tokens.bgOuter};border-radius:${tokens.radius};">${richInline(key)}</span>`;
          })
          .join('')}
      </div>
    </div>`;
  }

  // 19. Selector desplegable ('dropdown') con descripción de opción y nota libre
  if (type === 'dropdown') {
    const val = String(f.value || '').trim();
    const note = String(f.customNote || '').trim();
    if (!val && !note) return '';
    const opts = Array.isArray(f.options) ? (f.options as any[]) : [];
    const matched = opts.find((o) => (typeof o === 'object' ? String(o?.label || '') : String(o || '')) === val);
    const optDesc = typeof matched === 'object' ? String(matched?.description || '').trim() : '';
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:4px;">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};">${richInline(label)}</div>` : ''}
      ${val ? `<div style="font-size:13.5px;font-weight:700;color:${tokens.textMain};">${richInline(val)}</div>` : ''}
      ${optDesc ? `<div style="font-size:12px;color:${tokens.textMuted};line-height:1.45;">${rich(optDesc)}</div>` : ''}
      ${note ? `<div style="font-size:12.5px;color:${tokens.textMain};line-height:1.5;border-top:1px dashed ${tokens.border};padding-top:5px;margin-top:3px;">${rich(note)}</div>` : ''}
    </div>`;
  }

  // 20. Vínculo a Ficha (@) ('char_link')
  if (type === 'char_link') {
    const names = resolveLinkedCharLabels(f.links);
    if (names.length === 0 && !String(f.value || '').trim()) return '';
    const tags = names.length > 0 ? names.map((n) => `@${n}`) : [String(f.value)];
    return `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};margin-bottom:7px;">${richInline(label)}</div>` : ''}
      ${renderBadgeRow(tags, tokens, fieldAccent)}
    </div>`;
  }

  // 21. Colección / Lista de tarjetas repetibles ('collection')
  if (type === 'collection' && Array.isArray(f.items)) {
    const items = (f.items as any[]).filter(Boolean);
    if (items.length === 0) return '';
    const cols = Number(f.layoutCols) === 2 ? 2 : 1;
    const itemCards = items
      .map((it) => {
        const img = includeImages ? safeAsset(it.imageUrl || it.imageDataUrl) : '';
        const itemCol = (typeof it.cardColor === 'string' && it.cardColor.trim()) || (typeof f.cardColor === 'string' && f.cardColor.trim()) || fieldAccent;
        const innerFields = Array.isArray(it.fields)
          ? renderCustomFieldsHtml(it.fields, tokens, includeImages, itemCol, true)
          : '';
        const metaParams = [
          it.cost ? `Coste: ${it.cost}` : '',
          it.cd ? `CD: ${it.cd}` : '',
          it.td ? `TD: ${it.td}` : '',
        ].filter(Boolean);
        const descHtml = it.description ? rich(it.description) : '';
        if (!it.title && !it.subtitle && !descHtml && !innerFields && !img) return '';
        return `<article style="padding:13px 15px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-left:3px solid ${escapeHtml(itemCol)};border-radius:${tokens.radius};display:flex;gap:12px;align-items:flex-start;">
          ${img ? `<img src="${escapeHtml(img)}" alt="" style="width:76px;height:76px;object-fit:cover;border:1px solid ${tokens.border};border-radius:${tokens.radius};flex-shrink:0;" />` : ''}
          <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px;">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;">
              ${it.title ? `<div style="font-family:${tokens.fontDisplay};font-size:15px;font-weight:700;color:${tokens.textMain};">${richInline(it.title)}</div>` : ''}
              ${it.tag ? `<span style="font-size:10px;font-weight:700;text-transform:uppercase;color:${escapeHtml(itemCol)};">${richInline(it.tag)}</span>` : ''}
            </div>
            ${it.subtitle ? `<div style="font-size:12px;color:${tokens.textMuted};">${richInline(it.subtitle)}</div>` : ''}
            ${metaParams.length > 0 ? renderBadgeRow(metaParams, tokens) : ''}
            ${descHtml ? `<div style="font-size:13px;line-height:1.55;color:${tokens.textMain};">${descHtml}</div>` : ''}
            ${innerFields}
          </div>
        </article>`;
      })
      .filter(Boolean);
    if (itemCards.length === 0) return '';
    return `<div style="display:flex;flex-direction:column;gap:8px;">
      ${label ? `<div style="font-size:10.5px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};">${richInline(label)}</div>` : ''}
      <div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:10px;">${itemCards.join('')}</div>
    </div>`;
  }

  // 22. Enlace / Audio / Video ('link', 'audio', 'video')
  if (type === 'link' || type === 'audio' || type === 'video') {
    const url = String(f.value || f.url || '').trim();
    const title = String(f.linkTitle || f.audioTitle || '').trim();
    if (!url && !title) return '';
    const kindLabel = type === 'audio' ? 'Audio' : type === 'video' ? 'Video' : 'Enlace';
    return `<div style="padding:11px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:3px;">
      <div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};">${richInline(label || kindLabel)}</div>
      ${title ? `<div style="font-size:13px;font-weight:600;color:${tokens.textMain};">${richInline(title)}</div>` : ''}
      ${url ? `<div style="font-size:11.5px;font-family:monospace;color:${tokens.textMuted};word-break:break-all;">${escapeHtml(url)}</div>` : ''}
    </div>`;
  }

  // 23. Tiempo / Coste ('time_cost') & Rareza ('rarity')
  if (type === 'time_cost') {
    const pills = [
      f.cost ? `Coste: ${f.cost}` : '',
      f.cd ? `CD: ${f.cd}` : '',
      f.td ? `Duración: ${f.td}` : '',
    ].filter(Boolean);
    if (pills.length === 0) return '';
    return `<div style="padding:11px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};margin-bottom:6px;">${richInline(label)}</div>` : ''}
      ${renderBadgeRow(pills, tokens)}
    </div>`;
  }
  if (type === 'rarity') {
    const rawKey = String(f.value || '').trim();
    if (!rawKey) return '';
    const meta = RARITY_KEY_META[rawKey.toLowerCase()] || {
      label: rawKey,
      color: (DEFAULT_RARITY_COLORS as Record<string, string>)[rawKey] || fieldAccent,
    };
    return `<div style="padding:11px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;align-items:center;justify-content:space-between;gap:10px;">
      <span style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${tokens.textMuted};">${richInline(label || 'Rareza')}</span>
      <span style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${escapeHtml(meta.color)};">${escapeHtml(meta.label)}</span>
    </div>`;
  }

  // 24. Número ('number')
  if (type === 'number') {
    const rawVal = f.value;
    if (rawVal === null || rawVal === undefined || String(rawVal).trim() === '') return '';
    const unit = String(f.unit || '').trim();
    return `<div style="padding:11px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
      ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};margin-bottom:4px;">${richInline(label)}</div>` : ''}
      <div style="font-family:monospace;font-size:16px;font-weight:700;color:${tokens.textMain};">${escapeHtml(String(rawVal))}${unit ? ` <span style="font-size:12px;color:${tokens.textMuted};font-weight:500;">${escapeHtml(unit)}</span>` : ''}</div>
    </div>`;
  }

  // 25. Por defecto: 'input', 'textarea', 'date', u otros campos de texto (soporta bloque protegido con placeholder)
  const rawText = String(f.value ?? '').trim() ? f.value : (f.locked ? f.placeholder : '');
  const html = rich(rawText);
  const linksHtml = renderInlineLinksFooter(f.links, tokens);
  if (!html && !linksHtml) return '';
  const typo = buildCustomTypographyStyle(f, tokens.textMain);
  return `<div style="padding:13px 15px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
    ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${escapeHtml(fieldAccent)};margin-bottom:6px;">${richInline(label)}</div>` : ''}
    ${html ? `<div style="font-size:13.5px;line-height:1.58;word-break:break-word;${typo}">${html}</div>` : ''}
    ${linksHtml}
  </div>`;
}

function renderCustomFieldsHtml(
  fields: unknown,
  tokens: ClassicThemeTokens,
  includeImages: boolean,
  sectionAccent = '',
  useBentoGrid = true
): string {
  if (!Array.isArray(fields) || fields.length === 0) return '';
  const rendered: Array<{ html: string; span: number; breakBefore: boolean }> = [];

  for (let i = 0; i < fields.length; i++) {
    const raw = fields[i];
    if (!raw || typeof raw !== 'object') continue;
    const f = raw as Record<string, unknown>;
    const html = renderCustomSingleField(f, tokens, includeImages, sectionAccent);
    if (!html) continue;
    const prev = i > 0 ? (fields[i - 1] as Record<string, unknown> | null) : null;
    rendered.push({
      html,
      span: getFieldColSpan(f.width, String(f.type || '')),
      breakBefore: Boolean(prev?.breakAfter),
    });
  }

  if (rendered.length === 0) return '';
  if (!useBentoGrid) {
    return rendered.map((r) => r.html).join('');
  }

  return `<div style="display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:10px;align-items:stretch;">
    ${rendered
      .map(
        (r) =>
          `<div style="grid-column:${r.breakBefore ? '1 / ' : ''}span ${r.span};min-width:0;">${r.html}</div>`
      )
      .join('')}
  </div>`;
}

// ── Renderers Especializados Fase 2 ───────────────────────────────────────────

function resolveAvatarVisualConfig(char: any): {
  url: string;
  transform: string;
  aspect: 'portrait' | 'square';
  width: number;
  height: number;
  radiusCss: string;
  canShowSteamFrame: boolean;
} {
  const b = char?.basics || {};
  const useIcon = Boolean(b.useIconForPfp);
  const rawUrl = useIcon
    ? b.iconDataUrl || b.avatarDataUrl || char?.avatar || ''
    : b.avatarDataUrl || b.iconDataUrl || char?.avatar || '';
  const transform = String(
    useIcon ? (b.iconTransform || b.avatarTransform || '') : (b.avatarTransform || b.iconTransform || '')
  );

  // Respetar proporción configurada en ID Visual: Retrato (3:4) vs Cuadrado/Ícono (1:1)
  const isPortrait = useIcon
    ? false
    : b.avatarAspect === 'portrait'
      ? true
      : b.avatarAspect === 'square'
        ? false
        : Boolean(b.avatarDataUrl);

  let radiusPct = 25;
  if (b.avatarRadius !== undefined && b.avatarRadius !== null && b.avatarRadius !== '') {
    radiusPct = Math.max(0, Math.min(50, Number(b.avatarRadius) || 0));
  } else if (b.avatarShape === 'square') {
    radiusPct = 0;
  } else if (b.avatarShape === 'circle') {
    radiusPct = 50;
  } else if (b.avatarShape === 'squircle') {
    radiusPct = 38;
  } else if (b.avatarShape === 'smooth') {
    radiusPct = 12;
  }

  const radiusCss = radiusPct === 0 ? '0px' : radiusPct === 50 ? '50%' : `${radiusPct}%`;
  const width = isPortrait ? 114 : 112;
  const height = isPortrait ? 152 : 112;
  const canShowSteamFrame = !isPortrait && radiusPct === 0;

  return {
    url: safeAsset(rawUrl),
    transform,
    aspect: isPortrait ? 'portrait' : 'square',
    width,
    height,
    radiusCss,
    canShowSteamFrame,
  };
}

function renderBasicsSection(
  char: any,
  tokens: ClassicThemeTokens,
  includeImages: boolean,
  orientation: ClassicExportOrientation = 'portrait'
): string {
  const b = char?.basics || {};
  const avatarCfg = includeImages ? resolveAvatarVisualConfig(char) : null;
  const avatar = avatarCfg?.url || '';
  const banner = includeImages ? safeAsset(b.bannerDataUrl || '') : '';
  const bannerTransform = typeof b.bannerTransform === 'string' ? b.bannerTransform : '';
  const frameImg =
    includeImages && avatarCfg?.canShowSteamFrame
      ? safeAsset(b.avatarFrame?.imageUrl || b.avatarFrame?.url || '')
      : '';
  const nameHtml = richInline(b.fullName || b.name || char?.name || 'Personaje sin nombre');
  const nickHtml = richInline(b.nickname || b.alias || '');

  const quotesList: string[] = [];
  if (Array.isArray(b.quotes)) {
    for (const q of b.quotes) {
      const text = typeof q === 'string' ? q : q?.text || q?.quote || '';
      const qHtml = richInline(text);
      if (qHtml) quotesList.push(qHtml);
    }
  } else if (b.quote) {
    const qHtml = richInline(b.quote);
    if (qHtml) quotesList.push(qHtml);
  }

  const bannerBlock = banner
    ? `<div style="position:relative;isolation:isolate;width:100%;height:${orientation === 'landscape' ? '210px' : '175px'};overflow:hidden;border:1px solid ${tokens.border};border-radius:${tokens.radius};background:${tokens.bgOuter};">
        <img src="${escapeHtml(banner)}" alt="" style="${escapeHtml(normalizeExportImgStyle(bannerTransform, 'width:100%;height:100%;object-fit:cover;display:block;'))}" />
      </div>`
    : '';

  const avatarBlock =
    avatar && avatarCfg
      ? `<div data-export-avatar-aspect="${avatarCfg.aspect}" style="position:relative;width:${avatarCfg.width}px;height:${avatarCfg.height}px;flex-shrink:0;">
          <div style="position:relative;isolation:isolate;width:100%;height:100%;overflow:hidden;border:1px solid ${tokens.border};border-radius:${avatarCfg.radiusCss};background:${tokens.bgOuter};">
            <img src="${escapeHtml(avatar)}" alt="" style="${escapeHtml(normalizeExportImgStyle(avatarCfg.transform, 'width:100%;height:100%;object-fit:cover;display:block;'))}" />
          </div>
          ${frameImg ? `<img src="${escapeHtml(frameImg)}" alt="" style="position:absolute;inset:-9px;width:${avatarCfg.width + 18}px;height:${avatarCfg.height + 18}px;object-fit:contain;pointer-events:none;" />` : ''}
        </div>`
      : '';

  const hero = `<div style="display:flex;gap:18px;align-items:center;padding:16px 18px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
    ${avatarBlock}
    <div style="min-width:0;flex:1;">
      <div style="font-family:${tokens.fontDisplay};font-size:25px;font-weight:700;color:${tokens.textMain};line-height:1.2;">${nameHtml}</div>
      ${nickHtml ? `<div style="font-size:13px;color:${tokens.accent};margin-top:3px;font-weight:600;">${nickHtml}</div>` : ''}
      ${quotesList.length > 0 ? `<div style="margin-top:8px;font-style:italic;font-size:13px;color:${tokens.textMuted};line-height:1.45;">«${quotesList[0]}»</div>` : ''}
    </div>
  </div>`;

  const grid = renderKeyValueGrid(
    [
      ['Rol / Ocupación', b.role],
      ['Raza / Especie', b.race || b.species],
      ['Edad Real', b.realAge || b.age],
      ['Edad Aparente', b.apparentAge],
      ['Género / Pronombres', b.genderPronouns || b.gender],
      ['Orientación', b.orientation],
      ['Alineación', b.alignment],
      ['Clase / Arquetipo', char?.extras?.charClass || b.charClass],
    ],
    tokens,
    orientation === 'landscape' ? 4 : 2
  );

  const extraQuotes =
    quotesList.length > 1
      ? `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:6px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Frases Célebres</div>
          ${quotesList.slice(1).map((q) => `<div style="font-style:italic;font-size:13px;color:${tokens.textMain};">«${q}»</div>`).join('')}
        </div>`
      : '';

  const bio = renderFieldBlock('Resumen Biográfico', b.shortBio, tokens);
  return `<div style="display:flex;flex-direction:column;gap:12px;">${bannerBlock}${hero}${grid}${extraQuotes}${bio}</div>`;
}

function renderBodySection(
  char: any,
  tokens: ClassicThemeTokens,
  orientation: ClassicExportOrientation = 'portrait'
): string {
  const body = char?.body || {};
  const grid = renderKeyValueGrid(
    [
      ['Estatura', body.height],
      ['Peso', body.weight],
      ['Complexión', body.build],
      ['Color de Ojos', body.eyeColor || body.eyes, body.eyeColorHex],
      ['Color de Cabello', body.hairColor || body.hair, body.hairColorHex],
      ['Tono de Piel', body.skinColor || body.skinTone, body.skinColorHex],
      ['Fenotipo / Especie', body.speciesPhenotype],
      ['Condición Física', body.physicalCondition],
      ['Voz', body.voice],
      ['Aroma / Esencia', body.scentAroma],
      ['Expresión Habitual', body.facialExpression],
      ['Presencia / Aura', body.presenceAura],
    ],
    tokens,
    orientation === 'landscape' ? 4 : 3
  );
  const blocks = [
    renderFieldBlock('Descripción Física', body.physicalDescription, tokens),
    renderFieldBlock('Marcas y Rasgos Distintivos', body.distinctiveMarks || body.distinctiveFeatures, tokens),
    renderFieldBlock('Estilo de Vestimenta', body.clothingStyle || body.outfit, tokens),
    renderFieldBlock('Accesorios Notables', body.notableAccessories, tokens),
    renderFieldBlock('Modificaciones Corporales', body.bodyModifications, tokens),
    renderFieldBlock('Postura y Lenguaje Corporal', body.postureBodyLanguage || body.mannerisms, tokens),
  ].filter(Boolean);
  return `<div style="display:flex;flex-direction:column;gap:12px;">${grid}${blocks.join('')}</div>`;
}

function renderMindSection(char: any, tokens: ClassicThemeTokens): string {
  const m = char?.mind || {};
  const grid = renderKeyValueGrid(
    [
      ['MBTI', m.mbti],
      ['Estado de Cordura', m.sanityStatus],
      ['Ancla Emocional', m.sanityAnchor],
      ['Arquetipo / Eneagrama', [m.archetype, m.enneagram].filter(Boolean).join(' · ')],
    ],
    tokens,
    2
  );

  // Ejes de personalidad modificados (barras bipolares limpias)
  const axes = Array.isArray(m.axes) ? m.axes.filter((a: any) => a && Number(a.value) !== 50) : [];
  const axesHtml =
    axes.length > 0
      ? `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Ejes de Personalidad</div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px;">
            ${axes
              .map((ax: any) => {
                const v = Math.max(0, Math.min(100, Number(ax.value ?? 50)));
                return `<div>
                  <div style="display:flex;justify-content:space-between;font-size:10.5px;color:${tokens.textMuted};margin-bottom:4px;">
                    <span>${escapeHtml(ax.leftLabel || '')}</span>
                    <span style="font-family:monospace;color:${tokens.accent};font-weight:700;">${v}%</span>
                    <span>${escapeHtml(ax.rightLabel || '')}</span>
                  </div>
                  <div style="position:relative;height:5px;background:${tokens.border};border-radius:999px;overflow:hidden;">
                    <div style="position:absolute;left:0;top:0;bottom:0;width:${v}%;background:${tokens.accent};"></div>
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        </div>`
      : '';

  const blocks = [
    renderFieldBlock('Perfil Psicológico', m.personalitySummary, tokens),
    renderFieldBlock('Virtudes y Fortalezas', m.virtues || m.strengths, tokens),
    renderFieldBlock('Defectos y Vulnerabilidades', m.flaws, tokens),
    renderFieldBlock('Fobias y Traumas', m.fobiasTraumas || m.fears, tokens),
    renderFieldBlock('Mecanismos de Defensa', m.defenseMechanisms, tokens),
    renderFieldBlock('Detonantes', m.triggers, tokens),
    renderFieldBlock('Hábitos y Compulsiones', m.habitsCompulsions || m.habits, tokens),
    renderFieldBlock('Notas de Sanidad', m.sanityNotes, tokens),
  ].filter(Boolean);

  return `<div style="display:flex;flex-direction:column;gap:12px;">${grid}${axesHtml}${blocks.join('')}</div>`;
}

function renderSocialSection(char: any, tokens: ClassicThemeTokens): string {
  const s = char?.social || {};
  const grid = renderKeyValueGrid(
    [
      ['Facción / Afiliación', s.faction || s.affiliation],
      ['Reputación', s.reputation],
      ['Origen / Residencia', s.originResidencia],
      ['Títulos y Epítetos', s.titlesEpithets],
      ['Nivel de Vida', s.lifestyleStandard],
      ['Idiomas', s.languages],
      ['Estilo de Comunicación', s.communicationStyle],
      ['Red de Influencia', s.networkInfluence],
    ],
    tokens,
    2
  );

  const factions = Array.isArray(s.factions) ? s.factions.filter((f: any) => f?.name) : [];
  const factionsHtml =
    factions.length > 0
      ? `<div style="padding:12px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:8px;">Facciones y Afinidades</div>
          ${renderBadgeRow(
            factions.map((f: any) => `${f.name}${f.affinity ? ` · ${f.affinity}` : ''}`),
            tokens
          )}
        </div>`
      : '';

  const relations = Array.isArray(s.relations) ? s.relations.filter((r: any) => r?.name || r?.description) : [];
  const relationsHtml =
    relations.length > 0
      ? `<div style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Vínculos y Relaciones</div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
            ${relations
              .map(
                (r: any) => `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
                  <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
                    <span style="font-size:13.5px;font-weight:700;color:${tokens.textMain};">${richInline(r.name || 'Vínculo')}</span>
                    ${r.bondType ? `<span style="font-size:10px;font-weight:700;text-transform:uppercase;color:${tokens.accent};">${escapeHtml(r.bondType)}</span>` : ''}
                  </div>
                  ${r.status ? `<div style="font-size:11px;color:${tokens.textMuted};margin-top:2px;">${richInline(r.status)}</div>` : ''}
                  ${r.description ? `<div style="font-size:12.5px;line-height:1.5;color:${tokens.textMain};margin-top:6px;">${rich(r.description)}</div>` : ''}
                </div>`
              )
              .join('')}
          </div>
        </div>`
      : '';

  const blocks = [
    renderFieldBlock('Máscara Social', s.socialMask, tokens),
    renderFieldBlock('Rumores y Percepción Pública', s.rumorsPublicView, tokens),
    renderFieldBlock('Rivales y Enemigos', s.rivalsEnemies || s.enemies, tokens),
    renderFieldBlock('Deudas y Favores', s.debtsFavors, tokens),
    renderFieldBlock('Dependientes', s.dependents, tokens),
  ].filter(Boolean);

  return `<div style="display:flex;flex-direction:column;gap:12px;">${grid}${factionsHtml}${relationsHtml}${blocks.join('')}</div>`;
}

function renderBeliefsSection(char: any, tokens: ClassicThemeTokens): string {
  const b = char?.beliefs || {};
  const blocks = [
    renderFieldBlock('Código Moral', b.moralCode || b.codeOfHonor, tokens),
    renderFieldBlock('Cosmovisión / Filosofía', b.worldview || b.philosophy, tokens),
    renderFieldBlock('Religión / Espiritualidad', b.religion, tokens),
    renderFieldBlock('Qué Ama / Valora', b.loves || b.values, tokens),
    renderFieldBlock('Qué Odia / Detesta', b.hates, tokens),
    renderFieldBlock('Línea Roja (Innegociable)', b.redLine || b.taboos, tokens),
    renderFieldBlock('Autoimagen', b.selfImage, tokens),
    renderFieldBlock('Postura ante la Autoridad', b.authorityStance, tokens),
    renderFieldBlock('Evento de Origen de sus Creencias', b.originEvent, tokens),
    renderFieldBlock('Sesgos, Puntos Ciegos y Supersticiones', [b.biasesPrejudices, b.blindSpots, b.superstitions].filter(Boolean).join('\n\n'), tokens),
    renderFieldBlock('Lo que Dice vs. Lo que Hace', b.statedVsActive, tokens),
  ].filter(Boolean);
  return `<div style="display:flex;flex-direction:column;gap:12px;">${blocks.join('')}</div>`;
}

function renderPrioritiesSection(char: any, tokens: ClassicThemeTokens): string {
  const pr = char?.priorities || {};
  const secGoals = Array.isArray(pr.secondaryGoals) ? pr.secondaryGoals.map((g: any) => richInline(typeof g === 'string' ? g : g?.text || g?.title || '')).filter(Boolean) : [];
  const secGoalsHtml =
    secGoals.length > 0
      ? `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:6px;">Metas Secundarias</div>
          <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.55;color:${tokens.textMain};">
            ${secGoals.map((g: string) => `<li style="margin-bottom:3px;">${g}</li>`).join('')}
          </ul>
        </div>`
      : '';

  const blocks = [
    renderFieldBlock('Objetivo Principal', pr.mainGoal || pr.longTermGoal, tokens),
    secGoalsHtml,
    renderFieldBlock('Motivación Profunda', pr.deepMotivation || pr.motivation, tokens),
    renderFieldBlock('Mayor Miedo', pr.greatestFear, tokens),
    renderFieldBlock('Conflicto Actual', pr.currentConflict, tokens),
    renderFieldBlock('Lealtad Máxima y Línea de Sacrificio', [pr.maxLoyalty, pr.sacrificeLine].filter(Boolean).join('\n\n'), tokens),
    renderFieldBlock('Deseo vs. Necesidad', pr.wantVsNeed, tokens),
    renderFieldBlock('Urgencia y Horizonte Temporal', pr.timeHorizonUrgency, tokens),
    renderFieldBlock('Reacción al Fracaso y Fantasía de Victoria', [pr.failureReaction, pr.victoryFantasy].filter(Boolean).join('\n\n'), tokens),
    renderFieldBlock('Jerarquía en Conflicto', pr.conflictHierarchy, tokens),
  ].filter(Boolean);
  return `<div style="display:flex;flex-direction:column;gap:12px;">${blocks.join('')}</div>`;
}

function renderSkillsSection(
  char: any,
  tokens: ClassicThemeTokens,
  includeImages: boolean,
  orientation: ClassicExportOrientation = 'portrait'
): string {
  const list = Array.isArray(char?.skills) ? char.skills : [];
  const cards = list
    .map((sk: any) => {
      if (!sk) return '';
      const meta = SKILL_TYPE_META[sk.type] || SKILL_TYPE_META.active;
      const img = includeImages ? safeAsset(sk.imageDataUrl) : '';
      const fit = sk.imageFit === 'contain' ? 'contain' : 'cover';

      const params: Array<[string, string]> = [
        ['Coste', sk.cost],
        ['Cooldown', sk.cd],
        ['Duración', sk.td],
        ['Alcance', sk.range],
        ['Elemento', sk.elementType],
        ['Rango / Tier', sk.tier],
      ]
        .filter(([, v]) => Boolean(String(v || '').trim()))
        .map(([k, v]) => [k, String(v)]);

      const paramsHtml =
        params.length > 0
          ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
              ${params
                .map(
                  ([k, v]) =>
                    `<span style="padding:3px 8px;font-size:11px;border:1px solid ${tokens.border};background:${tokens.bgOuter};border-radius:${tokens.radius};color:${tokens.textMain};"><strong style="color:${tokens.textMuted};font-weight:600;">${escapeHtml(k)}:</strong> ${richInline(v)}</span>`
                )
                .join('')}
            </div>`
          : '';

      const titleHtml = richInline(sk.title || 'Habilidad sin nombre');
      const summaryHtml = rich(sk.summary);
      const effectHtml = rich(sk.effect || sk.description);
      const condHtml = richInline(sk.condicion);
      const drawbackHtml = rich(sk.drawback);
      const tagsHtml = renderBadgeRow(sk.tags || [], tokens);

      return `<article style="padding:15px 17px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-left:3px solid ${meta.color};border-radius:${tokens.radius};display:flex;gap:14px;align-items:flex-start;">
        ${img ? `<div style="position:relative;isolation:isolate;width:86px;height:86px;overflow:hidden;border:1px solid ${tokens.border};border-radius:${tokens.radius};flex-shrink:0;background:${tokens.bgOuter};"><img src="${escapeHtml(img)}" alt="" style="${escapeHtml(normalizeExportImgStyle(sk.imageTransform, `width:100%;height:100%;object-fit:${fit};display:block;`))}" /></div>` : ''}
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="font-family:${tokens.fontDisplay};font-size:16.5px;font-weight:700;color:${tokens.textMain};">${titleHtml}</div>
            <span style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${meta.color};">${escapeHtml(meta.label)}</span>
          </div>
          ${summaryHtml ? `<div style="font-size:12.5px;color:${tokens.textMuted};line-height:1.5;">${summaryHtml}</div>` : ''}
          ${paramsHtml}
          ${condHtml ? `<div style="font-size:12px;color:${tokens.textMuted};"><strong style="color:${tokens.accent};">Condición:</strong> ${condHtml}</div>` : ''}
          ${effectHtml ? `<div style="font-size:13px;line-height:1.58;color:${tokens.textMain};margin-top:2px;">${effectHtml}</div>` : ''}
          ${drawbackHtml ? `<div style="font-size:12px;line-height:1.5;color:#fda4af;border-top:1px dashed ${tokens.border};padding-top:6px;margin-top:2px;"><strong>Contrapartida:</strong> ${drawbackHtml}</div>` : ''}
          ${tagsHtml ? `<div style="margin-top:4px;">${tagsHtml}</div>` : ''}
        </div>
      </article>`;
    })
    .filter(Boolean);

  if (orientation === 'landscape' && cards.length > 1) {
    return `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start;">${cards.join('')}</div>`;
  }
  return `<div style="display:flex;flex-direction:column;gap:12px;">${cards.join('')}</div>`;
}

function renderWeaponsSection(
  char: any,
  tokens: ClassicThemeTokens,
  includeImages: boolean,
  orientation: ClassicExportOrientation = 'portrait'
): string {
  const list = Array.isArray(char?.weapons) ? char.weapons : [];
  const skills = Array.isArray(char?.skills) ? char.skills : [];

  const cards = list
    .map((w: any) => {
      if (!w) return '';
      const rarity = String(w.rarity || 'Común');
      const rarityCol =
        (typeof w.rarityColor === 'string' && w.rarityColor.trim()) ||
        (DEFAULT_RARITY_COLORS as Record<string, string>)[rarity] ||
        tokens.accent;
      const img = includeImages ? safeAsset(w.imageDataUrl) : '';
      const fit = w.imageFit === 'cover' ? 'cover' : 'contain';
      const isVert = w.imageOrientation === 'vertical';

      const linkedSkill = w.linkedSkillId
        ? skills.find((s: any) => s?.id === w.linkedSkillId)
        : null;

      const stats: Array<[string, string]> = [
        ['Tipo', w.weaponType],
        ['Estado', w.equipState],
        ['Cantidad', w.quantity !== null && w.quantity !== undefined && w.quantity !== '' ? String(w.quantity) : ''],
        ['Daño', w.damage],
        ['Alcance', w.range],
        ['CD', w.cd],
        ['Duración', w.td],
        ['Habilidad vinculada', linkedSkill?.title || ''],
      ].filter(([, v]) => Boolean(String(v || '').trim())) as Array<[string, string]>;

      const statsHtml =
        stats.length > 0
          ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
              ${stats
                .map(
                  ([k, v]) =>
                    `<span style="padding:3px 8px;font-size:11px;border:1px solid ${tokens.border};background:${tokens.bgOuter};border-radius:${tokens.radius};color:${tokens.textMain};"><strong style="color:${tokens.textMuted};font-weight:600;">${escapeHtml(k)}:</strong> ${richInline(v)}</span>`
                )
                .join('')}
            </div>`
          : '';

      const propsHtml = rich(w.properties);
      const loreHtml = rich(w.lore);
      const tagsHtml = renderBadgeRow(w.tags || [], tokens);

      return `<article style="padding:15px 17px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-left:3px solid ${escapeHtml(rarityCol)};border-radius:${tokens.radius};display:flex;gap:16px;align-items:flex-start;">
        ${img ? `<div style="position:relative;isolation:isolate;width:${isVert ? 86 : 126}px;height:${isVert ? 116 : 86}px;overflow:hidden;border:1px solid ${tokens.border};border-radius:${tokens.radius};flex-shrink:0;background:${tokens.bgOuter};"><img src="${escapeHtml(img)}" alt="" style="${escapeHtml(normalizeExportImgStyle(w.imageTransform, `width:100%;height:100%;object-fit:${fit};display:block;`))}" /></div>` : ''}
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="font-family:${tokens.fontDisplay};font-size:17px;font-weight:700;color:${tokens.textMain};">${richInline(w.name || 'Artefacto sin nombre')}</div>
            <span style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${escapeHtml(rarityCol)};">${escapeHtml(rarity)}</span>
          </div>
          ${statsHtml}
          ${propsHtml ? `<div style="font-size:13px;line-height:1.55;color:${tokens.textMain};margin-top:2px;">${propsHtml}</div>` : ''}
          ${loreHtml ? `<div style="font-size:12.5px;line-height:1.55;color:${tokens.textMuted};font-style:italic;border-top:1px dashed ${tokens.border};padding-top:6px;">${loreHtml}</div>` : ''}
          ${tagsHtml ? `<div style="margin-top:4px;">${tagsHtml}</div>` : ''}
        </div>
      </article>`;
    })
    .filter(Boolean);

  if (orientation === 'landscape' && cards.length > 1) {
    return `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start;">${cards.join('')}</div>`;
  }
  return `<div style="display:flex;flex-direction:column;gap:12px;">${cards.join('')}</div>`;
}

function renderPowerSection(
  char: any,
  tokens: ClassicThemeTokens,
  orientation: ClassicExportOrientation = 'portrait'
): string {
  const ps = char?.powerScaling || {};
  const overall = resolvePowerLabel(ps.overallTier || ps.tier, ps.overallTierCustom);

  const heroTier = overall
    ? `<div style="padding:14px 18px;background:${tokens.bgCard};border:1px solid ${tokens.accent};border-radius:${tokens.radius};display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <span style="font-size:10.5px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${tokens.textMuted};">Nivel General / Overall Tier</span>
        <span style="font-family:${tokens.fontDisplay};font-size:19px;font-weight:700;color:${tokens.accent};">${richInline(overall)}</span>
      </div>`
    : '';

  const coreStats = renderKeyValueGrid(
    [
      ['Potencia de Ataque (AP)', resolvePowerLabel(ps.tier, ps.tierCustom)],
      ['Capacidad Destructiva (DC)', resolvePowerLabel(ps.dc, ps.dcCustom)],
      ['Fuerza de Golpeo', resolvePowerLabel(ps.strikingStrength, ps.strikingStrengthCustom)],
      ['Durabilidad', resolvePowerLabel(ps.durability, ps.durabilityCustom)],
      ['Velocidad General', resolvePowerLabel(ps.speed, ps.speedCustom)],
      ['Vel. Desplazamiento', resolvePowerLabel(ps.speedTravel, ps.speedTravelCustom)],
      ['Vel. Combate', resolvePowerLabel(ps.speedCombat, ps.speedCombatCustom)],
      ['Vel. Reacción', resolvePowerLabel(ps.speedReaction, ps.speedReactionCustom)],
      ['Vel. Ataque', resolvePowerLabel(ps.speedAttack, ps.speedAttackCustom)],
      ['Fuerza de Levantamiento', resolvePowerLabel(ps.liftingStrength, ps.liftingStrengthCustom)],
      ['Alcance', resolvePowerLabel(ps.range, ps.rangeCustom)],
      ['Inteligencia (IQ)', resolvePowerLabel(ps.iq || ps.intelligence, ps.iqCustom || ps.intelligenceCustom)],
      ['Int. de Combate (BIQ)', resolvePowerLabel(ps.biq, ps.biqCustom)],
      ['Estamina', resolvePowerLabel(ps.stamina, ps.staminaCustom)],
    ],
    tokens,
    orientation === 'landscape' ? 3 : 2
  );

  const haxHtml =
    Array.isArray(ps.haxList) && ps.haxList.length > 0
      ? `<div style="padding:12px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:8px;">Hax y Habilidades Especiales</div>
          ${renderBadgeRow(ps.haxList, tokens)}
        </div>`
      : '';

  const resHtml =
    (Array.isArray(ps.resistancesList) && ps.resistancesList.length > 0) || ps.resistancesNotes
      ? `<div style="padding:12px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Resistencias</div>
          ${renderBadgeRow(ps.resistancesList || [], tokens)}
          ${ps.resistancesNotes ? `<div style="font-size:12.5px;color:${tokens.textMain};line-height:1.5;">${rich(ps.resistancesNotes)}</div>` : ''}
        </div>`
      : '';

  const feats = Array.isArray(ps.feats) ? ps.feats.filter((f: any) => f?.title || f?.context) : [];
  const featsHtml =
    feats.length > 0
      ? `<div style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Hazañas Documentadas (Feats)</div>
          ${feats
            .map(
              (f: any) => `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;">
                  <span style="font-size:13.5px;font-weight:700;color:${tokens.textMain};">${richInline(f.title || 'Hazaña')}</span>
                  <span style="font-size:10.5px;font-family:monospace;color:${tokens.accent};">${escapeHtml([f.targetStat, f.tier].filter(Boolean).join(' · '))}</span>
                </div>
                ${f.context ? `<div style="font-size:12.5px;line-height:1.55;color:${tokens.textMuted};margin-top:5px;">${rich(f.context)}</div>` : ''}
              </div>`
            )
            .join('')}
        </div>`
      : '';

  const extraBlocks = [
    renderFieldBlock('Equipamiento Estándar', ps.standardEquipment, tokens),
    renderFieldBlock('Debilidades', ps.weaknesses, tokens),
    renderFieldBlock('Resumen', ps.summary, tokens),
  ].filter(Boolean);

  return `<div style="display:flex;flex-direction:column;gap:12px;">${heroTier}${coreStats}${haxHtml}${resHtml}${featsHtml}${extraBlocks.join('')}</div>`;
}

function renderExtrasSection(char: any, tokens: ClassicThemeTokens, includeImages: boolean): string {
  const ex = char?.extras || {};
  const metaGrid = renderKeyValueGrid(
    [
      ['Clase RPG', [ex.charClass || ex.class, ex.charClassCustomDesc].filter(Boolean).join(' — ')],
      ['Estilo / Arquetipo FGC', [ex.fgcStyle, ex.fgcStyleCustomDesc].filter(Boolean).join(' — ')],
      ['Actor / Actriz de Voz', ex.voiceActor],
    ],
    tokens,
    2
  );

  const blocks = [
    renderFieldBlock('Rol Narrativo / Tropo', ex.narrativeRoleTropes, tokens),
    renderFieldBlock('Fuentes de Inspiración / Mezcla de Concepto', ex.conceptInspirations, tokens),
    renderFieldBlock('Historia / Trasfondo', ex.backstory, tokens),
    renderFieldBlock('Curiosidades', ex.curiosities, tokens),
    renderFieldBlock('Gustos Secundarios', ex.secondaryLikes, tokens),
    renderFieldBlock('Objetos Sentimentales', ex.sentimentalItems, tokens),
    renderFieldBlock('Estética / Moodboard', ex.aestheticMoodboard, tokens),
    renderFieldBlock('Dinámicas de Rol y Vínculos', ex.rpDynamicsShips, tokens),
    renderFieldBlock('Estilo de Diálogo', ex.dialogueFormattingStyle, tokens),
    renderFieldBlock('Playlist', ex.playlist, tokens),
  ].filter(Boolean);

  const tracks = Array.isArray(ex.mediaTracks) ? ex.mediaTracks.filter((t: any) => t?.title || t?.url) : [];
  const tracksHtml =
    tracks.length > 0
      ? `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Multimedia y Temas Musicales</div>
          ${tracks
            .map(
              (tr: any) => `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;border-bottom:1px solid ${tokens.border};padding-bottom:6px;">
                <div style="font-size:13px;font-weight:600;color:${tokens.textMain};">${richInline(tr.title || tr.url)}</div>
                ${tr.tag ? `<span style="font-size:10px;text-transform:uppercase;color:${tokens.accent};">${escapeHtml(tr.tag)}</span>` : ''}
              </div>`
            )
            .join('')}
        </div>`
      : '';

  const gallery = includeImages && Array.isArray(ex.gallery)
    ? ex.gallery
        .map((g: any) => ({
          url: safeAsset(typeof g === 'string' ? g : g?.dataUrl || g?.url || g?.image),
          caption: typeof g === 'object' ? g?.caption || g?.title || '' : '',
        }))
        .filter((g: any) => Boolean(g.url))
    : [];

  const galleryHtml =
    gallery.length > 0
      ? `<div style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Galería de Referencia</div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">
            ${gallery
              .slice(0, 9)
              .map(
                (g: any) => `<div style="overflow:hidden;border:1px solid ${tokens.border};border-radius:${tokens.radius};background:${tokens.bgCard};">
                  <div style="position:relative;isolation:isolate;width:100%;height:140px;overflow:hidden;background:${tokens.bgOuter};">
                    <img src="${escapeHtml(g.url)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;" />
                  </div>
                  ${g.caption ? `<div style="padding:6px 8px;font-size:10.5px;color:${tokens.textMuted};">${richInline(g.caption)}</div>` : ''}
                </div>`
              )
              .join('')}
          </div>
        </div>`
      : '';

  return `<div style="display:flex;flex-direction:column;gap:12px;">${metaGrid}${blocks.join('')}${tracksHtml}${galleryHtml}</div>`;
}

function renderSteamSection(char: any, tokens: ClassicThemeTokens, includeImages: boolean): string {
  const b = char?.basics || {};
  const badges = Array.isArray(b.steamBadges) ? b.steamBadges : [];
  const frame = b.avatarFrame;
  const icon = b.steamIcon;

  const parts: string[] = [];
  if (frame?.name) {
    const fImg = includeImages ? safeAsset(frame.imageUrl || frame.url) : '';
    parts.push(`<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;align-items:center;gap:14px;">
      ${fImg ? `<img src="${escapeHtml(fImg)}" alt="" style="width:60px;height:60px;object-fit:contain;flex-shrink:0;" />` : ''}
      <div>
        <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Marco de Perfil</div>
        <div style="font-size:14px;font-weight:700;color:${tokens.textMain};margin-top:2px;">${escapeHtml(frame.name)}</div>
        ${frame.game ? `<div style="font-size:11.5px;color:${tokens.textMuted};">${escapeHtml(frame.game)}</div>` : ''}
      </div>
    </div>`);
  }

  if (icon?.name) {
    const iImg = includeImages ? safeAsset(icon.imageUrl || icon.url) : '';
    parts.push(`<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;align-items:center;gap:14px;">
      ${iImg ? `<div style="position:relative;isolation:isolate;width:52px;height:52px;overflow:hidden;border-radius:${tokens.radius};flex-shrink:0;background:${tokens.bgOuter};"><img src="${escapeHtml(iImg)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>` : ''}
      <div>
        <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Avatar / Ícono Steam</div>
        <div style="font-size:14px;font-weight:700;color:${tokens.textMain};margin-top:2px;">${escapeHtml(icon.name)}</div>
      </div>
    </div>`);
  }

  if (badges.length > 0) {
    parts.push(`<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
      <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:10px;">Insignias Destacadas</div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">
        ${badges
          .map((bd: any) => {
            const img = includeImages ? safeAsset(bd?.imageUrl || bd?.icon || bd?.url) : '';
            return `<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid ${tokens.border};border-radius:${tokens.radius};background:${tokens.bgOuter};">
              ${img ? `<img src="${escapeHtml(img)}" alt="" style="width:36px;height:36px;object-fit:contain;flex-shrink:0;" />` : ''}
              <div style="min-width:0;">
                <div style="font-size:12px;font-weight:600;color:${tokens.textMain};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(bd?.name || 'Insignia')}</div>
                ${bd?.game ? `<div style="font-size:10px;color:${tokens.textMuted};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(bd.game)}</div>` : ''}
              </div>
            </div>`;
          })
          .join('')}
      </div>
    </div>`);
  }

  return `<div style="display:flex;flex-direction:column;gap:12px;">${parts.join('')}</div>`;
}

/**
 * Despachador principal de renderizado editorial rico por sección de Ficha B.
 */
export function renderClassicSectionBodyHtml(
  char: any,
  section: ClassicExportSectionItem,
  tokens: ClassicThemeTokens,
  includeImages: boolean,
  orientation: ClassicExportOrientation = 'portrait'
): string {
  if (section.kind === 'custom') {
    const ct = (Array.isArray(char?.customTabs) ? char.customTabs : []).find((t: any) => t?.id === section.id);
    if (!ct) return '';
    const blocks = Array.isArray(ct.blocks) ? ct.blocks : [];
    const sectionAccent = (typeof ct.accentColor === 'string' && ct.accentColor.trim()) || tokens.accent;
    const descHtml = ct.description ? renderFieldBlock('Descripción', ct.description, tokens) : '';
    const blocksHtml = blocks
      .map((b: any) => {
        const inner = renderCustomFieldsHtml(b?.fields, tokens, includeImages, sectionAccent, true);
        if (!inner) return '';
        if (blocks.length > 1 && b?.title) {
          return `<div style="display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:12px;font-weight:700;color:${escapeHtml(b.accentColor || sectionAccent)};border-bottom:1px solid ${tokens.border};padding-bottom:4px;">${richInline(b.title)}</div>
            ${inner}
          </div>`;
        }
        return inner;
      })
      .filter(Boolean)
      .join('');
    return `<div style="display:flex;flex-direction:column;gap:12px;">${descHtml}${blocksHtml}</div>`;
  }

  switch (section.id) {
    case 'basics':
      return renderBasicsSection(char, tokens, includeImages, orientation);
    case 'body':
      return renderBodySection(char, tokens, orientation);
    case 'mind':
      return renderMindSection(char, tokens);
    case 'social':
      return renderSocialSection(char, tokens);
    case 'beliefs':
      return renderBeliefsSection(char, tokens);
    case 'priorities':
      return renderPrioritiesSection(char, tokens);
    case 'skills':
      return renderSkillsSection(char, tokens, includeImages, orientation);
    case 'weapons':
      return renderWeaponsSection(char, tokens, includeImages, orientation);
    case 'power':
      return renderPowerSection(char, tokens, orientation);
    case 'extras':
      return renderExtrasSection(char, tokens, includeImages);
    case 'steam':
      return renderSteamSection(char, tokens, includeImages);
    default:
      return '';
  }
}
