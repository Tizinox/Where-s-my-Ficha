/**
 * @file src/ui/views/tierlist/index.ts
 * Pantalla Principal: Creador de Tier List (Cyber HUD Rework) y sus subcomponentes.
 */

import { renderTierlistHeader } from './tierlistHeader';
import { renderTierlistBoard } from './tierlistBoard';
import { renderTierlistPool } from './tierlistPool';
import { renderTierlistMultiselectBar } from './tierlistMultiselectBar';
import { renderModalTierlistGuest } from './modalTierlistGuest';
import { renderModalTierlistBatchGuests } from './modalTierlistBatchGuests';
import { renderModalTierlistLists } from './modalTierlistLists';
import { renderModalTierlistIconPicker } from './modalTierlistIconPicker';
import { renderModalTierlistTierEditor } from './modalTierlistTierEditor';
import { renderModalTierlistTiermaker } from './modalTierlistTiermaker';
import { renderModalTierlistConfirm } from './modalTierlistConfirm';
import { renderModalTierlistDividerTitle } from './modalTierlistDividerTitle';
import { renderModalTierlistCustomTool } from './modalTierlistCustomTool';

const TIERLIST_MODAL_ENTRIES = [
  { cond: '$store.tierlist.showAddGuestModal', render: renderModalTierlistGuest },
  { cond: '$store.tierlist.showBatchGuestsModal', render: renderModalTierlistBatchGuests },
  { cond: '$store.tierlist.showListsModal', render: renderModalTierlistLists },
  { cond: '$store.tierlist.showIconPickerModal', render: renderModalTierlistIconPicker },
  { cond: 'Boolean($store.tierlist.colorPickerTierId)', render: renderModalTierlistTierEditor },
  { cond: '$store.tierlist.showTierMakerModal', render: renderModalTierlistTiermaker },
  { cond: '$store.tierlist.confirmDialog?.isOpen', render: renderModalTierlistConfirm },
  { cond: '$store.tierlist.dividerTitleModal?.isOpen', render: renderModalTierlistDividerTitle },
  { cond: '$store.tierlist.showCustomToolModal', render: renderModalTierlistCustomTool },
] as const;

export function renderTierlistView(): string {
  const modalsHtml = TIERLIST_MODAL_ENTRIES.map(
    ({ cond, render }) => `<template x-if="${cond}">\n${render()}\n</template>`,
  ).join('\n');

  return `<!-- ==============================================================
     PANTALLA PRINCIPAL: CREADOR DE TIER LIST [CYBER HUD REWORK]
     ============================================================== -->
<main id="main-tierlist-view" role="main" aria-label="Creador de Tier List"
  class="tierlist-fullscreen-view col-span-full w-full min-h-screen bg-transparent px-3 sm:px-6 lg:px-8 py-6 pb-40 flex flex-col items-center justify-start overflow-y-auto relative"
  :class="{ 'has-pattern-bg': $store.settings.tierlistBgMode === 'pattern', '!pt-2 !pb-12': $store.tierlist.isZenMode }" style="grid-column: 1 / -1; grid-row: 2;"
  @click="
    if ($store.tierlist.selectedCount > 0 && !$store.tierlist.isDragging && !$event.ctrlKey && !$event.metaKey && !$event.shiftKey) {
      const targetEl = $event.target;
      const isInteractive = targetEl?.closest?.('button, a, input, select, textarea, label, [role=button], [role=dialog], [aria-modal=true], [contenteditable=true], .tier-operative-token, #tierlist-multiselect-floating-bar, .tierlist-dropdown-surface, .custom-dropdown-menu, .cyber-color-popover, #tierlist-board-header-icon, .tier-monument, .tier-monument-resizer, .tier-monument-height-resizer, .tier-row-resize-handle');
      if (!isInteractive) {
        $store.tierlist.clearSelectedCharacters();
      }
    }
  "
  @keydown.ctrl.z.window.prevent="$store.app.activeView === 'tierlist' && $store.tierlist.undo()"
  @keydown.ctrl.y.window.prevent="$store.app.activeView === 'tierlist' && $store.tierlist.redo()"
  @keydown.ctrl.shift.z.window.prevent="$store.app.activeView === 'tierlist' && $store.tierlist.redo()"
  @keydown.window="$store.app.activeView === 'tierlist' && $store.tierlist.handleGlobalKeydown($event)"
  @paste.window="$store.app.activeView === 'tierlist' && $store.tierlist.handleGlobalPaste($event)"
  x-show="$store.app.activeView === 'tierlist'" x-cloak>
  <template x-if="$store.app.isViewVisited('tierlist')">
  <div class="w-full flex flex-col items-center">
  <!-- Pinned Viewport Wallpaper / Fondo HUD de la Tier List (solo montado mientras la vista está activa para liberar memoria GPU al volver al Panel Principal) -->
  <template x-if="$store.app.activeView === 'tierlist'">
  <div class="fixed inset-0 z-0 pointer-events-none overflow-hidden w-screen h-screen"
    style="transform: translateZ(0);">
    <div class="absolute inset-0" style="background-color: var(--wiki-bg-outer, #07090d);"></div>

    <template x-if="$store.settings.tierlistBgMode === 'pattern'">
      <div class="absolute inset-0 pointer-events-none"
        style="background-image: radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--wiki-accent, #C8AA6E) 6%, transparent) 0%, transparent 65%), linear-gradient(to right, color-mix(in srgb, var(--wiki-text-main, #f1f5f9) 4.5%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--wiki-text-main, #f1f5f9) 4.5%, transparent) 1px, transparent 1px); background-size: 100% 100%, 28px 28px, 28px 28px;">
      </div>
    </template>

    <template x-if="$store.settings.tierlistBgMode === 'custom' && $store.settings.tierlistBgUrl">
      <div class="relative w-full h-full overflow-hidden">
        <template x-if="$store.settings.isAnimatedBg($store.settings.tierlistBgUrl)">
          <canvas x-animated-bg="$store.settings.tierlistBgUrl"
            class="w-full h-full block pointer-events-none"
            :style="$store.settings.getTierlistBgStyle()"></canvas>
        </template>
        <template x-if="$store.settings.isVideoBg($store.settings.tierlistBgUrl)">
          <video x-bg-video="$store.settings.tierlistBgUrl"
            class="w-full h-full object-cover pointer-events-none"
            :style="$store.settings.getTierlistBgStyle()"></video>
        </template>
        <template x-if="!$store.settings.isSpecialBg($store.settings.tierlistBgUrl)">
          <img :src="$store.app.getOptimizedImageUrl($store.settings.tierlistBgUrl)"
            class="w-full h-full object-cover transition-opacity duration-300 pointer-events-none" fetchpriority="high" decoding="async"
            :style="$store.settings.getTierlistBgStyle()"
            alt="Fondo Tier List" />
        </template>
        <div class="absolute inset-0 pointer-events-none"
          :style="\`background-color: var(--wiki-bg-outer, #07090d); opacity: \${($store.settings.tierlistBgOpacity ?? 65) / 100};\`"></div>
      </div>
    </template>

    <template x-if="$store.settings.tierlistBgMode === 'sync'">
      <div class="relative w-full h-full overflow-hidden">
        <template x-if="$store.settings.dashboardBgMode === 'custom' && $store.settings.dashboardBgUrl">
          <div class="relative w-full h-full">
            <template x-if="$store.settings.isAnimatedBg($store.settings.dashboardBgUrl)">
              <canvas x-animated-bg="$store.settings.dashboardBgUrl"
                class="w-full h-full block pointer-events-none"
                :style="$store.settings.getDashboardBgStyle()"></canvas>
            </template>
            <template x-if="$store.settings.isVideoBg($store.settings.dashboardBgUrl)">
              <video x-bg-video="$store.settings.dashboardBgUrl"
                class="w-full h-full object-cover pointer-events-none"
                :style="$store.settings.getDashboardBgStyle()"></video>
            </template>
            <template x-if="!$store.settings.isSpecialBg($store.settings.dashboardBgUrl)">
              <img :src="$store.app.getOptimizedImageUrl($store.settings.dashboardBgUrl)"
                class="w-full h-full object-cover transition-opacity duration-300 pointer-events-none" fetchpriority="high" decoding="async"
                :style="$store.settings.getDashboardBgStyle()"
                alt="Fondo Sincronizado Tier List" />
            </template>
            <div class="absolute inset-0 pointer-events-none"
              :style="\`background-color: var(--wiki-bg-outer, #07090d); opacity: \${($store.settings.dashboardBgOpacity ?? 60) / 100};\`"></div>
          </div>
        </template>
        <template x-if="$store.settings.dashboardBgMode === 'dynamic' && ($store.characters.active?.basics?.bannerDataUrl || $store.characters.active?.presentation?.background?.image || $store.characters.list?.[0]?.basics?.bannerDataUrl)">
          <div class="relative w-full h-full">
            <img :src="$store.app.getOptimizedImageUrl($store.characters.active?.basics?.bannerDataUrl || $store.characters.active?.presentation?.background?.image || $store.characters.list?.[0]?.basics?.bannerDataUrl)"
              class="w-full h-full object-cover transition-opacity duration-300 pointer-events-none" fetchpriority="high" decoding="async"
              :style="$store.settings.getDashboardBgStyle()"
              alt="Fondo Dinámico Sincronizado Tier List" />
            <div class="absolute inset-0 pointer-events-none"
              :style="\`background-color: var(--wiki-bg-outer, #07090d); opacity: \${($store.settings.dashboardBgOpacity ?? 60) / 100};\`"></div>
          </div>
        </template>
        <template x-if="$store.settings.dashboardBgMode === 'pattern' || ($store.settings.dashboardBgMode === 'custom' && !$store.settings.dashboardBgUrl) || ($store.settings.dashboardBgMode === 'dynamic' && !$store.characters.active?.basics?.bannerDataUrl && !$store.characters.active?.presentation?.background?.image && !$store.characters.list?.[0]?.basics?.bannerDataUrl)">
          <div class="absolute inset-0 pointer-events-none"
            style="background-image: radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--wiki-accent, #C8AA6E) 6%, transparent) 0%, transparent 65%), linear-gradient(to right, color-mix(in srgb, var(--wiki-text-main, #f1f5f9) 4.5%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--wiki-text-main, #f1f5f9) 4.5%, transparent) 1px, transparent 1px); background-size: 100% 100%, 28px 28px, 28px 28px;">
          </div>
        </template>
      </div>
    </template>
  </div>
  </template>

  <!-- Contenedor Principal (Centrado y Max Width) -->
  <div class="w-full mx-auto flex flex-col relative z-10 transition-all duration-300"
    :class="$store.tierlist.isZenMode ? 'max-w-[1600px] gap-4' : 'max-w-[1440px] gap-6'">

    <!-- ──── Barra Superior Flotante en MODO ZEN ──── -->
    <div x-show="$store.tierlist.isZenMode" x-transition
      class="sticky top-2 z-[60] w-full flex items-center justify-between gap-3 p-3 rounded-xl border backdrop-blur-xl shadow-lg"
      style="background-color: color-mix(in srgb, var(--wiki-bg-elevated, #181a22) 94%, transparent); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16)); color: var(--wiki-text-main, #f0f1f5);">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border"
          style="background: var(--wiki-accent-dim); border-color: color-mix(in srgb, var(--wiki-accent) 45%, transparent); color: var(--wiki-accent);">
          <i data-lucide="trophy" class="w-4 h-4"></i>
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-sm sm:text-base font-title font-black tracking-wide truncate"
              style="color: var(--wiki-text-main);"
              x-text="$store.tierlist.activeListName || 'Clasificación General'"></h2>
            <span class="px-2 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider font-extrabold flex items-center gap-1"
              style="background: var(--wiki-accent-dim); color: var(--wiki-accent); border: 1px solid color-mix(in srgb, var(--wiki-accent) 45%, transparent);">
              <span class="w-1.5 h-1.5 rounded-full" :class="$store.tierlist.isZenMode ? 'animate-ping' : ''" style="background-color: var(--wiki-accent);"></span>
              <span>Modo Zen</span>
            </span>
          </div>
          <p class="text-[11px] font-mono truncate" style="color: var(--wiki-text-muted);">
            <strong style="color: var(--wiki-text-main);" x-text="$store.tierlist.assignedCount"></strong> operativos clasificados en <span x-text="\`\${$store.tierlist.tiers.length} rangos\`"></span>
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <button type="button" @click="$store.tierlist.toggleZenShowPool()"
          class="wiki-flat-btn text-xs font-mono font-semibold"
          :class="$store.tierlist.zenShowPool ? 'is-primary' : ''"
          title="Mostrar u ocultar banco de reserva en Modo Zen">
          <i data-lucide="users" class="w-4 h-4"></i>
          <span class="hidden sm:inline" x-text="$store.tierlist.zenShowPool ? 'Ocultar Banco' : 'Ver Banco'"></span>
        </button>

        <button type="button" @click="$store.tierlist.toggleNativeFullscreen()"
          class="wiki-flat-btn text-xs font-mono font-semibold"
          title="Alternar Pantalla Completa nativa (F11)">
          <i data-lucide="maximize-2" class="w-3.5 h-3.5"></i>
          <span class="hidden sm:inline">Pantalla Completa</span>
        </button>

        <button type="button" @click="$store.tierlist.toggleZenMode(false)"
          class="px-3 sm:px-4 py-1.5 rounded-lg font-mono font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
          style="background: var(--wiki-accent); color: var(--accent-text, #0B0F19);"
          title="Salir de Modo Zen (Tecla Esc o Z)">
          <i data-lucide="x" class="w-3.5 h-3.5 stroke-[2.5]"></i>
          <span>Salir</span>
          <kbd class="kbd-badge text-[9px] px-1 py-0.2 rounded font-mono hidden sm:inline"
            style="background: color-mix(in srgb, var(--accent-text, #0B0F19) 16%, transparent); color: var(--accent-text, #0B0F19);">ESC</kbd>
        </button>
      </div>
    </div>

    <!-- ──── Header Estándar de la Tier List (Oculto en Modo Zen) ──── -->
    <div x-show="!$store.tierlist.isZenMode" x-transition>
      ${renderTierlistHeader()}
    </div>

    <!-- Contenedor Reordenable: Tablero y Banco -->
    <div class="flex flex-col gap-6"
      :class="$store.tierlist.poolPosition === 'top' ? 'flex-col-reverse' : 'flex-col'">
      ${renderTierlistBoard()}

      <div x-show="!$store.tierlist.isZenMode || $store.tierlist.zenShowPool" x-transition
        :class="$store.tierlist.isPoolDocked
          ? ($store.tierlist.poolPosition === 'top' ? 'sticky top-2 z-30' : 'sticky bottom-2 z-30')
          : ''">
        ${renderTierlistPool()}
      </div>
    </div>

  </div>

  <!-- ════ MODALES DE SISTEMA DE TIER LIST ════ -->
  ${modalsHtml}

  <!-- ════ BARRA FLOTANTE DE SELECCIÓN MÚLTIPLE ════ -->
  ${renderTierlistMultiselectBar()}

  </div>
  </template>
</main>`;
}

