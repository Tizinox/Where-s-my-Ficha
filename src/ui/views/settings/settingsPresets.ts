/**
 * @file src/ui/views/settings/settingsPresets.ts
 * Vista unificada de Temas y Kits con previsualización elegante integrada
 * en cada tarjeta (sistema y usuario) y controles completos de edición.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

export function renderSettingsPresets(): string {
  return `<!-- SUB-PESTAÑA 2: TEMAS Y KITS (PREVISUALIZACIÓN INTEGRADA EN CADA TEMA) -->
<div class="space-y-5"
  x-data="{
    kitPage: 1,
    kitsPerPage: 6,
    get totalKitPages() {
      const len = ($store.settings.filteredThemeKits || []).length;
      return Math.max(1, Math.ceil(len / this.kitsPerPage));
    },
    get safeKitPage() {
      return Math.min(Math.max(1, this.kitPage), this.totalKitPages);
    },
    get pagedThemeKits() {
      const list = $store.settings.filteredThemeKits || [];
      const start = (this.safeKitPage - 1) * this.kitsPerPage;
      return list.slice(start, start + this.kitsPerPage);
    },
    get pageRangeStart() {
      const len = ($store.settings.filteredThemeKits || []).length;
      return len === 0 ? 0 : ((this.safeKitPage - 1) * this.kitsPerPage) + 1;
    },
    get pageRangeEnd() {
      const len = ($store.settings.filteredThemeKits || []).length;
      return Math.min(len, this.safeKitPage * this.kitsPerPage);
    },
    goToKitPage(page) {
      const target = Math.min(Math.max(1, page), this.totalKitPages);
      this.kitPage = target;
      this.$nextTick(() => {
        window.lucide?.createIcons?.({ root: this.$refs.kitsGrid || this.$el });
      });
    },
    prevKitPage() {
      if (this.safeKitPage > 1) this.goToKitPage(this.safeKitPage - 1);
    },
    nextKitPage() {
      if (this.safeKitPage < this.totalKitPages) this.goToKitPage(this.safeKitPage + 1);
    }
  }"
  x-init="$store.settings.preloadAllKitFonts()"
  x-effect="if (kitPage > totalKitPages) kitPage = 1">

  <div class="wiki-settings-pane-head flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="wiki-settings-pane-title">${t('settings.presets.title')}</h2>
      <p class="wiki-settings-pane-desc">${t('settings.presets.desc')}</p>
    </div>

    <div class="flex items-center gap-1.5 flex-wrap">
      <template x-if="$store.settings.customFontsEasterEggUnlocked">
        <div class="inline-flex items-center gap-1.5">
          <button type="button"
            data-open-custom-fonts-modal="true"
            @click="$store.settings.openCustomFontsModal()"
            class="wiki-flat-btn"
            title="${escapeHtmlAttr(t('settings.presets.localFontsTitle'))}">
            <i data-lucide="type" class="w-3.5 h-3.5"></i>
            <span>${t('settings.presets.localFonts')}</span>
            <span x-show="($store.settings.customLocalFonts || []).length > 0"
              class="text-[10px] font-mono px-1.5 py-0.5 rounded-full"
              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 18%, transparent); color: var(--wiki-accent, #C8AA6E);"
              x-text="($store.settings.customLocalFonts || []).length"></span>
          </button>
          <span class="wiki-flat-divider"></span>
        </div>
      </template>
      <button type="button" @click="$store.settings.openImportKitModal()" class="wiki-flat-btn" title="${escapeHtmlAttr(t('settings.presets.importTitle'))}">
        <i data-lucide="download" class="w-3.5 h-3.5"></i>
        <span>${t('common.import')}</span>
      </button>
      <span class="wiki-flat-divider"></span>
      <button type="button" @click="$store.settings.openDesigner()" class="wiki-flat-btn is-primary">
        <i data-lucide="plus" class="w-3.5 h-3.5"></i>
        <span>${t('settings.presets.createKit')}</span>
      </button>
    </div>
  </div>

  <!-- FRANJA PRINCIPAL: TEMA ACTIVO + PERSONALIZAR EN VIVO (PLANO) -->
  <section class="wiki-settings-section flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    x-data="{ get activeKit() { return $store.settings.getActiveThemeKit(); } }">
    <div class="space-y-2 min-w-0">
      <div class="flex items-center gap-2.5 flex-wrap">
        <span class="text-[10px] font-mono font-bold uppercase tracking-wider"
          style="color: var(--wiki-accent);">
          ${t('settings.presets.activeTheme')}
        </span>
        <span class="wiki-flat-divider"></span>
        <span class="text-sm font-semibold text-[var(--wiki-text-main)] truncate"
          x-text="activeKit ? activeKit.name : $store.i18n.t('settings.presets.customStyle')"></span>
      </div>

      <div class="flex items-center gap-3 flex-wrap text-xs" style="color: var(--wiki-text-muted);">
        <div class="flex items-center gap-1.5">
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.accentColor || '#C8AA6E')" title="${escapeHtmlAttr(t('settings.presets.channelPrimary'))}"></span>
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.secondaryColor || '#8B7355')" title="${escapeHtmlAttr(t('settings.presets.channelSecondary'))}"></span>
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.tertiaryColor || '#94A3B8')" title="${escapeHtmlAttr(t('settings.presets.channelTertiary'))}"></span>
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.surfaceColor || '#1E1F26')" title="${escapeHtmlAttr(t('settings.presets.channelSurface'))}"></span>
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.borderColor || '#3D4154')" title="${escapeHtmlAttr(t('settings.presets.channelBorder'))}"></span>
        </div>
        <span class="truncate"
          x-text="\`\${$store.settings.resolveFontName($store.settings.fontDisplay, 'Barlow Condensed')} · \${$store.settings.cornerStyle === 'chamfer' ? $store.i18n.t('settings.identity.cornerChamfer') : ($store.settings.cornerStyle === 'sharp' ? $store.i18n.t('settings.identity.cornerSharp') : $store.i18n.t('settings.identity.cornerRounded'))} · \${$store.settings.density === 'compact' ? $store.i18n.t('settings.identity.densityCompact') : ($store.settings.density === 'comfortable' ? $store.i18n.t('settings.identity.densityComfortable') : $store.i18n.t('settings.identity.densityNormal'))}\`"></span>
      </div>
    </div>

    <div class="flex items-center gap-2 shrink-0 flex-wrap">
      <button type="button" @click="$store.settings.openActiveThemeInDesigner()"
        class="wiki-flat-btn is-primary">
        <i data-lucide="palette" class="w-3.5 h-3.5"></i>
        <span>${t('settings.presets.customizeCurrent')}</span>
      </button>
    </div>
  </section>

  <!-- Buscador + filtro por origen (plano sin cajas) -->
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="relative flex-1 min-w-[200px]">
      <i data-lucide="search" class="w-3.5 h-3.5 absolute left-1 top-1/2 -translate-y-1/2 pointer-events-none"
        style="color: var(--wiki-text-dim);"></i>
      <input type="text" x-model="$store.settings.kitSearchQuery"
        @input="kitPage = 1"
        placeholder="${escapeHtmlAttr(t('settings.presets.searchPlaceholder'))}"
        class="wiki-flat-input w-full !pl-6 !pr-6" />
      <button type="button" x-show="$store.settings.kitSearchQuery"
        @click="$store.settings.kitSearchQuery = ''; kitPage = 1"
        class="absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
        style="color: var(--wiki-text-muted);" title="${escapeHtmlAttr(t('common.clear'))}">
        <i data-lucide="x" class="w-3.5 h-3.5"></i>
      </button>
    </div>

    <div class="flex items-center gap-1 flex-wrap">
      <button type="button" @click="$store.settings.kitCategoryFilter = 'all'; kitPage = 1"
        :class="{ 'is-active': $store.settings.kitCategoryFilter === 'all' }"
        class="wiki-flat-tab">${t('common.all')}</button>
      <button type="button" @click="$store.settings.kitCategoryFilter = 'system'; kitPage = 1"
        :class="{ 'is-active': $store.settings.kitCategoryFilter === 'system' }"
        class="wiki-flat-tab">${t('settings.presets.filterSystem')}</button>
      <button type="button" @click="$store.settings.kitCategoryFilter = 'custom'; kitPage = 1"
        :class="{ 'is-active': $store.settings.kitCategoryFilter === 'custom' }"
        class="wiki-flat-tab">${t('settings.presets.filterCustom')}</button>

      <!-- Mini-navegador de catálogo compacto (solo si supera 6 temas) -->
      <template x-if="totalKitPages > 1">
        <div class="inline-flex items-center gap-1 ml-1 pl-2 border-l" style="border-color: var(--wiki-border);">
          <button type="button" @click="prevKitPage()" :disabled="safeKitPage <= 1"
            class="wiki-flat-btn !p-1 disabled:opacity-30 disabled:cursor-not-allowed"
            title="${escapeHtmlAttr(t('settings.presets.prevPage'))}"
            aria-label="${escapeHtmlAttr(t('settings.presets.prevPage'))}">
            <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
          </button>
          <span class="text-[11px] font-mono tabular-nums px-1 select-none" style="color: var(--wiki-text-muted);"
            x-text="safeKitPage + ' / ' + totalKitPages"></span>
          <button type="button" @click="nextKitPage()" :disabled="safeKitPage >= totalKitPages"
            class="wiki-flat-btn !p-1 disabled:opacity-30 disabled:cursor-not-allowed"
            title="${escapeHtmlAttr(t('settings.presets.nextPage'))}"
            aria-label="${escapeHtmlAttr(t('settings.presets.nextPage'))}">
            <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </template>
    </div>
  </div>

  <!-- CUADRÍCULA UNIFICADA DE TEMAS CON PREVISUALIZACIÓN EDITORIAL EN VIVO (GRUPOS DE 6) -->
  <div id="theme-kits-grid" x-ref="kitsGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <template x-for="kit in pagedThemeKits" :key="kit.id || kit.name">
      <article class="wiki-settings-section wiki-theme-kit-card !p-0 overflow-visible flex flex-col justify-between relative transition-all"
        x-data="{ kitMenuOpen: false, get pv() { return $store.settings.getKitPreviewTokens(kit); } }"
        :class="{ 'is-menu-open': kitMenuOpen }"
        :style="$store.settings.isKitActive(kit) ? 'border-color: var(--wiki-accent); box-shadow: 0 0 0 1px var(--wiki-accent);' : ''">

        <!-- Escenario de Previsualización Elegante del Tema (Header + HUD + Tipografía) -->
        <div class="p-3 pb-0">
          <div class="theme-kit-preview-stage overflow-hidden transition-all"
            :data-protect-contrast="pv?.isLight ? null : 'true'"
            :style="
              'background-color: ' + (pv?.surface || '#1e1f26') + '; ' +
              'border-style: solid; ' +
              'border-width: ' + (pv?.borderWidth || 1) + 'px; ' +
              'border-color: ' + (pv?.border || '#3d4154') + '; ' +
              'border-radius: ' + (pv?.cornerStyle === 'rounded' ? '10px' : '0px') + '; ' +
              'clip-path: ' + (pv?.cornerStyle === 'chamfer' ? 'polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)' : 'none') + '; ' +
              'box-shadow: ' + (pv?.disableGlowEffects ? 'none' : ('0 0 18px ' + (pv?.glow || pv?.accent || '#00F0FF') + '26')) + ';'
            ">

            <!-- Mini Barra Superior (Header armonizado con el tema) -->
            <div class="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b"
              :style="
                'background-color: ' + (pv?.headerBg || '#181920') + '; ' +
                'background-image: ' + (pv?.headerGradient || 'none') + '; ' +
                'border-bottom-color: ' + (pv?.headerBorder || pv?.border || '#3d4154') + '; ' +
                'color: ' + (pv?.headerText || '#eef0f6') + ';'
              ">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2 h-2 rounded-full shrink-0" data-protect-circle data-protect-radius
                  :style="'background-color: ' + (pv?.accent || '#C8AA6E')"></span>
                <span class="text-[9px] font-bold uppercase tracking-wider truncate"
                  :style="'font-family: \\'' + (pv?.fontDisplay || 'Barlow Condensed') + '\\', sans-serif; color: ' + (pv?.headerText || '#eef0f6')">
                  WHERE'S MY FICHA
                </span>
              </div>
              <div class="flex items-center gap-2 text-[8px] uppercase tracking-wider shrink-0"
                :style="'font-family: \\'' + (pv?.fontHud || 'Inter Tight') + '\\', sans-serif;'">
                <span class="pb-0.5 font-semibold"
                  :style="'color: ' + (pv?.accent || '#C8AA6E') + '; border-bottom: 1.5px solid ' + (pv?.accent || '#C8AA6E')">${t('nav.charactersShort')}</span>
                <span :style="'color: ' + (pv?.headerMuted || '#a4aab9')">${t('nav.tierList')}</span>
              </div>
            </div>

            <!-- Mini Lienzo del Tema (Título Display + Insignias HUD + Bloque Input) -->
            <div class="p-3 space-y-2"
              :style="'background-color: ' + (pv?.canvasBg || pv?.surface || '#1e1f26') + ';'">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-sm font-bold leading-tight truncate tracking-wide"
                    :style="'font-family: \\'' + (pv?.fontDisplay || 'Barlow Condensed') + '\\', sans-serif; color: ' + (pv?.accent || '#C8AA6E')"
                    x-text="kit.name"></div>
                  <div class="text-[10px] truncate mt-0.5"
                    :style="'font-family: \\'' + (pv?.fontInput || 'Inter Tight') + '\\', sans-serif; color: ' + (pv?.textMuted || '#a0a4b8')">
                    ${t('settings.presets.previewSubtitle')}
                  </div>
                </div>

                <span x-show="$store.settings.isKitActive(kit)"
                  class="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 shrink-0"
                  :style="'background: ' + (pv?.accent || '#C8AA6E') + '22; color: ' + (pv?.accent || '#C8AA6E') + '; border: 1px solid ' + (pv?.accent || '#C8AA6E') + '; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')">
                  ${t('settings.presets.badgeActive')}
                </span>
                <span x-show="!$store.settings.isKitActive(kit)"
                  class="text-[9px] font-mono uppercase px-1.5 py-0.5 shrink-0"
                  :style="'color: ' + (pv?.textMuted || '#a0a4b8') + '; border: 1px solid ' + (pv?.border || '#3d4154') + '; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')"
                  x-text="kit.isCustom ? $store.i18n.t('settings.presets.badgeCustom') : $store.i18n.t('settings.presets.badgeSystem')">
                </span>
              </div>

              <!-- Fila de Etiquetas HUD + Tier -->
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-semibold"
                  :style="'font-family: \\'' + (pv?.fontHud || 'Inter Tight') + '\\', sans-serif; color: ' + (pv?.secondary || '#8B7355') + '; border: 1px solid ' + (pv?.secondary || '#8B7355') + '60; background: ' + (pv?.secondary || '#8B7355') + '18; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')">
                  HUD · STATS
                </span>
                <span class="px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-bold"
                  :style="'font-family: \\'' + (pv?.fontTierlist || 'Barlow Condensed') + '\\', sans-serif; color: ' + (pv?.tertiary || '#94A3B8') + '; border: 1px solid ' + (pv?.tertiary || '#94A3B8') + '60; background: ' + (pv?.tertiary || '#94A3B8') + '18; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')">
                  TIER S
                </span>
                <span class="ml-auto px-1.5 py-0.5 text-[9px] truncate max-w-[115px]"
                  :style="'font-family: \\'' + (pv?.fontInput || 'Inter Tight') + '\\', monospace; color: ' + (pv?.textMain || '#f0f1f5') + '; background: ' + (pv?.elevatedBg || 'rgba(0,0,0,0.25)') + '; border: 1px solid ' + (pv?.border || '#3d4154') + '; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')">
                  &gt; OK_2026
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Metadatos, Paleta de 6 Canales y Acciones Completas -->
        <div class="p-3.5 pt-3 flex flex-col gap-3 flex-1 justify-between">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <p class="text-[11px] m-0 truncate" style="color: var(--wiki-text-muted);"
                x-text="\`\${kit.fontDisplay || $store.i18n.t('settings.presets.standardFont')} · \${kit.fontHud || $store.i18n.t('settings.presets.standardFont')} · \${kit.cornerStyle === 'chamfer' ? $store.i18n.t('settings.presets.cornerChamferShort') : (kit.cornerStyle === 'sharp' ? $store.i18n.t('settings.presets.cornerSharp') : $store.i18n.t('settings.presets.cornerRoundedShort'))}\`"></p>
            </div>

            <!-- Paleta visual completa (6 canales) -->
            <div class="flex items-center gap-1.5">
              <template x-for="swatch in ($store.settings.getKitPalette(kit) || [])" :key="swatch.key || swatch.label">
                <span class="w-4 h-4 rounded-full border border-black/35 shrink-0" data-protect-circle data-protect-radius
                  :style="'background-color: ' + swatch.color + ';'"
                  :title="swatch.label + ': ' + swatch.color"></span>
              </template>
            </div>
          </div>

          <!-- Barra de Acciones planas: Aplicar + Editar/Personalizar + Menú ••• -->
          <div class="flex items-center justify-between gap-2 pt-2 border-t" style="border-color: var(--wiki-border);">
            <button type="button"
              x-show="!$store.settings.isKitActive(kit)"
              @click="$store.settings.applyThemeKit(kit)"
              class="wiki-flat-btn is-primary !px-0">
              <span>${t('common.apply')}</span>
            </button>
            <span x-show="$store.settings.isKitActive(kit)"
              class="wiki-flat-btn is-active !px-0 !cursor-default">
              <i data-lucide="check" class="w-3.5 h-3.5"></i>
              <span>${t('settings.presets.inUse')}</span>
            </span>

            <div class="flex items-center gap-1.5">
              <button type="button"
                @click="$store.settings.openDesigner(kit)"
                class="wiki-flat-btn"
                :title="kit.isCustom ? $store.i18n.t('settings.presets.editCustomTitle') : $store.i18n.t('settings.presets.modifyCopyTitle')">
                <i data-lucide="sliders" class="w-3.5 h-3.5"></i>
                <span x-text="kit.isCustom ? $store.i18n.t('common.edit') : $store.i18n.t('settings.presets.modify')"></span>
              </button>

              <span class="wiki-flat-divider"></span>

              <div class="relative" @click.outside="kitMenuOpen = false">
                <button type="button" @click="kitMenuOpen = !kitMenuOpen" class="wiki-flat-btn !p-1" title="${escapeHtmlAttr(t('settings.presets.moreOptions'))}">
                  <i data-lucide="more-horizontal" class="w-3.5 h-3.5"></i>
                </button>

              <div x-show="kitMenuOpen" x-cloak
                x-transition:leave="transition ease-in duration-100"
                x-transition:leave-start="opacity-100 translate-y-0 scale-100"
                x-transition:leave-end="opacity-0 translate-y-1 scale-[0.97]"
                class="wimsf-cascade-menu is-origin-bottom absolute right-0 bottom-full mb-1 w-40 p-1 border shadow-xl z-30 space-y-0.5 text-xs"
                style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border-strong);">
                <button type="button" @click="$store.settings.duplicateKit(kit); kitMenuOpen = false"
                  class="w-full text-left px-2.5 py-1.5 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  style="color: var(--wiki-text-main);">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                  <span>${t('common.duplicate')}</span>
                </button>
                <button type="button" @click="$store.settings.openExportKit(kit); kitMenuOpen = false"
                  class="w-full text-left px-2.5 py-1.5 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  style="color: var(--wiki-text-main);">
                  <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
                  <span>${t('settings.presets.exportJson')}</span>
                </button>
                <template x-if="kit.isCustom">
                  <button type="button" @click="$store.settings.deleteCustomKit(kit.id); kitMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 hover:bg-rose-500/20 text-rose-400 flex items-center gap-2 cursor-pointer border-t border-white/10">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    <span>${t('common.delete')}</span>
                  </button>
                </template>
              </div>
            </div>
            </div>
          </div>
        </div>
      </article>
    </template>
  </div>

  <!-- Pie de paginación del mini-catálogo (solo cuando hay más de 6 temas) -->
  <div x-show="totalKitPages > 1" x-cloak
    class="flex items-center justify-between gap-3 pt-3 border-t text-xs"
    style="border-color: var(--wiki-border);">
    <span class="font-mono text-[11px] tabular-nums" style="color: var(--wiki-text-dim);"
      x-text="$store.i18n.t('settings.presets.rangeIndicator', { start: pageRangeStart, end: pageRangeEnd, total: ($store.settings.filteredThemeKits || []).length })"></span>

    <div class="flex items-center gap-1.5">
      <button type="button" @click="prevKitPage()" :disabled="safeKitPage <= 1"
        class="wiki-flat-btn !px-2 !py-1 disabled:opacity-30 disabled:cursor-not-allowed"
        title="${escapeHtmlAttr(t('settings.presets.prevPage'))}"
        aria-label="${escapeHtmlAttr(t('settings.presets.prevPage'))}">
        <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
      </button>

      <div class="flex items-center gap-1">
        <template x-for="p in totalKitPages" :key="'kit-pg-' + p">
          <button type="button" @click="goToKitPage(p)"
            class="wiki-flat-tab !py-0.5 !px-2 text-[11px] font-mono tabular-nums"
            :class="{ 'is-active': safeKitPage === p }"
            x-text="p"></button>
        </template>
      </div>

      <button type="button" @click="nextKitPage()" :disabled="safeKitPage >= totalKitPages"
        class="wiki-flat-btn !px-2 !py-1 disabled:opacity-30 disabled:cursor-not-allowed"
        title="${escapeHtmlAttr(t('settings.presets.nextPage'))}"
        aria-label="${escapeHtmlAttr(t('settings.presets.nextPage'))}">
        <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
      </button>
    </div>
  </div>

  <!-- Estado vacío -->
  <template x-if="$store.settings.filteredThemeKits.length === 0">
    <div class="py-10 text-center space-y-2">
      <p class="text-sm m-0" style="color: var(--wiki-text-muted);">${t('settings.presets.emptySearch')}</p>
      <button type="button"
        @click="$store.settings.kitSearchQuery = ''; $store.settings.kitCategoryFilter = 'all'; kitPage = 1"
        class="wiki-flat-btn is-primary mt-1">
        ${t('settings.presets.viewAllThemes')}
      </button>
    </div>
  </template>

</div>
`;
}
