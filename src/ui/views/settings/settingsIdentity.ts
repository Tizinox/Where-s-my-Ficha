/**
 * @file src/ui/views/settings/settingsIdentity.ts
 * Pestaña Interfaz: apariencia rápida (densidad, esquinas, brillos) y visibilidad con polaridad positiva unificada.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

export function renderSettingsIdentity(): string {
  return `<!-- SUB-PESTAÑA: INTERFAZ (APARIENCIA RÁPIDA Y VISIBILIDAD) -->
<div class="space-y-5"
  x-data="{
    generalToggles: [
      { prop: 'hideKeyboardBadges', inverted: true, toggle: 'toggleHideKeyboardBadges', titleKey: 'settings.identity.toggles.keyboardBadgesTitle', descKey: 'settings.identity.toggles.keyboardBadgesDesc' },
      { prop: 'showPlaceholders', inverted: false, toggle: 'toggleShowPlaceholders', titleKey: 'settings.identity.toggles.placeholdersTitle', descKey: 'settings.identity.toggles.placeholdersDesc' },
      { prop: 'hideAnimatedFrames', inverted: true, toggle: 'toggleHideAnimatedFrames', titleKey: 'settings.identity.toggles.animatedFramesTitle', descKey: 'settings.identity.toggles.animatedFramesDesc' },
      { prop: 'hideRecentSheetButton', inverted: true, toggle: 'toggleHideRecentSheetButton', titleKey: 'settings.identity.toggles.recentSheetTitle', descKey: 'settings.identity.toggles.recentSheetDesc' },
      { prop: 'disableSettingsInteractiveGrid', inverted: true, toggle: 'toggleDisableSettingsInteractiveGrid', titleKey: 'settings.identity.toggles.interactiveGridTitle', descKey: 'settings.identity.toggles.interactiveGridDesc' }
    ],
    sheetToggles: [
      { prop: 'hideQuickChips', inverted: true, toggle: 'toggleHideQuickChips', titleKey: 'settings.identity.toggles.quickChipsTitle', descKey: 'settings.identity.toggles.quickChipsDesc' },
      { prop: 'hidePowerScalingTierBadge', inverted: true, toggle: 'toggleHidePowerScalingTierBadge', titleKey: 'settings.identity.toggles.powerTierBadgeTitle', descKey: 'settings.identity.toggles.powerTierBadgeDesc' },
      { prop: 'hideCompletenessBar', inverted: true, toggle: 'toggleHideCompletenessBar', titleKey: 'settings.identity.toggles.completenessBarTitle', descKey: 'settings.identity.toggles.completenessBarDesc' },
      { prop: 'hideTabFieldCounters', inverted: true, toggle: 'toggleHideTabFieldCounters', titleKey: 'settings.identity.toggles.tabCountersTitle', descKey: 'settings.identity.toggles.tabCountersDesc' }
    ],
    isToggleOn(opt) {
      return opt.inverted ? !$store.settings[opt.prop] : Boolean($store.settings[opt.prop]);
    }
  }">

  <!-- Cabecera de sección -->
  <div class="wiki-settings-pane-head flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="wiki-settings-pane-title">${t('settings.identity.title')}</h2>
      <p class="wiki-settings-pane-desc">${t('settings.identity.desc')}</p>
    </div>
    <button type="button" @click="$store.settings.openActiveThemeInDesigner()" class="wiki-flat-btn is-primary shrink-0">
      <i data-lucide="palette" class="w-3.5 h-3.5"></i>
      <span>${t('settings.identity.colorsAndFonts')}</span>
    </button>
  </div>

  <!-- 1. APARIENCIA RÁPIDA (DENSIDAD, ESQUINAS Y BRILLOS SIN ENTRAR AL DISEÑADOR) -->
  <section class="wiki-settings-section space-y-3">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)]">${t('settings.identity.quickAppearance')}</div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">${t('settings.identity.densityTitle')}</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">${t('settings.identity.densityDesc')}</div>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button type="button" @click="$store.settings.setDensity('compact')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': $store.settings.density === 'compact' }">${t('settings.identity.densityCompact')}</button>
        <button type="button" @click="$store.settings.setDensity('normal')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': ($store.settings.density || 'normal') === 'normal' }">${t('settings.identity.densityNormal')}</button>
        <button type="button" @click="$store.settings.setDensity('comfortable')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': $store.settings.density === 'comfortable' }">${t('settings.identity.densityComfortable')}</button>
      </div>
    </div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">${t('settings.identity.cornersTitle')}</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">${t('settings.identity.cornersDesc')}</div>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button type="button" @click="$store.settings.setCornerStyle('rounded')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': ($store.settings.cornerStyle || 'rounded') === 'rounded' }">${t('settings.identity.cornerRounded')}</button>
        <button type="button" @click="$store.settings.setCornerStyle('sharp')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': $store.settings.cornerStyle === 'sharp' }">${t('settings.identity.cornerSharp')}</button>
        <button type="button" @click="$store.settings.setCornerStyle('chamfer')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': $store.settings.cornerStyle === 'chamfer' }">${t('settings.identity.cornerChamfer')}</button>
      </div>
    </div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">${t('settings.identity.glowTitle')}</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">${t('settings.identity.glowDesc')}</div>
      </div>
      <button type="button" role="switch" :aria-checked="String(!$store.settings.disableGlowEffects)"
        class="wiki-switch shrink-0" :class="{ 'is-on': !$store.settings.disableGlowEffects }"
        @click="$store.settings.toggleDisableGlowEffects()">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>
  </section>

  <!-- 2. PANEL PRINCIPAL -->
  <section class="wiki-settings-section space-y-2.5">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)]">${t('settings.identity.dashboardSection')}</div>

    <div class="flex items-center justify-between gap-3">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">${t('settings.identity.scrimTitle')}</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">${t('settings.identity.scrimDesc')}</div>
      </div>
      <span class="font-mono text-xs font-semibold shrink-0" style="color: var(--wiki-accent);"
        x-text="($store.settings.bannerScrimOpacity ?? 100) === 0 ? $store.i18n.t('settings.identity.scrimDisabled') : (($store.settings.bannerScrimOpacity ?? 100) + '%')"></span>
    </div>

    <input type="range" min="0" max="100" step="5"
      :value="$store.settings.bannerScrimOpacity ?? 100"
      @input="$store.settings.setBannerScrimOpacity($event.target.value)"
      class="wiki-range w-full cursor-pointer"
      aria-label="${escapeHtmlAttr(t('settings.identity.scrimAria'))}" />

    <div class="flex flex-wrap items-center gap-2">
      <button type="button" @click="$store.settings.setBannerScrimOpacity(0)"
        class="wiki-flat-tab !py-1 !px-1.5"
        :class="{ 'is-active': ($store.settings.bannerScrimOpacity ?? 100) === 0 }">
        ${t('settings.identity.scrimNone')}
      </button>
      <button type="button" @click="$store.settings.setBannerScrimOpacity(50)"
        class="wiki-flat-tab !py-1 !px-1.5"
        :class="{ 'is-active': ($store.settings.bannerScrimOpacity ?? 100) === 50 }">
        ${t('settings.identity.scrimSoft')}
      </button>
      <button type="button" @click="$store.settings.setBannerScrimOpacity(100)"
        class="wiki-flat-tab !py-1 !px-1.5"
        :class="{ 'is-active': ($store.settings.bannerScrimOpacity ?? 100) === 100 }">
        ${t('settings.identity.scrimCinematic')}
      </button>
    </div>
  </section>

  <!-- 3. VISIBILIDAD GENERAL (POLARIDAD POSITIVA: ENCENDIDO = VISIBLE) -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">${t('settings.identity.generalVisibility')}</div>

    <template x-for="opt in generalToggles" :key="opt.prop">
      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]" x-text="$store.i18n.t(opt.titleKey)"></div>
          <div class="text-xs text-[var(--wiki-text-muted)]" x-text="$store.i18n.t(opt.descKey)"></div>
        </div>
        <button type="button" role="switch" :aria-checked="String(isToggleOn(opt))"
          class="wiki-switch shrink-0" :class="{ 'is-on': isToggleOn(opt) }"
          @click="$store.settings[opt.toggle]()">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>
    </template>
  </section>

  <!-- 4. ELEMENTOS DENTRO DE LAS FICHAS (POLARIDAD POSITIVA: ENCENDIDO = VISIBLE) -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">${t('settings.identity.sheetElements')}</div>

    <!-- Íconos decorativos con selector por nivel en lenguaje claro -->
    <div class="py-2.5 border-b border-[var(--wiki-border)] space-y-2">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">${t('settings.identity.iconsTitle')}</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">${t('settings.identity.iconsDesc')}</div>
        </div>
        <button type="button" role="switch" :aria-checked="String(!$store.settings.hideAllIcons)"
          class="wiki-switch shrink-0" :class="{ 'is-on': !$store.settings.hideAllIcons }"
          @click="$store.settings.toggleHideAllIcons()">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>

      <button type="button" @click="$store.settings.toggleIconHierarchyExpanded()"
        class="text-xs text-[var(--wiki-text-muted)] hover:text-[var(--wiki-accent)] inline-flex items-center gap-1 cursor-pointer">
        <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform" :class="$store.settings.iconHierarchyExpanded ? 'rotate-180' : ''"></i>
        ${t('settings.identity.iconsByLevel')}
      </button>

      <div x-show="$store.settings.iconHierarchyExpanded" class="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
        <button type="button" @click="$store.settings.toggleHideIconsH1()" class="wiki-flat-tab !py-1 !px-1"
          :class="{ 'is-active': !$store.settings.hideIconsH1 }">
          <span>${t('settings.identity.iconsH1')}</span><span class="font-mono text-[10px] opacity-70" x-text="$store.settings.hideIconsH1 ? $store.i18n.t('common.hidden') : $store.i18n.t('common.visible')"></span>
        </button>
        <button type="button" @click="$store.settings.toggleHideIconsH2()" class="wiki-flat-tab !py-1 !px-1"
          :class="{ 'is-active': !$store.settings.hideIconsH2 }">
          <span>${t('settings.identity.iconsH2')}</span><span class="font-mono text-[10px] opacity-70" x-text="$store.settings.hideIconsH2 ? $store.i18n.t('common.hidden') : $store.i18n.t('common.visible')"></span>
        </button>
        <button type="button" @click="$store.settings.toggleHideIconsH3()" class="wiki-flat-tab !py-1 !px-1"
          :class="{ 'is-active': !$store.settings.hideIconsH3 }">
          <span>${t('settings.identity.iconsH3')}</span><span class="font-mono text-[10px] opacity-70" x-text="$store.settings.hideIconsH3 ? $store.i18n.t('common.hidden') : $store.i18n.t('common.visible')"></span>
        </button>
        <button type="button" @click="$store.settings.toggleHideIconsLabels()" class="wiki-flat-tab !py-1 !px-1"
          :class="{ 'is-active': !$store.settings.hideIconsLabels }">
          <span>${t('settings.identity.iconsLabels')}</span><span class="font-mono text-[10px] opacity-70" x-text="$store.settings.hideIconsLabels ? $store.i18n.t('common.hidden') : $store.i18n.t('common.visible')"></span>
        </button>
      </div>
    </div>

    <template x-for="opt in sheetToggles" :key="opt.prop">
      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]" x-text="$store.i18n.t(opt.titleKey)"></div>
          <div class="text-xs text-[var(--wiki-text-muted)]" x-text="$store.i18n.t(opt.descKey)"></div>
        </div>
        <button type="button" role="switch" :aria-checked="String(isToggleOn(opt))"
          class="wiki-switch shrink-0" :class="{ 'is-on': isToggleOn(opt) }"
          @click="$store.settings[opt.toggle]()">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>
    </template>
  </section>

</div>`;
}
