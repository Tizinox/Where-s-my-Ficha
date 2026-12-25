/**
 * @file src/ui/modals/modalTierlistAppearance.ts
 * Estudio de Apariencia de Tier List (2 columnas: Previsualización en vivo + Controles despejados).
 * Accesible tanto desde Tier List → Apariencia como desde Configuración → Tier List y Sistema.
 */

export function renderModalTierlistAppearance(): string {
  return `<!-- ==============================================================
     ESTUDIO DE APARIENCIA DE TIER LIST (PREVISUALIZACIÓN EN VIVO)
     ============================================================== -->
  <div id="tierlist-appearance-studio-modal"
    class="modal-backdrop z-[999990] p-3 sm:p-6"
    x-show="$store.app.showTierlistAppearanceStudio"
    x-cloak
    x-data
    x-transition:enter="transition ease-out duration-200"
    x-transition:enter-start="opacity-0 scale-95"
    x-transition:enter-end="opacity-100 scale-100"
    x-transition:leave="transition ease-in duration-150"
    x-transition:leave-start="opacity-100 scale-100"
    x-transition:leave-end="opacity-0 scale-95"
    @keydown.escape.window="if ($store.app.showTierlistAppearanceStudio) $store.app.closeTierlistAppearanceStudio()"
    role="dialog"
    aria-modal="true"
    aria-label="Estudio de Apariencia de Tier List">
    <div class="absolute inset-0 bg-black/65 backdrop-blur-[3px]" @click="$store.app.closeTierlistAppearanceStudio()"></div>

    <template x-if="$store.app.showTierlistAppearanceStudio">
      <div
        data-tierlist-appearance-studio="true"
        data-protect-contrast="true"
        x-data="{
          activeAppearanceTab: 'tokens',
          activeRadiusCategory: 'registered',
          previewNaturalRatios: {},
          resolveSampleAvatar(c) {
            if (!c) return '';
            const raw = c.basics?.useIconForPfp
              ? (c.basics?.iconDataUrl || c.basics?.avatarDataUrl || c.basics?.avatar || '')
              : (c.basics?.avatarDataUrl || c.basics?.iconDataUrl || c.basics?.avatar || '');
            return raw ? ($store.app.getOptimizedImageUrl?.(raw) || raw) : '';
          },
          getSampleImageTransform(c) {
            if (!c) return '';
            return c.basics?.useIconForPfp
              ? (c.basics?.iconTransform || c.basics?.avatarTransform || '')
              : (c.basics?.avatarTransform || c.basics?.iconTransform || '');
          },
          getSampleRegistered() {
            const list = Array.isArray($store.characters?.list) ? $store.characters.list : [];
            const withImg = list.find(c => c && this.resolveSampleAvatar(c));
            const picked = withImg || list[0] || null;
            return {
              char: picked,
              name: picked?.basics?.name || picked?.name || 'Con ficha',
              img: this.resolveSampleAvatar(picked)
            };
          },
          getSampleGuest() {
            const list = Array.isArray($store.tierlist?.guestCharacters) ? $store.tierlist.guestCharacters : [];
            const withImg = list.find(c => c && this.resolveSampleAvatar(c));
            const picked = withImg || list[0] || null;
            return {
              char: picked,
              name: picked?.basics?.name || picked?.name || 'Invitado',
              img: this.resolveSampleAvatar(picked)
            };
          },
          getSampleTemplate() {
            const currentTemplates = Array.isArray($store.tierlist?.currentList?.templateCharacters)
              ? $store.tierlist.currentList.templateCharacters
              : [];
            let pool = currentTemplates;
            if (pool.length === 0 && Array.isArray($store.tierlist?.lists)) {
              for (const l of $store.tierlist.lists) {
                if (Array.isArray(l?.templateCharacters) && l.templateCharacters.length > 0) {
                  pool = l.templateCharacters;
                  break;
                }
              }
            }
            const withImg = pool.find(c => c && this.resolveSampleAvatar(c));
            const picked = withImg || pool[0] || null;
            return {
              char: picked,
              name: picked?.basics?.name || picked?.name || 'Plantilla',
              img: this.resolveSampleAvatar(picked)
            };
          },
          getSampleSecond() {
            const list = Array.isArray($store.characters?.list) ? $store.characters.list : [];
            const first = this.getSampleRegistered();
            const rest = list.filter(c => c && c.id !== first.char?.id && (c.basics?.name || c.name) !== first.name);
            const withImg = rest.find(c => this.resolveSampleAvatar(c));
            const picked = withImg || rest[0] || null;
            return {
              char: picked,
              name: picked?.basics?.name || picked?.name || 'Operativo B',
              img: this.resolveSampleAvatar(picked)
            };
          },
          capturePreviewRatio(slotKey, sample, imgEl) {
            if (!imgEl) return;
            if (sample?.char && typeof $store.tierlist?.captureImageRatio === 'function') {
              $store.tierlist.captureImageRatio(sample.char, imgEl);
            }
            const explicit = Number(sample?.char?.basics?.imageRatio);
            if (Number.isFinite(explicit) && explicit > 0) return;
            const nw = imgEl.naturalWidth || 0;
            const nh = imgEl.naturalHeight || 0;
            if (nw > 0 && nh > 0) {
              const r = Number((nw / nh).toFixed(4));
              if (this.previewNaturalRatios[slotKey] !== r) {
                this.previewNaturalRatios = { ...this.previewNaturalRatios, [slotKey]: r };
              }
            }
          },
          getPreviewDims(slotKey, sample = null) {
            const base = Math.min(80, Math.max(44, Number($store.tierlist.tokenSize) || 72));
            const ratio = $store.tierlist.tokenAspectRatio || 'auto';
            if (ratio === 'landscape') return { w: Math.round((base * 4) / 3), h: base };
            if (ratio === 'portrait') return { w: base, h: Math.round((base * 4) / 3) };
            if (ratio === 'wide') return { w: Math.round((base * 16) / 9), h: base };
            if (ratio === 'square') return { w: base, h: base };
            // Modo Auto: respetar la proporción real de cada personaje/invitado/plantilla existente
            if (sample?.img) {
              const explicit = Number(sample.char?.basics?.imageRatio);
              const cached = sample.char?.id ? Number($store.tierlist?.imageRatioCache?.[sample.char.id]) : NaN;
              const loaded = Number(this.previewNaturalRatios?.[slotKey]);
              const resolved = (Number.isFinite(explicit) && explicit > 0)
                ? explicit
                : ((Number.isFinite(cached) && cached > 0)
                  ? cached
                  : ((Number.isFinite(loaded) && loaded > 0) ? loaded : null));
              if (resolved) {
                const clamped = Math.max(0.5, Math.min(2.4, resolved));
                return { w: Math.round(base * clamped), h: base };
              }
            }
            return { w: base, h: base };
          },
          getPreviewTokenBoxStyle(cat, slotKey, sample = null) {
            const dims = this.getPreviewDims(slotKey, sample);
            const radius = $store.settings.getTierlistBorderRadius(cat);
            const showFrame = cat === 'registered'
              ? $store.settings.tierlistShowFrameRegistered
              : (cat === 'guest' ? $store.settings.tierlistShowFrameGuest : $store.settings.tierlistShowFrameTemplate);
            const borderCol = cat === 'guest'
              ? 'rgba(139, 92, 246, 0.7)'
              : (cat === 'template' ? 'rgba(245, 158, 11, 0.7)' : 'var(--wiki-accent, #C8AA6E)');
            const borderCss = showFrame ? ('2px solid ' + borderCol) : '1px solid transparent';
            return 'width:' + dims.w + 'px; height:' + dims.h + 'px; border-radius:' + radius + '%; border:' + borderCss + ';';
          },
          getPreviewImgClass(sample = null) {
            if (this.getSampleImageTransform(sample?.char)) return '';
            return ($store.tierlist.tokenAspectRatio !== 'auto' && $store.tierlist.tokenImageFit === 'contain')
              ? 'w-full h-full object-contain'
              : 'w-full h-full object-cover object-top';
          },
          resetAllAppearance() {
            $store.tierlist.resetAppearanceDefaults();
            $store.app.resetTierLabelWidth();
            $store.app.resetTierRowMinHeight();
          }
        }"
        @click.stop
        class="relative z-10 w-full rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
        style="max-width: min(1080px, 95vw); background: var(--wiki-bg-canvas, #0d0f15); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); color: var(--wiki-text-main, #f1f5f9);">

        <!-- CABECERA -->
        <header class="px-4 sm:px-6 py-3 sm:py-4 border-b flex items-center justify-between gap-3 shrink-0"
          style="background: var(--wiki-bg-elevated, rgba(255,255,255,0.03)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
          <div class="flex items-center gap-3 min-w-0">
            <i data-lucide="sliders-horizontal" class="w-5 h-5 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
            <div class="min-w-0">
              <h3 class="text-base sm:text-lg font-bold tracking-tight m-0 truncate"
                style="color: var(--wiki-text-main); font-family: var(--font-wiki-heading, inherit);">
                Estudio de apariencia — Tier List
              </h3>
              <p class="text-xs m-0 opacity-70 truncate" style="color: var(--wiki-text-muted);">
                Ajusta fichas, marcos, esquinas y tablero con previsualización en tiempo real.
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button type="button" @click="resetAllAppearance()"
              class="souls-btn !py-1.5 !px-3 text-xs"
              title="Restablecer tamaño, proporción, separación y medidas de fila">
              <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
              <span class="hidden sm:inline">Restablecer</span>
            </button>
            <button type="button" @click="$store.app.closeTierlistAppearanceStudio()"
              class="souls-btn souls-btn-primary !py-1.5 !px-3.5 text-xs">
              <i data-lucide="check" class="w-3.5 h-3.5"></i>
              <span>Listo</span>
            </button>
          </div>
        </header>

        <!-- CUERPO 2 COLUMNAS: PREVIEW EN VIVO (ARRIBA EN MÓVIL / IZQ EN PC) + CONTROLES LIMPIOS -->
        <div class="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden">

          <!-- COLUMNA IZQUIERDA: PREVISUALIZACIÓN EN VIVO -->
          <div class="max-h-[38vh] lg:max-h-none shrink-0 lg:shrink lg:col-span-7 p-3 sm:p-6 border-b lg:border-b-0 lg:border-r flex flex-col justify-between gap-3 sm:gap-4 overflow-y-auto custom-scrollbar"
            style="background: var(--wiki-bg-outer, #07090d); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold"
                  style="color: var(--wiki-text-muted);">
                  <i data-lucide="eye" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <span>Vista previa en vivo</span>
                </span>
                <span class="text-[10.5px] font-mono opacity-65" style="color: var(--wiki-text-muted);"
                  x-text="($store.tierlist.tokenSize || 72) + 'px · ' + $store.tierlist.tokenAspectRatioLabel + ' · ' + ($store.tierlist.itemGap ?? 10) + 'px'"></span>
              </div>

              <!-- Lienzo de prueba con fondo real de la Tier List -->
              <div class="rounded-xl border overflow-hidden relative p-3.5 sm:p-4"
                style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); background-color: var(--wiki-bg-outer, #07090d);">
                <template x-if="$store.settings.tierlistBgMode === 'custom' && $store.settings.tierlistBgUrl">
                  <div class="absolute inset-0 pointer-events-none overflow-hidden">
                    <img :src="$store.app.getOptimizedImageUrl($store.settings.tierlistBgUrl)"
                      class="w-full h-full object-cover" :style="$store.settings.getTierlistBgStyle()" alt="" />
                    <div class="absolute inset-0"
                      :style="\`background: var(--wiki-bg-outer, #07090d); opacity: \${($store.settings.tierlistBgOpacity ?? 65) / 100};\`"></div>
                  </div>
                </template>
                <template x-if="$store.settings.tierlistBgMode !== 'custom' || !$store.settings.tierlistBgUrl">
                  <div class="absolute inset-0 pointer-events-none opacity-60"
                    style="background-image: linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px); background-size: 22px 22px;"></div>
                </template>

                <!-- Mini Tablero de 3 Filas (S: categorías, A: operativo + operador, B: fila vacía para alto mínimo y guías) -->
                <div class="relative z-10 rounded-lg border overflow-hidden divide-y"
                  :style="\`background-color: rgba(6, 8, 11, \${($store.tierlist.rowOpacity ?? 40) / 100}); border-color: rgba(255,255,255,0.14);\`"
                  style="divide-color: rgba(255,255,255,0.1);">

                  <!-- FILA S: muestra los 3 tipos de ficha simultáneamente (Con ficha, Invitado, Plantilla) -->
                  <div class="flex items-stretch"
                    :style="\`min-height: \${$store.app.tierRowMinHeight ? Math.min(180, $store.app.tierRowMinHeight) : 96}px;\`">
                    <div class="shrink-0 flex flex-col items-center justify-center px-2 py-2 border-r border-white/15 select-none"
                      :style="\`width: \${$store.app.tierLabelWidth ? Math.min(180, $store.app.tierLabelWidth) : 92}px; background: linear-gradient(135deg, #ef4444, #b91c1c);\`">
                      <span class="font-title font-black text-xl text-white leading-none">S</span>
                      <span x-show="!$store.settings.hideTierCharacterCount"
                        class="text-[9px] font-mono text-white/80 mt-1">3</span>
                    </div>

                    <div class="flex-1 p-2.5 flex flex-wrap items-center"
                      :style="\`gap: \${$store.tierlist.itemGap ?? 10}px;\`">

                      <!-- 1. Ficha registrada -->
                      <div class="flex flex-col items-center shrink-0" :style="\`width: \${getPreviewDims('registered', getSampleRegistered()).w}px;\`">
                        <div data-protect-radius="true" data-preview-token="registered" class="relative overflow-hidden flex items-center justify-center transition-all duration-150"
                          :style="getPreviewTokenBoxStyle('registered', 'registered', getSampleRegistered()) + (getSampleRegistered().img ? ' background: transparent;' : ' background: linear-gradient(145deg, rgba(255,255,255,0.1), rgba(0,0,0,0.5));')">
                          <template x-if="getSampleRegistered().img">
                            <img :src="getSampleRegistered().img" alt=""
                              @load="capturePreviewRatio('registered', getSampleRegistered(), $el)"
                              x-init="$nextTick(() => { if ($el.complete && $el.naturalWidth > 0) capturePreviewRatio('registered', getSampleRegistered(), $el); })"
                              :class="getPreviewImgClass(getSampleRegistered())"
                              :style="getSampleImageTransform(getSampleRegistered().char)" />
                          </template>
                          <template x-if="!getSampleRegistered().img">
                            <span class="font-title font-black text-lg text-white/85" x-text="getSampleRegistered().name.charAt(0).toUpperCase()"></span>
                          </template>
                          <div x-show="$store.tierlist.nameplateStyle === 'overlay'"
                            class="absolute bottom-0 inset-x-0 px-1 py-0.5 bg-gradient-to-t from-black/90 to-transparent text-center">
                            <span class="block text-[9px] font-mono font-bold text-white truncate" x-text="getSampleRegistered().name"></span>
                          </div>
                        </div>
                        <span x-show="($store.tierlist.nameplateStyle || 'below') === 'below'"
                          class="mt-1 w-full text-center text-[9.5px] font-mono font-semibold truncate text-white/90"
                          x-text="getSampleRegistered().name"></span>
                      </div>

                      <!-- 2. Invitado -->
                      <div class="flex flex-col items-center shrink-0" :style="\`width: \${getPreviewDims('guest', getSampleGuest()).w}px;\`">
                        <div data-protect-radius="true" data-preview-token="guest" class="relative overflow-hidden flex items-center justify-center transition-all duration-150"
                          :style="getPreviewTokenBoxStyle('guest', 'guest', getSampleGuest()) + (getSampleGuest().img ? ' background: transparent;' : ' background: linear-gradient(145deg, rgba(139,92,246,0.28), rgba(15,10,30,0.75));')">
                          <template x-if="getSampleGuest().img">
                            <img :src="getSampleGuest().img" alt=""
                              @load="capturePreviewRatio('guest', getSampleGuest(), $el)"
                              x-init="$nextTick(() => { if ($el.complete && $el.naturalWidth > 0) capturePreviewRatio('guest', getSampleGuest(), $el); })"
                              :class="getPreviewImgClass(getSampleGuest())"
                              :style="getSampleImageTransform(getSampleGuest().char)" />
                          </template>
                          <template x-if="!getSampleGuest().img">
                            <span class="font-title font-black text-lg text-violet-200">IN</span>
                          </template>
                          <span x-show="!$store.settings.hideGuestBadge"
                            class="absolute top-0.5 left-0.5 px-1 rounded text-[7px] font-mono font-black bg-violet-600 text-white z-10">INVITADO</span>
                          <div x-show="$store.tierlist.nameplateStyle === 'overlay'"
                            class="absolute bottom-0 inset-x-0 px-1 py-0.5 bg-gradient-to-t from-black/90 to-transparent text-center">
                            <span class="block text-[9px] font-mono font-bold text-white truncate" x-text="getSampleGuest().name"></span>
                          </div>
                        </div>
                        <span x-show="($store.tierlist.nameplateStyle || 'below') === 'below'"
                          class="mt-1 w-full text-center text-[9.5px] font-mono font-semibold truncate text-white/90"
                          x-text="getSampleGuest().name"></span>
                      </div>

                      <!-- 3. Plantilla -->
                      <div class="flex flex-col items-center shrink-0" :style="\`width: \${getPreviewDims('template', getSampleTemplate()).w}px;\`">
                        <div data-protect-radius="true" data-preview-token="template" class="relative overflow-hidden flex items-center justify-center transition-all duration-150"
                          :style="getPreviewTokenBoxStyle('template', 'template', getSampleTemplate()) + (getSampleTemplate().img ? ' background: transparent;' : ' background: linear-gradient(145deg, rgba(245,158,11,0.26), rgba(30,20,5,0.78));')">
                          <template x-if="getSampleTemplate().img">
                            <img :src="getSampleTemplate().img" alt=""
                              @load="capturePreviewRatio('template', getSampleTemplate(), $el)"
                              x-init="$nextTick(() => { if ($el.complete && $el.naturalWidth > 0) capturePreviewRatio('template', getSampleTemplate(), $el); })"
                              :class="getPreviewImgClass(getSampleTemplate())"
                              :style="getSampleImageTransform(getSampleTemplate().char)" />
                          </template>
                          <template x-if="!getSampleTemplate().img">
                            <span class="font-title font-black text-lg text-amber-200">PL</span>
                          </template>
                          <span x-show="!$store.settings.hideTemplateBadge"
                            class="absolute top-0.5 left-0.5 px-1 rounded text-[7px] font-mono font-black bg-amber-500 text-black z-10">PLANTILLA</span>
                          <div x-show="$store.tierlist.nameplateStyle === 'overlay'"
                            class="absolute bottom-0 inset-x-0 px-1 py-0.5 bg-gradient-to-t from-black/90 to-transparent text-center">
                            <span class="block text-[9px] font-mono font-bold text-white truncate" x-text="getSampleTemplate().name"></span>
                          </div>
                        </div>
                        <span x-show="($store.tierlist.nameplateStyle || 'below') === 'below'"
                          class="mt-1 w-full text-center text-[9.5px] font-mono font-semibold truncate text-white/90"
                          x-text="getSampleTemplate().name"></span>
                      </div>
                    </div>
                  </div>

                  <!-- FILA A: demuestra ancho/alto de fila y operadores opcionales -->
                  <div class="flex items-stretch border-t border-white/10"
                    :style="\`min-height: \${$store.app.tierRowMinHeight ? Math.min(180, $store.app.tierRowMinHeight) : 84}px;\`">
                    <div class="shrink-0 flex flex-col items-center justify-center px-2 py-2 border-r border-white/15 select-none"
                      :style="\`width: \${$store.app.tierLabelWidth ? Math.min(180, $store.app.tierLabelWidth) : 92}px; background: linear-gradient(135deg, #f59e0b, #d97706);\`">
                      <span class="font-title font-black text-xl text-white leading-none">A</span>
                      <span x-show="!$store.settings.hideTierCharacterCount"
                        class="text-[9px] font-mono text-white/80 mt-1">1</span>
                    </div>
                    <div class="flex-1 p-2.5 flex items-center"
                      :style="\`gap: \${$store.tierlist.itemGap ?? 10}px;\`">
                      <div class="flex flex-col items-center shrink-0" :style="\`width: \${getPreviewDims('second', getSampleSecond()).w}px;\`">
                        <div class="relative shrink-0">
                          <div data-protect-radius="true" data-preview-token="second" class="relative overflow-hidden flex items-center justify-center transition-all duration-150"
                            :style="getPreviewTokenBoxStyle('registered', 'second', getSampleSecond()) + (getSampleSecond().img ? ' background: transparent;' : ' background: linear-gradient(145deg, rgba(16,185,129,0.22), rgba(0,0,0,0.55));')">
                            <template x-if="getSampleSecond().img">
                              <img :src="getSampleSecond().img" alt=""
                                @load="capturePreviewRatio('second', getSampleSecond(), $el)"
                                x-init="$nextTick(() => { if ($el.complete && $el.naturalWidth > 0) capturePreviewRatio('second', getSampleSecond(), $el); })"
                                :class="getPreviewImgClass(getSampleSecond())"
                                :style="getSampleImageTransform(getSampleSecond().char)" />
                            </template>
                            <template x-if="!getSampleSecond().img">
                              <span class="font-title font-black text-lg text-emerald-200" x-text="getSampleSecond().name.charAt(0).toUpperCase()"></span>
                            </template>
                            <div x-show="$store.tierlist.nameplateStyle === 'overlay'"
                              class="absolute bottom-0 inset-x-0 px-1 py-0.5 bg-gradient-to-t from-black/90 to-transparent text-center">
                              <span class="block text-[9px] font-mono font-bold text-white truncate" x-text="getSampleSecond().name"></span>
                            </div>
                          </div>
                          <!-- Muestra en vivo del estilo y posición de insignias -->
                          <div x-show="$store.settings.enableTierlistToolbox"
                            class="tier-character-badges pointer-events-none"
                            :class="$store.tierlist.getBadgeContainerClass()">
                            <span class="tier-modifier-badge"
                              :style="$store.tierlist.getBadgeInlineStyle({ symbol: '++', color: '#22c55e' })"><span>++</span></span>
                          </div>
                        </div>
                        <span x-show="($store.tierlist.nameplateStyle || 'below') === 'below'"
                          class="mt-1 w-full text-center text-[9.5px] font-mono font-semibold truncate text-white/90"
                          x-text="getSampleSecond().name"></span>
                      </div>

                      <!-- Muestra de operador solo si la Caja de Herramientas está activa -->
                      <div x-show="$store.settings.enableTierlistToolbox"
                        class="px-2 py-1 rounded border border-white/15 bg-black/50 text-xs font-mono font-bold flex items-center gap-1.5"
                        style="color: var(--wiki-accent, #C8AA6E);">
                        <span>&gt;</span>
                        <span x-show="$store.tierlist.operatorDisplayMode === 'card'" class="text-[10px] text-white/80">Superior</span>
                      </div>
                    </div>
                  </div>

                  <!-- FILA B (vacía): muestra el alto mínimo real desde 48px y los textos de guía opcionales -->
                  <div x-show="!$store.tierlist.hideEmptyTiers"
                    data-preview-empty-row="true"
                    class="flex items-stretch border-t border-white/10"
                    :style="\`min-height: \${$store.app.tierRowMinHeight ? Math.min(180, $store.app.tierRowMinHeight) : 64}px;\`">
                    <div class="shrink-0 flex flex-col items-center justify-center px-2 py-1 border-r border-white/15 select-none"
                      :style="\`width: \${$store.app.tierLabelWidth ? Math.min(180, $store.app.tierLabelWidth) : 92}px; background: linear-gradient(135deg, #10b981, #047857);\`">
                      <span class="font-title font-black text-xl text-white leading-none">B</span>
                      <span x-show="!$store.settings.hideTierCharacterCount"
                        class="text-[9px] font-mono text-white/80 mt-0.5">0</span>
                    </div>
                    <div class="flex-1 px-2.5 py-1.5 flex items-center">
                      <div x-show="!$store.settings.hideTierlistRowGuides"
                        class="rounded-lg border border-dashed border-white/15 bg-white/[0.02] px-2.5 py-1 flex items-center gap-1.5 text-[10px] font-mono text-slate-400 select-none">
                        <i data-lucide="plus-circle" class="w-3.5 h-3.5 opacity-60 shrink-0"></i>
                        <span class="truncate">// Arrastra operativos o herramientas a este rango</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Mini muestra de alineación del banco -->
                <div class="relative z-10 mt-3 pt-2.5 border-t border-white/10 flex items-center gap-1.5"
                  :class="$store.tierlist.poolAlignment === 'center' ? 'justify-center' : 'justify-start'">
                  <span class="text-[9.5px] font-mono uppercase tracking-wider opacity-60 mr-1" style="color: var(--wiki-text-muted);">Banco:</span>
                  <span class="w-4 h-4 rounded-sm border border-white/20 bg-white/10"></span>
                  <span class="w-4 h-4 rounded-sm border border-white/20 bg-white/10"></span>
                  <span class="w-4 h-4 rounded-sm border border-white/20 bg-white/10"></span>
                </div>
              </div>
            </div>

            <p class="text-[11px] m-0 opacity-65" style="color: var(--wiki-text-muted);">
              Los cambios se guardan y aplican al instante en tu Tier List activa.
            </p>
          </div>

          <!-- COLUMNA DERECHA: PESTAÑAS ORGANIZADAS (SIN MURO DE SCROLL) -->
          <div class="flex-1 min-h-0 lg:col-span-5 flex flex-col overflow-hidden text-xs select-none">

            <!-- Barra de pestañas planas -->
            <div class="px-4 sm:px-5 pt-3 pb-0 border-b flex items-center gap-1 shrink-0 overflow-x-auto"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
              <button type="button" @click="activeAppearanceTab = 'tokens'"
                class="px-2.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap"
                :style="activeAppearanceTab === 'tokens' ? { color: 'var(--wiki-accent)', borderBottomColor: 'var(--wiki-accent)' } : { color: 'var(--wiki-text-muted)', borderBottomColor: 'transparent' }">
                Fichas
              </button>
              <button type="button" @click="activeAppearanceTab = 'frames'"
                class="px-2.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap"
                :style="activeAppearanceTab === 'frames' ? { color: 'var(--wiki-accent)', borderBottomColor: 'var(--wiki-accent)' } : { color: 'var(--wiki-text-muted)', borderBottomColor: 'transparent' }">
                Marcos
              </button>
              <button type="button" @click="activeAppearanceTab = 'board'"
                class="px-2.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap"
                :style="activeAppearanceTab === 'board' ? { color: 'var(--wiki-accent)', borderBottomColor: 'var(--wiki-accent)' } : { color: 'var(--wiki-text-muted)', borderBottomColor: 'transparent' }">
                Tablero
              </button>
              <button type="button" x-show="$store.settings.enableTierlistToolbox"
                @click="activeAppearanceTab = 'tools'"
                class="px-2.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap"
                :style="activeAppearanceTab === 'tools' ? { color: 'var(--wiki-accent)', borderBottomColor: 'var(--wiki-accent)' } : { color: 'var(--wiki-text-muted)', borderBottomColor: 'transparent' }">
                Herramientas
              </button>
            </div>

            <!-- Contenido de la pestaña activa -->
            <div class="flex-1 min-h-0 p-4 sm:p-5 overflow-y-auto custom-scrollbar space-y-4">

            <!-- PESTAÑA 1: FICHAS Y ESPACIADO -->
            <section x-show="activeAppearanceTab === 'tokens'" class="space-y-4">

              <!-- Tamaño -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="font-medium" style="color: var(--wiki-text-main);">Tamaño</span>
                  <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                    x-text="$store.tierlist.tokenSizeLabel"></span>
                </div>
                <input type="range" min="48" max="112" step="4" :value="$store.tierlist.tokenSize || 72"
                  @input="$store.tierlist.setTokenSize($el.value)"
                  class="wiki-range w-full cursor-pointer" aria-label="Tamaño de fichas" />
              </div>

              <!-- Proporción -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium" style="color: var(--wiki-text-main);">Proporción</span>
                  <span class="font-mono text-[10.5px] font-semibold" style="color: var(--wiki-accent);"
                    x-text="$store.tierlist.tokenAspectRatioLabel"></span>
                </div>
                <div class="grid grid-cols-5 gap-1 p-0.5 rounded-lg border text-[10.5px] font-mono"
                  style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <button type="button" @click="$store.tierlist.setTokenAspectRatio('auto')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.tokenAspectRatio === 'auto' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Auto</button>
                  <button type="button" @click="$store.tierlist.setTokenAspectRatio('square')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.tokenAspectRatio === 'square' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">1:1</button>
                  <button type="button" @click="$store.tierlist.setTokenAspectRatio('landscape')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.tokenAspectRatio === 'landscape' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">4:3</button>
                  <button type="button" @click="$store.tierlist.setTokenAspectRatio('portrait')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.tokenAspectRatio === 'portrait' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">3:4</button>
                  <button type="button" @click="$store.tierlist.setTokenAspectRatio('wide')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.tokenAspectRatio === 'wide' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">16:9</button>
                </div>
              </div>

              <!-- Encuadre (solo si no es Auto) -->
              <div x-show="$store.tierlist.tokenAspectRatio !== 'auto'" class="flex items-center justify-between gap-3">
                <span class="font-medium" style="color: var(--wiki-text-main);">Encuadre</span>
                <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border text-[10.5px] w-44"
                  style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <button type="button" @click="$store.tierlist.setTokenImageFit('cover')"
                    class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.tokenImageFit === 'cover' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Rellenar</button>
                  <button type="button" @click="$store.tierlist.setTokenImageFit('contain')"
                    class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.tokenImageFit === 'contain' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Sin recorte</button>
                </div>
              </div>

              <!-- Separación -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="font-medium" style="color: var(--wiki-text-main);">Separación entre fichas</span>
                  <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                    x-text="$store.tierlist.itemGapLabel"></span>
                </div>
                <input type="range" min="0" max="36" step="2" :value="$store.tierlist.itemGap ?? 10"
                  @input="$store.tierlist.setItemGap($el.value)"
                  class="wiki-range w-full cursor-pointer" aria-label="Separación entre fichas" />
              </div>

              <!-- Nombres -->
              <div class="flex items-center justify-between gap-3">
                <span class="font-medium" style="color: var(--wiki-text-main);">Nombres</span>
                <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[10.5px] w-48"
                  style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <button type="button" @click="$store.tierlist.setNameplateStyle('below')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="($store.tierlist.nameplateStyle || 'below') === 'below' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Debajo</button>
                  <button type="button" @click="$store.tierlist.setNameplateStyle('overlay')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.nameplateStyle === 'overlay' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Sobre</button>
                  <button type="button" @click="$store.tierlist.setNameplateStyle('hidden')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.nameplateStyle === 'hidden' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Oculto</button>
                </div>
              </div>
            </section>

            <!-- PESTAÑA 2: MARCOS Y ESQUINAS -->
            <section x-show="activeAppearanceTab === 'frames'" class="space-y-4">

              <!-- Marco de fichas -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium" style="color: var(--wiki-text-main);">Marco de fichas</span>
                  <button type="button"
                    @click="const allOn = $store.settings.tierlistShowFrameRegistered && $store.settings.tierlistShowFrameGuest && $store.settings.tierlistShowFrameTemplate; $store.settings.tierlistShowFrameRegistered = !allOn; $store.settings.tierlistShowFrameGuest = !allOn; $store.settings.tierlistShowFrameTemplate = !allOn; $store.settings.saveGlobalSettings();"
                    class="text-[10.5px] font-mono hover:underline cursor-pointer"
                    style="color: var(--wiki-accent);"
                    x-text="($store.settings.tierlistShowFrameRegistered && $store.settings.tierlistShowFrameGuest && $store.settings.tierlistShowFrameTemplate) ? 'Quitar todos' : 'Activar todos'"></button>
                </div>

                <div class="space-y-1.5">
                  <div class="flex items-center justify-between py-0.5">
                    <span class="text-xs" style="color: var(--wiki-text-muted);">Con ficha registrada</span>
                    <button type="button" role="switch"
                      @click="$store.settings.toggleTierlistShowFrameRegistered()"
                      :aria-checked="$store.settings.tierlistShowFrameRegistered"
                      :class="{ 'is-on': $store.settings.tierlistShowFrameRegistered }"
                      class="wiki-switch shrink-0"><span class="wiki-switch-thumb"></span></button>
                  </div>
                  <div class="flex items-center justify-between py-0.5">
                    <span class="text-xs" style="color: var(--wiki-text-muted);">Invitados</span>
                    <button type="button" role="switch"
                      @click="$store.settings.toggleTierlistShowFrameGuest()"
                      :aria-checked="$store.settings.tierlistShowFrameGuest"
                      :class="{ 'is-on': $store.settings.tierlistShowFrameGuest }"
                      class="wiki-switch shrink-0"><span class="wiki-switch-thumb"></span></button>
                  </div>
                  <div class="flex items-center justify-between py-0.5">
                    <span class="text-xs" style="color: var(--wiki-text-muted);">Plantilla / importados</span>
                    <button type="button" role="switch"
                      @click="$store.settings.toggleTierlistShowFrameTemplate()"
                      :aria-checked="$store.settings.tierlistShowFrameTemplate"
                      :class="{ 'is-on': $store.settings.tierlistShowFrameTemplate }"
                      class="wiki-switch shrink-0"><span class="wiki-switch-thumb"></span></button>
                  </div>
                </div>
              </div>

              <!-- Redondeo de esquinas (slider limpio sin fila extra de 4 botones) -->
              <div class="space-y-2 pt-1.5 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.06));">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium" style="color: var(--wiki-text-main);">Redondeo de esquinas</span>
                  <button type="button" @click="$store.settings.toggleTierlistBorderRadiusSync()"
                    class="text-[10.5px] font-mono inline-flex items-center gap-1 hover:underline cursor-pointer"
                    :style="$store.settings.tierlistBorderRadiusSync ? 'color: var(--wiki-accent); font-weight: 700;' : 'color: var(--wiki-text-muted);'"
                    title="Aplicar la misma forma a los 3 tipos de ficha">
                    <i data-lucide="link" class="w-3 h-3"></i>
                    <span x-text="$store.settings.tierlistBorderRadiusSync ? 'Sincronizados' : 'Sincronizar'"></span>
                  </button>
                </div>

                <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[10.5px]"
                  style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <button type="button" @click="activeRadiusCategory = 'registered'"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="activeRadiusCategory === 'registered' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Con ficha</button>
                  <button type="button" @click="activeRadiusCategory = 'guest'"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="activeRadiusCategory === 'guest' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Invitados</button>
                  <button type="button" @click="activeRadiusCategory = 'template'"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="activeRadiusCategory === 'template' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Plantilla</button>
                </div>

                <div class="flex items-center gap-2">
                  <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 0)"
                    class="text-[10px] font-mono opacity-65 hover:opacity-100 cursor-pointer" style="color: var(--wiki-text-muted);"
                    title="Esquinas rectas (0%)">0%</button>
                  <input type="range" min="0" max="50" step="1"
                    :value="$store.settings.getTierlistBorderRadius(activeRadiusCategory)"
                    @input="$store.settings.setTierlistBorderRadius(activeRadiusCategory, $el.value)"
                    class="wiki-range flex-1 cursor-pointer"
                    aria-label="Redondeo de esquinas de fichas" />
                  <span class="font-mono text-[11px] font-semibold w-9 text-right" style="color: var(--wiki-accent);"
                    x-text="$store.settings.getTierlistBorderRadius(activeRadiusCategory) + '%'"></span>
                </div>
              </div>
            </section>

            <!-- PESTAÑA 3: TABLERO Y FILAS -->
            <section x-show="activeAppearanceTab === 'board'" class="space-y-4">

              <!-- Fondo -->
              <button type="button" @click="$store.app.closeTierlistAppearanceStudio(); $store.settings.openModal('environment', 'tierlist')"
                class="w-full px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-xs font-medium transition-colors cursor-pointer hover:bg-white/[0.05]"
                style="background: var(--wiki-bg-elevated, rgba(255,255,255,0.03)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-main);">
                <span class="flex items-center gap-2">
                  <i data-lucide="image" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                  <span>Fondo de Tier List</span>
                </span>
                <i data-lucide="chevron-right" class="w-3.5 h-3.5 opacity-60"></i>
              </button>

              <!-- Opacidad de filas -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="font-medium" style="color: var(--wiki-text-main);">Opacidad de filas</span>
                  <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                    x-text="($store.tierlist.rowOpacity ?? 40) + '%'"></span>
                </div>
                <input type="range" min="0" max="100" step="5" :value="$store.tierlist.rowOpacity ?? 40"
                  @input="$store.tierlist.setRowOpacity($el.value)"
                  class="wiki-range w-full cursor-pointer" aria-label="Opacidad de filas" />
              </div>

              <!-- Ancho de bloque de rango -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium" style="color: var(--wiki-text-main);">Ancho de bloque de rango</span>
                  <div class="flex items-center gap-2">
                    <button type="button" x-show="$store.app.tierLabelWidth"
                      @click="$store.app.resetTierLabelWidth()"
                      class="text-[10px] font-mono underline opacity-75 hover:opacity-100 cursor-pointer"
                      style="color: var(--wiki-text-muted);">Auto</button>
                    <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                      x-text="$store.app.tierLabelWidth ? ($store.app.tierLabelWidth + 'px') : 'Auto'"></span>
                  </div>
                </div>
                <input type="range" min="60" max="240" step="4"
                  :value="$store.app.tierLabelWidth ?? 128"
                  @input="$store.app.setTierLabelWidth($el.value)"
                  class="wiki-range w-full cursor-pointer" aria-label="Ancho de bloque de rango" />
              </div>

              <!-- Alto mínimo de fila -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium" style="color: var(--wiki-text-main);">Alto mínimo de fila</span>
                  <div class="flex items-center gap-2">
                    <button type="button" x-show="$store.app.tierRowMinHeight"
                      @click="$store.app.resetTierRowMinHeight()"
                      class="text-[10px] font-mono underline opacity-75 hover:opacity-100 cursor-pointer"
                      style="color: var(--wiki-text-muted);">Auto</button>
                    <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                      x-text="$store.app.tierRowMinHeight ? ($store.app.tierRowMinHeight + 'px') : 'Auto'"></span>
                  </div>
                </div>
                <input type="range" min="48" max="320" step="4"
                  :value="$store.app.tierRowMinHeight ?? 112"
                  @input="$store.app.setTierRowMinHeight($el.value)"
                  class="wiki-range w-full cursor-pointer" aria-label="Alto mínimo de fila" />
              </div>

              <!-- Ocultar rangos vacíos -->
              <div class="flex items-center justify-between gap-2 py-0.5">
                <span class="font-medium" style="color: var(--wiki-text-main);">Ocultar rangos vacíos</span>
                <button type="button" @click="$store.tierlist.toggleHideEmptyTiers()"
                  class="wiki-switch shrink-0"
                  :class="{ 'is-on': $store.tierlist.hideEmptyTiers }"
                  role="switch" :aria-checked="$store.tierlist.hideEmptyTiers">
                  <span class="wiki-switch-thumb"></span>
                </button>
              </div>

              <!-- Ocultar textos de guía en filas vacías y colapsadas -->
              <div class="flex items-center justify-between gap-2 py-0.5">
                <div class="min-w-0 pr-2">
                  <span class="font-medium block" style="color: var(--wiki-text-main);">Ocultar textos de guía en filas</span>
                  <span class="text-[10.5px] opacity-65 block leading-tight mt-0.5" style="color: var(--wiki-text-muted);">
                    Quita «Arrastra operativos...», «Rango vacío» y «X operativos».
                  </span>
                </div>
                <button type="button"
                  data-toggle-hide-row-guides="true"
                  @click="$store.settings.toggleHideTierlistRowGuides()"
                  class="wiki-switch shrink-0"
                  :class="{ 'is-on': $store.settings.hideTierlistRowGuides }"
                  role="switch" :aria-checked="$store.settings.hideTierlistRowGuides">
                  <span class="wiki-switch-thumb"></span>
                </button>
              </div>

              <!-- Alineación del banco -->
              <div class="flex items-center justify-between gap-3">
                <span class="font-medium" style="color: var(--wiki-text-main);">Alineación del banco</span>
                <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border text-[10.5px] w-44"
                  style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <button type="button" @click="$store.tierlist.setPoolAlignment('left')"
                    class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1"
                    :style="($store.tierlist.poolAlignment || 'left') === 'left' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                    <i data-lucide="align-left" class="w-3 h-3"></i>
                    <span>Izq.</span>
                  </button>
                  <button type="button" @click="$store.tierlist.setPoolAlignment('center')"
                    class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1"
                    :style="$store.tierlist.poolAlignment === 'center' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                    <i data-lucide="align-center" class="w-3 h-3"></i>
                    <span>Centro</span>
                  </button>
                </div>
              </div>
            </section>

            <!-- PESTAÑA 4: HERRAMIENTAS (OPERADORES E INSIGNIAS) -->
            <section x-show="activeAppearanceTab === 'tools' && $store.settings.enableTierlistToolbox" class="space-y-4">
              <div class="flex items-center justify-between gap-3">
                <span class="font-medium" style="color: var(--wiki-text-main);">Operadores en fila</span>
                <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border text-[10.5px] w-48"
                  style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <button type="button" @click="$store.tierlist.setOperatorDisplayMode('symbol')"
                    class="py-1 px-1.5 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="($store.tierlist.operatorDisplayMode || 'symbol') === 'symbol' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Símbolo</button>
                  <button type="button" @click="$store.tierlist.setOperatorDisplayMode('card')"
                    class="py-1 px-1.5 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.operatorDisplayMode === 'card' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Bloque</button>
                </div>
              </div>

              <!-- Estilo visual de insignias -->
              <div class="space-y-1.5 pt-2 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.06));">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium" style="color: var(--wiki-text-main);">Estilo de insignias</span>
                  <span class="font-mono text-[10.5px] font-semibold" style="color: var(--wiki-accent);"
                    x-text="({ minimal: 'Limpio', pill: 'Sello', solid: 'Sólido', framed: 'Marco' })[$store.tierlist.badgeDisplayStyle || 'minimal']"></span>
                </div>
                <div class="grid grid-cols-4 gap-1 p-0.5 rounded-lg border text-[10.5px]"
                  style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <button type="button" @click="$store.tierlist.setBadgeDisplayStyle('minimal')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="($store.tierlist.badgeDisplayStyle || 'minimal') === 'minimal' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Limpio</button>
                  <button type="button" @click="$store.tierlist.setBadgeDisplayStyle('pill')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.badgeDisplayStyle === 'pill' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Sello</button>
                  <button type="button" @click="$store.tierlist.setBadgeDisplayStyle('solid')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.badgeDisplayStyle === 'solid' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Sólido</button>
                  <button type="button" @click="$store.tierlist.setBadgeDisplayStyle('framed')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.badgeDisplayStyle === 'framed' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Marco</button>
                </div>
              </div>

              <!-- Posición de insignias en el avatar -->
              <div class="flex items-center justify-between gap-3">
                <span class="font-medium" style="color: var(--wiki-text-main);">Esquina</span>
                <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[10.5px] w-48"
                  style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <button type="button" @click="$store.tierlist.setBadgePosition('top-left')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="($store.tierlist.badgePosition || 'top-left') === 'top-left' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Sup. izq.</button>
                  <button type="button" @click="$store.tierlist.setBadgePosition('top-right')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.badgePosition === 'top-right' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Sup. der.</button>
                  <button type="button" @click="$store.tierlist.setBadgePosition('bottom-right')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.badgePosition === 'bottom-right' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Inf. der.</button>
                </div>
              </div>

              <!-- Encaje de insignias (Interior / Borde sobresaliente / Exterior) -->
              <div class="flex items-center justify-between gap-3">
                <span class="font-medium" style="color: var(--wiki-text-main);">Encaje</span>
                <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[10.5px] w-48"
                  style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <button type="button" @click="$store.tierlist.setBadgePlacement('inside')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.badgePlacement === 'inside' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Interior</button>
                  <button type="button" @click="$store.tierlist.setBadgePlacement('edge')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="($store.tierlist.badgePlacement || 'edge') === 'edge' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Borde</button>
                  <button type="button" @click="$store.tierlist.setBadgePlacement('outside')"
                    class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                    :style="$store.tierlist.badgePlacement === 'outside' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Exterior</button>
                </div>
              </div>
            </section>

            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
`;
}
