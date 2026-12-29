/**
 * @file src/ui/views/settings/settingsSystem.ts
 * Sub-pestaña dedicada a Sistema: idioma, pantalla de carga, atajos de teclado, consola y favicon.
 */

import { SUPPORTED_LOCALES, t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

export function renderSettingsSystem(): string {
  const localeOptionsHtml = SUPPORTED_LOCALES.map(
    (loc) => `<option value="${loc.code}">${loc.nativeName} (${loc.shortCode})</option>`,
  ).join('\n          ');
  return `<!-- SUB-PESTAÑA: SISTEMA (IDIOMA, INICIO, ATAJOS, CONSOLA Y FAVICON) -->
<div class="space-y-5">

  <div class="wiki-settings-pane-head">
    <h2 class="wiki-settings-pane-title">${t('settings.system.title')}</h2>
    <p class="wiki-settings-pane-desc">${t('settings.system.desc')}</p>
  </div>

  <!-- 0. IDIOMA Y REGIÓN -->
  <section class="wiki-settings-section space-y-1.5">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">${t('settings.system.languageSection')}</div>

    <div class="wiki-settings-row">
      <div class="min-w-0">
        <div class="text-sm font-medium text-[var(--wiki-text-main)] flex items-center gap-2">
          <i data-lucide="languages" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
          <span>${t('settings.system.languageTitle')}</span>
        </div>
        <div class="text-xs text-[var(--wiki-text-muted)] mt-0.5">${t('settings.system.languageDesc')}</div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <select id="settings-language-select"
          class="wiki-input !w-auto min-w-[190px] max-w-full !py-1.5 !text-xs cursor-pointer"
          aria-label="${escapeHtmlAttr(t('settings.system.languageSelectAria'))}"
          :disabled="$store.i18n.isSwitching"
          :value="$store.i18n.preference"
          @change="$store.i18n.selectLocale($event.target.value)">
          <option value="auto" x-text="$store.i18n.t('settings.system.languageAuto', { detected: $store.i18n.browserLocaleName })"></option>
          ${localeOptionsHtml}
        </select>
      </div>
    </div>

    <div class="text-[11px] leading-relaxed pt-1" style="color: var(--wiki-text-dim);">
      <span x-show="!$store.i18n.isSwitching">${t('settings.system.languageNote')}</span>
      <span x-show="$store.i18n.isSwitching" x-cloak style="color: var(--wiki-accent);">${t('settings.system.languageSwitching')}</span>
    </div>
  </section>

  <!-- 1. PANTALLA DE CARGA -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">${t('settings.system.startupSection')}</div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">${t('settings.system.loadingScreenTitle')}</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">${t('settings.system.loadingScreenDesc')}</div>
      </div>
      <div class="flex items-center gap-2.5 shrink-0">
        <button type="button" @click="window.previewLoadingScreen?.()" class="wiki-flat-btn !px-2 text-xs"
          title="${escapeHtmlAttr(t('settings.system.loadingScreenPreviewTitle'))}">
          <i data-lucide="play" class="w-3.5 h-3.5"></i>
          <span>${t('common.try')}</span>
        </button>
        <button type="button" role="switch"
          :aria-checked="String(Boolean($store.settings.showLoadingScreen ?? true))"
          @click="$store.settings.toggleShowLoadingScreen()"
          class="wiki-switch shrink-0"
          :class="{ 'is-on': $store.settings.showLoadingScreen ?? true }"
          aria-label="${escapeHtmlAttr(t('settings.system.loadingScreenTitle'))}">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>
    </div>

    <div class="wiki-settings-row" :class="!($store.settings.showLoadingScreen ?? true) ? 'opacity-50' : ''">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">${t('settings.system.loadingScreenUseCharsTitle')}</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">${t('settings.system.loadingScreenUseCharsDesc')}</div>
      </div>
      <button type="button" role="switch"
        :aria-checked="String(Boolean($store.settings.loadingScreenUseCharacters))"
        @click="$store.settings.toggleLoadingScreenUseCharacters()"
        class="wiki-switch shrink-0"
        :class="{ 'is-on': $store.settings.loadingScreenUseCharacters }"
        aria-label="${escapeHtmlAttr(t('settings.system.loadingScreenUseCharsAria'))}">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>
  </section>

  <!-- 2. ATAJOS Y HERRAMIENTAS -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">${t('settings.system.toolsSection')}</div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">${t('settings.system.hotkeysTitle')}</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">${t('settings.system.hotkeysDesc')}</div>
      </div>
      <button type="button" @click="$store.app.openHotkeysModal()" class="wiki-flat-btn is-primary shrink-0">
        <i data-lucide="keyboard" class="w-3.5 h-3.5"></i>
        <span>${t('settings.system.hotkeysBtn')}</span>
      </button>
    </div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">${t('settings.system.consoleTitle')} (<kbd class="font-mono">Ctrl + \`</kbd>)</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">${t('settings.system.consoleDesc')}</div>
      </div>
      <button type="button" @click="$store.settings.closeModal(); $store.devConsole.openModal()" class="wiki-flat-btn shrink-0">
        <i data-lucide="terminal" class="w-3.5 h-3.5"></i>
        <span>${t('settings.system.consoleBtn')}</span>
      </button>
    </div>
  </section>

  <!-- 3. FAVICON PERSONALIZADO (SOLO SI ESTÁ DESBLOQUEADO) -->
  <div x-show="$store.settings.faviconEasterEggUnlocked" x-cloak x-data="{ draggingFavicon: false }">
    <button type="button" @click="$store.settings.toggleFaviconEngineExpanded()" class="wiki-accordion-header"
      style="border-color: var(--wiki-border-strong);">
      <div class="flex items-center gap-2.5 min-w-0">
        <img :src="$store.settings.activeFavicon || '/favicon.png'" alt="${escapeHtmlAttr(t('settings.system.favicon.activeAlt'))}"
          class="w-6 h-6 object-contain shrink-0" @error="$event.target.src = '/favicon.png'" />
        <div class="min-w-0">
          <span class="text-sm font-semibold block truncate">${t('settings.system.favicon.title')}</span>
          <span class="text-xs text-[var(--wiki-text-muted)] font-normal block truncate"
            x-text="$store.settings.activeFavicon ? ($store.settings.activeFaviconName || $store.i18n.t('settings.system.favicon.customName')) : $store.i18n.t('settings.system.favicon.defaultName')"></span>
        </div>
      </div>
      <i data-lucide="chevron-down" class="w-4 h-4 text-[var(--wiki-text-muted)] transition-transform shrink-0"
        :class="$store.settings.faviconEngineExpanded ? 'rotate-180' : ''"></i>
    </button>

    <div x-show="$store.settings.faviconEngineExpanded" class="wiki-accordion-body space-y-4">

      <!-- Barra limpia de vista previa -->
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b"
        style="border-color: var(--wiki-border);">
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <img :src="$store.settings.getFaviconPreviewUrl()" alt="${escapeHtmlAttr(t('settings.system.favicon.previewAlt'))}"
            class="w-10 h-10 object-contain shrink-0" @error="$event.target.src = '/favicon.png'" />
          <div class="min-w-0 flex-1 space-y-1">
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-t border-b-2 text-[11px] font-medium max-w-full"
              style="background: var(--wiki-bg-elevated); border-color: var(--wiki-accent); color: var(--wiki-text-main);">
              <img :src="$store.settings.getFaviconPreviewUrl()" alt="" class="w-3.5 h-3.5 object-contain shrink-0"
                @error="$event.target.src = '/favicon.png'" />
              <span class="truncate"
                x-text="($store.settings.wikiTitle || '').trim() || &quot;Where's my Ficha&quot;"></span>
            </div>
            <div class="text-[11px] truncate" style="color: var(--wiki-text-dim);"
              x-text="$store.settings.getFaviconPreviewName()"></div>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button type="button"
            x-show="$store.settings.uploadedFaviconRawUrl || ($store.settings.activeFavicon && $store.settings.activeFavicon.startsWith('data:image/'))"
            @click="$store.settings.recropUploadedFavicon()"
            class="wiki-flat-btn is-primary text-xs"
            title="${escapeHtmlAttr(t('settings.system.favicon.adjustTitle'))}">
            <i data-lucide="crop" class="w-3.5 h-3.5"></i>
            <span>${t('common.adjust')}</span>
          </button>
          <span x-show="($store.settings.uploadedFaviconRawUrl || ($store.settings.activeFavicon && $store.settings.activeFavicon.startsWith('data:image/'))) && $store.settings.activeFavicon"
            class="wiki-flat-divider"></span>
          <button type="button" x-show="$store.settings.activeFavicon" @click="$store.settings.resetFavicon()"
            class="wiki-flat-btn text-xs" title="${escapeHtmlAttr(t('settings.system.favicon.resetTitle'))}">
            <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
            <span>${t('common.reset')}</span>
          </button>
        </div>
      </div>

      <!-- Selector de Modo (Objetos 3D / Jugadores / Subir Imagen) -->
      <div class="wiki-segmented w-full">
        <button type="button" @click="$store.settings.setFaviconEngineMode('custom_heads')"
          :class="{ 'is-active': $store.settings.faviconEngineMode === 'custom_heads' }"
          class="wiki-segmented-btn flex-1 justify-center">${t('settings.system.favicon.tabHeads')}</button>
        <button type="button" @click="$store.settings.setFaviconEngineMode('players')"
          :class="{ 'is-active': $store.settings.faviconEngineMode === 'players' }"
          class="wiki-segmented-btn flex-1 justify-center">${t('settings.system.favicon.tabPlayers')}</button>
        <button type="button" @click="$store.settings.setFaviconEngineMode('upload')"
          :class="{ 'is-active': $store.settings.faviconEngineMode === 'upload' }"
          class="wiki-segmented-btn flex-1 justify-center">${t('settings.system.favicon.tabUpload')}</button>
      </div>

      <!-- MODO 1: OBJETOS / CABEZAS 3D -->
      <div x-show="$store.settings.faviconEngineMode === 'custom_heads'" class="space-y-3">
        <div class="flex items-center gap-2">
          <div class="relative flex-1 min-w-0">
            <input type="text" x-model="$store.settings.customHeadSearch"
              @input="$store.settings.searchCustomHeads($store.settings.customHeadSearch)"
              @keydown.enter.prevent="$store.settings.applyCustomHeadFavicon()"
              placeholder="${escapeHtmlAttr(t('settings.system.favicon.searchPlaceholder'))}"
              class="wiki-flat-input font-mono w-full !pr-7" />
            <button type="button" x-show="$store.settings.customHeadSearch"
              @click="$store.settings.searchCustomHeads('', 'all')"
              class="absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer text-xs font-mono px-1"
              style="color: var(--wiki-text-muted);" title="${escapeHtmlAttr(t('settings.system.favicon.clearSearch'))}">×</button>
          </div>
          <button type="button" @click="$store.settings.pickRandomCustomHead()"
            class="wiki-flat-btn shrink-0 text-xs" title="${escapeHtmlAttr(t('settings.system.favicon.randomTitle'))}">
            <span>${t('common.random')}</span>
          </button>
          <span class="wiki-flat-divider"></span>
          <button type="button" @click="$store.settings.applyCustomHeadFavicon()"
            class="wiki-flat-btn is-primary shrink-0 text-xs">${t('common.apply')}</button>
        </div>

        <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
          <template x-for="cat in $store.settings.headCategories" :key="'fav-cat-' + cat.id">
            <button type="button"
              @click="$store.settings.setFaviconCategory(cat.id)"
              class="wiki-flat-tab !py-0.5 !px-2 text-[11px] whitespace-nowrap shrink-0"
              :class="{ 'is-active': ($store.settings.customHeadCategory || 'all') === cat.id }"
              x-text="cat.name.split(' y ')[0]"></button>
          </template>
        </div>

        <div x-show="$store.settings.isLoadingHeads"
          class="text-[11px] font-mono py-1" style="color: var(--wiki-accent);">
          ${t('settings.system.favicon.indexing')}
        </div>

        <div class="space-y-2">
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
            <template x-for="item in $store.settings.customHeadResults" :key="item.h">
              <button type="button"
                @click="$store.settings.applyCustomHeadFavicon(item)"
                class="wiki-emoji-tile p-2 flex items-center gap-2 text-left cursor-pointer relative"
                :class="{ 'is-selected': $store.settings.activeFavicon && $store.settings.activeFavicon.includes(item.h) }"
                :title="$store.i18n.t('settings.system.favicon.applyItem', { name: item.n })">
                <img :src="'https://mc-heads.net/head/' + item.h + '/64'" :alt="item.n" loading="lazy"
                  class="w-7 h-7 object-contain shrink-0" @error="$event.target.src = '/favicon.png'" />
                <span class="text-xs truncate flex-1" x-text="item.n"></span>
                <span x-show="$store.settings.activeFavicon && $store.settings.activeFavicon.includes(item.h)"
                  class="w-2 h-2 rounded-full shrink-0" data-protect-circle data-protect-radius
                  style="background-color: var(--wiki-accent);" title="${escapeHtmlAttr(t('settings.system.favicon.activeIcon'))}"></span>
              </button>
            </template>
          </div>

          <div x-show="$store.settings.customHeadResults.length === 0 && !$store.settings.isLoadingHeads"
            class="py-6 text-center text-xs" style="color: var(--wiki-text-muted);">
            ${t('settings.system.favicon.emptyResultsPrefix')} <code class="font-mono">/give</code>.
          </div>

          <div class="flex items-center justify-between gap-2 pt-1.5 border-t text-[11px]"
            style="border-color: var(--wiki-border); color: var(--wiki-text-muted);">
            <span x-text="$store.i18n.t('settings.system.favicon.itemsCount', { count: $store.settings.customHeadResults.length })"></span>
            <button type="button" x-show="$store.settings.customHeadHasMore"
              @click="$store.settings.loadMoreCustomHeads()"
              class="wiki-flat-btn is-primary !py-0.5 shrink-0">
              ${t('common.loadMore')}
            </button>
          </div>
        </div>
      </div>

      <!-- MODO 2: JUGADORES DE MINECRAFT -->
      <div x-show="$store.settings.faviconEngineMode === 'players'" class="space-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <input type="text" x-model="$store.settings.minecraftFaviconInput"
            @input="$store.settings.checkFaviconUser()"
            @keydown.enter.prevent="$store.settings.applyMinecraftFavicon()"
            placeholder="${escapeHtmlAttr(t('settings.system.favicon.playerPlaceholder'))}"
            class="wiki-flat-input flex-1 min-w-[160px]" />

          <div class="flex items-center gap-1 shrink-0" role="group" aria-label="${escapeHtmlAttr(t('settings.system.favicon.renderStyleAria'))}">
            <button type="button" @click="$store.settings.setFaviconPlayerRenderStyle('3d')"
              :class="{ 'is-active': $store.settings.faviconPlayerRenderStyle !== '2d' }"
              class="wiki-flat-tab !px-2 !py-1">3D</button>
            <button type="button" @click="$store.settings.setFaviconPlayerRenderStyle('2d')"
              :class="{ 'is-active': $store.settings.faviconPlayerRenderStyle === '2d' }"
              class="wiki-flat-tab !px-2 !py-1">2D</button>
          </div>

          <span class="wiki-flat-divider"></span>

          <button type="button" @click="$store.settings.applyMinecraftFavicon()"
            class="wiki-flat-btn is-primary shrink-0">${t('common.apply')}</button>
        </div>

        <div x-show="$store.settings.faviconStatus === 'checking' || $store.settings.faviconStatus === 'error'"
          class="flex items-center justify-between gap-2 text-[11px] font-mono py-1"
          :class="$store.settings.faviconStatus === 'error' ? 'text-amber-400' : 'text-[var(--wiki-accent)]'">
          <span class="truncate"
            x-text="$store.settings.faviconStatus === 'checking' ? $store.i18n.t('settings.system.favicon.checkingSkin') : $store.i18n.t('settings.system.favicon.skinNotFound')"></span>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <template x-for="nick in ['Steve', 'Alex', 'Notch', 'Herobrine', 'MumboJumbo', 'Technoblade']" :key="nick">
            <button type="button"
              @click="$store.settings.applyMinecraftFavicon(nick)"
              class="wiki-flat-tab !py-1 !px-2 inline-flex items-center gap-1.5"
              :class="{ 'is-active': ($store.settings.minecraftFaviconInput || '').toLowerCase() === nick.toLowerCase() && $store.settings.activeFaviconName.toLowerCase().startsWith(nick.toLowerCase()) }">
              <img :src="'https://mc-heads.net/head/' + nick + '/32'" :alt="nick" loading="lazy"
                class="w-4 h-4 object-contain shrink-0" @error="$event.target.src = '/favicon.png'" />
              <span x-text="nick"></span>
            </button>
          </template>
        </div>
      </div>

      <!-- MODO 3: SUBIR IMAGEN LOCAL -->
      <div x-show="$store.settings.faviconEngineMode === 'upload'" class="space-y-2">
        <label tabindex="0"
          @dragover.prevent="draggingFavicon = true"
          @dragleave.prevent="if (!$el.contains($event.relatedTarget)) draggingFavicon = false"
          @drop.prevent="draggingFavicon = false; $store.settings.handleFaviconDrop($event)"
          @paste="$store.settings.handleFaviconPaste($event)"
          class="relative block p-6 border border-dashed text-center cursor-pointer transition-all outline-none focus-visible:ring-1"
          :style="draggingFavicon
            ? 'border-color: var(--wiki-accent); background: rgba(255,255,255,0.04);'
            : 'border-color: var(--wiki-border-strong); background: transparent;'">
          <svg class="w-6 h-6 mx-auto mb-1.5" style="color: var(--wiki-accent);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
            <path d="M12 12v9" />
            <path d="m16 16-4-4-4 4" />
          </svg>
          <span class="block text-xs font-semibold" style="color: var(--wiki-text-main);"
            x-text="draggingFavicon ? $store.i18n.t('settings.system.favicon.dropImage') : $store.i18n.t('settings.system.favicon.uploadPrompt')"></span>
          <span class="block text-[11px] mt-1" style="color: var(--wiki-text-muted);">
            ${t('settings.system.favicon.uploadHint')}
          </span>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon"
            class="hidden" @change="$store.settings.handleFaviconFileUpload($event)" />
        </label>
      </div>

      <!-- HISTORIAL DE ICONOS RECIENTES -->
      <div x-show="$store.settings.recentFavicons && $store.settings.recentFavicons.length > 0"
        class="pt-2.5 border-t space-y-2" style="border-color: var(--wiki-border);">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] font-mono uppercase tracking-wider" style="color: var(--wiki-text-dim);">
            ${t('settings.system.favicon.recents')}
          </span>
          <button type="button" @click="$store.settings.clearRecentFavicons()"
            class="wiki-flat-btn !px-0 !py-0 text-[10.5px] opacity-65 hover:opacity-100"
            title="${escapeHtmlAttr(t('settings.system.favicon.clearRecentsTitle'))}">
            ${t('common.clear')}
          </button>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <template x-for="entry in $store.settings.recentFavicons" :key="entry.url">
            <div class="group/rec relative">
              <button type="button" @click="$store.settings.applyRecentFavicon(entry)"
                class="w-9 h-9 flex items-center justify-center border transition-all cursor-pointer p-1"
                :style="$store.settings.activeFavicon === entry.url
                  ? 'border-color: var(--wiki-accent); background: rgba(255,255,255,0.06); box-shadow: 0 0 0 1px var(--wiki-accent);'
                  : 'border-color: var(--wiki-border); background: transparent;'"
                :title="$store.i18n.t('settings.system.favicon.clickToApply', { name: entry.name })">
                <img :src="entry.url" :alt="entry.name" class="w-full h-full object-contain"
                  @error="$event.target.src = '/favicon.png'" />
              </button>
              <button type="button" @click.stop="$store.settings.removeRecentFavicon(entry.url)"
                class="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-[10px] leading-none opacity-0 group-hover/rec:opacity-100 transition-opacity cursor-pointer"
                style="background: var(--wiki-bg-outer); border: 1px solid var(--wiki-border-strong); color: var(--wiki-text-muted);"
                title="${escapeHtmlAttr(t('settings.system.favicon.removeRecent'))}">×</button>
            </div>
          </template>
        </div>
      </div>

    </div>
  </div>

</div>
`;
}
