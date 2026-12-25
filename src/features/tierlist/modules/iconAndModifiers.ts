/**
 * @file src/features/tierlist/modules/iconAndModifiers.ts
 * Diálogo de confirmación Cyber HUD, personalización de emblema/ícono y caja de operadores/sellos.
 */

import { compressImageWithStats, readFileAsDataUrl } from '@core/media/imageCompressor.js';
import { ls } from '@core/db/storage.ts';
import { TIER_RATING_TOOLS } from '../constants.js';
import { pointerDragRuntime } from './dragAndPointer.ts';
import type { TierListStoreContext } from './types.ts';

const DEFAULT_QUICK_TOOL_IDS = ['op_gt', 'op_eq', 'op_approx', 'sub_plus', 'sub_minus', 'op_pipe', 'ctx_combo', 'op_hr'];

let _tierlistIconRafId: number | null = null;

// Runtime ligero no-reactivo para el chip flotante del pincel (cero overhead de Alpine)
const brushCursorRuntime: {
  el: HTMLElement | null;
  boundMove: ((e: PointerEvent) => void) | null;
  boundContext: ((e: MouseEvent) => void) | null;
} = {
  el: null,
  boundMove: null,
  boundContext: null
};

export function createTierlistIconAndModifiersMethods(Alpine: any): Record<string, any> & ThisType<TierListStoreContext> {
  return {


    // ── Métodos de Diálogo de Confirmación Cyber HUD ────────────────
    openConfirm({ title, message, submessage = 'Esta acción no se puede deshacer.', confirmText = 'Eliminar', confirmType = 'danger', icon = 'trash-2', onConfirm }: any) {
      this.confirmDialog = {
        isOpen: true,
        title,
        message,
        submessage,
        confirmText,
        confirmType,
        icon,
        onConfirm
      };
      this.refreshIcons();
      if (typeof window !== 'undefined') {
        setTimeout(() => this.refreshIcons(), 30);
      }
    },


    closeConfirm() {
      this.confirmDialog.isOpen = false;
      this.confirmDialog.onConfirm = null;
    },


    executeConfirm() {
      if (typeof this.confirmDialog.onConfirm === 'function') {
        const fn = this.confirmDialog.onConfirm;
        this.closeConfirm();
        fn();
      } else {
        this.closeConfirm();
      }
    },


    confirmRemoveTier(tierId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier) return;
      if (this.tiers.length <= 1) {
        Alpine.store('app')?.toast?.('No puedes eliminar el único rango disponible.', 'warning');
        return;
      }
      const count = tier.characterIds?.length || 0;
      if (count > 0) {
        this.openConfirm({
          title: `¿Eliminar rango «${tier.label}»?`,
          message: count === 1
            ? 'Este rango contiene 1 elemento clasificado.'
            : `Este rango contiene ${count} elementos clasificados.`,
          submessage: 'Regresarán automáticamente al banco de reserva.',
          confirmText: 'Eliminar rango',
          confirmType: 'danger',
          icon: 'layers',
          onConfirm: () => {
            this.removeTier(tierId);
          }
        });
      } else {
        this.removeTier(tierId);
      }
    },


    confirmRemoveGuestCharacter(guestId: any) {
      const guest = this.getGuestById(guestId);
      if (!guest) return;

      this.openConfirm({
        title: '¿Eliminar Operativo?',
        message: `¿Estás seguro de que deseas eliminar a «${guest.name}»?`,
        submessage: 'Se removerá de los rangos y del banco de reserva.',
        confirmText: 'Eliminar',
        confirmType: 'danger',
        icon: 'user-minus',
        onConfirm: () => {
          this.removeGuestCharacter(guestId);
        }
      });
    },


    confirmResetAllToPool() {
      const assigned = this.assignedCount;
      if (assigned === 0) {
        Alpine.store('app')?.toast?.('El tablero ya se encuentra vacío.', 'info');
        return;
      }
      this.openConfirm({
        title: '¿Vaciar Tablero?',
        message: `¿Deseas devolver los ${assigned} operativos clasificados al banco de reserva?`,
        submessage: 'Tus rangos y configuraciones se conservarán intactos.',
        confirmText: 'Devolver al Banco',
        confirmType: 'warning',
        icon: 'rotate-ccw',
        onConfirm: () => {
          this.resetAllToPool();
        }
      });
    },


    confirmResetToDefaults() {
      this.openConfirm({
        title: '¿Restablecer Rangos?',
        message: 'Se restablecerán todos los rangos de esta lista a los valores por defecto (S, A, B, C, D, E).',
        submessage: 'Los operativos clasificados regresarán al banco de reserva.',
        confirmText: 'Restablecer',
        confirmType: 'warning',
        icon: 'refresh-cw',
        onConfirm: () => {
          this.resetToDefaults();
        }
      });
    },


    // ── Gestión de Ícono y Emblema Personalizado ───────────────────
    setTierListIcon(iconId: any) {
      if (!this.currentList || !iconId) return;
      this.currentList.icon = iconId;
      this.currentList.customIconUrl = null; // Al elegir un icono de catálogo, se desactiva la imagen propia
      this.currentList.updatedAt = Date.now();
      this.saveState();
      this.showIconPickerModal = false;
      Alpine.store('app')?.toast?.(`Ícono actualizado a "${iconId}".`, 'success');
      this.refreshIcons();
    },


    handleCustomIconUpload(event: any) {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        Alpine.store('app')?.toast?.('Por favor selecciona un archivo de imagen o GIF válido.', 'warning');
        return;
      }
      Alpine.store('app')?.openCropper(file, 'tierlist_icon');
      event.target.value = '';
    },


    openIconCropper() {
      if (!this.customIconUrl) {
        Alpine.store('app')?.toast?.('No hay ningún emblema personalizado para encuadrar.', 'info');
        return;
      }
      Alpine.store('app')?.openCropper(this.customIconUrl, 'tierlist_icon');
    },


    async processCroppedCustomIcon(file: any) {
      if (!this.currentList) return;
      try {
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.currentList.customIconUrl = e.target.result;
          this.currentList.customIconTransform = '';
          this.currentList.iconZoom = 100;
          this.currentList.iconX = 50;
          this.currentList.iconY = 50;
          this.currentList.iconFit = 'cover';
          this.currentList.updatedAt = Date.now();
          this.saveState(true);
          Alpine.store('app')?.toast?.('¡Emblema de Tier List recortado y guardado!', 'success');
        };
        reader.readAsDataURL(file);
      } catch (err) {
        console.error(err);
        Alpine.store('app')?.toast?.('Error al procesar el emblema.', 'error');
      }
    },


    async processCroppedCustomIconGif(dataUrl: any, cssTransform: any) {
      if (!this.currentList) return;
      this.currentList.customIconUrl = dataUrl;
      this.currentList.customIconTransform = cssTransform;
      this.currentList.iconZoom = 100;
      this.currentList.iconX = 50;
      this.currentList.iconY = 50;
      this.currentList.iconFit = 'cover';
      this.currentList.updatedAt = Date.now();
      this.saveState(true);
      Alpine.store('app')?.toast?.('¡Emblema GIF animado guardado con encuadre visual!', 'success');
    },


    removeCustomIcon() {
      if (!this.currentList) return;
      this.currentList.customIconUrl = null;
      this.currentList.customIconTransform = '';
      this.currentList.iconZoom = 100;
      this.currentList.iconX = 50;
      this.currentList.iconY = 50;
      this.currentList.iconFit = 'contain';
      this.currentList.updatedAt = Date.now();
      this.saveState();
      Alpine.store('app')?.toast?.('Emblema personalizado eliminado. Se restauró el ícono predeterminado.', 'info');
      this.refreshIcons();
    },


    resetIconAdjustments() {
      if (!this.currentList) return;
      this.currentList.customIconTransform = '';
      this.currentList.iconZoom = 100;
      this.currentList.iconX = 50;
      this.currentList.iconY = 50;
      this.currentList.iconFit = 'cover';
      this.currentList.updatedAt = Date.now();
      this.saveState();
    },


    openIconPicker() {
      this.iconSearchQuery = '';
      this.iconPickerTab = this.customIconUrl ? 'upload' : 'presets';
      this.showIconPickerModal = true;
      this.refreshIcons();
    },


    openIconPickerForList(listId: any) {
      if (listId && listId !== this.activeListId) {
        this.switchTierList(listId);
      }
      this.openIconPicker();
    },


    closeIconPicker() {
      this.showIconPickerModal = false;
    },


    refreshIcons() {
      if (typeof window === 'undefined' || !window.lucide?.createIcons) return;
      if (typeof window.requestAnimationFrame !== 'function') {
        const root = typeof document !== 'undefined' ? (document.getElementById('main-tierlist-view') || document) : undefined;
        window.lucide.createIcons(root ? { root } : undefined);
        return;
      }
      if (_tierlistIconRafId !== null) return;
      _tierlistIconRafId = window.requestAnimationFrame(() => {
        _tierlistIconRafId = null;
        if (!window.lucide?.createIcons) return;
        const root = typeof document !== 'undefined' ? (document.getElementById('main-tierlist-view') || document) : undefined;
        window.lucide.createIcons(root ? { root } : undefined);
      });
    },


    setRowOpacity(val: any) {
      const num = Math.max(0, Math.min(100, Number(val)));
      this.rowOpacity = isNaN(num) ? 40 : num;
      this.saveState();
    },


    getTierBackground(tier: any) {
      if (!tier) return '#3b82f6';
      if (tier.colorType === 'gradient') {
        const dir = tier.gradientDir || 'to bottom';
        const c1 = tier.color1 || '#0b4f6c';
        const c2 = tier.color2 || '#00c9a7';
        return `linear-gradient(${dir}, ${c1}, ${c2})`;
      }
      if (tier.solidColor) return tier.solidColor;
      if (tier.color && !tier.color.includes('gradient')) return tier.color;
      if (tier.color1 && !tier.color1.includes('gradient')) return tier.color1;
      return '#ef4444';
    },


    getTierSolidColor(tier: any) {
      if (!tier) return '#ef4444';
      if (tier.solidColor) return tier.solidColor;
      if (tier.color && !tier.color.includes('gradient')) return tier.color;
      if (tier.color1 && !tier.color1.includes('gradient')) return tier.color1;
      return '#ef4444';
    },


    getTierTextColor(tier: any) {
      // Garantizar siempre fuente puramente blanca con alto contraste en todas las Tier Lists
      return '#ffffff';
    },


    _hexToRgba(hex: any, alpha = 0.5) {
      if (!hex || typeof hex !== 'string') return `rgba(6, 182, 212, ${alpha})`;
      let h = hex.trim().replace('#', '');
      if (h.length === 3) h = h.split('').map((c: any) => c + c).join('');
      if (h.length !== 6) return `rgba(6, 182, 212, ${alpha})`;
      const r = parseInt(h.substring(0, 2), 16);
      const g = parseInt(h.substring(2, 4), 16);
      const b = parseInt(h.substring(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    },


    _getColorLuminance(hex: any) {
      if (!hex || typeof hex !== 'string') return 0;
      let h = hex.trim().replace('#', '');
      if (h.length === 3) h = h.split('').map((c: any) => c + c).join('');
      if (h.length !== 6) return 0;
      const r = parseInt(h.substring(0, 2), 16) / 255;
      const g = parseInt(h.substring(2, 4), 16) / 255;
      const b = parseInt(h.substring(4, 6), 16) / 255;
      const norm = (c: any) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
      return 0.2126 * norm(r) + 0.7152 * norm(g) + 0.0722 * norm(b);
    },


    getTierPrimaryColor(tier: any) {
      if (!tier) return '#00f0ff';
      if (tier.colorType === 'gradient') return tier.color1 || '#ef4444';
      return this.getTierSolidColor(tier);
    },


    getTierSecondaryColor(tier: any) {
      if (!tier) return '#00c9a7';
      if (tier.colorType === 'gradient') return tier.color2 || '#00c9a7';
      return this.getTierSolidColor(tier);
    },


    getTierEditBtnStyle(tier: any) {
      if (!tier) return '';
      const isGrad = tier.colorType === 'gradient';
      const c1 = isGrad ? (tier.color1 || '#ef4444') : this.getTierSolidColor(tier);
      const c2 = isGrad ? (tier.color2 || '#00c9a7') : c1;

      // Calcular luminancia en la zona del botón (esquina inferior derecha)
      const lum1 = this._getColorLuminance(c1);
      const lum2 = this._getColorLuminance(c2);
      const avgLum = isGrad ? (lum1 * 0.35 + lum2 * 0.65) : lum1;

      // Si el fondo del tier es muy claro o blanco (luminancia > 0.62):
      // Modo claro: botón blanco con texto e ícono oscuros de alta legibilidad
      if (avgLum > 0.62) {
        return `
          --tier-edit-color: #0b0e17;
          --tier-edit-icon-stroke: #0b0e17;
          --tier-edit-bg: rgba(255, 255, 255, 0.9);
          --tier-edit-border: rgba(0, 0, 0, 0.35);
          --tier-edit-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
          --tier-edit-hover-bg: #0b0e17;
          --tier-edit-hover-color: #ffffff;
          --tier-edit-hover-border: #0b0e17;
          --tier-edit-hover-icon-stroke: #ffffff;
        `;
      }

      // Para fondos estándar y oscuros (azul marino, negro, rojo, morado, etc.):
      // El botón usa SIEMPRE texto e ícono blanco puro de alto contraste sobre cristal oscuro
      return `
        --tier-edit-color: #ffffff;
        --tier-edit-icon-stroke: #ffffff;
        --tier-edit-bg: rgba(0, 0, 0, 0.68);
        --tier-edit-border: rgba(255, 255, 255, 0.35);
        --tier-edit-shadow: 0 2px 8px rgba(0, 0, 0, 0.65);
        --tier-edit-hover-bg: #ffffff;
        --tier-edit-hover-color: #0b0e17;
        --tier-edit-hover-border: #ffffff;
        --tier-edit-hover-icon-stroke: #0b0e17;
      `;
    },


    getTierModalAuraStyle(tier: any) {
      if (!tier) {
        return 'background-color: #0b0e17; border: 1.5px solid rgba(0, 240, 255, 0.4); box-shadow: 0 0 24px rgba(0, 240, 255, 0.18), 0 20px 45px -10px rgba(0, 0, 0, 0.85);';
      }
      if (tier.colorType === 'gradient') {
        const c1 = tier.color1 || '#ef4444';
        const c2 = tier.color2 || '#00c9a7';
        const rgba1 = this._hexToRgba(c1, 0.22);
        const rgba2 = this._hexToRgba(c2, 0.22);
        const gradBorder = `linear-gradient(to bottom, ${this._hexToRgba(c1, 0.65)}, ${this._hexToRgba(c2, 0.65)})`;
        return `background: linear-gradient(#0b0e17, #0b0e17) padding-box, ${gradBorder} border-box; border: 1.5px solid transparent; box-shadow: 0 -6px 20px -2px ${rgba1}, 0 10px 24px -2px ${rgba2}, 0 22px 45px -10px rgba(0, 0, 0, 0.85);`;
      } else {
        const c = this.getTierSolidColor(tier);
        const rgba = this._hexToRgba(c, 0.22);
        const borderColor = this._hexToRgba(c, 0.55);
        return `background-color: #0b0e17; border: 1.5px solid ${borderColor}; box-shadow: 0 0 24px ${rgba}, 0 22px 45px -10px rgba(0, 0, 0, 0.85);`;
      }
    },


    getTierLabelStyle(tier: any, isCollapsed = false) {
      const raw = tier?.label || '';
      const label = raw.trim();
      const len = label.length;

      if (isCollapsed) {
        if (len <= 2) {
          return 'font-size: 1.4rem; line-height: 1; letter-spacing: 0.04em; font-weight: 900; white-space: nowrap; text-align: center; color: #ffffff !important; text-shadow: 0 2px 8px rgba(0,0,0,0.9);';
        }
        if (len <= 5) {
          return 'font-size: 1.15rem; line-height: 1; letter-spacing: 0.03em; font-weight: 900; white-space: nowrap; text-align: center; color: #ffffff !important; text-shadow: 0 2px 8px rgba(0,0,0,0.9);';
        }
        if (len <= 11) {
          return 'font-size: 0.92rem; line-height: 1.1; letter-spacing: 0.02em; font-weight: 800; white-space: nowrap; text-align: center; color: #ffffff !important; text-shadow: 0 2px 8px rgba(0,0,0,0.9);';
        }
        if (len <= 18) {
          return 'font-size: 0.8rem; line-height: 1.15; letter-spacing: 0.015em; font-weight: 800; white-space: nowrap; text-align: center; color: #ffffff !important; text-shadow: 0 2px 8px rgba(0,0,0,0.9);';
        }
        // Para textos largos (ej: "PIZZA MOZZARELLA", "EL STAND QUE PUEDE HACER HERVIR")
        return 'font-size: 0.72rem; line-height: 1.15; letter-spacing: 0.01em; font-weight: 800; white-space: nowrap; text-align: center; color: #ffffff !important; text-shadow: 0 2px 8px rgba(0,0,0,0.9);';
      }

      const words = label.split(/\s+/).filter(Boolean);
      const maxWordLen = words.length > 0 ? Math.max(...words.map((w: any) => w.length)) : len;

      let fontSize = '2.25rem';
      let lineHeight = '1.05';
      let letterSpacing = '0.04em';

      if (len <= 2) {
        fontSize = '2.25rem';
        lineHeight = '1.05';
        letterSpacing = '0.04em';
      } else if (len <= 4 && maxWordLen <= 4) {
        fontSize = '1.75rem';
        lineHeight = '1.08';
        letterSpacing = '0.03em';
      } else if (len <= 7 && maxWordLen <= 7) {
        fontSize = '1.35rem';
        lineHeight = '1.12';
        letterSpacing = '0.025em';
      } else if (len <= 11 && maxWordLen <= 8) {
        fontSize = '1.05rem';
        lineHeight = '1.15';
        letterSpacing = '0.02em';
      } else if (len <= 17 || maxWordLen <= 12) {
        fontSize = '0.85rem';
        lineHeight = '1.18';
        letterSpacing = '0.015em';
      } else if (len <= 25) {
        fontSize = '0.72rem';
        lineHeight = '1.15';
        letterSpacing = '0.01em';
      } else {
        fontSize = '0.62rem';
        lineHeight = '1.12';
        letterSpacing = '0.005em';
      }

      return `font-size: ${fontSize}; line-height: ${lineHeight}; letter-spacing: ${letterSpacing}; word-break: break-word; overflow-wrap: anywhere; hyphens: auto; max-width: 100%; text-align: center; color: #ffffff !important; text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9), 0 0 14px rgba(0, 0, 0, 0.7);`;
    },


    get hasLongTierLabels() {
      return (this.tiers || []).some((t: any) => ((t.label || '').trim().length > 3));
    },


    getQuickMenuLabelStyle(tier: any) {
      const raw = (tier?.label || '').trim();
      const len = raw.length;
      const words = raw.split(/\s+/).filter(Boolean);
      const maxWordLen = words.length > 0 ? Math.max(...words.map((w: any) => w.length)) : len;

      let fontSize = '0.85rem';
      let lineHeight = '1';
      let letterSpacing = '0.04em';

      if (len <= 2) {
        fontSize = '0.85rem';
        lineHeight = '1';
        letterSpacing = '0.04em';
      } else if (len <= 4 && maxWordLen <= 4) {
        fontSize = '0.75rem';
        lineHeight = '1.05';
        letterSpacing = '0.025em';
      } else if (len <= 8 && maxWordLen <= 8) {
        fontSize = '0.66rem';
        lineHeight = '1.05';
        letterSpacing = '0.015em';
      } else if (len <= 15) {
        fontSize = '0.58rem';
        lineHeight = '1.05';
        letterSpacing = '0.005em';
      } else {
        fontSize = '0.50rem';
        lineHeight = '1';
        letterSpacing = '0em';
      }

      return `font-size: ${fontSize}; line-height: ${lineHeight}; letter-spacing: ${letterSpacing}; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-overflow: ellipsis; word-break: break-word; overflow-wrap: anywhere; text-align: center; color: #ffffff !important; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);`;
    },


    // ── Funciones de Calificación, Operadores y Modificadores ─────
    getRatingTool(id: any) {
      if (!id) return null;
      const custom = (this.customRatingTools || []).find((t: any) => t.id === id);
      if (custom) return custom;
      return TIER_RATING_TOOLS.find((t: any) => t.id === id) || null;
    },


    toolsByCategory(cat: any) {
      if (cat === 'custom') {
        return this.customRatingTools || [];
      }
      return TIER_RATING_TOOLS.filter((t: any) => t.category === cat && !t.isSubTool);
    },


    getRatingToolsForDisplay(cat: any) {
      const q = (this.toolboxSearchQuery || '').trim().toLowerCase();
      let list = [];
      if (cat === 'custom') {
        list = this.customRatingTools || [];
      } else {
        list = TIER_RATING_TOOLS.filter((t: any) => t.category === cat && !t.isSubTool);
      }
      if (!q) return list;
      return list.filter((t: any) =>
        (t.symbol && t.symbol.toLowerCase().includes(q)) ||
        (t.name && t.name.toLowerCase().includes(q)) ||
        (t.desc && t.desc.toLowerCase().includes(q))
      );
    },


    setToolboxCategoryFilter(cat: any) {
      this.toolboxCategoryFilter = cat;
      this.refreshIcons();
    },


    // ── Gestión de Conectores y Modificadores Personalizados ─────────
    openCreateCustomToolModal(preset: any = null) {
      this.editingCustomToolId = null;
      if (preset && typeof preset === 'object') {
        this.customToolForm = {
          symbol: preset.symbol || '',
          name: preset.name || preset.symbol || '',
          desc: preset.desc || '',
          color: preset.color || '#00f0ff',
          type: preset.type || 'both'
        };
      } else {
        this.customToolForm = {
          symbol: '',
          name: '',
          desc: '',
          color: Alpine.store('settings')?.accentColor || '#00f0ff',
          type: 'both'
        };
      }
      this.showCustomToolModal = true;
      this.refreshIcons();
    },


    openEditCustomToolModal(toolId: any) {
      const tool = (this.customRatingTools || []).find((t: any) => t.id === toolId);
      if (!tool) return;
      this.editingCustomToolId = toolId;
      this.customToolForm = {
        symbol: tool.symbol || '',
        name: tool.name || '',
        desc: tool.desc || '',
        color: tool.color || '#00f0ff',
        type: tool.type || 'both'
      };
      this.showCustomToolModal = true;
      this.refreshIcons();
    },


    closeCustomToolModal() {
      this.showCustomToolModal = false;
      this.editingCustomToolId = null;
    },


    saveCustomRatingTool() {
      const symbol = (this.customToolForm.symbol || '').trim();
      if (!symbol) {
        Alpine.store('app')?.toast?.('Por favor ingresa un símbolo o sigla corta (ej: VS, BUFF, NERF, MVP).', 'warning');
        return;
      }
      const name = (this.customToolForm.name || '').trim() || symbol;
      const desc = (this.customToolForm.desc || '').trim();
      const color = this.customToolForm.color || '#00f0ff';
      const type = this.customToolForm.type || 'both';
      const bg = this._hexToRgba(color, 0.16);
      const border = this._hexToRgba(color, 0.5);

      if (this.editingCustomToolId) {
        const found = (this.customRatingTools || []).find((t: any) => t.id === this.editingCustomToolId);
        if (found) {
          found.symbol = symbol;
          found.name = name;
          found.desc = desc;
          found.color = color;
          found.bg = bg;
          found.border = border;
          found.type = type;
        }
        this.customRatingTools = [...this.customRatingTools];
        this.saveState(true);
        Alpine.store('app')?.toast?.(`Conector personalizado "${symbol}" actualizado con éxito.`, 'success');
      } else {
        const newTool = {
          id: `custom_op_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          category: 'custom',
          categoryLabel: 'Personalizados',
          symbol,
          name,
          desc,
          color,
          bg,
          border,
          type,
          isCustom: true
        };
        this.customRatingTools = [...(this.customRatingTools || []), newTool];
        this.saveState(true);
        Alpine.store('app')?.toast?.(`¡Conector personalizado "${symbol}" creado y añadido a tus herramientas!`, 'success');
      }

      this.closeCustomToolModal();
      this.toolboxCategoryFilter = 'custom';
      this.refreshIcons();
    },


    deleteCustomRatingTool(toolId: any, askConfirm = false) {
      if (!toolId) return;
      const tool = (this.customRatingTools || []).find((t: any) => t.id === toolId);
      if (!tool) return;
      const symbol = tool.symbol || '';

      if (askConfirm) {
        this.openConfirm({
          title: 'Eliminar Conector',
          message: `¿Deseas eliminar definitivamente el conector "${symbol}"?`,
          submessage: 'Se retirará de tu caja de herramientas y de cualquier rango donde esté colocado en el tablero.',
          confirmText: 'Eliminar Conector',
          confirmType: 'danger',
          icon: 'trash-2',
          onConfirm: () => {
            this.deleteCustomRatingTool(toolId, false);
          }
        });
        return;
      }

      this.customRatingTools = (this.customRatingTools || []).filter((t: any) => t.id !== toolId);
      
      // Retirar del tablero si estaba insertado en alguna tier
      (this.tiers || []).forEach((tier: any) => {
        if (Array.isArray(tier.characterIds)) {
          tier.characterIds = tier.characterIds.filter((id: any) => id !== `op:${toolId}`);
        }
      });
      if (this.selectedToolId === toolId) {
        this.selectedToolId = null;
      }

      this.saveState(true);
      Alpine.store('app')?.toast?.(`Conector "${symbol}" eliminado con éxito.`, 'info');
      this.closeCustomToolModal();
      this.refreshIcons();
    },


    confirmClearAllBoardOperators() {
      let totalCount = 0;
      (this.tiers || []).forEach((tier: any) => {
        if (Array.isArray(tier.characterIds)) {
          const count = tier.characterIds.filter((id: any) => this.isOperatorItem(id)).length;
          totalCount += count;
        }
      });

      if (totalCount === 0) {
        Alpine.store('app')?.toast?.('No hay conectores u operadores colocados en el tablero.', 'info');
        return;
      }

      this.openConfirm({
        title: 'Limpiar Conectores del Tablero',
        message: `¿Deseas retirar los ${totalCount} conectores y operadores de todos los rangos?`,
        submessage: 'Los operativos y personajes se mantendrán intactos en sus posiciones actuales.',
        confirmText: 'Retirar Todos',
        confirmType: 'warning',
        icon: 'eraser',
        onConfirm: () => {
          this.clearAllBoardOperators();
        }
      });
    },


    clearAllBoardOperators() {
      let totalCount = 0;
      (this.tiers || []).forEach((tier: any) => {
        if (Array.isArray(tier.characterIds)) {
          const count = tier.characterIds.filter((id: any) => this.isOperatorItem(id)).length;
          totalCount += count;
        }
      });

      if (totalCount === 0) {
        Alpine.store('app')?.toast?.('No hay operadores ni conectores en ningún rango del tablero.', 'info');
        return;
      }

      this.pushUndoSnapshot('Limpiar todos los operadores del tablero');
      (this.tiers || []).forEach((tier: any) => {
        if (Array.isArray(tier.characterIds)) {
          tier.characterIds = tier.characterIds.filter((id: any) => !this.isOperatorItem(id));
        }
      });
      this.saveState();
      Alpine.store('app')?.toast?.(`Se retiraron todos los ${totalCount} conectores del tablero. Los personajes permanecen intactos.`, 'success');
      this.refreshIcons();
    },


    isOperatorItem(id: any) {
      return typeof id === 'string' && id.startsWith('op:');
    },


    getOperatorInfo(id: any) {
      if (!this.isOperatorItem(id)) return null;
      const parts = id.split(':');
      const toolId = parts[1];
      if (toolId === 'ctx_combo') return this.getRatingTool('ctx_bracket_open') || this.getRatingTool('ctx_combo');
      if (toolId === 'ctx_cond') return this.getRatingTool('ctx_paren_open') || this.getRatingTool('ctx_cond');
      const found = this.getRatingTool(toolId);
      if (found) return found;
      return {
        id: toolId,
        symbol: parts[2] || toolId,
        name: 'Operador',
        desc: '',
        color: '#06b6d4',
        bg: 'rgba(6, 182, 212, 0.15)',
        border: 'rgba(6, 182, 212, 0.45)'
      };
    },


    getTierRowItems(tierId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return [];
      return tier.characterIds.map((id: any, index: any) => {
        if (this.isOperatorItem(id)) {
          const tool = this.getOperatorInfo(id);
          return {
            type: 'operator',
            rawId: id,
            index,
            tool
          };
        }
        const char = this.resolveCharacter(id);
        if (!char) return null;
        return {
          type: 'character',
          rawId: id,
          index,
          char,
          modifiers: this.getCharacterModifiers(id)
        };
      }).filter(Boolean);
    },


    getTierCharacterCount(tierId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return 0;
      return tier.characterIds.filter((id: any) => !this.isOperatorItem(id)).length;
    },


    isCharacterInTier(charId: any) {
      if (!charId) return false;
      return this.tiers.some((t: any) => Array.isArray(t.characterIds) && t.characterIds.includes(charId));
    },


    getCharacterModifiers(charId: any) {
      if (!charId || !this.currentList) return [];
      const list = this.characterModifiers[charId];
      if (!Array.isArray(list)) return [];
      return list.map((tid: any) => this.getRatingTool(tid)).filter(Boolean);
    },


    addCharacterModifier(charId: any, toolId: any, silent = false) {
      this.pushUndoSnapshot('Añadir modificador');
      if (!charId || !toolId || !this.currentList) return;
      if (!this.isCharacterInTier(charId)) {
        Alpine.store('app')?.toast?.('Solo puedes calificar operativos clasificados en el tablero.', 'warning');
        return;
      }
      if (!this.characterModifiers[charId]) {
        this.characterModifiers[charId] = [];
      }
      if (!this.characterModifiers[charId].includes(toolId)) {
        this.characterModifiers[charId].push(toolId);
        this.saveState();
        if (!silent) {
          const tool = this.getRatingTool(toolId);
          Alpine.store('app')?.toast?.(`Insignia "${tool?.symbol || toolId}" asignada a ${this.resolveCharacter(charId)?.name || 'operativo'}.`, 'success');
        }
      }
    },


    removeCharacterModifier(charId: any, toolId: any) {
      this.pushUndoSnapshot('Quitar modificador');
      if (!charId || !this.currentList || !this.characterModifiers[charId]) return;
      this.characterModifiers[charId] = this.characterModifiers[charId].filter((id: any) => id !== toolId);
      if (this.characterModifiers[charId].length === 0) {
        delete this.characterModifiers[charId];
      }
      this.saveState();
    },


    toggleCharacterModifier(charId: any, toolId: any, silent = false) {
      if (!this.characterModifiers[charId]?.includes(toolId)) {
        this.addCharacterModifier(charId, toolId, silent);
      } else {
        this.removeCharacterModifier(charId, toolId);
        if (!silent) {
          const tool = this.getRatingTool(toolId);
          Alpine.store('app')?.toast?.(`Insignia "${tool?.symbol || toolId}" retirada.`, 'info');
        }
      }
    },


    toggleModifierForMultiple(charIds: any, toolId: any, silent = false) {
      if (!Array.isArray(charIds) || charIds.length === 0 || !toolId) return;
      const tool = this.getRatingTool(toolId);
      this.pushUndoSnapshot('Modificadores en lote');
      const allHave = charIds.every((id: any) => Array.isArray(this.characterModifiers[id]) && this.characterModifiers[id].includes(toolId));
      if (allHave) {
        charIds.forEach((id: any) => {
          if (this.characterModifiers[id]) {
            this.characterModifiers[id] = this.characterModifiers[id].filter((t: any) => t !== toolId);
            if (this.characterModifiers[id].length === 0) {
              delete this.characterModifiers[id];
            }
          }
        });
        this.saveState();
        if (!silent) {
          Alpine.store('app')?.toast?.(`Insignia "${tool?.symbol || toolId}" retirada de ${charIds.length} operativos.`, 'info');
        }
      } else {
        charIds.forEach((id: any) => {
          if (!this.characterModifiers[id]) this.characterModifiers[id] = [];
          if (!this.characterModifiers[id].includes(toolId)) {
            this.characterModifiers[id].push(toolId);
          }
        });
        this.saveState();
        if (!silent) {
          Alpine.store('app')?.toast?.(`Insignia "${tool?.symbol || toolId}" asignada a ${charIds.length} operativos.`, 'success');
        }
      }
    },


    clearModifiersForMultiple(charIds: any) {
      const targets = Array.isArray(charIds) ? charIds : this.getSelectedBoardCharacterIds();
      if (!targets.length) return;
      let cleared = 0;
      targets.forEach((id: any) => {
        if (this.characterModifiers[id]?.length) {
          cleared++;
        }
      });
      if (cleared === 0) return;
      this.pushUndoSnapshot('Quitar insignias en lote');
      targets.forEach((id: any) => {
        if (this.characterModifiers[id]) delete this.characterModifiers[id];
      });
      this.saveState();
    },


    getSelectedBoardCharacterIds() {
      return (this.selectedCharacterIds || []).filter((id: any) => this.isCharacterInTier(id) && !this.isOperatorItem(id));
    },


    getBatchBadgeTools() {
      const builtIn = TIER_RATING_TOOLS.filter((t: any) => t.type === 'badge' && !t.isSubTool);
      const custom = (this.customRatingTools || []).filter((t: any) => t.type === 'badge' || t.type === 'both');
      return [...builtIn, ...custom];
    },


    getBatchRowTools() {
      const coreIds = ['op_gt', 'op_eq', 'op_approx', 'op_gte', 'op_dgt', 'op_dash', 'op_slash', 'op_pipe', 'op_matchup', 'op_hr'];
      const builtIn = coreIds.map((id) => this.getRatingTool(id)).filter(Boolean);
      const custom = (this.customRatingTools || []).filter((t: any) => t.type === 'row_operator' || t.type === 'both');
      return [...builtIn, ...custom];
    },


    wrapSelectedWithPair(kind: 'bracket' | 'paren' = 'bracket') {
      const boardIds = this.getSelectedBoardCharacterIds();
      if (boardIds.length === 0) return;

      // Verificar que todos pertenezcan al mismo tier
      let targetTier: any = null;
      for (const id of boardIds) {
        const t = this.tiers.find((row: any) => (row.characterIds || []).includes(id));
        if (!t) return;
        if (!targetTier) targetTier = t;
        else if (targetTier.id !== t.id) {
          Alpine.store('app')?.toast?.('Selecciona operativos dentro del mismo rango para englobarlos.', 'warning');
          return;
        }
      }
      if (!targetTier) return;

      const indices = boardIds
        .map((id: any) => targetTier.characterIds.indexOf(id))
        .filter((i: number) => i !== -1);
      if (indices.length === 0) return;

      const minIdx = Math.min(...indices);
      const maxIdx = Math.max(...indices);
      const openId = kind === 'paren' ? 'ctx_paren_open' : 'ctx_bracket_open';
      const closeId = kind === 'paren' ? 'ctx_paren_close' : 'ctx_bracket_close';

      this.pushUndoSnapshot(kind === 'paren' ? 'Englobar condicional ( )' : 'Englobar paquete [ ]');
      const ts = Date.now();
      const r1 = Math.random().toString(36).slice(2, 6);
      const r2 = Math.random().toString(36).slice(2, 6);
      targetTier.characterIds.splice(maxIdx + 1, 0, `op:${closeId}:${ts}_${r2}`);
      targetTier.characterIds.splice(minIdx, 0, `op:${openId}:${ts}_${r1}`);
      this.recordRecentTool(kind === 'paren' ? 'ctx_cond' : 'ctx_combo');
      this.saveState();
      this.refreshIcons();
    },


    // ── Acceso Rápido: Fijados y Recientes ─────────────────────────
    recordRecentTool(toolId: any) {
      if (!toolId) return;
      const canonical = (toolId === 'ctx_bracket_open' || toolId === 'ctx_bracket_close')
        ? 'ctx_combo'
        : ((toolId === 'ctx_paren_open' || toolId === 'ctx_paren_close') ? 'ctx_cond' : toolId);
      if (!this.getRatingTool(canonical)) return;
      const next = [canonical, ...(this.recentToolIds || []).filter((id: string) => id !== canonical)].slice(0, 8);
      this.recentToolIds = next;
      try { ls.set('superficha_tierlist_recent_tools', JSON.stringify(next)); } catch (_) {}
    },


    isToolPinned(toolId: any) {
      return Array.isArray(this.pinnedToolIds) && this.pinnedToolIds.includes(toolId);
    },


    togglePinTool(toolId: any) {
      if (!toolId || !this.getRatingTool(toolId)) return;
      const current = Array.isArray(this.pinnedToolIds) ? [...this.pinnedToolIds] : [];
      const idx = current.indexOf(toolId);
      if (idx !== -1) {
        current.splice(idx, 1);
      } else {
        current.unshift(toolId);
      }
      this.pinnedToolIds = current.slice(0, 12);
      try { ls.set('superficha_tierlist_pinned_tools', JSON.stringify(this.pinnedToolIds)); } catch (_) {}
      this.refreshIcons();
    },


    getQuickAccessTools() {
      const seen = new Set<string>();
      const out: any[] = [];
      const pushId = (id: string) => {
        if (!id || seen.has(id)) return;
        const t = this.getRatingTool(id);
        if (!t || t.isSubTool) return;
        seen.add(id);
        out.push(t);
      };
      (this.pinnedToolIds || []).forEach(pushId);
      (this.recentToolIds || []).forEach(pushId);
      if (out.length < 8) {
        DEFAULT_QUICK_TOOL_IDS.forEach((id) => {
          if (out.length < 8) pushId(id);
        });
      }
      return out.slice(0, 10);
    },


    // ── Menú Rápido de Intercambio / Duplicado / Borrado en Operadores Colocados ────
    openOperatorSwapMenu(event: any, tierId: any, index: any, rawId: any) {
      if (Date.now() < pointerDragRuntime.suppressClickUntil) return;
      event?.preventDefault?.();
      event?.stopPropagation?.();
      if (this.operatorSwapMenu?.isOpen && this.operatorSwapMenu.rawId === rawId) {
        this.closeOperatorSwapMenu();
        return;
      }
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
      const menuW = 244;
      const menuH = 220;
      const rect = event?.currentTarget?.getBoundingClientRect?.();
      const anchorX = rect ? (rect.left + rect.width / 2 - menuW / 2) : ((event?.clientX || 200) - menuW / 2);
      const anchorY = rect ? (rect.bottom + 8) : ((event?.clientY || 200) + 10);
      const x = Math.max(10, Math.min(vw - menuW - 10, Math.round(anchorX)));
      const y = anchorY + menuH > vh - 12 && rect && rect.top > menuH + 12
        ? Math.max(10, Math.round(rect.top - menuH - 8))
        : Math.max(10, Math.min(vh - menuH - 10, Math.round(anchorY)));

      this.operatorSwapMenu = {
        isOpen: true,
        tierId,
        index,
        rawId,
        x,
        y
      };
      this.refreshIcons();
    },


    closeOperatorSwapMenu() {
      if (this.operatorSwapMenu) {
        this.operatorSwapMenu = {
          isOpen: false,
          tierId: null,
          index: -1,
          rawId: null,
          x: 0,
          y: 0
        };
      }
    },


    getSwappableRowTools() {
      const builtIn = TIER_RATING_TOOLS.filter((t: any) =>
        (t.category === 'relation' || t.id === 'ctx_bracket_open' || t.id === 'ctx_bracket_close' || t.id === 'ctx_paren_open' || t.id === 'ctx_paren_close')
        && !t.isRowDivider && t.id !== 'op_hr'
      );
      const custom = (this.customRatingTools || []).filter((t: any) => t.type === 'row_operator' || t.type === 'both');
      return [...builtIn, ...custom];
    },


    replaceOperatorAt(tierId: any, index: any, newToolId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return;
      if (index < 0 || index >= tier.characterIds.length) return;
      this.pushUndoSnapshot('Cambiar operador');
      const newOpId = `op:${newToolId}:${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      tier.characterIds.splice(index, 1, newOpId);
      this.recordRecentTool(newToolId);
      this.saveState();
      this.closeOperatorSwapMenu();
      this.refreshIcons();
    },


    duplicateOperatorAt(tierId: any, index: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return;
      const existing = tier.characterIds[index];
      if (!existing || !this.isOperatorItem(existing)) return;
      const toolId = existing.split(':')[1];
      this.pushUndoSnapshot('Duplicar operador');
      const cloneId = `op:${toolId}:${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      tier.characterIds.splice(index + 1, 0, cloneId);
      this.saveState();
      this.closeOperatorSwapMenu();
      this.refreshIcons();
    },


    // ── Indicador Visual Flotante del Pincel (sin overhead reactivo) ────
    _teardownBrushCursor() {
      if (typeof window !== 'undefined') {
        if (brushCursorRuntime.boundMove) {
          window.removeEventListener('pointermove', brushCursorRuntime.boundMove);
        }
        if (brushCursorRuntime.boundContext) {
          window.removeEventListener('contextmenu', brushCursorRuntime.boundContext, { capture: true });
        }
      }
      if (brushCursorRuntime.el && brushCursorRuntime.el.parentNode) {
        brushCursorRuntime.el.parentNode.removeChild(brushCursorRuntime.el);
      }
      brushCursorRuntime.el = null;
      brushCursorRuntime.boundMove = null;
      brushCursorRuntime.boundContext = null;
    },


    _syncBrushCursor() {
      if (typeof document === 'undefined' || typeof window === 'undefined') return;
      if (!this.selectedToolId) {
        this._teardownBrushCursor();
        return;
      }
      const tool = this.getRatingTool(this.selectedToolId);
      if (!tool) {
        this._teardownBrushCursor();
        return;
      }
      const color = tool.color || Alpine.store('settings')?.accentColor || '#C8AA6E';
      let labelText = tool.symbol || '?';
      if (this.selectedToolId === 'ctx_combo') {
        labelText = this.bracketPairStep?.ctx_combo === 'close' ? ']' : '[';
      } else if (this.selectedToolId === 'ctx_cond') {
        labelText = this.bracketPairStep?.ctx_cond === 'close' ? ')' : '(';
      }

      if (!brushCursorRuntime.el) {
        const pill = document.createElement('div');
        pill.id = 'tierlist-brush-cursor';
        pill.style.position = 'fixed';
        pill.style.top = '0';
        pill.style.left = '0';
        pill.style.zIndex = '999990';
        pill.style.pointerEvents = 'none';
        pill.style.padding = '2px 7px';
        pill.style.borderRadius = '8px';
        pill.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
        pill.style.fontSize = '12px';
        pill.style.fontWeight = '900';
        pill.style.background = 'rgba(14, 16, 22, 0.92)';
        pill.style.boxShadow = '0 6px 18px rgba(0,0,0,0.65)';
        pill.style.willChange = 'transform';
        pill.style.opacity = '0';
        pill.style.transition = 'opacity 100ms ease';
        document.body.appendChild(pill);
        brushCursorRuntime.el = pill;

        brushCursorRuntime.boundMove = (e: PointerEvent) => {
          if (!brushCursorRuntime.el) return;
          const overBoard = Boolean((e.target as HTMLElement | null)?.closest?.('#tierlist-board-capture-root'));
          if (!overBoard || pointerDragRuntime.started) {
            brushCursorRuntime.el.style.opacity = '0';
            return;
          }
          brushCursorRuntime.el.style.opacity = '1';
          brushCursorRuntime.el.style.transform = `translate3d(${Math.round(e.clientX + 14)}px, ${Math.round(e.clientY + 14)}px, 0)`;
        };

        brushCursorRuntime.boundContext = (e: MouseEvent) => {
          if (!this.selectedToolId) return;
          const targetEl = e.target as HTMLElement | null;
          // Clic derecho en el tablero suelta el pincel limpiamente sin abrir menú nativo
          if (targetEl?.closest?.('#tierlist-board-capture-root') && !targetEl.closest('.tier-operative-token') && !targetEl.closest('.tier-operator-chip')) {
            e.preventDefault();
            this.clearSelectedTool();
          }
        };

        window.addEventListener('pointermove', brushCursorRuntime.boundMove, { passive: true });
        window.addEventListener('contextmenu', brushCursorRuntime.boundContext, { capture: true });
      }

      brushCursorRuntime.el.textContent = labelText;
      brushCursorRuntime.el.style.color = color;
      brushCursorRuntime.el.style.border = `1px solid ${color}`;
    },


    getSelectedCharactersTierInfo() {
      const boardIds = (this.selectedCharacterIds || []).filter((id: any) => this.isCharacterInTier(id) && !this.isOperatorItem(id));
      if (boardIds.length < 2) return null;
      let detectedTier = null;
      for (const id of boardIds) {
        const tier = this.tiers.find((t: any) => (t.characterIds || []).includes(id));
        if (!tier) return null;
        if (!detectedTier) {
          detectedTier = tier;
        } else if (detectedTier.id !== tier.id) {
          return null; // Seleccionados pertenecen a distintos tiers
        }
      }
      return { tier: detectedTier, characterIds: boardIds };
    },


    interleaveOperatorBetweenSelected(operatorToolId = 'op_gt') {
      const tierInfo = this.getSelectedCharactersTierInfo();
      if (!tierInfo) {
        Alpine.store('app')?.toast?.('Selecciona 2 o más operativos dentro del mismo rango para conectarlos.', 'warning');
        return;
      }
      const { tier, characterIds } = tierInfo;
      const tool = this.getRatingTool(operatorToolId);
      if (!tool) return;

      this.pushUndoSnapshot('Conectar en bloque');
      const currentList = [...(tier.characterIds || [])];
      const sortedSelected = characterIds
        .map((id: any) => ({ id, index: currentList.indexOf(id) }))
        .filter((item: any) => item.index !== -1)
        .sort((a: any, b: any) => a.index - b.index);

      if (sortedSelected.length < 2) return;

      const newList = [];
      for (let i = 0; i < currentList.length; i++) {
        const item = currentList[i];
        newList.push(item);
        const matchIdx = sortedSelected.findIndex((s: any) => s.id === item);
        if (matchIdx !== -1 && matchIdx < sortedSelected.length - 1) {
          const nextItem = currentList[i + 1];
          const isAlreadyOp = nextItem && typeof nextItem === 'string' && nextItem.startsWith(`op:${operatorToolId}:`);
          if (!isAlreadyOp) {
            const opId = `op:${operatorToolId}:${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
            newList.push(opId);
          }
        }
      }
      tier.characterIds = newList;
      this.saveState();
      Alpine.store('app')?.toast?.(`Conector "${tool.symbol}" intercalado entre ${sortedSelected.length} operativos en rango ${tier.label}.`, 'success');
      this.refreshIcons();
    },


    hasTierOperators(tierId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return false;
      return tier.characterIds.some((id: any) => this.isOperatorItem(id));
    },


    hasTierModifiers(tierId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return false;
      return tier.characterIds.some((id: any) => !this.isOperatorItem(id) && Array.isArray(this.characterModifiers[id]) && this.characterModifiers[id].length > 0);
    },


    clearTierOperators(tierId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return;
      const count = tier.characterIds.filter((id: any) => this.isOperatorItem(id)).length;
      if (count === 0) {
        Alpine.store('app')?.toast?.(`El rango ${tier.label} no tiene operadores ni conectores.`, 'info');
        return;
      }
      this.pushUndoSnapshot('Limpiar operadores de rango');
      tier.characterIds = tier.characterIds.filter((id: any) => !this.isOperatorItem(id));
      this.saveState();
      Alpine.store('app')?.toast?.(`Se eliminaron ${count} conectores del rango ${tier.label}. Los personajes permanecen en su posición.`, 'success');
      this.refreshIcons();
    },


    clearTierModifiers(tierId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return;
      let clearedCount = 0;
      tier.characterIds.forEach((id: any) => {
        if (!this.isOperatorItem(id) && this.characterModifiers[id]) {
          delete this.characterModifiers[id];
          clearedCount++;
        }
      });
      if (clearedCount === 0) {
        Alpine.store('app')?.toast?.(`No hay insignias asignadas en el rango ${tier.label}.`, 'info');
        return;
      }
      this.pushUndoSnapshot('Limpiar insignias de rango');
      this.saveState();
      Alpine.store('app')?.toast?.(`Se retiraron las insignias de ${clearedCount} operativos en el rango ${tier.label}.`, 'success');
      this.refreshIcons();
    },


    insertOperatorInTier(tierId: any, toolId: any, targetIndex: any = null, silent = false) {
      this.pushUndoSnapshot('Insertar operador');
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier) return;
      const opId = `op:${toolId}:${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
      if (!Array.isArray(tier.characterIds)) tier.characterIds = [];
      if (targetIndex !== null && targetIndex >= 0 && targetIndex <= tier.characterIds.length) {
        tier.characterIds.splice(targetIndex, 0, opId);
      } else {
        tier.characterIds.push(opId);
      }
      this.saveState();
      const tool = this.getRatingTool(toolId);
      if (!silent) {
        Alpine.store('app')?.toast?.(`Operador "${tool?.symbol || ''}" insertado en la fila.`, 'info');
      }
      this.refreshIcons();
    },


    removeRowItem(tierId: any, index: any) {
      this.pushUndoSnapshot('Eliminar elemento');
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return;
      const removedId = tier.characterIds[index];
      if (removedId && this.currentList?.dividerLabels?.[removedId]) {
        delete this.currentList.dividerLabels[removedId];
      }
      tier.characterIds.splice(index, 1);
      this.saveState();
    },


    getDividerLabel(rawId: any) {
      if (!rawId || !this.currentList) return '';
      return this.currentList.dividerLabels?.[rawId] || '';
    },


    setDividerLabel(rawId: any, label: any) {
      if (!rawId || !this.currentList) return;
      if (!this.currentList.dividerLabels) {
        this.currentList.dividerLabels = {};
      }
      const trimmed = (typeof label === 'string') ? label.trim() : '';
      if (trimmed) {
        this.currentList.dividerLabels[rawId] = trimmed;
      } else {
        delete this.currentList.dividerLabels[rawId];
      }
      this.currentList.dividerLabels = { ...this.currentList.dividerLabels };
      this.saveState(true);
      this.refreshIcons();
    },


    openDividerTitleModal(rawId: any) {
      if (!rawId) return;
      const current = this.getDividerLabel(rawId);
      this.dividerTitleModal = {
        isOpen: true,
        rawId,
        title: current || ''
      };
      if (typeof setTimeout !== 'undefined') {
        setTimeout(() => {
          const input = document.getElementById('divider-title-input') as HTMLInputElement | null;
          if (input) {
            input.focus();
            input.select();
          }
        }, 50);
      }
      this.refreshIcons();
    },


    saveDividerTitle() {
      if (!this.dividerTitleModal.isOpen || !this.dividerTitleModal.rawId) return;
      this.setDividerLabel(this.dividerTitleModal.rawId, this.dividerTitleModal.title);
      this.closeDividerTitleModal();
      Alpine.store('app')?.toast?.('Título del separador guardado con éxito.', 'success');
    },


    clearDividerTitle() {
      if (!this.dividerTitleModal.isOpen || !this.dividerTitleModal.rawId) return;
      this.setDividerLabel(this.dividerTitleModal.rawId, '');
      this.closeDividerTitleModal();
      Alpine.store('app')?.toast?.('Separador restablecido como línea recta continua.', 'info');
    },


    closeDividerTitleModal() {
      this.dividerTitleModal.isOpen = false;
      this.dividerTitleModal.rawId = null;
      this.dividerTitleModal.title = '';
    },


    promptRenameDivider(rawId: any) {
      this.openDividerTitleModal(rawId);
    },


    toggleSelectTool(toolId: any) {
      if (Date.now() < pointerDragRuntime.suppressClickUntil) return;
      const tool = this.getRatingTool(toolId);
      // Si la herramienta es de tipo badge (insignia) y el usuario tiene personajes seleccionados en el tablero:
      if (tool?.type === 'badge') {
        const boardSelected = this.getSelectedBoardCharacterIds();
        if (boardSelected.length > 0) {
          this.toggleModifierForMultiple(boardSelected, toolId, true);
          this.recordRecentTool(toolId);
          return;
        }
      }

      if (this.selectedToolId === toolId) {
        this.clearSelectedTool();
      } else {
        this.selectedToolId = toolId;
        this.activeToolPlacementMode = 'auto';
        this.bracketPairStep = { ctx_combo: 'open', ctx_cond: 'open' };
        this.lastBracketTierId = null;
        this.recordRecentTool(toolId);
        this._syncBrushCursor();
      }
    },


    selectSubTool(toolId: any) {
      if (Date.now() < pointerDragRuntime.suppressClickUntil) return;
      this.selectedToolId = toolId;
      this.activeToolPlacementMode = 'auto';
      this.recordRecentTool(toolId);
      this._syncBrushCursor();
    },


    clearSelectedTool() {
      this.selectedToolId = null;
      this.activeToolPlacementMode = 'auto';
      this.bracketPairStep = { ctx_combo: 'open', ctx_cond: 'open' };
      this.lastBracketTierId = null;
      this._teardownBrushCursor();
    },


    startDragTool(event: any, toolId: any) {
      let effectiveId = toolId;
      if (toolId === 'ctx_combo') effectiveId = 'ctx_bracket_open';
      if (toolId === 'ctx_cond') effectiveId = 'ctx_paren_open';

      this.draggingToolId = effectiveId;
      this.dragSource = { type: 'tool', toolId: effectiveId };
      this.dragOverTarget = null;
      if (typeof document !== 'undefined') {
        document.body.classList.add('is-tier-dragging');
      }
      try {
        event.dataTransfer.setData('text/plain', `tool:${effectiveId}`);
        event.dataTransfer.setData('application/tier-tool', effectiveId);
        event.dataTransfer.effectAllowed = 'copyMove';
      } catch (e) {}
      this._startDragAutoScroll();
    },


    handleCharacterClick(charId: any, event: any = null) {
      if (!this.selectedToolId) return false;
      if (!this.isCharacterInTier(charId)) {
        Alpine.store('app')?.toast?.('Solo puedes calificar operativos clasificados en el tablero.', 'warning');
        return true;
      }

      // Calcular posición horizontal relativa del clic dentro de la tarjeta (para elegir izquierda / centro / derecha)
      let ratioX = 0.75; // fallback: derecha (compatibilidad con llamadas sin event)
      if (event?.currentTarget?.getBoundingClientRect && typeof event.clientX === 'number') {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width > 0) {
          ratioX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        }
      }

      // Caso A: Herramientas de englobar en 2 clics ([ ] o ( ))
      if (this.selectedToolId === 'ctx_combo' || this.selectedToolId === 'ctx_cond') {
        const isBracket = this.selectedToolId === 'ctx_combo';
        const groupKey = isBracket ? 'ctx_combo' : 'ctx_cond';
        if (!this.bracketPairStep) this.bracketPairStep = { ctx_combo: 'open', ctx_cond: 'open' };
        const currentStep = this.bracketPairStep[groupKey] || 'open';

        let targetTier = null;
        let charIndex = -1;
        for (const t of this.tiers) {
          const idx = (t.characterIds || []).indexOf(charId);
          if (idx !== -1) {
            targetTier = t;
            charIndex = idx;
            break;
          }
        }

        if (targetTier && charIndex !== -1) {
          if (currentStep === 'open') {
            const toolToInsert = isBracket ? 'ctx_bracket_open' : 'ctx_paren_open';
            this.insertOperatorInTier(targetTier.id, toolToInsert, charIndex, true);
            this.bracketPairStep[groupKey] = 'close';
            this.lastBracketTierId = targetTier.id;
            this.recordRecentTool(this.selectedToolId);
            this._syncBrushCursor();
            return true;
          } else {
            if (this.lastBracketTierId && this.lastBracketTierId !== targetTier.id) {
              const prevTier = this.tiers.find((t: any) => t.id === this.lastBracketTierId);
              Alpine.store('app')?.toast?.(`Debes cerrar la agrupación dentro del mismo rango (${prevTier?.label || 'tier previo'}).`, 'warning');
              return true;
            }
            const toolToInsert = isBracket ? 'ctx_bracket_close' : 'ctx_paren_close';
            const newIndex = targetTier.characterIds.indexOf(charId);
            const insertAt = newIndex !== -1 ? newIndex + 1 : null;
            this.insertOperatorInTier(targetTier.id, toolToInsert, insertAt, true);
            this.bracketPairStep[groupKey] = 'open';
            this.lastBracketTierId = null;
            this.recordRecentTool(this.selectedToolId);
            this._syncBrushCursor();
            return true;
          }
        }
      }

      // Caso B: Sub-herramientas directas de apertura o cierre
      if (this.selectedToolId === 'ctx_bracket_open' || this.selectedToolId === 'ctx_paren_open') {
        for (const t of this.tiers) {
          const idx = (t.characterIds || []).indexOf(charId);
          if (idx !== -1) {
            this.insertOperatorInTier(t.id, this.selectedToolId, idx, true);
            this.recordRecentTool(this.selectedToolId);
            return true;
          }
        }
      }
      if (this.selectedToolId === 'ctx_bracket_close' || this.selectedToolId === 'ctx_paren_close') {
        for (const t of this.tiers) {
          const idx = (t.characterIds || []).indexOf(charId);
          if (idx !== -1) {
            this.insertOperatorInTier(t.id, this.selectedToolId, idx + 1, true);
            this.recordRecentTool(this.selectedToolId);
            return true;
          }
        }
      }

      const tool = this.getRatingTool(this.selectedToolId);

      // Caso C: Operador de fila puro -> inserta a izquierda o derecha según mitad clickeada
      if (tool && tool.type === 'row_operator') {
        for (const t of this.tiers) {
          const idx = (t.characterIds || []).indexOf(charId);
          if (idx !== -1) {
            const insertAt = ratioX < 0.5 ? idx : idx + 1;
            this.insertOperatorInTier(t.id, this.selectedToolId, insertAt, true);
            this.recordRecentTool(this.selectedToolId);
            return true;
          }
        }
      }

      // Caso D: Herramienta personalizada tipo 'both' -> respeta activeToolPlacementMode ('auto' | 'row' | 'badge')
      if (tool && tool.type === 'both') {
        const mode = this.activeToolPlacementMode || 'auto';
        const placeAsRow = mode === 'row' || (mode === 'auto' && event && (ratioX < 0.22 || ratioX > 0.78));
        if (placeAsRow) {
          for (const t of this.tiers) {
            const idx = (t.characterIds || []).indexOf(charId);
            if (idx !== -1) {
              const insertAt = ratioX < 0.5 ? idx : idx + 1;
              this.insertOperatorInTier(t.id, this.selectedToolId, insertAt, true);
              this.recordRecentTool(this.selectedToolId);
              return true;
            }
          }
        }
        this.toggleCharacterModifier(charId, this.selectedToolId, true);
        this.recordRecentTool(this.selectedToolId);
        return true;
      }

      // Caso E: Modificador estándar (insignia en personaje, sin spam de toasts)
      this.toggleCharacterModifier(charId, this.selectedToolId, true);
      this.recordRecentTool(this.selectedToolId);
      return true;
    },


    handleTierClick(tierId: any) {
      if (Date.now() < pointerDragRuntime.suppressClickUntil) return false;
      if (this.operatorSwapMenu?.isOpen) {
        this.closeOperatorSwapMenu();
        return true;
      }
      // 1. Si hay personajes seleccionados, un clic en el fondo vacío del tier los deselecciona limpiamente sin alterar el orden
      if (this.selectedCharacterIds && this.selectedCharacterIds.length > 0) {
        this.clearSelectedCharacters();
        return true;
      }

      if (!this.selectedToolId) return false;

      // B1 Fix: Las insignias puras SOLO se aplican sobre personajes, jamás se insertan sueltas en una fila vacía
      const activeTool = this.getRatingTool(this.selectedToolId);
      if (activeTool?.type === 'badge' || (activeTool?.type === 'both' && this.activeToolPlacementMode === 'badge')) {
        return false;
      }

      // Si es una herramienta de englobar ([ ] o ( ))
      if (this.selectedToolId === 'ctx_combo' || this.selectedToolId === 'ctx_cond') {
        const isBracket = this.selectedToolId === 'ctx_combo';
        const groupKey = isBracket ? 'ctx_combo' : 'ctx_cond';
        if (!this.bracketPairStep) this.bracketPairStep = { ctx_combo: 'open', ctx_cond: 'open' };
        const currentStep = this.bracketPairStep[groupKey] || 'open';

        if (currentStep === 'open') {
          const toolToInsert = isBracket ? 'ctx_bracket_open' : 'ctx_paren_open';
          this.insertOperatorInTier(tierId, toolToInsert, null, true);
          this.bracketPairStep[groupKey] = 'close';
          this.lastBracketTierId = tierId;
          this.recordRecentTool(this.selectedToolId);
          this._syncBrushCursor();
          return true;
        } else {
          if (this.lastBracketTierId && this.lastBracketTierId !== tierId) {
            const prevTier = this.tiers.find((t: any) => t.id === this.lastBracketTierId);
            Alpine.store('app')?.toast?.(`Debes cerrar la agrupación dentro del mismo rango (${prevTier?.label || 'tier previo'}).`, 'warning');
            return true;
          }
          const toolToInsert = isBracket ? 'ctx_bracket_close' : 'ctx_paren_close';
          this.insertOperatorInTier(tierId, toolToInsert, null, true);
          this.bracketPairStep[groupKey] = 'open';
          this.lastBracketTierId = null;
          this.recordRecentTool(this.selectedToolId);
          this._syncBrushCursor();
          return true;
        }
      }

      this.insertOperatorInTier(tierId, this.selectedToolId, null, true);
      this.recordRecentTool(this.selectedToolId);
      return true;
    },
  };
}
