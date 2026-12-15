/**
 * @file src/ui/views/customStudio.ts
 * Estudio de Sección Personalizada estilo Tally / Word:
 * - Biblioteca lateral izquierda de bloques (1 clic o arrastrar con línea guía exacta arriba/abajo)
 * - Lienzo libre tipo documento sin cajas ni barras de comandos (escribe donde quieras + `/` con autocompletado)
 * - Limpieza global garantizada del estado de arrastre (sin líneas atascadas ni saltos al fondo)
 */

import { renderStudioBlockTemplates } from './customStudioBlocks';

function renderSidebarBlockRow(): string {
  return `
    <button type="button"
      draggable="true"
      @dragstart="draggingCatalogBlockId = blk.id; draggedIdx = null; dragOverIdx = null; dragOverPos = null; canvasDropActive = false; $event.dataTransfer.effectAllowed = 'copy'; $event.dataTransfer.setData('text/plain', blk.id);"
      @dragend="resetDragState()"
      @click="insertFromSidebar(blk.id)"
      :title="blk.desc"
      class="group/sbitem w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors cursor-pointer hover:bg-white/[0.06] active:scale-[0.99]">
      <span class="w-5 h-5 flex items-center justify-center shrink-0 transition-colors opacity-75 group-hover/sbitem:opacity-100"
        style="color: var(--wiki-text-muted, #94a3b8);"
        x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + blk.icon + '&quot; class=&quot;w-4 h-4&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
      <div class="min-w-0 flex-1">
        <div class="text-xs font-medium truncate flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
          <span class="truncate" x-text="blk.label"></span>
          <span x-show="blk.group === 'rpg'" class="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-white/10 opacity-70 shrink-0">RPG</span>
        </div>
        <div class="text-[10.5px] truncate opacity-75" style="color: var(--wiki-text-muted, #94a3b8);" x-text="blk.desc"></div>
      </div>
      <span class="opacity-0 group-hover/sbitem:opacity-60 text-[10px] font-mono shrink-0" style="color: var(--wiki-accent, #C8AA6E);">+</span>
    </button>
  `;
}

export function renderCustomSectionStudio(): string {
  const blockRowHtml = renderSidebarBlockRow();

  return `<!-- ==============================================================
     ESTUDIO DE SECCIÓN ESTILO TALLY (PANTALLA COMPLETA)
     ============================================================== -->
<div id="custom-section-studio"
  x-show="$store.characters.studioOpen"
  x-cloak
  x-transition:enter="transition ease-out duration-200"
  x-transition:enter-start="opacity-0 translate-y-2"
  x-transition:enter-end="opacity-100 translate-y-0"
  x-transition:leave="transition ease-in duration-150"
  x-transition:leave-start="opacity-100 translate-y-0"
  x-transition:leave-end="opacity-0 translate-y-2"
  x-data="{
    sidebarOpen: typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
    sidebarQuery: '',
    sidebarInsertAfter: null,
    sidebarShowRpg: false,
    draggingCatalogBlockId: null,
    canvasDropActive: false,
    freeText: '',
    slashOpen: false,
    slashQuery: '',
    slashInsertAfter: null,
    slashReplaceIdx: null,
    slashActiveIdx: 0,
    showRpgBlocks: false,
    draggedIdx: null,
    dragOverIdx: null,
    dragOverPos: null,
    dragOverFullRow: false,
    dragRowLineTop: 0,
    dragArmedIdx: null,
    isDraggingStudioImg: null,
    resizingIdx: null,
    resizeStartX: 0,
    resizeStartWidthPx: 0,
    resizeGridWidthPx: 0,
    resizeUndoPushed: false,
    widthMenuIdx: null,
    get studioTab() { return $store.characters.getStudioTab(); },
    get studioFields() { return $store.characters.getStudioFields(); },
    get accentColor() { return this.studioTab?.accentColor || 'var(--wiki-accent, #C8AA6E)'; },
    get sidebarSearchResults() {
      const q = (this.sidebarQuery || '').trim();
      if (!q) return [];
      return $store.characters.getStudioCatalog(q, true);
    },
    get filteredBlocks() {
      const q = (this.slashQuery || '').replace(/^\\/+/, '').trim();
      if (q) return $store.characters.getStudioCatalog(q, true);
      return $store.characters.getStudioCoreBlocks();
    },
    get visiblePaletteBlocks() {
      const q = (this.slashQuery || '').replace(/^\\/+/, '').trim();
      if (q) return this.filteredBlocks;
      return this.showRpgBlocks
        ? [...$store.characters.getStudioCoreBlocks(), ...$store.characters.getStudioRpgBlocks()]
        : $store.characters.getStudioCoreBlocks();
    },
    resetDragState() {
      this.draggedIdx = null;
      this.draggingCatalogBlockId = null;
      this.dragOverIdx = null;
      this.dragOverPos = null;
      this.dragOverFullRow = false;
      this.dragRowLineTop = 0;
      this.dragArmedIdx = null;
      this.canvasDropActive = false;
    },
    startBlockResize(fIndex, event, blockEl) {
      const gridEl = document.getElementById('studio-blocks-grid');
      if (!gridEl || !blockEl) return;
      this.widthMenuIdx = null;
      this.resizingIdx = fIndex;
      this.resizeUndoPushed = false;
      this.resizeStartX = event.clientX;
      this.resizeStartWidthPx = blockEl.getBoundingClientRect().width;
      this.resizeGridWidthPx = gridEl.getBoundingClientRect().width || 720;
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
    },
    handleBlockResizeMove(event) {
      if (this.resizingIdx === null) return;
      const deltaX = event.clientX - this.resizeStartX;
      const targetRatio = (this.resizeStartWidthPx + deltaX) / Math.max(240, this.resizeGridWidthPx);
      const nextWidth = $store.characters.ratioToStudioWidth(targetRatio);
      const curField = this.studioFields[this.resizingIdx];
      if (curField && (curField.width || 'full') !== nextWidth) {
        if (!this.resizeUndoPushed) {
          $store.characters.pushStudioUndoSnapshot('Cambiar proporción del bloque');
          this.resizeUndoPushed = true;
        }
        $store.characters.setStudioFieldWidth(this.resizingIdx, nextWidth, true);
      }
    },
    endBlockResize() {
      if (this.resizingIdx === null) return;
      this.resizingIdx = null;
      this.resizeUndoPushed = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    },
    isDraggedItemFullWidth() {
      if (this.draggingCatalogBlockId) {
        return $store.characters.isStudioCatalogBlockFullWidth(this.draggingCatalogBlockId);
      }
      if (this.draggedIdx !== null) {
        return $store.characters.getStudioFieldCols(this.studioFields[this.draggedIdx]) >= 12;
      }
      return false;
    },
    handleBlockDragOver(fIndex, el, event) {
      if (this.draggedIdx === null && !this.draggingCatalogBlockId) return;
      this.canvasDropActive = false;

      // Si el cursor sigue sobre el propio bloque arrastrado, no mostrar guía ni moverlo
      if (this.draggedIdx !== null && this.draggedIdx === fIndex) {
        this.dragOverIdx = null;
        this.dragOverPos = null;
        this.dragOverFullRow = false;
        return;
      }

      const rect = el.getBoundingClientRect();
      const pos = event.clientY < (rect.top + rect.height / 2) ? 'before' : 'after';

      let effectiveIdx = fIndex;
      let useFullRow = false;
      let lineTop = 0;

      // Si el bloque arrastrado es de ancho completo (ej. Separador, Encabezado, 100%),
      // encajarlo al inicio/final de toda la fila visual para no partir en dos los bloques lado a lado
      if (this.isDraggedItemFullWidth()) {
        const gridEl = document.getElementById('studio-blocks-grid');
        const items = gridEl ? Array.from(gridEl.querySelectorAll(':scope > .studio-bento-item')) : [];
        if (gridEl && items[fIndex]) {
          const gridRect = gridEl.getBoundingClientRect();
          const targetTop = rect.top;
          let rowStart = fIndex;
          let rowEnd = fIndex;
          let rowMinTop = rect.top;
          let rowMaxBottom = rect.bottom;

          for (let i = fIndex - 1; i >= 0; i--) {
            const r = items[i].getBoundingClientRect();
            if (Math.abs(r.top - targetTop) < 28) {
              rowStart = i;
              rowMinTop = Math.min(rowMinTop, r.top);
              rowMaxBottom = Math.max(rowMaxBottom, r.bottom);
            } else {
              break;
            }
          }
          for (let i = fIndex + 1; i < items.length; i++) {
            const r = items[i].getBoundingClientRect();
            if (Math.abs(r.top - targetTop) < 28) {
              rowEnd = i;
              rowMinTop = Math.min(rowMinTop, r.top);
              rowMaxBottom = Math.max(rowMaxBottom, r.bottom);
            } else {
              break;
            }
          }

          effectiveIdx = pos === 'before' ? rowStart : rowEnd;
          useFullRow = true;
          lineTop = pos === 'before'
            ? Math.max(-8, rowMinTop - gridRect.top - 8)
            : Math.max(0, rowMaxBottom - gridRect.top - 8);
        }
      }

      // Evitar posiciones no-op (donde el bloque quedaría en el mismo sitio)
      if (this.draggedIdx !== null) {
        const rawInsertIdx = pos === 'before' ? effectiveIdx : effectiveIdx + 1;
        const destIdx = rawInsertIdx > this.draggedIdx ? rawInsertIdx - 1 : rawInsertIdx;
        if (destIdx === this.draggedIdx) {
          this.dragOverIdx = null;
          this.dragOverPos = null;
          this.dragOverFullRow = false;
          return;
        }
      }

      this.dragOverIdx = effectiveIdx;
      this.dragOverPos = pos;
      this.dragOverFullRow = useFullRow;
      this.dragRowLineTop = lineTop;
    },
    handleBlockDrop(fIndex) {
      const targetIdx = this.dragOverIdx !== null ? this.dragOverIdx : fIndex;
      const pos = this.dragOverPos;
      const fromIdx = this.draggedIdx;
      const catalogId = this.draggingCatalogBlockId;
      this.resetDragState();

      if (!pos) return;
      if (catalogId) {
        this.insertCatalogAt(catalogId, pos === 'before' ? targetIdx - 1 : targetIdx);
      } else if (fromIdx !== null && fromIdx !== targetIdx) {
        $store.characters.moveStudioFieldRelative(fromIdx, targetIdx, pos);
      }
    },
    handleBottomDropOver() {
      if (!this.draggingCatalogBlockId && this.draggedIdx === null) return;
      this.dragOverIdx = null;
      this.dragOverPos = null;
      // Solo activar zona final si viene de la barra lateral o si el bloque no es ya el último
      if (this.draggingCatalogBlockId || (this.draggedIdx !== null && this.draggedIdx < this.studioFields.length - 1)) {
        this.canvasDropActive = true;
      } else {
        this.canvasDropActive = false;
      }
    },
    handleBottomDrop() {
      const catalogId = this.draggingCatalogBlockId;
      const fromIdx = this.draggedIdx;
      const wasActive = this.canvasDropActive;
      this.resetDragState();

      if (!wasActive) return;
      if (catalogId) {
        this.insertCatalogAt(catalogId, null);
      } else if (fromIdx !== null && this.studioFields.length > 0 && fromIdx < this.studioFields.length - 1) {
        $store.characters.moveStudioFieldRelative(fromIdx, this.studioFields.length - 1, 'after');
      }
    },
    focusInsertedField(newId) {
      if (!newId) return;
      this.$nextTick(() => {
        window.lucide?.createIcons?.({ root: $el });
        const focusEl = $el.querySelector('[data-studio-focus=&quot;' + newId + '&quot;]');
        if (focusEl && typeof focusEl.focus === 'function') {
          focusEl.focus();
          focusEl.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
        }
      });
    },
    resizeFreeInput() {
      const ta = this.$refs.freeWriteInput;
      if (!ta) return;
      ta.style.height = 'auto';
      ta.style.height = Math.max(26, ta.scrollHeight) + 'px';
    },
    focusFreeWrite() {
      this.$nextTick(() => {
        this.$refs.freeWriteInput?.focus();
      });
    },
    commitFreeText(keepFocus = false) {
      const raw = (this.freeText || '').replace(/\\n+$/, '');
      if (!raw.trim() || raw.trim().startsWith('/')) return;
      $store.characters.insertStudioFreeText(raw, null);
      this.freeText = '';
      this.closeSlash();
      this.$nextTick(() => {
        this.resizeFreeInput();
        if (keepFocus) this.$refs.freeWriteInput?.focus();
      });
    },
    handleFreeInput(e) {
      this.resizeFreeInput();
      const val = e.target.value || '';
      if (val.startsWith('/')) {
        this.slashInsertAfter = null;
        this.slashReplaceIdx = null;
        this.slashQuery = val;
        this.slashActiveIdx = 0;
        if (!this.slashOpen) {
          this.slashOpen = true;
          this.$nextTick(() => window.lucide?.createIcons?.({ root: $el }));
        }
      } else if (this.slashOpen && this.slashReplaceIdx === null) {
        this.closeSlash();
      }
    },
    handleFreeKeydown(e) {
      if (this.slashOpen && this.slashReplaceIdx === null) {
        this.handleSlashKeydown(e);
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if ((this.freeText || '').trim()) {
          this.commitFreeText(true);
        }
      }
    },
    removeEmptyTextBlock(idx) {
      const fields = this.studioFields;
      const prevField = idx > 0 ? fields[idx - 1] : null;
      $store.characters.removeStudioFieldSilent(idx);
      this.closeSlash();
      this.$nextTick(() => {
        if (prevField) {
          this.focusInsertedField(prevField.id);
        } else {
          this.focusFreeWrite();
        }
      });
    },
    openSidebarForBlock(afterIndex = null) {
      this.commitFreeText(false);
      this.sidebarInsertAfter = afterIndex;
      this.sidebarOpen = true;
      this.closeSlash();
      this.$nextTick(() => {
        window.lucide?.createIcons?.({ root: $el });
        this.$refs.sidebarSearchInput?.focus();
      });
    },
    insertFromSidebar(blockId) {
      this.commitFreeText(false);
      const targetIdx = this.sidebarInsertAfter;
      const newId = $store.characters.insertStudioField(blockId, targetIdx);
      this.sidebarInsertAfter = null;
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        this.sidebarOpen = false;
      }
      this.focusInsertedField(newId);
    },
    insertCatalogAt(blockId, afterIndex = null) {
      if (!blockId) return;
      this.commitFreeText(false);
      const newId = $store.characters.insertStudioField(blockId, afterIndex);
      this.resetDragState();
      this.sidebarInsertAfter = null;
      this.focusInsertedField(newId);
    },
    openSlash(afterIndex = null, initialQuery = '', replaceMode = false) {
      this.slashInsertAfter = afterIndex;
      this.slashReplaceIdx = replaceMode ? afterIndex : null;
      this.slashQuery = initialQuery;
      this.slashActiveIdx = 0;
      this.slashOpen = true;
      this.$nextTick(() => {
        window.lucide?.createIcons?.({ root: $el });
      });
    },
    closeSlash() {
      this.slashOpen = false;
      this.slashQuery = '';
      this.slashReplaceIdx = null;
      this.slashActiveIdx = 0;
    },
    pickBlock(blockId) {
      let newId = null;
      if (this.slashReplaceIdx !== null) {
        newId = $store.characters.replaceStudioField(this.slashReplaceIdx, blockId);
      } else {
        newId = $store.characters.insertStudioField(blockId, this.slashInsertAfter);
      }
      if ((this.freeText || '').startsWith('/')) {
        this.freeText = '';
        this.$nextTick(() => this.resizeFreeInput());
      }
      this.closeSlash();
      this.focusInsertedField(newId);
    },
    handleSlashKeydown(e) {
      const list = this.visiblePaletteBlocks;
      if (e.key === 'Escape') {
        e.preventDefault();
        if ((this.freeText || '').startsWith('/')) this.freeText = '';
        this.closeSlash();
        return;
      }
      if (!list.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.slashActiveIdx = (this.slashActiveIdx + 1) % list.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.slashActiveIdx = (this.slashActiveIdx - 1 + list.length) % list.length;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = list[this.slashActiveIdx] || list[0];
        if (chosen) this.pickBlock(chosen.id || chosen.type);
      }
    },
    handleGlobalSlashShortcut(e) {
      if (!$store.characters.studioOpen || $store.app.showCropper || $store.characters.customTabModalOpen) return;
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      this.freeText = '/';
      this.openSlash(null, '/', false);
      this.$nextTick(() => {
        this.resizeFreeInput();
        const ta = this.$refs.freeWriteInput;
        if (ta) {
          ta.focus();
          ta.setSelectionRange?.(1, 1);
        }
      });
    },
    closeStudioCleanly() {
      this.resetDragState();
      this.commitFreeText(false);
      this.closeSlash();
      $store.characters.closeSectionStudio();
    }
  }"
  @keydown.window="handleGlobalSlashShortcut($event)"
  @keydown.escape.window="if ($store.characters.studioOpen && !$store.app.showCropper && !$store.characters.customTabModalOpen) { resetDragState(); endBlockResize(); widthMenuIdx = null; if (slashOpen) { if ((freeText || '').startsWith('/')) freeText = ''; closeSlash(); } else { closeStudioCleanly(); } }"
  @dragend.window="resetDragState()"
  @drop.window="resetDragState()"
  @blur.window="resetDragState(); endBlockResize();"
  @mousemove.window="if (resizingIdx !== null) handleBlockResizeMove($event)"
  @mouseup.window="dragArmedIdx = null; endBlockResize(); if (draggedIdx !== null || draggingCatalogBlockId || canvasDropActive || dragOverIdx !== null) resetDragState();"
  class="fixed inset-0 z-[99990] flex flex-col overflow-hidden"
  style="background-color: var(--wiki-bg-outer, #16171d); color: var(--wiki-text-main, #f1f5f9);"
  role="dialog" aria-modal="true" aria-label="Estudio de sección personalizada">

  <template x-if="$store.characters.studioOpen && studioTab">
    <div class="flex flex-col w-full h-full" x-init="$nextTick(() => { window.lucide?.createIcons?.({ root: $el }); if (studioFields.length === 0) $refs.freeWriteInput?.focus(); })">

      <!-- BARRA SUPERIOR MINIMALISTA (ESTILO TALLY) -->
      <header
        @dragover.prevent="dragOverIdx = null; dragOverPos = null; canvasDropActive = false;"
        @drop.prevent="resetDragState()"
        class="shrink-0 h-14 px-2.5 sm:px-6 border-b flex items-center justify-between gap-1.5 sm:gap-3 backdrop-blur-md z-40"
        style="background: color-mix(in srgb, var(--wiki-bg-canvas, #1c1d24) 92%, transparent); border-color: var(--wiki-border, rgba(255,255,255,0.08));">

        <div class="flex items-center gap-2.5 min-w-0">
          <button type="button" @click="closeStudioCleanly()"
            class="souls-btn !py-1.5 !px-3 text-xs shrink-0">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
            <span class="hidden sm:inline">Volver a la ficha</span>
          </button>

          <button type="button"
            @click="sidebarOpen = !sidebarOpen; if (sidebarOpen) { $nextTick(() => window.lucide?.createIcons?.({ root: $el })); }"
            class="souls-btn !py-1.5 !px-3 text-xs shrink-0 transition-colors"
            :style="sidebarOpen ? 'border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-accent, #C8AA6E); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, transparent);' : ''"
            title="Mostrar u ocultar la biblioteca lateral de bloques">
            <i data-lucide="panel-left" class="w-3.5 h-3.5"></i>
            <span>Bloques</span>
          </button>

          <div class="hidden md:flex items-center gap-1.5 text-xs min-w-0 pl-1" style="color: var(--wiki-text-muted, #94a3b8);">
            <span class="truncate max-w-[150px]" x-text="$store.characters.active?.basics?.fullName || 'Ficha'"></span>
            <span class="opacity-40">/</span>
            <span class="font-medium truncate max-w-[190px]" style="color: var(--wiki-text-main, #f1f5f9);" x-text="studioTab.label || 'Nueva Sección'"></span>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <div class="inline-flex items-center gap-1 mr-1">
            <button type="button"
              data-studio-undo="true"
              @click="$store.characters.undo(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
              :disabled="!($store.characters.undoStack?.length > 0)"
              class="souls-btn !py-1.5 !px-2 text-xs disabled:opacity-35 disabled:pointer-events-none"
              title="Deshacer (Ctrl+Z)">
              <i data-lucide="undo-2" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button"
              data-studio-redo="true"
              @click="$store.characters.redo(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
              :disabled="!($store.characters.redoStack?.length > 0)"
              class="souls-btn !py-1.5 !px-2 text-xs disabled:opacity-35 disabled:pointer-events-none"
              title="Rehacer (Ctrl+Y)">
              <i data-lucide="redo-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <span class="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full"
            style="color: var(--wiki-text-muted, #94a3b8); background: rgba(255,255,255,0.04);">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span>Guardado automático</span>
          </span>

          <button type="button" @click="commitFreeText(false); $store.characters.openCreateCustomTabModal(studioTab.id)"
            class="souls-btn !py-1.5 !px-3 text-xs"
            title="Cambiar ícono, imagen propia o color de acento">
            <i data-lucide="settings" class="w-3.5 h-3.5"></i>
            <span class="hidden sm:inline">Configurar</span>
          </button>

          <button type="button" @click="closeStudioCleanly()"
            class="souls-btn souls-btn-primary !py-1.5 !px-3.5 text-xs">
            <i data-lucide="check" class="w-3.5 h-3.5"></i>
            <span>Listo</span>
          </button>
        </div>
      </header>

      <!-- CUERPO DIVIDIDO: BIBLIOTECA LATERAL IZQUIERDA + LIENZO EDITORIAL -->
      <div class="flex-1 flex min-h-0 overflow-hidden relative">

        <!-- Fondo oscuro en móvil cuando se abre la barra lateral -->
        <div x-show="sidebarOpen" x-cloak
          @click="sidebarOpen = false"
          class="lg:hidden absolute inset-0 bg-black/55 backdrop-blur-[1px] z-20"></div>

        <!-- BARRA LATERAL IZQUIERDA DE BLOQUES (ESTILO TALLY) -->
        <aside id="studio-block-sidebar"
          x-show="sidebarOpen"
          @dragover.prevent="dragOverIdx = null; dragOverPos = null; canvasDropActive = false;"
          @drop.prevent="resetDragState()"
          x-transition:enter="transition ease-out duration-150"
          x-transition:enter-start="-translate-x-4 opacity-0"
          x-transition:enter-end="translate-x-0 opacity-100"
          x-transition:leave="transition ease-in duration-100"
          x-transition:leave-start="translate-x-0 opacity-100"
          x-transition:leave-end="-translate-x-4 opacity-0"
          class="w-72 max-w-[85vw] shrink-0 h-full border-r flex flex-col z-30 absolute lg:static inset-y-0 left-0 shadow-2xl lg:shadow-none"
          style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border, rgba(255,255,255,0.08));"
          aria-label="Biblioteca de bloques">

          <!-- Cabecera y buscador del panel lateral -->
          <div class="p-3 border-b space-y-2.5 shrink-0" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <i data-lucide="plus" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                <span class="text-xs font-bold tracking-wide" style="color: var(--wiki-text-main, #f1f5f9);">Insertar bloque</span>
              </div>
              <button type="button" @click="sidebarOpen = false"
                class="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                title="Ocultar barra lateral">
                <i data-lucide="x" class="w-3.5 h-3.5"></i>
              </button>
            </div>

            <!-- Buscador rápido -->
            <div class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border"
              style="background: rgba(0,0,0,0.28); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <i data-lucide="search" class="w-3.5 h-3.5 opacity-55 shrink-0"></i>
              <input type="text"
                x-ref="sidebarSearchInput"
                x-model="sidebarQuery"
                placeholder="Buscar bloque..."
                class="no-multiline flex-1 min-w-0 bg-transparent border-none text-xs focus:outline-none placeholder-white/35"
                style="color: var(--wiki-text-main, #f1f5f9);" />
              <button type="button" x-show="sidebarQuery" @click="sidebarQuery = ''"
                class="opacity-55 hover:opacity-100 cursor-pointer" title="Limpiar búsqueda">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </div>

            <!-- Indicador de inserción debajo de un bloque específico -->
            <div x-show="sidebarInsertAfter !== null" x-cloak
              class="px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px]"
              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 40%, transparent); color: var(--wiki-accent, #C8AA6E);">
              <span class="truncate">Insertar debajo del bloque #<span class="font-mono font-bold" x-text="(sidebarInsertAfter ?? 0) + 1"></span></span>
              <button type="button" @click="sidebarInsertAfter = null"
                class="opacity-75 hover:opacity-100 cursor-pointer shrink-0 font-bold"
                title="Insertar al final del documento">×</button>
            </div>

            <p x-show="sidebarInsertAfter === null" class="text-[10.5px] m-0 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
              Haz clic o arrastra un bloque al lienzo. Atajo: escribe <kbd class="font-mono px-1 rounded bg-white/10">/</kbd>.
            </p>
          </div>

          <!-- Lista categorizada o resultados filtrados -->
          <div class="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-4">

            <!-- Resultados de búsqueda -->
            <template x-if="sidebarQuery.trim().length > 0">
              <div class="space-y-1">
                <div class="px-2 text-[10px] font-mono uppercase tracking-wider opacity-60" style="color: var(--wiki-text-muted);">
                  Resultados (<span x-text="sidebarSearchResults.length"></span>)
                </div>
                <template x-for="blk in sidebarSearchResults" :key="blk.id">
                  ${blockRowHtml}
                </template>
                <div x-show="sidebarSearchResults.length === 0" class="px-3 py-6 text-center text-xs opacity-70" style="color: var(--wiki-text-muted);">
                  Sin resultados para "<span x-text="sidebarQuery"></span>".
                </div>
              </div>
            </template>

            <!-- Categorías estilo Tally (sin búsqueda activa) -->
            <template x-if="sidebarQuery.trim().length === 0">
              <div class="space-y-4">

                <!-- 1. Campos y Datos -->
                <section class="space-y-1">
                  <h4 class="px-2 text-[10px] font-mono font-semibold uppercase tracking-wider m-0 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
                    Campos y Datos
                  </h4>
                  <template x-for="blk in $store.characters.getStudioFieldBlocks()" :key="blk.id">
                    ${blockRowHtml}
                  </template>
                </section>

                <!-- 2. Estructura y Texto -->
                <section class="space-y-1 pt-2 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.07));">
                  <h4 class="px-2 text-[10px] font-mono font-semibold uppercase tracking-wider m-0 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
                    Estructura y Texto
                  </h4>
                  <template x-for="blk in $store.characters.getStudioLayoutBlocks()" :key="blk.id">
                    ${blockRowHtml}
                  </template>
                </section>

                <!-- 3. Multimedia y Enlaces -->
                <section class="space-y-1 pt-2 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.07));">
                  <h4 class="px-2 text-[10px] font-mono font-semibold uppercase tracking-wider m-0 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
                    Multimedia y Enlaces
                  </h4>
                  <template x-for="blk in $store.characters.getStudioMediaBlocks()" :key="blk.id">
                    ${blockRowHtml}
                  </template>
                </section>

                <!-- 4. RPG / Avanzados (plegable) -->
                <section class="space-y-1 pt-2 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.07));">
                  <button type="button"
                    @click="sidebarShowRpg = !sidebarShowRpg; $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('aside') }))"
                    class="w-full px-2 py-1.5 rounded-lg flex items-center justify-between text-[10.5px] font-mono font-semibold uppercase tracking-wider hover:bg-white/5 cursor-pointer transition-colors"
                    style="color: var(--wiki-text-muted, #94a3b8);">
                    <span class="flex items-center gap-1.5">
                      <i data-lucide="sparkles" class="w-3 h-3 opacity-75"></i>
                      <span>RPG / Avanzados</span>
                    </span>
                    <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform" :class="sidebarShowRpg ? 'rotate-180' : ''"></i>
                  </button>
                  <div x-show="sidebarShowRpg" x-cloak class="space-y-1 pt-0.5">
                    <template x-for="blk in $store.characters.getStudioRpgBlocks()" :key="blk.id">
                      ${blockRowHtml}
                    </template>
                  </div>
                </section>

              </div>
            </template>

          </div>
        </aside>

        <!-- LIENZO EDITORIAL CENTRADO (SIN DROP EN EL CONTENEDOR GLOBAL PARA EVITAR SALTOS AL FONDO) -->
        <div class="flex-1 overflow-y-auto custom-scrollbar flex flex-col"
          @click="if (slashOpen) closeSlash(); if (widthMenuIdx !== null) widthMenuIdx = null;">

          <div class="w-full max-w-3xl mx-auto px-5 sm:px-10 py-7 sm:py-9 space-y-5 flex-1 flex flex-col">

            <!-- CABECERA DEL DOCUMENTO (ZONA PROHIBIDA DE SOLTADO: ARRASTRAR AQUÍ CANCELA LIMPIAMENTE) -->
            <div
              @dragover.prevent="dragOverIdx = null; dragOverPos = null; canvasDropActive = false;"
              @drop.prevent="resetDragState()"
              class="space-y-1.5 pb-4 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
              <div class="flex items-center gap-3.5">
                <button type="button" @click="commitFreeText(false); $store.characters.openCreateCustomTabModal(studioTab.id)"
                  title="Cambiar ícono o subir imagen propia"
                  class="w-10 h-10 flex items-center justify-center shrink-0 overflow-hidden relative cursor-pointer transition-transform hover:scale-105 select-none"
                  :style="\`color: \${accentColor};\`">
                  <template x-if="studioTab.customIconUrl">
                    <div class="w-full h-full relative overflow-hidden flex items-center justify-center">
                      <img :src="studioTab.customIconUrl" alt=""
                        :class="studioTab.customIconIsGif ? '' : 'w-full h-full object-contain'"
                        :style="studioTab.customIconIsGif ? (studioTab.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
                    </div>
                  </template>
                  <template x-if="!studioTab.customIconUrl">
                    <span class="w-8 h-8 flex items-center justify-center"
                      x-effect="(() => { const ic = studioTab?.icon || 'layers'; $el.innerHTML = '<i data-lucide=&quot;' + ic + '&quot; class=&quot;w-8 h-8&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                  </template>
                </button>

                <input type="text"
                  x-model="studioTab.label"
                  @input="$store.characters.scheduleAutoSave(); $store.app.tabsVersion++"
                  placeholder="Título de la sección..."
                  class="no-multiline w-full bg-transparent border-none text-2xl sm:text-4xl font-bold tracking-tight focus:outline-none placeholder-white/25"
                  style="color: var(--wiki-text-main, #f1f5f9); font-family: var(--font-wiki-heading, inherit);" />
              </div>

              <input type="text"
                x-model="studioTab.description"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="Añade una breve descripción o subtítulo (opcional)..."
                class="no-multiline w-full bg-transparent border-none text-sm focus:outline-none placeholder-white/25 pl-0 sm:pl-[54px]"
                style="color: var(--wiki-text-muted, #94a3b8);" />
            </div>

            <!-- PIZARRA CONTINUA DE BLOQUES (GRILLA BENTO 12 COLUMNAS + REDIMENSIONADO EN BORDE) -->
            <div id="studio-blocks-grid" x-show="studioFields.length > 0" class="studio-bento-grid relative grid grid-cols-1 md:grid-cols-12 gap-x-5 gap-y-4">

              <!-- LÍNEA GUÍA DE FILA COMPLETA (CUANDO SE ARRASTRA UN SEPARADOR / BLOQUE 100% SOBRE UNA FILA DIVIDIDA) -->
              <div x-show="dragOverFullRow && dragOverIdx !== null" x-cloak
                data-drop-indicator="full-row"
                class="pointer-events-none absolute inset-x-0 z-40 flex items-center"
                :style="\`top: \${dragRowLineTop}px;\`">
                <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1"
                  :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                <div class="h-[2.5px] flex-1 rounded-full"
                  :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
              </div>

              <template x-for="(field, fIndex) in studioFields" :key="field?.id || fIndex">
                <div
                  x-init="$nextTick(() => $store.characters.bindStudioBentoItem($el, $el.querySelector(':scope > .studio-bento-inner')))"
                  :draggable="dragArmedIdx === fIndex && resizingIdx === null"
                  @dragstart="if (dragArmedIdx !== fIndex || resizingIdx !== null) { $event.preventDefault(); return; } draggedIdx = fIndex; draggingCatalogBlockId = null; dragOverIdx = null; dragOverPos = null; dragOverFullRow = false; canvasDropActive = false; $event.dataTransfer.effectAllowed = 'move';"
                  @dragover.prevent.stop="handleBlockDragOver(fIndex, $el, $event)"
                  @dragleave="if (!$el.contains($event.relatedTarget) && !dragOverFullRow && dragOverIdx === fIndex) { dragOverIdx = null; dragOverPos = null; }"
                  @drop.prevent.stop="handleBlockDrop(fIndex)"
                  @dragend="resetDragState()"
                  class="studio-bento-item group/sblock relative rounded-xl transition-opacity"
                  :class="[
                    ['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix'].includes(field.type)
                      ? 'col-span-12'
                      : (field.width === 'quarter' ? 'col-span-12 sm:col-span-6 md:col-span-3'
                        : field.width === 'third' ? 'col-span-12 md:col-span-4'
                        : field.width === 'half' ? 'col-span-12 md:col-span-6'
                        : field.width === 'two-thirds' ? 'col-span-12 md:col-span-8'
                        : field.width === 'three-quarters' ? 'col-span-12 md:col-span-9'
                        : 'col-span-12'),
                    (fIndex > 0 && studioFields[fIndex - 1]?.breakAfter) ? 'md:col-start-1' : '',
                    draggedIdx === fIndex ? 'opacity-35' : ''
                  ]">

                  <!-- LÍNEA GUÍA EXACTA ARRIBA (DROP BEFORE) -->
                  <div x-show="!dragOverFullRow && dragOverIdx === fIndex && dragOverPos === 'before'" x-cloak
                    data-drop-indicator="before"
                    class="pointer-events-none absolute -top-2 inset-x-0 z-30 flex items-center">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                    <div class="h-[2.5px] flex-1 rounded-full"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
                  </div>

                  <!-- LÍNEA GUÍA EXACTA ABAJO (DROP AFTER) -->
                  <div x-show="!dragOverFullRow && dragOverIdx === fIndex && dragOverPos === 'after'" x-cloak
                    data-drop-indicator="after"
                    class="pointer-events-none absolute bottom-1.5 inset-x-0 z-30 flex items-center">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                    <div class="h-[2.5px] flex-1 rounded-full"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
                  </div>

                  <!-- TIRADOR DE REDIMENSIONADO EN EL BORDE DERECHO (ARRASTRAR HORIZONTALMENTE EN 12 COLS) -->
                  <div x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix'].includes(field.type)"
                    data-resize-handle="right"
                    class="studio-resize-handle hidden md:flex"
                    :class="resizingIdx === fIndex ? 'is-resizing' : ''"
                    @mousedown.prevent.stop="startBlockResize(fIndex, $event, $el.parentElement)"
                    @dblclick.prevent.stop="$store.characters.setStudioFieldWidth(fIndex, 'full')"
                    title="Arrastra el borde derecho para ajustar la proporción (doble clic = 100%)"></div>

                  <!-- BADGE FLOTANTE EN VIVO JUNTO AL TIRADOR DERECHO (NO TAPA BOTONES SUPERIORES) -->
                  <div x-show="resizingIdx === fIndex" x-cloak
                    data-resize-badge="live"
                    class="pointer-events-none absolute top-1/2 -translate-y-1/2 right-2 z-40 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shadow-lg"
                    :style="\`background: \${accentColor}; color: #111;\`"
                    x-text="$store.characters.getStudioWidthLabel(field.width)"></div>

                  <!-- GUTTER IZQUIERDO ESTILO TALLY (+ abre barra lateral para insertar debajo, ⋮⋮ arma drag sin bloquear selección de texto) -->
                  <div class="hidden sm:flex items-center gap-0.5 absolute -left-12 opacity-0 group-hover/sblock:opacity-100 group-focus-within/sblock:opacity-100 transition-opacity z-10"
                    :class="['heading', 'divider'].includes(field.type) ? 'top-2' : 'top-0.5'">
                    <button type="button" @click.stop="openSidebarForBlock(fIndex)"
                      class="w-5 h-6 rounded flex items-center justify-center hover:bg-white/10 text-slate-500 hover:text-white cursor-pointer"
                      title="Añadir bloque debajo (+)">
                      <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    </button>
                    <span @mousedown="dragArmedIdx = fIndex" @mouseup="dragArmedIdx = null"
                      class="w-5 h-6 rounded flex items-center justify-center hover:bg-white/10 text-slate-500 hover:text-white cursor-grab active:cursor-grabbing select-none"
                      title="Arrastra desde aquí para mover este bloque">
                      <i data-lucide="grip-vertical" class="w-3.5 h-3.5"></i>
                    </span>
                  </div>

                  <div class="studio-bento-inner">
                    <!-- BARRA SUPERIOR DISCRETA AL HOVER (Solo bloques con etiqueta; heading, text_block, callout y divider llevan controles en línea) -->
                    <div x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer'].includes(field.type)"
                      class="flex items-center justify-between gap-2 mb-1.5">
                      <div class="flex items-center gap-1.5 flex-1 min-w-0">
                        <input type="text"
                          x-model="field.label"
                          :data-studio-focus="field.id"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="Nombre del campo..."
                          class="no-multiline w-full bg-transparent border-none text-xs font-semibold tracking-wide focus:outline-none placeholder-white/25"
                          style="color: var(--wiki-text-main, #f1f5f9);" />
                      </div>

                      <!-- Micro-controles discretos (Selector compacto de 1 botón para no pisar el título; oculto al redimensionar) -->
                      <div x-show="resizingIdx !== fIndex"
                        class="flex items-center gap-1 opacity-0 group-hover/sblock:opacity-100 group-focus-within/sblock:opacity-100 transition-opacity shrink-0"
                        :class="widthMenuIdx === fIndex ? '!opacity-100' : ''">
                        <div x-show="field.type !== 'matrix'" class="relative" @click.stop>
                          <button type="button"
                            @click="widthMenuIdx = (widthMenuIdx === fIndex ? null : fIndex)"
                            class="px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-semibold cursor-pointer transition-colors hover:border-[var(--wiki-accent)]"
                            style="background: rgba(0,0,0,0.38); border-color: var(--wiki-border, rgba(255,255,255,0.12)); color: var(--wiki-text-muted);"
                            title="Cambiar proporción del bloque (o arrastra su borde derecho)"
                            x-text="$store.characters.getStudioWidthLabel(field.width)"></button>

                          <!-- Mini popover visual de proporciones (25% a 100%) -->
                          <div x-show="widthMenuIdx === fIndex" x-cloak
                            class="absolute right-0 mt-1 w-36 p-1.5 rounded-xl border shadow-2xl z-50 space-y-0.5"
                            style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
                            <template x-for="opt in $store.characters.getStudioWidthOptions()" :key="opt.id">
                              <button type="button"
                                @click="$store.characters.setStudioFieldWidth(fIndex, opt.id); widthMenuIdx = null;"
                                class="w-full px-2 py-1 rounded-lg flex items-center justify-between gap-2 text-[11px] font-mono cursor-pointer transition-colors hover:bg-white/[0.07]"
                                :style="(field.width || 'full') === opt.id ? \`color: \${accentColor}; background: color-mix(in srgb, \${accentColor} 14%, transparent); font-weight: 700;\` : 'color: var(--wiki-text-muted);'">
                                <span class="w-12 h-1.5 rounded-full bg-white/10 overflow-hidden block shrink-0">
                                  <span class="block h-full rounded-full"
                                    :style="\`width: \${opt.pct}%; background: \${(field.width || 'full') === opt.id ? accentColor : 'rgba(255,255,255,0.4)'};\`"></span>
                                </span>
                                <span x-text="opt.label"></span>
                              </button>
                            </template>
                            <div x-show="(field.width || 'full') !== 'full'" class="pt-1 mt-1 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                              <button type="button"
                                @click="$store.characters.toggleStudioFieldBreakAfter(fIndex); widthMenuIdx = null;"
                                class="w-full px-2 py-1 rounded-lg flex items-center justify-between gap-2 text-[10.5px] cursor-pointer transition-colors hover:bg-white/[0.07]"
                                :style="field.breakAfter ? \`color: \${accentColor}; font-weight: 700;\` : 'color: var(--wiki-text-muted);'"
                                title="Mantener este bloque solo en su fila (empujar los siguientes hacia abajo)">
                                <span>Fila propia</span>
                                <span x-text="field.breakAfter ? 'Sí' : 'No'" class="font-mono text-[10px]"></span>
                              </button>
                            </div>
                          </div>
                        </div>

                        <button type="button" @click.stop="openSidebarForBlock(fIndex)"
                          class="sm:hidden p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                          title="Insertar bloque debajo">
                          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" @click="$store.characters.duplicateStudioField(fIndex)"
                          class="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                          title="Duplicar bloque">
                          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" @click="$store.characters.removeStudioField(fIndex)"
                          class="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Eliminar bloque">
                          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                      </div>
                    </div>

                    <!-- RENDERIZADOR COMPARTIDO DE LOS 22 TIPOS DE BLOQUE -->
                    ${renderStudioBlockTemplates('studio', 'studioTab', 'isDraggingStudioImg')}
                  </div>

                </div>
              </template>
            </div>

            <!-- HOJA EN BLANCO TIPO WORD / TALLY (SIN CAJA NI BARRA: ESCRIBE LIBREMENTE O '/' PARA AUTOCOMPLETADO) -->
            <div id="studio-bottom-dropzone"
              class="relative pt-1 flex-1 flex flex-col"
              @click.stop
              @dragover.prevent.stop="handleBottomDropOver()"
              @dragleave="if (!$el.contains($event.relatedTarget)) canvasDropActive = false;"
              @drop.prevent.stop="handleBottomDrop()">

              <!-- LÍNEA GUÍA AL FINAL SOLO SI EL CURSOR ENTRA ESTRICTAMENTE EN EL ESPACIO INFERIOR -->
              <div x-show="canvasDropActive && dragOverIdx === null && (draggingCatalogBlockId || draggedIdx !== null)" x-cloak
                data-drop-indicator="end"
                class="pointer-events-none flex items-center pb-2">
                <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1"
                  :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                <div class="h-[2.5px] flex-1 rounded-full"
                  :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
              </div>

              <textarea
                x-ref="freeWriteInput"
                data-studio-free-write="true"
                x-model="freeText"
                rows="1"
                @input="handleFreeInput($event)"
                @keydown="handleFreeKeydown($event)"
                @blur="if (!slashOpen) commitFreeText(false)"
                placeholder="Empieza a escribir o pulsa '/' para insertar un bloque..."
                class="no-rich w-full text-sm leading-relaxed focus:outline-none placeholder-white/25 resize-none overflow-hidden"
                style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 2px 0 !important; min-height: 26px; color: var(--wiki-text-main, #e2e8f0);"></textarea>

              <!-- PALETA DE AUTOCOMPLETADO '/' (SOLO VISIBLE AL ESCRIBIR '/') -->
              <div x-show="slashOpen" x-cloak
                x-transition:enter="transition ease-out duration-150"
                x-transition:enter-start="opacity-0 translate-y-1 scale-[0.99]"
                x-transition:enter-end="opacity-100 translate-y-0 scale-100"
                class="rounded-2xl border shadow-2xl overflow-hidden z-40"
                :class="slashReplaceIdx !== null ? 'fixed bottom-6 left-1/2 -translate-x-1/2 w-[min(28rem,calc(100vw-2rem))]' : 'mt-1.5 max-w-md'"
                style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">

                <div class="px-3 py-2 border-b flex items-center justify-between gap-2 text-[11px]" style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); color: var(--wiki-text-muted);">
                  <span class="flex items-center gap-1.5 font-mono">
                    <i data-lucide="search" class="w-3.5 h-3.5 opacity-60"></i>
                    <span x-text="slashQuery || '/'"></span>
                  </span>
                  <button type="button" @click="if ((freeText || '').startsWith('/')) freeText = ''; closeSlash();" class="p-0.5 opacity-55 hover:opacity-100 cursor-pointer">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>

                <!-- Lista filtrada de comandos -->
                <div class="p-1.5 max-h-72 overflow-y-auto custom-scrollbar space-y-0.5">
                  <template x-for="(blk, idx) in visiblePaletteBlocks" :key="blk.id">
                    <button type="button"
                      @mousedown.prevent="pickBlock(blk.id)"
                      @mouseenter="slashActiveIdx = idx"
                      class="w-full px-2.5 py-2 rounded-xl flex items-center gap-3 text-left transition-colors cursor-pointer"
                      :style="slashActiveIdx === idx
                        ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent);'
                        : 'background: transparent;'">
                      <span class="w-5 h-5 flex items-center justify-center shrink-0 transition-colors"
                        :style="slashActiveIdx === idx
                          ? 'color: var(--wiki-accent, #C8AA6E);'
                          : 'color: var(--wiki-text-muted);'"
                        x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + blk.icon + '&quot; class=&quot;w-4 h-4&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                      <div class="min-w-0 flex-1">
                        <div class="text-xs font-semibold flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
                          <span x-text="blk.label"></span>
                          <span x-show="blk.group === 'rpg'" class="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-white/10 opacity-70">RPG</span>
                        </div>
                        <div class="text-[11px] truncate" style="color: var(--wiki-text-muted, #94a3b8);" x-text="blk.desc"></div>
                      </div>
                    </button>
                  </template>

                  <div x-show="visiblePaletteBlocks.length === 0" class="px-3 py-5 text-center text-xs" style="color: var(--wiki-text-muted);">
                    No se encontró ningún bloque para "<span x-text="slashQuery"></span>".
                  </div>

                  <!-- Categoría plegable RPG / Avanzados -->
                  <div x-show="!(slashQuery || '').replace(/^\\/+/, '').trim()" class="pt-1 mt-1 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                    <button type="button"
                      @mousedown.prevent="showRpgBlocks = !showRpgBlocks; $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
                      class="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[11px] font-medium hover:bg-white/5 transition-colors cursor-pointer"
                      style="color: var(--wiki-text-muted, #94a3b8);">
                      <span class="flex items-center gap-1.5">
                        <i data-lucide="sparkles" class="w-3.5 h-3.5 opacity-70"></i>
                        <span>RPG / Avanzados (Tiempos y Rareza)</span>
                      </span>
                      <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform" :class="showRpgBlocks ? 'rotate-180' : ''"></i>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Área vacía clicable debajo del documento: un clic aquí activa la escritura libre de inmediato -->
              <div class="flex-1 min-h-[180px] cursor-text" @click="focusFreeWrite()"></div>
            </div>

          </div>
        </div>

      </div>
    </div>
  </template>
</div>
`;
}
