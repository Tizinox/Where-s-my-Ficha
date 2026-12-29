/**
 * @file src/ui/layout/sidebar.ts
 * Barra lateral de pestañas activas para fichas en modo Clásico.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

export function renderSidebar(): string {
  return `<!-- ==============================================================
       SIDEBAR — Lista de pestañas activas (Solo en Modo Editor)
       ============================================================== -->
    <!-- Backdrop táctil para cerrar el drawer en móvil (< 768px) -->
    <div id="mobile-sidebar-backdrop"
      x-show="$store.app.activeView === 'editor' && $store.characters.active?.sheetType === 'classic' && $store.app.mobileSidebarOpen"
      x-cloak
      x-transition.opacity.duration.200ms
      @click="$store.app.closeMobileSidebar()"
      @keydown.escape.window="$store.app.closeMobileSidebar()"
      class="md:hidden fixed inset-0 z-[9990] bg-black/65 backdrop-blur-[2px] no-print"
      aria-hidden="true"></div>

    <nav id="app-sidebar" aria-label="${escapeHtmlAttr(t('sheet.sidebar.navAria'))}" x-show="$store.app.activeView === 'editor' && $store.characters.active?.sheetType === 'classic'" x-cloak
      :class="{ 'is-mobile-open': $store.app.mobileSidebarOpen, 'is-desktop-collapsed': $store.app.desktopSidebarCollapsed }"
      :style="{ '--sidebar-width': ($store.app.sidebarWidth || 220) + 'px' }"
      @dragover.prevent
      @drop.prevent="$store.app.onSidebarDrop($event)">

      <!-- Resizer / Controlador de Arrastre para Expandir Ancho del Sidebar -->
      <div class="sidebar-resizer" :class="{ 'is-active': $store.app.isResizingSidebar }"
        @mousedown="$store.app.startSidebarResize($event)" @dblclick="$store.app.resetSidebarWidth()"
        title="${escapeHtmlAttr(t('sheet.sidebar.resizerTitle'))}">
        <div class="sidebar-resizer-handle"></div>
      </div>

      <div class="sidebar-inner">
        <!-- Cabecera exclusiva del Drawer móvil -->
        <div class="md:hidden flex items-center justify-between gap-2 px-3 py-2.5 border-b shrink-0"
          style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
          <span class="text-xs font-mono font-bold uppercase tracking-wider truncate"
            style="color: var(--wiki-text-main, #eef0f6);">${t('sheet.sidebar.mobileTitle')}</span>
          <button type="button"
            @click="$store.app.closeMobileSidebar()"
            class="p-1.5 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="${escapeHtmlAttr(t('sheet.sidebar.closeMobileAria'))}">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>

        <!-- Label sección -->
        <p class="sidebar-section-label">${t('sheet.sidebar.sections')}</p>

        <!-- ──── Pestañas activas ──── -->
        <template x-for="(tab, tIndex) in $store.app.activeTabObjects" :key="tab.id">
          <div role="button" tabindex="0" class="tab-btn group/tab select-none cursor-pointer" :style="{ '--tab-i': tIndex }" :class="{ 
            active: $store.app.currentTab === tab.id,
            'is-dragging': $store.app.draggedTabIndex === tIndex,
            'drag-over-top': $store.app.dragOverTabIndex === tIndex && $store.app.dragOverPosition === 'before',
            'drag-over-bottom': $store.app.dragOverTabIndex === tIndex && $store.app.dragOverPosition === 'after'
          }" :id="\`sidebar-tab-\${tab.id}\`" :data-sidebar-tab-id="tab.id" draggable="false"
          @pointerdown="$store.app.startTabPointerDrag($event, tIndex, tab.isCustom ? tab.label : $store.i18n.t(\`sheet.tabNames.\${tab.id}\`, { defaultValue: tab.label }))"
          @click="$store.app.setTab(tab.id)"
          @keydown.enter.prevent="$store.app.setTab(tab.id)"
          @keydown.space.prevent="$store.app.setTab(tab.id)"
          @keydown.alt.up.prevent="$store.app.moveTabUp(tIndex)"
          @keydown.alt.down.prevent="$store.app.moveTabDown(tIndex)"
          :aria-current="$store.app.currentTab === tab.id ? 'page' : undefined"
          title="${escapeHtmlAttr(t('sheet.sidebar.dragToReorderTitle'))}">

          <!-- Asa de arrastre -->
          <span
            class="tab-drag-handle opacity-0 group-hover/tab:opacity-70 hover:!opacity-100 transition-opacity -ml-1 mr-0.5 text-parchment-cream/50 cursor-grab active:cursor-grabbing pointer-events-none shrink-0"
            title="${escapeHtmlAttr(t('sheet.sidebar.dragHandleTitle'))}">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round">
              <circle cx="9" cy="12" r="1" />
              <circle cx="9" cy="5" r="1" />
              <circle cx="9" cy="19" r="1" />
              <circle cx="15" cy="12" r="1" />
              <circle cx="15" cy="5" r="1" />
              <circle cx="15" cy="19" r="1" />
            </svg>
          </span>

          <template x-if="tab.customIconUrl">
            <span class="w-4 h-4 shrink-0 overflow-hidden relative flex items-center justify-center pointer-events-none">
              <img :src="tab.customIconUrl" alt=""
                :class="tab.customIconIsGif ? '' : 'w-full h-full object-contain'"
                :style="tab.customIconIsGif ? (tab.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
            </span>
          </template>
          <template x-if="!tab.customIconUrl">
            <span :data-animate-icon="tab.icon" data-size="16" class="w-4 h-4 shrink-0 flex items-center justify-center pointer-events-none"
              :style="tab.isCustom && tab.accentColor ? \`color: \${tab.accentColor};\` : ''"></span>
          </template>
          <span class="truncate text-left flex-1 pointer-events-none" x-text="tab.isCustom ? tab.label : $store.i18n.t(\`sheet.tabNames.\${tab.id}\`, { defaultValue: tab.label })"></span>

          <!-- Medidor de Completitud de la Sección -->
          <span x-show="!$store.settings.hideTabFieldCounters"
            class="tab-completion-pill px-1.5 py-0.5 rounded text-[10px] font-medium tracking-tight pointer-events-none shrink-0"
            :class="(() => { const s = $store.characters.getTabCompletion(tab.id); return s.percent >= 100 ? 'bg-emerald-500/15 text-emerald-400' : s.percent > 0 ? 'bg-white/10 text-slate-300' : 'bg-white/5 text-white/35'; })()"
            x-text="\`\${$store.characters.getTabCompletion(tab.id).filled}/\${$store.characters.getTabCompletion(tab.id).total}\`"
            :title="$store.i18n.t('sheet.sidebar.completionTitle', { percent: $store.characters.getTabCompletion(tab.id).percent, filled: $store.characters.getTabCompletion(tab.id).filled, total: $store.characters.getTabCompletion(tab.id).total })"></span>

          <!-- Botón eliminar pestaña -->
          <button type="button" x-show="tab.id !== 'basics'" class="tab-remove p-0.5 rounded cursor-pointer hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors shrink-0"
            :aria-label="$store.i18n.t('sheet.sidebar.hideTabAria', { name: tab.isCustom ? tab.label : $store.i18n.t(\`sheet.tabNames.\${tab.id}\`, { defaultValue: tab.label }) })"
            :title="$store.i18n.t('sheet.sidebar.hideSectionTitle', { name: tab.isCustom ? tab.label : $store.i18n.t(\`sheet.tabNames.\${tab.id}\`, { defaultValue: tab.label }) })"
            draggable="false"
            @dragstart.stop.prevent
            @click.stop="$store.app.removeTab(tab.id)">
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
          <span x-show="tab.id === 'basics'" class="w-4 h-4 shrink-0 pointer-events-none" aria-hidden="true"></span>
        </div>
      </template>

      <div class="sidebar-divider"></div>

      <!-- ──── Botón [+ Añadir pestaña] con lista inline integrada (sin caja flotante) ──── -->
      <div class="mx-1" @click.away="$store.app.showAddTabMenu = false">
        <button id="btn-add-tab" type="button" class="tab-btn text-ink-slate hover:text-ink-teal w-full cursor-pointer justify-between"
          @click.stop="$store.app.showAddTabMenu = !$store.app.showAddTabMenu"
          :aria-expanded="$store.app.showAddTabMenu" aria-controls="add-tab-menu">
          <span class="flex items-center gap-2 min-w-0">
            <i data-lucide="plus-circle" class="w-4 h-4 shrink-0"></i>
            <span class="text-left font-semibold truncate">${t('sheet.sidebar.addTab')}</span>
          </span>
          <i data-lucide="chevron-down"
            class="w-3.5 h-3.5 shrink-0 opacity-60 transition-transform duration-150"
            :class="$store.app.showAddTabMenu ? 'rotate-180 opacity-100' : ''"></i>
        </button>

        <!-- Sub-lista inline sin caja ni desbordamiento -->
        <div id="add-tab-menu" class="add-tab-menu" x-show="$store.app.showAddTabMenu" x-cloak
          x-transition:enter="transition ease-out duration-150"
          x-transition:enter-start="opacity-0 -translate-y-1"
          x-transition:enter-end="opacity-100 translate-y-0"
          x-transition:leave="transition ease-in duration-100"
          x-transition:leave-start="opacity-100 translate-y-0"
          x-transition:leave-end="opacity-0 -translate-y-1">

          <!-- ACCIÓN PRINCIPAL: CREAR SECCIÓN PERSONALIZADA -->
          <button type="button"
            class="add-tab-item is-create w-full flex items-center gap-1.5 cursor-pointer transition-colors"
            @click.stop="$store.app.openCreateCustomTabModal()"
            title="${escapeHtmlAttr(t('sheet.sidebar.newSectionTitle'))}">
            <i data-lucide="folder-plus" class="w-3.5 h-3.5 shrink-0"></i>
            <span class="font-semibold truncate">${t('sheet.sidebar.newSection')}</span>
          </button>

          <!-- VER / COPIAR CATEGORÍAS DEL SISTEMA (SOLO LECTURA) -->
          <div x-data="{ showSysRefs: false }" class="pt-1 mt-1 border-t border-white/10 space-y-0.5">
            <button type="button"
              data-sidebar-system-blueprints-toggle="true"
              class="add-tab-item w-full flex items-center justify-between gap-1.5 cursor-pointer transition-colors"
              @click.stop="showSysRefs = !showSysRefs; if (showSysRefs) $nextTick(() => window.lucide?.createIcons?.({ root: $el.parentElement }))"
              title="${escapeHtmlAttr(t('sheet.sidebar.viewSystemTitle'))}">
              <div class="flex items-center gap-1.5 min-w-0">
                <i data-lucide="eye" class="w-3.5 h-3.5 shrink-0 opacity-80"></i>
                <span class="truncate">${t('sheet.sidebar.viewSystem')}</span>
              </div>
              <i data-lucide="chevron-down" class="w-3 h-3 shrink-0 opacity-60 transition-transform duration-150"
                :class="showSysRefs ? 'rotate-180 opacity-100' : ''"></i>
            </button>
            <div x-show="showSysRefs" x-cloak class="pl-2 space-y-0.5 max-h-48 overflow-y-auto custom-scrollbar">
              <template x-for="bp in $store.characters.getSystemTabBlueprints()" :key="bp.id">
                <button type="button"
                  data-sidebar-inspect-blueprint="true"
                  class="add-tab-item w-full flex items-center justify-between gap-1.5 cursor-pointer transition-colors"
                  @click.stop="$store.app.showAddTabMenu = false; $store.characters.openSystemBlueprintPreview(bp.id)"
                  :title="$store.i18n.t('sheet.sidebar.inspectBlueprintTitle', { name: $store.i18n.t(\`sheet.tabNames.\${bp.id}\`, { defaultValue: bp.label }) })">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="w-3.5 h-3.5 shrink-0 flex items-center justify-center"
                      :style="bp.accentColor ? \`color: \${bp.accentColor};\` : ''"
                      x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (bp.icon || 'layers') + '&quot; class=&quot;w-3.5 h-3.5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <span class="truncate" x-text="$store.i18n.t(\`sheet.tabNames.\${bp.id}\`, { defaultValue: bp.label })"></span>
                  </div>
                  <i data-lucide="eye" class="w-3 h-3 opacity-55 shrink-0"></i>
                </button>
              </template>
            </div>
          </div>

          <!-- SECCIÓN: RESTAURAR SECCIONES OCULTAS (solo si existen) -->
          <template x-if="$store.app.hiddenTabObjects.length > 0">
            <div class="pt-1.5 mt-1 space-y-0.5 border-t border-white/10">
              <span class="block px-2 py-0.5 text-[8.5px] font-mono text-slate-400/80 uppercase tracking-wider font-semibold">
                ${t('sheet.sidebar.restore')}
              </span>
              <template x-for="tab in $store.app.hiddenTabObjects" :key="tab.id">
                <button type="button" class="add-tab-item w-full flex items-center gap-1.5 cursor-pointer transition-colors"
                  @click="$store.app.addTab(tab.id)">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <template x-if="tab.customIconUrl">
                      <span class="w-3.5 h-3.5 shrink-0 overflow-hidden relative flex items-center justify-center pointer-events-none">
                        <img :src="tab.customIconUrl" alt=""
                          :class="tab.customIconIsGif ? '' : 'w-full h-full object-contain'"
                          :style="tab.customIconIsGif ? (tab.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
                      </span>
                    </template>
                    <template x-if="!tab.customIconUrl">
                      <span :data-animate-icon="tab.icon" data-size="14" class="w-3.5 h-3.5 shrink-0 flex items-center justify-center pointer-events-none" :style="tab.accentColor ? \`color: \${tab.accentColor};\` : ''"></span>
                    </template>
                    <span class="truncate" x-text="tab.isCustom ? tab.label : $store.i18n.t(\`sheet.tabNames.\${tab.id}\`, { defaultValue: tab.label })"></span>
                  </div>
                </button>
              </template>
            </div>
          </template>
        </div>
      </div>

      <div class="sidebar-divider"></div>

      <!-- Configuraciones -->
      <div class="px-2 pb-3 pt-1">
        <button id="btn-settings" class="tab-btn w-full text-ink-slate hover:text-accent-primary flex items-center justify-between"
          @click="$store.app.closeMobileSidebar(); $store.settings.openModal()"
          title="${escapeHtmlAttr(t('sheet.sidebar.settingsTitle'))}">
          <div class="flex items-center gap-2 min-w-0">
            <i data-lucide="settings" class="w-4 h-4 shrink-0"></i>
            <span class="text-left truncate">${t('sheet.sidebar.settings')}</span>
          </div>
          <kbd class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 shrink-0">Ctrl+,</kbd>
        </button>
      </div>
      </div><!-- /.sidebar-inner -->

    </nav>`;
}
