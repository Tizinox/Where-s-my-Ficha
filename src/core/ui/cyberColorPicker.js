/**
 * @file src/core/ui/cyberColorPicker.js
 * Motor Alpine unificado para todos los selectores de color del programa
 * (Color de Ojos, Cabello, Piel, Armas, Carpetas, Estudio, Bloques, Temas y Tier List).
 *
 * Incluye:
 * - Posicionamiento `fixed` inteligente sobre `document.body` (cero recortes por overflow/z-index).
 * - Recolocación suave ante scroll/resize mientras está abierto.
 * - Historial compartido de colores recientes (`getRecentColors` / `recordRecentColor`).
 * - Parseo flexible en HEX (`#ff00aa`, `ff00aa`, `f0a`, `rgb(...)`, `hsl(...)`).
 * - Cuentagotas compartido (`EyeDropper` nativo + lupa HUD en pantalla).
 */

import {
  hsvToRgb,
  rgbToHsv,
  rgbValuesToHex,
  rgbToHsl,
  hslToRgb,
  hexToHsv
} from '@core/rich-text/textFormatterEngine.js';
import {
  parseFlexibleColorInput,
  computeFloatingPopoverPosition,
  getRecentColors,
  recordRecentColor
} from '@core/ui/colorPickerHelpers.ts';
import { pickColorFromScreen } from '@core/ui/screenPipette.ts';

export const BODY_COLOR_SWATCHES = [
  { color: '#ffffff', title: 'Blanco Puro / Nieve' },
  { color: '#f7d5b8', title: 'Porcelana / Piel Clara' },
  { color: '#d8a87b', title: 'Trigueña / Cálida' },
  { color: '#8d5524', title: 'Castaño / Bronce' },
  { color: '#3d2314', title: 'Ébano / Café Oscuro' },
  { color: '#111111', title: 'Negro Azabache' },
  { color: '#f59e0b', title: 'Rubio / Ámbar Dorado' },
  { color: '#ef4444', title: 'Pelirrojo / Rubí' },
  { color: '#00f0ff', title: 'Cian Neón' },
  { color: '#38bdf8', title: 'Azul Zafiro / Ojos Claros' },
  { color: '#10b981', title: 'Verde Esmeralda' },
  { color: '#a855f7', title: 'Violeta Místico' }
];

export function registerCyberColorPicker(Alpine) {
  Alpine.data('cyberColorPicker', ({ field, hexField, label, defaultColor = '#3b82f6', placement = 'left', value, onSelect, swatches, liveUpdate = false } = {}) => ({
    isOpen: false,
    isPickingEyeDropper: false,
    popoverStyle: 'position: fixed; left: -9999px; top: -9999px; z-index: 1000010;',
    activeChannelKey: null,
    _anchorEl: null,
    _repositionHandler: null,
    _recentColorsHandler: null,
    field,
    hexField,
    label: label || 'Selector de Color',
    defaultColor,
    placement,
    liveUpdate: Boolean(liveUpdate),
    mode: 'hex', // 'hex' | 'rgb' | 'hsl'
    h: 217,
    s: 75,
    v: 95,
    hexInput: '#3B82F6',
    rgbR: 59,
    rgbG: 130,
    rgbB: 246,
    hslH: 217,
    hslS: 91,
    hslL: 60,
    currentHex: '#3b82f6',
    recentColors: getRecentColors(),
    swatches: swatches || BODY_COLOR_SWATCHES,

    get activeChar() {
      return Alpine.store('characters')?.active;
    },

    get activeHex() {
      if (typeof value === 'function') {
        try {
          const v = value(this.activeChannelKey);
          return (v && typeof v === 'string' && v.trim()) ? v.trim() : (this.defaultColor || '#3b82f6');
        } catch {
          return this.defaultColor || '#3b82f6';
        }
      }
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }
      const stored = this.activeChar?.body?.[this.hexField];
      return (stored && stored.trim()) ? stored.trim() : (this.defaultColor || '#3b82f6');
    },

    init() {
      this.syncFromStore();
      this.recentColors = getRecentColors();

      this._recentColorsHandler = (ev) => {
        this.recentColors = Array.isArray(ev?.detail) ? ev.detail : getRecentColors();
      };
      if (typeof window !== 'undefined') {
        window.addEventListener('wimsf-recent-colors-updated', this._recentColorsHandler);
      }

      if (typeof value === 'function') {
        this.$watch(() => {
          try {
            return value(this.activeChannelKey);
          } catch {
            return null;
          }
        }, (newVal) => {
          if (!this.isOpen && newVal) {
            this.setFromHex(newVal, true);
          }
        });
      } else if (this.hexField) {
        this.$watch(() => this.activeChar?.body?.[this.hexField], (newVal) => {
          if (!this.isOpen && newVal) {
            this.syncFromStore();
          }
        });
      }
      this.$watch(() => Alpine.store('characters')?.activeId, () => {
        if (!this.isOpen) {
          this.syncFromStore();
        }
      });
    },

    destroy() {
      this._detachViewportListeners();
      if (typeof window !== 'undefined' && this._recentColorsHandler) {
        window.removeEventListener('wimsf-recent-colors-updated', this._recentColorsHandler);
        this._recentColorsHandler = null;
      }
      if (window._activeCyberColorPickers) {
        window._activeCyberColorPickers.delete(this);
      }
    },

    syncFromStore() {
      const val = this.activeHex;
      this.setFromHex(val, true);
    },

    _closeSiblingPickers() {
      if (!window._activeCyberColorPickers) return;
      for (const other of Array.from(window._activeCyberColorPickers)) {
        if (other && other !== this && other.isOpen) {
          other.close();
        }
      }
    },

    _attachViewportListeners() {
      if (typeof window === 'undefined' || this._repositionHandler) return;
      this._repositionHandler = () => {
        if (this.isOpen && this._anchorEl) {
          this.repositionPopover();
        }
      };
      window.addEventListener('scroll', this._repositionHandler, { capture: true, passive: true });
      window.addEventListener('resize', this._repositionHandler, { passive: true });
    },

    _detachViewportListeners() {
      if (typeof window === 'undefined' || !this._repositionHandler) return;
      window.removeEventListener('scroll', this._repositionHandler, { capture: true });
      window.removeEventListener('resize', this._repositionHandler);
      this._repositionHandler = null;
    },

    repositionPopover(explicitEl = null) {
      if (typeof window === 'undefined') return;
      const anchor = explicitEl || this._anchorEl || this.$el;
      if (!anchor || typeof anchor.getBoundingClientRect !== 'function') return;

      const rect = anchor.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const align = this.placement === 'right' ? 'right' : (this.placement === 'center' ? 'center' : 'left');
      const popH = this.recentColors.length > 0 ? 430 : 385;
      const pos = computeFloatingPopoverPosition(
        rect,
        { width: 288, height: popH },
        { width: window.innerWidth || 1280, height: window.innerHeight || 720 },
        { align, gap: 8, margin: 12 }
      );
      this.popoverStyle = `position: fixed; left: ${pos.left}px; top: ${pos.top}px; z-index: 1000010;`;
    },

    open(skipSync = false, anchorEl = null) {
      this._closeSiblingPickers();
      if (!skipSync) {
        this.syncFromStore();
      }
      this.recentColors = getRecentColors();
      if (anchorEl) {
        this._anchorEl = anchorEl;
      } else if (!this._anchorEl && this.$el) {
        this._anchorEl = this.$el;
      }
      this.repositionPopover(this._anchorEl);
      this.isOpen = true;
      this._attachViewportListeners();

      if (!window._activeCyberColorPickers) window._activeCyberColorPickers = new Set();
      window._activeCyberColorPickers.add(this);

      this.$nextTick(() => {
        this.repositionPopover(this._anchorEl);
        if (window.lucide?.createIcons) {
          window.lucide.createIcons();
        }
      });
    },

    close() {
      this.isOpen = false;
      this._detachViewportListeners();
      if (window._activeCyberColorPickers) {
        window._activeCyberColorPickers.delete(this);
      }
    },

    toggle(event = null) {
      if (this.isOpen) {
        this.close();
      } else {
        const trigger = event?.currentTarget || event?.target?.closest?.('button') || this.$el;
        this.open(false, trigger);
      }
    },

    openAtAnchor(triggerEl, overrides = {}) {
      const sameChannelOpen = this.isOpen && overrides.channelKey !== undefined && this.activeChannelKey === overrides.channelKey;
      if (sameChannelOpen) {
        this.close();
        return;
      }
      if (overrides.channelKey !== undefined) this.activeChannelKey = overrides.channelKey;
      if (overrides.label) this.label = overrides.label;
      if (overrides.defaultColor) this.defaultColor = overrides.defaultColor;
      if (Array.isArray(overrides.swatches)) this.swatches = overrides.swatches;

      this._anchorEl = triggerEl || this.$el;
      this.open(false, this._anchorEl);
    },

    updateFromHsv(h, s, v, source = 'all') {
      this.h = Math.max(0, Math.min(360, Math.round(h))) % 360;
      this.s = Math.max(0, Math.min(100, Math.round(s)));
      this.v = Math.max(0, Math.min(100, Math.round(v)));

      const rgb = hsvToRgb(this.h, this.s, this.v);
      this.currentHex = rgbValuesToHex(rgb.r, rgb.g, rgb.b).toLowerCase();

      if (source !== 'hex') {
        this.hexInput = this.currentHex.toUpperCase();
      }
      if (source !== 'rgb') {
        this.rgbR = rgb.r;
        this.rgbG = rgb.g;
        this.rgbB = rgb.b;
      }
      if (source !== 'hsl') {
        const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
        this.hslH = hsl.h;
        this.hslS = hsl.s;
        this.hslL = hsl.l;
      }

      if (this.liveUpdate && typeof onSelect === 'function') {
        try {
          onSelect(this.currentHex, this.activeChannelKey);
        } catch {}
      }
    },

    setFromHex(hex, updateAll = true) {
      if (!hex || typeof hex !== 'string') return;
      const exactHex = parseFlexibleColorInput(hex);
      if (!exactHex) return;

      const hsv = hexToHsv(exactHex);
      this.h = Math.max(0, Math.min(360, Math.round(hsv.h))) % 360;
      this.s = Math.max(0, Math.min(100, Math.round(hsv.s)));
      this.v = Math.max(0, Math.min(100, Math.round(hsv.v)));
      this.currentHex = exactHex;

      const r = parseInt(exactHex.slice(1, 3), 16);
      const g = parseInt(exactHex.slice(3, 5), 16);
      const b = parseInt(exactHex.slice(5, 7), 16);
      const hsl = rgbToHsl(r, g, b);

      if (updateAll) {
        this.hexInput = exactHex.toUpperCase();
      }
      this.rgbR = r;
      this.rgbG = g;
      this.rgbB = b;
      this.hslH = hsl.h;
      this.hslS = hsl.s;
      this.hslL = hsl.l;

      if (this.liveUpdate && typeof onSelect === 'function') {
        try {
          onSelect(this.currentHex, this.activeChannelKey);
        } catch {}
      }
    },

    onHexInput(e) {
      const val = e?.target?.value ?? this.hexInput;
      const parsed = parseFlexibleColorInput(val);
      if (parsed) {
        const isHexLike = /^#?[0-9a-f]{3,6}$/i.test(String(val || '').trim());
        this.setFromHex(parsed, !isHexLike);
      }
    },

    onRgbInput() {
      const r = Math.max(0, Math.min(255, parseInt(this.rgbR, 10) || 0));
      const g = Math.max(0, Math.min(255, parseInt(this.rgbG, 10) || 0));
      const b = Math.max(0, Math.min(255, parseInt(this.rgbB, 10) || 0));
      const hsv = rgbToHsv(r, g, b);
      this.updateFromHsv(hsv.h, hsv.s, hsv.v, 'rgb');
    },

    onHslInput() {
      const h = Math.max(0, Math.min(360, parseInt(this.hslH, 10) || 0));
      const s = Math.max(0, Math.min(100, parseInt(this.hslS, 10) || 0));
      const l = Math.max(0, Math.min(100, parseInt(this.hslL, 10) || 0));
      const rgb = hslToRgb(h, s, l);
      const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
      this.updateFromHsv(hsv.h, hsv.s, hsv.v, 'hsl');
    },

    cycleMode() {
      const modes = ['hex', 'rgb', 'hsl'];
      const nextIdx = (modes.indexOf(this.mode) + 1) % modes.length;
      this.mode = modes[nextIdx];
    },

    async copyColor() {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(this.currentHex.toUpperCase());
          Alpine.store('app')?.toast?.(`Color ${this.currentHex.toUpperCase()} copiado al portapapeles.`, 'info');
        }
      } catch {
        Alpine.store('app')?.toast?.(`Código: ${this.currentHex.toUpperCase()}`, 'info');
      }
    },

    async pickWithEyeDropper() {
      const modalBackdrop = this.$el?.closest?.('#weapon-color-picker-modal, #theme-designer-modal');
      const setBackdropHidden = (hidden) => {
        if (!modalBackdrop) return;
        modalBackdrop.style.visibility = hidden ? 'hidden' : '';
        modalBackdrop.style.pointerEvents = hidden ? 'none' : '';
      };

      const wasOpen = this.isOpen;
      this.isPickingEyeDropper = true;

      const captured = await pickColorFromScreen({
        initialHex: this.currentHex || '#ffffff',
        onHideUi: () => {
          setBackdropHidden(true);
          this.isOpen = false;
        },
        onRestoreUi: () => {
          setBackdropHidden(false);
          if (wasOpen) {
            this.isOpen = true;
            this.$nextTick(() => this.repositionPopover(this._anchorEl));
          }
        },
      });

      this.isPickingEyeDropper = false;
      if (captured) {
        this.setFromHex(captured, true);
        Alpine.store('app')?.toast?.(`Color capturado: ${captured.toUpperCase()}`, 'success');
      }
    },

    applyColor() {
      recordRecentColor(this.currentHex);
      if (typeof onSelect === 'function') {
        try {
          onSelect(this.currentHex, this.activeChannelKey);
        } catch (e) {
          console.warn('cyberColorPicker onSelect error:', e);
        }
        this.close();
        return;
      }
      const charStore = Alpine.store('characters');
      if (charStore?.active?.body && this.hexField) {
        charStore.active.body[this.hexField] = this.currentHex;
        if (this.field) charStore.fetchColorName(this.field, this.currentHex);
        charStore.scheduleAutoSave();
        Alpine.store('app')?.toast?.(`${this.label} actualizado a ${this.currentHex.toUpperCase()}`, 'success');
      }
      this.close();
    },

    resetColor() {
      if (typeof onSelect === 'function') {
        try {
          onSelect(this.defaultColor || '#eab308', this.activeChannelKey);
        } catch (e) {
          console.warn('cyberColorPicker resetColor error:', e);
        }
        this.syncFromStore();
        this.close();
        return;
      }
      const charStore = Alpine.store('characters');
      if (charStore?.active?.body && this.hexField) {
        charStore.active.body[this.hexField] = '';
        if (this.field) charStore.active.body[this.field] = '';
        charStore.scheduleAutoSave();
        Alpine.store('app')?.toast?.(`${this.label} restablecido.`, 'info');
      }
      this.syncFromStore();
      this.close();
    },

    // ── Drag SV Box (Saturación y Brillo) ────────────────────
    handleSvPointerDown(e) {
      e.preventDefault();
      const target = e.currentTarget;
      try { target.setPointerCapture(e.pointerId); } catch {}

      const update = (ev) => {
        const rect = target.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const clientX = Math.max(rect.left, Math.min(rect.right, ev.clientX));
        const clientY = Math.max(rect.top, Math.min(rect.bottom, ev.clientY));
        const s = Math.round(((clientX - rect.left) / rect.width) * 100);
        const v = Math.round((1 - ((clientY - rect.top) / rect.height)) * 100);
        this.updateFromHsv(this.h, s, v, 'sv');
      };

      update(e);

      const onMove = (moveEv) => update(moveEv);
      const onUp = (upEv) => {
        try { target.releasePointerCapture(upEv.pointerId); } catch {}
        target.removeEventListener('pointermove', onMove);
        target.removeEventListener('pointerup', onUp);
        target.removeEventListener('pointercancel', onUp);
      };

      target.addEventListener('pointermove', onMove);
      target.addEventListener('pointerup', onUp);
      target.addEventListener('pointercancel', onUp);
    },

    // ── Drag Hue Slider (Tono Espectral) ────────────────────
    handleHuePointerDown(e) {
      e.preventDefault();
      const target = e.currentTarget;
      try { target.setPointerCapture(e.pointerId); } catch {}

      const update = (ev) => {
        const rect = target.getBoundingClientRect();
        if (rect.width <= 0) return;
        const clientX = Math.max(rect.left, Math.min(rect.right, ev.clientX));
        const h = Math.round(((clientX - rect.left) / rect.width) * 360) % 360;
        this.updateFromHsv(h, this.s, this.v, 'hue');
      };

      update(e);

      const onMove = (moveEv) => update(moveEv);
      const onUp = (upEv) => {
        try { target.releasePointerCapture(upEv.pointerId); } catch {}
        target.removeEventListener('pointermove', onMove);
        target.removeEventListener('pointerup', onUp);
        target.removeEventListener('pointercancel', onUp);
      };

      target.addEventListener('pointermove', onMove);
      target.addEventListener('pointerup', onUp);
      target.addEventListener('pointercancel', onUp);
    }
  }));
}
