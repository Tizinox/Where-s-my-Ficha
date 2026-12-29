/**
 * @file src/ui/layout/mobileNav.ts
 * Barra de navegación inferior fija exclusiva para móvil (< 768px).
 * Brinda acceso directo con el pulgar a Fichas, Tier List y Configuración sin alterar escritorio.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

export function renderMobileNav(): string {
  return `<!-- ==============================================================
     MOBILE BOTTOM NAVIGATION BAR (< 768px)
     ============================================================== -->
<nav id="mobile-bottom-nav"
  aria-label="${escapeHtmlAttr(t('nav.mobileNavAria'))}"
  data-protect-contrast="true"
  x-show="!($store.app.activeView === 'tierlist' && $store.tierlist.isZenMode) && !$store.characters?.studioOpen"
  x-cloak
  class="md:hidden fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-md no-print select-none"
  style="background-color: color-mix(in srgb, var(--wiki-bg-header, #12151e) 94%, transparent); border-color: var(--wiki-header-border, var(--wiki-border, rgba(255,255,255,0.12))); padding-bottom: env(safe-area-inset-bottom, 0px);">
  <div class="grid grid-cols-3 h-14 max-w-lg mx-auto">

    <!-- 1. Archivo de Fichas -->
    <button type="button"
      data-mobile-nav="dashboard"
      @click="$store.app.openDashboardView()"
      :aria-current="($store.app.activeView === 'dashboard' || $store.app.activeView === 'editor') ? 'page' : undefined"
      class="relative flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition-colors cursor-pointer"
      :style="($store.app.activeView === 'dashboard' || $store.app.activeView === 'editor')
        ? 'color: var(--wiki-accent, #C8AA6E);'
        : 'color: var(--wiki-header-muted, var(--wiki-text-muted, #94a3b8));'">
      <span x-show="$store.app.activeView === 'dashboard' || $store.app.activeView === 'editor'"
        class="wimsf-mobile-nav-pill absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[2px] rounded-full"
        style="background-color: var(--wiki-accent, #C8AA6E);"></span>
      <i data-lucide="book-open" class="w-4 h-4 shrink-0"></i>
      <span class="leading-none">${t('nav.charactersShort')}</span>
    </button>

    <!-- 2. Tier List -->
    <button type="button"
      data-mobile-nav="tierlist"
      @click="$store.app.openTierListView()"
      :aria-current="$store.app.activeView === 'tierlist' ? 'page' : undefined"
      class="relative flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition-colors cursor-pointer"
      :style="$store.app.activeView === 'tierlist'
        ? 'color: var(--wiki-accent, #C8AA6E);'
        : 'color: var(--wiki-header-muted, var(--wiki-text-muted, #94a3b8));'">
      <span x-show="$store.app.activeView === 'tierlist'"
        class="wimsf-mobile-nav-pill absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[2px] rounded-full"
        style="background-color: var(--wiki-accent, #C8AA6E);"></span>
      <i data-lucide="trophy" class="w-4 h-4 shrink-0"></i>
      <span class="leading-none">${t('nav.tierList')}</span>
    </button>

    <!-- 3. Configuración -->
    <button type="button"
      data-mobile-nav="settings"
      @click="$store.settings.openModal()"
      :aria-current="$store.app.activeView === 'settings' ? 'page' : undefined"
      class="relative flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition-colors cursor-pointer"
      :style="$store.app.activeView === 'settings'
        ? 'color: var(--wiki-accent, #C8AA6E);'
        : 'color: var(--wiki-header-muted, var(--wiki-text-muted, #94a3b8));'">
      <span x-show="$store.app.activeView === 'settings'"
        class="wimsf-mobile-nav-pill absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[2px] rounded-full"
        style="background-color: var(--wiki-accent, #C8AA6E);"></span>
      <i data-lucide="settings" class="w-4 h-4 shrink-0"></i>
      <span class="leading-none">${t('nav.settingsShort')}</span>
    </button>

  </div>
</nav>`;
}
