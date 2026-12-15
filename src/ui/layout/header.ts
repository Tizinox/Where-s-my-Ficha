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

      <!-- Contexto del Personaje Activo cuando se está en el Editor -->
      <div x-show="$store.app.activeView === 'editor'" class="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden pl-2 border-l"
        style="border-color: var(--wiki-header-divider, rgba(255,255,255,0.12));">
        <button id="btn-back-to-dashboard" type="button"
          class="souls-btn text-[11px] py-1 px-2 shrink-0 whitespace-nowrap"
          @click="$store.app.openDashboardView()" title="Regresar al Archivo de Fichas">
          <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
          <span class="hidden sm:inline md:hidden">Fichas</span>
        </button>

        <!-- Botón móvil para abrir el panel de secciones en Ficha B -->
        <button id="btn-mobile-sidebar-toggle" type="button"
          x-show="$store.characters.active?.sheetType === 'classic'"
          x-cloak
          @click="$store.app.toggleMobileSidebar()"
          :aria-expanded="$store.app.mobileSidebarOpen"
          aria-controls="app-sidebar"
          class="md:hidden souls-btn text-[11px] py-1 px-2 shrink-0 whitespace-nowrap inline-flex items-center gap-1"
          :style="$store.app.mobileSidebarOpen ? 'border-color: var(--wiki-accent); color: var(--wiki-accent); background: var(--wiki-accent-dim);' : ''"
          title="Abrir menú de secciones">
          <i data-lucide="panel-left" class="w-3.5 h-3.5 shrink-0"></i>
          <span class="hidden min-[400px]:inline">Secciones</span>
        </button>

        <span class="text-xs font-serif font-semibold text-[var(--wiki-header-text,#eef0f6)] truncate min-w-0 flex-1 max-w-[180px]"
          x-text="$store.characters.active?.name || 'Ficha sin título'"></span>
      </div>

      <!-- Acceso rápido a la última ficha activa (en Dashboard / Tier List) -->
      <button id="btn-recent-sheet" type="button"
        x-show="$store.app.activeView !== 'editor' && $store.app.activeView !== 'settings' && !$store.settings.hideRecentSheetButton && $store.characters.active"
        x-cloak
        @click="$store.app.openEditorView()"
        class="souls-btn text-[11px] py-1 px-2.5 hidden xl:inline-flex items-center gap-1.5 min-w-0 max-w-[165px] shrink"
        title="Abrir última ficha activa">
        <i data-lucide="history" class="w-3.5 h-3.5 shrink-0"></i>
        <span class="truncate" x-text="$store.characters.active?.name || 'Ficha reciente'"></span>
      </button>
    </div>

    <!-- Derecha: Estado y Acciones Rápidas -->
    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">

      <!-- Estado y Controles de Ficha Activa (Completitud, Favorita, Bloqueo) -->
      <div x-show="$store.app.activeView === 'editor' && $store.characters.active" x-cloak
        class="flex items-center gap-1.5 pr-2 border-r shrink-0"
        style="border-color: var(--wiki-header-divider, rgba(255,255,255,0.12));">
        <!-- Barra de Completitud de Ficha -->
        <div id="header-completeness-bar"
          x-show="!$store.settings.hideCompletenessBar"
          class="hidden xl:flex items-center gap-1.5 px-2 py-0.5 border bg-black/15 text-[10px] font-mono shrink-0 whitespace-nowrap"
          style="border-color: var(--wiki-header-divider, rgba(255,255,255,0.12));"
          :title="\`Completitud de la ficha: \${$store.characters.overallCompletion || 0}%\`">
          <div class="w-10 h-1.5 overflow-hidden" data-protect-radius="true" style="background-color: var(--wiki-header-divider, rgba(255,255,255,0.12));">
            <div class="h-full transition-all duration-300"
              :style="\`background-color: var(--wiki-accent); width: \${$store.characters.overallCompletion || 0}%;\`"></div>
          </div>
          <span class="text-[var(--wiki-header-muted,var(--wiki-text-muted))] tabular-nums" x-text="\`\${$store.characters.overallCompletion || 0}%\`"></span>
        </div>

        <!-- Favorito & Bloqueo -->
        <button type="button" @click="$store.characters.toggleFavorite($store.characters.activeId)"
          class="p-1 border transition-colors text-xs flex items-center justify-center shrink-0 cursor-pointer"
          :class="$store.characters.active?.isFavorite ? 'border-amber-400/50 text-amber-300 bg-amber-500/10' : 'border-[var(--wiki-header-divider,rgba(255,255,255,0.12))] text-[var(--wiki-header-muted,#a4aab9)] hover:text-amber-300'"
          :title="$store.characters.active?.isFavorite ? 'Ficha Favorita ★' : 'Marcar como favorita ★'">
          <i data-lucide="star" class="w-3.5 h-3.5" :class="{ 'fill-amber-400 text-amber-400': $store.characters.active?.isFavorite }"></i>
        </button>
        <button type="button" @click="$store.characters.toggleLocked($store.characters.activeId)"
          class="p-1 border transition-colors text-xs flex items-center justify-center shrink-0 cursor-pointer"
          :class="$store.characters.active?.isLocked ? 'border-amber-400/50 text-amber-300 bg-amber-500/10' : 'border-[var(--wiki-header-divider,rgba(255,255,255,0.12))] text-[var(--wiki-header-muted,#a4aab9)] hover:text-[var(--wiki-header-text,#eef0f6)]'"
          :title="$store.characters.active?.isLocked ? 'Ficha protegida contra edición' : 'Proteger ficha contra edición'">
          <span x-show="$store.characters.active?.isLocked" x-cloak class="inline-flex items-center justify-center">
            <i data-lucide="lock" class="w-3.5 h-3.5"></i>
          </span>
          <span x-show="!$store.characters.active?.isLocked" class="inline-flex items-center justify-center">
            <i data-lucide="unlock" class="w-3.5 h-3.5"></i>
          </span>
        </button>
      </div>

      <!-- Exportar Ficha (Auto PDF en Ficha B / Imagen PNG en Ficha A) -->
      <button id="btn-export-sheet" type="button"
        x-show="$store.app.activeView === 'editor' && $store.characters.active"
        @click="$store.app.openExportModal(null)"
        class="souls-btn text-[11px] py-1 px-2 cursor-pointer shrink-0 whitespace-nowrap"
        :title="$store.characters.active?.sheetType === 'classic' ? 'Exportar Ficha B como PDF organizado con imágenes' : 'Exportar ficha como imagen legible, PDF o JSON'">
        <i data-lucide="file-image" class="w-3.5 h-3.5 shrink-0"></i>
        <span class="hidden lg:inline" x-text="$store.characters.active?.sheetType === 'classic' ? 'Exportar PDF' : 'Exportar'"></span>
      </button>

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

      <!-- Utilidades: Consola de comandos & Atajos (ocultos en móvil para despejar el header) -->
      <button id="btn-dev-console" type="button" @click="$store.devConsole.toggleModal()"
        class="souls-btn text-xs py-1 px-2 cursor-pointer no-print hidden md:inline-flex shrink-0" title="Consola de Comandos (Ctrl + \`)">
        <i data-lucide="terminal" class="w-3.5 h-3.5"></i>
      </button>
      <button type="button" @click="$store.app.toggleHotkeysModal()"
        class="souls-btn text-xs py-1 px-2 cursor-pointer no-print hidden xl:inline-flex shrink-0" title="Guía de Atajos (Shift + ?)">
        <i data-lucide="keyboard" class="w-3.5 h-3.5"></i>
      </button>

    </div>

  </div>
</header>`;
}
