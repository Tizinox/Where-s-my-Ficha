/**
 * utils/textFormatterEngine.js
 * Motor Global de Formato de Texto Enriquecido (WYSIWYG y Preview)
 * 
 * Permite que los usuarios vean y editen texto en Negrita, Cursiva, Subrayado y Tachado
 * DIRECTAMENTE en pantalla (sin ver molestos asteriscos crudos ** o *) tanto en Modo Edición
 * como en Modo Vista Previa / Lectura, manteniendo compatibilidad total con Discord Markdown,
 * almacenamiento en Alpine.js y persistencia en JSON/localStorage.
 */

import { escapeHtml, sanitizeHexColor } from '@core/security/sanitize.ts';
import { buildInlineEmojiHtml, createInlineEmojiElement } from '@features/emojis/emojiHelpers.ts';
import {
  parseFlexibleColorInput,
  computeFloatingPopoverPosition,
  getRecentColors,
  recordRecentColor,
  extractTextOffsetsInEditor,
  restoreRangeFromTextOffsets,
  applyColorToDomRange,
  removeColorFromDomRange,
} from '@core/ui/colorPickerHelpers.ts';
import { pickColorFromScreen } from '@core/ui/screenPipette.ts';

/**
 * Convierte valores de color a formato Hexadecimal limpio (#rrggbb)
 */
export function rgbToHex(color) {
  if (!color || typeof color !== 'string') return color || '#ffffff';
  const trimmed = color.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  if (/^#[0-9a-f]{6}$/.test(trimmed)) return trimmed;
  if (trimmed.startsWith('#')) return trimmed;
  const match = trimmed.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (match) {
    const r = parseInt(match[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(match[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(match[3], 10).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
  }
  return trimmed;
}

export function hsvToRgb(h, s, v) {
  s = Math.max(0, Math.min(100, s)) / 100;
  v = Math.max(0, Math.min(100, v)) / 100;
  h = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h >= 0 && h < 60) { r = c; g = x; b = 0; }
  else if (h >= 60 && h < 120) { r = x; g = c; b = 0; }
  else if (h >= 120 && h < 180) { r = 0; g = c; b = x; }
  else if (h >= 180 && h < 240) { r = 0; g = x; b = c; }
  else if (h >= 240 && h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255)
  };
}

export function rgbToHsv(r, g, b) {
  r = Math.max(0, Math.min(255, r)) / 255;
  g = Math.max(0, Math.min(255, g)) / 255;
  b = Math.max(0, Math.min(255, b)) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (max !== min) {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    v: Math.round(v * 100)
  };
}

export function rgbValuesToHex(r, g, b) {
  return '#' + [r, g, b].map(x => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('');
}

export function rgbToHsl(r, g, b) {
  r = Math.max(0, Math.min(255, r)) / 255;
  g = Math.max(0, Math.min(255, g)) / 255;
  b = Math.max(0, Math.min(255, b)) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

export function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;

  if (h >= 0 && h < 60) { r = c; g = x; b = 0; }
  else if (h >= 60 && h < 120) { r = x; g = c; b = 0; }
  else if (h >= 120 && h < 180) { r = 0; g = c; b = x; }
  else if (h >= 180 && h < 240) { r = 0; g = x; b = c; }
  else if (h >= 240 && h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255)
  };
}

export function hexToHsv(hex) {
  const clean = (hex || '').replace(/^#/, '');
  let r = 255, g = 255, b = 255;
  if (clean.length === 6) {
    r = parseInt(clean.substring(0, 2), 16) || 0;
    g = parseInt(clean.substring(2, 4), 16) || 0;
    b = parseInt(clean.substring(4, 6), 16) || 0;
  } else if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16) || 0;
    g = parseInt(clean[1] + clean[1], 16) || 0;
    b = parseInt(clean[2] + clean[2], 16) || 0;
  }
  return rgbToHsv(r, g, b);
}

/**
 * Sanea y repara cadenas que hayan sido contaminadas con tokens residuales
 * de color (_SPAN_COLOR_TOKEN_x, ___SPAN_COLOR_x___, etc.) por versiones previas.
 * @param {string} str Texto potencialmente contaminado
 * @returns {string} Texto saneado y limpio
 */
export function sanitizeCorruptedTokens(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/<u>\s*_*SPAN_COLOR(?:_TOKEN)?_\d+_*<\/u>_*/gi, '')
    .replace(/<u>([ \t\u200B\r\n]*)<\/u>/gi, (_, inner) => inner.replace(/[^\n]/g, ''))
    .replace(/<em>([ \t\u200B\r\n]*)<\/em>/gi, (_, inner) => inner.replace(/[^\n]/g, ''))
    .replace(/<strong>([ \t\u200B\r\n]*)<\/strong>/gi, (_, inner) => inner.replace(/[^\n]/g, ''))
    .replace(/<s>([ \t\u200B\r\n]*)<\/s>/gi, (_, inner) => inner.replace(/[^\n]/g, ''))
    .replace(/<span[^>]*>([ \t\u200B\r\n]*)<\/span>/gi, (_, inner) => inner.replace(/[^\n]/g, ''))
    .replace(/_*SPAN_COLOR(?:_TOKEN)?_\d+_*<\/u>_*/gi, '')
    .replace(/_+SPAN_COLOR(?:_TOKEN)?_\d+_*/gi, '')
    .replace(/_*SPAN_COLOR(?:_TOKEN)?_\d+_+/gi, '')
    .replace(/\bSPAN_COLOR(?:_TOKEN)?_\d+\b/gi, '')
    .replace(/____+/g, '__');
}

/**
 * Recorre recursivamente todas las propiedades de un objeto y purga
 * cualquier cadena que contenga tokens corruptos de color.
 * @param {object} obj Objeto a sanear (ej. Personaje)
 * @returns {boolean} True si se modificó alguna propiedad
 */
export function sanitizeCharacterData(obj) {
  if (!obj || typeof obj !== 'object') return false;
  let modified = false;
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    for (const key of Object.keys(node)) {
      const val = node[key];
      if (typeof val === 'string') {
        if (val.includes('SPAN_COLOR')) {
          node[key] = sanitizeCorruptedTokens(val);
          modified = true;
        }
      } else if (typeof val === 'object' && val !== null) {
        walk(val);
      }
    }
  }
  walk(obj);
  return modified;
}

/**
 * Parsea un segmento inline (colores, Markdown, emojis) ya normalizado sin bloques de alineación.
 */
function _parseInlineRichSegment(rawSegment) {
  let html = rawSegment;

  // 1. Proteger bloques de color canónicos <span style="color: ...">...</span>
  const spanTokens = [];
  html = html.replace(/<span style="color:\s*([^;"]+);?">([\s\S]*?)<\/span>/gi, (match, colorRaw, inner) => {
    const idx = spanTokens.length;
    const hex = sanitizeHexColor(rgbToHex(colorRaw.trim()), '#ffffff');
    spanTokens.push({ hex, inner });
    return `\uE000COLORTKN${idx}\uE001`;
  });

  // 1b. Proteger tags span de color que hayan quedado sin cerrar por versiones anteriores
  html = html.replace(/<span style="color:\s*([^;"]+);?">([^<]*)$/gi, (match, colorRaw, inner) => {
    const idx = spanTokens.length;
    const hex = sanitizeHexColor(rgbToHex(colorRaw.trim()), '#ffffff');
    spanTokens.push({ hex, inner });
    return `\uE000COLORTKN${idx}\uE001`;
  });

  // 2. Escapar caracteres HTML inseguros
  html = escapeHtml(html);

  // 3. Transformar sintaxis de Markdown y shortcodes de emoticonos sobre texto ya escapado
  html = applyInlineMarkdown(html);

  // 4. Restaurar, escapar y parsear internamente los bloques de color (previniendo XSS en inner)
  spanTokens.forEach((tok, idx) => {
    const parsedInner = applyInlineMarkdown(escapeHtml(tok.inner));
    html = html.replaceAll(`\uE000COLORTKN${idx}\uE001`, `<span style="color: ${tok.hex};">${parsedInner}</span>`);
  });

  return html;
}

const VALID_TEXT_ALIGNS = new Set(['left', 'center', 'right', 'justify']);

function _normalizeAlignValue(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'start') return 'left';
  if (clean === 'end') return 'right';
  return VALID_TEXT_ALIGNS.has(clean) ? clean : null;
}

/**
 * Convierte sintaxis Markdown o etiquetas HTML seguras a HTML estilizado para el editor y la vista previa.
 * @param {string} text Texto con Markdown o formato mixto
 * @returns {string} HTML renderizado
 */
export function parseMarkdownToHtml(text) {
  if (!text || typeof text !== 'string') return '';
  let html = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Limpieza preventiva de tokens corruptos heredados de versiones previas
  html = sanitizeCorruptedTokens(html);

  // Normalizar variantes de <font color="..."> a <span style="color: ...">
  html = html.replace(/<font\b[^>]*?\bcolor=(?:["']([^"']+)["']|([^\s>]+))[^>]*>/gi, (match, c1, c2) => {
    const color = rgbToHex(c1 || c2 || '');
    return `<span style="color: ${color};">`;
  });
  html = html.replace(/<\/font>/gi, '</span>');

  // Si no contiene caracteres de formato ni shortcodes de emoji (:codigo:), retornar texto seguro
  if (!/[*_~<>:]/.test(html)) {
    return escapeHtml(html).replace(/\n/g, '<br>');
  }

  // 0. Proteger bloques de alineación seguros <div|p style="text-align: ..."> / align="..."
  const alignTokens = [];
  const captureAlignBlock = (_match, alignRaw, inner) => {
    const align = _normalizeAlignValue(alignRaw);
    if (!align || align === 'left') return inner;
    const idx = alignTokens.length;
    alignTokens.push({ align, inner });
    return `\uE002ALIGNTKN${idx}\uE003`;
  };
  html = html.replace(
    /<(?:div|p)\b[^>]*?\bstyle=["'][^"']*?\btext-align:\s*(left|center|right|justify|start|end)\b[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|p)>/gi,
    captureAlignBlock
  );
  html = html.replace(
    /<(?:div|p)\b[^>]*?\balign=["']?(left|center|right|justify)["']?[^>]*>([\s\S]*?)<\/(?:div|p)>/gi,
    captureAlignBlock
  );

  // Procesar texto inline fuera de bloques de alineación
  html = _parseInlineRichSegment(html);

  if (alignTokens.length === 0) {
    return html.replace(/\n/g, '<br>');
  }

  // Preservar saltos de línea sin duplicar <br> alrededor de <div> (que ya es display:block)
  // Un solo \n pegado a un bloque alineado es el separador natural de párrafo;
  // saltos adicionales (\n\n+) se renderizan como <div><br></div> para mantener idempotencia.
  const lines = html.split('\n');
  const outParts = [];
  const tokenLineRegex = /^\uE002ALIGNTKN(\d+)\uE003$/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(tokenLineRegex);
    if (m) {
      const tok = alignTokens[Number(m[1])];
      const innerHtml = _parseInlineRichSegment(tok.inner).replace(/\n/g, '<br>');
      outParts.push(`<div style="text-align: ${tok.align};">${innerHtml || '<br>'}</div>`);
      continue;
    }

    // Reemplazar cualquier token alineado incrustado dentro de la línea
    const renderedLine = line.replace(/\uE002ALIGNTKN(\d+)\uE003/g, (_, idxStr) => {
      const tok = alignTokens[Number(idxStr)];
      const innerHtml = _parseInlineRichSegment(tok.inner).replace(/\n/g, '<br>');
      return `<div style="text-align: ${tok.align};">${innerHtml || '<br>'}</div>`;
    });

    const prevWasAlign = i > 0 && tokenLineRegex.test(lines[i - 1]);
    const nextIsAlign = i < lines.length - 1 && tokenLineRegex.test(lines[i + 1]);

    if (renderedLine === '') {
      if (prevWasAlign || nextIsAlign) {
        outParts.push('<div><br></div>');
      } else {
        outParts.push(i < lines.length - 1 ? '<br>' : '');
      }
    } else {
      if (nextIsAlign) {
        outParts.push(renderedLine);
      } else {
        outParts.push(i < lines.length - 1 ? `${renderedLine}<br>` : renderedLine);
      }
    }
  }

  return outParts.join('');
}

/**
 * Aplica formato Markdown inline y shortcodes de emojis sobre texto HTML-escapado.
 */
function applyInlineMarkdown(escapedText) {
  let out = escapedText
    .replace(/\*\*\*([^*]+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+?)\*(?=[^*]|$)/g, '$1<em>$2</em>')
    .replace(/(^|[^a-zA-Z0-9_])_([^_\n]+?)_(?=[^a-zA-Z0-9_]|$)/g, '$1<em>$2</em>')
    .replace(/__([^_]+?)__/g, '<u>$1</u>')
    .replace(/~~([^~]+?)~~/g, '<s>$1</s>');

  out = out.replace(/:([a-zA-Z0-9_ñÑ-]{2,32}):/g, (match, code) => {
    try {
      const emoji = window.Alpine?.store('customEmojis')?.getEmojiByShortcode(code);
      if (emoji && emoji.url) {
        const html = buildInlineEmojiHtml(emoji);
        if (html) return html;
      }
    } catch { }
    return match;
  });

  return out;
}

const SERIALIZE_BLOCK_TAGS = new Set([
  'DIV', 'P', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SECTION', 'ARTICLE'
]);

function _extractElementStyleState(el, parentState) {
  const next = { ...parentState };
  const tag = el.tagName ? el.tagName.toUpperCase() : '';

  if (tag === 'STRONG' || tag === 'B') next.bold = true;
  else if (tag === 'EM' || tag === 'I') next.italic = true;
  else if (tag === 'U') next.underline = true;
  else if (tag === 'S' || tag === 'DEL' || tag === 'STRIKE') next.strike = true;
  else if (tag === 'FONT') {
    const fontColor = el.getAttribute('color');
    if (fontColor) {
      const hex = rgbToHex(fontColor.trim());
      if (/^#[0-9a-f]{6}$/i.test(hex)) next.color = hex.toLowerCase();
    }
  }

  const styleAttr = el.getAttribute('style') || '';
  if (styleAttr) {
    const colorMatch = styleAttr.match(/(?:^|[;\s])color:\s*([^;]+)/i);
    if (colorMatch) {
      const hex = rgbToHex(colorMatch[1].trim());
      if (/^#[0-9a-f]{6}$/i.test(hex)) next.color = hex.toLowerCase();
    }
    if (/font-weight:\s*(bold|[6-9]\d\d)/i.test(styleAttr)) next.bold = true;
    else if (/font-weight:\s*(normal|[1-5]\d\d)/i.test(styleAttr)) next.bold = false;

    if (/font-style:\s*italic/i.test(styleAttr)) next.italic = true;
    else if (/font-style:\s*normal/i.test(styleAttr)) next.italic = false;

    if (/text-decoration(?:-line)?:\s*[^;]*underline/i.test(styleAttr)) next.underline = true;
    if (/text-decoration(?:-line)?:\s*[^;]*line-through/i.test(styleAttr)) next.strike = true;

    const alignMatch = styleAttr.match(/(?:^|[;\s])text-align:\s*(left|center|right|justify|start|end)/i);
    if (alignMatch) {
      const normalizedAlign = _normalizeAlignValue(alignMatch[1]);
      next.align = normalizedAlign === 'left' ? null : normalizedAlign;
    }
  }

  const alignAttr = el.getAttribute('align');
  if (alignAttr) {
    const normalizedAlign = _normalizeAlignValue(alignAttr);
    if (normalizedAlign) {
      next.align = normalizedAlign === 'left' ? null : normalizedAlign;
    }
  }

  return next;
}

function _blockHasAnyContent(el) {
  if (!el) return false;
  for (let i = 0; i < el.childNodes.length; i++) {
    const child = el.childNodes[i];
    if (child.nodeType === 3) {
      if ((child.nodeValue || '').replace(/\u200B/g, '').length > 0) return true;
    } else if (child.nodeType === 1) {
      const tag = child.tagName.toUpperCase();
      if (tag === 'BR' || tag === 'IMG') return true;
      if (_blockHasAnyContent(child)) return true;
    }
  }
  return false;
}

function _findTrailingPlaceholderBr(el) {
  if (!el) return null;
  for (let i = el.childNodes.length - 1; i >= 0; i--) {
    const child = el.childNodes[i];
    if (child.nodeType === 3) {
      const cleaned = (child.nodeValue || '').replace(/\u200B/g, '');
      if (cleaned.length > 0) return null;
    } else if (child.nodeType === 1) {
      const tag = child.tagName.toUpperCase();
      if (tag === 'BR') return child;
      if (tag === 'IMG' || SERIALIZE_BLOCK_TAGS.has(tag)) return null;
      const nested = _findTrailingPlaceholderBr(child);
      if (nested) return nested;
      if (_blockHasAnyContent(child)) return null;
    }
  }
  return null;
}

function _formatSerializedLine(runs, align = null) {
  if (!runs || runs.length === 0) return '';
  const body = runs.map((run) => {
    let out = run.text;
    if (!out) return '';
    const hasVisible = out.replace(/\u200B/g, '').trim().length > 0;
    if (hasVisible) {
      if (run.bold && !(out.startsWith('**') && out.endsWith('**'))) out = `**${out}**`;
      if (run.italic && !(out.startsWith('*') && out.endsWith('*'))) out = `*${out}*`;
      if (run.underline && !(out.startsWith('__') && out.endsWith('__'))) out = `__${out}__`;
      if (run.strike && !(out.startsWith('~~') && out.endsWith('~~'))) out = `~~${out}~~`;
    }
    if (run.color) {
      if (out.replace(/\u200B/g, '').length === 0) return '';
      out = `<span style="color: ${run.color};">${out}</span>`;
    }
    return out;
  }).join('');

  if (body && align && align !== 'left') {
    return `<div style="text-align: ${align};">${body}</div>`;
  }
  return body;
}

/**
 * Serializa el DOM del editor enriquecido a sintaxis Markdown limpia para guardar en el modelo de datos.
 * Recorre el árbol DOM para preservar con exactitud los saltos de línea, colores en bloques (<div style="...">),
 * líneas vacías con cursor coloreado (<div><span style="..."><br></span></div>) y combinaciones <br>+<div>.
 * @param {string|HTMLElement} source HTML o elemento contenedor
 * @returns {string} Texto en Markdown limpio para Discord y Alpine
 */
export function serializeHtmlToMarkdown(source) {
  if (!source) return '';

  const rawHtml = typeof source === 'string' ? source : (source.innerHTML || '');
  if (!rawHtml) return '';

  const cleanedHtml = sanitizeCorruptedTokens(rawHtml);

  // Recorrido DOM canónico (inmune a atributos style="" en <div>, spans con <br>, y <br> previos a <div>)
  if (typeof document !== 'undefined') {
    const container = document.createElement('div');
    container.innerHTML = cleanedHtml;

    const lines = [[]];
    const lineAligns = [null];
    let endedWithBr = false;
    let blockJustEnded = false;
    let hasEmittedAnything = false;

    const pushLine = (align = null) => {
      lines.push([]);
      lineAligns.push(align || null);
    };

    const ensureInlineLine = (align = null) => {
      if (blockJustEnded) {
        pushLine(align);
        blockJustEnded = false;
      } else if (align && !lineAligns[lineAligns.length - 1]) {
        lineAligns[lineAligns.length - 1] = align;
      }
      endedWithBr = false;
      hasEmittedAnything = true;
    };

    const appendText = (rawText, state) => {
      const normalized = String(rawText || '')
        .replace(/\u200B/g, '')
        .replace(/\u00A0/g, ' ')
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n');
      if (!normalized) return;

      const parts = normalized.split('\n');
      for (let i = 0; i < parts.length; i++) {
        if (i > 0) {
          pushLine(state.align || null);
          endedWithBr = false;
          blockJustEnded = false;
          hasEmittedAnything = true;
        }
        const seg = parts[i];
        if (!seg) continue;

        ensureInlineLine(state.align || null);
        const line = lines[lines.length - 1];
        const prev = line[line.length - 1];
        if (
          prev &&
          prev.color === state.color &&
          prev.bold === state.bold &&
          prev.italic === state.italic &&
          prev.underline === state.underline &&
          prev.strike === state.strike
        ) {
          prev.text += seg;
        } else {
          line.push({
            text: seg,
            color: state.color,
            bold: state.bold,
            italic: state.italic,
            underline: state.underline,
            strike: state.strike,
          });
        }
      }
    };

    const walkChildren = (parentEl, state, trailingBrToIgnore = null) => {
      for (let i = 0; i < parentEl.childNodes.length; i++) {
        const child = parentEl.childNodes[i];
        if (child.nodeType === 3) {
          appendText(child.nodeValue || '', state);
        } else if (child.nodeType === 1) {
          const tag = child.tagName.toUpperCase();
          if (tag === 'BR') {
            if (child === trailingBrToIgnore) continue;
            pushLine(state.align || null);
            blockJustEnded = false;
            endedWithBr = true;
            hasEmittedAnything = true;
          } else if (child.classList?.contains('custom-inline-emoji-frame')) {
            const rawCode = child.getAttribute('data-shortcode') || child.querySelector('img')?.getAttribute('data-shortcode') || '';
            const code = rawCode.trim();
            if (code) {
              appendText(`:${code}:`, { color: null, bold: false, italic: false, underline: false, strike: false, align: state.align || null });
            }
          } else if (tag === 'IMG') {
            const rawCode = child.getAttribute('data-shortcode') || (child.getAttribute('alt') || '').replace(/^:|:$/g, '');
            const code = rawCode.trim();
            if (code) {
              appendText(`:${code}:`, { color: null, bold: false, italic: false, underline: false, strike: false, align: state.align || null });
            }
          } else if (SERIALIZE_BLOCK_TAGS.has(tag)) {
            if (!_blockHasAnyContent(child)) continue;

            const blockState = _extractElementStyleState(child, state);
            if (hasEmittedAnything) {
              if (blockJustEnded) {
                pushLine(blockState.align || null);
              } else if (endedWithBr && lines[lines.length - 1].length === 0) {
                // Un <br> inmediatamente antes de un <div> en contenteditable cierra la línea anterior
                // sin añadir una línea en blanco extra: reutilizamos la línea recién abierta.
                lineAligns[lineAligns.length - 1] = blockState.align || null;
              } else {
                pushLine(blockState.align || null);
              }
            } else {
              lineAligns[lineAligns.length - 1] = blockState.align || null;
            }
            blockJustEnded = false;
            endedWithBr = false;
            hasEmittedAnything = true;

            const blockTrailingBr = _findTrailingPlaceholderBr(child);
            walkChildren(child, blockState, blockTrailingBr);
            blockJustEnded = true;
            endedWithBr = false;
          } else {
            const nextState = _extractElementStyleState(child, state);
            walkChildren(child, nextState, trailingBrToIgnore);
          }
        }
      }
    };

    const baseState = { color: null, bold: false, italic: false, underline: false, strike: false, align: null };
    walkChildren(container, baseState, null);

    return lines.map((runs, idx) => _formatSerializedLine(runs, lineAligns[idx])).join('\n');
  }

  // Fallback mínimo para entornos sin DOM (SSR / Node puro)
  return cleanedHtml
    .replace(/<span\b[^>]*class="[^"]*custom-inline-emoji-frame[^"]*"[^>]*data-shortcode="([^"]+)"[^>]*>[\s\S]*?<\/span>/gi, ':$1:')
    .replace(/<img\b[^>]*data-shortcode="([^"]+)"[^>]*\/?>/gi, ':$1:')
    .replace(/<div\b[^>]*>\s*(?:<(?:span|b|strong|i|em|u|font)\b[^>]*>\s*)*<br\s*\/?>\s*(?:<\/(?:span|b|strong|i|em|u|font)>\s*)*<\/div>/gi, '\n')
    .replace(/<div\b[^>]*>([\s\S]*?)<\/div>/gi, '\n$1')
    .replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, '\n$1')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

/**
 * Formateador universal para usar en plantillas Alpine: x-html="$store.app.formatRichText(val)"
 */
export function formatRichText(text) {
  return parseMarkdownToHtml(text);
}

let _phMeasureMirrorEl = null;

function _getPlaceholderMeasureMirror() {
  if (typeof document === 'undefined' || !document.body) return null;
  if (_phMeasureMirrorEl && _phMeasureMirrorEl.isConnected) return _phMeasureMirrorEl;
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = [
    'position: fixed',
    'top: -99999px',
    'left: -99999px',
    'visibility: hidden',
    'pointer-events: none',
    'z-index: -1',
    'box-sizing: border-box',
    'white-space: pre-wrap',
    'word-wrap: break-word',
    'overflow-wrap: anywhere',
    'word-break: break-word',
    'height: auto',
    'min-height: 0',
    'max-height: none',
  ].join('; ');
  document.body.appendChild(el);
  _phMeasureMirrorEl = el;
  return el;
}

/**
 * Mide la altura border-box exacta (px) necesaria para mostrar íntegro el placeholder
 * multilínea de un `.rich-text-editor.is-empty` sin saltos ni recortes al enfocarlo.
 */
export function measureRichEditorPlaceholderHeight(editor) {
  if (!editor || typeof window === 'undefined' || !editor.classList?.contains('is-empty')) return 0;

  // Sin foco, `::before` está en flujo normal (`position: static; height: auto`), así que
  // el propio bounding rect del editor refleja con precisión sub-píxel la altura del placeholder.
  if (typeof document !== 'undefined' && document.activeElement !== editor) {
    const rectH = editor.getBoundingClientRect ? editor.getBoundingClientRect().height : 0;
    if (rectH > 0) return Math.ceil(rectH);
  }

  const cs = window.getComputedStyle(editor);
  const borderY = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);

  let phCs = null;
  try {
    phCs = window.getComputedStyle(editor, '::before');
  } catch {
    phCs = null;
  }

  const rawPhH = phCs ? parseFloat(phCs.height) : NaN;
  if (Number.isFinite(rawPhH) && rawPhH > 0) {
    const phBoxH = phCs.boxSizing === 'border-box' ? rawPhH : rawPhH + padY;
    return Math.ceil(phBoxH + borderY);
  }

  // Fallback seguro si getComputedStyle(::before).height devuelve 'auto' o 0
  const phText = editor.getAttribute('data-placeholder') || '';
  if (!phText) return 0;

  const width = editor.clientWidth || (editor.getBoundingClientRect ? editor.getBoundingClientRect().width : 0);
  const mirror = _getPlaceholderMeasureMirror();
  if (!mirror || !(width > 0)) return 0;

  mirror.style.width = `${width}px`;
  mirror.style.paddingTop = cs.paddingTop;
  mirror.style.paddingRight = cs.paddingRight;
  mirror.style.paddingBottom = cs.paddingBottom;
  mirror.style.paddingLeft = cs.paddingLeft;
  mirror.style.fontFamily = (phCs && phCs.fontFamily) || cs.fontFamily;
  mirror.style.fontSize = (phCs && phCs.fontSize) || cs.fontSize;
  mirror.style.fontWeight = (phCs && phCs.fontWeight) || cs.fontWeight;
  mirror.style.fontStyle = (phCs && phCs.fontStyle) || cs.fontStyle || 'italic';
  mirror.style.lineHeight = (phCs && phCs.lineHeight) || cs.lineHeight;
  mirror.style.letterSpacing = (phCs && phCs.letterSpacing) || cs.letterSpacing;
  mirror.style.wordSpacing = (phCs && phCs.wordSpacing) || cs.wordSpacing;
  mirror.style.textTransform = (phCs && phCs.textTransform) || cs.textTransform;
  mirror.textContent = phText;

  const mirrorH = (mirror.getBoundingClientRect ? mirror.getBoundingClientRect().height : 0) || mirror.offsetHeight || 0;
  mirror.textContent = '';

  return mirrorH > 0 ? Math.ceil(mirrorH + borderY) : 0;
}

/**
 * Motor Global de Formato de Texto
 */
class TextFormatterEngine {
  constructor() {
    this.activeEditor = null;
    this.activeInput = null;
    this.savedEditor = null;
    this.savedRange = null;
    this.savedActiveInput = null;
    this.savedSelectionStart = 0;
    this.savedSelectionEnd = 0;
    this.isVisible = false;
    this.toolbarEl = null;
    this.colorPopoverEl = null;
    this.selectionGhostEl = null;
    this._enhancedTextareas = new WeakSet();
    this._isScanning = false;
    this._isColorPopoverOpen = false;
    this._selectionRafId = null;

    // Sesión activa de coloración (permite vista previa en vivo + conservación de rango + revertir en Esc)
    this._colorSessionActive = false;
    this._colorSessionDirty = false;
    this._colorSessionEditor = null;
    this._colorSessionOriginalHtml = '';
    this._colorSessionOffsets = null;
    this._colorSessionInput = null;
    this._colorSessionInputStart = 0;
    this._colorSessionInputEnd = 0;

    // Estado interno del selector de color interactivo
    this._pickerH = 0;
    this._pickerS = 100;
    this._pickerV = 100;
    this._pickerHex = '#ffffff';
    this._colorMode = 'hex'; // 'hex' | 'rgb' | 'hsl'

    this._onSelectionChange = this._onSelectionChange.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onWindowClick = this._onWindowClick.bind(this);
    this._onScroll = this._onScroll.bind(this);
    this._onResize = this._onResize.bind(this);
  }

  init() {
    this._createToolbar();

    // Eventos de selección de texto
    document.addEventListener('mouseup', this._onSelectionChange, { passive: true });
    document.addEventListener('keyup', this._onSelectionChange, { passive: true });
    document.addEventListener('selectionchange', this._onSelectionChange, { passive: true });
    document.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('mousedown', this._onWindowClick);
    window.addEventListener('scroll', this._onScroll, { capture: true, passive: true });
    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('wimsf-recent-colors-updated', () => this._renderRecentSwatches());

    // Escanear y elevar textareas a editores enriquecidos
    this.scanAndEnhance();

    // Observar mutaciones en el DOM para nuevos textareas de forma optimizada
    if (typeof MutationObserver !== 'undefined') {
      let _formatRafId = null;
      const observer = new MutationObserver((mutations) => {
        let hasRelevantChanges = false;
        for (let i = 0; i < mutations.length; i++) {
          const added = mutations[i].addedNodes;
          if (!added || added.length === 0) continue;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (node.nodeType === 1) { // Node.ELEMENT_NODE
              // Ignorar mutaciones disparadas por nuestros propios componentes para evitar bucles
              if (
                node.classList?.contains('rich-text-editor') ||
                node.classList?.contains('rich-formatted') ||
                node.id === 'tactical-floating-text-toolbar' ||
                node.id === 'tf-color-popover' ||
                node.id === 'tf-selection-ghost-layer' ||
                node.id === 'tactical-emoji-autocomplete-popup'
              ) {
                continue;
              }
              if (
                node.closest &&
                (node.closest('.rich-formatted') ||
                  node.closest('.rich-text-editor') ||
                  node.closest('#tactical-floating-text-toolbar') ||
                  node.closest('#tf-color-popover') ||
                  node.closest('#tactical-emoji-autocomplete-popup'))
              ) {
                continue;
              }
              if (node.tagName === 'TEXTAREA' || (node.querySelector && node.querySelector('textarea:not(.no-rich)'))) {
                hasRelevantChanges = true;
                break;
              }
            }
          }
          if (hasRelevantChanges) break;
        }

        if (!hasRelevantChanges) return;

        // Debounce con requestAnimationFrame para evitar layout thrashing
        if (_formatRafId) cancelAnimationFrame(_formatRafId);
        _formatRafId = requestAnimationFrame(() => {
          _formatRafId = null;
          this.scanAndEnhance();
        });
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }

    // Efecto reactivo con Alpine: sincronizar con debounce real cancelable al cambiar personaje o pestaña
    if (typeof window !== 'undefined' && window.Alpine) {
      let _syncTimer = null;
      let _lastTab = null;
      let _lastCharId = null;
      window.Alpine.effect(() => {
        const _activeId = window.Alpine.store('characters')?.activeId;
        const _currentTab = window.Alpine.store('app')?.currentTab;

        const isTabSwitch = _lastTab !== null && _lastTab !== _currentTab;
        const isCharSwitch = _lastCharId !== null && _lastCharId !== _activeId;
        _lastTab = _currentTab;
        _lastCharId = _activeId;

        if (_syncTimer) clearTimeout(_syncTimer);
        // Si solo se cambió de pestaña dentro del mismo personaje, postergar la sincronización (240ms)
        // para que jamás interfiera con los 60 FPS de la transición visual entre secciones.
        const delay = (isTabSwitch && !isCharSwitch) ? 240 : 40;
        _syncTimer = setTimeout(() => {
          _syncTimer = null;
          this.syncAllEditorsFromTextareas();
        }, delay);
      });
    }
  }

  _createToolbar() {
    if (this.toolbarEl) return;

    // 1. Capa visual ligera que mantiene resaltado el texto mientras el selector de color está abierto
    const ghostLayer = document.createElement('div');
    ghostLayer.id = 'tf-selection-ghost-layer';
    ghostLayer.style.cssText = 'position:fixed;inset:0;z-index:999990;pointer-events:none;display:none;';
    document.body.appendChild(ghostLayer);
    this.selectionGhostEl = ghostLayer;

    // 2. Barra flotante editorial plana (100% íconos Lucide, sin cajas ni glows excesivos)
    const bar = document.createElement('div');
    bar.id = 'tactical-floating-text-toolbar';
    bar.className = 'fixed z-[1000005] flex items-center gap-0.5 px-1.5 py-1 transition-[opacity,transform] duration-150 select-none opacity-0 scale-95 pointer-events-none';
    bar.style.top = '-9999px';
    bar.style.left = '-9999px';
    bar.style.visibility = 'hidden';
    bar.style.backgroundColor = 'var(--wiki-bg-canvas, #141720)';
    bar.style.color = 'var(--wiki-text-main, #f1f5f9)';
    bar.style.borderWidth = '1px';
    bar.style.borderStyle = 'solid';
    bar.style.borderColor = 'var(--wiki-border-strong, rgba(255, 255, 255, 0.2))';
    bar.style.borderRadius = 'var(--wiki-radius-sm, 2px)';
    bar.style.boxShadow = '0 10px 28px rgba(0, 0, 0, 0.55)';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Formato de Texto');

    bar.innerHTML = `
      <button type="button" data-format="bold" class="tf-btn wiki-flat-btn !p-1.5" title="Negrita [Ctrl+B]">
        <i data-lucide="bold" class="w-3.5 h-3.5"></i>
      </button>
      <button type="button" data-format="italic" class="tf-btn wiki-flat-btn !p-1.5" title="Cursiva [Ctrl+I]">
        <i data-lucide="italic" class="w-3.5 h-3.5"></i>
      </button>
      <button type="button" data-format="underline" class="tf-btn wiki-flat-btn !p-1.5" title="Subrayado [Ctrl+U]">
        <i data-lucide="underline" class="w-3.5 h-3.5"></i>
      </button>
      <button type="button" data-format="strikethrough" class="tf-btn wiki-flat-btn !p-1.5" title="Tachado [Ctrl+Shift+S]">
        <i data-lucide="strikethrough" class="w-3.5 h-3.5"></i>
      </button>

      <span class="wiki-flat-divider mx-1"></span>

      <button type="button" id="tf-color-btn" class="tf-color-trigger wiki-flat-btn !px-1.5 !py-1 gap-1.5" title="Color de texto">
        <span id="tf-color-dot" data-protect-circle data-protect-radius class="w-3.5 h-3.5 rounded-full border border-white/50 pointer-events-none shrink-0" style="background-color: #ffffff;"></span>
        <i data-lucide="palette" class="w-3.5 h-3.5 pointer-events-none"></i>
      </button>

      <span class="tf-align-sep wiki-flat-divider mx-1"></span>

      <button type="button" data-align="left" class="tf-align-btn wiki-flat-btn !p-1.5" title="Alinear a la izquierda [Ctrl+Shift+L]">
        <i data-lucide="align-left" class="w-3.5 h-3.5"></i>
      </button>
      <button type="button" data-align="center" class="tf-align-btn wiki-flat-btn !p-1.5" title="Centrar texto [Ctrl+Shift+E]">
        <i data-lucide="align-center" class="w-3.5 h-3.5"></i>
      </button>
      <button type="button" data-align="right" class="tf-align-btn wiki-flat-btn !p-1.5" title="Alinear a la derecha [Ctrl+Shift+R]">
        <i data-lucide="align-right" class="w-3.5 h-3.5"></i>
      </button>
      <button type="button" data-align="justify" class="tf-align-btn wiki-flat-btn !p-1.5" title="Justificar texto [Ctrl+Shift+J]">
        <i data-lucide="align-justify" class="w-3.5 h-3.5"></i>
      </button>

      <span class="wiki-flat-divider mx-1"></span>

      <button type="button" id="tf-emoji-btn" class="wiki-flat-btn !p-1.5" title="Insertar emoji personalizado">
        <i data-lucide="smile" class="w-3.5 h-3.5"></i>
      </button>
    `;

    // 3. Portal independiente del Selector de Color montado directo en document.body (100% sólido, sin recortes ni z-index rotos)
    const popover = document.createElement('div');
    popover.id = 'tf-color-popover';
    popover.className = 'fixed z-[1000015] p-3 flex flex-col gap-2.5 w-72 max-w-[94vw] transition-[opacity,transform] duration-150 opacity-0 scale-95 pointer-events-none select-none';
    popover.style.display = 'none';
    popover.style.backgroundColor = 'var(--wiki-bg-canvas, #141720)';
    popover.style.color = 'var(--wiki-text-main, #f1f5f9)';
    popover.style.borderWidth = '1px';
    popover.style.borderStyle = 'solid';
    popover.style.borderColor = 'var(--wiki-border-strong, rgba(255, 255, 255, 0.2))';
    popover.style.borderRadius = 'var(--wiki-radius-sm, 2px)';
    popover.style.boxShadow = '0 18px 44px rgba(0, 0, 0, 0.65)';

    popover.innerHTML = `
      <!-- Encabezado plano -->
      <div class="flex items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.12));">
        <div class="flex items-center gap-2 min-w-0">
          <span id="tf-picker-preview" class="w-4 h-4 rounded-full border border-white/60 shrink-0" data-protect-circle data-protect-radius style="background-color: #ffffff;"></span>
          <span class="text-xs font-semibold tracking-wide truncate" style="color: var(--wiki-text-main, #f1f5f9);">Color de texto</span>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" id="tf-reset-color-btn" class="wiki-flat-btn !py-0.5 !px-1.5 text-[11px]" title="Quitar color del texto seleccionado">
            <i data-lucide="eraser" class="w-3 h-3"></i>
            <span>Quitar</span>
          </button>
          <button type="button" id="tf-cancel-color-btn" class="wiki-flat-btn !p-1" title="Cancelar y restaurar (Esc)">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>

      <!-- Cuadro 2D: Saturación y Brillo -->
      <div id="tf-sv-box" class="w-full h-28 relative overflow-hidden cursor-crosshair border select-none touch-none" style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.22)); background-color: hsl(0, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent);">
        <div id="tf-sv-handle" class="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.9)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent" data-protect-circle data-protect-radius style="left: 0%; top: 0%;"></div>
      </div>

      <!-- Barra Horizontal: Tono (0 - 360°) -->
      <div class="flex flex-col gap-1">
        <div class="flex items-center justify-between text-[10px] font-mono" style="color: var(--wiki-text-muted, #94a3b8);">
          <span>Tono</span>
          <span id="tf-hue-val">0°</span>
        </div>
        <div id="tf-hue-slider" data-protect-radius class="w-full h-3 rounded-full relative cursor-pointer border border-black/60 select-none touch-none" style="background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%);">
          <div id="tf-hue-handle" class="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border border-black/80 shadow -translate-x-1/2 pointer-events-none" data-protect-circle data-protect-radius style="left: 0%;"></div>
        </div>
      </div>

      <!-- Inputs Multimodo (HEX / RGB / HSL) + Pipeta + Copiar + Formato -->
      <div class="flex items-center gap-1 pb-1 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.12));">
        <div id="tf-mode-hex" class="flex-1 flex items-center gap-1.5 min-w-0">
          <span class="text-[10px] font-mono font-bold select-none shrink-0" style="color: var(--wiki-accent, #cda869);">HEX</span>
          <input type="text" id="tf-hex-input" class="wiki-flat-input !py-0.5 !px-1 !border-b-0 w-full text-xs font-mono font-semibold text-center uppercase" maxlength="32" value="#FFFFFF" spellcheck="false" title="Pega #HEX, RGB o HSL directamente" />
        </div>

        <div id="tf-mode-rgb" class="flex-1 hidden items-center gap-1 min-w-0">
          <div class="flex flex-col items-center flex-1 min-w-0">
            <input type="number" id="tf-rgb-r" min="0" max="255" class="wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center" value="255" />
            <span class="text-[9px] font-mono opacity-60 select-none">R</span>
          </div>
          <div class="flex flex-col items-center flex-1 min-w-0">
            <input type="number" id="tf-rgb-g" min="0" max="255" class="wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center" value="255" />
            <span class="text-[9px] font-mono opacity-60 select-none">G</span>
          </div>
          <div class="flex flex-col items-center flex-1 min-w-0">
            <input type="number" id="tf-rgb-b" min="0" max="255" class="wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center" value="255" />
            <span class="text-[9px] font-mono opacity-60 select-none">B</span>
          </div>
        </div>

        <div id="tf-mode-hsl" class="flex-1 hidden items-center gap-1 min-w-0">
          <div class="flex flex-col items-center flex-1 min-w-0">
            <input type="number" id="tf-hsl-h" min="0" max="360" class="wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center" value="0" />
            <span class="text-[9px] font-mono opacity-60 select-none">H°</span>
          </div>
          <div class="flex flex-col items-center flex-1 min-w-0">
            <input type="number" id="tf-hsl-s" min="0" max="100" class="wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center" value="100" />
            <span class="text-[9px] font-mono opacity-60 select-none">S%</span>
          </div>
          <div class="flex flex-col items-center flex-1 min-w-0">
            <input type="number" id="tf-hsl-l" min="0" max="100" class="wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center" value="50" />
            <span class="text-[9px] font-mono opacity-60 select-none">L%</span>
          </div>
        </div>

        <span class="wiki-flat-divider mx-0.5"></span>

        <button type="button" id="tf-pipette-btn" class="wiki-flat-btn !p-1 shrink-0" title="Cuentagotas: capturar color de la pantalla">
          <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
        </button>
        <button type="button" id="tf-copy-color-btn" class="wiki-flat-btn !p-1 shrink-0" title="Copiar código actual">
          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
        </button>
        <button type="button" id="tf-mode-switch-btn" class="wiki-flat-btn !p-1 shrink-0" title="Cambiar formato: HEX / RGB / HSL">
          <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
        </button>
      </div>

      <!-- Colores recientes compartidos -->
      <div id="tf-recent-section" class="hidden flex-col gap-1">
        <span class="text-[10px] font-mono uppercase tracking-wider" style="color: var(--wiki-text-muted, #94a3b8);">Recientes</span>
        <div id="tf-recent-swatches" class="flex flex-wrap items-center gap-1.5"></div>
      </div>

      <!-- Paleta rápida -->
      <div class="flex flex-wrap items-center justify-between gap-1">
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#ffffff" style="background-color:#ffffff;" title="Blanco"></button>
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#d3c192" style="background-color:#d3c192;" title="Oro"></button>
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#f59e0b" style="background-color:#f59e0b;" title="Ámbar"></button>
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#00f0ff" style="background-color:#00f0ff;" title="Cian"></button>
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#38bdf8" style="background-color:#38bdf8;" title="Azul Celeste"></button>
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#ef4444" style="background-color:#ef4444;" title="Rubí"></button>
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#ec4899" style="background-color:#ec4899;" title="Rosa"></button>
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#10b981" style="background-color:#10b981;" title="Esmeralda"></button>
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#a855f7" style="background-color:#a855f7;" title="Púrpura"></button>
        <button type="button" class="tf-color-swatch w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer" data-color="#94a3b8" style="background-color:#94a3b8;" title="Plata"></button>
      </div>

      <!-- Pie de confirmación plano -->
      <div class="flex items-center justify-end gap-2 pt-2 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.12));">
        <button type="button" id="tf-cancel-footer-btn" class="wiki-flat-btn text-xs">Cancelar</button>
        <button type="button" id="tf-apply-color-btn" class="wiki-flat-btn is-primary text-xs">
          <i data-lucide="check" class="w-3.5 h-3.5"></i>
          <span>Aplicar</span>
        </button>
      </div>
    `;

    // Botones de formato B, I, U, S
    bar.querySelectorAll('.tf-btn[data-format]').forEach(btn => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
      });
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const format = btn.getAttribute('data-format');
        if (format) {
          this.applyFormat(format);
        }
      });
    });

    // Botones de alineación de texto
    bar.querySelectorAll('.tf-align-btn[data-align]').forEach(btn => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        this._saveCurrentSelection();
      });
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const align = btn.getAttribute('data-align');
        if (align) {
          this.applyAlignment(align);
        }
      });
    });

    // Botón de selector de emojis
    const emojiBtn = bar.querySelector('#tf-emoji-btn');
    if (emojiBtn) {
      emojiBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        this._saveCurrentSelection();
      });
      emojiBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.Alpine?.store('customEmojis')?.openPicker(this.activeEditor || this.activeInput);
      });
    }

    // Evitar pérdida de selección al interactuar con áreas no-input del popover
    popover.addEventListener('mousedown', (e) => {
      if (e.target.tagName !== 'INPUT') {
        e.preventDefault();
      }
    });

    const colorBtn = bar.querySelector('#tf-color-btn');
    colorBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (!this._isColorPopoverOpen) {
        this._saveCurrentSelection();
      }
    });
    colorBtn.addEventListener('click', (e) => {
      e.preventDefault();
      this._toggleColorPopover();
    });

    // Control 2D: Saturación y Brillo (SV Box) con vista previa en vivo
    const svBox = popover.querySelector('#tf-sv-box');
    const updateSvFromEvent = (e) => {
      const rect = svBox.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const clientX = Math.max(rect.left, Math.min(rect.right, e.clientX));
      const clientY = Math.max(rect.top, Math.min(rect.bottom, e.clientY));
      const s = Math.round(((clientX - rect.left) / rect.width) * 100);
      const v = Math.round((1 - ((clientY - rect.top) / rect.height)) * 100);
      this._updatePickerColor(this._pickerH, s, v, 'sv', { preview: true });
    };

    svBox.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { svBox.setPointerCapture(e.pointerId); } catch (_) {}
      updateSvFromEvent(e);

      const onMove = (moveEv) => updateSvFromEvent(moveEv);
      const onUp = (upEv) => {
        try { svBox.releasePointerCapture(upEv.pointerId); } catch (_) {}
        svBox.removeEventListener('pointermove', onMove);
        svBox.removeEventListener('pointerup', onUp);
        svBox.removeEventListener('pointercancel', onUp);
      };

      svBox.addEventListener('pointermove', onMove);
      svBox.addEventListener('pointerup', onUp);
      svBox.addEventListener('pointercancel', onUp);
    });

    // Control Horizontal: Hue Slider con vista previa en vivo
    const hueSlider = popover.querySelector('#tf-hue-slider');
    const updateHueFromEvent = (e) => {
      const rect = hueSlider.getBoundingClientRect();
      if (rect.width <= 0) return;
      const clientX = Math.max(rect.left, Math.min(rect.right, e.clientX));
      const h = Math.round(((clientX - rect.left) / rect.width) * 360) % 360;
      this._updatePickerColor(h, this._pickerS, this._pickerV, 'hue', { preview: true });
    };

    hueSlider.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { hueSlider.setPointerCapture(e.pointerId); } catch (_) {}
      updateHueFromEvent(e);

      const onMove = (moveEv) => updateHueFromEvent(moveEv);
      const onUp = (upEv) => {
        try { hueSlider.releasePointerCapture(upEv.pointerId); } catch (_) {}
        hueSlider.removeEventListener('pointermove', onMove);
        hueSlider.removeEventListener('pointerup', onUp);
        hueSlider.removeEventListener('pointercancel', onUp);
      };

      hueSlider.addEventListener('pointermove', onMove);
      hueSlider.addEventListener('pointerup', onUp);
      hueSlider.addEventListener('pointercancel', onUp);
    });

    // Cuentagotas (Pipeta) en barra de texto
    const pipetteBtn = popover.querySelector('#tf-pipette-btn');
    if (pipetteBtn) {
      pipetteBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        const picked = await pickColorFromScreen({
          initialHex: this._pickerHex || '#ffffff',
          onHideUi: () => {
            if (this.colorPopoverEl) this.colorPopoverEl.style.visibility = 'hidden';
            if (this.toolbarEl) this.toolbarEl.style.visibility = 'hidden';
          },
          onRestoreUi: () => {
            if (this.toolbarEl && this.isVisible) this.toolbarEl.style.visibility = 'visible';
            if (this.colorPopoverEl && this._isColorPopoverOpen) this.colorPopoverEl.style.visibility = 'visible';
          },
        });
        if (picked) {
          this._setPickerFromHex(picked, { preview: true, syncHexInput: true });
        }
      });
    }

    // Conmutador de formato de color (HEX / RGB / HSL)
    const modeSwitchBtn = popover.querySelector('#tf-mode-switch-btn');
    if (modeSwitchBtn) {
      modeSwitchBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this._cycleColorMode();
      });
    }

    // Botón Copiar Código de Color
    const copyBtn = popover.querySelector('#tf-copy-color-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this._copyCurrentColor();
      });
    }

    // Input flexible HEX (acepta #HEX, HEX sin #, #RGB, rgb(...) y hsl(...)) sin perder la selección del editor
    const hexInput = popover.querySelector('#tf-hex-input');
    if (hexInput) {
      hexInput.addEventListener('focus', () => hexInput.select());
      hexInput.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        hexInput.select();
      });
      const parseAndPreviewHex = (fromPaste = false) => {
        const parsed = parseFlexibleColorInput(hexInput.value);
        if (parsed) {
          this._setPickerFromHex(parsed, { preview: true, syncHexInput: fromPaste });
        }
      };
      hexInput.addEventListener('input', () => parseAndPreviewHex(false));
      hexInput.addEventListener('paste', () => setTimeout(() => parseAndPreviewHex(true), 0));
      hexInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const parsed = parseFlexibleColorInput(hexInput.value);
          if (parsed) this._setPickerFromHex(parsed, { preview: true, syncHexInput: true });
          this._commitColorSession({ restoreFocus: true });
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          this._cancelColorSession();
        }
      });
    }

    // Inputs manuales RGB
    const rgbR = popover.querySelector('#tf-rgb-r');
    const rgbG = popover.querySelector('#tf-rgb-g');
    const rgbB = popover.querySelector('#tf-rgb-b');
    const updateFromRgbInputs = () => {
      const r = Math.max(0, Math.min(255, parseInt(rgbR?.value, 10) || 0));
      const g = Math.max(0, Math.min(255, parseInt(rgbG?.value, 10) || 0));
      const b = Math.max(0, Math.min(255, parseInt(rgbB?.value, 10) || 0));
      const hsv = rgbToHsv(r, g, b);
      this._updatePickerColor(hsv.h, hsv.s, hsv.v, 'rgb', { preview: true });
    };

    [rgbR, rgbG, rgbB].forEach(input => {
      if (!input) return;
      input.addEventListener('focus', () => input.select());
      input.addEventListener('input', updateFromRgbInputs);
      input.addEventListener('paste', () => {
        setTimeout(() => {
          const match = (input.value || '').match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
          if (match) {
            if (rgbR) rgbR.value = match[1];
            if (rgbG) rgbG.value = match[2];
            if (rgbB) rgbB.value = match[3];
          }
          updateFromRgbInputs();
        }, 0);
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this._commitColorSession({ restoreFocus: true });
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          this._cancelColorSession();
        }
      });
    });

    // Inputs manuales HSL
    const hslH = popover.querySelector('#tf-hsl-h');
    const hslS = popover.querySelector('#tf-hsl-s');
    const hslL = popover.querySelector('#tf-hsl-l');
    const updateFromHslInputs = () => {
      const h = Math.max(0, Math.min(360, parseInt(hslH?.value, 10) || 0));
      const s = Math.max(0, Math.min(100, parseInt(hslS?.value, 10) || 0));
      const l = Math.max(0, Math.min(100, parseInt(hslL?.value, 10) || 0));
      const rgb = hslToRgb(h, s, l);
      const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
      this._updatePickerColor(hsv.h, hsv.s, hsv.v, 'hsl', { preview: true });
    };

    [hslH, hslS, hslL].forEach(input => {
      if (!input) return;
      input.addEventListener('focus', () => input.select());
      input.addEventListener('input', updateFromHslInputs);
      input.addEventListener('paste', () => {
        setTimeout(() => {
          const match = (input.value || '').match(/(\d+)\s*,\s*(\d+)%?\s*,\s*(\d+)%?/);
          if (match) {
            if (hslH) hslH.value = match[1];
            if (hslS) hslS.value = match[2];
            if (hslL) hslL.value = match[3];
          }
          updateFromHslInputs();
        }, 0);
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this._commitColorSession({ restoreFocus: true });
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          this._cancelColorSession();
        }
      });
    });

    // Swatches de selección rápida (vista previa + aplicar en 1 clic)
    popover.querySelectorAll('.tf-color-swatch').forEach(swatch => {
      swatch.addEventListener('click', (e) => {
        e.preventDefault();
        const color = swatch.getAttribute('data-color');
        if (color) {
          this._setPickerFromHex(color, { preview: true, syncHexInput: true });
          this._commitColorSession({ restoreFocus: true });
        }
      });
    });

    // Botón Quitar Color
    const resetBtn = popover.querySelector('#tf-reset-color-btn');
    resetBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      this.removeColor();
      this._closeColorPopoverOnly();
    });

    // Botones Cancelar (revierten vista previa en vivo)
    popover.querySelector('#tf-cancel-color-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      this._cancelColorSession();
    });
    popover.querySelector('#tf-cancel-footer-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      this._cancelColorSession();
    });

    // Botón Aplicar Color
    popover.querySelector('#tf-apply-color-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      this._commitColorSession({ restoreFocus: true });
    });

    document.body.appendChild(bar);
    document.body.appendChild(popover);
    this.toolbarEl = bar;
    this.colorPopoverEl = popover;

    try {
      window.lucide?.createIcons?.({ root: bar });
      window.lucide?.createIcons?.({ root: popover });
    } catch {}
  }

  /**
   * Escanea todos los <textarea class="form-textarea"> y los eleva a editores visuales enriquecidos
   */
  scanAndEnhance() {
    if (this._isScanning) return;
    this._isScanning = true;

    try {
      const textareas = document.querySelectorAll('textarea:not(.no-rich)');
      textareas.forEach(ta => {
        if (this._enhancedTextareas.has(ta) || ta.classList.contains('no-rich')) return;
        this._enhanceTextarea(ta);
      });
    } finally {
      this._isScanning = false;
    }
  }

  /**
   * Eleva un textarea individual a editor visual WYSIWYG
   */
  _enhanceTextarea(textarea) {
    if (!textarea || this._enhancedTextareas.has(textarea)) return;
    this._enhancedTextareas.add(textarea);

    const parent = textarea.parentNode;
    if (!parent) return;

    // Crear el editor div contenteditable
    const editor = document.createElement('div');
    editor.contentEditable = 'true';
    editor.spellcheck = false;

    // Copiar clases visuales de Tailwind / estilo
    editor.className = textarea.className;
    editor.classList.add('rich-text-editor');
    editor.classList.remove('form-textarea-auto', 'form-textarea-expanded');

    // Copiar atributos de accesibilidad, placeholder y tipografía visual (y sincronizar cambios reactivos)
    const syncPlaceholder = () => {
      const ph = textarea.getAttribute('placeholder') || '';
      if (ph) editor.setAttribute('data-placeholder', ph);
      else editor.removeAttribute('data-placeholder');
    };
    const syncTypographyFromTextarea = () => {
      const s = textarea.style;
      // Propiedades de maquetación del bloque (tamaño, interlineado, alineación)
      editor.style.fontSize = s.fontSize || '';
      editor.style.lineHeight = s.lineHeight || '';
      editor.style.textAlign = s.textAlign || '';
      // Solo aplicamos estilo directo al texto escrito si el textarea lo especifica explícitamente;
      // las variables --ph-* aíslan el formato del placeholder para no contaminar lo que escriba el usuario.
      editor.style.fontWeight = s.fontWeight || '';
      editor.style.fontStyle = s.fontStyle || '';
      editor.style.textDecoration = s.textDecoration || '';
      editor.style.color = s.color || '';

      const phColor = s.getPropertyValue('--ph-color')?.trim() || s.color || '';
      const phWeight = s.getPropertyValue('--ph-weight')?.trim() || '';
      const phStyle = s.getPropertyValue('--ph-style')?.trim() || '';
      const phDecoration = s.getPropertyValue('--ph-decoration')?.trim() || '';

      if (phColor) editor.style.setProperty('--ph-color', phColor);
      else editor.style.removeProperty('--ph-color');

      if (phWeight) editor.style.setProperty('--ph-weight', phWeight);
      else editor.style.removeProperty('--ph-weight');

      if (phStyle) editor.style.setProperty('--ph-style', phStyle);
      else editor.style.removeProperty('--ph-style');

      if (phDecoration) editor.style.setProperty('--ph-decoration', phDecoration);
      else editor.style.removeProperty('--ph-decoration');

      if (s.color) {
        editor.style.setProperty('--rich-ph-color', s.color);
      } else {
        editor.style.removeProperty('--rich-ph-color');
      }
    };
    syncPlaceholder();
    syncTypographyFromTextarea();
    if (typeof MutationObserver !== 'undefined') {
      const phObserver = new MutationObserver(() => {
        syncPlaceholder();
        syncTypographyFromTextarea();
      });
      phObserver.observe(textarea, { attributes: true, attributeFilter: ['placeholder', 'style'] });
    }

    // Copiar dimensiones inline si existen
    if (textarea.style.minHeight) {
      editor.style.minHeight = textarea.style.minHeight;
      editor.style.setProperty('--editorial-base-min-h', textarea.style.minHeight);
      editor.dataset.customHeight = 'true';
    } else if (textarea.rows) {
      const computedMinH = Math.max(56, textarea.rows * 24 + 18);
      editor.style.minHeight = `${computedMinH}px`;
    }

    // Cargar contenido inicial formateado desde el textarea
    const initialRaw = textarea.value || '';
    editor.innerHTML = parseMarkdownToHtml(initialRaw);
    this._toggleEmptyState(editor);

    // Ocultar textarea nativo manteniendo presencia en DOM para Alpine bindings
    textarea.style.display = 'none';
    textarea.setAttribute('aria-hidden', 'true');
    textarea.dataset.hasRichCompanion = 'true';

    // Insertar el editor justo después del textarea en el DOM
    parent.insertBefore(editor, textarea.nextSibling);

    // Guardar referencias mutuas
    textarea._richEditor = editor;
    editor._companionTextarea = textarea;

    // ── Sincronización: Editor -> Textarea (Al escribir o formatear) ──
    let _syncDebounceTimer = null;
    const syncEditorToTextarea = (immediate = false) => {
      const doSync = () => {
        const markdown = serializeHtmlToMarkdown(editor);
        if (textarea.value !== markdown) {
          textarea.value = markdown;
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
          textarea.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const isFocused = document.activeElement === editor;
        this._toggleEmptyState(editor, { ignoreWhitespace: !isFocused });
        window.Alpine?.store('characters')?.scheduleAutoSave?.();
      };

      if (immediate) {
        if (_syncDebounceTimer) {
          clearTimeout(_syncDebounceTimer);
          _syncDebounceTimer = null;
        }
        doSync();
      } else {
        if (_syncDebounceTimer) clearTimeout(_syncDebounceTimer);
        _syncDebounceTimer = setTimeout(() => {
          _syncDebounceTimer = null;
          doSync();
        }, 120);
      }
    };
    editor._flushSync = () => syncEditorToTextarea(true);

    // Capturar altura natural del placeholder ANTES de que :focus saque ::before del flujo normal
    // (evita que el campo "salte" hacia arriba o recorte placeholders multilínea al hacer clic)
    editor.addEventListener('pointerdown', () => {
      if (document.activeElement !== editor && editor.classList.contains('is-empty')) {
        this._syncEditorialPlaceholderFloor(editor, { keepExistingIfLarger: false });
        requestAnimationFrame(() => {
          if (document.activeElement !== editor) {
            editor.style.removeProperty('--editorial-ph-height');
          }
        });
      }
    });

    editor.addEventListener('focus', () => {
      if (this._isEditorEmpty(editor)) {
        editor.innerHTML = '';
        editor.classList.add('is-empty');
        // Cubre también foco por teclado (Tab), clic en <label> o focus() programático
        this._syncEditorialPlaceholderFloor(editor, { keepExistingIfLarger: true });
        const sel = window.getSelection();
        if (sel) {
          const range = document.createRange();
          range.selectNodeContents(editor);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
    });

    editor.addEventListener('beforeinput', (ev) => {
      // Ocultar el placeholder al instante (0ms) en cuanto el usuario comienza a insertar texto o pegar
      if (ev.inputType && ev.inputType.startsWith('insert')) {
        editor.classList.remove('is-empty');
      }
    });

    editor.addEventListener('compositionstart', () => {
      // Ocultar el placeholder en el primer pulso de acentos/IME
      editor.classList.remove('is-empty');
    });

    editor.addEventListener('compositionend', () => {
      this._toggleEmptyState(editor, { ignoreWhitespace: false });
      if (document.activeElement === editor && editor.classList.contains('is-empty')) {
        this._syncEditorialPlaceholderFloor(editor, { keepExistingIfLarger: false });
      }
    });

    editor.addEventListener('input', () => {
      // Actualizar estado vacío de forma síncrona (sin esperar al debounce de sincronización)
      this._toggleEmptyState(editor, { ignoreWhitespace: false });
      this._checkInlineMarkdownConversion(editor);
      this._toggleEmptyState(editor, { ignoreWhitespace: false });
      if (document.activeElement === editor && editor.classList.contains('is-empty')) {
        this._syncEditorialPlaceholderFloor(editor, { keepExistingIfLarger: false });
      }
      syncEditorToTextarea(false);
    });

    editor.addEventListener('blur', () => {
      editor.style.removeProperty('--editorial-ph-height');
      if (this._isEditorEmpty(editor)) {
        editor.innerHTML = '';
        editor.classList.add('is-empty');
      }
      syncEditorToTextarea(true);
      // Si el usuario escribió manualmente :codigo: y salió del campo, renderizar el emoji al instante
      const rawVal = textarea.value || '';
      if (rawVal && this._hasHydratableEmojiShortcode(rawVal)) {
        const formatted = parseMarkdownToHtml(rawVal);
        if (editor.innerHTML !== formatted) {
          editor.innerHTML = formatted;
          this._toggleEmptyState(editor);
        }
      }
    });

    // ── Sincronización: Textarea -> Editor (Cuando Alpine o scripts modifican el valor) ──
    // Intercepción del descriptor de propiedad `value` para captura instantánea y reactiva
    const originalValueDescriptor = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
    if (originalValueDescriptor && !textarea._isDescriptorHooked) {
      textarea._isDescriptorHooked = true;
      Object.defineProperty(textarea, 'value', {
        get() {
          return originalValueDescriptor.get.call(this);
        },
        set(newVal) {
          originalValueDescriptor.set.call(this, newVal);
          if (editor && document.activeElement !== editor) {
            const valStr = newVal || '';
            const currentMd = serializeHtmlToMarkdown(editor);
            const needsEmojiHydration = TextFormatterEngine.prototype._needsEmojiHydration(editor, valStr);
            if (currentMd !== valStr || needsEmojiHydration) {
              const formatted = parseMarkdownToHtml(valStr);
              if (editor.innerHTML !== formatted) {
                editor.innerHTML = formatted;
                TextFormatterEngine.prototype._toggleEmptyState(editor);
              }
            }
          }
        }
      });
    }
  }

  _isEditorEmpty(editor, { ignoreWhitespace = true } = {}) {
    if (!editor) return true;
    if (editor.querySelector('img')) return false;
    const raw = (editor.textContent || '').replace(/\u200B/g, '');
    const text = ignoreWhitespace ? raw.trim() : raw.replace(/[\r\n]/g, '');
    return text.length === 0;
  }

  _hasHydratableEmojiShortcode(val) {
    if (!val || typeof val !== 'string' || !val.includes(':')) return false;
    const store = window.Alpine?.store('customEmojis');
    if (!store || typeof store.getEmojiByShortcode !== 'function') return false;
    const matches = val.match(/:([a-zA-Z0-9_ñÑ-]{2,32}):/g);
    if (!matches) return false;
    return matches.some((m) => Boolean(store.getEmojiByShortcode(m.slice(1, -1))));
  }

  _needsEmojiHydration(editor, val) {
    if (!editor || !this._hasHydratableEmojiShortcode(val)) return false;
    // Si todavía queda texto crudo :codigo: que ya existe en customEmojis, re-renderizar
    const rawText = editor.textContent || '';
    return this._hasHydratableEmojiShortcode(rawText);
  }

  _toggleEmptyState(editor, options = undefined) {
    if (!editor) return;
    if (this._isEditorEmpty(editor, options)) {
      editor.classList.add('is-empty');
    } else {
      editor.classList.remove('is-empty');
    }
  }

  /**
   * Calcula y fija `--editorial-ph-height` en editores vacíos para que al recibir foco
   * (cuando `::before` pasa a `position: absolute` para ubicar el cursor en línea 1)
   * nunca colapsen ni recorten placeholders multilínea.
   */
  _syncEditorialPlaceholderFloor(editor, { keepExistingIfLarger = false } = {}) {
    if (!editor || typeof window === 'undefined') return 0;
    if (!editor.classList.contains('is-empty')) return 0;
    if (!editor.closest?.('.wiki-editorial-fields')) return 0;

    const measured = measureRichEditorPlaceholderHeight(editor);
    const existing = parseFloat(editor.style.getPropertyValue('--editorial-ph-height')) || 0;
    const target = keepExistingIfLarger ? Math.max(existing, measured) : measured;

    if (target > 0) {
      editor.style.setProperty('--editorial-ph-height', `${Math.ceil(target)}px`);
      return Math.ceil(target);
    }
    return existing;
  }

  /**
   * Re-hidrata todos los editores enriquecidos cuando se cargan o modifican emojis personalizados
   * (ej. al terminar la lectura asíncrona desde IndexedDB tras recargar la página).
   */
  formatPreviewElements() {
    this.rehydrateEmojiEditors();
  }

  rehydrateEmojiEditors() {
    const textareas = document.querySelectorAll('textarea:not(.no-rich)');
    textareas.forEach(ta => {
      const editor = ta._richEditor;
      if (!editor || document.activeElement === editor) return;
      const val = ta.value || '';
      if (!val.includes(':') && !editor.querySelector('img.custom-inline-emoji, .custom-inline-emoji-frame')) return;
      const parsed = parseMarkdownToHtml(val);
      if (editor.innerHTML !== parsed) {
        editor.innerHTML = parsed;
        this._toggleEmptyState(editor);
      }
    });
  }

  /**
   * Sincroniza todos los editores enriquecidos con los valores actuales de sus textareas
   */
  syncAllEditorsFromTextareas() {
    const textareas = document.querySelectorAll('textarea:not(.no-rich)');
    textareas.forEach(ta => {
      const editor = ta._richEditor;
      if (editor && document.activeElement !== editor) {
        const val = ta.value || '';
        const currentMd = serializeHtmlToMarkdown(editor);
        if (currentMd !== val || this._needsEmojiHydration(editor, val)) {
          const parsed = parseMarkdownToHtml(val);
          if (editor.innerHTML !== parsed) {
            editor.innerHTML = parsed;
            this._toggleEmptyState(editor);
          }
        }
      }
    });
  }

  /**
   * Auto-detección mientras se escribe: Si el usuario teclea **palabra** o *palabra*,
   * se transforma en tiempo real a negrita/cursiva visual como en Discord.
   */
  _checkInlineMarkdownConversion(editor) {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !sel.isCollapsed) return;

    const node = sel.anchorNode;
    if (!node || node.nodeType !== Node.TEXT_NODE) return;

    const text = node.textContent;
    const offset = sel.anchorOffset;

    // Reglas de auto-conversión en vivo tipo Discord (en orden de prioridad para evitar colisiones entre *, ** y ***)
    const patterns = [
      { regex: /(?:^|[^*])(\*\*\*([^*\n]+?)\*\*\*)$/, tags: ['strong', 'em'], trimGuard: true },
      { regex: /(?:^|[^*])(\*\*([^*\n]+?)\*\*)$/, tags: ['strong'], trimGuard: true },
      { regex: /(?:^|[^_])(__([^_\n]+?)__)$/, tags: ['u'], trimGuard: true },
      { regex: /(?:^|[^~])(~~([^~\n]+?)~~)$/, tags: ['s'], trimGuard: true },
      { regex: /(?:^|[^*])(\*([^*\n]+?)\*)$/, tags: ['em'], trimGuard: true },
      { regex: /(?:^|[^a-zA-Z0-9_])(_([^_\n]+?)_)$/, tags: ['em'], trimGuard: true }
    ];

    const textBeforeCaret = text.substring(0, offset);

    // Auto-conversión directa de emoticonos :shortcode: al escribir el segundo ':'
    const emojiMatch = textBeforeCaret.match(/:([a-zA-Z0-9_ñÑ-]{2,32}):$/);
    if (emojiMatch) {
      const code = emojiMatch[1];
      const emoji = window.Alpine?.store('customEmojis')?.getEmojiByShortcode(code);
      if (emoji && emoji.url) {
        const emojiEl = createInlineEmojiElement(emoji);
        if (!emojiEl) return;
        const matchedStr = emojiMatch[0];
        const startIdx = offset - matchedStr.length;
        const before = text.substring(0, startIdx);
        const after = text.substring(offset);

        const parent = node.parentNode;
        const textBeforeNode = document.createTextNode(before);
        const textAfterNode = document.createTextNode('\u200B ' + after);

        parent.insertBefore(textBeforeNode, node);
        parent.insertBefore(emojiEl, node);
        parent.insertBefore(textAfterNode, node);
        parent.removeChild(node);

        const newRange = document.createRange();
        newRange.setStart(textAfterNode, 2);
        newRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(newRange);
        return;
      }
    }

    for (const p of patterns) {
      const match = textBeforeCaret.match(p.regex);
      if (match) {
        const matchedStr = match[1];
        const innerText = match[2];
        if (!innerText || (p.trimGuard && (!innerText.trim() || /^\s|\s$/.test(innerText)))) {
          continue;
        }
        const startIdx = offset - matchedStr.length;

        const before = text.substring(0, startIdx);
        const after = text.substring(offset);

        // Crear fragmento enriquecido (soporta etiquetas anidadas como <strong><em>...</em></strong>)
        const parent = node.parentNode;
        let outerEl = null;
        let leafEl = null;
        for (const tagName of p.tags) {
          const el = document.createElement(tagName);
          if (!outerEl) outerEl = el;
          else leafEl.appendChild(el);
          leafEl = el;
        }
        leafEl.textContent = innerText;

        const textBeforeNode = document.createTextNode(before);
        const textAfterNode = document.createTextNode('\u200B' + after); // zero-width space para situar el cursor

        parent.insertBefore(textBeforeNode, node);
        parent.insertBefore(outerEl, node);
        parent.insertBefore(textAfterNode, node);
        parent.removeChild(node);

        // Posicionar el cursor justo después del elemento estilizado
        const newRange = document.createRange();
        newRange.setStart(textAfterNode, 1);
        newRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(newRange);
        break;
      }
    }
  }

  parseMarkdownToHtml(text) {
    return parseMarkdownToHtml(text);
  }

  serializeHtmlToMarkdown(source) {
    return serializeHtmlToMarkdown(source);
  }

  /**
   * Sincroniza todos los editores enriquecidos a sus textareas compañeras
   */
  syncAllEditorsToTextareas() {
    const editors = document.querySelectorAll('.rich-text-editor');
    let anyChanged = false;
    editors.forEach(editor => {
      if (editor && editor._companionTextarea) {
        const md = serializeHtmlToMarkdown(editor);
        if (editor._companionTextarea.value !== md) {
          editor._companionTextarea.value = md;
          editor._companionTextarea.dispatchEvent(new Event('input', { bubbles: true }));
          editor._companionTextarea.dispatchEvent(new Event('change', { bubbles: true }));
          anyChanged = true;
        }
        this._toggleEmptyState(editor);
      }
    });
    if (anyChanged) {
      window.Alpine?.store('characters')?.scheduleAutoSave?.();
    }
  }

  /**
   * Sincroniza el editor actualmente activo o enfocado antes de cambiar de pestaña o guardar
   */
  syncActiveEditor() {
    this.syncAllEditorsToTextareas();
  }

  // ── Gestión de Selección y Barra Flotante ──────────────────────────
  _saveCurrentSelection() {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && !sel.isCollapsed) {
      const candidate = sel.getRangeAt(0);
      const container = candidate.commonAncestorContainer;
      const el = container.nodeType === Node.ELEMENT_NODE ? container : container.parentElement;
      const richEditor = el ? el.closest('.rich-text-editor') : null;
      if (richEditor) {
        this.savedRange = candidate.cloneRange();
        this.savedEditor = richEditor;
      }
    }
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
      if (
        (this.toolbarEl && this.toolbarEl.contains(active)) ||
        (this.colorPopoverEl && this.colorPopoverEl.contains(active))
      ) {
        return;
      }
      if (typeof active.selectionStart === 'number' && typeof active.selectionEnd === 'number' && active.selectionEnd > active.selectionStart) {
        this.savedActiveInput = active;
        this.savedSelectionStart = active.selectionStart;
        this.savedSelectionEnd = active.selectionEnd;
      }
    }
  }

  _updateColorDot(hex) {
    const dot = this.toolbarEl?.querySelector('#tf-color-dot');
    if (dot) {
      dot.style.backgroundColor = hex;
      dot.style.borderColor = hex.toLowerCase() === '#ffffff' ? 'rgba(255,255,255,0.65)' : hex;
    }
  }

  _renderSelectionGhost(range) {
    if (!this.selectionGhostEl) return;
    if (!range || range.collapsed) {
      this._clearSelectionGhost();
      return;
    }
    let rects = [];
    try {
      rects = Array.from(range.getClientRects()).filter(r => r.width > 0.5 && r.height > 0.5);
    } catch {
      rects = [];
    }
    if (rects.length === 0) {
      this._clearSelectionGhost();
      return;
    }
    this.selectionGhostEl.innerHTML = '';
    for (const r of rects) {
      const box = document.createElement('div');
      box.style.cssText = `
        position: fixed;
        left: ${Math.round(r.left)}px;
        top: ${Math.round(r.top)}px;
        width: ${Math.max(2, Math.round(r.width))}px;
        height: ${Math.max(4, Math.round(r.height))}px;
        background: color-mix(in srgb, var(--wiki-accent, #cda869) 22%, transparent);
        border-bottom: 1.5px solid var(--wiki-accent, #cda869);
        pointer-events: none;
      `;
      this.selectionGhostEl.appendChild(box);
    }
    this.selectionGhostEl.style.display = 'block';
  }

  _clearSelectionGhost() {
    if (!this.selectionGhostEl) return;
    this.selectionGhostEl.innerHTML = '';
    this.selectionGhostEl.style.display = 'none';
  }

  _renderRecentSwatches() {
    const popover = this.colorPopoverEl;
    if (!popover) return;
    const section = popover.querySelector('#tf-recent-section');
    const container = popover.querySelector('#tf-recent-swatches');
    if (!section || !container) return;

    const recents = getRecentColors();
    if (recents.length === 0) {
      section.classList.add('hidden');
      section.classList.remove('flex');
      container.innerHTML = '';
      return;
    }

    section.classList.remove('hidden');
    section.classList.add('flex');
    container.innerHTML = '';
    for (const hex of recents) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer';
      btn.style.backgroundColor = hex;
      btn.title = `Reciente: ${hex.toUpperCase()}`;
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this._setPickerFromHex(hex, { preview: true, syncHexInput: true });
        this._commitColorSession({ restoreFocus: true });
      });
      container.appendChild(btn);
    }
  }

  _positionColorPopover() {
    const popover = this.colorPopoverEl;
    if (!popover || !this.toolbarEl) return;
    const colorBtn = this.toolbarEl.querySelector('#tf-color-btn') || this.toolbarEl;
    const anchorRect = colorBtn.getBoundingClientRect();
    const measuredH = popover.offsetHeight || 360;
    const measuredW = popover.offsetWidth || 288;
    const pos = computeFloatingPopoverPosition(
      anchorRect,
      { width: measuredW, height: measuredH },
      { width: window.innerWidth, height: window.innerHeight },
      { align: 'center', gap: 8, margin: 12 }
    );
    popover.style.left = `${pos.left}px`;
    popover.style.top = `${pos.top}px`;
  }

  _repositionOpenColorUi() {
    if (!this._isColorPopoverOpen) return;
    const editor = this._colorSessionEditor || this.savedEditor || this.activeEditor;
    if (editor && this._colorSessionOffsets) {
      const liveRange = restoreRangeFromTextOffsets(editor, this._colorSessionOffsets);
      if (liveRange) {
        this.savedRange = liveRange;
        this._renderSelectionGhost(liveRange);
        const rect = liveRange.getBoundingClientRect();
        if (rect && rect.height > 0 && rect.bottom > 10 && rect.top < window.innerHeight - 10) {
          this._updatePositionFromRange(liveRange);
        }
      }
    }
    this._positionColorPopover();
  }

  _previewColorLive(hex) {
    if (!this._colorSessionActive || !hex) return;
    const cleanHex = parseFlexibleColorInput(hex);
    if (!cleanHex) return;

    this._colorSessionDirty = true;
    this._updateColorDot(cleanHex);

    const editor = this._colorSessionEditor;
    if (editor && this._colorSessionOffsets) {
      editor.innerHTML = this._colorSessionOriginalHtml;
      const range = restoreRangeFromTextOffsets(editor, this._colorSessionOffsets);
      if (range) {
        const coloredRange = applyColorToDomRange(editor, range, cleanHex);
        if (coloredRange) {
          this.savedRange = coloredRange;
          this._renderSelectionGhost(coloredRange);
        }
      }
    }
  }

  _clearColorSessionState() {
    this._colorSessionActive = false;
    this._colorSessionDirty = false;
    this._colorSessionEditor = null;
    this._colorSessionOriginalHtml = '';
    this._colorSessionOffsets = null;
    this._colorSessionInput = null;
    this._colorSessionInputStart = 0;
    this._colorSessionInputEnd = 0;
    this._clearSelectionGhost();
  }

  _closeColorPopoverOnly() {
    const popover = this.colorPopoverEl;
    this._clearColorSessionState();
    this._isColorPopoverOpen = false;
    if (!popover) return;
    popover.classList.remove('opacity-100', 'scale-100', 'pointer-events-auto');
    popover.classList.add('opacity-0', 'scale-95', 'pointer-events-none');
    setTimeout(() => {
      if (!this._isColorPopoverOpen) {
        popover.style.display = 'none';
      }
    }, 150);
  }

  _commitColorSession({ restoreFocus = true } = {}) {
    const hex = parseFlexibleColorInput(this._pickerHex) || rgbToHex(this._pickerHex || '#ffffff');
    const editor = this._colorSessionEditor || this.savedEditor || this.activeEditor;
    const offsets = this._colorSessionOffsets;

    if (editor) {
      if (this._colorSessionActive && offsets) {
        editor.innerHTML = this._colorSessionOriginalHtml;
        const range = restoreRangeFromTextOffsets(editor, offsets);
        if (range) {
          const coloredRange = applyColorToDomRange(editor, range, hex);
          if (coloredRange) {
            this.savedRange = coloredRange;
          }
        }
      } else if (this.savedRange && editor.contains(this.savedRange.startContainer)) {
        const coloredRange = applyColorToDomRange(editor, this.savedRange, hex);
        if (coloredRange) {
          this.savedRange = coloredRange;
        }
      }

      this._updateColorDot(hex);
      recordRecentColor(hex);

      if (editor._companionTextarea) {
        const md = serializeHtmlToMarkdown(editor);
        editor._companionTextarea.value = md;
        editor._companionTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        editor._companionTextarea.dispatchEvent(new Event('change', { bubbles: true }));
        window.Alpine?.store('characters')?.scheduleAutoSave?.();
      }
      this._toggleEmptyState(editor);

      const finalRange = this.savedRange;
      this._closeColorPopoverOnly();

      if (restoreFocus && finalRange && editor.contains(finalRange.startContainer)) {
        try {
          editor.focus();
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(finalRange);
          }
          this._updatePositionFromRange(finalRange);
        } catch {}
      }
      return;
    }

    // Fallback para <input> / <textarea> tradicional
    const el = this._colorSessionInput || this.activeInput || this.savedActiveInput;
    const start = this._colorSessionInput ? this._colorSessionInputStart : this.savedSelectionStart;
    const end = this._colorSessionInput ? this._colorSessionInputEnd : this.savedSelectionEnd;
    this._closeColorPopoverOnly();

    if (el && typeof start === 'number' && typeof end === 'number' && end > start) {
      const val = el.value || '';
      const selected = val.substring(start, end);
      const formatted = `<span style="color: ${hex};">${selected}</span>`;
      el.value = val.substring(0, start) + formatted + val.substring(end);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      window.Alpine?.store('characters')?.scheduleAutoSave?.();
      recordRecentColor(hex);
      this._updateColorDot(hex);
      if (restoreFocus) {
        el.focus();
        el.setSelectionRange(start, start + formatted.length);
      }
    }
  }

  _cancelColorSession() {
    const editor = this._colorSessionEditor;
    const offsets = this._colorSessionOffsets;
    const originalHtml = this._colorSessionOriginalHtml;
    const wasDirty = this._colorSessionDirty;

    this._closeColorPopoverOnly();

    if (editor && wasDirty) {
      editor.innerHTML = originalHtml;
      this._toggleEmptyState(editor);
    }

    if (editor && offsets) {
      const restored = restoreRangeFromTextOffsets(editor, offsets);
      if (restored) {
        this.savedRange = restored;
        try {
          editor.focus();
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(restored);
          }
          const origColor = this._detectSelectionColor(restored, editor);
          this._updateColorDot(origColor || '#ffffff');
          this._updatePositionFromRange(restored);
        } catch {}
      }
    }
  }

  _updatePickerColor(h, s, v, source = 'all', { preview = false } = {}) {
    this._pickerH = Math.max(0, Math.min(359, Math.round(h)));
    this._pickerS = Math.max(0, Math.min(100, Math.round(s)));
    this._pickerV = Math.max(0, Math.min(100, Math.round(v)));

    const rgb = hsvToRgb(this._pickerH, this._pickerS, this._pickerV);
    const hex = rgbValuesToHex(rgb.r, rgb.g, rgb.b);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    this._pickerHex = hex;

    const popover = this.colorPopoverEl;
    if (!popover) return;

    const svBox = popover.querySelector('#tf-sv-box');
    if (svBox) {
      svBox.style.backgroundColor = `hsl(${this._pickerH}, 100%, 50%)`;
    }

    const svHandle = popover.querySelector('#tf-sv-handle');
    if (svHandle) {
      svHandle.style.left = `${this._pickerS}%`;
      svHandle.style.top = `${100 - this._pickerV}%`;
    }

    const hueHandle = popover.querySelector('#tf-hue-handle');
    if (hueHandle) {
      hueHandle.style.left = `${(this._pickerH / 360) * 100}%`;
    }
    const hueVal = popover.querySelector('#tf-hue-val');
    if (hueVal) {
      hueVal.textContent = `${this._pickerH}°`;
    }

    const previewEl = popover.querySelector('#tf-picker-preview');
    if (previewEl) {
      previewEl.style.backgroundColor = hex;
    }

    if (source !== 'hex') {
      const hexInput = popover.querySelector('#tf-hex-input');
      if (hexInput) hexInput.value = hex.toUpperCase();
    }

    if (source !== 'rgb') {
      const rgbR = popover.querySelector('#tf-rgb-r');
      const rgbG = popover.querySelector('#tf-rgb-g');
      const rgbB = popover.querySelector('#tf-rgb-b');
      if (rgbR) rgbR.value = rgb.r;
      if (rgbG) rgbG.value = rgb.g;
      if (rgbB) rgbB.value = rgb.b;
    }

    if (source !== 'hsl') {
      const hslH = popover.querySelector('#tf-hsl-h');
      const hslS = popover.querySelector('#tf-hsl-s');
      const hslL = popover.querySelector('#tf-hsl-l');
      if (hslH) hslH.value = hsl.h;
      if (hslS) hslS.value = hsl.s;
      if (hslL) hslL.value = hsl.l;
    }

    if (preview) {
      this._previewColorLive(hex);
    }
  }

  _setColorMode(mode) {
    this._colorMode = mode;
    const popover = this.colorPopoverEl;
    if (!popover) return;

    const hexContainer = popover.querySelector('#tf-mode-hex');
    const rgbContainer = popover.querySelector('#tf-mode-rgb');
    const hslContainer = popover.querySelector('#tf-mode-hsl');

    if (hexContainer) {
      hexContainer.classList.toggle('hidden', mode !== 'hex');
      hexContainer.classList.toggle('flex', mode === 'hex');
    }
    if (rgbContainer) {
      rgbContainer.classList.toggle('hidden', mode !== 'rgb');
      rgbContainer.classList.toggle('flex', mode === 'rgb');
    }
    if (hslContainer) {
      hslContainer.classList.toggle('hidden', mode !== 'hsl');
      hslContainer.classList.toggle('flex', mode === 'hsl');
    }
  }

  _cycleColorMode() {
    const modes = ['hex', 'rgb', 'hsl'];
    const nextIdx = (modes.indexOf(this._colorMode || 'hex') + 1) % modes.length;
    this._setColorMode(modes[nextIdx]);
  }

  _getNodeExplicitColor(node, boundaryEl) {
    if (!node) return null;
    let el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    while (el && el !== boundaryEl && el !== document.body && el !== document.documentElement) {
      if (el.style && el.style.color) {
        const hex = rgbToHex(el.style.color);
        if (/^#[0-9a-f]{6}$/i.test(hex)) return hex.toLowerCase();
      }
      if (el.tagName === 'FONT' && el.getAttribute('color')) {
        const hex = rgbToHex(el.getAttribute('color'));
        if (/^#[0-9a-f]{6}$/i.test(hex)) return hex.toLowerCase();
      }
      el = el.parentElement;
    }
    return null;
  }

  _detectSelectionColor(range, editor) {
    if (!range) return null;
    const boundary = editor || null;
    const container = range.commonAncestorContainer;
    if (!container) return null;

    if (container.nodeType === Node.TEXT_NODE) {
      return this._getNodeExplicitColor(container, boundary);
    }

    // Recorrer los nodos de texto con caracteres realmente seleccionados dentro del rango
    // para detectar colores aunque el navegador coloque commonAncestorContainer fuera del <span>.
    if (container.nodeType === Node.ELEMENT_NODE && typeof document.createTreeWalker === 'function') {
      let firstAnyColor = null;
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      let tn = walker.nextNode();
      while (tn) {
        const text = tn.textContent || '';
        const len = text.length;
        if (len > 0) {
          let intersects = true;
          try {
            const startCmp = range.comparePoint(tn, 0);
            const endCmp = range.comparePoint(tn, len);
            if (endCmp < 0 || startCmp > 0) intersects = false;
          } catch (_) {
            if (typeof range.intersectsNode === 'function' && !range.intersectsNode(tn)) {
              intersects = false;
            }
          }

          if (intersects) {
            const s = tn === range.startContainer ? range.startOffset : 0;
            const e = tn === range.endContainer ? range.endOffset : len;
            if (e > s) {
              const slice = text.slice(s, e);
              const color = this._getNodeExplicitColor(tn, boundary);
              if (color) {
                if (slice.trim().length > 0) {
                  return color;
                }
                if (!firstAnyColor) firstAnyColor = color;
              }
            }
          }
        }
        tn = walker.nextNode();
      }
      if (firstAnyColor) return firstAnyColor;
    }

    return this._getNodeExplicitColor(container, boundary);
  }

  _detectInputSelectionColor(input, start, end) {
    if (!input || typeof start !== 'number' || typeof end !== 'number' || start === end) return null;
    const val = input.value || '';
    const selected = val.substring(start, end);
    const directMatch = selected.match(/<span\b[^>]*style=["'][^"']*(?:^|[;\s])color:\s*([^;"']+)/i);
    if (directMatch) {
      const hex = rgbToHex(directMatch[1]);
      if (/^#[0-9a-f]{6}$/i.test(hex)) return hex.toLowerCase();
    }
    const before = val.substring(0, start);
    const after = val.substring(end);
    const lastOpenIdx = before.lastIndexOf('<span');
    const lastCloseIdx = before.lastIndexOf('</span>');
    if (lastOpenIdx > lastCloseIdx && after.includes('</span>')) {
      const openTag = before.substring(lastOpenIdx);
      const wrapMatch = openTag.match(/style=["'][^"']*(?:^|[;\s])color:\s*([^;"']+)/i);
      if (wrapMatch) {
        const hex = rgbToHex(wrapMatch[1]);
        if (/^#[0-9a-f]{6}$/i.test(hex)) return hex.toLowerCase();
      }
    }
    return null;
  }

  _setPickerFromHex(hex, { preview = false, syncHexInput = true } = {}) {
    if (!hex) return;
    const cleanHex = parseFlexibleColorInput(hex) || rgbToHex(hex);
    const hsv = hexToHsv(cleanHex);
    this._updatePickerColor(hsv.h, hsv.s, hsv.v, 'hex', { preview: false });

    // Preservar el código HEX/RGB/HSL exacto sin deriva de redondeo al pasar por HSV
    if (/^#[0-9a-f]{6}$/i.test(cleanHex)) {
      const exactHex = cleanHex.toLowerCase();
      this._pickerHex = exactHex;
      const popover = this.colorPopoverEl;
      if (popover) {
        const previewEl = popover.querySelector('#tf-picker-preview');
        if (previewEl) previewEl.style.backgroundColor = exactHex;
        const hexInput = popover.querySelector('#tf-hex-input');
        if (hexInput && syncHexInput) hexInput.value = exactHex.toUpperCase();

        const r = parseInt(exactHex.slice(1, 3), 16);
        const g = parseInt(exactHex.slice(3, 5), 16);
        const b = parseInt(exactHex.slice(5, 7), 16);
        const hsl = rgbToHsl(r, g, b);

        const rgbR = popover.querySelector('#tf-rgb-r');
        const rgbG = popover.querySelector('#tf-rgb-g');
        const rgbB = popover.querySelector('#tf-rgb-b');
        if (rgbR) rgbR.value = r;
        if (rgbG) rgbG.value = g;
        if (rgbB) rgbB.value = b;

        const hslH = popover.querySelector('#tf-hsl-h');
        const hslS = popover.querySelector('#tf-hsl-s');
        const hslL = popover.querySelector('#tf-hsl-l');
        if (hslH) hslH.value = hsl.h;
        if (hslS) hslS.value = hsl.s;
        if (hslL) hslL.value = hsl.l;
      }

      if (preview) {
        this._previewColorLive(exactHex);
      }
    }
  }

  _toggleColorPopover(forceState) {
    const popover = this.colorPopoverEl;
    if (!popover) return;

    const isOpen = this._isColorPopoverOpen;
    const shouldOpen = typeof forceState === 'boolean' ? forceState : !isOpen;

    if (shouldOpen) {
      this._saveCurrentSelection();

      // Abrir sesión de coloración (permite vista previa en vivo + conservación de selección + Esc reversible)
      const editor = this.savedEditor || this.activeEditor;
      if (editor && this.savedRange && !this.savedRange.collapsed) {
        const offsets = extractTextOffsetsInEditor(editor, this.savedRange);
        this._colorSessionActive = Boolean(offsets);
        this._colorSessionDirty = false;
        this._colorSessionEditor = editor;
        this._colorSessionOriginalHtml = editor.innerHTML;
        this._colorSessionOffsets = offsets;
        this._colorSessionInput = null;
        this._renderSelectionGhost(this.savedRange);
      } else {
        const inputEl = this.activeInput || this.savedActiveInput;
        this._colorSessionActive = Boolean(inputEl);
        this._colorSessionDirty = false;
        this._colorSessionEditor = null;
        this._colorSessionOriginalHtml = '';
        this._colorSessionOffsets = null;
        this._colorSessionInput = inputEl || null;
        this._colorSessionInputStart =
          inputEl && typeof inputEl.selectionStart === 'number' && inputEl.selectionEnd > inputEl.selectionStart
            ? inputEl.selectionStart
            : this.savedSelectionStart;
        this._colorSessionInputEnd =
          inputEl && typeof inputEl.selectionEnd === 'number' && inputEl.selectionEnd > inputEl.selectionStart
            ? inputEl.selectionEnd
            : this.savedSelectionEnd;
      }

      // Sincronizar el selector con el color real de la selección actual
      let currentColor = null;
      if (this.savedRange && editor) {
        currentColor = this._detectSelectionColor(this.savedRange, editor);
      } else if (this._colorSessionInput) {
        currentColor = this._detectInputSelectionColor(
          this._colorSessionInput,
          this._colorSessionInputStart,
          this._colorSessionInputEnd
        );
      }
      const resolvedColor = currentColor || '#ffffff';
      this._updateColorDot(resolvedColor);
      this._setPickerFromHex(resolvedColor, { preview: false, syncHexInput: true });
      this._setColorMode(this._colorMode || 'hex');
      this._renderRecentSwatches();

      popover.style.display = 'flex';
      popover.style.visibility = 'visible';
      this._positionColorPopover();
      this._isColorPopoverOpen = true;

      requestAnimationFrame(() => {
        if (!this._isColorPopoverOpen) return;
        this._positionColorPopover();
        popover.classList.remove('opacity-0', 'scale-95', 'pointer-events-none');
        popover.classList.add('opacity-100', 'scale-100', 'pointer-events-auto');
      });
    } else {
      if (this._colorSessionActive && this._colorSessionDirty) {
        this._cancelColorSession();
      } else {
        this._closeColorPopoverOnly();
      }
    }
  }

  /**
   * Copia el código del color actual al portapapeles según el modo activo (HEX, RGB o HSL)
   */
  _copyCurrentColor() {
    const cleanHex = rgbToHex(this._pickerHex || '#ffffff');
    let textToCopy = cleanHex.toUpperCase();
    let rgb = hsvToRgb(this._pickerH, this._pickerS, this._pickerV);
    if (/^#[0-9a-f]{6}$/i.test(cleanHex)) {
      rgb = {
        r: parseInt(cleanHex.slice(1, 3), 16),
        g: parseInt(cleanHex.slice(3, 5), 16),
        b: parseInt(cleanHex.slice(5, 7), 16)
      };
    }
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

    if (this._colorMode === 'rgb') {
      textToCopy = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
    } else if (this._colorMode === 'hsl') {
      textToCopy = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textToCopy).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = textToCopy;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta);
    }

    const copyBtn = this.colorPopoverEl?.querySelector('#tf-copy-color-btn');
    if (copyBtn) {
      copyBtn.innerHTML = '<i data-lucide="check" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #10b981);"></i>';
      try { window.lucide?.createIcons?.({ root: copyBtn }); } catch {}
      setTimeout(() => {
        if (copyBtn) {
          copyBtn.innerHTML = '<i data-lucide="copy" class="w-3.5 h-3.5"></i>';
          try { window.lucide?.createIcons?.({ root: copyBtn }); } catch {}
        }
      }, 1400);
    }
  }

  /**
   * Elimina cualquier color aplicado únicamente a la selección actual (sin afectar texto vecino)
   */
  removeColor() {
    const editor = this._colorSessionEditor || this.savedEditor || this.activeEditor;

    if (editor) {
      if (this._colorSessionActive && this._colorSessionOffsets) {
        editor.innerHTML = this._colorSessionOriginalHtml;
      }

      let range = this._colorSessionOffsets
        ? restoreRangeFromTextOffsets(editor, this._colorSessionOffsets)
        : null;

      if (!range) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount && !sel.isCollapsed && editor.contains(sel.getRangeAt(0).startContainer)) {
          range = sel.getRangeAt(0);
        } else if (this.savedRange && editor.contains(this.savedRange.startContainer)) {
          range = this.savedRange;
        }
      }

      if (range && !range.collapsed) {
        const cleanedRange = removeColorFromDomRange(editor, range);
        if (cleanedRange) {
          this.savedRange = cleanedRange;
        }
        this._updateColorDot('#ffffff');

        if (editor._companionTextarea) {
          const md = serializeHtmlToMarkdown(editor);
          editor._companionTextarea.value = md;
          editor._companionTextarea.dispatchEvent(new Event('input', { bubbles: true }));
          editor._companionTextarea.dispatchEvent(new Event('change', { bubbles: true }));
          window.Alpine?.store('characters')?.scheduleAutoSave?.();
        }
        this._toggleEmptyState(editor);

        if (this.savedRange && editor.contains(this.savedRange.startContainer)) {
          try {
            editor.focus();
            const sel = window.getSelection();
            if (sel) {
              sel.removeAllRanges();
              sel.addRange(this.savedRange);
            }
          } catch {}
        }
        return;
      }
    }

    // Input tradicional fallback
    const el = this._colorSessionInput || this.activeInput || this.savedActiveInput;
    if (el) {
      const start = this._colorSessionInput ? this._colorSessionInputStart : (typeof el.selectionStart === 'number' ? el.selectionStart : this.savedSelectionStart);
      const end = this._colorSessionInput ? this._colorSessionInputEnd : (typeof el.selectionEnd === 'number' ? el.selectionEnd : this.savedSelectionEnd);
      if (typeof start !== 'number' || typeof end !== 'number' || start === end) return;

      const val = el.value || '';
      const selected = val.substring(start, end);
      const unwrapped = selected.replace(/<span\s+style="color:[^"]*">([\s\S]*?)<\/span>/gi, '$1');
      el.value = val.substring(0, start) + unwrapped + val.substring(end);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      window.Alpine?.store('characters')?.scheduleAutoSave?.();
      el.focus();
      el.setSelectionRange(start, start + unwrapped.length);
      this._updateColorDot('#ffffff');
    }
  }

  _onSelectionChange() {
    if (this._selectionRafId) cancelAnimationFrame(this._selectionRafId);
    this._selectionRafId = requestAnimationFrame(() => {
      this._selectionRafId = null;
      this._handleSelectionChange();
    });
  }

  _handleSelectionChange() {
    if (window._wimsfEyeDropperActive) return;
    // Si el usuario está interactuando con la barra o con el portal de color, no intervenir
    const activeDocEl = document.activeElement;
    if (
      activeDocEl &&
      ((this.toolbarEl && this.toolbarEl.contains(activeDocEl)) ||
        (this.colorPopoverEl && this.colorPopoverEl.contains(activeDocEl)))
    ) {
      return;
    }
    if (this._isColorPopoverOpen) {
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      if (this.isVisible) this.hide();
      return;
    }

    const range = sel.getRangeAt(0);
    const container = range.commonAncestorContainer;
    const el = container.nodeType === Node.ELEMENT_NODE ? container : container.parentElement;

    // Caso A: Selección dentro de un editor enriquecido
    const richEditor = el ? el.closest('.rich-text-editor') : null;
    if (richEditor) {
      this._setAlignmentControlsVisible(true);
      const detectedColor = this._detectSelectionColor(range, richEditor);
      this._updateColorDot(detectedColor || '#ffffff');
      const detectedAlign = this._detectSelectionAlignment(range, richEditor);
      this._updateAlignmentButtons(detectedAlign);
      this.activeEditor = richEditor;
      this.activeInput = null;
      this._saveCurrentSelection();
      this._updatePositionFromRange(range);
      return;
    }

    // Caso B: Selección dentro de un input estándar (fallback)
    if (activeDocEl && (activeDocEl.tagName === 'INPUT' || activeDocEl.tagName === 'TEXTAREA')) {
      if (
        (this.toolbarEl && this.toolbarEl.contains(activeDocEl)) ||
        (this.colorPopoverEl && this.colorPopoverEl.contains(activeDocEl))
      ) {
        return;
      }
      const start = activeDocEl.selectionStart;
      const end = activeDocEl.selectionEnd;
      if (typeof start === 'number' && typeof end === 'number' && start !== end) {
        // Ocultar botones de alineación en <input> de una sola línea para no inyectar <div> crudo
        const allowAlign = activeDocEl.tagName === 'TEXTAREA';
        this._setAlignmentControlsVisible(allowAlign);
        const detectedInputColor = this._detectInputSelectionColor(activeDocEl, start, end);
        this._updateColorDot(detectedInputColor || '#ffffff');
        if (allowAlign) {
          const val = activeDocEl.value || '';
          const lineStart = val.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
          const nextNl = val.indexOf('\n', end);
          const lineStr = val.substring(lineStart, nextNl === -1 ? val.length : nextNl);
          const m = lineStr.match(/^<div\s+style="text-align:\s*(left|center|right|justify);?">/i);
          this._updateAlignmentButtons(m ? m[1] : 'left');
        }
        this.activeEditor = null;
        this.activeInput = activeDocEl;
        this._saveCurrentSelection();
        this._updatePositionFromInput(activeDocEl, start, end);
        return;
      }
    }

    if (this.isVisible) this.hide();
  }

  _updatePositionFromRange(range) {
    if (!this.toolbarEl) return;
    const rect = range.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      this.hide();
      return;
    }

    if (rect.bottom < 10 || rect.top > window.innerHeight - 10) {
      this.hide();
      return;
    }

    const toolbarWidth = this.toolbarEl.offsetWidth || 310;
    const toolbarHeight = this.toolbarEl.offsetHeight || 36;

    let posX = rect.left + (rect.width / 2) - (toolbarWidth / 2);
    let posY = rect.top - toolbarHeight - 8;

    if (posY < 10) {
      posY = rect.bottom + 8;
    }

    posX = Math.max(10, Math.min(posX, window.innerWidth - toolbarWidth - 10));

    this.toolbarEl.style.visibility = 'visible';
    this.toolbarEl.style.left = `${Math.round(posX)}px`;
    this.toolbarEl.style.top = `${Math.round(posY)}px`;

    this.toolbarEl.classList.remove('opacity-0', 'scale-95', 'pointer-events-none');
    this.toolbarEl.classList.add('opacity-100', 'scale-100', 'pointer-events-auto');
    this.isVisible = true;
  }

  _updatePositionFromInput(input, start, end) {
    if (!this.toolbarEl) return;
    const rect = input.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      this.hide();
      return;
    }
    if (rect.bottom < 10 || rect.top > window.innerHeight - 10) {
      this.hide();
      return;
    }
    const toolbarWidth = this.toolbarEl.offsetWidth || 310;
    const toolbarHeight = this.toolbarEl.offsetHeight || 36;

    let posX = rect.left + (rect.width / 2) - (toolbarWidth / 2);
    let posY = rect.top - toolbarHeight - 8;

    if (posY < 10) {
      posY = rect.bottom + 8;
    }

    posX = Math.max(10, Math.min(posX, window.innerWidth - toolbarWidth - 10));

    this.toolbarEl.style.visibility = 'visible';
    this.toolbarEl.style.left = `${Math.round(posX)}px`;
    this.toolbarEl.style.top = `${Math.round(posY)}px`;

    this.toolbarEl.classList.remove('opacity-0', 'scale-95', 'pointer-events-none');
    this.toolbarEl.classList.add('opacity-100', 'scale-100', 'pointer-events-auto');
    this.isVisible = true;
  }

  hide() {
    if (!this.toolbarEl || !this.isVisible) return;
    if (this._isColorPopoverOpen) {
      if (this._colorSessionDirty) {
        this._commitColorSession({ restoreFocus: false });
      } else {
        this._closeColorPopoverOnly();
      }
    }
    this.toolbarEl.classList.remove('opacity-100', 'scale-100', 'pointer-events-auto');
    this.toolbarEl.classList.add('opacity-0', 'scale-95', 'pointer-events-none');
    this.toolbarEl.style.visibility = 'hidden';
    this.toolbarEl.style.top = '-9999px';
    this.toolbarEl.style.left = '-9999px';
    this.isVisible = false;
  }

  _onResize() {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (activeEl && activeEl.classList?.contains('rich-text-editor') && activeEl.classList.contains('is-empty')) {
      this._syncEditorialPlaceholderFloor(activeEl, { keepExistingIfLarger: false });
    }
    if (this._isColorPopoverOpen) {
      this._repositionOpenColorUi();
      return;
    }
    this.hide();
  }

  _onScroll(e) {
    if (!this.isVisible) return;
    if (this.colorPopoverEl && e?.target && this.colorPopoverEl.contains(e.target)) return;
    // Mientras el selector de color está abierto, NO cerrar por scroll accidental: reposicionar suavemente
    if (this._isColorPopoverOpen) {
      this._repositionOpenColorUi();
      return;
    }
    this.hide();
  }

  _onWindowClick(e) {
    if (!this.isVisible || window._wimsfEyeDropperActive) return;
    if (this.colorPopoverEl && this.colorPopoverEl.contains(e.target)) return;
    if (this.toolbarEl && this.toolbarEl.contains(e.target)) return;
    if (this._isColorPopoverOpen) {
      if (this._colorSessionDirty) {
        this._commitColorSession({ restoreFocus: false });
      } else {
        this._closeColorPopoverOnly();
      }
      if (this.activeEditor && this.activeEditor.contains(e.target)) return;
      if (this.activeInput && this.activeInput === e.target) return;
      this.hide();
      return;
    }
    if (this.activeEditor && this.activeEditor.contains(e.target)) return;
    if (this.activeInput && this.activeInput === e.target) return;
    this.hide();
  }

  _onKeyDown(e) {
    if (e.key === 'Escape' && this.isVisible) {
      if (this._isColorPopoverOpen) {
        this._cancelColorSession();
        return;
      }
      this.hide();
      return;
    }

    // Atajos de teclado: Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Shift+S, y alineación Ctrl+Shift+L/E/R/J
    if (e.ctrlKey || e.metaKey) {
      const key = e.key.toLowerCase();
      let format = null;
      let align = null;

      if (key === 'b') format = 'bold';
      else if (key === 'i') format = 'italic';
      else if (key === 'u') format = 'underline';
      else if (e.shiftKey && (key === 's' || key === 'x')) format = 'strikethrough';
      else if (e.shiftKey && key === 'l') align = 'left';
      else if (e.shiftKey && key === 'e') align = 'center';
      else if (e.shiftKey && key === 'r') align = 'right';
      else if (e.shiftKey && key === 'j') align = 'justify';

      if (format || align) {
        const active = document.activeElement;
        const isRich = active && active.classList.contains('rich-text-editor');
        const isInput = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');

        if (isRich || isInput) {
          e.preventDefault();
          if (format) this.applyFormat(format);
          else if (align) this.applyAlignment(align);
        }
      }
    }
  }

  _detectSelectionAlignment(range, editor) {
    if (!range || !editor) return 'left';
    let node = range.startContainer;
    if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    while (node && node !== editor) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const inlineAlign = _normalizeAlignValue(node.style?.textAlign || node.getAttribute?.('align'));
        if (inlineAlign) return inlineAlign;
      }
      node = node.parentElement;
    }
    return 'left';
  }

  _setAlignmentControlsVisible(visible) {
    if (!this.toolbarEl) return;
    const disp = visible ? '' : 'none';
    this.toolbarEl.querySelectorAll('.tf-align-btn[data-align], .tf-align-sep').forEach((node) => {
      node.style.display = disp;
    });
  }

  _updateAlignmentButtons(activeAlign) {
    if (!this.toolbarEl) return;
    const current = _normalizeAlignValue(activeAlign) || 'left';
    this.toolbarEl.querySelectorAll('.tf-align-btn[data-align]').forEach((btn) => {
      const isMatch = btn.getAttribute('data-align') === current;
      btn.classList.toggle('is-active', isMatch);
    });
  }

  /**
   * Envuelve los nodos inline de la línea donde está la selección dentro de un <div> alineado
   * cuando el navegador no creó un bloque o en entornos sin execCommand (JSDOM).
   */
  _applyAlignmentDomFallback(editor, range, align) {
    // 1. Buscar bloques directos existentes dentro del editor que intersecten la selección
    const topBlocks = [];
    let hasInlineNodesInRange = false;

    const childNodes = Array.from(editor.childNodes);
    for (const child of childNodes) {
      let intersects = false;
      try {
        intersects = range.intersectsNode(child);
      } catch {
        intersects = child === range.startContainer || child.contains?.(range.startContainer);
      }
      if (!intersects) continue;

      if (child.nodeType === Node.ELEMENT_NODE && SERIALIZE_BLOCK_TAGS.has(child.tagName.toUpperCase())) {
        topBlocks.push(child);
      } else {
        hasInlineNodesInRange = true;
      }
    }

    if (topBlocks.length > 0 && !hasInlineNodesInRange) {
      topBlocks.forEach((blk) => {
        blk.removeAttribute('align');
        if (align === 'left') blk.style.textAlign = '';
        else blk.style.textAlign = align;
      });
      this._restoreSelectionOnBlocks(topBlocks);
      return;
    }

    // 2. Agrupar líneas separadas por <br> en bloques <div> y aplicar alineación a las que intersecten
    const segments = [];
    let currentInline = [];
    for (const child of Array.from(editor.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE && SERIALIZE_BLOCK_TAGS.has(child.tagName.toUpperCase())) {
        if (currentInline.length > 0) {
          segments.push({ type: 'inline', nodes: currentInline });
          currentInline = [];
        }
        segments.push({ type: 'block', node: child });
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName.toUpperCase() === 'BR') {
        segments.push({ type: 'inline', nodes: currentInline, br: child });
        currentInline = [];
      } else {
        currentInline.push(child);
      }
    }
    if (currentInline.length > 0) {
      segments.push({ type: 'inline', nodes: currentInline });
    }

    const touchedBlocks = [];
    for (const seg of segments) {
      if (seg.type === 'block') {
        let hit = false;
        try { hit = range.intersectsNode(seg.node); } catch { hit = seg.node.contains(range.startContainer); }
        if (hit) {
          seg.node.removeAttribute('align');
          seg.node.style.textAlign = align === 'left' ? '' : align;
          touchedBlocks.push(seg.node);
        }
      } else {
        const hit = seg.nodes.some((n) => {
          try { return range.intersectsNode(n); } catch { return n === range.startContainer || n.contains?.(range.startContainer); }
        });
        if (!hit || seg.nodes.length === 0) continue;
        if (align === 'left') continue;
        const wrapper = document.createElement('div');
        wrapper.style.textAlign = align;
        const first = seg.nodes[0];
        editor.insertBefore(wrapper, first);
        seg.nodes.forEach((n) => wrapper.appendChild(n));
        if (seg.br && seg.br.parentNode === editor) {
          editor.removeChild(seg.br);
        }
        touchedBlocks.push(wrapper);
      }
    }

    if (touchedBlocks.length > 0) {
      this._restoreSelectionOnBlocks(touchedBlocks);
    }
  }

  _restoreSelectionOnBlocks(blocks) {
    if (!blocks || blocks.length === 0) return;
    try {
      const nextRange = document.createRange();
      nextRange.setStartBefore(blocks[0].firstChild || blocks[0]);
      const last = blocks[blocks.length - 1];
      nextRange.setEndAfter(last.lastChild || last);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
      this.savedRange = nextRange.cloneRange();
    } catch { }
  }

  /**
   * Aplica alineación de texto ('left' | 'center' | 'right' | 'justify') a los párrafos seleccionados.
   * @param {'left'|'center'|'right'|'justify'} alignType
   */
  applyAlignment(alignType) {
    const align = _normalizeAlignValue(alignType) || 'left';
    let sel = window.getSelection();
    const editor =
      this.activeEditor ||
      (sel && sel.anchorNode && sel.anchorNode.parentElement?.closest('.rich-text-editor')) ||
      this.savedEditor;

    if (editor) {
      editor.focus();
      if (this.savedRange && (!sel || !sel.rangeCount || !editor.contains(sel.anchorNode))) {
        try {
          sel.removeAllRanges();
          sel.addRange(this.savedRange);
        } catch { }
      }
      sel = window.getSelection();
      const range = sel && sel.rangeCount ? sel.getRangeAt(0) : this.savedRange;

      let cmd = 'justifyLeft';
      if (align === 'center') cmd = 'justifyCenter';
      else if (align === 'right') cmd = 'justifyRight';
      else if (align === 'justify') cmd = 'justifyFull';

      let executed = false;
      try {
        if (typeof document.execCommand === 'function') {
          executed = Boolean(document.execCommand(cmd, false, null));
        }
      } catch {
        executed = false;
      }

      // Verificar si realmente aplicó la alineación en DOM; si no (o en JSDOM / nodos sueltos), usar fallback DOM limpio
      const afterSel = window.getSelection();
      const afterRange = afterSel && afterSel.rangeCount ? afterSel.getRangeAt(0) : range;
      const detectedAfter = afterRange ? this._detectSelectionAlignment(afterRange, editor) : 'left';
      if (!executed || (align !== 'left' && detectedAfter !== align) || (align === 'left' && detectedAfter !== 'left')) {
        if (afterRange) {
          this._applyAlignmentDomFallback(editor, afterRange, align);
        }
      }

      // Normalizar atributos align="..." generados por algunos navegadores a style="text-align: ..."
      editor.querySelectorAll('[align]').forEach((node) => {
        const a = _normalizeAlignValue(node.getAttribute('align'));
        node.removeAttribute('align');
        if (a && a !== 'left') node.style.textAlign = a;
        else node.style.textAlign = '';
      });

      this._updateAlignmentButtons(align);

      if (editor._companionTextarea) {
        const md = serializeHtmlToMarkdown(editor);
        editor._companionTextarea.value = md;
        editor._companionTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        editor._companionTextarea.dispatchEvent(new Event('change', { bubbles: true }));
        window.Alpine?.store('characters')?.scheduleAutoSave?.();
      }
      this._toggleEmptyState(editor);
      return;
    }

    // Fallback para <input> / <textarea> tradicional
    const el = this.activeInput || this.savedActiveInput;
    if (el) {
      const start = typeof el.selectionStart === 'number' ? el.selectionStart : this.savedSelectionStart;
      const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : this.savedSelectionEnd;
      if (typeof start !== 'number' || typeof end !== 'number') return;

      const val = el.value || '';
      const lineStart = val.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
      const nextNl = val.indexOf('\n', end);
      const lineEnd = nextNl === -1 ? val.length : nextNl;
      const blockText = val.substring(lineStart, lineEnd);

      const transformed = blockText
        .split('\n')
        .map((line) => {
          const stripped = line.replace(/^<div\s+style="text-align:\s*(?:left|center|right|justify);?">([\s\S]*?)<\/div>$/i, '$1');
          if (!stripped.trim() || align === 'left') return stripped;
          return `<div style="text-align: ${align};">${stripped}</div>`;
        })
        .join('\n');

      el.value = val.substring(0, lineStart) + transformed + val.substring(lineEnd);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      window.Alpine?.store('characters')?.scheduleAutoSave?.();
      el.focus();
      el.setSelectionRange(lineStart, lineStart + transformed.length);
      this._updateAlignmentButtons(align);
    }
  }

  /**
   * Aplica o remueve formato directamente de forma visual (sin asteriscos)
   * @param {'bold'|'italic'|'underline'|'strikethrough'} formatType
   */
  applyFormat(formatType) {
    const sel = window.getSelection();

    // 1. Si el foco está en un editor enriquecido: ejecutar comando visual nativo
    if (this.activeEditor || (sel && sel.anchorNode && sel.anchorNode.parentElement?.closest('.rich-text-editor'))) {
      const editor = this.activeEditor || sel.anchorNode.parentElement.closest('.rich-text-editor');
      editor.focus();

      let cmd = 'bold';
      if (formatType === 'italic') cmd = 'italic';
      else if (formatType === 'underline') cmd = 'underline';
      else if (formatType === 'strikethrough') cmd = 'strikeThrough';

      document.execCommand(cmd, false, null);

      // Sincronizar inmediatamente al textarea compañero
      if (editor._companionTextarea) {
        const md = serializeHtmlToMarkdown(editor);
        editor._companionTextarea.value = md;
        editor._companionTextarea.dispatchEvent(new Event('input', { bubbles: true }));
        editor._companionTextarea.dispatchEvent(new Event('change', { bubbles: true }));
        window.Alpine?.store('characters')?.scheduleAutoSave?.();
      }
      this._toggleEmptyState(editor);

      // Reubicar barra flotante sobre la nueva selección
      setTimeout(() => {
        if (sel && sel.rangeCount && !sel.isCollapsed) {
          this._updatePositionFromRange(sel.getRangeAt(0));
        }
      }, 15);
      return;
    }

    // 2. Si el foco está en un input tradicional (fallback)
    if (this.activeInput) {
      const el = this.activeInput;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      if (typeof start !== 'number' || typeof end !== 'number' || start === end) return;

      const val = el.value || '';
      const selected = val.substring(start, end);
      let delimiter = '**';
      if (formatType === 'italic') delimiter = '*';
      else if (formatType === 'underline') delimiter = '__';
      else if (formatType === 'strikethrough') delimiter = '~~';

      const dLen = delimiter.length;
      let newVal = '';
      let newStart = start;
      let newEnd = end;

      if (selected.startsWith(delimiter) && selected.endsWith(delimiter) && selected.length >= dLen * 2) {
        const unwrapped = selected.substring(dLen, selected.length - dLen);
        newVal = val.substring(0, start) + unwrapped + val.substring(end);
        newStart = start;
        newEnd = start + unwrapped.length;
      } else {
        const formatted = `${delimiter}${selected}${delimiter}`;
        newVal = val.substring(0, start) + formatted + val.substring(end);
        newStart = start;
        newEnd = start + formatted.length;
      }

      el.value = newVal;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      window.Alpine?.store('characters')?.scheduleAutoSave?.();
      el.focus();
      el.setSelectionRange(newStart, newEnd);
    }
  }

  /**
   * Aplica un color de texto visual al rango seleccionado de forma determinista
   * (inmune a pérdida de foco hacia inputs HEX/RGB/HSL).
   * @param {string} color Código de color hexadecimal, rgb o hsl
   */
  applyColor(color) {
    if (!color) return;
    const hex = parseFlexibleColorInput(color) || rgbToHex(color.trim());
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;

    const sel = window.getSelection();
    const selInsideRich =
      sel && sel.rangeCount && !sel.isCollapsed
        ? (sel.anchorNode?.nodeType === Node.ELEMENT_NODE ? sel.anchorNode : sel.anchorNode?.parentElement)?.closest?.('.rich-text-editor')
        : null;
    const editor = this._colorSessionEditor || this.savedEditor || this.activeEditor || selInsideRich;

    if (editor) {
      let range = null;
      if (this._colorSessionActive && this._colorSessionOffsets) {
        editor.innerHTML = this._colorSessionOriginalHtml;
        range = restoreRangeFromTextOffsets(editor, this._colorSessionOffsets);
      } else if (selInsideRich === editor && sel && sel.rangeCount && !sel.isCollapsed) {
        range = sel.getRangeAt(0);
      } else if (this.savedRange && editor.contains(this.savedRange.startContainer) && !this.savedRange.collapsed) {
        range = this.savedRange;
      }

      if (range && !range.collapsed) {
        const coloredRange = applyColorToDomRange(editor, range, hex);
        if (coloredRange) {
          this.savedRange = coloredRange;
        }
        this._updateColorDot(hex);
        recordRecentColor(hex);

        if (editor._companionTextarea) {
          const md = serializeHtmlToMarkdown(editor);
          editor._companionTextarea.value = md;
          editor._companionTextarea.dispatchEvent(new Event('input', { bubbles: true }));
          editor._companionTextarea.dispatchEvent(new Event('change', { bubbles: true }));
          window.Alpine?.store('characters')?.scheduleAutoSave?.();
        }
        this._toggleEmptyState(editor);

        if (this.savedRange && editor.contains(this.savedRange.startContainer)) {
          try {
            editor.focus();
            const currentSel = window.getSelection();
            if (currentSel) {
              currentSel.removeAllRanges();
              currentSel.addRange(this.savedRange);
            }
            this._updatePositionFromRange(this.savedRange);
          } catch {}
        }
        return;
      }
    }

    // 2. Fallback para input/textarea tradicional
    const el = this._colorSessionInput || this.activeInput || this.savedActiveInput;
    if (el) {
      const start = this._colorSessionInput
        ? this._colorSessionInputStart
        : (typeof el.selectionStart === 'number' && el.selectionEnd > el.selectionStart ? el.selectionStart : this.savedSelectionStart);
      const end = this._colorSessionInput
        ? this._colorSessionInputEnd
        : (typeof el.selectionEnd === 'number' && el.selectionEnd > el.selectionStart ? el.selectionEnd : this.savedSelectionEnd);
      if (typeof start !== 'number' || typeof end !== 'number' || end <= start) return;

      const val = el.value || '';
      const selected = val.substring(start, end);
      const formatted = `<span style="color: ${hex};">${selected}</span>`;
      el.value = val.substring(0, start) + formatted + val.substring(end);

      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      window.Alpine?.store('characters')?.scheduleAutoSave?.();
      recordRecentColor(hex);
      el.focus();
      el.setSelectionRange(start, start + formatted.length);
      this._updateColorDot(hex);
    }
  }
}

export const globalTextFormatter = new TextFormatterEngine();
