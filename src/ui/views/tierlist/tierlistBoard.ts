/**
 * @file src/ui/views/tierlist/tierlistBoard.ts
 */

import { renderSatelliteRing } from '@ui/components/satelliteRing';

export function renderTierlistBoard(): string {
  return `<div class="flex flex-col gap-6 w-full">

<!-- ──── TABLERO DE TIER LIST RENDERIZABLE (Render Board) ──── -->
<div id="tierlist-render-board"
  class="tierlist-board-container relative z-20 w-full rounded-2xl border-2 border-white/15 shadow-[0_25px_60px_rgba(0,0,0,0.85)] flex flex-col divide-y divide-white/10 transition-colors overflow-visible"
  :style="\`background-color: rgba(6, 8, 11, \${($store.tierlist.rowOpacity ?? 40) / 100}); \${$store.tierlist.toolboxPosition === 'top' ? 'order: 2;' : 'order: 1;'}\`">

  <!-- Barra de Encabezado Integrada para el Tablero -->
  <div data-tierlist-export-header="true"
    class="px-5 py-3.5 bg-gradient-to-r from-black/90 via-black/70 to-black/90 border-b border-white/10 flex items-center justify-between select-none rounded-t-2xl">
    <div class="flex items-center gap-3">
      <div id="tierlist-board-header-icon"
        class="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0 overflow-hidden relative cursor-pointer"
        @click="$store.tierlist.openIconPicker()"
        title="Personalizar emblema">
        <!-- Imagen personalizada -->
        <div x-show="Boolean($store.tierlist.customIconUrl)"
          class="w-full h-full overflow-hidden flex items-center justify-center absolute inset-0">
          <img :src="$store.tierlist.customIconUrl || ''" class="w-full h-full pointer-events-none transition-transform"
            :style="$store.tierlist.getCustomIconStyle()" crossorigin="anonymous" alt="Emblema" />
        </div>
        <!-- Ícono vectorial estándar (separado y aislado para que Lucide nunca altere el nodo de Alpine) -->
        <div x-show="!$store.tierlist.customIconUrl"
          class="tierlist-board-vector-icon flex items-center justify-center w-full h-full">
          <i :data-lucide="$store.tierlist.icon || 'trophy'" class="w-4 h-4 text-amber-300 stroke-amber-300"></i>
        </div>
      </div>
      <div class="min-w-0" x-data="{ editingSubtitle: false, draftSubtitle: '' }">
        <h2 class="font-title text-base sm:text-lg font-black uppercase tracking-wider text-white leading-tight"
          x-text="$store.tierlist.title"></h2>
        <div class="flex items-center gap-1.5 text-[9.5px] font-mono tracking-widest text-slate-400 mt-0.5 flex-wrap">
          <span class="uppercase shrink-0">WHERE'S MY FICHA //</span>
          <button type="button"
            x-show="!editingSubtitle"
            data-tierlist-subtitle-trigger="true"
            @click="editingSubtitle = true; draftSubtitle = $store.tierlist.subtitle || ''; $nextTick(() => { $refs.subtitleInput?.focus(); $refs.subtitleInput?.select(); })"
            class="group/sub inline-flex items-center gap-1.5 text-left transition-colors hover:text-white cursor-text rounded px-1 -mx-1 py-0.5 hover:bg-white/[0.06]"
            title="Haz clic para escribir una descripción personalizada de tu Tier List">
            <span data-tierlist-subtitle-text="true"
              :class="($store.tierlist.subtitle || '').trim() ? 'normal-case tracking-wide text-slate-300' : 'uppercase'"
              x-text="($store.tierlist.subtitle || '').trim() || 'RANKING MATRIX'"></span>
            <i data-export-ignore="true" data-lucide="pencil" class="w-2.5 h-2.5 opacity-0 group-hover/sub:opacity-75 transition-opacity shrink-0"></i>
          </button>
          <input type="text"
            x-ref="subtitleInput"
            x-show="editingSubtitle" x-cloak
            data-tierlist-subtitle-input="true"
            maxlength="120"
            x-model="draftSubtitle"
            @input="draftSubtitle = String($event.target.value || '').replace(/[\r\n]+/g, ' ')"
            @keydown.shift.enter.prevent
            @keydown.enter.prevent="editingSubtitle = false; $store.tierlist.setSubtitle(draftSubtitle)"
            @keydown.escape.prevent="editingSubtitle = false"
            @blur="if (editingSubtitle) { editingSubtitle = false; $store.tierlist.setSubtitle(draftSubtitle); }"
            placeholder="RANKING MATRIX (escribe tu descripción...)"
            class="no-multiline bg-black/60 border border-white/20 focus:border-[var(--wiki-accent,#C8AA6E)] rounded px-1.5 py-0.5 text-[10px] font-mono text-white tracking-wide focus:outline-none min-w-[180px] sm:min-w-[240px]" />
        </div>
      </div>
    </div>

    <div class="header-counter-badge flex items-center gap-2 text-[10px] font-mono text-slate-400 shrink-0">
      <button type="button" data-export-ignore="true" @click="$store.tierlist.toggleCollapseAllTiers()"
        class="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border text-slate-300 hover:text-white font-mono text-[9.5px] sm:text-[10px] font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer"
        :style="\`border-width: var(--border-width, 1px); border-color: \${$store.tierlist.areAllTiersCollapsed ? 'var(--accent-primary)' : 'var(--border-subtle)'};\`"
        :title="$store.tierlist.areAllTiersCollapsed ? 'Expandir todos los rangos (Ctrl + Alt + C)' : 'Colapsar todos los rangos (Ctrl + Alt + C)'">
        <i x-show="!$store.tierlist.areAllTiersCollapsed" data-lucide="chevrons-up-down" class="w-3.5 h-3.5 text-accent-cyan"></i>
        <i x-show="$store.tierlist.areAllTiersCollapsed" data-lucide="chevrons-down-up" class="w-3.5 h-3.5 text-accent-cyan"></i>
        <span x-text="$store.tierlist.areAllTiersCollapsed ? 'EXPANDIR TODOS' : 'COLAPSAR TODOS'"></span>
      </button>

      <span data-tierlist-classified-counter="true"
        x-show="$store.tierlist.showExportVisualModal ? $store.tierlist.exportVisualIncludeCounter : $store.tierlist.showClassifiedCounter"
        class="px-2.5 py-1 rounded-md bg-white/5 border border-white/15 text-slate-300 font-bold"
        x-text="\`\${$store.tierlist.assignedCount} OPERATIVOS CLASIFICADOS\`"></span>
    </div>
  </div>

  <!-- Filas de Niveles / Tiers -->
  <template x-for="(tier, tierIndex) in $store.tierlist.tiers" :key="tier.id">
    <div x-show="!$store.tierlist.hideEmptyTiers || $store.tierlist.getTierRowItems(tier.id).length > 0"
      :data-tier-id="tier.id"
      :data-tier-empty="$store.tierlist.getTierRowItems(tier.id).length === 0 ? 'true' : 'false'"
      class="tierlist-row-lane flex items-stretch group relative"
      :style="(!$store.tierlist.isTierCollapsed(tier.id) && $store.app.tierRowMinHeight) ? \`min-height: \${$store.app.tierRowMinHeight}px;\` : ''"
      :class="{
        'min-h-[105px] sm:min-h-[115px]': !$store.tierlist.isTierCollapsed(tier.id) && !$store.app.tierRowMinHeight,
        'z-50': $store.tierlist.isQuickMenuInTier(tier.id) || $store.tierlist.colorPickerTierId === tier.id,
        'z-10': !$store.tierlist.isQuickMenuInTier(tier.id) && $store.tierlist.colorPickerTierId !== tier.id,
        'tier-drag-target': $store.tierlist.draggingCharId !== null,
        'tier-collapsed !min-h-[46px] sm:!min-h-[48px]': $store.tierlist.isTierCollapsed(tier.id)
      }" 
      x-init="$nextTick(() => $store.tierlist.refreshIcons())"
      @mouseenter="$store.tierlist.hoveredTierId = tier.id"
      @mousemove.passive="if ($store.tierlist.hoveredTierId !== tier.id) $store.tierlist.hoveredTierId = tier.id"
      @mouseleave="if ($store.tierlist.hoveredTierId === tier.id) $store.tierlist.hoveredTierId = null"
      @click="$store.tierlist.lastInteractedTierId = tier.id"
      @dragover.prevent @dragenter.prevent @drop.prevent.stop="$store.tierlist.handleDropOnTier($event, tier.id)">

      <!-- Mini Pestaña Superior Derecha: Colapsar / Expandir Rango (Cyber Tab - Acorde a Identidad Visual) -->
      <button type="button" data-export-ignore="true" @click.stop="$store.tierlist.toggleTierCollapse(tier.id)"
        class="tier-collapse-pill absolute z-30 flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[8.5px] sm:text-[9px] font-mono font-bold cursor-pointer transition-all backdrop-blur-md active:scale-95"
        :class="$store.tierlist.isTierCollapsed(tier.id) 
          ? 'pill-collapsed top-2 right-2.5 sm:right-3 opacity-100 hover:scale-105' 
          : ['pill-expanded top-1.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 hover:scale-105', $store.app.tierRowMinHeight ? 'right-[100px]' : 'right-14 sm:right-16']"
        :title="$store.tierlist.isTierCollapsed(tier.id) ? 'Expandir este rango (Alt + C)' : 'Colapsar este rango (Alt + C)'">
        <i x-show="!$store.tierlist.isTierCollapsed(tier.id)" data-lucide="chevron-up" class="w-3 h-3 stroke-[2.5]"></i>
        <i x-show="$store.tierlist.isTierCollapsed(tier.id)" data-lucide="chevron-down" class="w-3 h-3 stroke-[2.5]"></i>
        <span class="uppercase tracking-wider" x-text="$store.tierlist.isTierCollapsed(tier.id) ? 'Expandir' : 'Colapsar'"></span>
      </button>

      <!-- Lado Izquierdo: Monumento del Rango (sin clic fantasma en el fondo: editar vive en el botón superior derecho) -->
      <div
        class="tier-monument shrink-0 select-none relative flex flex-col items-center justify-center group overflow-hidden"
        :style="\`background: \${$store.tierlist.getTierBackground(tier)}; \${$store.app.tierLabelWidth ? \`width: \${$store.app.tierLabelWidth}px; min-width: \${$store.app.tierLabelWidth}px;\` : ''}\`"
        :class="[
          ($store.app.tierLabelWidth && $store.app.tierLabelWidth < 96) || ($store.app.tierRowMinHeight && $store.app.tierRowMinHeight < 76) ? 'p-1.5 gap-0.5' : 'p-3 gap-2',
          !$store.app.tierLabelWidth ? ($store.tierlist.hasLongTierLabels ? 'w-24 sm:w-44 md:w-52' : 'w-20 sm:w-36 md:w-40') : '',
          ($store.app.isResizingTierLabel || $store.app.isResizingTierHeight) ? '' : 'transition-all',
          $store.tierlist.activeTargetTierId === tier.id ? 'ring-2 ring-white shadow-[0_0_24px_rgba(255,255,255,0.7)]' : ''
        ]">

        <!-- Botón Fijar como Destino Activo (esquina superior izquierda) -->
        <button data-export-ignore="true" x-show="!$store.tierlist.isTierCollapsed(tier.id)" type="button" @click.stop="$store.tierlist.setActiveTargetTier(tier.id)"
          class="absolute top-1.5 left-1.5 transition-all text-[8.5px] sm:text-[9px] font-mono tracking-wider font-black uppercase rounded-md cursor-pointer z-20 flex items-center justify-center gap-1 shadow-sm"
          :class="[
            ($store.app.tierLabelWidth && $store.app.tierLabelWidth < 118) || ($store.app.tierRowMinHeight && $store.app.tierRowMinHeight < 76) ? 'w-6 h-6 p-0' : 'px-2 py-0.5',
            $store.tierlist.activeTargetTierId === tier.id ? 'bg-white text-black opacity-100 scale-105 ring-1 ring-white' : 'opacity-0 group-hover:opacity-100 bg-black/65 hover:bg-black/90 text-white border border-white/20'
          ]"
          :title="$store.tierlist.activeTargetTierId === tier.id ? 'Destino activo. Haz clic para desactivar' : 'Fijar como Destino Rápido (Click continuo desde la banca)'">
          <i data-lucide="arrow-down-to-line" class="w-3 h-3 shrink-0"></i>
          <span x-show="!($store.app.tierLabelWidth && $store.app.tierLabelWidth < 118) && !($store.app.tierRowMinHeight && $store.app.tierRowMinHeight < 76)"
            x-text="$store.tierlist.activeTargetTierId === tier.id ? 'DESTINO' : 'FIJAR'"></span>
        </button>

        <!-- Botón compacto de Edición de Rango (siempre en la esquina superior derecha, sin estorbar el tirador inferior) -->
        <button data-export-ignore="true" x-show="!$store.tierlist.isTierCollapsed(tier.id)"
          type="button" @click.stop="$store.tierlist.openTierEditor(tier.id)"
          class="tier-monument-edit-btn tier-monument-edit-hint absolute top-1.5 right-2.5 w-6 h-6 p-0 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-md cursor-pointer z-20 flex items-center justify-center hover:scale-105 active:scale-95"
          :style="$store.tierlist.getTierEditBtnStyle(tier)"
          title="Personalizar color, degradado o nombre de este rango">
          <i data-lucide="edit-3" class="w-3 h-3 shrink-0"></i>
        </button>

        <!-- Letra Principal de Rango: Siempre Blanca con Sombra Volumétrica y Escala Dinámica -->
        <span class="tier-monument-letter text-white select-none block pointer-events-none"
          :style="$store.tierlist.getTierLabelStyle(tier, $store.tierlist.isTierCollapsed(tier.id) || Boolean($store.app.tierRowMinHeight && $store.app.tierRowMinHeight < 72))"
          :title="tier.label"
          x-text="tier.label"></span>

        <!-- Cápsula de Conteo de Operativos: Siempre Blanca (oculta si la fila es muy baja para evitar solape) -->
        <span x-show="!$store.settings.hideTierCharacterCount && !($store.app.tierRowMinHeight && $store.app.tierRowMinHeight < 68)"
          class="tier-monument-pill text-white select-none inline-block relative z-10 pointer-events-none"
          style="color: #ffffff !important;">
          <span x-text="$store.tierlist.getTierCharacterCount(tier.id)"></span> OP
        </span>

        <!-- Tirador lateral derecho: ajustar ancho uniforme de todos los rangos -->
        <div data-export-ignore="true" class="tier-monument-resizer hidden sm:flex absolute top-0 right-0 bottom-3 w-2.5 cursor-col-resize z-30 items-center justify-center group/resize"
          @click.stop
          @dblclick.stop="$store.app.resetTierLabelWidth()"
          @pointerdown="$store.app.startTierLabelResize($event)"
          title="Arrastra para ajustar el ancho de los rangos (doble clic: Auto)">
          <span class="w-[3px] h-7 rounded-full transition-all pointer-events-none"
            data-protect-radius="true"
            :class="$store.app.isResizingTierLabel ? 'bg-white opacity-100 scale-y-125' : 'bg-white/45 opacity-0 group-hover:opacity-60 group-hover/resize:!opacity-100 group-hover/resize:bg-white'"></span>
        </div>

        <!-- Tirador inferior libre: franja completa de abajo para ajustar el alto suavemente (doble clic: Auto) -->
        <div data-export-ignore="true" x-show="!$store.tierlist.isTierCollapsed(tier.id)"
          class="tier-monument-height-resizer hidden sm:flex absolute left-0 right-2.5 bottom-0 h-4 cursor-row-resize z-30 items-end justify-center pb-1 group/hresize"
          @click.stop
          @dblclick.stop="$store.app.resetTierRowMinHeight()"
          @pointerdown="$store.app.startTierRowHeightResize($event)"
          title="Arrastra libremente para ajustar el alto de las filas (doble clic: Auto)">
          <span class="h-[3px] w-8 rounded-full transition-all pointer-events-none"
            data-protect-radius="true"
            :class="$store.app.isResizingTierHeight ? 'bg-white opacity-100 scale-x-125' : 'bg-white/45 opacity-0 group-hover:opacity-60 group-hover/hresize:!opacity-100 group-hover/hresize:bg-white'"></span>
        </div>
      </div>

      <!-- Zona Central: Dropzone de Operativos Clasificados y Operadores -->
      <div x-show="!$store.tierlist.isTierCollapsed(tier.id)"
        class="tier-dropzone-grid flex-1 flex items-center flex-wrap"
        :class="[
          ($store.app.isResizingTierLabel || $store.app.isResizingTierHeight) ? '' : 'transition-all',
          ($store.app.tierRowMinHeight && $store.app.tierRowMinHeight < 76) ? 'p-1.5 sm:p-2' : 'p-2.5 sm:p-3.5'
        ]"
        :style="\`background-color: rgba(0, 0, 0, \${(($store.tierlist.rowOpacity ?? 40) * 0.4) / 100}); min-height: \${$store.app.tierRowMinHeight ? $store.app.tierRowMinHeight : Math.max(90, ($store.tierlist.tokenSize || 72) + 32)}px; gap: \${$store.tierlist.itemGap ?? 10}px;\`"
        @dragover.prevent="$store.tierlist.handleTierDropzoneDragOver($event, tier.id)"
        @drop.prevent.stop="$store.tierlist.handleDropOnTier($event, tier.id)"
        @click="$store.tierlist.handleTierClick(tier.id)">

        <template x-for="(item, itemIdx) in $store.tierlist.getTierRowItems(tier.id)" :key="item.rawId">
          <div class="tier-row-item-wrapper relative"
            :data-tier-id="tier.id"
            :data-tier-item-idx="item.index"
            :class="(item.tool?.isRowDivider || item.tool?.id === 'op_hr') ? 'basis-full w-full min-w-full my-2.5 block shrink-0 z-10' : 'inline-flex items-center shrink-0'"
            @dragover.prevent.stop="$store.tierlist.handleItemDragOver($event, tier.id, item.index)"
            @dragleave.stop="$store.tierlist.handleItemDragLeave($event)"
            @drop.prevent.stop="$store.tierlist.handleItemDrop($event, tier.id, item.index)">

            <!-- Indicador de Inserción Láser Cyber (Lado Izquierdo) -->
            <div x-show="$store.tierlist.isDragging && $store.tierlist.dragOverTarget?.tierId === tier.id && $store.tierlist.dragOverTarget?.index === item.index && $store.tierlist.dragOverTarget?.side === 'left'"
              class="tier-drop-indicator-line indicator-left"
              :style="\`--indicator-accent: \${$store.settings.accentColor || '#00f0ff'}; --indicator-glow: \${$store.settings.disableGlowEffects ? 'transparent' : ($store.settings.glowColor || $store.settings.accentColor || '#00f0ff')};\`"
              x-cloak></div>

            <!-- Indicador de Inserción Láser Cyber (Lado Derecho) -->
            <div x-show="$store.tierlist.isDragging && $store.tierlist.dragOverTarget?.tierId === tier.id && $store.tierlist.dragOverTarget?.index === item.index && $store.tierlist.dragOverTarget?.side === 'right'"
              class="tier-drop-indicator-line indicator-right"
              :style="\`--indicator-accent: \${$store.settings.accentColor || '#00f0ff'}; --indicator-glow: \${$store.settings.disableGlowEffects ? 'transparent' : ($store.settings.glowColor || $store.settings.accentColor || '#00f0ff')};\`"
              x-cloak></div>

            <!-- Indicador de Inserción Láser Cyber (Arriba - Divisor Horizontal) -->
            <div x-show="$store.tierlist.isDragging && $store.tierlist.dragOverTarget?.tierId === tier.id && $store.tierlist.dragOverTarget?.index === item.index && $store.tierlist.dragOverTarget?.side === 'top'"
              class="tier-drop-indicator-h-line indicator-top"
              :style="\`--indicator-accent: \${$store.settings.accentColor || '#00f0ff'}; --indicator-glow: \${$store.settings.disableGlowEffects ? 'transparent' : ($store.settings.glowColor || $store.settings.accentColor || '#00f0ff')};\`"
              x-cloak></div>

            <!-- Indicador de Inserción Láser Cyber (Abajo - Divisor Horizontal) -->
            <div x-show="$store.tierlist.isDragging && $store.tierlist.dragOverTarget?.tierId === tier.id && $store.tierlist.dragOverTarget?.index === item.index && $store.tierlist.dragOverTarget?.side === 'bottom'"
              class="tier-drop-indicator-h-line indicator-bottom"
              :style="\`--indicator-accent: \${$store.settings.accentColor || '#00f0ff'}; --indicator-glow: \${$store.settings.disableGlowEffects ? 'transparent' : ($store.settings.glowColor || $store.settings.accentColor || '#00f0ff')};\`"
              x-cloak></div>

            <!-- Caso 1: Ficha de Operativo (Personaje con Insignias Modificadoras) -->
            <template x-if="item.type === 'character'">
              <div class="tier-operative-token relative group/char shrink-0 p-1 cursor-pointer flex flex-col items-center select-none"
                x-data="{
                  quickMenuPos: '',
                  updateBoardMenuPos() {
                    const rect = this.$el.getBoundingClientRect();
                    const w = $store.tierlist.hasLongTierLabels ? 240 : 196;
                    const left = Math.max(8, Math.min(window.innerWidth - w - 8, rect.left + rect.width / 2 - w / 2));
                    const openUp = rect.bottom + 280 > window.innerHeight && rect.top > 240;
                    this.quickMenuPos = openUp
                      ? ('position: fixed; z-index: 999950; left: ' + Math.round(left) + 'px; bottom: ' + Math.round(window.innerHeight - rect.top + 8) + 'px;')
                      : ('position: fixed; z-index: 999950; left: ' + Math.round(left) + 'px; top: ' + Math.round(rect.bottom + 8) + 'px;');
                  }
                }"
                @mouseenter="$store.tierlist.hoveredCharId = item.char.id"
                @mouseleave="if ($store.tierlist.hoveredCharId === item.char.id) $store.tierlist.hoveredCharId = null"
                :class="[
                  $store.tierlist.isItemDimmedOnDrag(item.char.id) ? 'opacity-35 scale-95' : '',
                  $store.tierlist.isCharacterSelected(item.char.id) ? 'scale-105 z-20' : '',
                  $store.tierlist.isBoardQuickMenuOpen(item.char.id) ? 'z-50' : ''
                ]"
                draggable="false"
                @pointerdown="$store.tierlist.beginPointerDrag($event, item.char.id, { type: 'tier', tierId: tier.id, index: item.index })"
                @click.stop="$store.tierlist.handleTokenClick($event, item.char.id, () => { if ($store.tierlist.selectedToolId) $store.tierlist.handleCharacterClick(item.char.id); else $store.tierlist.selectSingleCharacter(item.char.id, 'tier:' + tier.id); }, 'tier:' + tier.id)"
                @contextmenu.prevent="updateBoardMenuPos(); $store.tierlist.toggleBoardQuickMenu(item.char.id)"
                :title="\`\${item.char.name || 'Sin Nombre'}\${item.char.role || item.char.basics?.role ? ' • ' + (item.char.role || item.char.basics?.role) : ''}\${item.modifiers?.length ? ' [' + item.modifiers.map(m => m.symbol).join(', ') + ']' : ''} (Clic: seleccionar · Ctrl+Clic: múltiple · Shift+Clic: rango · Clic derecho: opciones)\`">

                <!-- Avatar Wrapper (Avatar + Marco de Steam) -->
                <div class="relative shrink-0 flex items-center justify-center"
                  :style="$store.tierlist.getTokenWrapperStyle(item.char)">

                  <!-- Checkmark badge de Selección Múltiple -->
                  <template x-if="$store.tierlist.isCharacterSelected(item.char.id)">
                    <div data-export-ignore="true" class="absolute -top-1.5 -right-1.5 z-40 w-5 h-5 rounded-full flex items-center justify-center font-black border-2 border-black animate-scale-in"
                      :style="$store.tierlist.getMultiselectBadgeStyle()">
                      <i data-lucide="check" class="w-3.5 h-3.5 stroke-[3]"></i>
                    </div>
                  </template>

                  <!-- Caja Interna del Avatar -->
                  <div
                    class="tier-token-avatar-box overflow-hidden flex items-center justify-center relative"
                    :class="[$store.tierlist.getTokenAvatarBoxClass(item.char), $store.tierlist.getTokenAvatarBoxSizeClass(item.char)]"
                    :style="[ $store.tierlist.getTokenAvatarBoxStyle(item.char), $store.tierlist.getTokenSelectionBoxStyle(item.char.id) ].filter(Boolean).join('; ')">

                    <template
                      x-if="item.char.basics?.useIconForPfp ? Boolean(item.char.basics?.iconDataUrl || item.char.basics?.avatarDataUrl) : Boolean(item.char.basics?.avatarDataUrl || item.char.basics?.iconDataUrl)">
                      <div class="relative w-full h-full flex items-center justify-center"
                        x-data="{ imgLoaded: false }"
                        x-init="$nextTick(() => { if ($refs.boardImg?.complete && $refs.boardImg?.naturalWidth > 0) imgLoaded = true; })">
                        <div x-show="!imgLoaded" data-export-ignore="true"
                          class="absolute inset-0 flex items-center justify-center bg-[#090c12]/80 pointer-events-none z-10">
                          ${renderSatelliteRing('w-5 h-5')}
                        </div>
                        <img x-ref="boardImg"
                          :src="item.char.basics?.useIconForPfp ? (item.char.basics?.iconDataUrl || item.char.basics?.avatarDataUrl) : (item.char.basics?.avatarDataUrl || item.char.basics?.iconDataUrl)"
                          :class="[$store.tierlist.getTokenImageClass(item.char), 'transition-opacity duration-150', imgLoaded ? 'opacity-100' : 'opacity-0']"
                          @load="imgLoaded = true; $store.tierlist.captureImageRatio(item.char, $el)"
                          @error="imgLoaded = true"
                          draggable="false"
                          :style="$store.tierlist.getTokenImageStyle(item.char)"
                          crossorigin="anonymous" loading="lazy" decoding="async" alt="" />
                      </div>
                    </template>

                    <template
                      x-if="!(item.char.basics?.useIconForPfp ? Boolean(item.char.basics?.iconDataUrl || item.char.basics?.avatarDataUrl) : Boolean(item.char.basics?.avatarDataUrl || item.char.basics?.iconDataUrl))">
                      <span class="w-full h-full flex items-center justify-center bg-[#090c12]/80 font-title font-black"
                        :style="\`font-size: \${Math.round(($store.tierlist.tokenSize || 72) * 0.32)}px;\`"
                        :class="item.char.isTemplate ? 'text-amber-300' : (item.char.isGuest ? 'text-violet-300' : 'text-white/90')"
                        x-text="(item.char.name || '?').charAt(0).toUpperCase()"></span>
                    </template>

                    <!-- Etiqueta PLANTILLA para personajes de TierMaker / plantilla web -->
                    <template x-if="$store.tierlist.shouldShowTemplateBadge(item.char)">
                      <span
                        class="absolute top-0.5 left-0.5 px-1 py-0.2 rounded text-[7px] font-mono font-black bg-amber-500 text-black z-20 shadow-md border border-amber-300/40 pointer-events-none">PLANTILLA</span>
                    </template>

                    <!-- Etiqueta INVITADO para personajes manuales creados por el usuario -->
                    <template x-if="$store.tierlist.shouldShowGuestBadge(item.char)">
                      <span
                        class="absolute top-0.5 left-0.5 px-1 py-0.2 rounded text-[7px] font-mono font-black bg-violet-600 text-white z-20 shadow-md border border-violet-300/40 pointer-events-none">INVITADO</span>
                    </template>
                  </div>

                  <!-- Marco de Avatar de Steam Superpuesto (solo si el avatar es cuadrado perfecto 1:1) -->
                  <template x-if="$store.characters.canRenderTierlistSteamFrame(item.char, $store.tierlist.tokenAspectRatio)">
                    <img :src="item.char.basics.avatarFrame.url" class="steam-avatar-frame-overlay pointer-events-none"
                      crossorigin="anonymous" alt="" />
                  </template>

                  <!-- Banner de Nombre SUPERPUESTO (solo si nameplateStyle === 'overlay') -->
                  <template x-if="($store.tierlist.nameplateStyle || 'below') === 'overlay'">
                    <div
                      class="tier-token-nameplate absolute bottom-0 inset-x-0 px-1 pt-2 pb-0.5 pointer-events-none z-30"
                      :class="item.char.basics?.avatarFrame?.url || item.char.basics?.avatarShape === 'square' ? 'rounded-b-none' : 'rounded-b-xl'">
                      <p class="font-mono text-center text-white truncate font-black leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,1)]"
                        :style="\`font-size: \${Math.max(8, Math.min(11, Math.round(($store.tierlist.tokenSize || 72) * 0.13)))}px;\`"
                        x-text="item.char.name || 'Operativo'"></p>
                    </div>
                  </template>
                </div>

                <!-- Banner de Nombre DEBAJO del Avatar (DEFAULT: los marcos y banners de Steam quedan 100% visibles y libres!) -->
                <template x-if="($store.tierlist.nameplateStyle || 'below') === 'below'">
                  <div class="tier-token-nameplate-below mt-1 w-full px-1 py-0.5 rounded-md text-center pointer-events-none transition-all"
                    :style="$store.tierlist.getTokenNameplateBelowStyle(item.char)">
                    <p class="font-mono text-white font-black truncate leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,1)]"
                      :style="\`font-size: \${Math.max(8, Math.min(11, Math.round(($store.tierlist.tokenSize || 72) * 0.13)))}px;\`"
                      x-text="item.char.name || 'Operativo'"></p>
                  </div>
                </template>

                <!-- Insignias Modificadoras Asignadas (SIEMPRE VISIBLES por encima de avatares y marcos de Steam) -->
                <div class="tier-character-badges" style="z-index: 45 !important;" x-show="item.modifiers?.length > 0">
                  <template x-for="mod in item.modifiers" :key="mod.id">
                    <span class="tier-modifier-badge"
                      :style="\`color: \${mod.color} !important; border-color: \${mod.color} !important; box-shadow: 0 3px 12px rgba(0,0,0,0.95), 0 0 10px \${mod.color}88 !important; text-shadow: 0 0 8px \${mod.color}; font-size: \${(mod.symbol || '').length <= 2 ? '11px' : ((mod.symbol || '').length <= 4 ? '9px' : ((mod.symbol || '').length <= 6 ? '7.5px' : '6.5px'))} !important; letter-spacing: \${(mod.symbol || '').length >= 5 ? '-0.05em' : 'normal'} !important; max-width: 60px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;\`"
                      :title="\`\${mod.symbol} — \${mod.name}: Haz clic para retirar\`"
                      @click.stop="$store.tierlist.removeCharacterModifier(item.char.id, mod.id)">
                      <span x-text="mod.symbol"></span>
                    </span>
                  </template>
                </div>


                <!-- Menú Flotante Rápido de Reasignación en el Tablero (Teletransportado a body para nunca ocultarse detrás de otros tokens) -->
                <template x-if="$store.tierlist.isBoardQuickMenuOpen(item.char.id)">
                  <template x-teleport="body">
                  <div @click.outside="$store.tierlist.closeBoardQuickMenu()"
                    @keydown.escape.window="$store.tierlist.closeBoardQuickMenu()"
                    x-transition:enter="transition ease-out duration-150"
                    x-transition:enter-start="opacity-0 scale-95"
                    x-transition:enter-end="opacity-100 scale-100"
                    class="tierlist-dropdown-surface p-2.5 rounded-2xl shadow-2xl text-xs flex flex-col gap-2 select-none"
                    :style="'background-color: #0b0f19 !important; ' + quickMenuPos"
                    :class="$store.tierlist.hasLongTierLabels ? 'w-56 sm:w-60' : 'w-48'">
                    
                    <div class="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold px-1 text-center border-b border-white/10 pb-1 flex items-center justify-between">
                      <span class="truncate max-w-[120px]" x-text="item.char.name || 'Operativo'"></span>
                      <span class="text-[9px] text-slate-400 font-normal">Reasignar</span>
                    </div>

                    <div class="grid gap-1.5 max-h-48 overflow-y-auto custom-scrollbar p-0.5"
                      :class="$store.tierlist.hasLongTierLabels ? 'grid-cols-2' : 'grid-cols-3'">
                      <template x-for="t in $store.tierlist.tiers" :key="t.id">
                        <button type="button" @click="$store.tierlist.assignCharacter(item.char.id, t.id)"
                          class="h-8 px-1.5 py-0.5 rounded-lg flex items-center justify-center text-center transition-transform hover:scale-105 active:scale-95 cursor-pointer shadow-sm border border-white/20 text-white overflow-hidden relative"
                          :class="t.id === tier.id ? 'ring-2 ring-white scale-105' : ''"
                          :style="\`background: \${$store.tierlist.getTierBackground(t)};\`"
                          :title="t.label">
                          <span class="w-full pointer-events-none font-title font-black uppercase block text-xs"
                            :style="$store.tierlist.getQuickMenuLabelStyle(t)"
                            x-text="t.label"></span>
                        </button>
                      </template>
                    </div>

                    <div class="pt-1 border-t border-white/10 flex flex-col gap-1">
                      <button type="button" @click="$store.tierlist.unassignCharacter(item.char.id)"
                        class="w-full py-1 px-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white font-mono text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                        <i data-lucide="rotate-ccw" class="w-3 h-3 text-cyan-400"></i>
                        <span>Devolver al banco</span>
                      </button>
                      
                      <template x-if="item.char.isGuest">
                        <button type="button" @click="$store.tierlist.promoteGuestToOfficial(item.char.id); $store.tierlist.closeBoardQuickMenu()"
                          class="w-full py-1 px-2 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 font-mono text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          title="Convertir este invitado en una ficha oficial guardada en la base de datos">
                          <i data-lucide="sparkles" class="w-3 h-3 text-emerald-300"></i>
                          <span>Convertir en Ficha Oficial</span>
                        </button>
                      </template>
                      
                      <template x-if="item.char.isGuest">
                        <button type="button" @click="$store.tierlist.editGuestCharacter(item.char.id); $store.tierlist.closeBoardQuickMenu()"
                          class="w-full py-1 px-2 rounded-lg bg-violet-600/25 hover:bg-violet-600/40 border border-violet-500/40 text-violet-200 font-mono text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                          <i data-lucide="crop" class="w-3 h-3 text-violet-300"></i>
                          <span>Editar / Encuadrar</span>
                        </button>
                      </template>
                    </div>
                  </div>
                  </template>
                </template>

                <!-- Botón de Quitar Rápido (✕) en Hover con Aura Carmesí -->
                <button type="button" data-export-ignore="true" @click.stop="$store.tierlist.unassignCharacter(item.char.id)"
                  x-show="!$store.tierlist.isCharacterSelected(item.char.id)"
                  class="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center opacity-0 group-hover/char:opacity-100 transition-all shadow-[0_0_10px_rgba(244,63,94,0.6)] hover:scale-110 cursor-pointer z-30 border border-white/30"
                  title="Devolver al banco de personajes">
                  <i data-lucide="x" class="w-3 h-3"></i>
                </button>
              </div>
            </template>

            <!-- Caso 2: Operador de Fila / Relación / Delimitador de Englobado -->
            <template x-if="item.type === 'operator'">
              <div :class="(item.tool?.isRowDivider || item.tool?.id === 'op_hr') ? 'w-full block' : 'shrink-0 flex items-center justify-center'">

                <!-- Sub-caso 2A: Delimitador de Englobamiento (Brazo de Corchete o Paréntesis) -->
                <template x-if="item.tool?.bracketSide">
                  <div class="tier-bracket-wrapper relative group/op shrink-0 flex items-center justify-center select-none cursor-grab active:cursor-grabbing px-0.5 py-1 transition-transform"
                    :class="[
                      $store.tierlist.draggingCharId === item.rawId ? 'opacity-35 scale-95' : '',
                      $store.tierlist.isCharacterSelected(item.rawId) ? 'scale-105 z-20' : ''
                    ]"
                    draggable="false"
                    @pointerdown="$store.tierlist.beginPointerDrag($event, item.rawId, { type: 'tier', tierId: tier.id, index: item.index })"
                    @mouseenter="$store.tierlist.hoveredCharId = item.rawId"
                    @mouseleave="if ($store.tierlist.hoveredCharId === item.rawId) $store.tierlist.hoveredCharId = null"
                    @click.stop="$store.tierlist.handleTokenClick($event, item.rawId, null, 'tier:' + tier.id)"
                    :title="\`\${item.tool?.symbol} (\${item.tool?.name || 'Delimitador'}): \${item.tool?.desc || ''} (Clic o Shift+Clic para seleccionar · Backspace para borrar)\`">

                    <!-- Badge de Selección Múltiple -->
                    <template x-if="$store.tierlist.isCharacterSelected(item.rawId)">
                      <div class="absolute -top-1.5 -right-1.5 z-40 w-4 h-4 rounded-full flex items-center justify-center font-black border-2 border-black animate-scale-in"
                        :style="$store.tierlist.getMultiselectBadgeStyle()">
                        <i data-lucide="check" class="w-2.5 h-2.5 stroke-[3]"></i>
                      </div>
                    </template>

                    <!-- Brazo Delimitador con Aura y Borde Direccional -->
                    <div class="tier-bracket-frame"
                      :class="{
                        'tier-bracket-open': item.tool?.bracketSide === 'open' && (item.tool?.id.includes('bracket') || item.tool?.id === 'ctx_combo'),
                        'tier-bracket-close': item.tool?.bracketSide === 'close' && item.tool?.id.includes('bracket'),
                        'tier-paren-open': item.tool?.bracketSide === 'open' && (item.tool?.id.includes('paren') || item.tool?.id === 'ctx_cond'),
                        'tier-paren-close': item.tool?.bracketSide === 'close' && item.tool?.id.includes('paren')
                      }"
                      :style="\`--bracket-color: \${item.tool?.color || '#38bdf8'}; \${$store.tierlist.isCharacterSelected(item.rawId) ? $store.tierlist.getTokenSelectionBoxStyle(item.rawId) : ''}\`">

                      <!-- Notchs visuales en los extremos del brazo -->
                      <span class="tier-bracket-notch notch-top"></span>

                      <!-- Símbolo / Glifo Central de Apertura o Cierre -->
                      <span class="tier-bracket-symbol font-mono font-black text-2xl sm:text-3xl leading-none"
                        :style="\`color: \${item.tool?.color || '#38bdf8'};\`"
                        x-text="item.tool?.symbol"></span>

                      <!-- Etiqueta micro de tipo (PKG / CND) - se oculta en modo symbol -->
                      <span x-show="($store.tierlist.operatorDisplayMode || 'symbol') !== 'symbol'"
                        class="tier-bracket-tag"
                        :style="\`color: \${item.tool?.color || '#38bdf8'};\`"
                        x-text="(item.tool?.id.includes('bracket') || item.tool?.id === 'ctx_combo') ? 'PKG' : 'CND'"></span>

                      <span class="tier-bracket-notch notch-bottom"></span>
                    </div>

                    <!-- Botón de Quitar Delimitador (✕) -->
                    <button type="button" data-export-ignore="true" @click.stop="$store.tierlist.removeRowItem(tier.id, item.index)"
                      x-show="!$store.tierlist.isCharacterSelected(item.rawId)"
                      class="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center opacity-0 group-hover/op:opacity-100 transition-all shadow-[0_0_8px_rgba(244,63,94,0.6)] hover:scale-110 cursor-pointer z-30 border border-white/30"
                      :title="\`Eliminar \${item.tool?.symbol} de la fila\`">
                      <i data-lucide="x" class="w-2.5 h-2.5"></i>
                    </button>
                  </div>
                </template>

                <!-- Sub-caso 2B: Operador Estándar de Relación (Conector =, >, ≈, —, etc.) -->
                <template x-if="!item.tool?.bracketSide && !item.tool?.isRowDivider && item.tool?.id !== 'op_hr'">
                  <div class="tier-operator-chip relative group/op shrink-0 flex flex-col items-center justify-center select-none cursor-grab active:cursor-grabbing p-1 transition-transform"
                    :class="[
                      $store.tierlist.draggingCharId === item.rawId ? 'opacity-35 scale-95' : '',
                      $store.tierlist.isCharacterSelected(item.rawId) ? 'scale-105 z-20' : ''
                    ]"
                    draggable="false"
                    @pointerdown="$store.tierlist.beginPointerDrag($event, item.rawId, { type: 'tier', tierId: tier.id, index: item.index })"
                    @mouseenter="$store.tierlist.hoveredCharId = item.rawId"
                    @mouseleave="if ($store.tierlist.hoveredCharId === item.rawId) $store.tierlist.hoveredCharId = null"
                    @click.stop="$store.tierlist.handleTokenClick($event, item.rawId, null, 'tier:' + tier.id)"
                    :title="\`\${item.tool?.symbol} (\${item.tool?.name || 'Operador'}): \${item.tool?.desc || ''} (Clic o Shift+Clic para seleccionar · Backspace para borrar)\`">

                    <!-- Badge de Selección Múltiple -->
                    <template x-if="$store.tierlist.isCharacterSelected(item.rawId)">
                      <div class="absolute -top-1.5 -right-1.5 z-40 w-4 h-4 rounded-full flex items-center justify-center font-black border-2 border-black animate-scale-in"
                        :style="$store.tierlist.getMultiselectBadgeStyle()">
                        <i data-lucide="check" class="w-2.5 h-2.5 stroke-[3]"></i>
                      </div>
                    </template>

                    <!-- Modo 1: Tarjeta / Bloque Completo (Caja + Fondo + Borde + Nombre) -->
                    <template x-if="($store.tierlist.operatorDisplayMode || 'symbol') === 'card'">
                      <div class="h-14 sm:h-16 px-2.5 sm:px-3 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all shadow-md backdrop-blur-md group-hover/op:scale-105"
                        :style="\`background-color: \${item.tool?.bg || ('rgba(' + ($store.settings.rgbChannels || '0, 240, 255') + ', 0.15)')}; border-color: \${item.tool?.border || ($store.settings.accentColor || '#00f0ff') + '66'}; box-shadow: 0 0 14px \${(item.tool?.color || $store.settings.accentColor || '#00f0ff')}33; \${$store.tierlist.isCharacterSelected(item.rawId) ? $store.tierlist.getTokenSelectionBoxStyle(item.rawId) : ''}\`">
                        <span class="font-mono font-black text-xl sm:text-2xl leading-none drop-shadow-[0_0_8px_rgba(0,0,0,0.8)]"
                          :style="\`color: \${item.tool?.color || ($store.settings.accentColor || '#00f0ff')};\`"
                          x-text="item.tool?.symbol || '?'"></span>
                        <span class="text-[7.5px] font-mono uppercase tracking-wider font-bold opacity-75 max-w-[70px] truncate text-center"
                          :style="\`color: \${item.tool?.color || ($store.settings.accentColor || '#00f0ff')};\`"
                          x-text="(item.tool?.name || '').split('/')[0].trim()"></span>
                      </div>
                    </template>

                    <!-- Modo 2: Solo Símbolo (Minimalista, sin caja contenedora ni texto) -->
                    <template x-if="($store.tierlist.operatorDisplayMode || 'symbol') === 'symbol'">
                      <div class="px-2 sm:px-2.5 py-1.5 rounded-lg flex items-center justify-center transition-all group-hover/op:scale-110 min-w-[32px] sm:min-w-[40px] max-w-[96px] overflow-hidden"
                        :style="\`\${$store.tierlist.isCharacterSelected(item.rawId) ? $store.tierlist.getTokenSelectionBoxStyle(item.rawId) : ''}\`">
                        <span class="font-mono font-black leading-none select-none tracking-tight truncate"
                          :style="\`color: \${item.tool?.color || ($store.settings.accentColor || '#00f0ff')}; filter: drop-shadow(0 0 8px \${(item.tool?.color || $store.settings.accentColor || '#00f0ff')}88); font-size: \${(item.tool?.symbol || '').length <= 2 ? '1.75rem' : ((item.tool?.symbol || '').length <= 4 ? '1.25rem' : ((item.tool?.symbol || '').length <= 6 ? '0.95rem' : '0.8rem'))}; letter-spacing: \${(item.tool?.symbol || '').length >= 6 ? '-0.04em' : 'normal'};\`"
                          x-text="item.tool?.symbol || '?'"></span>
                      </div>
                    </template>

                    <!-- Botón de Quitar Operador (✕) -->
                    <button type="button" data-export-ignore="true" @click.stop="$store.tierlist.removeRowItem(tier.id, item.index)"
                      x-show="!$store.tierlist.isCharacterSelected(item.rawId)"
                      class="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center opacity-0 group-hover/op:opacity-100 transition-all shadow-[0_0_8px_rgba(244,63,94,0.6)] hover:scale-110 cursor-pointer z-30 border border-white/30"
                      title="Eliminar este operador de la fila">
                      <i data-lucide="x" class="w-2.5 h-2.5"></i>
                    </button>
                  </div>
                </template>

                <!-- Sub-caso 2C: Divisor de Campo Horizontal (Línea Divisoria al 100% de Ancho) -->
                <template x-if="item.tool?.isRowDivider || item.tool?.id === 'op_hr'">
                  <div class="tier-horizontal-divider-row w-full group/hr relative flex items-center select-none cursor-grab active:cursor-grabbing py-2 px-1 transition-all"
                    :class="[
                      $store.tierlist.draggingCharId === item.rawId ? 'opacity-35 scale-[0.99]' : '',
                      $store.tierlist.isCharacterSelected(item.rawId) ? 'ring-2 ring-cyan-400 rounded-xl py-3 z-20' : ''
                    ]"
                    draggable="false"
                    @pointerdown="$store.tierlist.beginPointerDrag($event, item.rawId, { type: 'tier', tierId: tier.id, index: item.index })"
                    @mouseenter="$store.tierlist.hoveredCharId = item.rawId"
                    @mouseleave="if ($store.tierlist.hoveredCharId === item.rawId) $store.tierlist.hoveredCharId = null"
                    @click.stop="$store.tierlist.handleTokenClick($event, item.rawId, null, 'tier:' + tier.id)"
                    title="Línea divisoria horizontal (Divide en 2 campos · Clic para nombrar o editar · Backspace para eliminar)">

                    <!-- Badge de Selección Múltiple -->
                    <template x-if="$store.tierlist.isCharacterSelected(item.rawId)">
                      <div class="absolute -top-2 -left-2 z-40 w-4 h-4 rounded-full flex items-center justify-center font-black border-2 border-black animate-scale-in"
                        :style="$store.tierlist.getMultiselectBadgeStyle()">
                        <i data-lucide="check" class="w-2.5 h-2.5 stroke-[3]"></i>
                      </div>
                    </template>

                    <!-- Caso A: Si NO tiene nombre asignado -> Solo una línea recta continua de extremo a extremo -->
                    <template x-if="!$store.tierlist.getDividerLabel(item.rawId)">
                      <div class="w-full relative flex items-center justify-center py-1">
                        <!-- Línea Recta Continua Cyber -->
                        <div class="h-[2px] w-full rounded-full transition-all"
                          :style="\`background: linear-gradient(90deg, transparent 0%, \${item.tool?.color || '#00f0ff'}88 15%, \${item.tool?.color || '#00f0ff'} 50%, \${item.tool?.color || '#00f0ff'}88 85%, transparent 100%); box-shadow: 0 0 10px \${item.tool?.color || '#00f0ff'}88;\`"></div>

                        <!-- Botón flotante al pasar el cursor para poder ponerle nombre -->
                        <button type="button" data-export-ignore="true" @click.stop="$store.tierlist.promptRenameDivider(item.rawId)"
                          class="absolute opacity-0 group-hover/hr:opacity-100 px-3 py-0.5 rounded-full bg-black/85 hover:bg-black border border-cyan-400/50 text-[10px] font-mono text-cyan-300 font-bold tracking-wider transition-all shadow-[0_0_12px_rgba(0,240,255,0.4)] hover:scale-105 flex items-center gap-1.5 cursor-pointer z-10 backdrop-blur-md"
                          title="Hacer clic para ponerle nombre a este separador">
                          <i data-lucide="pencil" class="w-2.5 h-2.5 text-cyan-400"></i>
                          <span>Nombrar sección</span>
                        </button>
                      </div>
                    </template>

                    <!-- Caso B: Si TIENE nombre asignado -> Línea izquierda + Etiqueta limpia con el nombre + Línea derecha -->
                    <template x-if="$store.tierlist.getDividerLabel(item.rawId)">
                      <div class="w-full relative flex items-center justify-between">
                        <!-- Línea Láser Izquierda -->
                        <div class="h-[2px] flex-1 rounded-full transition-all"
                          :style="\`background: linear-gradient(90deg, transparent 0%, \${item.tool?.color || '#00f0ff'}88 35%, \${item.tool?.color || '#00f0ff'} 100%); box-shadow: 0 0 10px \${item.tool?.color || '#00f0ff'}88;\`"></div>

                        <!-- Nodo Central Táctico HUD con Título Personalizado (SIN ===) -->
                        <div @click.stop="$store.tierlist.promptRenameDivider(item.rawId)"
                          class="mx-3 px-3.5 py-1 rounded-full border flex items-center gap-2 backdrop-blur-md shadow-lg transition-transform hover:scale-105 cursor-pointer group/badge"
                          :style="\`background-color: \${item.tool?.bg || 'rgba(0, 240, 255, 0.12)'}; border-color: \${item.tool?.border || 'rgba(0, 240, 255, 0.5)'}; box-shadow: 0 0 14px \${item.tool?.color || '#00f0ff'}44; \${$store.tierlist.isCharacterSelected(item.rawId) ? $store.tierlist.getTokenSelectionBoxStyle(item.rawId) : ''}\`"
                          title="Clic para editar nombre (o dejarlo en blanco para volver a línea recta)">
                          <span class="font-mono font-black text-xs tracking-wider uppercase" :style="\`color: \${item.tool?.color || '#00f0ff'};\`"
                            x-text="$store.tierlist.getDividerLabel(item.rawId)"></span>
                          <i data-export-ignore="true" data-lucide="pencil" class="w-2.5 h-2.5 opacity-40 group-hover/badge:opacity-100 transition-opacity" :style="\`color: \${item.tool?.color || '#00f0ff'};\`"></i>
                        </div>

                        <!-- Línea Láser Derecha -->
                        <div class="h-[2px] flex-1 rounded-full transition-all"
                          :style="\`background: linear-gradient(90deg, \${item.tool?.color || '#00f0ff'} 0%, \${item.tool?.color || '#00f0ff'}88 65%, transparent 100%); box-shadow: 0 0 10px \${item.tool?.color || '#00f0ff'}88;\`"></div>
                      </div>
                    </template>

                    <!-- Botón Quitar Línea (✕) -->
                    <button type="button" data-export-ignore="true" @click.stop="$store.tierlist.removeRowItem(tier.id, item.index)"
                      x-show="!$store.tierlist.isCharacterSelected(item.rawId)"
                      class="ml-2 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center opacity-0 group-hover/hr:opacity-100 transition-all shadow-[0_0_8px_rgba(244,63,94,0.7)] hover:scale-110 cursor-pointer z-30 border border-white/30 shrink-0"
                      title="Eliminar esta línea divisoria">
                      <i data-lucide="x" class="w-3 h-3"></i>
                    </button>
                  </div>
                </template>

              </div>
            </template>
          </div>
        </template>

        <!-- Guía visual si la fila está vacía -->
        <div data-export-ignore="true" x-show="!$store.settings.hideTierlistRowGuides && ($store.tierlist.getTierRowItems(tier.id)).length === 0"
          class="tier-empty-guide rounded-xl flex items-center gap-2 text-slate-400 font-mono select-none"
          :class="($store.app.tierRowMinHeight && $store.app.tierRowMinHeight < 76) ? 'px-2.5 py-1 text-[11px]' : 'px-4 py-3 text-xs'">
          <i data-lucide="plus-circle" class="w-4 h-4 text-cyan-400/60 shrink-0"></i>
          <span>// Arrastra operativos o herramientas de calificación a este rango</span>
        </div>
      </div>

      <!-- Zona Central Alternativa: Modo Colapsado / Achicado (Resumen Compacto) -->
      <div x-show="$store.tierlist.isTierCollapsed(tier.id)"
        class="tier-collapsed-lane flex-1 px-3 sm:px-4 flex items-center justify-between gap-3 cursor-pointer select-none transition-all hover:bg-white/[0.03]"
        :style="\`background-color: rgba(0, 0, 0, \${Math.min(0.6, (($store.tierlist.rowOpacity ?? 40) * 0.4) / 100)}); min-height: 48px;\`"
        @dragover.prevent="$store.tierlist.handleTierDropzoneDragOver($event, tier.id)"
        @drop.prevent.stop="$store.tierlist.handleDropOnTier($event, tier.id)"
        @click="$store.tierlist.toggleTierCollapse(tier.id)"
        title="Clic para desplegar y expandir este rango">
        
        <div class="flex items-center gap-3 overflow-hidden px-0.5">
          <!-- Avatares miniatura solapados (sin -space-x-2 para evitar el recorte causado por <template x-for>) -->
          <template x-if="$store.tierlist.getTierCharacters(tier.id).length > 0">
            <div class="flex items-center shrink-0 py-1 px-0.5">
              <template x-for="(char, charIdx) in $store.tierlist.getTierCharacters(tier.id).slice(0, 8)" :key="char.id">
                <div class="w-7 h-7 rounded-md border border-white/25 ring-1 ring-black/75 shadow-md bg-transparent overflow-hidden flex items-center justify-center shrink-0 relative hover:z-20 hover:scale-125 transition-transform"
                  :style="charIdx > 0 ? 'margin-left: -6px;' : ''"
                  :title="char.name || 'Sin nombre'">
                  <template x-if="$store.tierlist.getCharacterAvatar(char)">
                    <img :src="$store.tierlist.getCharacterAvatar(char)" class="w-full h-full object-cover object-top" alt="" />
                  </template>
                  <template x-if="!$store.tierlist.getCharacterAvatar(char)">
                    <span class="w-full h-full flex items-center justify-center bg-slate-900/85 text-[10px] font-title font-black text-white/80" x-text="(char.name || '?').charAt(0).toUpperCase()"></span>
                  </template>
                </div>
              </template>
              <template x-if="$store.tierlist.getTierCharacters(tier.id).length > 8">
                <div class="w-7 h-7 rounded-md border border-white/25 ring-1 ring-black/75 shadow-md bg-white/10 backdrop-blur-sm flex items-center justify-center shrink-0 z-10 text-[9px] font-mono font-bold text-slate-300"
                  style="margin-left: -6px;"
                  x-text="\`+\${$store.tierlist.getTierCharacters(tier.id).length - 8}\`"
                  :title="\`Y \${$store.tierlist.getTierCharacters(tier.id).length - 8} operativos más en este rango\`">
                </div>
              </template>
            </div>
          </template>

          <!-- Texto descriptivo del resumen -->
          <div x-show="!$store.settings.hideTierlistRowGuides"
            class="flex items-center gap-2 text-xs font-mono text-slate-400 min-w-0">
            <!-- Nombre del rango si es largo para máxima legibilidad -->
            <template x-if="tier.label && tier.label.length > 5">
              <span class="text-white/90 font-bold truncate max-w-[150px] sm:max-w-[260px]" :title="tier.label" x-text="tier.label"></span>
            </template>
            <template x-if="tier.label && tier.label.length > 5">
              <span class="text-slate-600 hidden sm:inline">·</span>
            </template>
            <span class="text-slate-300 font-semibold shrink-0"
              x-text="$store.tierlist.getTierCharacterCount(tier.id) === 0 ? 'Rango vacío' : \`\${$store.tierlist.getTierCharacterCount(tier.id)} \${$store.tierlist.getTierCharacterCount(tier.id) === 1 ? 'operativo' : 'operativos'}\`"></span>
            <span class="text-slate-600 hidden sm:inline">·</span>
            <span class="text-slate-500 text-[11px] hidden sm:inline shrink-0">Clic para expandir</span>
          </div>
        </div>

        <!-- Espacio reservado para el botón mini pestaña a la derecha -->
        <div class="w-24 shrink-0 pointer-events-none"></div>
      </div>

      <!-- Lado Derecho: Dock de Controles de Fila (grilla fija compacta 4x2 cuando hay alto personalizado para arrastre 100% libre sin saltos) -->
      <div data-export-ignore="true" x-show="!$store.tierlist.isTierCollapsed(tier.id)"
        class="tier-controls-dock shrink-0 select-none"
        :class="$store.app.tierRowMinHeight
          ? 'tier-dock-4col'
          : 'w-10 sm:w-12 flex flex-col items-center justify-center gap-1 sm:gap-1.5 p-1 sm:p-1.5'"
        :style="\`background-color: rgba(6, 8, 11, \${Math.min(1, (($store.tierlist.rowOpacity ?? 40) * 0.7) / 100)});\`">

        <!-- Subir Fila -->
        <button type="button" @click="$store.tierlist.moveTier(tier.id, -1)" :disabled="tierIndex === 0"
          class="tier-control-btn" title="Mover nivel hacia arriba">
          <i data-lucide="chevron-up" class="w-4 h-4"></i>
        </button>

        <!-- Bajar Fila -->
        <button type="button" @click="$store.tierlist.moveTier(tier.id, 1)"
          :disabled="tierIndex === $store.tierlist.tiers.length - 1" class="tier-control-btn"
          title="Mover nivel hacia abajo">
          <i data-lucide="chevron-down" class="w-4 h-4"></i>
        </button>

        <!-- Seleccionar todos en la fila (personajes + operadores) -->
        <button type="button" @click="$store.tierlist.selectAllInTier(tier.id)"
          :disabled="(tier.characterIds || []).length === 0"
          class="tier-control-btn" title="Seleccionar todos los elementos de este rango (para mover o borrar con Backspace)">
          <i data-lucide="check-square" class="w-3.5 h-3.5 text-cyan-400"></i>
        </button>

        <!-- Ordenar Rango A-Z -->
        <button type="button" @click.stop="$store.tierlist.sortTierItemsAlphabetical(tier.id)"
          :disabled="($store.tierlist.getTierCharacters(tier.id)).length <= 1"
          class="tier-control-btn" title="Ordenar operativos de este rango alfabéticamente (A-Z)">
          <i data-lucide="arrow-down-a-z" class="w-3.5 h-3.5 text-cyan-300"></i>
        </button>

        <!-- Limpiar Operadores/Conectores -->
        <button type="button" @click="$store.tierlist.clearTierOperators(tier.id)"
          :disabled="!$store.tierlist.hasTierOperators(tier.id)"
          class="tier-control-btn"
          title="Limpiar conectores (=, >, ≈, ≥...) de este rango sin mover los personajes">
          <i data-lucide="eraser" class="w-3.5 h-3.5 text-cyan-400"></i>
        </button>

        <!-- Limpiar Insignias de Personajes -->
        <button type="button" @click="$store.tierlist.clearTierModifiers(tier.id)"
          :disabled="!$store.tierlist.hasTierModifiers(tier.id)"
          class="tier-control-btn"
          title="Retirar todas las insignias de los personajes de este rango">
          <i data-lucide="badge-x" class="w-3.5 h-3.5 text-amber-400"></i>
        </button>

        <!-- Vaciar Fila -->
        <button type="button" @click="$store.tierlist.clearTier(tier.id)" class="tier-control-btn btn-reset"
          title="Vaciar esta fila (regresa los personajes al banco)">
          <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
        </button>

        <!-- Eliminar Fila -->
        <button type="button" @click="$store.tierlist.confirmRemoveTier(tier.id)"
          :disabled="$store.tierlist.tiers.length <= 1" class="tier-control-btn btn-trash"
          title="Eliminar este nivel">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>

    </div>
  </template>

  <!-- Botón para Añadir Rango al pie del Tablero -->
  <div data-export-ignore="true" class="p-2.5 bg-black/50 border-t border-white/10 flex items-center justify-center rounded-b-2xl">
    <button type="button" @click="$store.tierlist.addTier(); $nextTick(() => $store.tierlist.refreshIcons())"
      class="w-full py-2.5 px-4 rounded-xl border border-dashed border-cyan-400/40 hover:border-cyan-400 bg-cyan-500/5 hover:bg-cyan-500/15 text-cyan-300 hover:text-white text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer group shadow-sm">
      <i data-lucide="plus-circle" class="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform"></i>
      <span>Añadir Nuevo Rango</span>
    </button>
  </div>

</div>

<!-- ──── CAJA DE HERRAMIENTAS DE CALIFICACIÓN (Opcional desde Configuración) ──── -->
<div x-show="!$store.tierlist.isZenMode && $store.settings.enableTierlistToolbox" x-cloak
  :style="{ order: $store.tierlist.toolboxPosition === 'top' ? 1 : 2 }"
  class="w-full">

  <div class="tierlist-cyber-panel w-full rounded-2xl border shadow-lg transition-all"
    style="background-color: var(--bg-panel, #14161e); border-color: var(--wiki-border-strong, rgba(255,255,255,0.12));">

    <!-- Cabecera compacta de 1 fila -->
    <div class="px-3.5 py-2.5 flex items-center justify-between gap-2.5 flex-wrap">
      <!-- Izquierda: Título + Herramienta activa -->
      <div class="flex items-center gap-2.5 min-w-0 flex-wrap">
        <button type="button" @click="$store.tierlist.toggleRatingToolbox()"
          class="flex items-center gap-2 text-left cursor-pointer group">
          <i data-lucide="wrench" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
          <span class="text-xs sm:text-sm font-semibold tracking-wide" style="color: var(--wiki-text-main);">
            Herramientas
          </span>
        </button>

        <!-- Pill compacto de herramienta activa -->
        <div x-show="$store.tierlist.selectedToolId" x-cloak
          class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[11px] font-mono select-none"
          :style="{
            backgroundColor: ($store.tierlist.getRatingTool($store.tierlist.selectedToolId)?.color || 'var(--wiki-accent)') + '1f',
            borderColor: ($store.tierlist.getRatingTool($store.tierlist.selectedToolId)?.color || 'var(--wiki-accent)') + '66',
            color: $store.tierlist.getRatingTool($store.tierlist.selectedToolId)?.color || 'var(--wiki-accent)'
          }">
          <span class="font-black" x-text="$store.tierlist.getRatingTool($store.tierlist.selectedToolId)?.symbol"></span>
          <span class="hidden sm:inline opacity-90"
            x-text="($store.tierlist.getRatingTool($store.tierlist.selectedToolId)?.name || '').split('/')[0].trim()"></span>
          <template x-if="$store.tierlist.selectedToolId === 'ctx_combo'">
            <span class="text-[10px] opacity-80"
              x-text="$store.tierlist.bracketPairStep?.ctx_combo === 'close' ? '· cerrar ]' : '· abrir ['"></span>
          </template>
          <template x-if="$store.tierlist.selectedToolId === 'ctx_cond'">
            <span class="text-[10px] opacity-80"
              x-text="$store.tierlist.bracketPairStep?.ctx_cond === 'close' ? '· cerrar )' : '· abrir ('"></span>
          </template>
          <button type="button" @click="$store.tierlist.clearSelectedTool()"
            class="ml-0.5 opacity-70 hover:opacity-100 cursor-pointer"
            title="Soltar herramienta (Esc)">
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>
      </div>

      <!-- Derecha: Acciones esenciales -->
      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" @click="$store.tierlist.openCreateCustomToolModal()"
          class="px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer hover:bg-white/[0.06]"
          style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); color: var(--wiki-accent);"
          title="Crear conector o insignia propia">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          <span>Crear</span>
        </button>

        <!-- Menú secundario (⋯) para no sobrecargar la barra -->
        <div class="relative" x-data="{ openToolActions: false }">
          <button type="button" @click="openToolActions = !openToolActions"
            class="p-1.5 rounded-lg border transition-colors cursor-pointer hover:bg-white/[0.06]"
            style="border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);"
            title="Opciones de la caja de herramientas">
            <i data-lucide="more-horizontal" class="w-4 h-4"></i>
          </button>

          <div x-show="openToolActions" @click.outside="openToolActions = false" x-cloak
            class="absolute right-0 top-full mt-1.5 w-52 p-1.5 rounded-xl border shadow-2xl z-40 text-xs space-y-1"
            style="background-color: var(--bg-panel, #14161e); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14));">

            <!-- Modo de operadores -->
            <div class="px-2 py-1.5 space-y-1">
              <span class="text-[10px] font-medium uppercase tracking-wider block" style="color: var(--wiki-text-muted);">
                Estilo en fila
              </span>
              <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border text-[11px]"
                style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                <button type="button" @click="$store.tierlist.setOperatorDisplayMode('symbol')"
                  class="py-1 rounded text-center font-semibold cursor-pointer"
                  :style="($store.tierlist.operatorDisplayMode || 'symbol') === 'symbol' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                  Símbolo
                </button>
                <button type="button" @click="$store.tierlist.setOperatorDisplayMode('card')"
                  class="py-1 rounded text-center font-semibold cursor-pointer"
                  :style="$store.tierlist.operatorDisplayMode === 'card' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                  Bloque
                </button>
              </div>
            </div>

            <div class="border-t my-1" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));"></div>

            <button type="button" @click="$store.tierlist.toggleToolboxPosition(); openToolActions = false"
              class="w-full px-2.5 py-1.5 rounded-lg text-left flex items-center gap-2 transition-colors cursor-pointer hover:bg-white/[0.06]"
              style="color: var(--wiki-text-main);">
              <i :data-lucide="$store.tierlist.toolboxPosition === 'top' ? 'arrow-down-to-line' : 'arrow-up-to-line'" class="w-3.5 h-3.5 opacity-75"></i>
              <span x-text="$store.tierlist.toolboxPosition === 'top' ? 'Mover abajo del tablero' : 'Mover arriba del tablero'"></span>
            </button>

            <button type="button" @click="$store.tierlist.confirmClearAllBoardOperators(); openToolActions = false"
              class="w-full px-2.5 py-1.5 rounded-lg text-left flex items-center gap-2 text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer">
              <i data-lucide="eraser" class="w-3.5 h-3.5"></i>
              <span>Limpiar conectores</span>
            </button>
          </div>
        </div>

        <!-- Expandir / Colapsar -->
        <button type="button" @click="$store.tierlist.toggleRatingToolbox()"
          class="px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer hover:bg-white/[0.06]"
          style="border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);">
          <svg x-show="$store.tierlist.showRatingToolbox" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
          <svg x-show="!$store.tierlist.showRatingToolbox" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          <span x-text="$store.tierlist.showRatingToolbox ? 'Ocultar' : 'Abrir'"></span>
        </button>
      </div>
    </div>

    <!-- Bandeja compacta de herramientas -->
    <div x-show="$store.tierlist.showRatingToolbox" class="px-3.5 pb-3.5 pt-2.5 border-t space-y-3"
      style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">

      <!-- Barra de categorías + buscador -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex items-center gap-1 flex-wrap" x-init="$nextTick(() => $store.tierlist.refreshIcons())">
          <template x-for="cat in [
            { id: 'all', label: 'Todas' },
            { id: 'relation', label: 'Relación' },
            { id: 'subtier', label: 'Sub-niveles' },
            { id: 'context', label: 'Contexto' },
            { id: 'meta', label: 'Meta' },
            { id: 'custom', label: 'Propios', count: ($store.tierlist.customRatingTools || []).length }
          ]" :key="cat.id">
            <button type="button" @click="$store.tierlist.setToolboxCategoryFilter(cat.id)"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
              :style="$store.tierlist.toolboxCategoryFilter === cat.id
                ? 'background: var(--wiki-accent); color: #111; font-weight: 600;'
                : 'color: var(--wiki-text-muted);'">
              <span x-text="cat.label"></span>
              <template x-if="cat.count !== undefined && cat.count > 0">
                <span class="text-[10px] opacity-75" x-text="'(' + cat.count + ')'"></span>
              </template>
            </button>
          </template>
        </div>

        <div class="relative w-full sm:w-44 shrink-0">
          <i data-lucide="search" class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50"></i>
          <input type="text" x-model="$store.tierlist.toolboxSearchQuery"
            placeholder="Filtrar..."
            class="w-full pl-8 pr-6 py-1 rounded-lg border text-xs focus:outline-none transition-colors"
            style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-main);" />
          <button x-show="$store.tierlist.toolboxSearchQuery" @click="$store.tierlist.toolboxSearchQuery = ''"
            class="absolute right-2 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer">
            <i data-lucide="x" class="w-3 h-3"></i>
          </button>
        </div>
      </div>

      <!-- Grupo 1: Relación (Conectores en fila) -->
      <div x-show="['all', 'relation'].includes($store.tierlist.toolboxCategoryFilter) && $store.tierlist.getRatingToolsForDisplay('relation').length > 0"
        class="space-y-1.5">
        <div class="text-[10px] font-semibold uppercase tracking-wider" style="color: var(--wiki-text-muted);">
          Relación <span class="font-normal opacity-70">· entre fichas</span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <template x-for="tool in $store.tierlist.getRatingToolsForDisplay('relation')" :key="tool.id">
            <button type="button"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-grab active:cursor-grabbing select-none hover:brightness-110"
              :class="$store.tierlist.selectedToolId === tool.id ? 'ring-2' : ''"
              :style="{
                backgroundColor: tool.bg,
                borderColor: $store.tierlist.selectedToolId === tool.id ? tool.color : tool.border,
                '--tw-ring-color': tool.color
              }"
              :title="tool.name + ' — ' + tool.desc"
              draggable="true"
              @dragstart="$store.tierlist.startDragTool($event, tool.id)"
              @dragend="$store.tierlist.endDrag()"
              @click="$store.tierlist.toggleSelectTool(tool.id)">
              <span class="font-mono font-black text-sm leading-none" :style="{ color: tool.color }" x-text="tool.symbol"></span>
              <span class="text-[11px] font-medium text-white/90" x-text="tool.name.split('/')[0].trim()"></span>
            </button>
          </template>
        </div>
      </div>

      <!-- Grupo 2: Sub-niveles (Insignias) -->
      <div x-show="['all', 'subtier'].includes($store.tierlist.toolboxCategoryFilter) && $store.tierlist.getRatingToolsForDisplay('subtier').length > 0"
        class="space-y-1.5">
        <div class="text-[10px] font-semibold uppercase tracking-wider" style="color: var(--wiki-text-muted);">
          Sub-niveles <span class="font-normal opacity-70">· sobre personaje</span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <template x-for="tool in $store.tierlist.getRatingToolsForDisplay('subtier')" :key="tool.id">
            <button type="button"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-grab active:cursor-grabbing select-none hover:brightness-110"
              :class="$store.tierlist.selectedToolId === tool.id ? 'ring-2' : ''"
              :style="{
                backgroundColor: tool.bg,
                borderColor: $store.tierlist.selectedToolId === tool.id ? tool.color : tool.border,
                '--tw-ring-color': tool.color
              }"
              :title="tool.name + ' — ' + tool.desc"
              draggable="true"
              @dragstart="$store.tierlist.startDragTool($event, tool.id)"
              @dragend="$store.tierlist.endDrag()"
              @click="$store.tierlist.toggleSelectTool(tool.id)">
              <span class="font-mono font-black text-sm leading-none" :style="{ color: tool.color }" x-text="tool.symbol"></span>
              <span class="text-[11px] font-medium text-white/90" x-text="tool.name.split('/')[0].trim()"></span>
            </button>
          </template>
        </div>
      </div>

      <!-- Grupo 3: Contexto y Agrupaciones -->
      <div x-show="['all', 'context'].includes($store.tierlist.toolboxCategoryFilter) && $store.tierlist.getRatingToolsForDisplay('context').length > 0"
        class="space-y-1.5">
        <div class="text-[10px] font-semibold uppercase tracking-wider" style="color: var(--wiki-text-muted);">
          Contexto y grupos
        </div>
        <div class="flex flex-wrap gap-1.5">
          <template x-for="tool in $store.tierlist.getRatingToolsForDisplay('context')" :key="tool.id">
            <div class="inline-flex items-center rounded-lg border overflow-hidden transition-all select-none"
              :class="$store.tierlist.selectedToolId === tool.id ? 'ring-2' : ''"
              :style="{
                backgroundColor: tool.bg,
                borderColor: $store.tierlist.selectedToolId === tool.id ? tool.color : tool.border,
                '--tw-ring-color': tool.color
              }">
              <button type="button"
                class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs cursor-grab active:cursor-grabbing hover:brightness-110"
                :title="tool.name + ' — ' + tool.desc"
                draggable="true"
                @dragstart="$store.tierlist.startDragTool($event, tool.id)"
                @dragend="$store.tierlist.endDrag()"
                @click="$store.tierlist.toggleSelectTool(tool.id)">
                <span class="font-mono font-black text-sm leading-none" :style="{ color: tool.color }" x-text="tool.symbol"></span>
                <span class="text-[11px] font-medium text-white/90" x-text="tool.name.split('/')[0].trim()"></span>
              </button>

              <!-- Botones directos compactos para [ / ] -->
              <template x-if="tool.id === 'ctx_combo'">
                <div class="flex items-center border-l border-white/10" @click.stop>
                  <button type="button" draggable="true"
                    @dragstart.stop="$store.tierlist.startDragTool($event, 'ctx_bracket_open')"
                    @click.stop="$store.tierlist.selectSubTool('ctx_bracket_open')"
                    class="px-1.5 py-1.5 text-[11px] font-mono font-black text-sky-300 hover:bg-sky-500/20 cursor-grab"
                    title="Abrir corchete [">[</button>
                  <button type="button" draggable="true"
                    @dragstart.stop="$store.tierlist.startDragTool($event, 'ctx_bracket_close')"
                    @click.stop="$store.tierlist.selectSubTool('ctx_bracket_close')"
                    class="px-1.5 py-1.5 text-[11px] font-mono font-black text-sky-300 hover:bg-sky-500/20 cursor-grab border-l border-white/10"
                    title="Cerrar corchete ]">]</button>
                </div>
              </template>

              <!-- Botones directos compactos para ( / ) -->
              <template x-if="tool.id === 'ctx_cond'">
                <div class="flex items-center border-l border-white/10" @click.stop>
                  <button type="button" draggable="true"
                    @dragstart.stop="$store.tierlist.startDragTool($event, 'ctx_paren_open')"
                    @click.stop="$store.tierlist.selectSubTool('ctx_paren_open')"
                    class="px-1.5 py-1.5 text-[11px] font-mono font-black text-purple-300 hover:bg-purple-500/20 cursor-grab"
                    title="Abrir paréntesis (">(</button>
                  <button type="button" draggable="true"
                    @dragstart.stop="$store.tierlist.startDragTool($event, 'ctx_paren_close')"
                    @click.stop="$store.tierlist.selectSubTool('ctx_paren_close')"
                    class="px-1.5 py-1.5 text-[11px] font-mono font-black text-purple-300 hover:bg-purple-500/20 cursor-grab border-l border-white/10"
                    title="Cerrar paréntesis )">)</button>
                </div>
              </template>
            </div>
          </template>
        </div>
      </div>

      <!-- Grupo 4: Meta y Trading -->
      <div x-show="['all', 'meta'].includes($store.tierlist.toolboxCategoryFilter) && $store.tierlist.getRatingToolsForDisplay('meta').length > 0"
        class="space-y-1.5">
        <div class="text-[10px] font-semibold uppercase tracking-wider" style="color: var(--wiki-text-muted);">
          Meta y tendencias
        </div>
        <div class="flex flex-wrap gap-1.5">
          <template x-for="tool in $store.tierlist.getRatingToolsForDisplay('meta')" :key="tool.id">
            <button type="button"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-grab active:cursor-grabbing select-none hover:brightness-110"
              :class="$store.tierlist.selectedToolId === tool.id ? 'ring-2' : ''"
              :style="{
                backgroundColor: tool.bg,
                borderColor: $store.tierlist.selectedToolId === tool.id ? tool.color : tool.border,
                '--tw-ring-color': tool.color
              }"
              :title="tool.name + ' — ' + tool.desc"
              draggable="true"
              @dragstart="$store.tierlist.startDragTool($event, tool.id)"
              @dragend="$store.tierlist.endDrag()"
              @click="$store.tierlist.toggleSelectTool(tool.id)">
              <span class="font-mono font-black text-sm leading-none" :style="{ color: tool.color }" x-text="tool.symbol"></span>
              <span class="text-[11px] font-medium text-white/90" x-text="tool.name.split('/')[0].trim()"></span>
            </button>
          </template>
        </div>
      </div>

      <!-- Grupo 5: Personalizados -->
      <div x-show="['all', 'custom'].includes($store.tierlist.toolboxCategoryFilter) && ($store.tierlist.getRatingToolsForDisplay('custom').length > 0 || $store.tierlist.toolboxCategoryFilter === 'custom')"
        class="space-y-1.5">
        <div class="text-[10px] font-semibold uppercase tracking-wider" style="color: var(--wiki-text-muted);">
          Propios
        </div>
        <div class="flex flex-wrap gap-1.5">
          <template x-for="tool in $store.tierlist.getRatingToolsForDisplay('custom')" :key="tool.id">
            <div class="inline-flex items-center rounded-lg border overflow-hidden transition-all select-none"
              :class="$store.tierlist.selectedToolId === tool.id ? 'ring-2' : ''"
              :style="{
                backgroundColor: tool.bg,
                borderColor: $store.tierlist.selectedToolId === tool.id ? tool.color : tool.border,
                '--tw-ring-color': tool.color
              }">
              <button type="button"
                class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs cursor-grab active:cursor-grabbing hover:brightness-110"
                :title="(tool.name || tool.symbol) + (tool.desc ? ' — ' + tool.desc : '')"
                draggable="true"
                @dragstart="$store.tierlist.startDragTool($event, tool.id)"
                @dragend="$store.tierlist.endDrag()"
                @click="$store.tierlist.toggleSelectTool(tool.id)">
                <span class="font-mono font-black text-xs leading-none" :style="{ color: tool.color }" x-text="tool.symbol"></span>
                <span class="text-[11px] font-medium text-white/90 max-w-[110px] truncate" x-text="tool.name"></span>
              </button>
              <div class="flex items-center border-l border-white/10" @click.stop>
                <button type="button" @click.stop="$store.tierlist.openEditCustomToolModal(tool.id)"
                  class="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                  title="Editar">
                  <i data-lucide="pencil" class="w-3 h-3"></i>
                </button>
                <button type="button" @click.stop="$store.tierlist.deleteCustomRatingTool(tool.id, true)"
                  class="p-1.5 text-rose-300 hover:text-rose-100 hover:bg-rose-500/20 cursor-pointer border-l border-white/10"
                  title="Eliminar">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              </div>
            </div>
          </template>

          <button type="button" @click="$store.tierlist.openCreateCustomToolModal()"
            class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed text-[11px] font-medium transition-colors cursor-pointer hover:bg-white/[0.05]"
            style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.2)); color: var(--wiki-text-muted);">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i>
            <span>Nuevo</span>
          </button>
        </div>
      </div>

      <!-- Estado vacío al buscar -->
      <div x-show="$store.tierlist.toolboxSearchQuery && !$store.tierlist.getRatingToolsForDisplay('relation').length && !$store.tierlist.getRatingToolsForDisplay('subtier').length && !$store.tierlist.getRatingToolsForDisplay('context').length && !$store.tierlist.getRatingToolsForDisplay('meta').length && !$store.tierlist.getRatingToolsForDisplay('custom').length"
        class="py-4 text-center text-xs space-y-1.5" style="color: var(--wiki-text-muted);">
        <p>Sin resultados para «<span class="font-semibold" style="color: var(--wiki-text-main);" x-text="$store.tierlist.toolboxSearchQuery"></span>».</p>
        <button type="button" @click="$store.tierlist.toolboxSearchQuery = ''; $store.tierlist.toolboxCategoryFilter = 'all'"
          class="text-[11px] underline cursor-pointer" style="color: var(--wiki-accent);">
          Limpiar filtro
        </button>
      </div>

    </div>
  </div>
</div>

</div>

`;
}
