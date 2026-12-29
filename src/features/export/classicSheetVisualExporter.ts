/**
 * @file src/features/export/classicSheetVisualExporter.ts
 * Fase 1 — Motor base de exportación visual multipágina para Ficha B (Clásica).
 *
 * Pipeline:
 * 1. Inventario inteligente de secciones (`buildClassicExportInventory`)
 * 2. Construcción de láminas editoriales HTML offscreen con tema/fuentes/rich-text/emojis
 * 3. Captura secuencial con `@zumer/snapdom` + progreso en vivo + cancelación (`AbortSignal`)
 * 4. Empaquetado sin pérdida en `.zip` (`fflate`), `.pdf` multipágina (`pdf-lib`) o `.png` individual
 */

import { zipSync, strToU8 } from 'fflate';
import { escapeHtml } from '@core/security/sanitize.ts';
import { getEmojiDisplaySizeCss } from '@features/emojis/emojiHelpers.ts';
import {
  resolveCharacterSheetBackground,
} from './unifiedSheetVisualExporter.ts';
import { bakeAbsoluteCroppedImagesInStage } from './exportMediaFrame.ts';
import {
  renderClassicSectionBodyHtml,
  richInline,
  type ClassicThemeTokens,
} from './classicSheetSectionRenderers.ts';
import {
  resolveSafeExportScale,
  triggerBlobDownload,
  type TierlistVisualScale,
} from '@features/tierlist/tierlistVisualExporter.ts';
import {
  buildClassicExportInventory,
  buildClassicExportArchiveFilename,
  buildClassicSectionPageFilename,
  type ClassicExportFormat,
  type ClassicExportOptions,
  type ClassicExportOrientation,
  type ClassicExportPageArtifact,
  type ClassicExportResult,
  type ClassicExportSectionItem,
  type ClassicExportTheme,
} from './classicSheetExportModel.ts';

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

function resolveThemeTokens(theme: ClassicExportTheme = 'theme'): ClassicThemeTokens {
  if (theme === 'light') {
    return {
      bgOuter: '#f2f1ec',
      bgCanvas: '#faf9f5',
      bgCard: '#ffffff',
      border: 'rgba(28, 25, 23, 0.14)',
      accent: '#9a6b2f',
      textMain: '#1c1917',
      textMuted: '#57534e',
      textDim: '#78716c',
      fontDisplay: "'Cinzel', Georgia, serif",
      fontBody: "'Inter', system-ui, sans-serif",
      radius: '4px',
    };
  }
  if (theme === 'dark') {
    return {
      bgOuter: '#0b0d12',
      bgCanvas: '#11151d',
      bgCard: 'rgba(18, 23, 32, 0.88)',
      border: 'rgba(255, 255, 255, 0.12)',
      accent: '#d4a560',
      textMain: '#f1f5f9',
      textMuted: '#94a3b8',
      textDim: '#64748b',
      fontDisplay: "'Cinzel', Georgia, serif",
      fontBody: "'Inter', system-ui, sans-serif",
      radius: '4px',
    };
  }

  let bgOuter = '#0b0d12';
  let bgCanvas = '#11151d';
  let bgCard = 'rgba(18, 23, 32, 0.88)';
  let border = 'rgba(255, 255, 255, 0.12)';
  let accent = '#d4a560';
  let textMain = '#f1f5f9';
  let textMuted = '#94a3b8';
  let textDim = '#64748b';
  let fontDisplay = "'Cinzel', Georgia, serif";
  let fontBody = "'Inter', system-ui, sans-serif";
  let radius = '4px';

  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      const cs = getComputedStyle(document.documentElement);
      const read = (v: string, fb: string) => cs.getPropertyValue(v).trim() || fb;
      bgOuter = read('--wiki-bg-outer', bgOuter);
      bgCanvas = read('--wiki-bg-panel', bgCanvas);
      bgCard = read('--wiki-bg-elevated', bgCard);
      border = read('--wiki-border', border);
      accent = read('--wiki-accent', accent);
      textMain = read('--wiki-text-main', textMain);
      textMuted = read('--wiki-text-muted', textMuted);
      textDim = read('--wiki-text-dim', textDim);
      fontDisplay = read('--font-title', fontDisplay);
      fontBody = read('--font-body', fontBody);
      radius = read('--radius-md', radius);
    }
  } catch {
    // Fallback
  }

  return { bgOuter, bgCanvas, bgCard, border, accent, textMain, textMuted, textDim, fontDisplay, fontBody, radius };
}

/**
 * Construye el HTML de una lámina individual de Ficha B lista para vista previa o captura SnapDOM.
 */
export function buildClassicSectionStageHtml(
  rawChar: any,
  section: ClassicExportSectionItem,
  pageIndex: number,
  totalPages: number,
  options: ClassicExportOptions = {}
): { html: string; width: number } {
  const char = unwrapRaw(rawChar) || {};
  const tokens = resolveThemeTokens(options.theme || 'theme');
  const includeImages = options.includeImages !== false;
  const showPageNumbers = options.showPageNumbers !== false;
  const orientation: ClassicExportOrientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';
  const width = orientation === 'landscape' ? 1160 : 820;

  const charNameHtml = richInline(char?.basics?.fullName || char?.basics?.name || char?.name || 'Expediente');
  const sectionLabelHtml = richInline(section.label);
  const bg = options.background === 'sheet' ? resolveCharacterSheetBackground(char) : null;
  const rootBg =
    options.background === 'transparent'
      ? 'transparent'
      : tokens.bgOuter;

  const bgLayer =
    bg && bg.kind === 'image' && bg.imageUrl
      ? `<div style="position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0;">
          <img src="${escapeHtml(bg.imageUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;filter:blur(${bg.blur}px);" />
          <div style="position:absolute;inset:0;background:${tokens.bgOuter};opacity:${Math.max(0.45, bg.scrim / 100)};"></div>
        </div>`
      : '';

  const bodyHtml =
    renderClassicSectionBodyHtml(char, section, tokens, includeImages, orientation) ||
    `<div style="padding:20px;text-align:center;font-size:12px;color:${tokens.textDim};border:1px dashed ${tokens.border};">Esta sección no tiene contenido registrado.</div>`;

  const emojiSizeCss =
    (typeof window !== 'undefined' && (window as any)?.Alpine?.store?.('customEmojis')?.getDisplaySizeCssValue?.()) ||
    getEmojiDisplaySizeCss('normal');

  const html = `<div data-classic-export-stage="true" data-section-id="${escapeHtml(section.id)}" data-orientation="${orientation}"
    style="position:relative;width:${width}px;box-sizing:border-box;padding:${orientation === 'landscape' ? '26px 34px' : '28px 30px'};background:${rootBg};color:${tokens.textMain};font-family:${tokens.fontBody};overflow:hidden;--custom-emoji-size:${emojiSizeCss};">
    ${bgLayer}
    <div style="position:relative;z-index:1;display:flex;flex-direction:column;gap:18px;">
      <header style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;border-bottom:1px solid ${tokens.border};padding-bottom:12px;">
        <div>
          <div style="font-size:10px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:${tokens.accent};">${charNameHtml}</div>
          <h1 style="margin:3px 0 0;font-family:${tokens.fontDisplay};font-size:20px;font-weight:700;color:${tokens.textMain};">${sectionLabelHtml}</h1>
        </div>
        ${showPageNumbers ? `<div style="font-size:11px;font-family:monospace;color:${tokens.textMuted};">${String(pageIndex + 1).padStart(2, '0')} / ${String(totalPages).padStart(2, '0')}</div>` : ''}
      </header>
      <main>${bodyHtml}</main>
      <footer style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid ${tokens.border};padding-top:10px;font-size:10px;color:${tokens.textDim};letter-spacing:0.08em;text-transform:uppercase;">
        <span>Where is my ficha · Dossier Ficha B</span>
        <span>${sectionLabelHtml}</span>
      </footer>
    </div>
  </div>`;

  return { html, width };
}

/**
 * Empaqueta múltiples páginas PNG en un único PDF multipágina lossless usando `pdf-lib`.
 */
export async function buildMultipagePdfFromPngPages(
  pages: Array<{ bytes: Uint8Array; width: number; height: number; effectiveScale: number }>,
  docTitle = 'Dossier Ficha B'
): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib');
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(docTitle);
  pdfDoc.setCreator('Where is my ficha');

  for (const page of pages) {
    const img = await pdfDoc.embedPng(page.bytes);
    const scale = Math.max(1, page.effectiveScale || 1);
    const ptW = Math.max(120, Math.round((page.width / scale) * 0.75));
    const ptH = Math.max(120, Math.round((page.height / scale) * 0.75));
    const pdfPage = pdfDoc.addPage([ptW, ptH]);
    pdfPage.drawImage(img, { x: 0, y: 0, width: ptW, height: ptH });
  }

  const saved = await pdfDoc.save();
  const ab = new ArrayBuffer(saved.byteLength);
  new Uint8Array(ab).set(saved);
  return new Blob([ab], { type: 'application/pdf' });
}

/**
 * Empaqueta múltiples láminas en un archivo `.zip` real usando `fflate` (sin recompresión sobre PNG/WebP).
 */
export function buildZipFromPages(
  pages: ClassicExportPageArtifact[],
  manifestText?: string
): Blob {
  const entries: Record<string, Uint8Array> = {};
  for (const p of pages) {
    entries[p.filename] = p.bytes;
  }
  if (manifestText) {
    entries['README.txt'] = strToU8(manifestText);
  }
  const zipped = zipSync(entries, { level: 0 });
  const ab = new ArrayBuffer(zipped.byteLength);
  new Uint8Array(ab).set(zipped);
  return new Blob([ab], { type: 'application/zip' });
}

async function canvasToUint8Array(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo codificar la lámina.'))), mime, quality);
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Orquestador secuencial multipágina de Ficha B:
 * captura sección por sección con SnapDOM y entrega `.zip`, `.pdf` o `.png`.
 */
export async function exportClassicSheetVisual(
  rawChar: any,
  options: ClassicExportOptions = {}
): Promise<ClassicExportResult> {
  if (typeof document === 'undefined' || !document.body) {
    throw new Error('No hay DOM disponible para exportar la Ficha B.');
  }

  const format: ClassicExportFormat = options.format || 'zip-png';
  const requestedScale: TierlistVisualScale = options.scale || 2;
  const inventory = buildClassicExportInventory(rawChar);
  const selectedIds = options.sectionIds?.length
    ? new Set(options.sectionIds)
    : new Set(inventory.filter((s) => s.defaultSelected).map((s) => s.id));
  const sections = inventory.filter((s) => selectedIds.has(s.id));

  if (sections.length === 0) {
    throw new Error('Selecciona al menos una sección para exportar.');
  }

  const targetSections = format === 'png-single' ? [sections[0]] : sections;
  const total = targetSections.length;
  options.onProgress?.({ phase: 'preparing', current: 0, total });

  const { snapdom } = await import('@zumer/snapdom');
  const pages: ClassicExportPageArtifact[] = [];
  const imgExt: 'png' | 'webp' = format === 'zip-webp' ? 'webp' : 'png';
  const imgMime = imgExt === 'webp' ? 'image/webp' : 'image/png';

  for (let i = 0; i < total; i++) {
    if (options.signal?.aborted) {
      throw new Error('Exportación cancelada por el usuario.');
    }
    const section = targetSections[i];
    options.onProgress?.({
      phase: 'rendering',
      current: i + 1,
      total,
      sectionId: section.id,
      sectionLabel: section.label,
    });

    const { html, width } = buildClassicSectionStageHtml(rawChar, section, i, total, options);
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-99999px;top:0;pointer-events:none;z-index:-1;opacity:1;visibility:visible;';
    host.innerHTML = html;
    document.body.appendChild(host);

    try {
      const rootEl = host.firstElementChild as HTMLElement | null;
      if (!rootEl) continue;

      const imgs = Array.from(rootEl.querySelectorAll('img'));
      await Promise.all(
        imgs.map(
          (img) =>
            new Promise<void>((resolve) => {
              const timer = setTimeout(resolve, 2000);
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
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const rect = rootEl.getBoundingClientRect();
      const logicalW = Math.max(320, Math.round(rect.width || width));
      const logicalH = Math.max(200, Math.round(rect.height || rootEl.scrollHeight || 600));
      const { effectiveScale } = resolveSafeExportScale(logicalW, logicalH, requestedScale);

      await bakeAbsoluteCroppedImagesInStage(rootEl, effectiveScale);
      await new Promise((r) => requestAnimationFrame(r));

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
      const canvas = await capture.toCanvas();
      const bytes = await canvasToUint8Array(canvas, imgMime, imgExt === 'webp' ? 0.94 : undefined);

      pages.push({
        sectionId: section.id,
        sectionLabel: section.label,
        filename: buildClassicSectionPageFilename(i, section, imgExt),
        mimeType: imgMime,
        bytes,
        width: canvas.width,
        height: canvas.height,
        effectiveScale,
      });
    } finally {
      host.remove();
    }
  }

  options.onProgress?.({ phase: 'packaging', current: total, total });

  const charName = String(unwrapRaw(rawChar)?.basics?.fullName || unwrapRaw(rawChar)?.name || 'Ficha B');
  const filename = buildClassicExportArchiveFilename(rawChar, format, targetSections[0]);

  let blob: Blob;
  let mimeType: string;

  if (format === 'png-single') {
    const first = pages[0];
    const ab = new ArrayBuffer(first.bytes.byteLength);
    new Uint8Array(ab).set(first.bytes);
    blob = new Blob([ab], { type: 'image/png' });
    mimeType = 'image/png';
  } else if (format === 'pdf') {
    blob = await buildMultipagePdfFromPngPages(pages, `${charName} — Dossier`);
    mimeType = 'application/pdf';
  } else {
    const manifest = [
      `Where is my ficha — Dossier Ficha B`,
      `Personaje: ${charName}`,
      `Secciones incluidas (${pages.length}):`,
      ...pages.map((p, idx) => `  ${idx + 1}. ${p.sectionLabel} (${p.filename})`),
    ].join('\n');
    blob = buildZipFromPages(pages, manifest);
    mimeType = 'application/zip';
  }

  options.onProgress?.({ phase: 'done', current: total, total });

  return {
    blob,
    filename,
    mimeType,
    format,
    pageCount: pages.length,
    pages,
  };
}

export { triggerBlobDownload };
