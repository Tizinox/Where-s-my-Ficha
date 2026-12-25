/**
 * @file src/core/ui/smoothDragEngine.ts
 * Motor universal de Drag & Drop fluido (Pointer Events + Indicador Flotante Único + Ghost compacto + Auto-Scroll + FLIP).
 * Pensado para todo el programa (Estudio de Secciones, Ficha A, Barra de Secciones, Habilidades, Arsenal, Panel Principal).
 *
 * Ventajas frente a HTML5 DnD nativo:
 *  - Una sola barra guía flotante interpolada por GPU (transform: translate3d) -> cero parpadeo en gaps.
 *  - Ghost pill compacto junto al cursor -> nunca tapa el destino de soltado.
 *  - Auto-scroll suave acelerado en bordes de cualquier contenedor scrollable o ventana.
 *  - Animación FLIP automática al reordenar -> los elementos vecinos se deslizan con suavidad.
 *  - Funciona tanto con ratón como con táctil / lápiz (Pointer Events) sin chocar con Alpine x-for.
 */

export type DropIndicatorMode = 'horizontal' | 'vertical' | 'outline';

export interface DropIndicatorClipRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface DropIndicatorState {
  mode: DropIndicatorMode;
  x: number;
  y: number;
  width: number;
  height: number;
  accent?: string;
  label?: string;
  /** Etiqueta a izquierda o derecha en modo vertical */
  labelSide?: 'left' | 'right' | 'center';
  /** Rectángulo visible máximo dentro del cual recortar el indicador (evita pisar headers/ribbons) */
  clipRect?: DropIndicatorClipRect | null;
  /** Si es true, posiciona al instante sin transición (ideal durante scroll o cambios bruscos de tamaño) */
  snap?: boolean;
}

export interface DragGhostOptions {
  label: string;
  sublabel?: string;
  accent?: string;
  badge?: string;
}

export interface PointerDragSessionConfig<TResult = unknown> {
  /** Evento pointerdown inicial */
  event: PointerEvent;
  /** Etiqueta del ghost flotante compacto */
  ghost: DragGhostOptions;
  /** Umbral de movimiento en px antes de iniciar el arrastre (default 6px; protege clics normales) */
  threshold?: number;
  /** Contenedor(es) con scroll automático al acercarse a bordes */
  scrollContainer?: HTMLElement | (() => HTMLElement | null) | null;
  /** Elemento origen que se atenúa visualmente durante el arrastre */
  sourceEl?: HTMLElement | null;
  /** Llamado una vez que el puntero cruza el umbral y empieza realmente el arrastre */
  onStart?: (ctx: { clientX: number; clientY: number }) => void;
  /** Llamado en cada movimiento del puntero (y durante auto-scroll); devuelve estado del indicador o null */
  onMove: (ctx: {
    clientX: number;
    clientY: number;
    event: PointerEvent | null;
  }) => { indicator: DropIndicatorState | null; result?: TResult };
  /** Llamado al soltar con el último result devuelto por onMove */
  onDrop: (result: TResult | undefined, ctx: { clientX: number; clientY: number }) => void;
  /** Llamado al cancelar (Esc, blur, pointercancel) o al terminar */
  onCancel?: () => void;
  /** Llamado siempre al finalizar (drop o cancel) */
  onEnd?: () => void;
}

export interface LinearDropOptions {
  /** Eje principal de la lista ('vertical' por defecto) */
  axis?: 'vertical' | 'horizontal';
  /** Margen de histéresis en px alrededor del punto medio para evitar parpadeo */
  hysteresisPx?: number;
  /** Índice previo y posición previa para aplicar histéresis */
  prevIndex?: number | null;
  prevPos?: 'before' | 'after' | null;
  /** Índice arrastrado (si pertenece a la misma lista) para omitir posiciones no-op */
  draggedIndex?: number | null;
  /** Padding vertical/horizontal del indicador en el hueco entre ítems */
  gapOffset?: number;
}

export interface LinearDropMatch {
  index: number;
  pos: 'before' | 'after';
  el: HTMLElement;
  rect: DOMRect;
  lineX: number;
  lineY: number;
  lineWidth: number;
  lineHeight: number;
}

interface FlipSnapshotItem {
  key: string;
  rect: DOMRect;
}

const INDICATOR_ID = 'wimsf-drop-indicator';
const GHOST_ID = 'wimsf-drag-ghost';

let activeCleanup: (() => void) | null = null;
let indicatorVisible = false;
let indicatorLastMode: DropIndicatorMode | null = null;
let indicatorLastGeom: { x: number; y: number; width: number; height: number } | null = null;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getDefaultAccent(): string {
  if (typeof document === 'undefined') return '#C8AA6E';
  const v = getComputedStyle(document.documentElement).getPropertyValue('--wiki-accent').trim();
  return v || '#C8AA6E';
}

function ensureIndicatorEl(): HTMLDivElement | null {
  if (typeof document === 'undefined' || !document.body) return null;
  let el = document.getElementById(INDICATOR_ID) as HTMLDivElement | null;
  if (!el) {
    el = document.createElement('div');
    el.id = INDICATOR_ID;
    el.className = 'wimsf-drop-indicator';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <span class="wimsf-di-dot-a"></span>
      <span class="wimsf-di-bar"></span>
      <span class="wimsf-di-dot-b"></span>
      <span class="wimsf-di-label"></span>
    `;
    document.body.appendChild(el);
  }
  return el;
}

function ensureGhostEl(): HTMLDivElement | null {
  if (typeof document === 'undefined' || !document.body) return null;
  let el = document.getElementById(GHOST_ID) as HTMLDivElement | null;
  if (!el) {
    el = document.createElement('div');
    el.id = GHOST_ID;
    el.className = 'wimsf-drag-ghost';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <span class="wimsf-dg-grip" aria-hidden="true">⋮⋮</span>
      <span class="wimsf-dg-badge"></span>
      <span class="wimsf-dg-text">
        <span class="wimsf-dg-title"></span>
        <span class="wimsf-dg-sub"></span>
      </span>
    `;
    document.body.appendChild(el);
  }
  return el;
}

/**
 * Muestra o desliza suavemente la barra guía global hacia la nueva geometría.
 */
export function showDropIndicator(state: DropIndicatorState | null): void {
  const el = ensureIndicatorEl();
  if (!el) return;
  if (!state) {
    hideDropIndicator();
    return;
  }

  let x = state.x;
  let y = state.y;
  let width = state.width;
  let height = state.height;
  let topClipped = false;

  if (state.clipRect) {
    const c = state.clipRect;
    if (state.mode === 'horizontal') {
      if (y < c.top - 2 || y > c.bottom + 2) {
        hideDropIndicator();
        return;
      }
      const clampedLeft = Math.max(x, c.left);
      const clampedRight = Math.min(x + width, c.right);
      if (clampedRight <= clampedLeft + 4) {
        hideDropIndicator();
        return;
      }
      x = clampedLeft;
      width = clampedRight - clampedLeft;
      topClipped = y - c.top < 22;
    } else if (state.mode === 'vertical') {
      if (x < c.left - 8 || x > c.right + 8) {
        hideDropIndicator();
        return;
      }
      const clampedTop = Math.max(y, c.top + 2);
      const clampedBottom = Math.min(y + height, c.bottom - 2);
      if (clampedBottom <= clampedTop + 10) {
        hideDropIndicator();
        return;
      }
      y = clampedTop;
      height = clampedBottom - clampedTop;
    } else {
      // outline
      topClipped = y < c.top + 14;
      const clampedTop = Math.max(y, c.top + 2);
      const clampedBottom = Math.min(y + height, c.bottom - 2);
      const clampedLeft = Math.max(x, c.left + 2);
      const clampedRight = Math.min(x + width, c.right - 2);
      if (clampedBottom <= clampedTop + 12 || clampedRight <= clampedLeft + 12) {
        hideDropIndicator();
        return;
      }
      x = clampedLeft;
      y = clampedTop;
      width = clampedRight - clampedLeft;
      height = clampedBottom - clampedTop;
    }
  }

  const accent = state.accent || getDefaultAccent();
  const modeChanged = indicatorLastMode !== state.mode;
  const bigJump = Boolean(
    indicatorLastGeom && (
      Math.abs(indicatorLastGeom.height - height) > 110 ||
      Math.abs(indicatorLastGeom.width - width) > 180 ||
      Math.abs(indicatorLastGeom.y - y) > 220
    )
  );
  const shouldSnap = Boolean(state.snap) || !indicatorVisible || modeChanged || (state.mode === 'outline' && bigJump);

  el.style.setProperty('--di-accent', accent);
  el.dataset.mode = state.mode;
  el.dataset.labelSide = state.labelSide || 'center';
  el.dataset.topClipped = topClipped ? 'true' : 'false';

  const labelEl = el.querySelector('.wimsf-di-label') as HTMLElement | null;
  if (labelEl) {
    if (state.label) {
      labelEl.textContent = state.label;
      labelEl.style.display = 'inline-flex';
    } else {
      labelEl.textContent = '';
      labelEl.style.display = 'none';
    }
  }

  // En el primer frame, durante scroll o al saltar entre contenedores de distinta altura, posicionar sin lag
  if (shouldSnap) {
    el.classList.add('is-snapping');
  }

  el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  el.style.width = `${Math.max(3, Math.round(width))}px`;
  el.style.height = `${Math.max(3, Math.round(height))}px`;

  if (shouldSnap) {
    // Force reflow para que el siguiente movimiento suave sí interpole
    void el.offsetWidth;
    el.classList.remove('is-snapping');
  }

  el.classList.add('is-visible');
  indicatorVisible = true;
  indicatorLastMode = state.mode;
  indicatorLastGeom = { x, y, width, height };
}

export function hideDropIndicator(): void {
  const el = typeof document !== 'undefined' ? document.getElementById(INDICATOR_ID) : null;
  if (el) {
    el.classList.remove('is-visible');
  }
  indicatorVisible = false;
  indicatorLastMode = null;
  indicatorLastGeom = null;
}

function showGhost(opts: DragGhostOptions, clientX: number, clientY: number): void {
  const el = ensureGhostEl();
  if (!el) return;
  const accent = opts.accent || getDefaultAccent();
  el.style.setProperty('--dg-accent', accent);

  const titleEl = el.querySelector('.wimsf-dg-title') as HTMLElement | null;
  const subEl = el.querySelector('.wimsf-dg-sub') as HTMLElement | null;
  const badgeEl = el.querySelector('.wimsf-dg-badge') as HTMLElement | null;

  if (titleEl) titleEl.textContent = (opts.label || 'Elemento').trim() || 'Elemento';
  if (subEl) {
    subEl.textContent = opts.sublabel || '';
    subEl.style.display = opts.sublabel ? 'block' : 'none';
  }
  if (badgeEl) {
    badgeEl.textContent = opts.badge || '';
    badgeEl.style.display = opts.badge ? 'inline-flex' : 'none';
  }

  moveGhost(clientX, clientY);
  el.classList.add('is-visible');
}

function moveGhost(clientX: number, clientY: number): void {
  const el = typeof document !== 'undefined' ? document.getElementById(GHOST_ID) : null;
  if (!el) return;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const estW = Math.min(240, el.offsetWidth || 180);
  const estH = el.offsetHeight || 36;
  const x = Math.max(8, Math.min(vw - estW - 8, clientX + 14));
  const y = Math.max(8, Math.min(vh - estH - 8, clientY + 12));
  el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) rotate(-1deg)`;
}

function hideGhost(): void {
  const el = typeof document !== 'undefined' ? document.getElementById(GHOST_ID) : null;
  if (el) {
    el.classList.remove('is-visible');
  }
}

/**
 * Resuelve el destino más cercano en una lista lineal (vertical u horizontal),
 * tolerando huecos (`gap`) entre elementos y aplicando histéresis en la línea media
 * para eliminar cualquier parpadeo al mover el puntero.
 */
export function resolveLinearDrop(
  items: HTMLElement[],
  clientX: number,
  clientY: number,
  options: LinearDropOptions = {}
): LinearDropMatch | null {
  if (!items || items.length === 0) return null;
  const axis = options.axis || 'vertical';
  const hysteresis = options.hysteresisPx ?? 8;
  const gapOffset = options.gapOffset ?? 4;

  let bestIdx = -1;
  let bestDist = Infinity;
  let bestRect: DOMRect | null = null;

  for (let i = 0; i < items.length; i++) {
    const rect = items[i].getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;

    let dist: number;
    if (axis === 'vertical') {
      const dy = clientY < rect.top ? rect.top - clientY : (clientY > rect.bottom ? clientY - rect.bottom : 0);
      const dx = clientX < rect.left ? rect.left - clientX : (clientX > rect.right ? clientX - rect.right : 0);
      // Priorizamos proximidad vertical, penalizando levemente si está lejos horizontalmente
      dist = dy + dx * 0.35;
    } else {
      const dx = clientX < rect.left ? rect.left - clientX : (clientX > rect.right ? clientX - rect.right : 0);
      const dy = clientY < rect.top ? rect.top - clientY : (clientY > rect.bottom ? clientY - rect.bottom : 0);
      dist = dx + dy * 0.35;
    }

    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
      bestRect = rect;
    }
  }

  if (bestIdx < 0 || !bestRect) return null;

  // Calcular antes/después con histéresis suave alrededor del punto medio
  let pos: 'before' | 'after';
  if (axis === 'vertical') {
    const midY = bestRect.top + bestRect.height / 2;
    if (options.prevIndex === bestIdx && options.prevPos) {
      if (options.prevPos === 'before' && clientY <= midY + hysteresis) {
        pos = 'before';
      } else if (options.prevPos === 'after' && clientY >= midY - hysteresis) {
        pos = 'after';
      } else {
        pos = clientY < midY ? 'before' : 'after';
      }
    } else {
      pos = clientY < midY ? 'before' : 'after';
    }
  } else {
    const midX = bestRect.left + bestRect.width / 2;
    if (options.prevIndex === bestIdx && options.prevPos) {
      if (options.prevPos === 'before' && clientX <= midX + hysteresis) {
        pos = 'before';
      } else if (options.prevPos === 'after' && clientX >= midX - hysteresis) {
        pos = 'after';
      } else {
        pos = clientX < midX ? 'before' : 'after';
      }
    } else {
      pos = clientX < midX ? 'before' : 'after';
    }
  }

  // Omitir posición no-op si el elemento quedaría exactamente en el mismo lugar
  if (options.draggedIndex !== null && options.draggedIndex !== undefined && options.draggedIndex >= 0) {
    if (bestIdx === options.draggedIndex) return null;
    const rawInsert = pos === 'before' ? bestIdx : bestIdx + 1;
    const destIdx = rawInsert > options.draggedIndex ? rawInsert - 1 : rawInsert;
    if (destIdx === options.draggedIndex) return null;
  }

  // Posición visual centrada en el hueco entre este bloque y su vecino adyacente
  let lineX = bestRect.left;
  let lineY = bestRect.top;
  let lineWidth = bestRect.width;
  let lineHeight = 3;

  if (axis === 'vertical') {
    if (pos === 'before') {
      const prevRect = bestIdx > 0 ? items[bestIdx - 1].getBoundingClientRect() : null;
      if (prevRect && prevRect.bottom <= bestRect.top && Math.abs(prevRect.left - bestRect.left) < 40) {
        lineY = (prevRect.bottom + bestRect.top) / 2 - 1.5;
      } else {
        lineY = bestRect.top - gapOffset;
      }
    } else {
      const nextRect = bestIdx < items.length - 1 ? items[bestIdx + 1].getBoundingClientRect() : null;
      if (nextRect && nextRect.top >= bestRect.bottom && Math.abs(nextRect.left - bestRect.left) < 40) {
        lineY = (bestRect.bottom + nextRect.top) / 2 - 1.5;
      } else {
        lineY = bestRect.bottom + gapOffset - 1.5;
      }
    }
    lineX = bestRect.left;
    lineWidth = bestRect.width;
    lineHeight = 3;
  } else {
    if (pos === 'before') {
      const prevRect = bestIdx > 0 ? items[bestIdx - 1].getBoundingClientRect() : null;
      if (prevRect && prevRect.right <= bestRect.left) {
        lineX = (prevRect.right + bestRect.left) / 2 - 1.5;
      } else {
        lineX = bestRect.left - gapOffset;
      }
    } else {
      const nextRect = bestIdx < items.length - 1 ? items[bestIdx + 1].getBoundingClientRect() : null;
      if (nextRect && nextRect.left >= bestRect.right) {
        lineX = (bestRect.right + nextRect.left) / 2 - 1.5;
      } else {
        lineX = bestRect.right + gapOffset - 1.5;
      }
    }
    lineY = bestRect.top;
    lineWidth = 3;
    lineHeight = bestRect.height;
  }

  return {
    index: bestIdx,
    pos,
    el: items[bestIdx],
    rect: bestRect,
    lineX,
    lineY,
    lineWidth,
    lineHeight,
  };
}

/**
 * Captura las posiciones actuales (First) para animar con FLIP tras una mutación reactiva de Alpine.
 */
export function captureFlipRects(
  containerOrDoc: ParentNode | null,
  selector: string,
  keyAttr = 'data-flip-key'
): Map<string, FlipSnapshotItem> {
  const map = new Map<string, FlipSnapshotItem>();
  if (prefersReducedMotion() || !containerOrDoc) return map;

  const nodes = Array.from(containerOrDoc.querySelectorAll(selector)) as HTMLElement[];
  for (const el of nodes) {
    const key = el.getAttribute(keyAttr) || el.id;
    if (!key) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    map.set(key, { key, rect });
  }
  return map;
}

/**
 * Reproduce la transición FLIP (Last -> Invert -> Play) comparando contra el snapshot capturado.
 */
export function playFlipAnimation(
  beforeMap: Map<string, FlipSnapshotItem>,
  containerOrDoc: ParentNode | null,
  selector: string,
  keyAttr = 'data-flip-key',
  durationMs = 240
): void {
  if (prefersReducedMotion() || !beforeMap || beforeMap.size === 0 || !containerOrDoc) return;

  const nodes = Array.from(containerOrDoc.querySelectorAll(selector)) as HTMLElement[];
  const animated: HTMLElement[] = [];

  for (const el of nodes) {
    const key = el.getAttribute(keyAttr) || el.id;
    if (!key) continue;
    const prev = beforeMap.get(key);
    if (!prev) continue;
    const nextRect = el.getBoundingClientRect();
    if (nextRect.width === 0 && nextRect.height === 0) continue;

    const dx = prev.rect.left - nextRect.left;
    const dy = prev.rect.top - nextRect.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    if (Math.abs(dx) > 2200 || Math.abs(dy) > 2200) continue;

    el.style.transition = 'none';
    el.style.transform = `translate3d(${Math.round(dx)}px, ${Math.round(dy)}px, 0)`;
    el.style.willChange = 'transform';
    animated.push(el);
  }

  if (animated.length === 0) return;

  // Force layout
  void document.body.offsetHeight;

  requestAnimationFrame(() => {
    for (const el of animated) {
      el.style.transition = `transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`;
      el.style.transform = 'translate3d(0, 0, 0)';
    }
    window.setTimeout(() => {
      for (const el of animated) {
        if (el.isConnected) {
          el.style.transition = '';
          el.style.transform = '';
          el.style.willChange = '';
        }
      }
    }, durationMs + 40);
  });
}

/**
 * Ejecuta una mutación de reordenamiento con animación FLIP automática tras el tick de Alpine.
 */
export function runWithFlip(
  containerOrDoc: ParentNode | null,
  selector: string,
  mutate: () => void,
  keyAttr = 'data-flip-key',
  durationMs = 240
): void {
  const before = captureFlipRects(containerOrDoc, selector, keyAttr);
  mutate();
  if (before.size === 0 || typeof requestAnimationFrame === 'undefined') return;
  // Dos frames/microticks aseguran que Alpine haya parcheado el DOM tras la mutación reactiva
  const alpine = (window as any).Alpine;
  const runPlay = () => {
    requestAnimationFrame(() => {
      playFlipAnimation(before, containerOrDoc, selector, keyAttr, durationMs);
    });
  };
  if (alpine && typeof alpine.nextTick === 'function') {
    alpine.nextTick(runPlay);
  } else {
    runPlay();
  }
}

/**
 * Inicia una sesión de arrastre basada en Pointer Events (ratón + táctil),
 * con umbral anti-clic, ghost compacto, barra guía flotante y auto-scroll en bordes.
 */
export function beginPointerDrag<TResult = unknown>(
  config: PointerDragSessionConfig<TResult>
): void {
  const startEvent = config.event;
  if (!startEvent) return;
  // Solo botón principal en ratón
  if (startEvent.pointerType === 'mouse' && startEvent.button !== 0) return;

  // Cancelar sesión previa si hubiera quedado alguna viva
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const pointerId = startEvent.pointerId;
  const startX = startEvent.clientX;
  const startY = startEvent.clientY;
  const threshold = config.threshold ?? 6;

  let dragging = false;
  let lastX = startX;
  let lastY = startY;
  let lastResult: TResult | undefined = undefined;
  let autoScrollRaf = 0;

  const getScrollTarget = (): HTMLElement | null => {
    if (typeof config.scrollContainer === 'function') {
      return config.scrollContainer();
    }
    if (config.scrollContainer) return config.scrollContainer;
    return (document.scrollingElement as HTMLElement | null) || document.documentElement;
  };

  const computeClipRect = (): DropIndicatorClipRect => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const scroller = getScrollTarget();
    const isDocScroller =
      !scroller ||
      scroller === document.documentElement ||
      scroller === document.body ||
      scroller === document.scrollingElement;

    if (!isDocScroller && scroller) {
      const r = scroller.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        return {
          top: Math.max(0, r.top),
          bottom: Math.min(vh, r.bottom),
          left: Math.max(0, r.left),
          right: Math.min(vw, r.right),
        };
      }
    }

    let safeTop = 0;
    const headerEl = typeof document !== 'undefined' ? document.getElementById('app-header') : null;
    if (headerEl && headerEl.offsetParent !== null) {
      const hr = headerEl.getBoundingClientRect();
      if (hr.height > 0 && hr.bottom > 0 && hr.bottom < vh / 2) {
        safeTop = Math.max(safeTop, hr.bottom);
      }
    }
    return { top: safeTop, bottom: vh, left: 0, right: vw };
  };

  const evaluateAt = (clientX: number, clientY: number, ev: PointerEvent | null, snap = false) => {
    const out = config.onMove({ clientX, clientY, event: ev });
    lastResult = out?.result;
    if (out?.indicator) {
      const clipRect = out.indicator.clipRect === undefined ? computeClipRect() : out.indicator.clipRect;
      showDropIndicator({ ...out.indicator, clipRect, snap: snap || out.indicator.snap });
    } else {
      showDropIndicator(null);
    }
  };

  const onAnyScroll = () => {
    if (!dragging) return;
    evaluateAt(lastX, lastY, null, true);
  };

  const stepAutoScroll = () => {
    if (!dragging) {
      autoScrollRaf = 0;
      return;
    }

    const scroller = getScrollTarget();
    let scrolled = false;

    if (scroller) {
      const isDocScroller = scroller === document.documentElement || scroller === document.body || scroller === document.scrollingElement;
      const boundsTop = isDocScroller ? 0 : scroller.getBoundingClientRect().top;
      const boundsBottom = isDocScroller ? window.innerHeight : scroller.getBoundingClientRect().bottom;
      const edgeBand = 72;

      let deltaY = 0;
      if (lastY < boundsTop + edgeBand && lastY >= boundsTop - 40) {
        const ratio = Math.max(0, Math.min(1, 1 - (lastY - boundsTop) / edgeBand));
        deltaY = -(2.5 + ratio * ratio * 15);
      } else if (lastY > boundsBottom - edgeBand && lastY <= boundsBottom + 40) {
        const ratio = Math.max(0, Math.min(1, 1 - (boundsBottom - lastY) / edgeBand));
        deltaY = 2.5 + ratio * ratio * 15;
      }

      if (deltaY !== 0) {
        const prevTop = scroller.scrollTop;
        scroller.scrollTop += deltaY;
        if (scroller.scrollTop !== prevTop) {
          scrolled = true;
        }
      }
    }

    if (scrolled) {
      evaluateAt(lastX, lastY, null, true);
    }

    autoScrollRaf = requestAnimationFrame(stepAutoScroll);
  };

  const blockNextClick = () => {
    const swallow = (ce: MouseEvent) => {
      ce.preventDefault();
      ce.stopPropagation();
    };
    window.addEventListener('click', swallow, { capture: true, once: true });
    window.setTimeout(() => {
      window.removeEventListener('click', swallow, { capture: true });
    }, 140);
  };

  const cleanup = (didDrop: boolean, isCancel: boolean) => {
    window.removeEventListener('pointermove', onPointerMove, true);
    window.removeEventListener('pointerup', onPointerUp, true);
    window.removeEventListener('pointercancel', onPointerCancel, true);
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('scroll', onAnyScroll, true);
    window.removeEventListener('blur', onBlur);

    if (autoScrollRaf) {
      cancelAnimationFrame(autoScrollRaf);
      autoScrollRaf = 0;
    }

    if (activeCleanup === cancelSession) {
      activeCleanup = null;
    }

    if (dragging) {
      dragging = false;
      document.body.classList.remove('wimsf-is-dragging');
      if (config.sourceEl) {
        config.sourceEl.classList.remove('wimsf-drag-source-dim');
      }
      hideDropIndicator();
      hideGhost();
      blockNextClick();

      if (didDrop) {
        try {
          config.onDrop(lastResult, { clientX: lastX, clientY: lastY });
        } catch (err) {
          console.error('[smoothDragEngine] Error onDrop:', err);
        }
      } else if (isCancel) {
        config.onCancel?.();
      }
      config.onEnd?.();
    }
  };

  const cancelSession = () => cleanup(false, true);
  activeCleanup = cancelSession;

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    lastX = e.clientX;
    lastY = e.clientY;

    if (!dragging) {
      const dist = Math.hypot(lastX - startX, lastY - startY);
      if (dist < threshold) return;

      dragging = true;
      document.body.classList.add('wimsf-is-dragging');
      if (config.sourceEl) {
        config.sourceEl.classList.add('wimsf-drag-source-dim');
      }
      // Limpiar cualquier selección de texto accidental al iniciar el arrastre
      try {
        window.getSelection?.()?.removeAllRanges?.();
      } catch { /* ignore */ }

      config.onStart?.({ clientX: lastX, clientY: lastY });
      showGhost(config.ghost, lastX, lastY);
      autoScrollRaf = requestAnimationFrame(stepAutoScroll);
    }

    e.preventDefault();
    moveGhost(lastX, lastY);
    evaluateAt(lastX, lastY, e);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    lastX = e.clientX;
    lastY = e.clientY;
    cleanup(dragging, false);
  };

  const onPointerCancel = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    cleanup(false, true);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && dragging) {
      e.preventDefault();
      e.stopPropagation();
      cleanup(false, true);
    }
  };

  const onBlur = () => {
    if (dragging) cleanup(false, true);
  };

  window.addEventListener('pointermove', onPointerMove, true);
  window.addEventListener('pointerup', onPointerUp, true);
  window.addEventListener('pointercancel', onPointerCancel, true);
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('scroll', onAnyScroll, true);
  window.addEventListener('blur', onBlur);
}

export function cancelActivePointerDrag(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

export const SmoothDrag = {
  beginPointerDrag,
  cancelActivePointerDrag,
  showDropIndicator,
  hideDropIndicator,
  resolveLinearDrop,
  captureFlipRects,
  playFlipAnimation,
  runWithFlip,
};

export function registerSmoothDragEngine(): void {
  if (typeof window !== 'undefined') {
    (window as any).SmoothDrag = SmoothDrag;
  }
}
