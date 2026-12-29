/**
 * @file src/ui/views/settings/settingsEnvironment.ts
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

export function renderSettingsEnvironment(): string {
  return `<!-- SUB-PESTAÑA 3: FONDOS DE PANTALLA (DIRECTO E INTERACTIVO) -->
<div x-data="{
    draggingSurface: '',
    showAnimatedGallery: false,
    tuningFlash: false,
    lightOutLevel: 0,
    _lightOutTimers: [],
    _lightOutActive: false,
    isDarkenedMax() {
      const s = $store.settings;
      if (!s || s.unlockedAnimatedBgs) return false;
      const surf = s.activeEnvSurface;
      if (surf === 'dashboard') return Number(s.dashboardBgOpacity) >= 100 && Number(s.dashboardBgBlur) >= 30;
      if (surf === 'tierlist') return Number(s.tierlistBgOpacity) >= 100 && Number(s.tierlistBgBlur) >= 30;
      if (surf === 'character') {
        const bg = $store.characters.active?.presentation?.background;
        return !!$store.characters.active && Number(bg?.scrim ?? 20) >= 100 && Number(bg?.blur || 0) >= 30;
      }
      return false;
    },
    syncLightOutTimer() {
      const dark = this.isDarkenedMax();
      if (dark && !this._lightOutActive) {
        this._lightOutActive = true;
        this.lightOutLevel = 0;
        this._lightOutTimers.push(setTimeout(() => { if (this._lightOutActive) this.lightOutLevel = 1; }, 2200));
        this._lightOutTimers.push(setTimeout(() => { if (this._lightOutActive) this.lightOutLevel = 2; }, 4500));
        this._lightOutTimers.push(setTimeout(() => { if (this._lightOutActive) this.lightOutLevel = 3; }, 6800));
      } else if (!dark && this._lightOutActive) {
        this.clearLightOutTimers();
      }
    },
    clearLightOutTimers() {
      this._lightOutTimers.forEach((id) => clearTimeout(id));
      this._lightOutTimers = [];
      this._lightOutActive = false;
      this.lightOutLevel = 0;
    },
    triggerLightOutUnlock(surface) {
      this.clearLightOutTimers();
      this.tuningFlash = true;
      $store.settings.unlockAnimatedBgsSecret(surface);
      this.showAnimatedGallery = true;
      setTimeout(() => { this.tuningFlash = false; }, 550);
    }
  }" x-effect="syncLightOutTimer()" class="space-y-5">

  <div class="wiki-settings-pane-head">
    <h2 class="wiki-settings-pane-title">${t('settings.environment.title')}</h2>
    <p class="wiki-settings-pane-desc">${t('settings.environment.desc')}</p>
  </div>

  <!-- Inputs ocultos (IDs estables para accesibilidad y tests) -->
  <input id="dashboard-bg-upload" type="file"
    :accept="$store.settings.unlockedVideoBg ? 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm' : 'image/png,image/jpeg,image/webp,image/gif'"
    class="hidden" @change="$store.settings.uploadDashboardBgImage($event)">
  <input id="tierlist-bg-upload" type="file"
    :accept="$store.settings.unlockedVideoBg ? 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm' : 'image/png,image/jpeg,image/webp,image/gif'"
    class="hidden" @change="$store.settings.uploadTierlistBgImage($event)">
  <input id="char-bg-upload" type="file"
    :accept="$store.settings.unlockedVideoBg ? 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm' : 'image/png,image/jpeg,image/webp,image/gif'"
    class="hidden" @change="$store.characters.uploadBackgroundImage($event)">

  <!-- Paso 1: Elegir vista -->
  <div class="wiki-segmented w-full">
    <button type="button" @click="$store.settings.setEnvSurface('dashboard')"
      :class="{ 'is-active': $store.settings.activeEnvSurface === 'dashboard' }"
      class="wiki-segmented-btn flex-1 justify-center">
      <i data-lucide="layout-grid" class="w-3.5 h-3.5"></i>
      <span>${t('settings.environment.surfaceDashboard')}</span>
    </button>
    <button type="button" @click="$store.settings.setEnvSurface('tierlist')"
      :class="{ 'is-active': $store.settings.activeEnvSurface === 'tierlist' }"
      class="wiki-segmented-btn flex-1 justify-center">
      <i data-lucide="trophy" class="w-3.5 h-3.5"></i>
      <span>${t('settings.environment.surfaceTierlist')}</span>
    </button>
    <button type="button" @click="$store.settings.setEnvSurface('character')"
      :class="{ 'is-active': $store.settings.activeEnvSurface === 'character' }"
      class="wiki-segmented-btn flex-1 justify-center">
      <i data-lucide="file-text" class="w-3.5 h-3.5"></i>
      <span>${t('settings.environment.surfaceCharacter')}</span>
    </button>
  </div>

  <!-- ════════ 1. PANEL PRINCIPAL ════════ -->
  <div x-show="$store.settings.activeEnvSurface === 'dashboard'" class="space-y-4">
    <!-- Visor interactivo: clic, arrastrar y soltar o pegar imagen -->
    <div tabindex="0" role="button"
      @click="$store.settings.triggerEnvBgUpload('dashboard')"
      @keydown.enter.prevent="$store.settings.triggerEnvBgUpload('dashboard')"
      @keydown.space.prevent="$store.settings.triggerEnvBgUpload('dashboard')"
      @dragover.prevent="draggingSurface = 'dashboard'"
      @dragleave.prevent="if (!$el.contains($event.relatedTarget)) draggingSurface = ''"
      @drop.prevent="draggingSurface = ''; $store.settings.handleEnvBgDrop('dashboard', $event)"
      @paste="$store.settings.handleEnvBgPaste('dashboard', $event)"
      class="group relative w-full h-48 overflow-hidden border select-none cursor-pointer transition-all outline-none focus-visible:ring-1"
      :class="draggingSurface === 'dashboard' ? 'border-dashed' : ''"
      :style="draggingSurface === 'dashboard'
        ? 'background: var(--wiki-bg-outer); border-color: var(--wiki-accent); box-shadow: inset 0 0 0 1px var(--wiki-accent);'
        : 'background: var(--wiki-bg-outer); border-color: var(--wiki-border);'">

      <template x-if="$store.settings.dashboardBgMode === 'pattern'">
        <div class="w-full h-full pointer-events-none"
          style="background-image: linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px); background-size: 24px 24px;"></div>
      </template>

      <template x-if="$store.settings.dashboardBgMode === 'custom' && $store.settings.dashboardBgUrl">
        <div class="w-full h-full relative overflow-hidden pointer-events-none">
          <template x-if="$store.settings.isAnimatedBg($store.settings.dashboardBgUrl)">
            <canvas x-animated-bg="$store.settings.dashboardBgUrl" class="w-full h-full block" :style="$store.settings.getDashboardBgStyle()"></canvas>
          </template>
          <template x-if="$store.settings.isVideoBg($store.settings.dashboardBgUrl)">
            <video x-bg-video="$store.settings.dashboardBgUrl" class="w-full h-full object-cover" :style="$store.settings.getDashboardBgStyle()"></video>
          </template>
          <template x-if="!$store.settings.isSpecialBg($store.settings.dashboardBgUrl)">
            <img :src="$store.settings.dashboardBgUrl" class="w-full h-full object-cover" :style="$store.settings.getDashboardBgStyle()" alt="" />
          </template>
          <div class="absolute inset-0 bg-[#0a0c0e]" :style="\`opacity: \${($store.settings.dashboardBgOpacity ?? 60) / 100};\`"></div>
        </div>
      </template>

      <template x-if="$store.settings.dashboardBgMode === 'dynamic'">
        <div class="w-full h-full relative overflow-hidden pointer-events-none">
          <template x-if="$store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl">
            <div class="w-full h-full relative">
              <template x-if="$store.settings.isAnimatedBg($store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl)">
                <canvas x-animated-bg="$store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl"
                  class="w-full h-full block" :style="$store.settings.getDashboardBgStyle()"></canvas>
              </template>
              <template x-if="!$store.settings.isAnimatedBg($store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl)">
                <img :src="$store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl"
                  class="w-full h-full object-cover" :style="$store.settings.getDashboardBgStyle()" alt="" />
              </template>
              <div class="absolute inset-0 bg-[#0a0c0e]" :style="\`opacity: \${($store.settings.dashboardBgOpacity ?? 60) / 100};\`"></div>
            </div>
          </template>
          <template x-if="!($store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl)">
            <div class="w-full h-full"
              style="background-image: linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px); background-size: 24px 24px;"></div>
          </template>
        </div>
      </template>

      <!-- Estado vacío / guía central cuando no hay imagen custom visible -->
      <div x-show="(($store.settings.dashboardBgMode === 'custom' && !$store.settings.dashboardBgUrl) || $store.settings.dashboardBgMode === 'pattern') && !(!$store.settings.unlockedAnimatedBgs && Number($store.settings.dashboardBgOpacity) >= 100 && Number($store.settings.dashboardBgBlur) >= 30)"
        class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center px-4 pointer-events-none transition-opacity"
        :class="$store.settings.dashboardBgMode === 'pattern' ? 'opacity-70 group-hover:opacity-100' : 'opacity-90 group-hover:opacity-100'">
        <i data-lucide="image-plus" class="w-6 h-6" style="color: var(--wiki-accent);"></i>
        <span class="text-xs font-medium" style="color: var(--wiki-text-main);"
          x-text="$store.settings.dashboardBgMode === 'pattern' ? $store.i18n.t('settings.environment.gridActive') : $store.i18n.t('settings.environment.dropPrompt')"></span>
        <span class="text-[11px]" style="color: var(--wiki-text-dim);"
          x-text="$store.settings.dashboardBgMode === 'pattern' ? $store.i18n.t('settings.environment.gridHint') : ($store.settings.unlockedVideoBg ? $store.i18n.t('settings.environment.videoFormatsHint') : $store.i18n.t('settings.environment.imageFormatsHint'))"></span>
      </div>

      <!-- Secreto "Apagar la luz": aparece despacio tras unos segundos en oscuridad total -->
      <template x-if="!$store.settings.unlockedAnimatedBgs && Number($store.settings.dashboardBgOpacity) >= 100 && Number($store.settings.dashboardBgBlur) >= 30 && lightOutLevel > 0">
        <div class="absolute inset-0 flex items-center justify-center bg-black/85 z-20 transition-opacity duration-1000" @click.stop>
          <button type="button" @click.stop="triggerLightOutUnlock('dashboard')"
            class="group/sig flex flex-col items-center gap-2.5 px-5 py-3 cursor-pointer transition-all duration-1000 hover:scale-105 focus:outline-none"
            :style="lightOutLevel === 1 ? 'opacity: 0.28;' : (lightOutLevel === 2 ? 'opacity: 0.65;' : 'opacity: 1;')">
            <span class="relative flex h-5 w-5 items-center justify-center">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full"
                :style="lightOutLevel === 1 ? 'background-color: var(--wiki-accent); opacity: 0.35; animation-duration: 2.6s;' : (lightOutLevel === 2 ? 'background-color: var(--wiki-accent); opacity: 0.55; animation-duration: 1.8s;' : 'background-color: var(--wiki-accent); opacity: 0.75;')"></span>
              <span class="relative inline-flex h-2.5 w-2.5 rotate-45 transition-all duration-1000"
                style="background-color: var(--wiki-accent); box-shadow: 0 0 14px var(--wiki-accent);"></span>
            </span>
            <span x-show="lightOutLevel >= 2"
              class="text-[11px] font-mono tracking-[0.28em] uppercase animate-pulse transition-opacity duration-1000"
              style="color: var(--wiki-accent);">
              ${t('settings.environment.signalDetected')}
            </span>
            <span x-show="lightOutLevel >= 3"
              class="text-[10px] tracking-wider opacity-60 group-hover/sig:opacity-100 transition-opacity duration-700"
              style="color: var(--wiki-text-dim);">
              ${t('settings.environment.clickToTune')}
            </span>
          </button>
        </div>
      </template>

      <!-- Flash de sintonización al desbloquear -->
      <div x-show="tuningFlash" class="absolute inset-0 z-30 pointer-events-none animate-pulse"
        style="background: radial-gradient(circle, var(--wiki-accent) 0%, transparent 72%); opacity: 0.55;"></div>

      <!-- Indicador discreto cuando sigue al personaje abierto -->
      <div x-show="$store.settings.dashboardBgMode === 'dynamic'"
        class="absolute inset-x-0 bottom-0 px-3 py-2 flex items-center justify-between gap-2 text-[11px] pointer-events-none"
        style="background: linear-gradient(to top, rgba(6,8,12,0.82), transparent); color: rgba(255,255,255,0.85);">
        <span>${t('settings.environment.followingCharacter')}</span>
        <span class="opacity-70 group-hover:opacity-100 transition-opacity">${t('settings.environment.clickOrDragOwn')}</span>
      </div>

      <!-- Barra flotante limpia sobre imagen o fondo animado cargado -->
      <div x-show="$store.settings.dashboardBgMode === 'custom' && $store.settings.dashboardBgUrl"
        class="absolute inset-x-0 bottom-0 px-3 py-2.5 flex items-center justify-between gap-2 transition-opacity duration-150 opacity-90 group-hover:opacity-100"
        style="background: linear-gradient(to top, rgba(6,8,12,0.88) 0%, rgba(6,8,12,0.45) 65%, transparent 100%);">
        <span class="text-[11px] text-white/70 pointer-events-none hidden sm:inline"
          x-text="$store.settings.isAnimatedBg($store.settings.dashboardBgUrl) ? $store.i18n.t('settings.environment.animatedHint') : ($store.settings.isVideoBg($store.settings.dashboardBgUrl) ? $store.i18n.t('settings.environment.videoLoopHint') : $store.i18n.t('settings.environment.viewerChangeHint'))"></span>
        <div class="flex items-center gap-1.5 ml-auto" @click.stop>
          <button type="button" @click="$store.settings.triggerEnvBgUpload('dashboard')"
            class="wiki-flat-btn !px-2 !py-1 text-xs !text-white/90 hover:!text-[var(--wiki-accent)]">
            <i data-lucide="upload" class="w-3.5 h-3.5"></i>
            <span>${t('common.change')}</span>
          </button>
          <template x-if="!$store.settings.isSpecialBg($store.settings.dashboardBgUrl)">
            <div class="contents">
              <span class="wiki-flat-divider !bg-white/20"></span>
              <button type="button" @click="$store.settings.openCropperForDashboard()"
                class="wiki-flat-btn !px-2 !py-1 text-xs !text-white/90 hover:!text-[var(--wiki-accent)]">
                <i data-lucide="crop" class="w-3.5 h-3.5"></i>
                <span>${t('settings.environment.frame')}</span>
              </button>
              <button type="button" @click="$store.settings.resetDashboardBgFrame()"
                class="wiki-flat-btn !p-1.5 !text-white/80 hover:!text-white" title="${escapeHtmlAttr(t('settings.environment.resetFrame'))}">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </template>
          <span class="wiki-flat-divider !bg-white/20"></span>
          <button type="button" @click="$store.settings.removeDashboardBgImage()"
            class="wiki-flat-btn is-danger !p-1.5" title="${escapeHtmlAttr(t('settings.environment.removeBg'))}">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>

      <!-- Overlay al arrastrar archivo -->
      <div x-show="draggingSurface === 'dashboard'"
        class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 backdrop-blur-[2px] pointer-events-none"
        style="background: rgba(8,10,14,0.72);">
        <i data-lucide="upload-cloud" class="w-7 h-7" style="color: var(--wiki-accent);"></i>
        <span class="text-xs font-semibold" style="color: var(--wiki-text-main);">${t('settings.environment.dropHere')}</span>
      </div>
    </div>

    <section class="wiki-settings-section space-y-4">
      <!-- Modo -->
      <div class="space-y-2">
        <label class="text-xs font-semibold uppercase tracking-wider block" style="color: var(--wiki-text-muted);">${t('settings.environment.modeLabel')}</label>
        <div class="wiki-segmented w-full">
          <button type="button" @click="$store.settings.dashboardBgMode = 'pattern'; $store.settings.saveDashboardBgSettings()"
            :class="{ 'is-active': $store.settings.dashboardBgMode === 'pattern' }"
            class="wiki-segmented-btn flex-1 justify-center">${t('settings.environment.modePattern')}</button>
          <button type="button" @click="$store.settings.dashboardBgMode = 'custom'; $store.settings.saveDashboardBgSettings()"
            :class="{ 'is-active': $store.settings.dashboardBgMode === 'custom' }"
            class="wiki-segmented-btn flex-1 justify-center">${t('settings.environment.modeCustom')}</button>
          <button type="button" @click="$store.settings.dashboardBgMode = 'dynamic'; $store.settings.saveDashboardBgSettings()"
            :class="{ 'is-active': $store.settings.dashboardBgMode === 'dynamic' }"
            class="wiki-segmented-btn flex-1 justify-center">${t('settings.environment.modeDynamic')}</button>
        </div>
      </div>

      <!-- Fondos incluidos + flecha secreta para Fondos Animados -->
      <div class="space-y-2 pt-2 border-t" style="border-color: var(--wiki-border);">
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold uppercase tracking-wider" style="color: var(--wiki-text-muted);">${t('settings.environment.includedBgs')}</span>
          <template x-if="$store.settings.unlockedAnimatedBgs">
            <button type="button" @click="showAnimatedGallery = !showAnimatedGallery"
              class="wiki-flat-btn !px-1.5 !py-0.5 text-[11px] inline-flex items-center gap-1"
              :style="showAnimatedGallery ? 'color: var(--wiki-accent);' : 'color: var(--wiki-text-dim);'"
              title="${escapeHtmlAttr(t('settings.environment.animatedToggleTitle'))}">
              <i data-lucide="chevron-right" class="w-3.5 h-3.5 transition-transform duration-200"
                :class="showAnimatedGallery ? 'rotate-90' : ''"></i>
              <span class="uppercase tracking-wider font-semibold">${t('settings.environment.animatedLabel')}</span>
            </button>
          </template>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <template x-for="preset in $store.settings.envBgPresets" :key="'dash-preset-' + preset.key">
            <button type="button"
              @click="$store.settings.applyPresetToPanel('dashboard', preset.key)"
              class="group/tile relative h-14 overflow-hidden border text-left transition-all cursor-pointer"
              :style="($store.settings.dashboardBgMode === 'custom' && $store.settings.dashboardBgUrl === preset.url)
                ? 'border-color: var(--wiki-accent); box-shadow: 0 0 0 1px var(--wiki-accent); background: ' + preset.fallbackBg
                : 'border-color: var(--wiki-border); background: ' + preset.fallbackBg">
              <img :src="preset.thumb" loading="lazy" alt=""
                class="w-full h-full object-cover opacity-80 group-hover/tile:opacity-100 group-hover/tile:scale-105 transition-all duration-200" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
              <span class="absolute bottom-1 left-2 text-[11px] font-semibold text-white tracking-wide" x-text="preset.name"></span>
            </button>
          </template>
        </div>

        <!-- Galería expandible de 8 fondos animados (solo tras desbloquear secreto) -->
        <template x-if="$store.settings.unlockedAnimatedBgs && showAnimatedGallery">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            <template x-for="anim in $store.settings.animatedBgPresets" :key="'dash-anim-' + anim.key">
              <button type="button"
                @click="$store.settings.applyAnimatedBgToPanel('dashboard', anim.key)"
                class="group/tile relative h-16 overflow-hidden border text-left transition-all cursor-pointer"
                :style="($store.settings.dashboardBgMode === 'custom' && $store.settings.dashboardBgUrl === anim.id)
                  ? 'border-color: var(--wiki-accent); box-shadow: 0 0 0 1px var(--wiki-accent); background: ' + anim.fallbackBg
                  : 'border-color: var(--wiki-border); background: ' + anim.fallbackBg">
                <canvas x-animated-bg.thumb="anim.id" class="w-full h-full block pointer-events-none"></canvas>
                <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none"></div>
                <div class="absolute bottom-1 left-2 right-2 pointer-events-none">
                  <span class="block text-[11px] font-semibold text-white leading-tight truncate" x-text="anim.name"></span>
                  <span class="block text-[9px] text-white/65 leading-tight truncate" x-text="anim.subtitle"></span>
                </div>
              </button>
            </template>
          </div>
        </template>
      </div>

      <!-- Sliders lado a lado (en vivo sin acordeón oculto) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t" style="border-color: var(--wiki-border);">
        <div class="space-y-1.5">
          <div class="flex justify-between text-xs">
            <span class="font-medium" style="color: var(--wiki-text-main);">${t('settings.environment.darken')}</span>
            <span class="font-mono font-semibold" x-text="\`\${$store.settings.dashboardBgOpacity}%\`"></span>
          </div>
          <input type="range" min="0" max="100" step="5" x-model.number="$store.settings.dashboardBgOpacity"
            @input="$store.settings.saveDashboardBgSettings()" class="wiki-range">
        </div>
        <div class="space-y-1.5">
          <div class="flex justify-between text-xs">
            <span class="font-medium" style="color: var(--wiki-text-main);">${t('settings.environment.blur')}</span>
            <span class="font-mono font-semibold" x-text="\`\${$store.settings.dashboardBgBlur} px\`"></span>
          </div>
          <input type="range" min="0" max="30" step="1" x-model.number="$store.settings.dashboardBgBlur"
            @input="$store.settings.saveDashboardBgSettings()" class="wiki-range">
        </div>
      </div>
    </section>
  </div>

  <!-- ════════ 2. TIER LIST ════════ -->
  <div x-show="$store.settings.activeEnvSurface === 'tierlist'" class="space-y-4">
    <div tabindex="0" role="button"
      @click="$store.settings.triggerEnvBgUpload('tierlist')"
      @keydown.enter.prevent="$store.settings.triggerEnvBgUpload('tierlist')"
      @keydown.space.prevent="$store.settings.triggerEnvBgUpload('tierlist')"
      @dragover.prevent="draggingSurface = 'tierlist'"
      @dragleave.prevent="if (!$el.contains($event.relatedTarget)) draggingSurface = ''"
      @drop.prevent="draggingSurface = ''; $store.settings.handleEnvBgDrop('tierlist', $event)"
      @paste="$store.settings.handleEnvBgPaste('tierlist', $event)"
      class="group relative w-full h-48 overflow-hidden border select-none cursor-pointer transition-all outline-none focus-visible:ring-1"
      :class="draggingSurface === 'tierlist' ? 'border-dashed' : ''"
      :style="draggingSurface === 'tierlist'
        ? 'background: var(--wiki-bg-outer); border-color: var(--wiki-accent); box-shadow: inset 0 0 0 1px var(--wiki-accent);'
        : 'background: var(--wiki-bg-outer); border-color: var(--wiki-border);'">

      <template x-if="$store.settings.tierlistBgMode === 'pattern'">
        <div class="w-full h-full pointer-events-none"
          style="background-image: linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px); background-size: 24px 24px;"></div>
      </template>

      <template x-if="$store.settings.tierlistBgMode === 'custom' && $store.settings.tierlistBgUrl">
        <div class="w-full h-full relative overflow-hidden pointer-events-none">
          <template x-if="$store.settings.isAnimatedBg($store.settings.tierlistBgUrl)">
            <canvas x-animated-bg="$store.settings.tierlistBgUrl" class="w-full h-full block" :style="$store.settings.getTierlistBgStyle()"></canvas>
          </template>
          <template x-if="$store.settings.isVideoBg($store.settings.tierlistBgUrl)">
            <video x-bg-video="$store.settings.tierlistBgUrl" class="w-full h-full object-cover" :style="$store.settings.getTierlistBgStyle()"></video>
          </template>
          <template x-if="!$store.settings.isSpecialBg($store.settings.tierlistBgUrl)">
            <img :src="$store.settings.tierlistBgUrl" class="w-full h-full object-cover" :style="$store.settings.getTierlistBgStyle()" alt="" />
          </template>
          <div class="absolute inset-0 bg-[#07090d]" :style="\`opacity: \${($store.settings.tierlistBgOpacity ?? 60) / 100};\`"></div>
        </div>
      </template>

      <template x-if="$store.settings.tierlistBgMode === 'sync'">
        <div class="w-full h-full relative overflow-hidden pointer-events-none">
          <template x-if="$store.settings.dashboardBgMode === 'custom' && $store.settings.dashboardBgUrl">
            <div class="w-full h-full relative">
              <template x-if="$store.settings.isAnimatedBg($store.settings.dashboardBgUrl)">
                <canvas x-animated-bg="$store.settings.dashboardBgUrl" class="w-full h-full block" :style="$store.settings.getDashboardBgStyle()"></canvas>
              </template>
              <template x-if="$store.settings.isVideoBg($store.settings.dashboardBgUrl)">
                <video x-bg-video="$store.settings.dashboardBgUrl" class="w-full h-full object-cover" :style="$store.settings.getDashboardBgStyle()"></video>
              </template>
              <template x-if="!$store.settings.isSpecialBg($store.settings.dashboardBgUrl)">
                <img :src="$store.settings.dashboardBgUrl" class="w-full h-full object-cover" :style="$store.settings.getDashboardBgStyle()" alt="" />
              </template>
              <div class="absolute inset-0 bg-[#07090d]" :style="\`opacity: \${($store.settings.dashboardBgOpacity ?? 60) / 100};\`"></div>
            </div>
          </template>
          <template x-if="$store.settings.dashboardBgMode === 'dynamic' && ($store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl)">
            <div class="w-full h-full relative">
              <img :src="$store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl"
                class="w-full h-full object-cover" :style="$store.settings.getDashboardBgStyle()" alt="" />
              <div class="absolute inset-0 bg-[#07090d]" :style="\`opacity: \${($store.settings.dashboardBgOpacity ?? 60) / 100};\`"></div>
            </div>
          </template>
          <template x-if="$store.settings.dashboardBgMode === 'pattern' || ($store.settings.dashboardBgMode === 'custom' && !$store.settings.dashboardBgUrl)">
            <div class="w-full h-full"
              style="background-image: linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px); background-size: 24px 24px;"></div>
          </template>
        </div>
      </template>

      <div x-show="(($store.settings.tierlistBgMode === 'custom' && !$store.settings.tierlistBgUrl) || $store.settings.tierlistBgMode === 'pattern') && !(!$store.settings.unlockedAnimatedBgs && Number($store.settings.tierlistBgOpacity) >= 100 && Number($store.settings.tierlistBgBlur) >= 30)"
        class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center px-4 pointer-events-none transition-opacity"
        :class="$store.settings.tierlistBgMode === 'pattern' ? 'opacity-70 group-hover:opacity-100' : 'opacity-90 group-hover:opacity-100'">
        <i data-lucide="image-plus" class="w-6 h-6" style="color: var(--wiki-accent);"></i>
        <span class="text-xs font-medium" style="color: var(--wiki-text-main);"
          x-text="$store.settings.tierlistBgMode === 'pattern' ? $store.i18n.t('settings.environment.gridActive') : $store.i18n.t('settings.environment.dropPrompt')"></span>
        <span class="text-[11px]" style="color: var(--wiki-text-dim);"
          x-text="$store.settings.tierlistBgMode === 'pattern' ? $store.i18n.t('settings.environment.gridHint') : ($store.settings.unlockedVideoBg ? $store.i18n.t('settings.environment.videoFormatsHint') : $store.i18n.t('settings.environment.imageFormatsHint'))"></span>
      </div>

      <!-- Secreto "Apagar la luz" en Tier List -->
      <template x-if="!$store.settings.unlockedAnimatedBgs && Number($store.settings.tierlistBgOpacity) >= 100 && Number($store.settings.tierlistBgBlur) >= 30 && lightOutLevel > 0">
        <div class="absolute inset-0 flex items-center justify-center bg-black/85 z-20 transition-opacity duration-1000" @click.stop>
          <button type="button" @click.stop="triggerLightOutUnlock('tierlist')"
            class="group/sig flex flex-col items-center gap-2.5 px-5 py-3 cursor-pointer transition-all duration-1000 hover:scale-105 focus:outline-none"
            :style="lightOutLevel === 1 ? 'opacity: 0.28;' : (lightOutLevel === 2 ? 'opacity: 0.65;' : 'opacity: 1;')">
            <span class="relative flex h-5 w-5 items-center justify-center">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full"
                :style="lightOutLevel === 1 ? 'background-color: var(--wiki-accent); opacity: 0.35; animation-duration: 2.6s;' : (lightOutLevel === 2 ? 'background-color: var(--wiki-accent); opacity: 0.55; animation-duration: 1.8s;' : 'background-color: var(--wiki-accent); opacity: 0.75;')"></span>
              <span class="relative inline-flex h-2.5 w-2.5 rotate-45 transition-all duration-1000"
                style="background-color: var(--wiki-accent); box-shadow: 0 0 14px var(--wiki-accent);"></span>
            </span>
            <span x-show="lightOutLevel >= 2"
              class="text-[11px] font-mono tracking-[0.28em] uppercase animate-pulse transition-opacity duration-1000"
              style="color: var(--wiki-accent);">
              ${t('settings.environment.signalDetected')}
            </span>
            <span x-show="lightOutLevel >= 3"
              class="text-[10px] tracking-wider opacity-60 group-hover/sig:opacity-100 transition-opacity duration-700"
              style="color: var(--wiki-text-dim);">
              ${t('settings.environment.clickToTune')}
            </span>
          </button>
        </div>
      </template>

      <div x-show="tuningFlash" class="absolute inset-0 z-30 pointer-events-none animate-pulse"
        style="background: radial-gradient(circle, var(--wiki-accent) 0%, transparent 72%); opacity: 0.55;"></div>

      <div x-show="$store.settings.tierlistBgMode === 'sync'"
        class="absolute inset-x-0 bottom-0 px-3 py-2 flex items-center justify-between gap-2 text-[11px] pointer-events-none"
        style="background: linear-gradient(to top, rgba(6,8,12,0.82), transparent); color: rgba(255,255,255,0.85);">
        <span>${t('settings.environment.syncedWithDashboard')}</span>
        <span class="opacity-70 group-hover:opacity-100 transition-opacity">${t('settings.environment.clickOrDragCustom')}</span>
      </div>

      <div x-show="$store.settings.tierlistBgMode === 'custom' && $store.settings.tierlistBgUrl"
        class="absolute inset-x-0 bottom-0 px-3 py-2.5 flex items-center justify-between gap-2 transition-opacity duration-150 opacity-90 group-hover:opacity-100"
        style="background: linear-gradient(to top, rgba(6,8,12,0.88) 0%, rgba(6,8,12,0.45) 65%, transparent 100%);">
        <span class="text-[11px] text-white/70 pointer-events-none hidden sm:inline"
          x-text="$store.settings.isAnimatedBg($store.settings.tierlistBgUrl) ? $store.i18n.t('settings.environment.animatedHint') : ($store.settings.isVideoBg($store.settings.tierlistBgUrl) ? $store.i18n.t('settings.environment.videoLoopHint') : $store.i18n.t('settings.environment.viewerChangeHint'))"></span>
        <div class="flex items-center gap-1.5 ml-auto" @click.stop>
          <button type="button" @click="$store.settings.triggerEnvBgUpload('tierlist')"
            class="wiki-flat-btn !px-2 !py-1 text-xs !text-white/90 hover:!text-[var(--wiki-accent)]">
            <i data-lucide="upload" class="w-3.5 h-3.5"></i>
            <span>${t('common.change')}</span>
          </button>
          <template x-if="!$store.settings.isSpecialBg($store.settings.tierlistBgUrl)">
            <div class="contents">
              <span class="wiki-flat-divider !bg-white/20"></span>
              <button type="button" @click="$store.settings.openCropperForTierlist()"
                class="wiki-flat-btn !px-2 !py-1 text-xs !text-white/90 hover:!text-[var(--wiki-accent)]">
                <i data-lucide="crop" class="w-3.5 h-3.5"></i>
                <span>${t('settings.environment.frame')}</span>
              </button>
              <button type="button" @click="$store.settings.resetTierlistBgFrame()"
                class="wiki-flat-btn !p-1.5 !text-white/80 hover:!text-white" title="${escapeHtmlAttr(t('settings.environment.resetFrame'))}">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </template>
          <span class="wiki-flat-divider !bg-white/20"></span>
          <button type="button" @click="$store.settings.removeTierlistBgImage()"
            class="wiki-flat-btn is-danger !p-1.5" title="${escapeHtmlAttr(t('settings.environment.removeBg'))}">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>

      <div x-show="draggingSurface === 'tierlist'"
        class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 backdrop-blur-[2px] pointer-events-none"
        style="background: rgba(8,10,14,0.72);">
        <i data-lucide="upload-cloud" class="w-7 h-7" style="color: var(--wiki-accent);"></i>
        <span class="text-xs font-semibold" style="color: var(--wiki-text-main);">${t('settings.environment.dropHere')}</span>
      </div>
    </div>

    <section class="wiki-settings-section space-y-4">
      <div class="space-y-2">
        <label class="text-xs font-semibold uppercase tracking-wider block" style="color: var(--wiki-text-muted);">${t('settings.environment.modeLabel')}</label>
        <div class="wiki-segmented w-full">
          <button type="button" @click="$store.settings.tierlistBgMode = 'pattern'; $store.settings.saveTierlistBgSettings()"
            :class="{ 'is-active': $store.settings.tierlistBgMode === 'pattern' }"
            class="wiki-segmented-btn flex-1 justify-center">${t('settings.environment.modePattern')}</button>
          <button type="button" @click="$store.settings.tierlistBgMode = 'custom'; $store.settings.saveTierlistBgSettings()"
            :class="{ 'is-active': $store.settings.tierlistBgMode === 'custom' }"
            class="wiki-segmented-btn flex-1 justify-center">${t('settings.environment.modeCustom')}</button>
          <button type="button" @click="$store.settings.tierlistBgMode = 'sync'; $store.settings.saveTierlistBgSettings()"
            :class="{ 'is-active': $store.settings.tierlistBgMode === 'sync' }"
            class="wiki-segmented-btn flex-1 justify-center">${t('settings.environment.modeSync')}</button>
        </div>
      </div>

      <div class="space-y-2 pt-2 border-t" style="border-color: var(--wiki-border);">
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold uppercase tracking-wider" style="color: var(--wiki-text-muted);">${t('settings.environment.includedBgs')}</span>
          <template x-if="$store.settings.unlockedAnimatedBgs">
            <button type="button" @click="showAnimatedGallery = !showAnimatedGallery"
              class="wiki-flat-btn !px-1.5 !py-0.5 text-[11px] inline-flex items-center gap-1"
              :style="showAnimatedGallery ? 'color: var(--wiki-accent);' : 'color: var(--wiki-text-dim);'"
              title="${escapeHtmlAttr(t('settings.environment.animatedToggleTitle'))}">
              <i data-lucide="chevron-right" class="w-3.5 h-3.5 transition-transform duration-200"
                :class="showAnimatedGallery ? 'rotate-90' : ''"></i>
              <span class="uppercase tracking-wider font-semibold">${t('settings.environment.animatedLabel')}</span>
            </button>
          </template>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <template x-for="preset in $store.settings.envBgPresets" :key="'tl-preset-' + preset.key">
            <button type="button"
              @click="$store.settings.applyPresetToPanel('tierlist', preset.key)"
              class="group/tile relative h-14 overflow-hidden border text-left transition-all cursor-pointer"
              :style="($store.settings.tierlistBgMode === 'custom' && $store.settings.tierlistBgUrl === preset.url)
                ? 'border-color: var(--wiki-accent); box-shadow: 0 0 0 1px var(--wiki-accent); background: ' + preset.fallbackBg
                : 'border-color: var(--wiki-border); background: ' + preset.fallbackBg">
              <img :src="preset.thumb" loading="lazy" alt=""
                class="w-full h-full object-cover opacity-80 group-hover/tile:opacity-100 group-hover/tile:scale-105 transition-all duration-200" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
              <span class="absolute bottom-1 left-2 text-[11px] font-semibold text-white tracking-wide" x-text="preset.name"></span>
            </button>
          </template>
        </div>

        <template x-if="$store.settings.unlockedAnimatedBgs && showAnimatedGallery">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            <template x-for="anim in $store.settings.animatedBgPresets" :key="'tl-anim-' + anim.key">
              <button type="button"
                @click="$store.settings.applyAnimatedBgToPanel('tierlist', anim.key)"
                class="group/tile relative h-16 overflow-hidden border text-left transition-all cursor-pointer"
                :style="($store.settings.tierlistBgMode === 'custom' && $store.settings.tierlistBgUrl === anim.id)
                  ? 'border-color: var(--wiki-accent); box-shadow: 0 0 0 1px var(--wiki-accent); background: ' + anim.fallbackBg
                  : 'border-color: var(--wiki-border); background: ' + anim.fallbackBg">
                <canvas x-animated-bg.thumb="anim.id" class="w-full h-full block pointer-events-none"></canvas>
                <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none"></div>
                <div class="absolute bottom-1 left-2 right-2 pointer-events-none">
                  <span class="block text-[11px] font-semibold text-white leading-tight truncate" x-text="anim.name"></span>
                  <span class="block text-[9px] text-white/65 leading-tight truncate" x-text="anim.subtitle"></span>
                </div>
              </button>
            </template>
          </div>
        </template>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t" style="border-color: var(--wiki-border);">
        <div class="space-y-1.5">
          <div class="flex justify-between text-xs">
            <span class="font-medium" style="color: var(--wiki-text-main);">${t('settings.environment.darken')}</span>
            <span class="font-mono font-semibold" x-text="\`\${$store.settings.tierlistBgOpacity}%\`"></span>
          </div>
          <input type="range" min="0" max="100" step="5" x-model.number="$store.settings.tierlistBgOpacity"
            @input="$store.settings.saveTierlistBgSettings()" class="wiki-range">
        </div>
        <div class="space-y-1.5">
          <div class="flex justify-between text-xs">
            <span class="font-medium" style="color: var(--wiki-text-main);">${t('settings.environment.blur')}</span>
            <span class="font-mono font-semibold" x-text="\`\${$store.settings.tierlistBgBlur} px\`"></span>
          </div>
          <input type="range" min="0" max="30" step="1" x-model.number="$store.settings.tierlistBgBlur"
            @input="$store.settings.saveTierlistBgSettings()" class="wiki-range">
        </div>
        <div class="space-y-1.5">
          <div class="flex justify-between text-xs">
            <span class="font-medium" style="color: var(--wiki-text-main);">${t('settings.environment.rowOpacity')}</span>
            <span class="font-mono font-semibold" x-text="\`\${$store.tierlist.rowOpacity ?? 40}%\`"></span>
          </div>
          <input type="range" min="0" max="100" step="5" :value="$store.tierlist.rowOpacity ?? 40"
            @input="$store.tierlist.setRowOpacity($el.value)" class="wiki-range">
        </div>
      </div>
    </section>
  </div>

  <!-- ════════ 3. FICHA ABIERTA ════════ -->
  <div x-show="$store.settings.activeEnvSurface === 'character'" class="space-y-4">
    <!-- Selector rápido de personaje para editar sin salir de Configuración -->
    <div class="flex items-center justify-between gap-3 flex-wrap">
      <span class="text-xs font-medium" style="color: var(--wiki-text-muted);">${t('settings.environment.selectedCharacter')}</span>
      <template x-if="$store.characters.list.length > 0">
        <select class="wiki-input !w-auto min-w-[200px] max-w-full !py-1 !text-xs"
          :value="$store.characters.activeId || ''"
          @change="if ($el.value) $store.characters.selectActive($el.value)">
          <option value="" x-show="!$store.characters.activeId">${t('settings.environment.chooseCharacter')}</option>
          <template x-for="ch in $store.characters.list" :key="'env-char-opt-' + ch.id">
            <option :value="ch.id" :selected="$store.characters.activeId === ch.id"
              x-text="ch.basics?.name || ch.name || $store.i18n.t('common.unnamed')"></option>
          </template>
        </select>
      </template>
      <template x-if="$store.characters.list.length === 0">
        <span class="text-xs" style="color: var(--wiki-text-dim);">${t('settings.environment.noSheetsYet')}</span>
      </template>
    </div>

    <div tabindex="0" role="button"
      @click="$store.settings.triggerEnvBgUpload('character')"
      @keydown.enter.prevent="$store.settings.triggerEnvBgUpload('character')"
      @keydown.space.prevent="$store.settings.triggerEnvBgUpload('character')"
      @dragover.prevent="if ($store.characters.active) draggingSurface = 'character'"
      @dragleave.prevent="if (!$el.contains($event.relatedTarget)) draggingSurface = ''"
      @drop.prevent="draggingSurface = ''; $store.settings.handleEnvBgDrop('character', $event)"
      @paste="$store.settings.handleEnvBgPaste('character', $event)"
      class="group relative w-full h-48 overflow-hidden border select-none transition-all outline-none focus-visible:ring-1"
      :class="[
        draggingSurface === 'character' ? 'border-dashed' : '',
        $store.characters.active ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'
      ]"
      :style="draggingSurface === 'character'
        ? 'background: var(--wiki-bg-outer); border-color: var(--wiki-accent); box-shadow: inset 0 0 0 1px var(--wiki-accent);'
        : 'background: var(--wiki-bg-outer); border-color: var(--wiki-border);'">

      <template x-if="($store.characters.active?.presentation?.background?.mode || 'pattern') === 'pattern'">
        <div class="w-full h-full pointer-events-none"
          style="background-image: linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px); background-size: 24px 24px;"></div>
      </template>

      <template x-if="($store.characters.active?.presentation?.background?.mode || 'pattern') === 'custom' && $store.characters.active?.presentation?.background?.image">
        <div class="w-full h-full relative overflow-hidden pointer-events-none">
          <template x-if="$store.settings.isAnimatedBg($store.characters.active.presentation.background.image)">
            <canvas x-animated-bg="$store.characters.active.presentation.background.image" class="w-full h-full block"
              :style="$store.characters.getBackgroundStyle() + ' opacity: ' + (($store.characters.active?.presentation?.background?.opacity ?? 50) / 100) + ';'"></canvas>
          </template>
          <template x-if="$store.settings.isVideoBg($store.characters.active.presentation.background.image)">
            <video x-bg-video="$store.characters.active.presentation.background.image" class="w-full h-full object-cover"
              :style="$store.characters.getBackgroundStyle() + ' opacity: ' + (($store.characters.active?.presentation?.background?.opacity ?? 50) / 100) + ';'"></video>
          </template>
          <template x-if="!$store.settings.isSpecialBg($store.characters.active.presentation.background.image)">
            <img :src="$store.characters.active.presentation.background.image" class="w-full h-full object-cover"
              :style="$store.characters.getBackgroundStyle() + ' opacity: ' + (($store.characters.active?.presentation?.background?.opacity ?? 50) / 100) + ';'" alt="" />
          </template>
          <div class="absolute inset-0 bg-[#080a0d]" :style="\`opacity: \${($store.characters.active?.presentation?.background?.scrim ?? 20) / 100};\`"></div>
        </div>
      </template>

      <template x-if="($store.characters.active?.presentation?.background?.mode || 'pattern') === 'sync'">
        <div class="w-full h-full relative overflow-hidden pointer-events-none">
          <template x-if="$store.settings.dashboardBgMode === 'custom' && $store.settings.dashboardBgUrl">
            <div class="w-full h-full relative">
              <template x-if="$store.settings.isAnimatedBg($store.settings.dashboardBgUrl)">
                <canvas x-animated-bg="$store.settings.dashboardBgUrl" class="w-full h-full block" :style="$store.settings.getDashboardBgStyle()"></canvas>
              </template>
              <template x-if="$store.settings.isVideoBg($store.settings.dashboardBgUrl)">
                <video x-bg-video="$store.settings.dashboardBgUrl" class="w-full h-full object-cover" :style="$store.settings.getDashboardBgStyle()"></video>
              </template>
              <template x-if="!$store.settings.isSpecialBg($store.settings.dashboardBgUrl)">
                <img :src="$store.settings.dashboardBgUrl" class="w-full h-full object-cover" :style="$store.settings.getDashboardBgStyle()" alt="" />
              </template>
              <div class="absolute inset-0 bg-[#080a0d]" :style="\`opacity: \${($store.settings.dashboardBgOpacity ?? 60) / 100};\`"></div>
            </div>
          </template>
          <template x-if="$store.settings.dashboardBgMode === 'dynamic' && ($store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl)">
            <div class="w-full h-full relative">
              <img :src="$store.characters.active?.presentation?.background?.image || $store.characters.active?.basics?.bannerDataUrl"
                class="w-full h-full object-cover" :style="$store.settings.getDashboardBgStyle()" alt="" />
              <div class="absolute inset-0 bg-[#080a0d]" :style="\`opacity: \${($store.settings.dashboardBgOpacity ?? 60) / 100};\`"></div>
            </div>
          </template>
          <template x-if="$store.settings.dashboardBgMode === 'pattern' || ($store.settings.dashboardBgMode === 'custom' && !$store.settings.dashboardBgUrl)">
            <div class="w-full h-full"
              style="background-image: linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px); background-size: 24px 24px;"></div>
          </template>
        </div>
      </template>

      <div x-show="(!$store.characters.active || (($store.characters.active?.presentation?.background?.mode || 'pattern') === 'custom' && !$store.characters.active?.presentation?.background?.image) || ($store.characters.active?.presentation?.background?.mode || 'pattern') === 'pattern') && !($store.characters.active && !$store.settings.unlockedAnimatedBgs && Number($store.characters.active?.presentation?.background?.scrim ?? 20) >= 100 && Number($store.characters.active?.presentation?.background?.blur || 0) >= 30)"
        class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center px-4 pointer-events-none transition-opacity"
        :class="($store.characters.active?.presentation?.background?.mode || 'pattern') === 'pattern' ? 'opacity-70 group-hover:opacity-100' : 'opacity-90 group-hover:opacity-100'">
        <i data-lucide="image-plus" class="w-6 h-6" style="color: var(--wiki-accent);"></i>
        <span class="text-xs font-medium" style="color: var(--wiki-text-main);"
          x-text="!$store.characters.active
            ? $store.i18n.t('settings.environment.selectCharAbove')
            : (($store.characters.active?.presentation?.background?.mode || 'pattern') === 'pattern' ? $store.i18n.t('settings.environment.gridActive') : $store.i18n.t('settings.environment.dropPrompt'))"></span>
        <span class="text-[11px]" style="color: var(--wiki-text-dim);" x-show="$store.characters.active"
          x-text="($store.characters.active?.presentation?.background?.mode || 'pattern') === 'pattern' ? $store.i18n.t('settings.environment.gridHint') : ($store.settings.unlockedVideoBg ? $store.i18n.t('settings.environment.videoFormatsHint') : $store.i18n.t('settings.environment.imageFormatsHint'))"></span>
      </div>

      <!-- Secreto "Apagar la luz" en Ficha Abierta -->
      <template x-if="$store.characters.active && !$store.settings.unlockedAnimatedBgs && Number($store.characters.active?.presentation?.background?.scrim ?? 20) >= 100 && Number($store.characters.active?.presentation?.background?.blur || 0) >= 30 && lightOutLevel > 0">
        <div class="absolute inset-0 flex items-center justify-center bg-black/85 z-20 transition-opacity duration-1000" @click.stop>
          <button type="button" @click.stop="triggerLightOutUnlock('character')"
            class="group/sig flex flex-col items-center gap-2.5 px-5 py-3 cursor-pointer transition-all duration-1000 hover:scale-105 focus:outline-none"
            :style="lightOutLevel === 1 ? 'opacity: 0.28;' : (lightOutLevel === 2 ? 'opacity: 0.65;' : 'opacity: 1;')">
            <span class="relative flex h-5 w-5 items-center justify-center">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full"
                :style="lightOutLevel === 1 ? 'background-color: var(--wiki-accent); opacity: 0.35; animation-duration: 2.6s;' : (lightOutLevel === 2 ? 'background-color: var(--wiki-accent); opacity: 0.55; animation-duration: 1.8s;' : 'background-color: var(--wiki-accent); opacity: 0.75;')"></span>
              <span class="relative inline-flex h-2.5 w-2.5 rotate-45 transition-all duration-1000"
                style="background-color: var(--wiki-accent); box-shadow: 0 0 14px var(--wiki-accent);"></span>
            </span>
            <span x-show="lightOutLevel >= 2"
              class="text-[11px] font-mono tracking-[0.28em] uppercase animate-pulse transition-opacity duration-1000"
              style="color: var(--wiki-accent);">
              ${t('settings.environment.signalDetected')}
            </span>
            <span x-show="lightOutLevel >= 3"
              class="text-[10px] tracking-wider opacity-60 group-hover/sig:opacity-100 transition-opacity duration-700"
              style="color: var(--wiki-text-dim);">
              ${t('settings.environment.clickToTune')}
            </span>
          </button>
        </div>
      </template>

      <div x-show="tuningFlash" class="absolute inset-0 z-30 pointer-events-none animate-pulse"
        style="background: radial-gradient(circle, var(--wiki-accent) 0%, transparent 72%); opacity: 0.55;"></div>

      <div x-show="$store.characters.active && ($store.characters.active?.presentation?.background?.mode || 'pattern') === 'sync'"
        class="absolute inset-x-0 bottom-0 px-3 py-2 flex items-center justify-between gap-2 text-[11px] pointer-events-none"
        style="background: linear-gradient(to top, rgba(6,8,12,0.82), transparent); color: rgba(255,255,255,0.85);">
        <span>${t('settings.environment.syncedWithDashboard')}</span>
        <span class="opacity-70 group-hover:opacity-100 transition-opacity">${t('settings.environment.clickOrDragCustom')}</span>
      </div>

      <div x-show="$store.characters.active && ($store.characters.active?.presentation?.background?.mode || 'pattern') === 'custom' && $store.characters.active?.presentation?.background?.image"
        class="absolute inset-x-0 bottom-0 px-3 py-2.5 flex items-center justify-between gap-2 transition-opacity duration-150 opacity-90 group-hover:opacity-100"
        style="background: linear-gradient(to top, rgba(6,8,12,0.88) 0%, rgba(6,8,12,0.45) 65%, transparent 100%);">
        <span class="text-[11px] text-white/70 pointer-events-none hidden sm:inline"
          x-text="$store.settings.isAnimatedBg($store.characters.active?.presentation?.background?.image) ? $store.i18n.t('settings.environment.animatedHint') : ($store.settings.isVideoBg($store.characters.active?.presentation?.background?.image) ? $store.i18n.t('settings.environment.videoLoopHint') : $store.i18n.t('settings.environment.viewerChangeHint'))"></span>
        <div class="flex items-center gap-1.5 ml-auto" @click.stop>
          <button type="button" @click="$store.settings.triggerEnvBgUpload('character')"
            class="wiki-flat-btn !px-2 !py-1 text-xs !text-white/90 hover:!text-[var(--wiki-accent)]">
            <i data-lucide="upload" class="w-3.5 h-3.5"></i>
            <span>${t('common.change')}</span>
          </button>
          <template x-if="!$store.settings.isSpecialBg($store.characters.active?.presentation?.background?.image)">
            <div class="contents">
              <span class="wiki-flat-divider !bg-white/20"></span>
              <button type="button" @click="$store.characters.openCropperForCharacterBg()"
                class="wiki-flat-btn !px-2 !py-1 text-xs !text-white/90 hover:!text-[var(--wiki-accent)]">
                <i data-lucide="crop" class="w-3.5 h-3.5"></i>
                <span>${t('settings.environment.frame')}</span>
              </button>
              <button type="button" @click="$store.characters.resetBackgroundFrame()"
                class="wiki-flat-btn !p-1.5 !text-white/80 hover:!text-white" title="${escapeHtmlAttr(t('settings.environment.resetFrame'))}">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </template>
          <span class="wiki-flat-divider !bg-white/20"></span>
          <button type="button" @click="$store.characters.removeBackgroundImage()"
            class="wiki-flat-btn is-danger !p-1.5" title="${escapeHtmlAttr(t('settings.environment.removeBg'))}">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>

      <div x-show="draggingSurface === 'character'"
        class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 backdrop-blur-[2px] pointer-events-none"
        style="background: rgba(8,10,14,0.72);">
        <i data-lucide="upload-cloud" class="w-7 h-7" style="color: var(--wiki-accent);"></i>
        <span class="text-xs font-semibold" style="color: var(--wiki-text-main);">${t('settings.environment.dropHere')}</span>
      </div>
    </div>

    <section class="wiki-settings-section space-y-4" :class="!$store.characters.active ? 'opacity-50 pointer-events-none' : ''">
      <div class="space-y-2">
        <label class="text-xs font-semibold uppercase tracking-wider block" style="color: var(--wiki-text-muted);">${t('settings.environment.modeLabel')}</label>
        <div class="wiki-segmented w-full">
          <button type="button" @click="$store.characters.updateBackgroundMode('pattern')"
            :class="{ 'is-active': ($store.characters.active?.presentation?.background?.mode || 'pattern') === 'pattern' }"
            class="wiki-segmented-btn flex-1 justify-center">${t('settings.environment.modePattern')}</button>
          <button type="button" @click="$store.characters.updateBackgroundMode('custom')"
            :class="{ 'is-active': ($store.characters.active?.presentation?.background?.mode || 'pattern') === 'custom' }"
            class="wiki-segmented-btn flex-1 justify-center">${t('settings.environment.modeCustom')}</button>
          <button type="button" @click="$store.characters.updateBackgroundMode('sync')"
            :class="{ 'is-active': ($store.characters.active?.presentation?.background?.mode || 'pattern') === 'sync' }"
            class="wiki-segmented-btn flex-1 justify-center">${t('settings.environment.modeSync')}</button>
        </div>
      </div>

      <div class="space-y-2 pt-2 border-t" style="border-color: var(--wiki-border);">
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold uppercase tracking-wider" style="color: var(--wiki-text-muted);">${t('settings.environment.includedBgs')}</span>
          <template x-if="$store.settings.unlockedAnimatedBgs">
            <button type="button" @click="showAnimatedGallery = !showAnimatedGallery"
              class="wiki-flat-btn !px-1.5 !py-0.5 text-[11px] inline-flex items-center gap-1"
              :style="showAnimatedGallery ? 'color: var(--wiki-accent);' : 'color: var(--wiki-text-dim);'"
              title="${escapeHtmlAttr(t('settings.environment.animatedToggleTitle'))}">
              <i data-lucide="chevron-right" class="w-3.5 h-3.5 transition-transform duration-200"
                :class="showAnimatedGallery ? 'rotate-90' : ''"></i>
              <span class="uppercase tracking-wider font-semibold">${t('settings.environment.animatedLabel')}</span>
            </button>
          </template>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <template x-for="preset in $store.settings.envBgPresets" :key="'char-preset-' + preset.key">
            <button type="button"
              @click="$store.settings.applyPresetToPanel('character', preset.key)"
              class="group/tile relative h-14 overflow-hidden border text-left transition-all cursor-pointer"
              :style="(($store.characters.active?.presentation?.background?.mode || 'pattern') === 'custom' && $store.characters.active?.presentation?.background?.image === preset.url)
                ? 'border-color: var(--wiki-accent); box-shadow: 0 0 0 1px var(--wiki-accent); background: ' + preset.fallbackBg
                : 'border-color: var(--wiki-border); background: ' + preset.fallbackBg">
              <img :src="preset.thumb" loading="lazy" alt=""
                class="w-full h-full object-cover opacity-80 group-hover/tile:opacity-100 group-hover/tile:scale-105 transition-all duration-200" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
              <span class="absolute bottom-1 left-2 text-[11px] font-semibold text-white tracking-wide" x-text="preset.name"></span>
            </button>
          </template>
        </div>

        <template x-if="$store.settings.unlockedAnimatedBgs && showAnimatedGallery">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            <template x-for="anim in $store.settings.animatedBgPresets" :key="'char-anim-' + anim.key">
              <button type="button"
                @click="$store.settings.applyAnimatedBgToPanel('character', anim.key)"
                class="group/tile relative h-16 overflow-hidden border text-left transition-all cursor-pointer"
                :style="(($store.characters.active?.presentation?.background?.mode || 'pattern') === 'custom' && $store.characters.active?.presentation?.background?.image === anim.id)
                  ? 'border-color: var(--wiki-accent); box-shadow: 0 0 0 1px var(--wiki-accent); background: ' + anim.fallbackBg
                  : 'border-color: var(--wiki-border); background: ' + anim.fallbackBg">
                <canvas x-animated-bg.thumb="anim.id" class="w-full h-full block pointer-events-none"></canvas>
                <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none"></div>
                <div class="absolute bottom-1 left-2 right-2 pointer-events-none">
                  <span class="block text-[11px] font-semibold text-white leading-tight truncate" x-text="anim.name"></span>
                  <span class="block text-[9px] text-white/65 leading-tight truncate" x-text="anim.subtitle"></span>
                </div>
              </button>
            </template>
          </div>
        </template>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t" style="border-color: var(--wiki-border);">
        <div class="space-y-1.5">
          <div class="flex justify-between text-xs">
            <span class="font-medium" style="color: var(--wiki-text-main);">${t('settings.environment.darken')}</span>
            <span class="font-mono font-semibold" x-text="\`\${$store.characters.active?.presentation?.background?.scrim ?? 20}%\`"></span>
          </div>
          <input type="range" min="0" max="100" step="5"
            :value="$store.characters.active?.presentation?.background?.scrim ?? 20"
            @input="$store.characters.updateBackgroundScrim($el.value)" class="wiki-range">
        </div>
        <div class="space-y-1.5">
          <div class="flex justify-between text-xs">
            <span class="font-medium" style="color: var(--wiki-text-main);">${t('settings.environment.blur')}</span>
            <span class="font-mono font-semibold" x-text="\`\${$store.characters.active?.presentation?.background?.blur || 0} px\`"></span>
          </div>
          <input type="range" min="0" max="30" step="1"
            :value="$store.characters.active?.presentation?.background?.blur || 0"
            @input="$store.characters.updateBackgroundBlur($el.value)" class="wiki-range">
        </div>
        <div class="space-y-1.5">
          <div class="flex justify-between text-xs">
            <span class="font-medium" style="color: var(--wiki-text-main);" title="${escapeHtmlAttr(t('settings.environment.visibilityTitle'))}">${t('settings.environment.visibility')}</span>
            <span class="font-mono font-semibold" x-text="\`\${$store.characters.active?.presentation?.background?.opacity ?? 50}%\`"></span>
          </div>
          <input type="range" min="0" max="100" step="5"
            :value="$store.characters.active?.presentation?.background?.opacity ?? 50"
            @input="$store.characters.updateBackgroundOpacity($el.value)" class="wiki-range">
        </div>
      </div>
    </section>
  </div>

  <!-- Barra compacta de acciones globales (con alcance explícito) -->
  <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style="border-color: var(--wiki-border);">
    <button type="button" @click="$store.settings.cloneDashboardBgToAll()" class="wiki-flat-btn !px-0 text-xs"
      title="${escapeHtmlAttr(t('settings.environment.cloneToAllTitle'))}">
      <i data-lucide="copy" class="w-3.5 h-3.5"></i>
      <span>${t('settings.environment.cloneToAll')}</span>
    </button>
    <button type="button" @click="$store.settings.resetAllBackgrounds()" class="wiki-flat-btn is-danger !px-0 text-xs"
      title="${escapeHtmlAttr(t('settings.environment.resetAllTitle'))}">
      <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
      <span>${t('settings.environment.resetAll')}</span>
    </button>
  </div>

</div>
`;
}
