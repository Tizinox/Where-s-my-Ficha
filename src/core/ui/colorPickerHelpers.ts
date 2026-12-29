/**
 * @file src/core/ui/colorPickerHelpers.ts
 * Helpers puros y testeables para el sistema unificado de selectores de color:
 * - Parseo flexible de formatos de color (#HEX, HEX sin #, #RGB, rgb(), hsl()).
 * - Posicionamiento inteligente de popovers fixed dentro del viewport (auto-flip + clamping).
 * - Historial compartido de colores recientes (localStorage).
 * - Conservación de selección por offsets de texto + coloración / limpieza DOM determinista
 *   sin depender del frágil `document.execCommand('foreColor')`.
 */

import { ls } from '@core/db/storage.ts';

const RECENT_COLORS_KEY = 'superficha_recent_colors';
const MAX_RECENT_COLORS = 8;
let _memoryRecentColors: string[] | null = null;

export interface ViewportSize {
  width: number;
  height: number;
}

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface FloatingPopoverPosition {
  left: number;
  top: number;
  placement: 'bottom' | 'top';
}

export interface EditorTextOffsets {
  start: number;
  end: number;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function componentToHex(n: number): string {
  return clampByte(n).toString(16).padStart(2, '0');
}

function hslToHex(hRaw: number, sRaw: number, lRaw: number): string {
  const h = (((hRaw % 360) + 360) % 360) / 360;
  const s = Math.max(0, Math.min(100, sRaw)) / 100;
  const l = Math.max(0, Math.min(100, lRaw)) / 100;

  let r: number;
  let g: number;
  let b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, tRaw: number): number => {
      let t = tRaw;
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return `#${componentToHex(r * 255)}${componentToHex(g * 255)}${componentToHex(b * 255)}`;
}

/**
 * Acepta entradas de color en múltiples formatos:
 * - `#ff00aa`, `ff00aa`, `#f0a`, `f0a`
 * - `rgb(255, 0, 170)`, `rgba(255, 0, 170, 0.8)`, `255, 0, 170`
 * - `hsl(320, 100%, 50%)`, `hsla(320, 100%, 50%, 1)`
 * Devuelve `#rrggbb` en minúsculas o `null` si no es válido.
 */
export function parseFlexibleColorInput(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return null;

  // 1. HEX 6 dígitos (con o sin #)
  const hex6 = s.match(/^#?([0-9a-fA-F]{6})$/);
  if (hex6) {
    return `#${hex6[1].toLowerCase()}`;
  }

  // 2. HEX abreviado 3 dígitos (con o sin #)
  const hex3 = s.match(/^#?([0-9a-fA-F]{3})$/);
  if (hex3) {
    const [a, b, c] = hex3[1].toLowerCase().split('');
    return `#${a}${a}${b}${b}${c}${c}`;
  }

  // 3. rgb(...) / rgba(...) o tupla "r, g, b"
  const rgbMatch = s.match(
    /^(?:rgba?\s*\(\s*)?(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,/]\s*[\d.%]+)?\s*\)?$/i
  );
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if (r <= 255 && g <= 255 && b <= 255) {
      return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}`;
    }
  }

  // 4. hsl(...) / hsla(...)
  const hslMatch = s.match(
    /^hsla?\s*\(\s*(-?\d+(?:\.\d+)?)(?:deg)?\s*[,\s]\s*(\d+(?:\.\d+)?)%\s*[,\s]\s*(\d+(?:\.\d+)?)%(?:\s*[,/]\s*[\d.%]+)?\s*\)$/i
  );
  if (hslMatch) {
    return hslToHex(Number(hslMatch[1]), Number(hslMatch[2]), Number(hslMatch[3]));
  }

  return null;
}

/**
 * Calcula las coordenadas `fixed` óptimas de un popover flotante respecto a un elemento ancla,
 * invirtiendo automáticamente arriba/abajo y restringiendo siempre dentro del viewport visible.
 */
export function computeFloatingPopoverPosition(
  anchorRect: RectLike,
  popoverSize: { width: number; height: number },
  viewport: ViewportSize,
  options: { gap?: number; margin?: number; align?: 'left' | 'right' | 'center' } = {}
): FloatingPopoverPosition {
  const gap = options.gap ?? 8;
  const margin = options.margin ?? 12;
  const align = options.align ?? 'left';

  const vw = Math.max(320, Number(viewport.width) || 1280);
  const vh = Math.max(320, Number(viewport.height) || 720);
  const popW = Math.min(Math.max(180, Number(popoverSize.width) || 288), vw - margin * 2);
  const popH = Math.min(Math.max(160, Number(popoverSize.height) || 380), vh - margin * 2);

  let desiredLeft = anchorRect.left;
  if (align === 'right') {
    desiredLeft = anchorRect.right - popW;
  } else if (align === 'center') {
    desiredLeft = anchorRect.left + anchorRect.width / 2 - popW / 2;
  }

  const left = Math.round(Math.max(margin, Math.min(desiredLeft, vw - popW - margin)));

  const spaceBelow = vh - anchorRect.bottom - margin;
  const spaceAbove = anchorRect.top - margin;

  let placement: 'bottom' | 'top' = 'bottom';
  let desiredTop = anchorRect.bottom + gap;

  if (spaceBelow < popH + gap && spaceAbove > spaceBelow) {
    placement = 'top';
    desiredTop = anchorRect.top - popH - gap;
  }

  const top = Math.round(Math.max(margin, Math.min(desiredTop, vh - popH - margin)));

  return { left, top, placement };
}

/**
 * Lee el historial compartido de colores recientes usados en la aplicación.
 */
export function getRecentColors(): string[] {
  if (_memoryRecentColors !== null) {
    return [..._memoryRecentColors];
  }
  try {
    const raw = ls.getJSON(RECENT_COLORS_KEY, []);
    if (!Array.isArray(raw)) {
      _memoryRecentColors = [];
      return [];
    }
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of raw) {
      const parsed = parseFlexibleColorInput(item);
      if (parsed && !seen.has(parsed)) {
        seen.add(parsed);
        out.push(parsed);
        if (out.length >= MAX_RECENT_COLORS) break;
      }
    }
    _memoryRecentColors = out;
    return [...out];
  } catch {
    _memoryRecentColors = [];
    return [];
  }
}

/**
 * Limpia el historial de colores recientes (útil para tests y reseteos).
 */
export function clearRecentColors(): void {
  _memoryRecentColors = [];
  try {
    ls.remove(RECENT_COLORS_KEY);
  } catch {
    // Ignorar
  }
}

/**
 * Registra un color usado recientemente (MRU, máx. 8) y notifica por evento global
 * para que todos los selectores activos actualicen su fila de recientes.
 */
export function recordRecentColor(rawColor: string): string[] {
  const hex = parseFlexibleColorInput(rawColor);
  if (!hex) return getRecentColors();
  const prev = getRecentColors().filter((c) => c !== hex);
  const next = [hex, ...prev].slice(0, MAX_RECENT_COLORS);
  _memoryRecentColors = next;
  try {
    ls.setJSON(RECENT_COLORS_KEY, next);
  } catch {
    // Ignorar fallo de cuota / entorno sin localStorage
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('wimsf-recent-colors-updated', { detail: next }));
    } catch {
      // Ignorar
    }
  }
  return [...next];
}

// ── Selección segura por offsets de texto + coloración DOM determinista ─────

/**
 * Convierte un `Range` del editor a offsets lineales de texto [start, end] respecto al editor,
 * permitiendo reconstruir exactamente la selección aunque el DOM del editor se re-hidrate o pierda el foco.
 */
export function extractTextOffsetsInEditor(editor: HTMLElement, range: Range | null): EditorTextOffsets | null {
  if (!editor || !range || typeof document === 'undefined') return null;
  try {
    if (!editor.contains(range.startContainer) || !editor.contains(range.endContainer)) {
      return null;
    }
    const preStart = document.createRange();
    preStart.selectNodeContents(editor);
    preStart.setEnd(range.startContainer, range.startOffset);
    const start = preStart.toString().length;

    const preEnd = document.createRange();
    preEnd.selectNodeContents(editor);
    preEnd.setEnd(range.endContainer, range.endOffset);
    const end = preEnd.toString().length;

    if (end <= start) return null;
    return { start, end };
  } catch {
    return null;
  }
}

/**
 * Reconstruye un `Range` exacto dentro del editor a partir de sus offsets de texto [start, end].
 */
export function restoreRangeFromTextOffsets(editor: HTMLElement, offsets: EditorTextOffsets | null): Range | null {
  if (!editor || !offsets || offsets.end <= offsets.start || typeof document === 'undefined') return null;

  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let consumed = 0;
  let startNode: Text | null = null;
  let startOffset = 0;
  let endNode: Text | null = null;
  let endOffset = 0;

  let current = walker.nextNode() as Text | null;
  while (current) {
    const len = current.nodeValue?.length || 0;
    const nextConsumed = consumed + len;

    if (!startNode && offsets.start >= consumed && offsets.start <= nextConsumed) {
      startNode = current;
      startOffset = offsets.start - consumed;
    }
    if (!endNode && offsets.end >= consumed && offsets.end <= nextConsumed) {
      endNode = current;
      endOffset = offsets.end - consumed;
      break;
    }
    consumed = nextConsumed;
    current = walker.nextNode() as Text | null;
  }

  if (!startNode || !endNode) return null;
  try {
    const range = document.createRange();
    range.setStart(startNode, startOffset);
    range.setEnd(endNode, endOffset);
    return range;
  } catch {
    return null;
  }
}

function isPureColorSpan(el: Element | null): el is HTMLSpanElement {
  if (!el || el.tagName !== 'SPAN') return false;
  if (el.className || el.hasAttribute('data-shortcode') || el.getAttribute('contenteditable') === 'false') {
    return false;
  }
  const style = (el as HTMLElement).style;
  if (!style || style.length === 0) return false;
  for (let i = 0; i < style.length; i++) {
    if (style[i].toLowerCase() !== 'color') return false;
  }
  return true;
}

function collectTextSlicesInRange(
  editor: HTMLElement,
  range: Range
): Array<{ node: Text; start: number; end: number }> {
  const slices: Array<{ node: Text; start: number; end: number }> = [];
  if (!editor || !range || range.collapsed) return slices;

  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let tn = walker.nextNode() as Text | null;
  while (tn) {
    const text = tn.nodeValue || '';
    const len = text.length;
    if (len > 0 && !tn.parentElement?.closest('[contenteditable="false"]')) {
      let intersects = false;
      try {
        intersects = range.intersectsNode(tn);
      } catch {
        intersects = false;
      }

      if (intersects) {
        const s = tn === range.startContainer ? range.startOffset : 0;
        const e = tn === range.endContainer ? range.endOffset : len;
        if (e > s) {
          slices.push({ node: tn, start: s, end: e });
        }
      }
    }
    tn = walker.nextNode() as Text | null;
  }
  return slices;
}

function unwrapElement(el: Element): void {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) {
    parent.insertBefore(el.firstChild, el);
  }
  parent.removeChild(el);
}

/**
 * Aplica un color hexadecimal a un `Range` dentro de `editor` de forma 100 % determinista
 * (sin depender de `execCommand` ni del foco activo). Preserva negritas, cursivas,
 * saltos de línea y emojis, y devuelve el nuevo `Range` cubriendo el texto coloreado.
 */
export function applyColorToDomRange(editor: HTMLElement, range: Range, rawColor: string): Range | null {
  const hex = parseFlexibleColorInput(rawColor);
  if (!editor || !range || range.collapsed || !hex || typeof document === 'undefined') return null;

  const slices = collectTextSlicesInRange(editor, range);
  if (slices.length === 0) return null;

  const coloredNodes: Node[] = [];

  for (const slice of slices) {
    let target = slice.node;
    const len = target.nodeValue?.length || 0;
    if (slice.end < len) {
      target.splitText(slice.end);
    }
    if (slice.start > 0) {
      target = target.splitText(slice.start);
    }

    const parent = target.parentElement;
    if (parent && parent !== editor && isPureColorSpan(parent) && parent.childNodes.length === 1) {
      parent.style.color = hex;
      coloredNodes.push(target);
      continue;
    }

    const span = document.createElement('span');
    span.style.color = hex;
    target.parentNode?.insertBefore(span, target);
    span.appendChild(target);
    coloredNodes.push(target);
  }

  // Fusionar spans de color adyacentes idénticos si el padre es el mismo
  for (const node of coloredNodes) {
    const span = node.parentElement;
    if (!span || !isPureColorSpan(span)) continue;
    const prev = span.previousSibling;
    if (prev && prev.nodeType === Node.ELEMENT_NODE && isPureColorSpan(prev as Element)) {
      if ((prev as HTMLElement).style.color === span.style.color) {
        while (span.firstChild) {
          prev.appendChild(span.firstChild);
        }
        span.parentNode?.removeChild(span);
      }
    }
  }

  try {
    const first = coloredNodes[0];
    const last = coloredNodes[coloredNodes.length - 1];
    const nextRange = document.createRange();
    nextRange.setStart(first, 0);
    nextRange.setEnd(last, (last.nodeValue || '').length);
    return nextRange;
  } catch {
    return null;
  }
}

/**
 * Quita el color únicamente del texto seleccionado dentro de `range`, conservando intacto
 * el color de las partes no seleccionadas del mismo párrafo o span.
 */
export function removeColorFromDomRange(editor: HTMLElement, range: Range): Range | null {
  if (!editor || !range || range.collapsed || typeof document === 'undefined') return null;

  const slices = collectTextSlicesInRange(editor, range);
  if (slices.length === 0) return null;

  const touchedNodes: Text[] = [];

  for (const slice of slices) {
    let target = slice.node;
    const len = target.nodeValue?.length || 0;
    if (slice.end < len) {
      target.splitText(slice.end);
    }
    if (slice.start > 0) {
      target = target.splitText(slice.start);
    }
    touchedNodes.push(target);

    // Subir hasta el editor y dividir/limpiar cualquier ancestro con color explícito
    let curr: Node = target;
    while (curr.parentElement && curr.parentElement !== editor) {
      const parent = curr.parentElement;
      const hasColor = Boolean(parent.style?.color) || (parent.tagName === 'FONT' && parent.hasAttribute('color'));
      if (!hasColor) {
        curr = parent;
        continue;
      }

      // Dividir `parent` en [antes, curr, después] para no quitar color a hermanos fuera de la selección
      const beforeNodes: ChildNode[] = [];
      const afterNodes: ChildNode[] = [];
      let seenCurr = false;
      for (const sibling of Array.from(parent.childNodes)) {
        if (sibling === curr) {
          seenCurr = true;
        } else if (!seenCurr) {
          beforeNodes.push(sibling);
        } else {
          afterNodes.push(sibling);
        }
      }

      const grandParent = parent.parentNode;
      if (!grandParent) break;

      if (beforeNodes.length > 0) {
        const beforeClone = parent.cloneNode(false) as HTMLElement;
        beforeNodes.forEach((n) => beforeClone.appendChild(n));
        grandParent.insertBefore(beforeClone, parent);
      }

      if (afterNodes.length > 0) {
        const afterClone = parent.cloneNode(false) as HTMLElement;
        afterNodes.forEach((n) => afterClone.appendChild(n));
        grandParent.insertBefore(afterClone, parent.nextSibling);
      }

      parent.style.color = '';
      if (parent.tagName === 'FONT') parent.removeAttribute('color');

      if ((parent.tagName === 'SPAN' || parent.tagName === 'FONT') && !parent.getAttribute('style') && !parent.className) {
        unwrapElement(parent);
      } else {
        curr = parent;
      }
    }
  }

  try {
    const first = touchedNodes[0];
    const last = touchedNodes[touchedNodes.length - 1];
    const nextRange = document.createRange();
    nextRange.setStart(first, 0);
    nextRange.setEnd(last, (last.nodeValue || '').length);
    return nextRange;
  } catch {
    return null;
  }
}
