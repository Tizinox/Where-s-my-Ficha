/**
 * store/tierlist.js
 * Motor del Creador de Tier Lists para "¿Where is my Ficha?".
 * Permite clasificar de forma interactiva los operativos (personajes)
 * en rangos canónicos o personalizados (S, A, B, C, D, E, etc.),
 * reordenarlos con Drag y Drop, asignar sellos y persistir el estado.
 */

import { ls } from '@core/db/storage.ts';
import { db } from '@core/db/dexie.ts';
import {
  dehydrateMediaBlobs,
  hydrateMediaBlobs,
  applyObjectUrlSwapsInPlace,
  containsMediaBlobRefs
} from '@core/db/mediaBlobStore.ts';
import {
  STORAGE_KEY,
  DEFAULT_TIERS,
  TIER_TEMPLATES,
  buildTiersFromTemplate,
  TIER_PRESET_COLORS,
  TIER_PRESET_GRADIENTS,
  TIERLIST_ICONS,
  TIER_RATING_TOOLS
} from './constants.js';
import { mergeStoreDescriptors } from '@core/alpine/mergeStoreDescriptors.ts';
import { createTierlistVisualExportMethods } from './modules/visualExport.ts';
import { createTierlistIconAndModifiersMethods } from './modules/iconAndModifiers.ts';
import { createTierlistGuestsAndImportMethods } from './modules/guestsAndImport.ts';
import { createTierlistSelectionAndNavMethods } from './modules/selectionAndNav.ts';
import {
  createTierlistDragAndPointerMethods,
  dragScrollRuntime,
  pointerDragRuntime
} from './modules/dragAndPointer.ts';

// Re-exportar constantes para retrocompatibilidad total
export {
  STORAGE_KEY,
  DEFAULT_TIERS,
  TIER_TEMPLATES,
  buildTiersFromTemplate,
  TIER_PRESET_COLORS,
  TIER_PRESET_GRADIENTS,
  TIERLIST_ICONS,
  TIER_RATING_TOOLS
};

export function registerTierListStore(Alpine) {
  Alpine.store('tierlist', mergeStoreDescriptors({
    lists: [
      {
        id: 'list_default',
        title: 'Tier List de Operativos',
        subtitle: '',
        icon: 'trophy',
        customIconUrl: null,
        customIconTransform: '',
        iconFit: 'contain',
        iconZoom: 100,
        iconX: 50,
        iconY: 50,
        tiers: JSON.parse(JSON.stringify(DEFAULT_TIERS)),
        characterModifiers: {},
        dividerLabels: {},
        characterNotes: {},
        templateCharacters: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      }
    ],
    activeListId: 'list_default',
    availableIcons: TIERLIST_ICONS,
    tierTemplates: TIER_TEMPLATES,
    ratingTools: TIER_RATING_TOOLS,
    selectedToolId: null,
    bracketPairStep: { ctx_combo: 'open', ctx_cond: 'open' },
    showRatingToolbox: (() => {
      try {
        const s = ls.get('superficha_tierlist_show_rating_toolbox');
        if (s !== null && s !== undefined) return s === 'true' || s === true;
        return true;
      } catch (e) {
        return true;
      }
    })(),
    draggingToolId: null,
    showListsModal: false,
    showIconPickerModal: false,
    showExportJsonModal: false,
    exportJsonTargetListId: null,
    exportJsonMode: 'current', // 'current' | 'bank'
    showExportVisualModal: false,
    exportVisualFormat: 'png', // 'png' | 'webp' | 'pdf'
    exportVisualScale: 2, // 1 | 2 | 3
    exportVisualBackground: 'current', // 'current' | 'theme' | 'transparent'
    exportVisualIncludeHeader: true,
    exportVisualIncludeCounter: true,
    exportVisualHideEmpty: false,
    exportVisualBusy: false,
    exportVisualPreviewUrl: '',
    exportVisualMeta: '',
    exportVisualError: '',
    showClassifiedCounter: (() => {
      try {
        const saved = ls.get('superficha_tierlist_show_classified_counter');
        if (saved === 'false' || saved === false) return false;
        return true;
      } catch (e) {
        return true;
      }
    })(),
    _subtitlePreviewDebounceTimer: null,
    iconPickerTab: 'upload', // 'upload' | 'presets'
    iconSearchQuery: '',
    newListForm: {
      title: '',
      icon: 'trophy',
      templateId: 'classic',
      includeRegistered: true,
      includeGuests: false
    },

    searchQuery: '',
    draggingCharId: null,
    dragSource: null,
    tierRowDragId: null,
    tierRowDragOverId: null,
    tierRowDragSide: 'before',
    recentlyAssignedCharIds: {},
    editingTierId: null,
    colorPickerTierId: null,
    showHelp: false,
    hideEmptyTiers: (() => {
      try {
        return ls.get('superficha_tierlist_hide_empty_tiers') === 'true';
      } catch (e) {
        return false;
      }
    })(),
    poolSortOrder: 'default', // 'default' | 'name-asc' | 'name-desc' | 'type'
    editingListId: null,
    editingListTitleInput: '',
    undoStack: [],
    redoStack: [],
    maxUndoSteps: 25,
    presetColors: TIER_PRESET_COLORS,
    presetGradients: TIER_PRESET_GRADIENTS,
    rowOpacity: 40, // 0 a 100 (%) — Transparencia de las filas de categorías
    nameplateStyle: 'below', // 'below' | 'overlay' | 'hidden' — 'below' garantiza que marcos y banners de Steam sean 100% visibles
    operatorDisplayMode: ls.get('superficha_tierlist_op_display_mode', 'symbol') || 'symbol', // 'symbol' | 'card' — 'symbol' muestra únicamente el símbolo flotante sin cajas ni textos
    badgeDisplayStyle: (() => {
      try {
        const s = ls.get('superficha_tierlist_badge_style', 'minimal');
        return ['minimal', 'pill', 'solid', 'framed'].includes(s) ? s : 'minimal';
      } catch (e) {
        return 'minimal';
      }
    })(), // 'minimal' | 'pill' | 'solid' | 'framed'
    badgePosition: (() => {
      try {
        const p = ls.get('superficha_tierlist_badge_pos', 'top-left');
        return ['top-left', 'top-right', 'bottom-right'].includes(p) ? p : 'top-left';
      } catch (e) {
        return 'top-left';
      }
    })(), // 'top-left' | 'top-right' | 'bottom-right'
    badgePlacement: (() => {
      try {
        const pl = ls.get('superficha_tierlist_badge_placement', 'edge');
        return ['inside', 'edge', 'outside'].includes(pl) ? pl : 'edge';
      } catch (e) {
        return 'edge';
      }
    })(), // 'inside' | 'edge' | 'outside'
    tokenSize: Number(ls.get('superficha_tierlist_token_size', 72)) || 72, // 48 a 112 (px) — Escala de los avatares/íconos
    _defaultTokenAspectRatio: ls.get('superficha_tierlist_token_aspect', 'auto') || 'auto', // 'auto' | 'square' | 'landscape' | 'portrait' | 'wide'
    _defaultTokenImageFit: ls.get('superficha_tierlist_token_fit', 'cover') || 'cover', // 'cover' | 'contain'
    imageRatioCache: {}, // Cache en memoria { [charId]: naturalWidth / naturalHeight } para modo Auto sin recorte
    itemGap: (() => {
      const raw = ls.get('superficha_tierlist_item_gap', null);
      if (raw === null || raw === '') return 10;
      const parsed = Number(raw);
      return Number.isNaN(parsed) ? 10 : Math.max(0, Math.min(36, parsed));
    })(), // 0 a 36 (px) — Separación horizontal entre elementos
    poolAlignment: ls.get('superficha_tierlist_pool_alignment') === 'center' ? 'center' : 'left', // 'left' | 'center' — Alineación de la cuadrícula de reserva
    poolPosition: ls.get('superficha_tierlist_pool_pos', 'bottom') === 'top' ? 'top' : 'bottom', // 'top' | 'bottom' — Posición relativa del banco de reserva
    isPoolDocked: ls.get('superficha_tierlist_pool_docked') === 'true', // Banco anclado con desplazamiento interno para ver tablero y reserva a la vez
    toolboxPosition: (() => {
      try {
        const pos = ls.get('superficha_tierlist_toolbox_pos', 'sticky');
        if (['top', 'bottom', 'sticky'].includes(pos)) return pos;
        return 'sticky';
      } catch (e) {
        return 'sticky';
      }
    })(), // 'sticky' | 'top' | 'bottom' — Posición de la caja de herramientas
    toolboxCompactMode: (() => {
      try {
        const saved = ls.get('superficha_tierlist_toolbox_compact');
        if (saved === 'false' || saved === false) return false;
        return true;
      } catch (e) {
        return true;
      }
    })(), // true = vista ultracompacta por símbolos; false = vista detallada con nombres
    pinnedToolIds: (() => {
      try {
        const raw = ls.get('superficha_tierlist_pinned_tools');
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
      } catch (e) {
        return [];
      }
    })(),
    recentToolIds: (() => {
      try {
        const raw = ls.get('superficha_tierlist_recent_tools');
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return Array.isArray(parsed) ? parsed.filter(Boolean).slice(0, 8) : [];
      } catch (e) {
        return [];
      }
    })(),
    activeToolPlacementMode: 'auto', // 'auto' | 'row' | 'badge' — Para herramientas tipo 'both'
    operatorSwapMenu: {
      isOpen: false,
      tierId: null,
      index: -1,
      rawId: null,
      x: 0,
      y: 0
    },
    poolFolderFilter: 'all', // 'all' | 'unassigned' | folderId — Filtro por carpeta en el banco
    activeTargetTierId: null, // string | null — ID del tier destino fijado para click continuo
    hoveredCharId: null, // string | null — ID del personaje bajo el cursor para hotkeys rápidas
    hoveredTierId: null, // string | null — ID del tier bajo el cursor para atajos de colapso rápido
    lastInteractedTierId: null, // string | null — ID del último tier clicado o interactuado
    dragOverTarget: null, // { tierId: string, index: number, side: 'left' | 'right' } | null
    boardQuickMenuCharId: null, // string | null — ID del personaje cuyo menú flotante en el tablero está abierto

    // ── Selección Múltiple de Operativos (Shift / Ctrl + Clic o Clic directo cuando hay selección) ─────
    selectedCharacterIds: [],
    isMultiSelectMode: false,
    lastSelectedCharId: null,
    lastSelectedContext: null,
    _lastPoolNavIndex: 0,

    // ── Modo Zen / Vista Limpia (Presentación y Pantalla Completa) ─────
    isZenMode: false,
    zenShowPool: false,

    // ── Operativos sin Ficha (Invitados Temporales en Memoria) ─────
    guestCharacters: [], // Array en sesión (no se guarda en disco)
    poolTab: 'all', // 'all' | 'sheets' | 'guests'
    poolBatchLimit: 80,
    showAddGuestModal: false,
    guestModalMode: 'single', // 'single' | 'batch' — Cambia automáticamente a lote cuando se seleccionan 2+ imágenes
    editingGuestId: null,
    guestForm: {
      name: '',
      role: '',
      pfpUrl: '',
      pfpPreview: '',
      avatarTransform: '',
      imageRatio: null,
      scope: 'list' // 'list' (solo esta Tier List) | 'global' (todas las Tier Lists)
    },
    editingGuestIsTemplate: false,

    // ── Importación de Invitados en Lote (Drag y Drop en Banco / Archivos Múltiples) ─────
    isExternalFileDragOverPool: false,
    _poolDragTargetCount: 0,
    showBatchGuestsModal: false,
    batchGuestsQueue: [], // Array de { id, file, name, role, previewUrl, isGif, sizeKB }
    batchProcessingProcessed: 0,
    batchProcessingTotal: 0,
    batchDefaultRole: '',
    batchNamePrefix: '',
    isProcessingBatch: false,
    batchProcessingProgress: 0,

    // ── Caja de Herramientas y Conectores Personalizados ───────────
    customRatingTools: [], // Array de { id, symbol, name, desc, color, bg, border, type, category: 'custom', isCustom: true }
    showCustomToolModal: false,
    editingCustomToolId: null,
    customToolForm: {
      symbol: '',
      name: '',
      desc: '',
      color: '#00f0ff',
      type: 'both' // 'both' | 'row_operator' | 'badge'
    },
    toolboxCategoryFilter: 'all', // 'all' | 'relation' | 'subtier' | 'context' | 'meta' | 'custom'
    toolboxSearchQuery: '',

    // ── Importador de Plantillas TierMaker ───────────────────────────
    showTierMakerModal: false,
    tierMakerUrlInput: '',
    tierMakerIsAnalyzing: false,
    tierMakerPreview: null,
    tierMakerOptions: {
      useCustomTiers: true,
      importTemplateGuests: true, // Importar los personajes temporales de TierMaker
      includeRegistered: true,     // Incluir las fichas registradas del usuario en el banco de esta lista
      includeGuests: false        // Mis Invitados (deshabilitado por defecto para no contaminar la lista importada)
    },

    // ── Diálogo de Confirmación Cyber HUD (Sin popups nativos) ──────
    confirmDialog: {
      isOpen: false,
      title: '¿Confirmar acción?',
      message: '',
      submessage: 'Esta acción no se puede deshacer.',
      confirmText: 'Eliminar',
      confirmType: 'danger', // 'danger' | 'warning'
      icon: 'trash-2',
      onConfirm: null
    },

    // ── Modal de Título de Separador Horizontal Cyber HUD ──────
    dividerTitleModal: {
      isOpen: false,
      rawId: null,
      title: ''
    },

    _initialized: false,

    init() {
      if (this._initialized) return;
      this._initialized = true;
      // 1. Carga instantánea síncrona (0ms) desde localStorage
      this.loadSavedState();
      // 2. Carga asíncrona completa desde IndexedDB (recupera avatares y GIFs masivos sin límites)
      this.loadSavedStateFromIndexedDB();

      // 3. Listeners globales en window para garantizar que nunca quede una línea de arrastre huérfana
      if (typeof window !== 'undefined' && !this._globalDragListenersBound) {
        this._globalDragListenersBound = true;
        window.addEventListener('dragover', (e) => {
          if (!this.isDragging && !this.draggingToolId) return;
          if (e.clientX === 0 && e.clientY === 0) return;
          dragScrollRuntime.pointerY = e.clientY;
        }, { capture: true, passive: true });
        window.addEventListener('dragend', () => this.endDrag(), true);
        window.addEventListener('drop', () => { setTimeout(() => this.endDrag(), 0); }, true);
        window.addEventListener('mouseup', () => {
          if (pointerDragRuntime.active) return;
          if (this.isDragging || this.isExternalFileDragOverPool) this.endDrag();
        }, true);
        window.addEventListener('blur', () => {
          if (this.isDragging || this.draggingToolId) {
            this.endDrag();
          }
          if (this.isExternalFileDragOverPool) {
            this._poolDragTargetCount = 0;
            this.isExternalFileDragOverPool = false;
          }
        });
        window.addEventListener('dragleave', (e) => {
          if (this.isExternalFileDragOverPool && !e.relatedTarget) {
            this._poolDragTargetCount = 0;
            this.isExternalFileDragOverPool = false;
          }
        });
      }
    },

    // ── Sistema de Deshacer / Rehacer Ligero y Protegido contra Saturación de RAM ───
    _collectAvatarMap() {
      const map = new Map();
      (this.guestCharacters || []).forEach(g => {
        if (g.basics?.avatarDataUrl) map.set(g.id, g.basics.avatarDataUrl);
      });
      (this.lists || []).forEach(l => {
        (l.templateCharacters || []).forEach(tc => {
          if (tc.basics?.avatarDataUrl) map.set(tc.id, tc.basics.avatarDataUrl);
        });
      });
      return map;
    },

    _createLightweightSnapshot(actionName = 'Acción') {
      return {
        actionName,
        activeListId: this.activeListId,
        lists: this.lists.map(l => ({
          id: l.id,
          title: l.title,
          icon: l.icon,
          customIconUrl: l.customIconUrl,
          iconFit: l.iconFit,
          iconZoom: l.iconZoom,
          iconX: l.iconX,
          iconY: l.iconY,
          characterModifiers: JSON.parse(JSON.stringify(l.characterModifiers || {})),
          dividerLabels: JSON.parse(JSON.stringify(l.dividerLabels || {})),
          characterNotes: JSON.parse(JSON.stringify(l.characterNotes || {})),
          poolCharacterIds: Array.isArray(l.poolCharacterIds) ? [...l.poolCharacterIds] : [],
          includeRegistered: l.includeRegistered,
          includeGuests: l.includeGuests,
          templateCharacters: (l.templateCharacters || []).map(tc => ({
            ...tc,
            basics: {
              ...(tc.basics || {}),
              avatarDataUrl: (tc.basics?.avatarDataUrl && tc.basics.avatarDataUrl.length < 50000) ? tc.basics.avatarDataUrl : null
            }
          })),
          tiers: (l.tiers || []).map(t => ({
            id: t.id,
            label: t.label,
            color: t.color,
            colorType: t.colorType,
            solidColor: t.solidColor,
            color1: t.color1,
            color2: t.color2,
            gradientDir: t.gradientDir,
            characterIds: [...(t.characterIds || [])]
          }))
        })),
        guestCharacters: (this.guestCharacters || []).map(g => ({
          ...g,
          basics: {
            ...(g.basics || {}),
            avatarDataUrl: (g.basics?.avatarDataUrl && g.basics.avatarDataUrl.length < 50000) ? g.basics.avatarDataUrl : null
          }
        }))
      };
    },

    _rehydrateSnapshotAvatars(lists, guests, avatarMap) {
      if (Array.isArray(guests)) {
        guests.forEach(g => {
          if (!g.basics) g.basics = {};
          if (!g.basics.avatarDataUrl && avatarMap.has(g.id)) {
            g.basics.avatarDataUrl = avatarMap.get(g.id);
          }
        });
      }
      if (Array.isArray(lists)) {
        lists.forEach(l => {
          if (Array.isArray(l.templateCharacters)) {
            l.templateCharacters.forEach(tc => {
              if (!tc.basics) tc.basics = {};
              if (!tc.basics.avatarDataUrl && avatarMap.has(tc.id)) {
                tc.basics.avatarDataUrl = avatarMap.get(tc.id);
              }
            });
          }
        });
      }
    },

    pushUndoSnapshot(actionName = 'Acción') {
      try {
        const snapshot = this._createLightweightSnapshot(actionName);
        this.undoStack.push(snapshot);
        if (this.undoStack.length > this.maxUndoSteps) {
          this.undoStack.shift();
        }
        this.redoStack = [];
      } catch (e) {
        console.warn('[tierlist] Error pushing undo snapshot', e);
      }
    },

    undo() {
      if (!this.undoStack || this.undoStack.length === 0) {
        Alpine.store('app')?.toast?.('No hay más acciones para deshacer en la Tier List.', 'info');
        return;
      }
      const avatarMap = this._collectAvatarMap();
      const currentSnapshot = this._createLightweightSnapshot('Actual');
      this.redoStack.push(currentSnapshot);
      if (this.redoStack.length > this.maxUndoSteps) {
        this.redoStack.shift();
      }

      const prev = this.undoStack.pop();
      this._rehydrateSnapshotAvatars(prev.lists, prev.guestCharacters, avatarMap);
      this.lists = prev.lists;
      this.activeListId = prev.activeListId;
      this.guestCharacters = prev.guestCharacters;
      this.selectedCharacterIds = [];
      this.saveState();
      this.refreshIcons();
      Alpine.store('app')?.toast?.(`Deshecho: ${prev.actionName}`, 'info');
    },

    redo() {
      if (!this.redoStack || this.redoStack.length === 0) {
        Alpine.store('app')?.toast?.('No hay más acciones para rehacer en la Tier List.', 'info');
        return;
      }
      const avatarMap = this._collectAvatarMap();
      const currentSnapshot = this._createLightweightSnapshot('Actual');
      this.undoStack.push(currentSnapshot);

      const next = this.redoStack.pop();
      this._rehydrateSnapshotAvatars(next.lists, next.guestCharacters, avatarMap);
      this.lists = next.lists;
      this.activeListId = next.activeListId;
      this.guestCharacters = next.guestCharacters;
      this.selectedCharacterIds = [];
      this.saveState();
      this.refreshIcons();
      Alpine.store('app')?.toast?.(`Rehecho: ${next.actionName}`, 'info');
    },

    toggleHideEmptyTiers() {
      this.hideEmptyTiers = !this.hideEmptyTiers;
      ls.set('superficha_tierlist_hide_empty_tiers', String(this.hideEmptyTiers));
      Alpine.store('app')?.toast?.(
        this.hideEmptyTiers ? 'Rangos vacíos ocultados (Modo Compacto).' : 'Todos los rangos visibles.',
        'info'
      );
    },

    setPoolTab(tab) {
      this.poolTab = tab;
      this.poolBatchLimit = 80;
    },

    setPoolSortOrder(order) {
      this.poolSortOrder = order;
      this.poolBatchLimit = 80;
    },

    loadMorePool(amount = 80) {
      this.poolBatchLimit = (this.poolBatchLimit || 80) + amount;
    },

    loadAllPool() {
      this.poolBatchLimit = 999999;
    },

    startRenameList(id, currentTitle) {
      this.editingListId = id;
      this.editingListTitleInput = currentTitle || '';
    },

    saveRenameList(id) {
      const target = this.lists.find(l => l.id === id);
      const newTitle = (this.editingListTitleInput || '').trim();
      if (target) {
        this.pushUndoSnapshot(`Renombrar lista a "${newTitle || 'Sin Título'}"`);
        target.title = newTitle;
        target.updatedAt = Date.now();
        this.saveState();
        Alpine.store('app')?.toast?.(newTitle ? `Tier List renombrada a "${newTitle}".` : 'Nombre de Tier List actualizado.', 'success');
      }
      this.editingListId = null;
    },

    cancelRenameList() {
      this.editingListId = null;
    },

    openExportJsonModal(listId = null) {
      const target = this.lists.find(l => l.id === (listId || this.activeListId)) || this.currentList;
      if (!target) return;
      this.exportJsonTargetListId = target.id;
      this.exportJsonMode = 'current';
      this.showExportJsonModal = true;
      this.refreshIcons();
    },

    closeExportJsonModal() {
      this.showExportJsonModal = false;
      this.exportJsonTargetListId = null;
    },

    getExportJsonTargetStats() {
      const target = this.lists.find(l => l.id === (this.exportJsonTargetListId || this.activeListId)) || this.currentList;
      if (!target) {
        return { title: 'Tier List', tierCount: 0, rankedCount: 0, bankCount: 0, totalCount: 0 };
      }
      const tierCharIds = (target.tiers || [])
        .flatMap(t => (t.characterIds || []))
        .filter(id => id && !this.isOperatorItem(id));
      const rankedSet = new Set(tierCharIds);

      const poolIds = (Array.isArray(target.poolCharacterIds) ? target.poolCharacterIds : [])
        .filter(id => id && !this.isOperatorItem(id));
      const templateIds = (target.templateCharacters || [])
        .map(tc => tc && tc.id)
        .filter(Boolean);
      const guestIds = this.getManualGuestsForList(target).map(g => g.id);
      const registeredIds = target.includeRegistered !== false
        ? (Alpine.store('characters')?.list || []).map(c => c && c.id).filter(Boolean)
        : [];

      const allIds = new Set([...tierCharIds, ...poolIds, ...templateIds, ...guestIds, ...registeredIds]);
      const bankCount = [...allIds].filter(id => !rankedSet.has(id)).length;

      return {
        title: target.title || 'Sin título',
        tierCount: (target.tiers || []).length,
        rankedCount: rankedSet.size,
        bankCount,
        totalCount: allIds.size
      };
    },

    confirmExportJson() {
      const listId = this.exportJsonTargetListId || this.activeListId;
      const mode = this.exportJsonMode === 'bank' ? 'bank' : 'current';
      this.exportTierListAsJson(listId, { mode });
      this.closeExportJsonModal();
    },

    setToolboxPosition(pos) {
      const next = ['sticky', 'top', 'bottom'].includes(pos) ? pos : 'sticky';
      this.toolboxPosition = next;
      ls.set('superficha_tierlist_toolbox_pos', next);
      this.saveState();
      this.refreshIcons();
    },

    toggleToolboxPosition() {
      const order = ['sticky', 'top', 'bottom'];
      const idx = order.indexOf(this.toolboxPosition);
      const next = order[(idx + 1) % order.length];
      this.setToolboxPosition(next);
    },

    toggleToolboxCompactMode(val = null) {
      this.toolboxCompactMode = val !== null ? Boolean(val) : !this.toolboxCompactMode;
      ls.set('superficha_tierlist_toolbox_compact', this.toolboxCompactMode ? 'true' : 'false');
      this.refreshIcons();
    },

    // ── Métodos de Modo Zen / Vista Limpia ─────────────────────────────
    toggleZenMode(enable = null) {
      const nextState = enable !== null ? Boolean(enable) : !this.isZenMode;
      this.isZenMode = nextState;
      if (this.isZenMode) {
        this.boardQuickMenuCharId = null;
        this.selectedCharacterIds = [];
        this.isMultiSelectMode = false;
        Alpine.store('app')?.toast?.('Modo Zen activado. Presiona Esc o Z para salir.', 'info');
      }
      this.refreshIcons();
    },

    toggleZenShowPool() {
      this.zenShowPool = !this.zenShowPool;
      this.refreshIcons();
    },

    toggleNativeFullscreen() {
      try {
        if (!document.fullscreenElement) {
          if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
        } else {
          if (document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          }
        }
      } catch (e) {
        console.warn('[tierlist] Fullscreen API no disponible:', e);
      }
      this.refreshIcons();
    },

    get isDragging() {
      return Boolean(this.draggingCharId || this.draggingToolId);
    },

    get currentList() {
      const found = this.lists.find(l => l.id === this.activeListId);
      return found || this.lists[0] || null;
    },

    get characterModifiers() {
      if (!this.currentList) return {};
      if (!this.currentList.characterModifiers || typeof this.currentList.characterModifiers !== 'object') {
        this.currentList.characterModifiers = {};
      }
      return this.currentList.characterModifiers;
    },

    set characterModifiers(val) {
      if (this.currentList) {
        this.currentList.characterModifiers = val || {};
      }
    },

    get poolCharacterIds() {
      if (!this.currentList) return [];
      if (!Array.isArray(this.currentList.poolCharacterIds)) {
        this.currentList.poolCharacterIds = [];
      }
      return this.currentList.poolCharacterIds;
    },

    set poolCharacterIds(val) {
      if (this.currentList) {
        this.currentList.poolCharacterIds = Array.isArray(val) ? val : [];
      }
    },

    get tiers() {
      return this.currentList ? this.currentList.tiers : [];
    },

    set tiers(val) {
      if (this.currentList) {
        this.currentList.tiers = val;
      }
    },

    get title() {
      return this.currentList ? (this.currentList.title ?? '') : '';
    },

    set title(val) {
      if (this.currentList) {
        this.currentList.title = typeof val === 'string' ? val : '';
        this.currentList.updatedAt = Date.now();
      }
    },

    get subtitle() {
      return this.currentList && typeof this.currentList.subtitle === 'string'
        ? this.currentList.subtitle
        : '';
    },

    set subtitle(val) {
      if (this.currentList) {
        this.currentList.subtitle = typeof val === 'string' ? val.slice(0, 120) : '';
        this.currentList.updatedAt = Date.now();
      }
    },

    setSubtitle(val, refreshPreview = false) {
      this.subtitle = typeof val === 'string' ? val.replace(/[\r\n]+/g, ' ') : '';
      this.saveState();
      if (refreshPreview && this.showExportVisualModal) {
        if (this._subtitlePreviewDebounceTimer) {
          clearTimeout(this._subtitlePreviewDebounceTimer);
        }
        this._subtitlePreviewDebounceTimer = setTimeout(() => {
          if (this.showExportVisualModal && !this.exportVisualBusy) {
            this.refreshExportVisualPreview();
          }
        }, 280);
      }
    },

    get icon() {
      return this.currentList?.icon || 'trophy';
    },

    set icon(val) {
      if (this.currentList) {
        this.currentList.icon = val;
        this.currentList.updatedAt = Date.now();
      }
    },

    get customIconUrl() {
      return this.currentList?.customIconUrl || null;
    },

    set customIconUrl(val) {
      if (this.currentList) {
        this.currentList.customIconUrl = val;
        this.currentList.updatedAt = Date.now();
        this.saveState();
      }
    },

    get iconFit() {
      return this.currentList?.iconFit || 'contain';
    },

    set iconFit(val) {
      if (this.currentList) {
        this.currentList.iconFit = val === 'cover' ? 'cover' : 'contain';
        this.currentList.updatedAt = Date.now();
        this.saveState();
      }
    },

    get iconZoom() {
      return this.currentList?.iconZoom !== undefined ? this.currentList.iconZoom : 100;
    },

    set iconZoom(val) {
      if (this.currentList) {
        this.currentList.iconZoom = Number(val);
        this.saveState();
      }
    },

    get iconX() {
      return this.currentList?.iconX !== undefined ? this.currentList.iconX : 50;
    },

    set iconX(val) {
      if (this.currentList) {
        this.currentList.iconX = Number(val);
        this.saveState();
      }
    },

    get iconY() {
      return this.currentList?.iconY !== undefined ? this.currentList.iconY : 50;
    },

    set iconY(val) {
      if (this.currentList) {
        this.currentList.iconY = Number(val);
        this.saveState();
      }
    },

    getCustomIconStyle(list = null) {
      const l = list || this.currentList;
      if (l && l.customIconTransform) {
        return l.customIconTransform;
      }
      const zoom = ((l && l.iconZoom !== undefined ? Number(l.iconZoom) : (list ? 100 : this.iconZoom)) || 100) / 100;
      const x = (l && l.iconX !== undefined ? Number(l.iconX) : (list ? 50 : this.iconX)) ?? 50;
      const y = (l && l.iconY !== undefined ? Number(l.iconY) : (list ? 50 : this.iconY)) ?? 50;
      const fit = (l && l.iconFit) ? l.iconFit : (list ? 'cover' : (this.iconFit || 'cover'));
      return `object-fit: ${fit} !important; object-position: ${x}% ${y}%; transform: scale(${zoom}); transform-origin: ${x}% ${y}%;`;
    },

    get filteredIcons() {
      if (!this.iconSearchQuery || !this.iconSearchQuery.trim()) {
        return this.availableIcons;
      }
      const q = this.iconSearchQuery.trim().toLowerCase();
      return this.availableIcons.filter(ic => 
        ic.id.toLowerCase().includes(q) || 
        ic.label.toLowerCase().includes(q) ||
        (ic.category && ic.category.toLowerCase().includes(q))
      );
    },

    loadSavedState() {
      try {
        const parsed = ls.getJSON(STORAGE_KEY);
        if (parsed && typeof parsed === 'object' && !containsMediaBlobRefs(parsed)) {
          this._applyParsedState(parsed, false);
        }
      } catch (e) {
        console.warn('[tierlist] Error cargando estado previo desde localStorage:', e);
      }
    },

    async loadSavedStateFromIndexedDB() {
      try {
        if (!db || !db.meta) return;
        const entry = await db.meta.get(STORAGE_KEY);
        if (entry && entry.data && typeof entry.data === 'object') {
          const hydrated = JSON.parse(JSON.stringify(entry.data));
          await hydrateMediaBlobs(hydrated);
          this._applyParsedState(hydrated, true);
          this.refreshIcons();
        } else {
          // Migración inicial: si aún no existe en IndexedDB, respaldar el estado actual de localStorage
          const currentLs = ls.getJSON(STORAGE_KEY);
          if (currentLs && typeof currentLs === 'object') {
            const raw = window.Alpine?.raw ? window.Alpine.raw(currentLs) : currentLs;
            const serialized = JSON.parse(JSON.stringify(raw));
            const swaps = new Map();
            await dehydrateMediaBlobs(serialized, { collectSwaps: swaps });
            await db.meta.put({
              key: STORAGE_KEY,
              data: serialized,
              updatedAt: Date.now()
            });
            const hydrated = JSON.parse(JSON.stringify(serialized));
            await hydrateMediaBlobs(hydrated);
            this._applyParsedState(hydrated, true);
            this.refreshIcons();
          }
        }
      } catch (e) {
        console.warn('[tierlist] Error cargando estado desde IndexedDB:', e);
      }
    },

    _applyParsedState(parsed, fromIndexedDB = false) {
      if (!parsed || typeof parsed !== 'object') return;

      if (parsed.showRatingToolbox !== undefined) {
        this.showRatingToolbox = Boolean(parsed.showRatingToolbox);
      } else {
        const savedToolbox = ls.get('superficha_tierlist_show_rating_toolbox');
        if (savedToolbox !== null && savedToolbox !== undefined) {
          this.showRatingToolbox = savedToolbox === 'true' || savedToolbox === true;
        }
      }

      if (parsed.rowOpacity !== undefined) {
        this.rowOpacity = Math.max(0, Math.min(100, Number(parsed.rowOpacity)));
      }

      if (parsed.nameplateStyle && ['below', 'overlay', 'hidden'].includes(parsed.nameplateStyle)) {
        this.nameplateStyle = parsed.nameplateStyle;
      }

      if (parsed.operatorDisplayMode && ['symbol', 'card'].includes(parsed.operatorDisplayMode)) {
        this.operatorDisplayMode = parsed.operatorDisplayMode;
      }

      if (parsed.badgeDisplayStyle && ['minimal', 'pill', 'solid', 'framed'].includes(parsed.badgeDisplayStyle)) {
        this.badgeDisplayStyle = parsed.badgeDisplayStyle;
      }

      if (parsed.badgePosition && ['top-left', 'top-right', 'bottom-right'].includes(parsed.badgePosition)) {
        this.badgePosition = parsed.badgePosition;
      }

      if (parsed.badgePlacement && ['inside', 'edge', 'outside'].includes(parsed.badgePlacement)) {
        this.badgePlacement = parsed.badgePlacement;
      }

      if (parsed.toolboxPosition && ['sticky', 'top', 'bottom'].includes(parsed.toolboxPosition)) {
        this.toolboxPosition = parsed.toolboxPosition;
      }

      if (parsed.tokenSize !== undefined) {
        this.tokenSize = Math.max(48, Math.min(112, Number(parsed.tokenSize) || 72));
      } else {
        const savedSize = Number(ls.get('superficha_tierlist_token_size', 72));
        if (savedSize) this.tokenSize = Math.max(48, Math.min(112, savedSize));
      }

      if (parsed.tokenAspectRatio && ['square', 'landscape', 'portrait', 'wide', 'auto'].includes(parsed.tokenAspectRatio)) {
        this._defaultTokenAspectRatio = parsed.tokenAspectRatio;
      } else {
        const savedAspect = ls.get('superficha_tierlist_token_aspect');
        if (savedAspect && ['square', 'landscape', 'portrait', 'wide', 'auto'].includes(savedAspect)) {
          this._defaultTokenAspectRatio = savedAspect;
        }
      }

      if (parsed.tokenImageFit && ['cover', 'contain'].includes(parsed.tokenImageFit)) {
        this._defaultTokenImageFit = parsed.tokenImageFit;
      } else {
        const savedFit = ls.get('superficha_tierlist_token_fit');
        if (savedFit && ['cover', 'contain'].includes(savedFit)) {
          this._defaultTokenImageFit = savedFit;
        }
      }

      if (parsed.itemGap !== undefined) {
        this.itemGap = Math.max(0, Math.min(36, Number(parsed.itemGap) || 0));
      } else {
        const savedGap = Number(ls.get('superficha_tierlist_item_gap', 10));
        if (!isNaN(savedGap) && savedGap >= 0) this.itemGap = Math.max(0, Math.min(36, savedGap));
      }

      if (parsed.poolAlignment && ['left', 'center'].includes(parsed.poolAlignment)) {
        this.poolAlignment = parsed.poolAlignment;
      } else {
        const savedAlign = ls.get('superficha_tierlist_pool_alignment');
        if (savedAlign && ['left', 'center'].includes(savedAlign)) {
          this.poolAlignment = savedAlign;
        }
      }

      // Cargar personajes invitados manuales del usuario si fueron guardados
      if (Array.isArray(parsed.guestCharacters)) {
        if (fromIndexedDB || !this.guestCharacters || this.guestCharacters.length === 0) {
          this.guestCharacters = parsed.guestCharacters;
        } else {
          // Si venimos de localStorage, rellenar si no hay conflicto
          this.guestCharacters = parsed.guestCharacters;
        }
      }

      // Cargar herramientas y conectores personalizados del usuario
      if (Array.isArray(parsed.customRatingTools)) {
        this.customRatingTools = parsed.customRatingTools;
      }

      // Caso A: Formato Multi-Lista
      if (Array.isArray(parsed.lists) && parsed.lists.length > 0) {
        this.lists = parsed.lists.map(list => ({
          id: list.id || `list_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          title: typeof list.title === 'string' ? list.title : '',
          icon: list.icon || 'trophy',
          customIconUrl: list.customIconUrl || null,
          customIconTransform: typeof list.customIconTransform === 'string' ? list.customIconTransform : '',
          iconFit: list.iconFit || 'contain',
          iconZoom: list.iconZoom !== undefined ? Number(list.iconZoom) : 100,
          iconX: list.iconX !== undefined ? Number(list.iconX) : 50,
          iconY: list.iconY !== undefined ? Number(list.iconY) : 50,
          characterModifiers: (list.characterModifiers && typeof list.characterModifiers === 'object') ? list.characterModifiers : {},
          dividerLabels: (list.dividerLabels && typeof list.dividerLabels === 'object') ? list.dividerLabels : {},
          characterNotes: (list.characterNotes && typeof list.characterNotes === 'object') ? list.characterNotes : {},
          poolCharacterIds: Array.isArray(list.poolCharacterIds) ? list.poolCharacterIds : [],
          includeRegistered: list.includeRegistered !== false,
          includeGuests: list.includeGuests !== false,
          templateCharacters: Array.isArray(list.templateCharacters) ? list.templateCharacters : [],
          createdAt: list.createdAt || Date.now(),
          updatedAt: list.updatedAt || Date.now(),
          tiers: this._sanitizeTiers(list.tiers)
        }));
        if (parsed.activeListId && this.lists.some(l => l.id === parsed.activeListId)) {
          this.activeListId = parsed.activeListId;
        } else {
          this.activeListId = this.lists[0].id;
        }
      } 
      // Caso B: Migración de versión previa con una sola lista
      else if (Array.isArray(parsed.tiers) && parsed.tiers.length > 0) {
        this.lists = [
          {
            id: 'list_default',
            title: (typeof parsed.title === 'string' && parsed.title.trim()) ? parsed.title : 'Tier List de Operativos',
            icon: parsed.icon || 'trophy',
            customIconUrl: null,
            customIconTransform: '',
            iconFit: 'contain',
            iconZoom: 100,
            iconX: 50,
            iconY: 50,
            characterModifiers: (parsed.characterModifiers && typeof parsed.characterModifiers === 'object') ? parsed.characterModifiers : {},
            dividerLabels: (parsed.dividerLabels && typeof parsed.dividerLabels === 'object') ? parsed.dividerLabels : {},
            characterNotes: (parsed.characterNotes && typeof parsed.characterNotes === 'object') ? parsed.characterNotes : {},
            poolCharacterIds: Array.isArray(parsed.poolCharacterIds) ? parsed.poolCharacterIds : [],
            includeRegistered: true,
            includeGuests: true,
            templateCharacters: [],
            tiers: this._sanitizeTiers(parsed.tiers),
            createdAt: Date.now(),
            updatedAt: Date.now()
          }
        ];
        this.activeListId = 'list_default';
      }

      // Auto-migración Retroactiva
      const templateGuests = [];
      const manualGuests = [];
      let needsMigrationSave = false;

      (this.guestCharacters || []).forEach(g => {
        const isTemplate = g.isTemplate || (typeof g.id === 'string' && g.id.startsWith('guest_tm_')) || Boolean(g.listId);
        if (isTemplate) {
          templateGuests.push({
            ...g,
            isTemplate: true
          });
          needsMigrationSave = true;
        } else {
          manualGuests.push(g);
        }
      });

      if (needsMigrationSave) {
        templateGuests.forEach(tg => {
          let targetList = this.lists.find(l => l.id === tg.listId);
          if (!targetList) {
            targetList = this.lists.find(l => l.id.startsWith('list_tm_')) ||
                         this.lists.find(l => Array.isArray(l.templateCharacters) && l.templateCharacters.length > 0) ||
                         this.lists[0];
          }
          if (targetList) {
            if (!Array.isArray(targetList.templateCharacters)) {
              targetList.templateCharacters = [];
            }
            if (!targetList.templateCharacters.some(c => c.id === tg.id)) {
              targetList.templateCharacters.push(tg);
            }
          }
        });
        this.guestCharacters = manualGuests;
        if (fromIndexedDB) {
          this.saveState(true);
        }
      }

      this._cleanupOrphanModifiers();
    },

    _sanitizeTiers(rawTiers) {
      if (!Array.isArray(rawTiers) || rawTiers.length === 0) {
        return JSON.parse(JSON.stringify(DEFAULT_TIERS));
      }
      return rawTiers.map(t => {
        const color = t.color || '#3b82f6';
        const isGradient = t.colorType === 'gradient';
        const solid = t.solidColor || (!color.includes('gradient') ? color : '#ef4444');
        return {
          id: t.id || `tier_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          label: t.label || 'TIER',
          color: isGradient ? (color.includes('gradient') ? color : `linear-gradient(${t.gradientDir || 'to bottom'}, ${t.color1 || '#0b4f6c'}, ${t.color2 || '#00c9a7'})`) : solid,
          colorType: isGradient ? 'gradient' : 'solid',
          solidColor: solid,
          color1: t.color1 || '#0b4f6c',
          color2: t.color2 || '#00c9a7',
          gradientDir: t.gradientDir || 'to bottom',
          collapsed: Boolean(t.collapsed),
          characterIds: Array.isArray(t.characterIds) ? t.characterIds : []
        };
      });
    },

    _saveStateTimer: null,
    saveState(immediate = false) {
      if (immediate) {
        if (this._saveStateTimer) {
          clearTimeout(this._saveStateTimer);
          this._saveStateTimer = null;
        }
        this._doSaveState();
        return;
      }
      if (this._saveStateTimer) {
        clearTimeout(this._saveStateTimer);
      }
      this._saveStateTimer = setTimeout(() => {
        this._saveStateTimer = null;
        this._doSaveState();
      }, 350);
    },

    _cleanupOrphanModifiers() {
      if (!this.characterModifiers || typeof this.characterModifiers !== 'object') return;
      const assigned = new Set();
      this.tiers.forEach(t => {
        (t.characterIds || []).forEach(id => {
          if (!this.isOperatorItem(id)) assigned.add(id);
        });
      });
      Object.keys(this.characterModifiers).forEach(cid => {
        if (!assigned.has(cid)) {
          delete this.characterModifiers[cid];
        }
      });
    },

    async _doSaveState() {
      try {
        this._cleanupOrphanModifiers();
        const data = {
          activeListId: this.activeListId,
          showRatingToolbox: this.showRatingToolbox !== false,
          rowOpacity: this.rowOpacity !== undefined ? Number(this.rowOpacity) : 40,
          nameplateStyle: this.nameplateStyle || 'below',
          operatorDisplayMode: this.operatorDisplayMode || 'symbol',
          badgeDisplayStyle: this.badgeDisplayStyle || 'minimal',
          badgePosition: this.badgePosition || 'top-left',
          badgePlacement: this.badgePlacement || 'edge',
          toolboxPosition: this.toolboxPosition || 'bottom',
          tokenSize: this.tokenSize || 72,
          tokenAspectRatio: this.tokenAspectRatio,
          tokenImageFit: this.tokenImageFit,
          itemGap: this.itemGap !== undefined ? Number(this.itemGap) : 10,
          poolAlignment: this.poolAlignment || 'left',
          guestCharacters: Array.isArray(this.guestCharacters) ? this.guestCharacters : [],
          customRatingTools: Array.isArray(this.customRatingTools) ? this.customRatingTools : [],
          lists: (this.lists || []).map(l => ({
            id: l.id,
            title: typeof l.title === 'string' ? l.title : '',
            icon: l.icon || 'trophy',
            customIconUrl: l.customIconUrl || null,
            customIconTransform: typeof l.customIconTransform === 'string' ? l.customIconTransform : '',
            iconFit: l.iconFit || 'contain',
            iconZoom: l.iconZoom !== undefined ? Number(l.iconZoom) : 100,
            iconX: l.iconX !== undefined ? Number(l.iconX) : 50,
            iconY: l.iconY !== undefined ? Number(l.iconY) : 50,
            characterModifiers: (l.characterModifiers && typeof l.characterModifiers === 'object') ? l.characterModifiers : {},
            dividerLabels: (l.dividerLabels && typeof l.dividerLabels === 'object') ? l.dividerLabels : {},
            characterNotes: (l.characterNotes && typeof l.characterNotes === 'object') ? l.characterNotes : {},
            poolCharacterIds: Array.isArray(l.poolCharacterIds) ? l.poolCharacterIds : [],
            includeRegistered: l.includeRegistered !== false,
            includeGuests: l.includeGuests !== false,
            templateCharacters: Array.isArray(l.templateCharacters) ? l.templateCharacters : [],
            createdAt: l.createdAt || Date.now(),
            updatedAt: l.updatedAt || Date.now(),
            tiers: (l.tiers || []).map(t => ({
              id: t.id,
              label: t.label,
              color: t.color,
              colorType: t.colorType === 'gradient' ? 'gradient' : 'solid',
              solidColor: t.solidColor || (t.color && !t.color.includes('gradient') ? t.color : null),
              color1: t.color1,
              color2: t.color2,
              gradientDir: t.gradientDir || 'to bottom',
              collapsed: Boolean(t.collapsed),
              characterIds: Array.isArray(t.characterIds) ? t.characterIds : []
            }))
          }))
        };

        // Des-proxificar limpiamente para IndexedDB y externalizar imágenes/GIFs como Blobs binarios
        const raw = window.Alpine?.raw ? window.Alpine.raw(data) : data;
        const serialized = JSON.parse(JSON.stringify(raw));
        const swaps = new Map();
        await dehydrateMediaBlobs(serialized, { collectSwaps: swaps });

        // 1. Guardar en IndexedDB como fuente canónica persistente (soporta decenas de MBs, avatares y GIFs sin tope)
        try {
          if (db && db.meta) {
            await db.meta.put({
              key: STORAGE_KEY,
              data: serialized,
              updatedAt: Date.now()
            });
            if (swaps.size > 0) {
              applyObjectUrlSwapsInPlace(this.lists, swaps);
              applyObjectUrlSwapsInPlace(this.guestCharacters, swaps);
              applyObjectUrlSwapsInPlace(this.customTools, swaps);
              applyObjectUrlSwapsInPlace(this.customStamps, swaps);
            }
          }
        } catch (idbErr) {
          console.warn('[tierlist] Error guardando estado en IndexedDB:', idbErr);
        }

        // 2. Caché secundario en localStorage: solo si no contiene referencias idb-blob:// y pesa menos de 1.5MB.
        // Cuando las imágenes viven como Blobs binarios en IndexedDB, evitamos duplicar o exponer punteros sin hidratar.
        try {
          if (typeof localStorage !== 'undefined') {
            const hasBlobRefs = containsMediaBlobRefs(serialized);
            if (!hasBlobRefs) {
              const jsonStr = JSON.stringify(serialized);
              if (jsonStr.length < 1500000) {
                localStorage.setItem(STORAGE_KEY, jsonStr);
              } else if (localStorage.getItem(STORAGE_KEY)) {
                localStorage.removeItem(STORAGE_KEY);
              }
            } else if (localStorage.getItem(STORAGE_KEY)) {
              localStorage.removeItem(STORAGE_KEY);
            }
          }
        } catch (_) {
          try { localStorage.removeItem(STORAGE_KEY); } catch (__) {}
        }
      } catch (e) {
        console.warn('[tierlist] Error general en _doSaveState:', e);
      }
    },

    // ── Gestión de Múltiples Tier Lists ─────────────────────────────
    openListsModal() {
      this.newListForm = {
        title: '',
        icon: 'swords',
        templateId: 'classic',
        includeRegistered: true,
        includeGuests: false
      };
      this.showListsModal = true;
      this.refreshIcons();
    },

    closeListsModal() {
      this.showListsModal = false;
    },

    createTierList(titleParam = null, iconParam = null, templateIdParam = null) {
      const title = (titleParam || this.newListForm.title || '').trim() || `Tier List #${this.lists.length + 1}`;
      const icon = iconParam || this.newListForm.icon || 'trophy';
      const templateId = templateIdParam || this.newListForm?.templateId || 'classic';
      const id = `list_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      const newList = {
        id,
        title,
        icon,
        customIconUrl: null,
        customIconTransform: '',
        iconFit: 'contain',
        iconZoom: 100,
        iconX: 50,
        iconY: 50,
        tiers: buildTiersFromTemplate(templateId),
        characterModifiers: {},
        dividerLabels: {},
        characterNotes: {},
        poolCharacterIds: [],
        includeRegistered: this.newListForm?.includeRegistered !== false,
        includeGuests: this.newListForm?.includeGuests === true,
        templateCharacters: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      this.lists.push(newList);
      this.activeListId = id;
      this.poolBatchLimit = 80;
      this.poolTab = 'all';
      this.newListForm = { title: '', icon: 'trophy', templateId: 'classic', includeRegistered: true, includeGuests: false };
      this.saveState();
      this.showListsModal = false;
      Alpine.store('app')?.toast?.(`Tier List "${title}" creada con éxito.`, 'success');
      this.refreshIcons();
      return newList;
    },

    switchTierList(id) {
      const list = this.lists.find(l => l.id === id);
      if (!list) return;
      this.clearSelectedCharacters();
      this.activeListId = id;
      this.poolBatchLimit = 80;
      // Si la pestaña era 'template' pero la nueva lista no tiene personajes de plantilla, cambiar a 'all'
      if (this.poolTab === 'template' && (!list.templateCharacters || list.templateCharacters.length === 0)) {
        this.poolTab = 'all';
      }
      this.saveState();
      this.showListsModal = false;
      Alpine.store('app')?.toast?.(`Cargada: "${list.title || 'Sin Título'}".`, 'info');
      this.refreshIcons();
    },

    duplicateTierList(id) {
      const source = this.lists.find(l => l.id === id) || this.currentList;
      if (!source) return;
      const newId = `list_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      const copy = {
        id: newId,
        title: source.title ? `${source.title} (Copia)` : 'Copia de Tier List',
        icon: source.icon || 'trophy',
        customIconUrl: source.customIconUrl || null,
        customIconTransform: typeof source.customIconTransform === 'string' ? source.customIconTransform : '',
        iconFit: source.iconFit || 'contain',
        iconZoom: source.iconZoom ?? 100,
        iconX: source.iconX ?? 50,
        iconY: source.iconY ?? 50,
        characterModifiers: JSON.parse(JSON.stringify(source.characterModifiers || {})),
        dividerLabels: JSON.parse(JSON.stringify(source.dividerLabels || {})),
        characterNotes: JSON.parse(JSON.stringify(source.characterNotes || {})),
        poolCharacterIds: Array.isArray(source.poolCharacterIds) ? [...source.poolCharacterIds] : [],
        includeRegistered: source.includeRegistered !== false,
        includeGuests: source.includeGuests !== false,
        templateCharacters: JSON.parse(JSON.stringify(source.templateCharacters || [])),
        tiers: JSON.parse(JSON.stringify(source.tiers || DEFAULT_TIERS)).map(t => ({
          ...t,
          characterIds: Array.isArray(t.characterIds) ? [...t.characterIds] : []
        })),
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // Clonar invitados exclusivos de la lista origen para que la copia tenga sus propios invitados aislados
      const scopedSourceGuests = (this.guestCharacters || []).filter(g => g && g.scopedListId === source.id);
      if (scopedSourceGuests.length > 0) {
        const idRemap = new Map();
        const clonedGuests = scopedSourceGuests.map((g, idx) => {
          const clonedId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 6)}_${idx}`;
          idRemap.set(g.id, clonedId);
          return {
            ...JSON.parse(JSON.stringify(g)),
            id: clonedId,
            scopedListId: newId
          };
        });
        copy.tiers = copy.tiers.map(t => ({
          ...t,
          characterIds: (t.characterIds || []).map(cid => idRemap.get(cid) || cid)
        }));
        copy.poolCharacterIds = copy.poolCharacterIds.map(cid => idRemap.get(cid) || cid);
        const remappedModifiers = {};
        Object.entries(copy.characterModifiers || {}).forEach(([cid, mods]) => {
          remappedModifiers[idRemap.get(cid) || cid] = mods;
        });
        copy.characterModifiers = remappedModifiers;
        const remappedNotes = {};
        Object.entries(copy.characterNotes || {}).forEach(([cid, note]) => {
          remappedNotes[idRemap.get(cid) || cid] = note;
        });
        copy.characterNotes = remappedNotes;
        this.guestCharacters = [...(this.guestCharacters || []), ...clonedGuests];
      }

      this.lists.push(copy);
      this.activeListId = newId;
      this.saveState();
      Alpine.store('app')?.toast?.(`Copia creada: "${copy.title || 'Sin Título'}".`, 'success');
      this.refreshIcons();
    },

    deleteTierList(id) {
      if (this.lists.length <= 1) {
        Alpine.store('app')?.toast?.('No puedes eliminar la única Tier List disponible.', 'warning');
        return;
      }
      const target = this.lists.find(l => l.id === id);
      if (!target) return;

      this.openConfirm({
        title: '¿Eliminar Tier List?',
        message: `¿Estás seguro de que deseas eliminar «${target.title || 'esta lista'}»?`,
        submessage: 'Esta acción no se puede deshacer.',
        confirmText: 'Eliminar Lista',
        confirmType: 'danger',
        icon: 'trash-2',
        onConfirm: () => {
          this.lists = this.lists.filter(l => l.id !== id);
          this.guestCharacters = (this.guestCharacters || []).filter(g => g?.scopedListId !== id);
          if (this.activeListId === id) {
            this.activeListId = this.lists[0].id;
          }
          this.saveState();
          Alpine.store('app')?.toast?.(`Tier List «${target.title || 'Sin Título'}» eliminada.`, 'info');
          this.refreshIcons();
        }
      });
    },

    toggleCurrentIncludeRegistered() {
      if (!this.currentList) return;
      this.currentList.includeRegistered = this.currentList.includeRegistered === false ? true : false;
      this.saveState();
      Alpine.store('app')?.toast?.(
        this.currentList.includeRegistered ? 'Fichas registradas habilitadas en esta lista.' : 'Fichas registradas ocultadas de esta lista.',
        'info'
      );
    },

    toggleCurrentIncludeGuests() {
      if (!this.currentList) return;
      this.currentList.includeGuests = this.currentList.includeGuests === false ? true : false;
      this.saveState();
      Alpine.store('app')?.toast?.(
        this.currentList.includeGuests ? 'Mis invitados habilitados en esta lista.' : 'Mis invitados ocultados de esta lista.',
        'info'
      );
    },

    toggleListIncludeRegistered(listId) {
      const list = this.lists.find(l => l.id === listId);
      if (!list) return;
      list.includeRegistered = list.includeRegistered === false ? true : false;
      this.saveState();
    },

    toggleListIncludeGuests(listId) {
      const list = this.lists.find(l => l.id === listId);
      if (!list) return;
      list.includeGuests = list.includeGuests === false ? true : false;
      this.saveState();
    },

    // ── Resolución Unificada de Personajes (Ficha o Invitado) ────────
    resolveCharacter(id) {
      if (!id) return null;
      // 1. Fichas registradas del usuario
      const charStore = Alpine.store('characters');
      const reg = charStore?.list?.find(c => c.id === id);
      if (reg) return reg;

      // 2. Personajes de la plantilla importada exclusiva de la lista actual
      const templateChar = (this.currentTemplateCharacters || []).find(c => c.id === id);
      if (templateChar) return templateChar;

      // 3. Personajes invitados manuales propios del usuario
      const manualGuest = (this.guestCharacters || []).find(c => c.id === id);
      if (manualGuest) return manualGuest;

      // 4. Fallback: buscar en plantillas de otras listas por si se está duplicando o visualizando
      for (const list of this.lists) {
        if (Array.isArray(list.templateCharacters)) {
          const found = list.templateCharacters.find(c => c.id === id);
          if (found) return found;
        }
      }
      return null;
    },

    getGuestById(id) {
      if (!id) return null;
      // 1. Plantilla de lista actual
      const tm = (this.currentTemplateCharacters || []).find(c => c.id === id);
      if (tm) return tm;

      // 2. Invitados manuales
      const g = (this.guestCharacters || []).find(c => c.id === id);
      if (g) return g;

      // 3. Fallback en otras listas
      for (const list of this.lists) {
        if (Array.isArray(list.templateCharacters)) {
          const found = list.templateCharacters.find(c => c.id === id);
          if (found) return found;
        }
      }
      return null;
    },

    // ── Estilo y Borde de Tokens de Personajes (Marco del Sistema y Badges) ────
    isTokenFrameEnabled(char) {
      if (!char) return true;
      const settings = Alpine.store('settings');
      if (!settings) return true;
      if (char.isTemplate) {
        return settings.tierlistShowFrameTemplate !== false;
      }
      if (char.isGuest) {
        return settings.tierlistShowFrameGuest !== false;
      }
      return settings.tierlistShowFrameRegistered !== false;
    },

    getTokenAvatarBoxRadius(char) {
      if (!char) return 12;
      const settings = Alpine.store('settings');
      if (!settings) return 12;
      if (char.isTemplate) {
        return settings.tierlistBorderRadiusTemplate !== undefined ? settings.tierlistBorderRadiusTemplate : 12;
      }
      if (char.isGuest) {
        return settings.tierlistBorderRadiusGuest !== undefined ? settings.tierlistBorderRadiusGuest : 12;
      }
      return settings.tierlistBorderRadiusRegistered !== undefined ? settings.tierlistBorderRadiusRegistered : 12;
    },

    getTokenAvatarBoxClass(char) {
      if (!char) return 'border-2';
      const hasFrame = this.isTokenFrameEnabled(char);
      if (!hasFrame) {
        return 'border-0';
      }
      if (char.basics?.avatarFrame?.url) {
        return 'border-2 border-black/60';
      }
      return 'border-2';
    },

    getTokenAvatarBoxStyle(char) {
      if (!char) return '';
      const radius = this.getTokenAvatarBoxRadius(char);
      const isSquare = this.tokenAspectRatio === 'square';
      const radiusStyle = (isSquare || radius === 0 || radius >= 50)
        ? `border-radius: ${radius}%;`
        : `border-radius: ${Math.max(2, Math.round((radius / 50) * ((this.tokenSize || 72) / 2)))}px;`;

      if (!this.isTokenFrameEnabled(char)) {
        return `border: none !important; box-shadow: none !important; ${radiusStyle}`;
      }
      if (char.basics?.avatarFrame?.url) {
        return radiusStyle;
      }
      const settings = Alpine.store('settings');
      const charStore = Alpine.store('characters');
      const app = Alpine.store('app');
      const accent = (charStore && typeof charStore.getCharAccentColor === 'function')
        ? charStore.getCharAccentColor(char)
        : (settings?.accentColor || '#00f0ff');
      const glow = app?.hexToRgba ? app.hexToRgba(accent, 0.35) : 'rgba(0,240,255,0.35)';

      // 1. Personajes de Plantilla (Importados de TierMaker)
      if (char.isTemplate) {
        if (settings?.hideTemplateBadge) {
          return `border-color: ${accent}; box-shadow: 0 0 10px ${glow}; ${radiusStyle}`;
        }
        return `border-color: #f59e0b; box-shadow: 0 0 12px rgba(245, 158, 11, 0.4); ${radiusStyle}`;
      }

      // 2. Personajes Invitados Manuales (Sin Ficha)
      if (char.isGuest) {
        if (settings?.hideGuestBadge) {
          return `border-color: ${accent}; box-shadow: 0 0 10px ${glow}; ${radiusStyle}`;
        }
        return `border-color: #a855f7; box-shadow: 0 0 12px rgba(168, 85, 247, 0.4); ${radiusStyle}`;
      }

      // 3. Personajes Registrados con Ficha
      return `border-color: ${accent}; box-shadow: 0 0 10px ${glow}; ${radiusStyle}`;
    },

    shouldShowTemplateBadge(char) {
      if (!char || !char.isTemplate) return false;
      const settings = Alpine.store('settings');
      return !settings?.hideTemplateBadge;
    },

    shouldShowGuestBadge(char) {
      if (!char || !char.isGuest || char.isTemplate) return false;
      const settings = Alpine.store('settings');
      return !settings?.hideGuestBadge;
    },

    // ── Getters reactivos (proporción y ajuste universales para todas las Tier Lists) ───
    get tokenAspectRatio() {
      const val = this._defaultTokenAspectRatio || 'auto';
      return ['square', 'landscape', 'portrait', 'wide', 'auto'].includes(val) ? val : 'auto';
    },

    get tokenImageFit() {
      const val = this._defaultTokenImageFit || 'cover';
      return val === 'contain' ? 'contain' : 'cover';
    },

    get tokenAspectRatioLabel() {
      const map = {
        square: '1:1 Cuadrado',
        landscape: '4:3 Horizontal',
        portrait: '3:4 Vertical',
        wide: '16:9 Panorámico',
        auto: 'Auto (Original)'
      };
      return map[this.tokenAspectRatio] || 'Auto (Original)';
    },

    hasTokenImage(char) {
      if (!char) return false;
      return Boolean(char.basics?.useIconForPfp
        ? (char.basics?.iconDataUrl || char.basics?.avatarDataUrl)
        : (char.basics?.avatarDataUrl || char.basics?.iconDataUrl));
    },

    captureImageRatio(char, imgEl) {
      if (!char || !char.id || !imgEl) return;
      // Si el personaje ya tiene una proporción de recorte explícita (ej. GIF recortado), respetarla
      if (char.basics?.imageRatio && Number(char.basics.imageRatio) > 0) return;
      const nw = imgEl.naturalWidth || 0;
      const nh = imgEl.naturalHeight || 0;
      if (nw <= 0 || nh <= 0) return;
      const ratio = Number((nw / nh).toFixed(4));
      if (this.imageRatioCache?.[char.id] !== ratio) {
        this.imageRatioCache = { ...(this.imageRatioCache || {}), [char.id]: ratio };
      }
    },

    captureGuestPreviewRatio(imgEl) {
      if (!imgEl || (this.guestForm?.imageRatio && Number(this.guestForm.imageRatio) > 0)) return;
      const nw = imgEl.naturalWidth || 0;
      const nh = imgEl.naturalHeight || 0;
      if (nw <= 0 || nh <= 0) return;
      this.guestForm.imageRatio = Number((nw / nh).toFixed(4));
    },

    getCharacterAspectRatio(char) {
      if (!char) return null;
      const explicit = Number(char.basics?.imageRatio);
      if (Number.isFinite(explicit) && explicit > 0) return explicit;
      const cached = Number(this.imageRatioCache?.[char.id]);
      if (Number.isFinite(cached) && cached > 0) return cached;
      return null;
    },

    getTokenDimensions(sizeOverride = null, char = null) {
      const base = sizeOverride || this.tokenSize || 72;
      const ratio = this.tokenAspectRatio;
      if (ratio === 'landscape') return { width: Math.round((base * 4) / 3), height: base, isAuto: false };
      if (ratio === 'wide') return { width: Math.round((base * 16) / 9), height: base, isAuto: false };
      if (ratio === 'portrait') return { width: base, height: Math.round((base * 4) / 3), isAuto: false };
      if (ratio === 'auto') {
        if (char && !this.hasTokenImage(char)) {
          return { width: base, height: base, isAuto: false };
        }
        const charRatio = char ? this.getCharacterAspectRatio(char) : null;
        if (charRatio) {
          const clamped = Math.max(0.5, Math.min(2.4, charRatio));
          return {
            width: Math.round(base * clamped),
            height: base,
            isAuto: false,
            resolvedAuto: true
          };
        }
        return {
          width: null,
          height: base,
          minWidth: Math.round(base * 0.55),
          maxWidth: Math.round(base * 2.4),
          isAuto: true
        };
      }
      return { width: base, height: base, isAuto: false };
    },

    getTokenWrapperStyle(char = null) {
      const dims = this.getTokenDimensions(null, char);
      if (dims.isAuto) {
        return `height: ${dims.height}px; width: auto; min-width: ${dims.minWidth}px; max-width: ${dims.maxWidth}px;`;
      }
      return `width: ${dims.width}px; height: ${dims.height}px;`;
    },

    getTokenAvatarBoxSizeClass(char = null) {
      const dims = this.getTokenDimensions(null, char);
      if (dims.isAuto) {
        return 'h-full w-auto';
      }
      return 'w-full h-full';
    },

    getTokenImageClass(char = null) {
      if (this.tokenAspectRatio === 'auto') {
        const hasKnownRatio = Boolean(char && this.getCharacterAspectRatio(char));
        if (hasKnownRatio) {
          return 'w-full h-full object-cover pointer-events-none rounded-[inherit]';
        }
        return 'h-full w-auto block object-contain pointer-events-none rounded-[inherit]';
      }
      const fit = this.tokenImageFit === 'contain' ? 'object-contain' : 'object-cover';
      return `w-full h-full ${fit} pointer-events-none rounded-[inherit]`;
    },

    getTokenImageStyle(char) {
      const transform = char?.basics?.useIconForPfp
        ? (char.basics?.iconTransform || char.basics?.avatarTransform || '')
        : (char?.basics?.avatarTransform || char?.basics?.iconTransform || '');
      const base = 'pointer-events: none !important; -webkit-user-drag: none; user-select: none;';
      const dims = this.getTokenDimensions(null, char);
      const autoLimit = dims.isAuto
        ? ` max-width: ${Math.round((this.tokenSize || 72) * 2.4)}px;`
        : '';
      return `${base}${autoLimit}${transform ? ' ' + transform : ''}`;
    },

    getTokenNameplateBelowStyle(char = null) {
      const dims = this.getTokenDimensions(null, char);
      if (dims.isAuto) {
        return `max-width: ${Math.round(dims.height * 1.65)}px; min-width: ${Math.round(dims.height * 0.8)}px;`;
      }
      return `max-width: ${dims.width + 6}px; width: ${dims.width + 6}px;`;
    },

    getTokenPreviewBoxStyle() {
      const ratio = this.tokenAspectRatio;
      const hasPreview = Boolean(this.guestForm?.pfpPreview || this.guestForm?.pfpUrl);
      const customRatio = Number(this.guestForm?.imageRatio);
      if (ratio === 'landscape') return 'width: 112px; height: 84px;';
      if (ratio === 'wide') return 'width: 144px; height: 81px;';
      if (ratio === 'portrait') return 'width: 72px; height: 96px;';
      if (ratio === 'auto') {
        if (hasPreview && Number.isFinite(customRatio) && customRatio > 0) {
          const clamped = Math.max(0.5, Math.min(2.4, customRatio));
          return `width: ${Math.round(84 * clamped)}px; height: 84px;`;
        }
        return hasPreview
          ? 'height: 84px; width: auto; min-width: 64px; max-width: 192px;'
          : 'width: 84px; height: 84px;';
      }
      return 'width: 84px; height: 84px;';
    },

    getTokenPreviewImageClass() {
      if (this.tokenAspectRatio === 'auto') {
        const customRatio = Number(this.guestForm?.imageRatio);
        if (Number.isFinite(customRatio) && customRatio > 0) {
          return 'w-full h-full object-cover pointer-events-none rounded-[inherit]';
        }
        return 'h-full w-auto block object-contain pointer-events-none rounded-[inherit]';
      }
      const fit = this.tokenImageFit === 'contain' ? 'object-contain' : 'object-cover';
      return `w-full h-full ${fit} pointer-events-none rounded-[inherit]`;
    },

    get tokenSizeLabel() {
      const s = this.tokenSize || 72;
      if (s <= 56) return `Chico (${s}px)`;
      if (s <= 76) return `Medio (${s}px)`;
      if (s <= 92) return `Grande (${s}px)`;
      return `Extra (${s}px)`;
    },

    get itemGapLabel() {
      const g = this.itemGap !== undefined ? this.itemGap : 10;
      if (g === 0) return 'Junto (0px)';
      if (g <= 4) return `Mínimo (${g}px)`;
      if (g <= 8) return `Compacto (${g}px)`;
      if (g <= 12) return `Normal (${g}px)`;
      if (g <= 18) return `Medio (${g}px)`;
      if (g <= 26) return `Espacioso (${g}px)`;
      return `Amplio (${g}px)`;
    },

    get currentTemplateCharacters() {
      return (this.currentList && Array.isArray(this.currentList.templateCharacters)) ? this.currentList.templateCharacters : [];
    },

    getManualGuestsForList(list = null) {
      const targetList = list || this.currentList;
      const targetListId = targetList?.id || null;
      const includeGlobalGuests = targetList?.includeGuests !== false;
      return (Array.isArray(this.guestCharacters) ? this.guestCharacters : []).filter(g => {
        if (!g) return false;
        if (g.scopedListId) {
          return Boolean(targetListId && g.scopedListId === targetListId);
        }
        return includeGlobalGuests;
      });
    },

    get currentManualGuestCharacters() {
      return this.getManualGuestsForList(this.currentList);
    },

    get templateUnassignedCount() {
      const templateList = this.currentTemplateCharacters;
      if (templateList.length === 0) return 0;
      const assignedIds = new Set();
      this.tiers.forEach(t => (t.characterIds || []).forEach(id => {
        if (!this.isOperatorItem(id)) assignedIds.add(id);
      }));
      return templateList.filter(c => !assignedIds.has(c.id)).length;
    },

    get manualGuestUnassignedCount() {
      const guestList = this.currentManualGuestCharacters;
      if (guestList.length === 0) return 0;
      const assignedIds = new Set();
      this.tiers.forEach(t => (t.characterIds || []).forEach(id => {
        if (!this.isOperatorItem(id)) assignedIds.add(id);
      }));
      return guestList.filter(c => !assignedIds.has(c.id)).length;
    },

    get guestUnassignedCount() {
      return this.manualGuestUnassignedCount;
    },

    get registeredUnassignedCount() {
      if (this.currentList?.includeRegistered === false) return 0;
      const charStore = Alpine.store('characters');
      const regList = (charStore && Array.isArray(charStore.list)) ? charStore.list : [];
      const assignedIds = new Set();
      this.tiers.forEach(t => (t.characterIds || []).forEach(id => {
        if (!this.isOperatorItem(id)) assignedIds.add(id);
      }));
      return regList.filter(c => !assignedIds.has(c.id)).length;
    },

    get totalUnassignedCount() {
      const charStore = Alpine.store('characters');
      const showRegistered = this.currentList?.includeRegistered !== false;

      const regList = (showRegistered && charStore && Array.isArray(charStore.list)) ? charStore.list : [];
      const guestList = this.currentManualGuestCharacters;
      const templateList = Array.isArray(this.currentTemplateCharacters) ? this.currentTemplateCharacters : [];

      const assignedIds = new Set();
      this.tiers.forEach(t => (t.characterIds || []).forEach(id => {
        if (!this.isOperatorItem(id)) assignedIds.add(id);
      }));
      return [...templateList, ...regList, ...guestList].filter(c => !assignedIds.has(c.id)).length;
    },

    get unassignedCharacters() {
      const charStore = Alpine.store('characters');
      const showRegistered = this.currentList?.includeRegistered !== false;

      const regList = (showRegistered && charStore && Array.isArray(charStore.list)) ? charStore.list : [];
      const guestList = this.currentManualGuestCharacters;
      const templateList = Array.isArray(this.currentTemplateCharacters) ? this.currentTemplateCharacters : [];

      const assignedIds = new Set();
      this.tiers.forEach(t => {
        (t.characterIds || []).forEach(id => {
          if (!this.isOperatorItem(id)) assignedIds.add(id);
        });
      });

      let pool = [];
      if (this.poolTab === 'template') {
        pool = templateList.filter(c => !assignedIds.has(c.id));
      } else if (this.poolTab === 'sheets') {
        pool = regList.filter(c => !assignedIds.has(c.id));
      } else if (this.poolTab === 'guests') {
        pool = guestList.filter(c => !assignedIds.has(c.id));
      } else {
        // En 'all': mostrar personajes de plantilla de esta lista primero, luego fichas registradas, luego invitados manuales
        pool = [...templateList, ...regList, ...guestList].filter(c => !assignedIds.has(c.id));
      }

      if (this.poolFolderFilter && this.poolFolderFilter !== 'all') {
        if (this.poolFolderFilter === 'unassigned') {
          pool = pool.filter(c => !c.folderId);
        } else {
          pool = pool.filter(c => c.folderId === this.poolFolderFilter);
        }
      }

      if (this.searchQuery && this.searchQuery.trim()) {
        const q = this.searchQuery.trim().toLowerCase();
        pool = pool.filter(c => (c.name || '').toLowerCase().includes(q));
      }

      if (this.poolSortOrder === 'default' && Array.isArray(this.poolCharacterIds) && this.poolCharacterIds.length > 0) {
        const orderMap = new Map();
        this.poolCharacterIds.forEach((id, idx) => orderMap.set(id, idx));
        pool.sort((a, b) => {
          const indexA = orderMap.has(a.id) ? orderMap.get(a.id) : 999999;
          const indexB = orderMap.has(b.id) ? orderMap.get(b.id) : 999999;
          return indexA - indexB;
        });
      } else if (this.poolSortOrder === 'name-asc') {
        pool.sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));
      } else if (this.poolSortOrder === 'name-desc') {
        pool.sort((a, b) => (b.name || '').localeCompare(a.name || '', undefined, { sensitivity: 'base' }));
      } else if (this.poolSortOrder === 'type') {
        const typeWeight = (c) => c.isTemplate ? 1 : (c.isGuest ? 2 : 0);
        pool.sort((a, b) => typeWeight(a) - typeWeight(b) || (a.name || '').localeCompare(b.name || ''));
      }

      return pool;
    },

    get visibleUnassignedCharacters() {
      const all = this.unassignedCharacters || [];
      if (this.searchQuery && this.searchQuery.trim()) {
        return all;
      }
      return all.slice(0, this.poolBatchLimit || 80);
    },

    get assignedCount() {
      let count = 0;
      this.tiers.forEach(t => {
        count += (t.characterIds || []).filter(id => !this.isOperatorItem(id)).length;
      });
      return count;
    },

    get selectedCharacters() {
      if (!Array.isArray(this.selectedCharacterIds) || this.selectedCharacterIds.length === 0) return [];
      return this.selectedCharacterIds.map(id => this.resolveCharacter(id)).filter(Boolean);
    },

    get selectedDisplayItems() {
      if (!Array.isArray(this.selectedCharacterIds) || this.selectedCharacterIds.length === 0) return [];
      return this.selectedCharacterIds.map(id => {
        if (this.isOperatorItem(id)) {
          const op = this.getOperatorInfo(id);
          return {
            id,
            name: op?.name || 'Operador',
            isOperator: true,
            symbol: op?.symbol || '?',
            color: op?.color || '#00f0ff',
            bg: op?.bg || 'rgba(0, 240, 255, 0.15)'
          };
        }
        const char = this.resolveCharacter(id);
        if (!char) return null;
        return {
          id: char.id,
          name: char.name || 'Operativo',
          isOperator: false,
          char
        };
      }).filter(Boolean);
    },

    get selectedCount() {
      return this.selectedCharacterIds.length;
    },

    get selectedManualGuestIds() {
      if (!Array.isArray(this.selectedCharacterIds) || this.selectedCharacterIds.length === 0) return [];
      const guestIdSet = new Set((this.guestCharacters || []).map(g => g && g.id).filter(Boolean));
      return this.selectedCharacterIds.filter(id => guestIdSet.has(id));
    },

    get selectedManualGuestCount() {
      return this.selectedManualGuestIds.length;
    },

    get selectedManualGuestScopeSummary() {
      const ids = this.selectedManualGuestIds;
      if (ids.length === 0) return null;
      const idSet = new Set(ids);
      const selectedGuests = (this.guestCharacters || []).filter(g => g && idSet.has(g.id));
      if (selectedGuests.length === 0) return null;
      const currentId = this.currentList?.id || this.activeListId || null;
      const allScopedHere = selectedGuests.every(g => Boolean(currentId && g.scopedListId === currentId));
      if (allScopedHere) return 'list';
      const allGlobal = selectedGuests.every(g => !g.scopedListId);
      if (allGlobal) return 'global';
      return 'mixed';
    },

    setSelectedGuestsScope(scope = 'list') {
      const ids = this.selectedManualGuestIds;
      if (ids.length === 0) return 0;
      const normalizedScope = scope === 'global' ? 'global' : 'list';
      const targetListId = this.currentList?.id || this.activeListId || null;
      if (normalizedScope === 'list' && !targetListId) return 0;

      this.pushUndoSnapshot(
        normalizedScope === 'list'
          ? 'Fijar invitados solo a esta lista'
          : 'Compartir invitados en todas las listas'
      );

      const idSet = new Set(ids);
      let updatedCount = 0;
      this.guestCharacters = (this.guestCharacters || []).map(g => {
        if (!g || !idSet.has(g.id)) return g;
        updatedCount += 1;
        if (normalizedScope === 'list') {
          return { ...g, scopedListId: targetListId };
        }
        const clone = { ...g };
        delete clone.scopedListId;
        return clone;
      });

      if (normalizedScope === 'global' && this.currentList && this.currentList.includeGuests === false) {
        this.currentList.includeGuests = true;
      }

      this.saveState(true);
      this.refreshIcons();
      const listTitle = this.currentList?.title || 'esta Tier List';
      Alpine.store('app')?.toast?.(
        normalizedScope === 'list'
          ? `${updatedCount} ${updatedCount === 1 ? 'invitado fijado' : 'invitados fijados'} solo para «${listTitle}».`
          : `${updatedCount} ${updatedCount === 1 ? 'invitado compartido' : 'invitados compartidos'} en todas las Tier Lists.`,
        'success'
      );
      return updatedCount;
    },

    get selectedCountLabel() {
      const count = this.selectedCount;
      const opCount = (this.selectedCharacterIds || []).filter(id => this.isOperatorItem(id)).length;
      if (opCount === count) {
        return count === 1 ? 'Operador' : 'Operadores';
      }
      if (opCount > 0) {
        return count === 1 ? 'Elemento' : 'Elementos';
      }
      return count === 1 ? 'Operativo' : 'Operativos';
    },

    getTierCharacters(tierId) {
      const tier = this.tiers.find(t => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return [];
      return tier.characterIds
        .filter(id => !this.isOperatorItem(id))
        .map(id => this.resolveCharacter(id))
        .filter(Boolean);
    },

    // ── Estilo de Nombres (Debajo / Superpuesto / Oculto) ───────────
    setNameplateStyle(style) {
      if (['below', 'overlay', 'hidden'].includes(style)) {
        this.nameplateStyle = style;
        this.saveState();
      }
    },

    // ── Estilo de Operadores en Fila (Solo Símbolo vs Bloque Completo) ─
    setOperatorDisplayMode(mode) {
      if (['symbol', 'card'].includes(mode)) {
        this.operatorDisplayMode = mode;
        try {
          ls.set('superficha_tierlist_op_display_mode', mode);
        } catch (e) {}
        this.saveState();
        this.refreshIcons();
        Alpine.store('app')?.toast?.(
          mode === 'symbol'
            ? 'Operadores en modo «Solo Símbolo» (sin caja ni nombre).'
            : 'Operadores en modo «Bloque y Nombre» (tarjeta completa).',
          'info'
        );
      }
    },

    toggleOperatorDisplayMode() {
      this.setOperatorDisplayMode((this.operatorDisplayMode || 'symbol') === 'symbol' ? 'card' : 'symbol');
    },

    // ── Estilo y Posición Visual de Insignias sobre Personajes ─────────
    setBadgeDisplayStyle(style) {
      if (!['minimal', 'pill', 'solid', 'framed'].includes(style)) return;
      this.badgeDisplayStyle = style;
      try { ls.set('superficha_tierlist_badge_style', style); } catch (_) {}
      this.saveState();
    },

    setBadgePosition(pos) {
      if (!['top-left', 'top-right', 'bottom-right'].includes(pos)) return;
      this.badgePosition = pos;
      try { ls.set('superficha_tierlist_badge_pos', pos); } catch (_) {}
      this.saveState();
    },

    setBadgePlacement(placement) {
      if (!['inside', 'edge', 'outside'].includes(placement)) return;
      this.badgePlacement = placement;
      try { ls.set('superficha_tierlist_badge_placement', placement); } catch (_) {}
      this.saveState();
    },

    getBadgeContainerClass() {
      const style = this.badgeDisplayStyle || 'minimal';
      const pos = this.badgePosition || 'top-left';
      const placement = this.badgePlacement || 'edge';
      return `is-style-${style} is-pos-${pos} is-place-${placement}`;
    },

    getBadgeInlineStyle(mod) {
      const color = mod?.color || '#C8AA6E';
      const sym = String(mod?.symbol || '?');
      const style = this.badgeDisplayStyle || 'minimal';
      const fontSize = sym.length <= 2
        ? (style === 'minimal' ? '13px' : '10.5px')
        : (sym.length <= 4 ? (style === 'minimal' ? '10.5px' : '9px') : (sym.length <= 6 ? '8px' : '7px'));
      const letterSpacing = sym.length >= 5 ? '-0.04em' : '0.01em';

      if (style === 'minimal') {
        return `color: ${color}; font-size: ${fontSize}; letter-spacing: ${letterSpacing};`;
      }
      if (style === 'pill') {
        return `color: ${color}; border-color: ${this._hexToRgba ? this._hexToRgba(color, 0.45) : color}; font-size: ${fontSize}; letter-spacing: ${letterSpacing};`;
      }
      if (style === 'solid') {
        const lum = typeof this._getColorLuminance === 'function' ? this._getColorLuminance(color) : 0.4;
        const textColor = lum > 0.42 ? '#0b0e14' : '#ffffff';
        return `background-color: ${color}; color: ${textColor}; font-size: ${fontSize}; letter-spacing: ${letterSpacing};`;
      }
      // 'framed' (refinado y compacto)
      return `color: ${color}; border-color: ${color}; font-size: ${fontSize}; letter-spacing: ${letterSpacing};`;
    },

    setTokenSize(size) {
      const num = Math.max(48, Math.min(112, parseInt(size, 10) || 72));
      this.tokenSize = num;
      try {
        ls.set('superficha_tierlist_token_size', num);
      } catch (e) {}
      this.saveState();
    },

    setTokenAspectRatio(ratio) {
      const valid = ['square', 'landscape', 'portrait', 'wide', 'auto'];
      const next = valid.includes(ratio) ? ratio : 'auto';
      this._defaultTokenAspectRatio = next;
      try {
        ls.set('superficha_tierlist_token_aspect', next);
      } catch (e) {}
      this.saveState();
      this.refreshIcons();
    },

    setTokenImageFit(fit) {
      const next = fit === 'contain' ? 'contain' : 'cover';
      this._defaultTokenImageFit = next;
      try {
        ls.set('superficha_tierlist_token_fit', next);
      } catch (e) {}
      this.saveState();
    },

    setItemGap(gap) {
      const num = Math.max(0, Math.min(36, parseInt(gap, 10) || 0));
      this.itemGap = num;
      try {
        ls.set('superficha_tierlist_item_gap', num);
      } catch (e) {}
      this.saveState();
    },

    setPoolAlignment(align) {
      const val = align === 'center' ? 'center' : 'left';
      this.poolAlignment = val;
      try {
        ls.set('superficha_tierlist_pool_alignment', val);
      } catch (e) {}
      this.saveState();
      Alpine.store('app')?.toast?.(`Alineación del banco: ${val === 'center' ? 'Centrado (balanceado)' : 'Izquierda (estándar)'}`, 'info');
    },

    resetAppearanceDefaults() {
      this.setTokenSize(72);
      this.setTokenAspectRatio('auto');
      this.setTokenImageFit('cover');
      this.setItemGap(10);
      this.setPoolAlignment('left');
      this.nameplateStyle = 'below';
      this.rowOpacity = 40;
      this.setBadgeDisplayStyle('minimal');
      this.setBadgePosition('top-left');
      this.setBadgePlacement('edge');
      this.saveState();
      this.refreshIcons();
      Alpine.store('app')?.toast?.('Apariencia restablecida: 72px / Auto / 10px.', 'success');
    },

    cycleNameplateStyle() {
      const order = ['below', 'overlay', 'hidden'];
      const nextIdx = (order.indexOf(this.nameplateStyle || 'below') + 1) % order.length;
      this.nameplateStyle = order[nextIdx];
      this.saveState();
      const labels = {
        below: 'Debajo (Marcos y banners 100% libres)',
        overlay: 'Superpuesto en el avatar',
        hidden: 'Oculto (Solo avatares)'
      };
      Alpine.store('app')?.toast?.(`Estilo de nombres: ${labels[this.nameplateStyle]}`, 'info');
    },

    togglePoolPosition() {
      this.poolPosition = this.poolPosition === 'top' ? 'bottom' : 'top';
      ls.set('superficha_tierlist_pool_pos', this.poolPosition);
      Alpine.store('app')?.toast?.(
        this.poolPosition === 'top' ? 'Banco de operativos posicionado arriba del tablero.' : 'Banco de operativos posicionado abajo del tablero.',
        'info'
      );
    },

    togglePoolDocked() {
      this.isPoolDocked = !this.isPoolDocked;
      ls.set('superficha_tierlist_pool_docked', String(this.isPoolDocked));
      this.refreshIcons();
      Alpine.store('app')?.toast?.(
        this.isPoolDocked
          ? 'Banco anclado con scroll interno: tablero y reserva visibles a la vez.'
          : 'Banco expandido en vista completa.',
        'info'
      );
    },

    setActiveTargetTier(tierId) {
      if (this.activeTargetTierId === tierId) {
        this.activeTargetTierId = null;
        Alpine.store('app')?.toast?.('Modo Destino Rápido desactivado.', 'info');
      } else {
        this.activeTargetTierId = tierId;
        const tier = this.tiers.find(t => t.id === tierId);
        Alpine.store('app')?.toast?.(`Destino activo: Rango «${tier?.label || ''}». Haz clic en cualquier personaje del banco para clasificarlo.`, 'success');
      }
      this.refreshIcons();
    },

    clearActiveTargetTier() {
      this.activeTargetTierId = null;
      this.refreshIcons();
    },

    sortTierItemsAlphabetical(tierId) {
      const tier = this.tiers.find(t => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds) || tier.characterIds.length <= 1) return;

      this.pushUndoSnapshot(`Ordenar Rango ${tier.label || ''} (A-Z)`);

      const items = tier.characterIds.map(rawId => {
        if (this.isOperatorItem(rawId)) {
          return { rawId, isOp: true, name: '' };
        }
        const char = this.resolveCharacter(rawId);
        return { rawId, isOp: false, name: (char?.name || '').toLowerCase() };
      });

      const charsOnly = items.filter(it => !it.isOp).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      const opsOnly = items.filter(it => it.isOp);

      tier.characterIds = [...charsOnly.map(it => it.rawId), ...opsOnly.map(it => it.rawId)];

      this.saveState();
      Alpine.store('app')?.toast?.(`Rango «${tier.label || ''}» ordenado alfabéticamente (A ➔ Z).`, 'success');
      this.refreshIcons();
    },

    handleEscape() {
      // Si hay algún modal abierto de la tier list, no intervenir aquí
      if (this.showAddGuestModal || this.showListsModal || this.showIconPickerModal || this.showTierEditorModal || this.showTierMakerModal || this.showBatchGuestsModal || this.confirmDialog?.isOpen || this.dividerTitleModal?.isOpen) {
        return false;
      }

      // 0. Si el menú rápido de intercambio de operador está abierto, cerrarlo primero
      if (this.operatorSwapMenu?.isOpen) {
        this.closeOperatorSwapMenu();
        return true;
      }

      // 1. Si hay operativos seleccionados, deseleccionarlos de inmediato
      if (this.selectedCharacterIds && this.selectedCharacterIds.length > 0) {
        this.clearSelectedCharacters();
        return true;
      }

      // 2. Si hay herramienta de calificación en mano, deseleccionarla
      if (this.selectedToolId) {
        this.clearSelectedTool();
        return true;
      }

      // 3. Si hay un tier fijado como destino rápido, cancelarlo
      if (this.activeTargetTierId) {
        this.clearActiveTargetTier();
        return true;
      }

      // 4. Si el menú contextual de un operativo está abierto, cerrarlo
      if (this.boardQuickMenuCharId) {
        this.closeBoardQuickMenu();
        return true;
      }

      // 5. Si hay búsqueda en el banco, limpiarla
      if (this.searchQuery) {
        this.searchQuery = '';
        return true;
      }

      // 6. Si está en Modo Zen, salir del Modo Zen
      if (this.isZenMode) {
        this.toggleZenMode(false);
        return true;
      }

      return false;
    },

    handleGlobalKeydown(event) {
      if (Alpine.store('app')?.activeView !== 'tierlist') return;

      // Ignore if typing inside any input, textarea or contenteditable
      const target = event.target;
      if (target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)) {
        return;
      }

      // Escape key: deselección inteligente contextual sin expulsar jamás al dashboard
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.handleEscape();
        return;
      }

      // Key Z: Alternar Modo Zen / Vista Limpia (sin modificadores Ctrl/Meta/Alt)
      if ((event.key === 'z' || event.key === 'Z') && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        this.toggleZenMode();
        return;
      }

      // ── Atajos de Colapso / Despliegue de Tiers (Alt + C, Shift + C, Ctrl + Alt + C o tecla C) ──
      // 1. Colapsar / Expandir TODOS los tiers: Ctrl + Alt + C o Ctrl + Shift + C
      if ((event.ctrlKey || event.metaKey) && (event.altKey || event.shiftKey) && (event.key === 'c' || event.key === 'C')) {
        event.preventDefault();
        this.toggleCollapseAllTiers();
        return;
      }

      // 2. Colapsar / Expandir el tier bajo el puntero o interactuado: Alt + C o Shift + C
      if ((event.altKey || event.shiftKey) && (event.key === 'c' || event.key === 'C') && !event.ctrlKey && !event.metaKey) {
        const targetTierId = this.hoveredTierId || this.lastInteractedTierId || this.activeTargetTierId;
        if (targetTierId) {
          event.preventDefault();
          this.toggleTierCollapse(targetTierId);
          return;
        }
      }

      // 3. Tecla 'C' directa cuando el puntero está sobre un tier y NO hay personajes seleccionados
      if ((event.key === 'c' || event.key === 'C') && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
        if (this.hoveredTierId && this.selectedCharacterIds.length === 0 && !this.hoveredCharId) {
          event.preventDefault();
          this.toggleTierCollapse(this.hoveredTierId);
          return;
        }
      }

      // Determine target character(s)
      const hasMulti = this.selectedCharacterIds.length > 0;
      const targetCharId = this.hoveredCharId || this.lastSelectedCharId;

      // ── WASD y Flechas: Desplazamiento y Navegación 2D en el Banco de Operativos ───
      const keyLower = event.key.toLowerCase();
      const isNavKey = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(keyLower);
      if (isNavKey && !event.ctrlKey && !event.metaKey) {
        const pool = this.visibleUnassignedCharacters || [];
        const isPoolTarget = this.lastSelectedContext === 'pool'
          || (targetCharId && (this.unassignedCharacters || []).some(c => c.id === targetCharId))
          || (!targetCharId && pool.length > 0);

        if (isPoolTarget && pool.length > 0) {
          event.preventDefault();
          const dirMap = {
            w: 'up', arrowup: 'up',
            s: 'down', arrowdown: 'down',
            a: 'left', arrowleft: 'left',
            d: 'right', arrowright: 'right'
          };
          this.navigatePoolSelection(dirMap[keyLower], event.shiftKey, event.altKey);
          return;
        }
      }

      // Enter o Espacio para asignación rápida si hay Target Tier activo en el banco
      if ((event.key === 'Enter' || event.key === ' ') && this.activeTargetTierId && !event.ctrlKey && !event.metaKey) {
        const pool = this.visibleUnassignedCharacters || [];
        const isPoolTarget = this.lastSelectedContext === 'pool'
          || (targetCharId && (this.unassignedCharacters || []).some(c => c.id === targetCharId));
        if (isPoolTarget && (targetCharId || pool[0])) {
          event.preventDefault();
          const cId = targetCharId || pool[0].id;
          if (hasMulti) {
            this.assignSelectedCharacters(this.activeTargetTierId);
          } else {
            this.assignCharacter(cId, this.activeTargetTierId);
          }
          return;
        }
      }

      if (!hasMulti && !targetCharId) return;

      // ── Atajos directos de Herramientas sobre personaje en tablero (sin modificadores) ──
      if (Alpine.store('settings')?.enableTierlistToolbox && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const boardTargets = hasMulti
          ? this.selectedCharacterIds.filter((id) => this.isCharacterInTier(id) && !this.isOperatorItem(id))
          : (targetCharId && this.isCharacterInTier(targetCharId) && !this.isOperatorItem(targetCharId) ? [targetCharId] : []);

        if (boardTargets.length > 0) {
          if (event.key === '+') {
            event.preventDefault();
            this.toggleModifierForMultiple(boardTargets, 'sub_plus', true);
            this.recordRecentTool('sub_plus');
            return;
          }
          if (event.key === '-') {
            event.preventDefault();
            this.toggleModifierForMultiple(boardTargets, 'sub_minus', true);
            this.recordRecentTool('sub_minus');
            return;
          }
          if (event.key === '>' || event.key === '=') {
            const opId = event.key === '>' ? 'op_gt' : 'op_eq';
            event.preventDefault();
            if (boardTargets.length >= 2 && this.getSelectedCharactersTierInfo()) {
              this.interleaveOperatorBetweenSelected(opId);
            } else {
              const cid = boardTargets[0];
              for (const t of this.tiers) {
                const idx = (t.characterIds || []).indexOf(cid);
                if (idx !== -1) {
                  this.insertOperatorInTier(t.id, opId, idx + 1, true);
                  this.recordRecentTool(opId);
                  break;
                }
              }
            }
            return;
          }
        }
      }

      // 1. Key 0, Backspace, Delete: Unassign (return to pool)
      if (event.key === '0' || event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        if (hasMulti) {
          this.unassignSelectedCharacters();
        } else {
          this.unassignCharacter(targetCharId);
        }
        return;
      }

      // 2. Number keys 1-9: map to tiers in order
      const num = parseInt(event.key, 10);
      if (!isNaN(num) && num >= 1 && num <= 9) {
        const tierIndex = num - 1;
        if (tierIndex < this.tiers.length) {
          event.preventDefault();
          const targetTier = this.tiers[tierIndex];
          if (hasMulti) {
            this.assignSelectedCharacters(targetTier.id);
          } else {
            this.assignCharacter(targetCharId, targetTier.id);
          }
          return;
        }
      }

      // 3. Letter keys matching tier labels (e.g. S, A, B, C, D, E, F)
      const keyUpper = event.key.toUpperCase();
      if (keyUpper.length === 1 && keyUpper >= 'A' && keyUpper <= 'Z') {
        const matchedTier = this.tiers.find(t => (t.label || '').trim().toUpperCase() === keyUpper);
        if (matchedTier) {
          event.preventDefault();
          if (hasMulti) {
            this.assignSelectedCharacters(matchedTier.id);
          } else {
            this.assignCharacter(targetCharId, matchedTier.id);
          }
          return;
        }
      }
    },

      },
    createTierlistVisualExportMethods(Alpine),
    createTierlistIconAndModifiersMethods(Alpine),
    createTierlistGuestsAndImportMethods(Alpine),
    createTierlistSelectionAndNavMethods(Alpine),
    createTierlistDragAndPointerMethods(Alpine)
  ));
}
