/**
 * @file src/core/ui/screenPipette.ts
 * Herramienta compartida de cuentagotas (EyeDropper API nativa con fallback HUD en pantalla)
 * reutilizada por el selector de color global y la barra flotante de texto enriquecido.
 */

function toHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export interface ScreenPipetteOptions {
  initialHex?: string;
  onHideUi?: () => void;
  onRestoreUi?: () => void;
}

/**
 * Abre el cuentagotas nativo (`EyeDropper`) si está disponible y en contexto seguro;
 * en caso contrario despliega una lupa HUD limpia que muestrea `<img>`, `<canvas>` y estilos DOM.
 * Devuelve `#rrggbb` o `null` si el usuario cancela.
 */
export async function pickColorFromScreen(options: ScreenPipetteOptions = {}): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  const w = window as unknown as Record<string, unknown>;
  const { initialHex = '#ffffff', onHideUi, onRestoreUi } = options;

  // 1. Intentar EyeDropper nativo de Chromium
  if ('EyeDropper' in window && window.isSecureContext !== false) {
    w._wimsfEyeDropperActive = true;
    onHideUi?.();
    try {
      const EyeDropperCtor = w.EyeDropper as new () => { open: () => Promise<{ sRGBHex?: string }> };
      const eyeDropper = new EyeDropperCtor();
      const result = await eyeDropper.open();
      onRestoreUi?.();
      setTimeout(() => {
        w._wimsfEyeDropperActive = false;
      }, 120);
      if (result?.sRGBHex) {
        return result.sRGBHex.toLowerCase();
      }
      return null;
    } catch (err: unknown) {
      onRestoreUi?.();
      setTimeout(() => {
        w._wimsfEyeDropperActive = false;
      }, 120);
      const errName = (err as { name?: string })?.name;
      if (errName === 'AbortError' || String(err).includes('AbortError')) {
        return null;
      }
    }
  }

  // 2. Fallback: pipeta HUD en pantalla (Firefox / HTTP local)
  if (document.getElementById('hud-pipette-loupe')) return null;

  return new Promise<string | null>((resolve) => {
    w._wimsfEyeDropperActive = true;
    onHideUi?.();

    const styleEl = document.createElement('style');
    styleEl.id = 'hud-pipette-style';
    styleEl.textContent = '* { cursor: crosshair !important; }';
    document.head.appendChild(styleEl);

    const loupe = document.createElement('div');
    loupe.id = 'hud-pipette-loupe';
    loupe.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      z-index: 1000090;
      pointer-events: none;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      background: var(--wiki-bg-canvas, #141720);
      border: 1px solid var(--wiki-accent, #cda869);
      border-radius: var(--wiki-radius-sm, 2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75);
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      font-weight: 600;
      color: var(--wiki-text-main, #f1f5f9);
      transform: translate3d(-9999px, -9999px, 0);
      user-select: none;
    `;

    const swatch = document.createElement('span');
    swatch.style.cssText = `width: 14px; height: 14px; border: 1px solid rgba(255,255,255,0.7); display: inline-block; flex-shrink: 0; background-color: ${initialHex};`;

    const hexLabel = document.createElement('span');
    hexLabel.textContent = initialHex.toUpperCase();
    hexLabel.style.letterSpacing = '0.04em';

    const tip = document.createElement('span');
    tip.textContent = 'Clic capturar · Esc salir';
    tip.style.cssText = 'font-size: 10px; opacity: 0.65; font-weight: 400; font-family: system-ui, sans-serif; margin-left: 2px;';

    loupe.appendChild(swatch);
    loupe.appendChild(hexLabel);
    loupe.appendChild(tip);
    document.body.appendChild(loupe);

    let currentHoverHex = initialHex;

    const sampleImgPixel = (el: HTMLImageElement, clientX: number, clientY: number): string | null => {
      if (!el.complete || el.naturalWidth <= 0 || el.naturalHeight <= 0) return null;
      try {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return null;
        const style = window.getComputedStyle(el);
        const fit = style.objectFit || 'fill';
        const natRatio = el.naturalWidth / el.naturalHeight;
        const boxRatio = rect.width / rect.height;

        let drawW = rect.width;
        let drawH = rect.height;
        let offsetX = 0;
        let offsetY = 0;

        if (fit === 'cover') {
          if (natRatio > boxRatio) {
            drawH = rect.height;
            drawW = rect.height * natRatio;
            offsetX = (rect.width - drawW) / 2;
          } else {
            drawW = rect.width;
            drawH = rect.width / natRatio;
            offsetY = (rect.height - drawH) / 2;
          }
        } else if (fit === 'contain') {
          if (natRatio > boxRatio) {
            drawW = rect.width;
            drawH = rect.width / natRatio;
            offsetY = (rect.height - drawH) / 2;
          } else {
            drawH = rect.height;
            drawW = rect.height * natRatio;
            offsetX = (rect.width - drawW) / 2;
          }
        }

        const relX = (clientX - rect.left - offsetX) / drawW;
        const relY = (clientY - rect.top - offsetY) / drawH;
        if (relX < 0 || relX > 1 || relY < 0 || relY > 1) return null;

        const imgX = Math.max(0, Math.min(el.naturalWidth - 1, Math.floor(relX * el.naturalWidth)));
        const imgY = Math.max(0, Math.min(el.naturalHeight - 1, Math.floor(relY * el.naturalHeight)));

        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(el, imgX, imgY, 1, 1, 0, 0, 1, 1);
          const pixel = ctx.getImageData(0, 0, 1, 1).data;
          if (pixel[3] > 0) return toHex(pixel[0], pixel[1], pixel[2]);
        }
      } catch {
        // Ignorar imagen CORS tainted
      }
      return null;
    };

    const sampleColorAt = (clientX: number, clientY: number): string => {
      const stack =
        typeof document.elementsFromPoint === 'function'
          ? document.elementsFromPoint(clientX, clientY)
          : [document.elementFromPoint(clientX, clientY)].filter((x): x is Element => Boolean(x));

      for (const el of stack) {
        if (!el || el === loupe || loupe.contains(el)) continue;
        if (el.tagName === 'IMG') {
          const imgHex = sampleImgPixel(el as HTMLImageElement, clientX, clientY);
          if (imgHex) return imgHex;
        }
        if (el.tagName === 'CANVAS') {
          try {
            const cEl = el as HTMLCanvasElement;
            const rect = cEl.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              const cx = Math.max(0, Math.min(cEl.width - 1, Math.floor(((clientX - rect.left) * cEl.width) / rect.width)));
              const cy = Math.max(0, Math.min(cEl.height - 1, Math.floor(((clientY - rect.top) * cEl.height) / rect.height)));
              const ctx = cEl.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                const pixel = ctx.getImageData(cx, cy, 1, 1).data;
                if (pixel[3] > 0) return toHex(pixel[0], pixel[1], pixel[2]);
              }
            }
          } catch {
            // Ignorar canvas tainted
          }
        }
      }

      const topEl = stack.find((el) => el && el !== loupe && !loupe.contains(el)) || null;
      let curr: Element | null = topEl;
      while (curr && curr !== document.body && curr !== document.documentElement) {
        const style = window.getComputedStyle(curr);
        const bg = style.backgroundColor;
        if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
          const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          if (match) {
            const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1;
            if (alpha > 0.05) {
              return toHex(parseInt(match[1], 10), parseInt(match[2], 10), parseInt(match[3], 10));
            }
          }
        }
        if (curr.children.length === 0 && curr.textContent?.trim()) {
          const fg = style.color;
          const matchFg = fg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (matchFg) {
            return toHex(parseInt(matchFg[1], 10), parseInt(matchFg[2], 10), parseInt(matchFg[3], 10));
          }
        }
        curr = curr.parentElement;
      }

      return currentHoverHex;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hex = sampleColorAt(e.clientX, e.clientY);
      if (hex) {
        currentHoverHex = hex;
        swatch.style.backgroundColor = hex;
        hexLabel.textContent = hex.toUpperCase();
      }
      let posX = e.clientX + 16;
      let posY = e.clientY + 16;
      if (posX + 240 > window.innerWidth) posX = e.clientX - 240;
      if (posY + 42 > window.innerHeight) posY = e.clientY - 42;
      loupe.style.transform = `translate3d(${Math.round(posX)}px, ${Math.round(posY)}px, 0)`;
    };

    const suppressDown = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerdown', suppressDown, true);
      window.removeEventListener('mousedown', suppressDown, true);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('contextmenu', onContextMenu, true);
      styleEl.remove();
      loupe.remove();
    };

    const finish = (capturedHex: string | null) => {
      cleanup();
      onRestoreUi?.();
      setTimeout(() => {
        w._wimsfEyeDropperActive = false;
      }, 120);
      resolve(capturedHex ? capturedHex.toLowerCase() : null);
    };

    const onClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      finish(sampleColorAt(e.clientX, e.clientY) || currentHoverHex);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        finish(null);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      finish(null);
    };

    setTimeout(() => {
      window.addEventListener('pointermove', onPointerMove, true);
      window.addEventListener('pointerdown', suppressDown, true);
      window.addEventListener('mousedown', suppressDown, true);
      window.addEventListener('click', onClick, true);
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('contextmenu', onContextMenu, true);
    }, 0);
  });
}
