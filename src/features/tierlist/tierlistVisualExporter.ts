/**
 * @file src/features/tierlist/tierlistVisualExporter.ts
 * Motor de exportación visual de alta fidelidad para Tier Lists.
 *
 * Arquitectura (Opción A):
 * - Captura DOM real con `@zumer/snapdom` (SVG foreignObject nativo del navegador + `reconcile: true`
 *   + `embedFonts: true` + `compress: false`) para fidelidad 1:1 sin deformar avatares, textos ni CSS.
 * - Composición opcional del fondo real (wallpaper custom/sync con cover matemático, patrón HUD o color sólido).
 * - Salida en PNG lossless, WebP alta calidad, portapapeles (ClipboardItem PNG) y PDF lossless con `pdf-lib`.
 */

export type TierlistVisualFormat = 'png' | 'webp' | 'pdf';
export type TierlistVisualBackground = 'current' | 'theme' | 'transparent';
export type TierlistVisualScale = 1 | 2 | 3;

export interface TierlistVisualExportOptions {
  format?: TierlistVisualFormat;
  scale?: TierlistVisualScale;
  background?: TierlistVisualBackground;
  includeHeader?: boolean;
  includeCounter?: boolean;
  hideEmptyTiers?: boolean;
  padding?: number;
  title?: string;
}

export interface TierlistVisualRenderResult {
  canvas: HTMLCanvasElement;
  blob: Blob;
  mimeType: string;
  extension: TierlistVisualFormat;
  width: number;
  height: number;
  effectiveScale: number;
  clampedScale: boolean;
}

interface BackgroundRenderConfig {
  mode: 'pattern' | 'custom' | 'sync';
  imageUrl: string;
  opacity: number;
  blur: number;
  zoom: number;
  posX: number;
  posY: number;
  rgbChannels: string;
  outerColor: string;
}

const MAX_SAFE_CANVAS_EDGE = 14000;
const MAX_SAFE_CANVAS_PIXELS = 90_000_000;

/**
 * Calcula una escala segura que respete los límites de tamaño de canvas del navegador.
 */
export function resolveSafeExportScale(
  logicalWidth: number,
  logicalHeight: number,
  requestedScale: TierlistVisualScale,
): { effectiveScale: number; clamped: boolean } {
  const safeW = Math.max(1, logicalWidth);
  const safeH = Math.max(1, logicalHeight);
  let scale = Number(requestedScale) || 2;
  if (scale < 1) scale = 1;
  if (scale > 3) scale = 3;

  const edgeLimitScale = Math.min(MAX_SAFE_CANVAS_EDGE / safeW, MAX_SAFE_CANVAS_EDGE / safeH);
  const pixelLimitScale = Math.sqrt(MAX_SAFE_CANVAS_PIXELS / (safeW * safeH));
  const maxAllowed = Math.min(edgeLimitScale, pixelLimitScale);

  if (scale > maxAllowed) {
    const clampedScale = Math.max(0.5, Math.floor(maxAllowed * 100) / 100);
    return { effectiveScale: clampedScale, clamped: true };
  }
  return { effectiveScale: scale, clamped: false };
}

/**
 * Construye el predicado de exclusión de nodos para SnapDOM.
 */
export function createBoardExcludePredicate(options: {
  includeHeader: boolean;
  includeCounter?: boolean;
  hideEmptyTiers: boolean;
}): (el: Element) => boolean {
  const { includeHeader, includeCounter = true, hideEmptyTiers } = options;
  return (el: Element): boolean => {
    if (el.getAttribute('data-export-ignore') === 'true') return true;
    if (!includeHeader && el.getAttribute('data-tierlist-export-header') === 'true') return true;
    if (!includeCounter && el.getAttribute('data-tierlist-classified-counter') === 'true') return true;
    if (hideEmptyTiers && el.classList.contains('tierlist-row-lane') && el.getAttribute('data-tier-empty') === 'true') {
      return true;
    }
    return false;
  };
}

/**
 * Genera un nombre de archivo limpio a partir del título de la Tier List.
 */
export function buildTierlistExportFilename(title: string, extension: TierlistVisualFormat): string {
  const safe = String(title || 'tierlist')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `${safe || 'tierlist'}_tierlist.${extension}`;
}

/**
 * Espera a que las fuentes web y todas las imágenes visibles dentro del tablero estén decodificadas.
 */
async function waitForBoardAssetsReady(boardEl: HTMLElement): Promise<void> {
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1800)),
      ]);
    }
  } catch {
    // Continuar con fuentes disponibles
  }

  const imgs = Array.from(boardEl.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 1800);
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

/**
 * Carga una imagen externa/local para composición de fondo evitando contaminar el canvas.
 */
function loadBackgroundImage(src: string, timeoutMs = 3000): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const isLocal = src.startsWith('data:') || src.startsWith('blob:');
    if (!isLocal) {
      img.crossOrigin = 'anonymous';
    }
    const timer = setTimeout(() => resolve(null), timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img.naturalWidth > 0 ? img : null);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

/**
 * Lee el estado actual del fondo de la Tier List y variables CSS del tema activo.
 */
function readCurrentBackgroundConfig(): BackgroundRenderConfig {
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, any>) : null;
  const settings = win?.Alpine?.store?.('settings');
  const chars = win?.Alpine?.store?.('characters');
  const app = win?.Alpine?.store?.('app');

  let outerColor = '#07090d';
  try {
    const computed = getComputedStyle(document.documentElement).getPropertyValue('--wiki-bg-outer').trim();
    if (computed) outerColor = computed;
  } catch {
    // Fallback oscuro seguro
  }

  const mode: 'pattern' | 'custom' | 'sync' =
    settings?.tierlistBgMode === 'custom' || settings?.tierlistBgMode === 'sync'
      ? settings.tierlistBgMode
      : 'pattern';

  let rawUrl = '';
  let opacity = 65;
  let blur = 0;
  let zoom = 100;
  let posX = 50;
  let posY = 50;

  if (mode === 'custom' && settings?.tierlistBgUrl) {
    rawUrl = settings.tierlistBgUrl;
    opacity = Number(settings.tierlistBgOpacity ?? 65);
    blur = Number(settings.tierlistBgBlur ?? 0);
    zoom = Number(settings.tierlistBgZoom ?? 100);
    posX = Number(settings.tierlistBgPosX ?? 50);
    posY = Number(settings.tierlistBgPosY ?? 50);
  } else if (mode === 'sync') {
    if (settings?.dashboardBgMode === 'custom' && settings?.dashboardBgUrl) {
      rawUrl = settings.dashboardBgUrl;
    } else if (settings?.dashboardBgMode === 'dynamic') {
      rawUrl =
        chars?.active?.basics?.bannerDataUrl ||
        chars?.active?.presentation?.background?.image ||
        chars?.list?.[0]?.basics?.bannerDataUrl ||
        '';
    }
    opacity = Number(settings?.dashboardBgOpacity ?? 60);
    blur = Number(settings?.dashboardBgBlur ?? 0);
    zoom = Number(settings?.dashboardBgZoom ?? 100);
    posX = Number(settings?.dashboardBgPosX ?? 50);
    posY = Number(settings?.dashboardBgPosY ?? 50);
  }

  const isNonImageBg =
    typeof rawUrl === 'string' &&
    (rawUrl.startsWith('anim:') || Boolean(settings?.isVideoBg?.(rawUrl)));
  const safeRawUrl = isNonImageBg ? '' : rawUrl;
  const resolvedUrl =
    safeRawUrl && typeof app?.getOptimizedImageUrl === 'function'
      ? app.getOptimizedImageUrl(safeRawUrl)
      : rawUrl;

  return {
    mode,
    imageUrl: resolvedUrl || '',
    opacity: Math.max(0, Math.min(100, isNaN(opacity) ? 65 : opacity)),
    blur: Math.max(0, isNaN(blur) ? 0 : blur),
    zoom: Math.max(50, isNaN(zoom) ? 100 : zoom),
    posX: Math.max(0, Math.min(100, isNaN(posX) ? 50 : posX)),
    posY: Math.max(0, Math.min(100, isNaN(posY) ? 50 : posY)),
    rgbChannels: String(settings?.rgbChannels || '0, 240, 255'),
    outerColor,
  };
}

/**
 * Dibuja una imagen sobre un rectángulo con `object-fit: cover` matemático exacto + zoom y punto focal.
 */
function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  destW: number,
  destH: number,
  zoomPct: number,
  posXPct: number,
  posYPct: number,
  blurPx: number,
  scale: number,
): void {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = destW / Math.max(1, destH);
  const zoomFactor = Math.max(1, zoomPct / 100);

  let drawW = destW;
  let drawH = destH;
  if (imgRatio > boxRatio) {
    drawH = destH * zoomFactor;
    drawW = drawH * imgRatio;
  } else {
    drawW = destW * zoomFactor;
    drawH = drawW / imgRatio;
  }

  const offsetX = (destW - drawW) * (posXPct / 100);
  const offsetY = (destH - drawH) * (posYPct / 100);

  ctx.save();
  if (blurPx > 0) {
    ctx.filter = `blur(${Math.round(blurPx * scale)}px)`;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

/**
 * Compone el tablero capturado con el fondo elegido (wallpaper real, patrón HUD, tema sólido o transparente).
 */
async function composeBoardCanvas(
  boardCanvas: HTMLCanvasElement,
  effectiveScale: number,
  background: TierlistVisualBackground,
  logicalPadding: number,
): Promise<HTMLCanvasElement> {
  if (background === 'transparent') {
    return boardCanvas;
  }

  const pad = Math.round(Math.max(0, logicalPadding) * effectiveScale);
  const outW = boardCanvas.width + pad * 2;
  const outH = boardCanvas.height + pad * 2;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return boardCanvas;

  const bgCfg = readCurrentBackgroundConfig();

  // 1. Base sólida del tema
  ctx.fillStyle = bgCfg.outerColor || '#07090d';
  ctx.fillRect(0, 0, outW, outH);

  // 2. Fondo activo (imagen custom/sync o patrón HUD)
  if (background === 'current') {
    if ((bgCfg.mode === 'custom' || bgCfg.mode === 'sync') && bgCfg.imageUrl) {
      const bgImg = await loadBackgroundImage(bgCfg.imageUrl);
      if (bgImg) {
        drawCoverImage(ctx, bgImg, outW, outH, bgCfg.zoom, bgCfg.posX, bgCfg.posY, bgCfg.blur, effectiveScale);
        // Velo de opacidad exacto
        ctx.save();
        ctx.globalAlpha = bgCfg.opacity / 100;
        ctx.fillStyle = bgCfg.outerColor || '#07090d';
        ctx.fillRect(0, 0, outW, outH);
        ctx.restore();
      }
    } else if (bgCfg.mode === 'pattern') {
      // Resplandor radial superior + grilla sutil 28px escalada
      const rad = ctx.createRadialGradient(outW * 0.5, 0, 0, outW * 0.5, 0, Math.max(outW, outH) * 0.72);
      rad.addColorStop(0, `rgba(${bgCfg.rgbChannels}, 0.13)`);
      rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, outW, outH);

      const step = Math.max(8, Math.round(28 * effectiveScale));
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = Math.max(1, effectiveScale * 0.75);
      ctx.beginPath();
      for (let x = 0; x <= outW; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, outH);
      }
      for (let y = 0; y <= outH; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(outW, y + 0.5);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Dibujar el tablero capturado con nitidez exacta
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = Math.round(22 * effectiveScale);
  ctx.shadowOffsetY = Math.round(8 * effectiveScale);
  ctx.drawImage(boardCanvas, pad, pad);
  ctx.restore();

  return outCanvas;
}

function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer().then((buf) => new Uint8Array(buf));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer el blob de imagen.'));
    reader.readAsArrayBuffer(blob);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`No se pudo codificar la imagen en formato ${mimeType}.`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

/**
 * Empaqueta un PNG lossless dentro de un documento PDF con `pdf-lib` (sin pérdida JPEG ni cortes de fila).
 */
export async function buildLosslessPdfFromPngBytes(
  pngBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number,
  effectiveScale: number,
  title = 'Tier List',
): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib');
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(title || 'Tier List');
  pdfDoc.setCreator("Where's my Ficha");
  pdfDoc.setProducer("Where's my Ficha (SnapDOM + pdf-lib)");

  const pngImage = await pdfDoc.embedPng(pngBytes);
  const scale = Math.max(0.5, effectiveScale || 1);
  // 1 CSS px ≈ 0.75 pt (72pt / 96dpi) para dimensiones físicas proporcionadas y nítidas
  const pageWidth = Math.max(100, (pixelWidth / scale) * 0.75);
  const pageHeight = Math.max(100, (pixelHeight / scale) * 0.75);

  const page = pdfDoc.addPage([pageWidth, pageHeight]);
  page.drawImage(pngImage, {
    x: 0,
    y: 0,
    width: pageWidth,
    height: pageHeight,
  });

  const pdfBytes = await pdfDoc.save();
  const normalizedBytes = new Uint8Array(pdfBytes.byteLength);
  normalizedBytes.set(pdfBytes);
  return new Blob([normalizedBytes.buffer], { type: 'application/pdf' });
}

/**
 * Captura `#tierlist-render-board` con `@zumer/snapdom` y genera el resultado en PNG, WebP o PDF lossless.
 */
export async function renderTierlistVisual(
  boardEl: HTMLElement,
  options: TierlistVisualExportOptions = {},
): Promise<TierlistVisualRenderResult> {
  if (!boardEl) {
    throw new Error('No se encontró el tablero de la Tier List para capturar.');
  }

  const format: TierlistVisualFormat = options.format || 'png';
  const requestedScale: TierlistVisualScale = options.scale || 2;
  // PDF siempre lleva fondo sólido/actual (no transparencia)
  const background: TierlistVisualBackground =
    format === 'pdf' && options.background === 'transparent'
      ? 'theme'
      : (options.background || 'current');
  const includeHeader = options.includeHeader !== false;
  const includeCounter = options.includeCounter !== false;
  const hideEmptyTiers = Boolean(options.hideEmptyTiers);
  const padding = options.padding ?? (background === 'transparent' ? 0 : 24);

  await waitForBoardAssetsReady(boardEl);

  const rect = boardEl.getBoundingClientRect();
  const logicalW = Math.max(320, Math.round(rect.width || boardEl.scrollWidth || 1200));
  const logicalH = Math.max(200, Math.round(rect.height || boardEl.scrollHeight || 700));
  const { effectiveScale, clamped } = resolveSafeExportScale(
    logicalW + padding * 2,
    logicalH + padding * 2,
    requestedScale,
  );

  const { snapdom } = await import('@zumer/snapdom');
  const excludeFn = createBoardExcludePredicate({ includeHeader, includeCounter, hideEmptyTiers });

  const capture = await snapdom(boardEl, {
    scale: effectiveScale,
    dpr: 1,
    backgroundColor: null,
    embedFonts: true,
    reconcile: true,
    compress: false,
    fast: true,
    invalidate: true,
    exclude: excludeFn,
    excludeMode: 'remove',
  });

  const rawBoardCanvas = await capture.toCanvas();
  const finalCanvas = await composeBoardCanvas(rawBoardCanvas, effectiveScale, background, padding);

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
    const pdfBlob = await buildLosslessPdfFromPngBytes(
      pngBytes,
      finalCanvas.width,
      finalCanvas.height,
      effectiveScale,
      options.title || 'Tier List',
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
}

/**
 * Descarga un Blob como archivo en el navegador.
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Copia una imagen PNG al portapapeles del sistema (ideal para pegar en Discord, X, WhatsApp).
 */
export async function copyPngBlobToClipboard(pngBlob: Blob): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    throw new Error('Tu navegador no admite copiar imágenes directamente al portapapeles.');
  }
  await navigator.clipboard.write([
    new ClipboardItem({ 'image/png': pngBlob }),
  ]);
}
