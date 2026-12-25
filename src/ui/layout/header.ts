/**
 * @file src/ui/layout/header.ts
 * Barra superior Wiki Fandom con navegación principal y controles de ficha.
 */

import { type MainNavTabConfig, renderMainNavTab } from '@ui/components/uiPrimitives';

const MAIN_NAV_TABS: MainNavTabConfig[] = [
  { id: 'characters', viewName: 'dashboard', label: 'Archivo de Fichas', shortLabel: 'Fichas', clickExpr: '$store.app.openDashboardView()' },
  { id: 'tierlist', viewName: 'tierlist', label: 'Tier List', clickExpr: '$store.app.openTierListView()' },
  { id: 'settings', viewName: 'settings', label: 'Configuración', clickExpr: '$store.settings.openModal()' },
];

export function renderHeader(): string {
  return `<!-- ==============================================================
     HEADER BAR — WIKI FANDOM FLAT TOP BAR
     ============================================================== -->
<header id="app-header" data-protect-contrast="true" class="sticky top-0 z-40 w-full border-b"
  style="background-color: var(--wiki-bg-header); background-image: var(--wiki-bg-header-gradient, none); border-color: var(--wiki-header-border, var(--wiki-border)); color: var(--wiki-header-text, var(--wiki-text-main));"
  :class="{ '!hidden': $store.app.activeView === 'tierlist' && $store.tierlist.isZenMode }">
  <div class="w-full max-w-[1240px] mx-auto px-2 sm:px-4 h-14 flex items-center justify-between gap-2 sm:gap-3 min-w-0">

    <!-- Izquierda: Identidad de la Wiki, Navegación Principal y Contexto -->
    <div class="flex items-center gap-2 lg:gap-4 min-w-0 flex-1 overflow-hidden">
      <a href="#" id="brand-logo" @click.prevent="$store.app.openDashboardView()"
        class="flex items-center gap-2 text-decoration-none group shrink-0"
        title="Where's my Ficha — Archivo Central">
        <img :src="$store.settings.activeFavicon || '/favicon.png'" src="/favicon.png"
          @error="$event.target.src = '/favicon.png'"
          alt="Logo" class="w-7 h-7 object-contain border-0 shrink-0" />
        <div class="flex-col" :class="$store.app.activeView === 'editor' ? 'hidden 2xl:flex' : 'flex'">
          <span style="font-family: var(--font-display); letter-spacing: 0.06em;"
            class="text-xs sm:text-sm font-bold text-[var(--wiki-header-text,#eef0f6)] group-hover:text-[var(--wiki-accent)] transition-colors leading-tight whitespace-nowrap">
            WHERE'S MY FICHA
          </span>
          <span class="text-[9px] sm:text-[10px] uppercase tracking-widest hidden xl:inline whitespace-nowrap" style="color: var(--wiki-header-muted, var(--wiki-text-muted));">
            Compendio &amp; Wiki de Personajes
          </span>
        </div>
      </a>

      <!-- Navegación Principal estilo Wiki (Pestañas Superiores) -->
      <nav id="main-nav-tabs" class="hidden md:flex items-center gap-0.5 shrink-0">${MAIN_NAV_TABS.map(renderMainNavTab).join('')}
      </nav>

      <!-- Contexto del Personaje Activo cuando se está en el Editor (limpio: solo volver + nombre) -->
      <div x-show="$store.app.activeView === 'editor'" class="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden pl-2 border-l"
        style="border-color: var(--wiki-header-divider, rgba(255,255,255,0.12));">
        <button id="btn-back-to-dashboard" type="button"
          class="wiki-header-action inline-flex !px-1.5 shrink-0"
          @click="$store.app.openDashboardView()" title="Regresar al Archivo de Fichas">
          <i data-lucide="arrow-left" class="w-4 h-4 shrink-0"></i>
          <span class="hidden sm:inline md:hidden">Fichas</span>
        </button>

        <span class="text-xs sm:text-[13px] font-serif font-semibold text-[var(--wiki-header-text,#eef0f6)] truncate min-w-0 flex-1 max-w-[240px]"
          x-text="$store.characters.active?.name || 'Ficha sin título'"></span>
      </div>

      <!-- Acceso rápido a la última ficha activa (en Dashboard / Tier List) -->
      <button id="btn-recent-sheet" type="button"
        x-show="$store.app.activeView !== 'editor' && $store.app.activeView !== 'settings' && !$store.settings.hideRecentSheetButton && $store.characters.active"
        x-cloak
        @click="$store.app.openEditorView()"
        class="wiki-header-action hidden xl:inline-flex min-w-0 max-w-[165px] !shrink"
        title="Abrir última ficha activa">
        <i data-lucide="history" class="w-3.5 h-3.5 shrink-0"></i>
        <span class="truncate" x-text="$store.characters.active?.name || 'Ficha reciente'"></span>
      </button>
    </div>

    <!-- Derecha: Secciones (Ficha B), Estado, Acciones esenciales y Menú compacto de Utilidades -->
    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">

      <!-- Botón de Secciones para Ficha B (ubicado en el espacio liberado del header, separado del nombre) -->
      <button id="btn-mobile-sidebar-toggle" type="button"
        x-show="$store.app.activeView === 'editor' && $store.characters.active?.sheetType === 'classic'"
        x-cloak
        @click="$store.app.toggleSidebar()"
        :aria-expanded="!$store.app.desktopSidebarCollapsed || $store.app.mobileSidebarOpen"
        aria-controls="app-sidebar"
        class="wiki-header-action sidebar-toggle-btn inline-flex"
        :class="{ 'is-active': $store.app.mobileSidebarOpen || $store.app.desktopSidebarCollapsed, 'is-collapsed': $store.app.desktopSidebarCollapsed }"
        :title="$store.app.desktopSidebarCollapsed ? 'Mostrar panel de secciones (Alt + S)' : 'Ocultar o abrir panel de secciones (Alt + S)'">
        <i data-lucide="panel-left" class="sidebar-toggle-icon w-3.5 h-3.5 shrink-0"></i>
        <span class="hidden sm:inline">Secciones</span>
      </button>

      <!-- Estado y Controles rápidos de Ficha Activa (Completitud, Favorita, Bloqueo) -->
      <div x-show="$store.app.activeView === 'editor' && $store.characters.active" x-cloak
        class="flex items-center gap-1 pl-1.5 sm:pl-2 pr-1.5 sm:pr-2 border-l border-r shrink-0"
        style="border-color: var(--wiki-header-divider, rgba(255,255,255,0.12));">
        <!-- Barra de Completitud de Ficha -->
        <div id="header-completeness-bar"
          x-show="!$store.settings.hideCompletenessBar"
          class="hidden xl:flex items-center gap-1.5 px-1.5 py-0.5 text-[10px] font-mono shrink-0 whitespace-nowrap"
          :title="\`Completitud de la ficha: \${$store.characters.overallCompletion || 0}%\`">
          <div class="w-10 h-1.5 overflow-hidden" data-protect-radius="true" style="background-color: var(--wiki-header-divider, rgba(255,255,255,0.12));">
            <div class="h-full transition-all duration-300"
              :style="\`background-color: var(--wiki-accent); width: \${$store.characters.overallCompletion || 0}%;\`"></div>
          </div>
          <span class="text-[var(--wiki-header-muted,var(--wiki-text-muted))] tabular-nums" x-text="\`\${$store.characters.overallCompletion || 0}%\`"></span>
        </div>

        <!-- Favorito & Bloqueo -->
        <button type="button" @click="$store.characters.toggleFavorite($store.characters.activeId)"
          class="wiki-header-action inline-flex !p-1.5"
          :class="$store.characters.active?.isFavorite ? '!text-amber-300' : 'hover:!text-amber-300'"
          :title="$store.characters.active?.isFavorite ? 'Ficha Favorita ★' : 'Marcar como favorita ★'">
          <i data-lucide="star" class="w-3.5 h-3.5" :class="{ 'fill-amber-400 text-amber-400': $store.characters.active?.isFavorite }"></i>
        </button>
        <button type="button" @click="$store.characters.toggleLocked($store.characters.activeId)"
          class="wiki-header-action inline-flex !p-1.5"
          :class="$store.characters.active?.isLocked ? '!text-amber-300' : ''"
          :title="$store.characters.active?.isLocked ? 'Ficha protegida contra edición (Alt + L)' : 'Proteger ficha contra edición (Alt + L)'">
          <span x-show="$store.characters.active?.isLocked" x-cloak class="inline-flex items-center justify-center">
            <i data-lucide="lock" class="w-3.5 h-3.5"></i>
          </span>
          <span x-show="!$store.characters.active?.isLocked" class="inline-flex items-center justify-center">
            <i data-lucide="unlock" class="w-3.5 h-3.5"></i>
          </span>
        </button>
      </div>

      <!-- Estado de Auto-Guardado (formato limpio y uniforme en todos los estados) -->
      <div class="flex items-center no-print shrink-0" x-show="$store.characters.active" x-cloak>
        <template x-if="$store.characters.saveStatus === 'saving'">
          <span class="text-[11px] font-mono text-[var(--wiki-accent)] flex items-center gap-1 select-none whitespace-nowrap">
            <svg class="w-3.5 h-3.5 animate-spin shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
            <span class="hidden xl:inline">Guardando...</span>
          </span>
        </template>
        <template x-if="$store.characters.saveStatus === 'pending'">
          <button type="button" @click="$store.characters.forceSave()"
            class="text-[11px] font-mono text-amber-400/90 hover:text-amber-300 flex items-center gap-1 px-1 py-0.5 rounded hover:bg-amber-500/10 transition-colors cursor-pointer whitespace-nowrap"
            title="Cambios pendientes. Clic o Ctrl+S para guardar">
            <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            <span class="hidden xl:inline">Guardar</span>
          </button>
        </template>
        <template x-if="$store.characters.saveStatus === 'saved' || $store.characters.saveStatus === 'idle'">
          <span class="text-[11px] font-mono text-emerald-400/90 flex items-center gap-1 select-none whitespace-nowrap"
            title="Todos los cambios guardados">
            <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span class="hidden xl:inline">Guardado</span>
          </span>
        </template>
        <template x-if="$store.characters.saveStatus === 'error'">
          <button type="button" @click="$store.characters.forceSave()"
            class="text-[11px] font-mono text-rose-400/90 hover:text-rose-300 flex items-center gap-1 px-1 py-0.5 rounded hover:bg-rose-500/10 transition-colors cursor-pointer whitespace-nowrap"
            title="Error al guardar. Clic para reintentar">
            <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" x2="12" y1="8" y2="12" />
              <line x1="12" x2="12.01" y1="16" y2="16" />
            </svg>
            <span class="hidden xl:inline">Error</span>
          </button>
        </template>
      </div>

      <!-- Menú compacto de Utilidades (Exportar, Fondo de ficha, Cambiar tipo, Atajos, Consola) -->
      <div class="relative no-print shrink-0"
        x-data="{
          openUtilities: false,
          menuTop: 62,
          menuRight: 12,
          toggleUtilities() {
            this.openUtilities = !this.openUtilities;
            if (this.openUtilities) {
              const r = this.$refs.utilitiesBtn?.getBoundingClientRect?.();
              if (r) {
                this.menuTop = Math.round(r.bottom + 8);
                this.menuRight = Math.max(8, Math.round(window.innerWidth - r.right));
              }
              this.$nextTick(() => window.lucide?.createIcons?.({ root: this.$refs.utilitiesMenu || this.$el }));
            }
          }
        }"
        @click.outside="openUtilities = false"
        @resize.window="openUtilities = false"
        @scroll.window="openUtilities = false">
        <button id="btn-header-utilities" x-ref="utilitiesBtn" type="button"
          data-header-utilities-trigger="true"
          @click="toggleUtilities()"
          :aria-expanded="openUtilities"
          aria-haspopup="menu"
          class="wiki-header-action inline-flex !px-1.5"
          :class="{ 'is-active': openUtilities }"
          title="Utilidades, exportación, fondo de ficha y herramientas">
          <i data-lucide="more-horizontal" class="w-4 h-4"></i>
        </button>

        <div x-show="openUtilities" x-cloak x-ref="utilitiesMenu"
          data-header-utilities-menu="true"
          role="menu"
          x-transition:enter="transition ease-out duration-150"
          x-transition:enter-start="opacity-0 -translate-y-1 scale-[0.98]"
          x-transition:enter-end="opacity-100 translate-y-0 scale-100"
          x-transition:leave="transition ease-in duration-100"
          x-transition:leave-start="opacity-100 translate-y-0 scale-100"
          x-transition:leave-end="opacity-0 -translate-y-1 scale-[0.98]"
          class="fixed w-64 max-w-[calc(100vw-16px)] p-1.5 rounded-xl border shadow-2xl z-[9999] text-xs space-y-0.5"
          :style="\`top: \${menuTop}px; right: \${menuRight}px; background-color: var(--wiki-bg-elevated, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16)); color: var(--wiki-text-main, #eef0f6);\`">

          <!-- Acciones contextuales de la ficha abierta -->
          <div x-show="$store.app.activeView === 'editor' && $store.characters.active" class="space-y-0.5 pb-1.5 mb-1 border-b"
            style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
            <div class="px-2.5 pt-1 pb-0.5 text-[10px] font-mono uppercase tracking-wider opacity-55"
              style="color: var(--wiki-text-muted, #94a3b8);">
              Ficha actual
            </div>

            <button id="btn-export-sheet" type="button" role="menuitem"
              @click="openUtilities = false; $store.app.openExportModal(null)"
              class="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-white/[0.07] transition-colors cursor-pointer"
              :title="$store.characters.active?.sheetType === 'classic' ? 'Exportar respaldo portable de Ficha B (.json)' : 'Exportar ficha como imagen legible, PDF o JSON'">
              <span class="flex items-center gap-2 min-w-0">
                <span x-show="$store.characters.active?.sheetType === 'classic'" class="inline-flex items-center shrink-0 opacity-80">
                  <i data-lucide="download" class="w-3.5 h-3.5"></i>
                </span>
                <span x-show="$store.characters.active?.sheetType !== 'classic'" class="inline-flex items-center shrink-0 opacity-80">
                  <i data-lucide="file-image" class="w-3.5 h-3.5"></i>
                </span>
                <span class="truncate font-medium" x-text="$store.characters.active?.sheetType === 'classic' ? 'Exportar .JSON' : 'Exportar ficha'"></span>
              </span>
              <span class="text-[10px] font-mono opacity-50 shrink-0">Alt+E</span>
            </button>

            <button id="btn-header-sheet-bg" type="button" role="menuitem"
              @click="openUtilities = false; $store.settings.openModal('environment', 'character')"
              class="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-white/[0.07] transition-colors cursor-pointer"
              title="Cambiar fondo de pantalla de esta ficha">
              <span class="flex items-center gap-2 min-w-0">
                <i data-lucide="image" class="w-3.5 h-3.5 shrink-0 opacity-80"></i>
                <span class="truncate font-medium">Fondo de la ficha</span>
              </span>
            </button>

            <button id="btn-header-convert-sheet" type="button" role="menuitem"
              @click="openUtilities = false; $store.characters.toggleUnifiedEditMode?.(false); $store.characters.openSheetConverterModal($store.characters.active?.id, $store.characters.active?.sheetType === 'classic' ? 'unified' : 'classic')"
              class="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-white/[0.07] transition-colors cursor-pointer"
              title="Convertir entre Ficha A (Simple) y Ficha B (Compleja) conservando tus datos">
              <span class="flex items-center gap-2 min-w-0">
                <i data-lucide="arrow-right-left" class="w-3.5 h-3.5 shrink-0 opacity-80"></i>
                <span class="truncate font-medium" x-text="$store.characters.active?.sheetType === 'classic' ? 'Cambiar a Ficha A' : 'Cambiar a Ficha B'"></span>
              </span>
              <span class="text-[10px] font-mono opacity-50 shrink-0">Alt+M</span>
            </button>
          </div>

          <!-- Herramientas globales -->
          <div class="space-y-0.5">
            <div class="px-2.5 pt-1 pb-0.5 text-[10px] font-mono uppercase tracking-wider opacity-55"
              style="color: var(--wiki-text-muted, #94a3b8);">
              Herramientas
            </div>

            <button id="btn-hotkeys-guide" type="button" role="menuitem"
              @click="openUtilities = false; $store.app.toggleHotkeysModal()"
              class="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-white/[0.07] transition-colors cursor-pointer"
              title="Ver atajos de teclado útiles">
              <span class="flex items-center gap-2 min-w-0">
                <i data-lucide="keyboard" class="w-3.5 h-3.5 shrink-0 opacity-80"></i>
                <span class="truncate font-medium">Atajos de teclado</span>
              </span>
              <span class="text-[10px] font-mono opacity-50 shrink-0">?</span>
            </button>

            <button id="btn-dev-console" type="button" role="menuitem"
              @click="openUtilities = false; $store.devConsole.toggleModal()"
              class="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-white/[0.07] transition-colors cursor-pointer"
              title="Abrir consola de comandos (Ctrl + \`)">
              <span class="flex items-center gap-2 min-w-0">
                <i data-lucide="terminal" class="w-3.5 h-3.5 shrink-0 opacity-80"></i>
                <span class="truncate font-medium">Consola de comandos</span>
              </span>
              <span class="text-[10px] font-mono opacity-50 shrink-0">Ctrl+\`</span>
            </button>
          </div>

        </div>
      </div>

    </div>

  </div>
</header>`;
}
