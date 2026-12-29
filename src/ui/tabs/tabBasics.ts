/**
 * @file src/ui/tabs/tabBasics.ts
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

export function renderTabBasics(): string {
  return `<!-- =========================================================
           PESTAÑA 1: DATOS BÁSICOS
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'basics'" class="space-y-6" data-tab-section="basics">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <!-- Columna ID Visual Multi-Activo y Card Compositor (4 cols) -->
              <div class="lg:col-span-4 form-card space-y-4" data-export-component="identity-card" x-data="sheetVisualMedia('classic')">
                <!-- Título del Panel -->
                <div class="flex items-center justify-between border-b border-parchment-brown/20 pb-2.5">
                  <div class="flex items-center gap-2">
                    <i data-lucide="scan-face" class="w-5 h-5 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
                    <h3 class="category-header-title">${t('tabsCore.basics.visualIdTitle')}</h3>
                  </div>
                  <span class="text-[10px] font-mono text-ink-slate uppercase tracking-wider">${t('tabsCore.basics.resourcesCount')}</span>
                </div>

                <!-- 1. BARRA DE PESTAÑAS Y ESTADO DE ASIGNACIÓN -->
                <div class="visual-asset-tabs">
                  <!-- Tab AVATAR -->
                  <button type="button" class="visual-asset-tab-btn" :class="{ 'is-active': visualTab === 'avatar' }"
                    @click="visualTab = 'avatar'" title="${escapeHtmlAttr(t('tabsCore.basics.avatarTabTitle'))}">
                    <span class="visual-asset-dot"
                      :class="$store.characters.active?.basics?.avatarDataUrl ? 'has-image' : 'is-empty'"></span>
                    <i data-lucide="user" class="w-3.5 h-3.5"></i>
                    <span>${t('tabsCore.basics.avatarTab')}</span>
                  </button>

                  <!-- Tab BÁNER -->
                  <button type="button" class="visual-asset-tab-btn" :class="{ 'is-active': visualTab === 'banner' }"
                    @click="visualTab = 'banner'" title="${escapeHtmlAttr(t('tabsCore.basics.bannerTabTitle'))}">
                    <span class="visual-asset-dot"
                      :class="$store.characters.active?.basics?.bannerDataUrl ? 'has-image' : 'is-empty'"></span>
                    <i data-lucide="image" class="w-3.5 h-3.5"></i>
                    <span>${t('tabsCore.basics.bannerTab')}</span>
                  </button>

                  <!-- Tab ÍCONO -->
                  <button type="button" class="visual-asset-tab-btn" :class="{ 'is-active': visualTab === 'icon' }"
                    @click="visualTab = 'icon'" title="${escapeHtmlAttr(t('tabsCore.basics.iconTabTitle'))}">
                    <span class="visual-asset-dot"
                      :class="$store.characters.active?.basics?.iconDataUrl ? 'has-image' : 'is-empty'"></span>
                    <i data-lucide="square" class="w-3.5 h-3.5"></i>
                    <span>${t('tabsCore.basics.iconTab')}</span>
                  </button>
                </div>

                <!-- 2. MARCO DE VISTA PREVIA CON ASPECT RATIO DINÁMICO y DRAG AND DROP -->
                <div class="visual-preview-stage" :class="{ 'is-dragover': isDragging }"
                  @dragover.prevent="isDragging = true" @dragleave.prevent="isDragging = false"
                  @drop.prevent="handleDrop($event)">

                  <!-- Marco Adaptativo de la Imagen Activa -->
                  <div class="visual-preview-box group relative" :class="activeData.modeClass">

                    <!-- SI TIENE IMAGEN CARGADA -->
                    <template x-if="activeData.dataUrl">
                      <div class="w-full h-full relative overflow-hidden bg-transparent">
                        <img :src="$store.app.getOptimizedImageUrl(activeData.dataUrl)" :alt="activeData.title"
                          class="w-full h-full object-cover block transition-transform duration-300 group-hover:scale-105"
                          fetchpriority="high" decoding="async"
                          :style="activeData.transform || 'width:100%;height:100%;object-fit:cover;display:block;'" />

                        <!-- Overlay de Guías (sutil) -->
                        <div class="absolute inset-0 pointer-events-none border border-white/10 rounded-[inherit]">
                        </div>
                      </div>
                    </template>

                    <!-- SI ESTÁ VACÍO (Placeholder Dinámico con Retículo Biométrico) -->
                    <template x-if="!activeData.dataUrl">
                      <div
                        class="w-full h-full flex flex-col items-center justify-center p-4 text-center select-none"
                        style="background: color-mix(in srgb, var(--wiki-bg-outer) 78%, transparent); color: var(--wiki-text-muted);">
                        <!-- Retículo SVG según formato -->
                        <svg width="44" height="44" viewBox="0 0 64 64" fill="none" class="opacity-55 mb-1.5">
                          <circle cx="32" cy="32" r="22" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3"
                            opacity="0.5" />
                          <circle cx="32" cy="32" r="10" stroke="currentColor" stroke-width="1.5" opacity="0.8" />
                          <circle cx="32" cy="32" r="2" fill="currentColor" />
                          <line x1="32" y1="8" x2="32" y2="18" stroke="currentColor" stroke-width="1.5" />
                          <line x1="32" y1="46" x2="32" y2="56" stroke="currentColor" stroke-width="1.5" />
                          <line x1="8" y1="32" x2="18" y2="32" stroke="currentColor" stroke-width="1.5" />
                          <line x1="46" y1="32" x2="56" y2="32" stroke="currentColor" stroke-width="1.5" />
                        </svg>
                        <span class="font-hud text-[10px] uppercase font-bold tracking-wider opacity-85"
                          x-text="$store.i18n.t('tabsCore.basics.noAsset.' + visualTab)"></span>
                        <span class="text-[9px] font-mono mt-0.5 opacity-70" x-text="activeData.aspectLabel"></span>
                      </div>
                    </template>

                    <!-- Línea de escaneo animada si está vacío -->
                    <div class="avatar-scan-line" x-show="!activeData.dataUrl"></div>

                    <!-- Esquinas HUD -->
                    <div class="avatar-corner tl"></div>
                    <div class="avatar-corner tr"></div>
                    <div class="avatar-corner bl"></div>
                    <div class="avatar-corner br"></div>

                    <!-- Badge de Formato Activo (solo cuando hay imagen cargada para no solapar el placeholder) -->
                    <div x-show="activeData.dataUrl" class="absolute bottom-2 right-2 z-10 pointer-events-none" data-export-hide>
                      <span
                        class="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-black/85 text-parchment-cream border border-white/20 shadow"
                        x-text="activeData.aspectLabel"></span>
                    </div>
                  </div>
                </div>

                <!-- 3. HERRAMIENTAS DE EDICIÓN Y OPCIONES DE CARGA -->
                <div class="space-y-3">

                  <!-- Barra de Micro-Herramientas (solo visible si el recurso actual tiene imagen) -->
                  <div x-show="activeData.dataUrl" class="flex items-center justify-center gap-1.5 flex-wrap">
                    <!-- Re-recortar -->
                    <button type="button" class="visual-tool-btn" @click="$store.characters.reCropAsset(visualTab)"
                      title="${escapeHtmlAttr(t('tabsCore.basics.cropTitle'))}">
                      <i data-lucide="crop" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCore.basics.crop')}</span>
                    </button>

                    <!-- Rotar 90° -->
                    <button type="button" class="visual-tool-btn" @click="$store.characters.rotateAsset(visualTab)"
                      title="${escapeHtmlAttr(t('tabsCore.basics.rotateTitle'))}">
                      <i data-lucide="rotate-cw" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCore.basics.rotate')}</span>
                    </button>

                    <!-- Efecto Espejo -->
                    <button type="button" class="visual-tool-btn" @click="$store.characters.flipAsset(visualTab)"
                      title="${escapeHtmlAttr(t('tabsCore.basics.flipTitle'))}">
                      <i data-lucide="flip-horizontal" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCore.basics.flip')}</span>
                    </button>

                    <!-- Eliminar Recurso -->
                    <button type="button" class="visual-tool-btn danger"
                      @click="$store.characters.removeAsset(visualTab)" title="${escapeHtmlAttr(t('tabsCore.basics.removeAssetTitle'))}">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCore.basics.removeAsset')}</span>
                    </button>
                  </div>

                  <!-- Botón Principal de Carga: Archivo Local -->
                  <div class="w-full my-1">
                    <label class="chamfer-btn-primary w-full cursor-pointer select-none">
                      <i data-lucide="upload" class="w-3.5 h-3.5 shrink-0"></i>
                      <span class="truncate"
                        x-text="activeData.dataUrl ? $store.i18n.t('tabsCore.basics.changeAsset.' + visualTab) : $store.i18n.t('tabsCore.basics.uploadAsset.' + visualTab)"></span>
                      <input type="file" accept="image/*" class="hidden" @change="
                          if (visualTab === 'avatar') $store.characters.uploadAvatar($event);
                          else if (visualTab === 'banner') $store.characters.uploadBanner($event, $store.characters.active?.id);
                          else if (visualTab === 'icon') $store.characters.uploadIcon($event, $store.characters.active?.id);
                        " />
                    </label>
                  </div>

                  <!-- Avisos de Formato y Límites -->
                  <div class="p-2 rounded-lg bg-black/30 border border-parchment-brown/20 text-center space-y-0.5">
                    <p class="text-[10px] font-mono text-parchment-cream/90"
                      x-text="$store.i18n.t('tabsCore.basics.recommended', { value: activeData.recommended })"></p>
                    <p class="text-[9px] font-mono text-ink-slate uppercase tracking-wider">
                      ${t('tabsCore.basics.formatsHint')}
                    </p>
                  </div>
                </div>

                <!-- 4. COMPOSITOR DE TARJETA EN TIEMPO REAL (LIVE CARD MOCKUP) -->
                <div class="pt-3 border-t border-parchment-brown/20 space-y-2">
                  <div class="flex items-center justify-between flex-wrap gap-1.5">
                    <span
                      class="text-[10px] font-mono font-bold uppercase tracking-wider text-accent-gold flex items-center gap-1.5 shrink-0">
                      <i data-lucide="layout-grid" class="w-3.5 h-3.5 text-accent-gold"></i> ${t('tabsCore.basics.preview')}
                    </span>
                    <!-- Switch Fuente PFP: Ícono vs Avatar -->
                    <button type="button"
                      class="text-[9px] font-mono px-2 py-0.5 rounded-full border transition-all cursor-pointer flex items-center gap-1 shrink-0"
                      :class="$store.characters.active?.basics?.useIconForPfp ? 'border-accent-gold/50 bg-accent-gold/15 text-accent-gold' : 'border-accent-cyan/50 bg-accent-cyan/15 text-accent-cyan'"
                      @click="$store.characters.togglePfpSource()"
                      title="${escapeHtmlAttr(t('tabsCore.basics.pfpSwitchTitle'))}">
                      <span>${t('tabsCore.basics.pfpLabel')}</span>
                      <strong x-text="$store.characters.active?.basics?.useIconForPfp ? $store.i18n.t('tabsCore.basics.iconTab') : $store.i18n.t('tabsCore.basics.avatarTab')"></strong>
                    </button>
                  </div>

                  <!-- Mini-Tarjeta a Escala Real del Menú (Formato Panorámico 16:5) -->
                  <div class="mini-live-banner-card p-3 border select-none"
                    :data-protect-contrast="($store.characters.active?.basics?.bannerDataUrl || $store.characters.active?.visualSettings?.backgroundUrl) ? 'true' : null"
                    :style="\`--char-accent: \${$store.characters.getCharAccentColor($store.characters.active)};\`">

                    <!-- Báner de Fondo en Tiempo Real -->
                    <template
                      x-if="$store.characters.active?.basics?.bannerDataUrl || $store.characters.active?.visualSettings?.backgroundUrl">
                      <div class="card-banner-layer">
                        <img
                          :src="$store.characters.active?.basics?.bannerDataUrl || $store.characters.active?.visualSettings?.backgroundUrl"
                          class="card-banner-img" :style="$store.characters.active?.basics?.bannerTransform || ''"
                          alt="" />
                        <div class="card-banner-scrim"></div>
                      </div>
                    </template>

                    <!-- Fondo suave adaptado al tema si no hay Báner -->
                    <template
                      x-if="!$store.characters.active?.basics?.bannerDataUrl && !$store.characters.active?.visualSettings?.backgroundUrl">
                      <div class="absolute inset-0 z-0 pointer-events-none"
                        style="background: linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--wiki-bg-outer) 72%, transparent) 100%);">
                      </div>
                    </template>

                    <!-- Contenido en Primer Plano -->
                    <div class="relative z-10 pointer-events-none">
                      <div class="flex items-center gap-2.5">
                        <!-- Frame del Ícono/Avatar en Vivo -->
                        <div class="relative shrink-0">
                          <div
                            class="relative overflow-hidden border-2 bg-transparent flex items-center justify-center shrink-0 shadow-md transition-all"
                            data-protect-radius data-protect-circle
                            :class="($store.characters.getCardPfpAspect($store.characters.active) === 'portrait') ? 'w-10 h-[52px] min-w-[40px] min-h-[52px]' : 'w-10 h-10 min-w-[40px] min-h-[40px]'"
                            :style="\`border-color: \${$store.characters.getCharAccentColor($store.characters.active)}; border-radius: \${$store.characters.getAvatarRadiusCss($store.characters.active)} !important; overflow: hidden; position: relative; isolation: isolate;\`">

                            <template x-if="$store.characters.getActiveAvatarUrl()">
                              <img :src="$store.characters.getActiveAvatarUrl()"
                                class="w-full h-full object-cover transition-all"
                                data-protect-radius data-protect-circle
                                :style="\`\${$store.characters.getActiveAvatarTransform()}; border-radius: \${$store.characters.getAvatarRadiusCss($store.characters.active)} !important;\`" alt="" />
                            </template>
                            <template x-if="!$store.characters.getActiveAvatarUrl()">
                              <div class="w-full h-full flex items-center justify-center"
                                :style="($store.characters.active?.basics?.bannerDataUrl || $store.characters.active?.visualSettings?.backgroundUrl) ? 'color: rgba(255,255,255,0.75);' : 'color: var(--wiki-text-muted);'">
                                <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg"
                                  viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
                                  stroke-linecap="round" stroke-linejoin="round">
                                  <circle cx="12" cy="8" r="5" />
                                  <path d="M20 21a8 8 0 0 0-16 0" />
                                </svg>
                              </div>
                            </template>
                          </div>

                          <!-- Marco de Avatar de Steam Superpuesto en Vista Previa (solo si es cuadrado perfecto 1:1) -->
                          <template x-if="$store.characters.canRenderSteamAvatarFrame($store.characters.active)">
                            <img :src="$store.characters.active.basics.avatarFrame.url"
                              class="steam-avatar-frame-overlay" alt="" />
                          </template>
                        </div>

                        <!-- Nombre e Identidad en Vivo -->
                        <div class="min-w-0 flex-1 space-y-0.5">
                          <h4
                            class="font-title text-sm font-bold uppercase tracking-wider text-white truncate"
                            :class="($store.characters.active?.basics?.bannerDataUrl || $store.characters.active?.visualSettings?.backgroundUrl) ? 'drop-shadow-md' : ''"
                            x-text="$store.characters.active?.name || $store.characters.active?.basics?.fullName || $store.i18n.t('tabsCore.basics.unnamed')">
                          </h4>
                          <p class="text-[10px] text-parchment-cream/90 font-sans truncate"
                            :class="($store.characters.active?.basics?.bannerDataUrl || $store.characters.active?.visualSettings?.backgroundUrl) ? 'drop-shadow' : ''"
                            x-text="$store.characters.active?.basics?.nickname ? '«' + $store.characters.active.basics.nickname + '»' : ($store.characters.active?.basics?.race || $store.i18n.t('tabsCore.basics.defaultSubtitle'))">
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Mini Indicador si tiene marco de Steam equipado -->
                <template x-if="$store.characters.active?.basics?.avatarFrame?.url">
                  <div class="pt-2.5 border-t border-parchment-brown/20 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <i data-lucide="steam" class="w-3.5 h-3.5 text-accent-cyan shrink-0"></i>
                      <span class="text-[10.5px] font-mono text-accent-cyan truncate"
                        x-text="$store.characters.active.basics.avatarFrame.name || $store.i18n.t('tabsCore.basics.steamFrameFallback')"></span>
                    </div>
                    <button type="button"
                      @click="$store.app.activeTabs.includes('steam') ? $store.app.setTab('steam') : $store.app.addTab('steam')"
                      class="px-2 py-0.5 rounded bg-accent-cyan/15 hover:bg-accent-cyan/25 border border-accent-cyan/40 text-accent-cyan text-[10px] font-mono font-bold uppercase transition-all shrink-0 cursor-pointer flex items-center gap-1">
                      <span>${t('tabsCore.basics.viewInSteam')}</span>
                      <i data-lucide="arrow-right" class="w-2.5 h-2.5"></i>
                    </button>
                  </div>
                </template>

                <!-- 5. MARCO Y BORDES DEL PERFIL (Desplegable compacto en formato lista) -->
                <div class="pt-3 border-t border-parchment-brown/20"
                  x-data="{
                    frameOpen: false,
                    sliderVal: $store.characters.getAvatarRadius($store.characters.active),
                    syncRadius() {
                      this.sliderVal = $store.characters.getAvatarRadius($store.characters.active);
                    }
                  }"
                  x-init="
                    $watch(() => $store.characters.active?.basics?.avatarRadius, val => { if(val !== undefined) sliderVal = Number(val); });
                    $watch(() => $store.characters.active?.basics?.avatarShape, () => syncRadius());
                    $watch('$store.characters.activeId', () => syncRadius());
                  ">

                  <!-- Cabecera desplegable compacta (1 sola línea, sin texto cortado) -->
                  <button type="button" @click="frameOpen = !frameOpen"
                    class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-black/35 hover:bg-black/55 border border-white/10 transition-colors cursor-pointer text-left">
                    <span class="flex items-center gap-2 min-w-0">
                      <i data-lucide="shapes" class="w-3.5 h-3.5 text-accent-cyan shrink-0"></i>
                      <span class="text-[11px] font-mono font-bold uppercase tracking-wider text-parchment-cream truncate">
                        ${t('tabsCore.basics.frameAndBorders')}
                      </span>
                    </span>
                    <span class="flex items-center gap-2 shrink-0">
                      <span class="text-[10px] font-mono text-ink-slate"
                        x-text="($store.characters.getAvatarAspect() === 'portrait' ? '3:4' : '1:1') + ' · ' + ($store.characters.isAvatarCircle() ? $store.i18n.t('tabsCore.basics.shapeCircle') : ($store.characters.getAvatarRadius() + '%'))">
                      </span>
                      <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-ink-slate transition-transform duration-150"
                        :class="frameOpen ? 'rotate-180' : ''"></i>
                    </span>
                  </button>

                  <!-- Desglose compacto en formato lista -->
                  <div x-show="frameOpen" x-collapse x-cloak
                    class="mt-2 rounded-lg bg-black/40 border border-white/10 divide-y divide-white/10 text-xs">

                    <!-- Fila 1: Formato (1:1 vs 3:4) -->
                    <div class="px-3 py-2.5 flex items-center justify-between gap-2">
                      <span class="text-[11px] font-sans text-parchment-cream/85 shrink-0">${t('tabsCore.basics.aspectFormat')}</span>
                      <div class="inline-flex rounded-md bg-black/70 p-0.5 border border-white/15 shrink-0">
                        <button type="button"
                          @click="$store.characters.setAvatarAspect('square')"
                          class="px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded transition-all cursor-pointer"
                          :class="$store.characters.getAvatarAspect() === 'square' ? '' : 'text-parchment-cream/60 hover:text-white'"
                          :style="$store.characters.getAvatarAspect() === 'square'
                            ? ('background-color: ' + $store.settings.accentColor + '; color: var(--accent-text, #0B0F19);')
                            : ''"
                          title="${escapeHtmlAttr(t('tabsCore.basics.aspectSquareTitle'))}">
                          1:1
                        </button>
                        <button type="button"
                          @click="$store.characters.setAvatarAspect('portrait')"
                          class="px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded transition-all cursor-pointer"
                          :class="$store.characters.getAvatarAspect() === 'portrait' ? '' : 'text-parchment-cream/60 hover:text-white'"
                          :style="$store.characters.getAvatarAspect() === 'portrait'
                            ? ('background-color: ' + $store.settings.accentColor + '; color: var(--accent-text, #0B0F19);')
                            : ''"
                          title="${escapeHtmlAttr(t('tabsCore.basics.aspectPortraitTitle'))}">
                          3:4
                        </button>
                      </div>
                    </div>

                    <!-- Fila 2: Bordes (3 estilos esenciales + ajuste fino) -->
                    <div class="px-3 py-2.5 space-y-2.5">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-[11px] font-sans text-parchment-cream/85">${t('tabsCore.basics.borders')}</span>
                        <div class="flex items-center gap-2">
                          <span class="font-mono text-[11px] font-bold"
                            :style="'color: ' + $store.settings.accentColor + ';'"
                            x-text="sliderVal + '%'"></span>
                          <button type="button"
                            x-show="sliderVal !== 25"
                            @click="$store.characters.setAvatarRadius(25); sliderVal = 25;"
                            class="text-ink-slate hover:text-white transition-colors cursor-pointer"
                            title="${escapeHtmlAttr(t('tabsCore.basics.resetRadiusTitle'))}">
                            <i data-lucide="rotate-ccw" class="w-3 h-3"></i>
                          </button>
                        </div>
                      </div>

                      <div class="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-black/70 border border-white/15">
                        <button type="button"
                          @click="$store.characters.setAvatarShape('square'); sliderVal = 0;"
                          class="py-1 text-[10px] font-mono font-bold uppercase rounded transition-all cursor-pointer text-center"
                          :class="sliderVal === 0 ? '' : 'text-parchment-cream/60 hover:text-white'"
                          :style="sliderVal === 0 ? ('background-color: ' + $store.settings.accentColor + '; color: #000;') : ''">
                          ${t('tabsCore.basics.shapeSquare')}
                        </button>
                        <button type="button"
                          @click="$store.characters.setAvatarShape('rounded'); sliderVal = 25;"
                          class="py-1 text-[10px] font-mono font-bold uppercase rounded transition-all cursor-pointer text-center"
                          :class="(sliderVal > 0 && sliderVal < 50) ? '' : 'text-parchment-cream/60 hover:text-white'"
                          :style="(sliderVal > 0 && sliderVal < 50) ? ('background-color: ' + $store.settings.accentColor + '; color: #000;') : ''">
                          ${t('tabsCore.basics.shapeRounded')}
                        </button>
                        <button type="button"
                          @click="$store.characters.setAvatarShape('circle'); sliderVal = 50;"
                          class="py-1 text-[10px] font-mono font-bold uppercase rounded transition-all cursor-pointer text-center"
                          :class="sliderVal === 50 ? '' : 'text-parchment-cream/60 hover:text-white'"
                          :style="sliderVal === 50 ? ('background-color: ' + $store.settings.accentColor + '; color: #000;') : ''">
                          ${t('tabsCore.basics.shapeCircle')}
                        </button>
                      </div>

                      <input type="range" min="0" max="50" step="1"
                        x-model.number="sliderVal"
                        @input="$store.characters.setAvatarRadius(sliderVal)"
                        @change="$store.characters.pushUndoSnapshot($store.i18n.t('tabsCore.basics.undoAvatarRadius')); $store.characters.scheduleAutoSave();"
                        class="w-full h-1.5 bg-black/80 rounded-lg appearance-none cursor-pointer"
                        :style="'accent-color: ' + $store.settings.accentColor + ';'"
                        aria-label="${escapeHtmlAttr(t('tabsCore.basics.radiusAria'))}" />
                    </div>

                    <!-- Nota contextual solo si hay marco de Steam -->
                    <template x-if="$store.characters.active?.basics?.avatarFrame?.url">
                      <div class="px-3 py-2 text-[10px] text-accent-cyan/80 font-sans flex items-start gap-1.5 leading-snug">
                        <i data-lucide="info" class="w-3.5 h-3.5 text-accent-cyan shrink-0 mt-0.5"></i>
                        <span>${t('tabsCore.basics.steamFrameNotePrefix')}<strong>${t('tabsCore.basics.steamFrameNoteStrong')}</strong>${t('tabsCore.basics.steamFrameNoteSuffix')}</span>
                      </div>
                    </template>
                  </div>
                </div>

              </div>

              <!-- Columna Formulario (8 cols) -->
              <div class="lg:col-span-8 form-card" data-export-hide-on-id-card>
                <h3 class="form-card-title">
                  <i data-lucide="id-card" class="w-5 h-5"></i> ${t('tabsCore.basics.identityTitle')}
                </h3>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="form-label">${t('tabsCore.basics.fullName')}</label>
                    <input type="text" class="no-multiline form-input" x-model="$store.characters.active.basics.fullName"
                      @keydown.ctrl.enter.prevent @keydown.meta.enter.prevent @keydown.shift.enter.prevent
                      @input="$store.characters.active.name = $store.characters.active.basics.fullName; $store.characters.scheduleAutoSave()"
                      placeholder="${escapeHtmlAttr(t('tabsCore.basics.fullNamePlaceholder'))}" />
                  </div>

                  <div>
                    <label class="form-label">${t('tabsCore.basics.nickname')}</label>
                    <input type="text" class="no-multiline form-input" x-model="$store.characters.active.basics.nickname"
                      @keydown.ctrl.enter.prevent @keydown.meta.enter.prevent @keydown.shift.enter.prevent
                      @input="$store.characters.scheduleAutoSave()" placeholder="${escapeHtmlAttr(t('tabsCore.basics.nicknamePlaceholder'))}" />
                  </div>

                  <div>
                    <label class="form-label">${t('tabsCore.basics.realAge')}</label>
                    <input type="text" class="no-multiline form-input" x-model="$store.characters.active.basics.realAge"
                      @keydown.ctrl.enter.prevent @keydown.meta.enter.prevent @keydown.shift.enter.prevent
                      @input="$store.characters.scheduleAutoSave()" placeholder="${escapeHtmlAttr(t('tabsCore.basics.realAgePlaceholder'))}" />
                  </div>

                  <div>
                    <label class="form-label">${t('tabsCore.basics.apparentAge')}</label>
                    <input type="text" class="no-multiline form-input" x-model="$store.characters.active.basics.apparentAge"
                      @keydown.ctrl.enter.prevent @keydown.meta.enter.prevent @keydown.shift.enter.prevent
                      @input="$store.characters.scheduleAutoSave()" placeholder="${escapeHtmlAttr(t('tabsCore.basics.apparentAgePlaceholder'))}" />
                  </div>

                  <div>
                    <label class="form-label">${t('tabsCore.basics.genderPronouns')}</label>
                    <input type="text" class="no-multiline form-input" x-model="$store.characters.active.basics.genderPronouns"
                      @keydown.ctrl.enter.prevent @keydown.meta.enter.prevent @keydown.shift.enter.prevent
                      @input="$store.characters.scheduleAutoSave()" placeholder="${escapeHtmlAttr(t('tabsCore.basics.genderPronounsPlaceholder'))}" />
                  </div>

                  <div>
                    <label class="form-label">${t('tabsCore.basics.race')}</label>
                    <input type="text" class="no-multiline form-input" x-model="$store.characters.active.basics.race"
                      @keydown.ctrl.enter.prevent @keydown.meta.enter.prevent @keydown.shift.enter.prevent
                      @input="$store.characters.scheduleAutoSave()" placeholder="${escapeHtmlAttr(t('tabsCore.basics.racePlaceholder'))}" />
                  </div>

                  <div>
                    <label class="form-label">${t('tabsCore.basics.orientation')}</label>
                    <input type="text" class="no-multiline form-input" x-model="$store.characters.active.basics.orientation"
                      @keydown.ctrl.enter.prevent @keydown.meta.enter.prevent @keydown.shift.enter.prevent
                      @input="$store.characters.scheduleAutoSave()" placeholder="${escapeHtmlAttr(t('tabsCore.basics.orientationPlaceholder'))}" />
                  </div>

                  <div>
                    <label class="form-label">${t('tabsCore.basics.role')}</label>
                    <input type="text" class="no-multiline form-input" x-model="$store.characters.active.basics.role"
                      @keydown.ctrl.enter.prevent @keydown.meta.enter.prevent @keydown.shift.enter.prevent
                      @input="$store.characters.scheduleAutoSave()" placeholder="${escapeHtmlAttr(t('tabsCore.basics.rolePlaceholder'))}" />
                  </div>

                  <div class="sm:col-span-2">
                    <label class="form-label">${t('tabsCore.basics.alignment')}</label>
                    <div class="space-y-2">
                      <select class="form-select"
                        :value="['Legal Bueno', 'Legal Neutral', 'Legal Malvado', 'Neutral Bueno', 'Neutral Absoluto', 'Neutral Malvado', 'Caótico Bueno', 'Caótico Neutral', 'Caótico Malvado'].includes($store.characters.active.basics.alignment) ? $store.characters.active.basics.alignment : 'Personalizado'"
                        @change="
                          if ($event.target.value !== 'Personalizado') {
                            $store.characters.active.basics.alignment = $event.target.value;
                          } else if (['Legal Bueno', 'Legal Neutral', 'Legal Malvado', 'Neutral Bueno', 'Neutral Absoluto', 'Neutral Malvado', 'Caótico Bueno', 'Caótico Neutral', 'Caótico Malvado'].includes($store.characters.active.basics.alignment)) {
                            $store.characters.active.basics.alignment = '';
                          }
                          $store.characters.scheduleAutoSave();
                        ">
                        <option value="Legal Bueno">${t('tabsCore.basics.alignmentOptions.lawfulGood')}</option>
                        <option value="Legal Neutral">${t('tabsCore.basics.alignmentOptions.lawfulNeutral')}</option>
                        <option value="Legal Malvado">${t('tabsCore.basics.alignmentOptions.lawfulEvil')}</option>
                        <option value="Neutral Bueno">${t('tabsCore.basics.alignmentOptions.neutralGood')}</option>
                        <option value="Neutral Absoluto">${t('tabsCore.basics.alignmentOptions.trueNeutral')}</option>
                        <option value="Neutral Malvado">${t('tabsCore.basics.alignmentOptions.neutralEvil')}</option>
                        <option value="Caótico Bueno">${t('tabsCore.basics.alignmentOptions.chaoticGood')}</option>
                        <option value="Caótico Neutral">${t('tabsCore.basics.alignmentOptions.chaoticNeutral')}</option>
                        <option value="Caótico Malvado">${t('tabsCore.basics.alignmentOptions.chaoticEvil')}</option>
                        <option value="Personalizado">${t('tabsCore.basics.alignmentOptions.custom')}</option>
                      </select>

                      <!-- Campo de texto para Alineación Personalizada -->
                      <div
                        x-show="!['Legal Bueno', 'Legal Neutral', 'Legal Malvado', 'Neutral Bueno', 'Neutral Absoluto', 'Neutral Malvado', 'Caótico Bueno', 'Caótico Neutral', 'Caótico Malvado'].includes($store.characters.active.basics.alignment)">
                        <input type="text" class="no-multiline form-input text-sm"
                          @keydown.ctrl.enter.prevent @keydown.meta.enter.prevent @keydown.shift.enter.prevent
                          x-model="$store.characters.active.basics.alignment"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="${escapeHtmlAttr(t('tabsCore.basics.alignmentCustomPlaceholder'))}" />
                      </div>
                    </div>

                    <!-- Recuadro informativo dinámico de Alineación Moral -->
                    <div
                      x-data="{
                        alignmentKeyMap: {
                          'Legal Bueno': 'lawfulGood',
                          'Legal Neutral': 'lawfulNeutral',
                          'Legal Malvado': 'lawfulEvil',
                          'Neutral Bueno': 'neutralGood',
                          'Neutral Absoluto': 'trueNeutral',
                          'Neutral Malvado': 'neutralEvil',
                          'Caótico Bueno': 'chaoticGood',
                          'Caótico Neutral': 'chaoticNeutral',
                          'Caótico Malvado': 'chaoticEvil'
                        }
                      }"
                      x-show="$store.characters.active?.basics.alignment && $store.app.alignments[$store.characters.active?.basics.alignment]"
                      x-transition:enter="transition ease-out duration-200"
                      x-transition:enter-start="opacity-0 -translate-y-1"
                      x-transition:enter-end="opacity-100 translate-y-0"
                      class="mt-2.5 p-3 rounded-xl bg-parchment-brown/10 border border-parchment-brown/25 flex items-start gap-2.5 text-xs font-sans text-ink-sage">
                      <i data-lucide="info" class="w-4 h-4 text-accent-gold/80 shrink-0 mt-0.5"></i>
                      <div class="space-y-1 flex-1">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-semibold text-parchment-cream"
                            x-text="alignmentKeyMap[$store.characters.active?.basics.alignment] ? $store.i18n.t('tabsCore.basics.alignmentInfo.' + alignmentKeyMap[$store.characters.active?.basics.alignment] + '.name') : $store.characters.active?.basics.alignment"></span>
                          <span x-show="$store.i18n.locale !== 'en'" class="text-[10px] text-accent-gold/80 italic"
                            x-text="$store.app.alignments[$store.characters.active?.basics.alignment]?.english"></span>
                        </div>
                        <p class="text-parchment-cream/80 leading-relaxed"
                          x-text="alignmentKeyMap[$store.characters.active?.basics.alignment] ? $store.i18n.t('tabsCore.basics.alignmentInfo.' + alignmentKeyMap[$store.characters.active?.basics.alignment] + '.desc') : $store.app.alignments[$store.characters.active?.basics.alignment]?.description"></p>
                        <p class="text-[11px] text-ink-sage/90">
                          <strong class="text-accent-gold/70 font-medium">${t('tabsCore.basics.alignmentExamples')}</strong>
                          <span
                            x-text="$store.app.alignments[$store.characters.active?.basics.alignment]?.examples.join(', ')"></span>
                        </p>
                      </div>
                    </div>

                    <!-- Subsección: Frases del Personaje -->
                    <div class="mt-6 pt-5 border-t border-parchment-brown/20 space-y-3">
                      <div class="flex flex-wrap items-center justify-between gap-3">
                        <label class="form-label flex items-center gap-1.5 mb-0 select-none">
                          <i data-lucide="quote" class="w-3.5 h-3.5 text-accent-gold"></i> ${t('tabsCore.basics.quotesTitle')}
                        </label>

                        <!-- Controles de Visualización en el Panel -->
                        <div class="flex items-center gap-3 flex-wrap">
                          <!-- Toggle para mostrar / ocultar en la tarjeta del panel -->
                          <label
                            class="flex items-center gap-2 cursor-pointer select-none text-xs text-ink-slate hover:text-parchment-cream transition-colors">
                            <input type="checkbox"
                              :checked="$store.characters.active?.basics?.showQuoteOnCard !== false"
                              @change="if (!$store.characters.active.basics) $store.characters.active.basics = {}; $store.characters.active.basics.showQuoteOnCard = $event.target.checked; $store.characters.scheduleAutoSave()"
                              class="rounded bg-black/40 border-parchment-brown/40 text-accent-cyan focus:ring-0 w-3.5 h-3.5 cursor-pointer" />
                            <span class="text-[11px] font-mono">${t('tabsCore.basics.showQuoteOnCard')}</span>
                          </label>

                          <!-- Toggle para rotar automáticamente entre frases -->
                          <label
                            class="flex items-center gap-2 cursor-pointer select-none text-xs text-ink-slate hover:text-parchment-cream transition-colors"
                            x-show="($store.characters.active?.basics?.quotes || []).length > 1">
                            <input type="checkbox"
                              :checked="$store.characters.active?.basics?.rotateQuotesOnCard !== false"
                              @change="if (!$store.characters.active.basics) $store.characters.active.basics = {}; $store.characters.active.basics.rotateQuotesOnCard = $event.target.checked; $store.characters.scheduleAutoSave()"
                              class="rounded bg-black/40 border-parchment-brown/40 text-accent-gold focus:ring-0 w-3.5 h-3.5 cursor-pointer" />
                            <span class="text-[11px] font-mono flex items-center gap-1 text-accent-gold/90 font-medium">
                              <i data-lucide="refresh-cw" class="w-3 h-3"></i> ${t('tabsCore.basics.rotateQuotes')}
                            </span>
                          </label>
                        </div>
                      </div>

                      <p class="text-[11px] text-ink-slate leading-tight">
                        ${t('tabsCore.basics.quotesHint')}
                      </p>

                      <!-- Input con botón "+" para añadir frase -->
                      <div x-data="{ newQuoteText: '' }" class="flex items-center gap-2">
                        <input type="text" class="form-input text-xs flex-1" x-model="newQuoteText"
                          @keydown.enter.prevent="
                            if (newQuoteText.trim()) {
                              $store.characters.addQuote(newQuoteText.trim());
                              newQuoteText = '';
                            }
                          " placeholder="${escapeHtmlAttr(t('tabsCore.basics.quoteInputPlaceholder'))}" />
                        <button type="button" @click="
                            if (newQuoteText.trim()) {
                              $store.characters.addQuote(newQuoteText.trim());
                              newQuoteText = '';
                            }
                          "
                          class="px-3.5 py-2 rounded-lg bg-accent-gold/20 text-accent-gold border border-accent-gold/40 hover:bg-accent-gold hover:text-black font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm shrink-0"
                          title="${escapeHtmlAttr(t('tabsCore.basics.addQuoteTitle'))}">
                          <i data-lucide="plus" class="w-4 h-4"></i>
                          <span class="hidden sm:inline">${t('tabsCore.basics.addQuote')}</span>
                        </button>
                      </div>

                      <!-- Lista de Frases Registradas (Editables In-Place) -->
                      <div class="space-y-1.5 pt-1"
                        x-show="($store.characters.active?.basics?.quotes || []).length > 0">
                        <template x-for="(quote, qIdx) in ($store.characters.active?.basics?.quotes || [])" :key="qIdx">
                          <div
                            class="flex items-center justify-between gap-2 p-1.5 px-2.5 rounded-lg bg-black/40 border border-parchment-brown/25 group hover:border-accent-gold/50 focus-within:border-accent-gold/70 focus-within:bg-black/60 transition-all">
                            <i data-lucide="quote" class="w-3.5 h-3.5 text-accent-gold/70 shrink-0 select-none"></i>
                            <input type="text"
                              class="form-input text-xs italic font-serif flex-1 bg-transparent border-0 focus:ring-0 focus:outline-none p-1 text-parchment-cream"
                              x-model="$store.characters.active.basics.quotes[qIdx]"
                              @input="$store.characters.scheduleAutoSave()" placeholder="${escapeHtmlAttr(t('tabsCore.basics.quoteEditPlaceholder'))}" />
                            <button type="button" @click="$store.characters.removeQuote(qIdx)"
                              class="p-1 rounded text-ink-slate hover:text-accent-ruby hover:bg-accent-ruby/10 transition-colors cursor-pointer shrink-0"
                              title="${escapeHtmlAttr(t('tabsCore.basics.removeQuoteTitle'))}">
                              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>
                        </template>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
`;
}
