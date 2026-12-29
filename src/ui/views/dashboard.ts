/**
 * @file src/ui/views/dashboard.ts
 * Pantalla Principal: Archivo & Hub estilo Fandom Wiki.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

function getDashboardSortOptions(): ReadonlyArray<{ value: string; label: string }> {
  return [
    { value: 'updated', label: t('dashboard.sort.updated') },
    { value: 'name_asc', label: t('dashboard.sort.name_asc') },
    { value: 'name_desc', label: t('dashboard.sort.name_desc') },
    { value: 'created', label: t('dashboard.sort.created') },
  ];
}

function renderDropOverlay(): string {
  return `
  <!-- Drag and drop sutil para importar JSON -->
  <div x-show="isDraggingFiles" x-cloak
    class="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
    <div class="p-8 border-2 border-dashed text-center max-w-md bg-[var(--wiki-bg-canvas)]"
      style="border-color: var(--wiki-accent);">
      <i data-lucide="upload-cloud" class="w-10 h-10 mx-auto mb-2 text-[var(--wiki-accent)]"></i>
      <h3 class="font-display text-lg uppercase font-bold text-white mb-1">${t('dashboard.dropTitle')}</h3>
      <p class="text-xs text-slate-300">${t('dashboard.dropDesc')}</p>
    </div>
  </div>`;
}

function renderCommunityBanner(): string {
  return `
    <!-- 1. CABECERA EDITORIAL DEL PANEL PRINCIPAL (Portada, emblema, lema, cita viva opcional y modo compacto) -->
    <div class="fandom-community-banner group/masthead"
      x-data="{
        customizeOpen: false,
        layoutEditMode: false,
        isDraggingHero: false,
        isScalingHero: false,
        editingTitle: false,
        draftTitle: '',
        editingSubtitle: false,
        draftSubtitle: '',
        startEditTitle() {
          if (this.layoutEditMode) return;
          this.draftTitle = ($store.settings.wikiTitle || '').trim();
          this.editingTitle = true;
          this.$nextTick(() => {
            this.$refs.wikiTitleInput?.focus();
            this.$refs.wikiTitleInput?.select();
          });
        },
        commitEditTitle() {
          if (!this.editingTitle) return;
          this.editingTitle = false;
          $store.settings.setWikiTitle(this.draftTitle);
        },
        cancelEditTitle() {
          this.editingTitle = false;
        },
        startEditSubtitle() {
          if (this.layoutEditMode) return;
          this.draftSubtitle = ($store.settings.wikiSubtitle || '').trim();
          this.editingSubtitle = true;
          this.$nextTick(() => {
            this.$refs.wikiSubtitleInput?.focus();
            this.$refs.wikiSubtitleInput?.select();
          });
        },
        commitEditSubtitle() {
          if (!this.editingSubtitle) return;
          this.editingSubtitle = false;
          $store.settings.setWikiSubtitle(this.draftSubtitle);
        },
        cancelEditSubtitle() {
          this.editingSubtitle = false;
        },
        openLayoutEditor() {
          this.customizeOpen = false;
          this.editingTitle = false;
          this.editingSubtitle = false;
          this.layoutEditMode = true;
          this.$nextTick(() => this.clampHeroPosition(false));
        },
        getHeroStageBounds() {
          const stageEl = this.$refs.heroContentStage;
          const brandEl = this.$refs.heroBrandBlock;
          if (!stageEl || !brandEl) return null;
          const stageWidth = stageEl.clientWidth || 0;
          const stageHeight = stageEl.clientHeight || 0;
          const brandWidth = brandEl.offsetWidth || 0;
          const brandHeight = brandEl.offsetHeight || 0;
          if (!(stageWidth > 0 && stageHeight > 0)) return null;
          return { stageWidth, stageHeight, brandWidth, brandHeight };
        },
        clampHeroPosition(persist = false) {
          if (!$store.settings.isWikiHeroCustomLayout() && !this.layoutEditMode) return;
          const bounds = this.getHeroStageBounds();
          if (!bounds) return;
          $store.settings.clampWikiHeroOffsetToBounds(
            bounds.stageWidth,
            bounds.stageHeight,
            bounds.brandWidth,
            bounds.brandHeight,
            persist
          );
        },
        startHeroDrag(ev) {
          if (!this.layoutEditMode) return;
          ev.preventDefault();
          const startX = ev.clientX;
          const startY = ev.clientY;
          const initOX = Number($store.settings.wikiHeroOffsetX || 0);
          const initOY = Number($store.settings.wikiHeroOffsetY || 0);
          this.isDraggingHero = true;
          const onMove = (m) => {
            const dx = m.clientX - startX;
            const dy = m.clientY - startY;
            const bounds = this.getHeroStageBounds();
            $store.settings.setWikiHeroOffset(initOX + dx, initOY + dy, false, bounds);
          };
          const onUp = () => {
            this.isDraggingHero = false;
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            this.clampHeroPosition(false);
            $store.settings.saveGlobalSettings();
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        },
        startHeroScaleDrag(ev) {
          if (!this.layoutEditMode) return;
          ev.preventDefault();
          ev.stopPropagation();
          const startX = ev.clientX;
          const startY = ev.clientY;
          const initEmblem = Number($store.settings.wikiEmblemSize || 44);
          const initTitle = Number($store.settings.wikiTitleScale || 100);
          this.isScalingHero = true;
          const onMove = (m) => {
            const delta = ((m.clientX - startX) + (m.clientY - startY)) * 0.5;
            const stageH = this.$refs.heroContentStage?.clientHeight || Number($store.settings.wikiHeroHeight || 136);
            const maxEmblemForStage = Math.max(28, Math.min(180, stageH - 20));
            if (!$store.settings.wikiHideEmblem) {
              $store.settings.setWikiEmblemSize(Math.min(maxEmblemForStage, initEmblem + delta * 0.6), false);
            }
            if (!$store.settings.wikiHideTitle) {
              $store.settings.setWikiTitleScale(initTitle + delta * 0.45, false);
            }
            this.$nextTick(() => this.clampHeroPosition(false));
          };
          const onUp = () => {
            this.isScalingHero = false;
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            this.clampHeroPosition(false);
            $store.settings.saveGlobalSettings();
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        },
        _heroResizeObserver: null,
        initHeroBoundsObserver() {
          this.$nextTick(() => this.clampHeroPosition(false));
          if (typeof ResizeObserver !== 'undefined') {
            this._heroResizeObserver?.disconnect?.();
            this._heroResizeObserver = new ResizeObserver(() => {
              this.clampHeroPosition(false);
            });
            if (this.$refs.heroContentStage) this._heroResizeObserver.observe(this.$refs.heroContentStage);
            if (this.$refs.heroBrandBlock) this._heroResizeObserver.observe(this.$refs.heroBrandBlock);
          }
        },
        destroy() {
          this._heroResizeObserver?.disconnect?.();
          this._heroResizeObserver = null;
        }
      }"
      x-init="initHeroBoundsObserver()"
      @resize.window.debounce.80ms="clampHeroPosition(false)"
      :class="{
        'has-cover': Boolean($store.settings.wikiCoverUrl) && !$store.settings.wikiHeaderCollapsed,
        'is-collapsed': $store.settings.wikiHeaderCollapsed,
        'has-accent-bar': $store.settings.wikiShowAccentBar && !$store.settings.wikiHeaderCollapsed,
        'is-layout-editing': layoutEditMode && !$store.settings.wikiHeaderCollapsed,
        'z-40': customizeOpen || layoutEditMode
      }">

      <!-- Inputs ocultos para subir portada (Imagen/GIF) y emblema propio -->
      <input type="file" x-ref="wikiCoverInput" class="hidden"
        accept="image/*,image/gif,.webp,.gif"
        @change="$store.settings.uploadWikiCoverImage($event)" />
      <input type="file" x-ref="wikiEmblemInput" class="hidden"
        accept="image/*,image/gif,.webp,.gif"
        @change="$store.settings.uploadWikiEmblemImage($event)" />

      <!-- Contenedor relativo del bloque superior (permite popover sin recorte mientras el hero recorta portada y marca exactamente en su área) -->
      <div class="relative" x-show="!$store.settings.wikiHeaderCollapsed">
        <div x-ref="heroVisualStage" data-masthead-hero-shell="true" class="fandom-masthead-hero-shell">
          <!-- Capa de Portada + Franja de acento (exactamente del tamaño del escenario visible, sin extenderse tras el subnav) -->
          <div class="fandom-masthead-cover-wrap">
            <div class="fandom-masthead-accent-bar" x-show="$store.settings.wikiShowAccentBar" x-cloak></div>
            <img x-show="Boolean($store.settings.wikiCoverUrl)" x-cloak
              :src="$store.settings.wikiCoverUrl"
              class="fandom-masthead-cover-img"
              :style="($store.settings.wikiCoverCropStyle ? $store.settings.wikiCoverCropStyle + ' ' : '') + \`opacity: \${($store.settings.wikiCoverOpacity ?? 65) / 100};\`"
              alt="" />
            <div class="fandom-masthead-cover-scrim" x-show="Boolean($store.settings.wikiCoverUrl)" x-cloak></div>
          </div>

          <!-- Cuerpo principal de la cabecera -->
          <div x-ref="heroContentStage"
            class="fandom-community-banner-content"
            :class="{
              'is-hero-custom-stage': $store.settings.isWikiHeroCustomLayout() || layoutEditMode
            }"
            :style="(Boolean($store.settings.wikiCoverUrl) || $store.settings.isWikiHeroCustomLayout() || layoutEditMode)
              ? { minHeight: ($store.settings.wikiHeroHeight || 136) + 'px' }
              : {}">

            <!-- Guías centrales geométricas reales (left-1/2, top-1/2) -->
            <div x-show="layoutEditMode" x-cloak class="pointer-events-none absolute inset-0 z-10">
              <div class="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px transition-opacity duration-150"
                :style="{ background: 'var(--wiki-accent)', opacity: ($store.settings.wikiHeroCenteredX || ($store.settings.wikiHeroAlignX === 'center' && Number($store.settings.wikiHeroOffsetX || 0) === 0)) ? 0.78 : 0.18 }"></div>
              <div class="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px transition-opacity duration-150"
                :style="{ background: 'var(--wiki-accent)', opacity: ($store.settings.wikiHeroCenteredY || ($store.settings.wikiHeroAlignY === 'center' && Number($store.settings.wikiHeroOffsetY || 0) === 0)) ? 0.78 : 0.18 }"></div>
            </div>

            <!-- Blasón propio, Título y Lema editable del Proyecto / Universo (posicionamiento acotado a la cabecera) -->
            <div x-ref="heroBrandBlock" class="fandom-community-brand-block"
              @pointerdown="startHeroDrag($event)"
              :class="{
                'is-hero-positioned': $store.settings.isWikiHeroCustomLayout() || layoutEditMode,
                'is-hero-stacked': $store.settings.wikiHeroStack,
                'is-hero-align-center': $store.settings.wikiHeroAlignX === 'center',
                'is-hero-align-right': $store.settings.wikiHeroAlignX === 'right',
                'is-draggable-frame': layoutEditMode,
                'is-dragging': isDraggingHero
              }"
              :style="($store.settings.isWikiHeroCustomLayout() || layoutEditMode) ? $store.settings.getWikiHeroBrandStyle() : {}">
          <button type="button"
            x-show="!$store.settings.wikiHideEmblem"
            @click="if (!layoutEditMode) $refs.wikiEmblemInput.click()"
            class="fandom-community-avatar group/emblem"
            :style="{
              width: ($store.settings.wikiEmblemSize || 44) + 'px',
              height: ($store.settings.wikiEmblemSize || 44) + 'px'
            }"
            :title="layoutEditMode ? $store.i18n.t('dashboard.emblemDragTitle') : $store.i18n.t('dashboard.emblemClickTitle')">
            <img :src="$store.settings.wikiEmblemUrl || $store.settings.activeFavicon || '/favicon.png'" src="/favicon.png"
              :style="$store.settings.wikiEmblemUrl && $store.settings.wikiEmblemCropStyle ? $store.settings.wikiEmblemCropStyle : ''"
              @error="$event.target.src = '/favicon.png'"
              alt="${escapeHtmlAttr(t('dashboard.emblemAlt'))}" />
          </button>

          <div class="fandom-community-meta min-w-0" x-show="!$store.settings.wikiHideTitle">
            <!-- Título editable -->
            <button type="button"
              x-show="!editingTitle"
              data-dashboard-title-trigger="true"
              @click="startEditTitle()"
              class="group/wtitle inline-flex items-center gap-2 text-left bg-transparent border-0 p-0 cursor-text min-w-0 max-w-full"
              :title="layoutEditMode ? $store.i18n.t('dashboard.dragToMove') : $store.i18n.t('dashboard.renameProjectTitle')">
              <h1 class="fandom-community-title truncate"
                :style="{ fontSize: (1.48 * (($store.settings.wikiTitleScale || 100) / 100)).toFixed(3) + 'rem' }"
                x-text="($store.settings.wikiTitle || '').trim() || &quot;Where's my Ficha&quot;">Where's my Ficha</h1>
              <i x-show="!layoutEditMode" data-lucide="pencil" class="w-3.5 h-3.5 shrink-0 opacity-0 group-hover/wtitle:opacity-65 transition-opacity"
                style="color: var(--wiki-text-muted);"></i>
            </button>
            <input type="text"
              x-ref="wikiTitleInput"
              x-show="editingTitle"
              x-cloak
              data-dashboard-title-input="true"
              maxlength="60"
              x-model="draftTitle"
              @keydown.shift.enter.prevent
              @keydown.enter.prevent="commitEditTitle()"
              @keydown.escape.prevent="cancelEditTitle()"
              @blur="commitEditTitle()"
              placeholder="Where's my Ficha"
              class="no-multiline fandom-community-title-input" />

            <!-- Subtítulo / Lema editable -->
            <div class="mt-0.5 min-w-0">
              <button type="button"
                x-show="!editingSubtitle && Boolean(($store.settings.wikiSubtitle || '').trim())"
                x-cloak
                data-dashboard-subtitle-trigger="true"
                @click="startEditSubtitle()"
                class="group/wsub inline-flex items-center gap-1.5 text-left bg-transparent border-0 p-0 cursor-text min-w-0 max-w-full"
                title="${escapeHtmlAttr(t('dashboard.editSubtitleTitle'))}">
                <span class="fandom-community-subtitle truncate"
                  :style="{ fontSize: (0.88 * Math.max(0.85, (($store.settings.wikiTitleScale || 100) / 100))).toFixed(3) + 'rem' }"
                  x-text="($store.settings.wikiSubtitle || '').trim()"></span>
                <i x-show="!layoutEditMode" data-lucide="pencil" class="w-3 h-3 shrink-0 opacity-0 group-hover/wsub:opacity-60 transition-opacity"
                  style="color: var(--wiki-text-muted);"></i>
              </button>
              <button type="button"
                x-show="!layoutEditMode && !editingSubtitle && !($store.settings.wikiSubtitle || '').trim()"
                data-dashboard-subtitle-add="true"
                @click="startEditSubtitle()"
                class="fandom-community-subtitle-ghost"
                title="${escapeHtmlAttr(t('dashboard.addSubtitleTitle'))}">
                ${t('dashboard.addSubtitle')}
              </button>
              <input type="text"
                x-ref="wikiSubtitleInput"
                x-show="editingSubtitle"
                x-cloak
                data-dashboard-subtitle-input="true"
                maxlength="120"
                x-model="draftSubtitle"
                @keydown.shift.enter.prevent
                @keydown.enter.prevent="commitEditSubtitle()"
                @keydown.escape.prevent="cancelEditSubtitle()"
                @blur="commitEditSubtitle()"
                placeholder="${escapeHtmlAttr(t('dashboard.subtitlePlaceholder'))}"
                class="no-multiline fandom-community-subtitle-input" />
            </div>
          </div>

          <!-- Tirador de escala en la esquina del bloque -->
          <div x-show="layoutEditMode" x-cloak
            @pointerdown="startHeroScaleDrag($event)"
            class="fandom-hero-scale-handle"
            title="${escapeHtmlAttr(t('dashboard.scaleHandleTitle'))}"></div>
        </div>

        <!-- Cita viva del archivo (opcional, desactivada por defecto) + Controles discretos + Acción Principal -->
        <div class="fandom-community-actions">
          <button type="button"
            x-data="{
              typedText: '',
              authorName: '',
              authorVisible: false,
              isTyping: false,
              targetCharId: null,
              _lastKey: '',
              _typeTimer: null,
              startTypewriter(entry) {
                if (this._typeTimer) { clearTimeout(this._typeTimer); this._typeTimer = null; }
                if (!entry || !entry.quote) {
                  this.typedText = '';
                  this.authorName = '';
                  this.authorVisible = false;
                  this.isTyping = false;
                  this.targetCharId = null;
                  this._lastKey = '';
                  return;
                }
                const full = '«' + entry.quote + '»';
                const key = (entry.charId || '') + '::' + full;
                if (key === this._lastKey && this.typedText === full) return;
                this._lastKey = key;
                this.targetCharId = entry.charId || null;
                this.authorName = entry.charName || '';
                this.authorVisible = false;
                this.typedText = '';
                this.isTyping = true;
                const stepMs = Math.max(16, Math.min(34, Math.round(1350 / Math.max(full.length, 1))));
                let i = 0;
                const tick = () => {
                  i += 1;
                  this.typedText = full.slice(0, i);
                  if (i < full.length) {
                    this._typeTimer = setTimeout(tick, stepMs);
                  } else {
                    this.isTyping = false;
                    this.authorVisible = true;
                    this._typeTimer = null;
                  }
                };
                this._typeTimer = setTimeout(tick, 40);
              },
              destroy() {
                if (this._typeTimer) { clearTimeout(this._typeTimer); this._typeTimer = null; }
              }
            }"
            x-effect="
              const enabled = Boolean($store.settings.wikiShowLiveQuote);
              const q = enabled ? $store.characters.getLiveArchiveQuote() : null;
              startTypewriter(q);
            "
            x-show="$store.settings.wikiShowLiveQuote && Boolean($store.characters.getLiveArchiveQuote())"
            x-transition:enter="transition ease-out duration-300"
            x-transition:enter-start="opacity-0 translate-y-1"
            x-transition:enter-end="opacity-100 translate-y-0"
            x-transition:leave="transition ease-in duration-200"
            x-transition:leave-start="opacity-100 translate-y-0"
            x-transition:leave-end="opacity-0 -translate-y-1"
            x-cloak
            data-masthead-live-quote="true"
            @click="if (targetCharId) $store.characters.openCharacterSheet(targetCharId)"
            class="fandom-masthead-live-quote"
            title="${escapeHtmlAttr(t('dashboard.openQuoteSheetTitle'))}">
            <span class="fandom-masthead-live-quote-text">
              <span x-text="typedText"></span><span x-show="isTyping" class="inline-block w-[1.5px] h-[0.9em] ml-0.5 align-middle animate-pulse" style="background-color: var(--wiki-accent, #C8AA6E);"></span>
            </span>
            <span class="fandom-masthead-live-quote-author transition-all duration-300"
              :class="authorVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-0.5'"
              x-text="authorName ? ('— ' + authorName) : ''"></span>
          </button>

          <!-- Controles discretos: ocultos mientras está abierta la barra inferior de edición para no duplicar "Listo" -->
          <div class="fandom-masthead-corner-controls"
            x-show="!layoutEditMode"
            :class="customizeOpen ? 'is-pinned' : ''">
            <button type="button"
              data-masthead-layout-trigger="true"
              @click.stop="openLayoutEditor()"
              class="fandom-masthead-micro-btn"
              title="${escapeHtmlAttr(t('dashboard.positionTitle'))}">
              <i data-lucide="move" class="w-3.5 h-3.5"></i>
              <span class="hidden sm:inline">${t('dashboard.position')}</span>
            </button>
            <button type="button"
              data-masthead-customize-trigger="true"
              @click.stop="layoutEditMode = false; customizeOpen = !customizeOpen"
              class="fandom-masthead-micro-btn"
              :class="customizeOpen ? 'is-active' : ''"
              title="${escapeHtmlAttr(t('dashboard.customizeTitle'))}">
              <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i>
              <span class="hidden sm:inline">${t('dashboard.customize')}</span>
            </button>
            <button type="button"
              data-masthead-collapse-trigger="true"
              @click.stop="customizeOpen = false; layoutEditMode = false; $store.settings.toggleWikiHeaderCollapsed()"
              class="fandom-masthead-micro-btn"
              title="${escapeHtmlAttr(t('dashboard.collapseHeaderTitle'))}">
              <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <button type="button" class="souls-btn souls-btn-primary py-2 px-4 text-xs font-semibold shrink-0"
            @click="$store.characters.createNew()" title="${escapeHtmlAttr(t('dashboard.createSheetTitle'))}">
            <i data-lucide="plus" class="w-4 h-4"></i>
            <span>${t('common.createSheet')}</span>
          </button>
        </div>
          </div> <!-- fin heroContentStage -->
        </div> <!-- fin heroVisualStage (overflow-hidden) -->

        <!-- Popover flotante de personalización de cabecera (fuera de overflow-hidden para nunca recortarse) -->
        <div x-show="customizeOpen" x-cloak
          data-masthead-customize-popover="true"
          @click.outside="customizeOpen = false"
          @keydown.escape.window="customizeOpen = false"
          class="fandom-masthead-popover">
          <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--wiki-border)]">
            <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--wiki-text-main)]">
              ${t('dashboard.customizePopoverTitle')}
            </span>
            <button type="button" @click="customizeOpen = false"
              class="wiki-flat-btn p-1 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text-main)]"
              title="${escapeHtmlAttr(t('common.close'))}">
              <i data-lucide="x" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <!-- 1. Portada (Imagen o GIF) -->
          <div class="space-y-2.5 pt-3">
            <span class="block text-[10px] font-semibold uppercase tracking-wider text-[var(--wiki-text-muted)]">
              ${t('dashboard.coverLabel')}
            </span>
            <div class="flex items-center justify-between gap-2 flex-nowrap">
              <button type="button"
                @click="customizeOpen = false; $refs.wikiCoverInput.click()"
                class="wiki-flat-btn inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap text-[var(--wiki-accent)] hover:underline">
                <i data-lucide="image-plus" class="w-3.5 h-3.5 shrink-0"></i>
                <span x-text="$store.settings.wikiCoverUrl ? $store.i18n.t('common.change') : $store.i18n.t('dashboard.uploadCover')">${t('dashboard.uploadCover')}</span>
              </button>
              <button type="button"
                x-show="Boolean($store.settings.wikiCoverUrl)" x-cloak
                data-masthead-crop-cover="true"
                @click="customizeOpen = false; $store.settings.openCropperForWikiCover()"
                class="wiki-flat-btn inline-flex items-center gap-1 text-[11px] whitespace-nowrap text-[var(--wiki-text-main)] hover:text-[var(--wiki-accent)]">
                <i data-lucide="crop" class="w-3.5 h-3.5 shrink-0"></i>
                <span>${t('dashboard.frame')}</span>
              </button>
              <button type="button"
                x-show="Boolean($store.settings.wikiCoverUrl)" x-cloak
                @click="$store.settings.removeWikiCoverImage()"
                class="wiki-flat-btn inline-flex items-center gap-1 text-[11px] whitespace-nowrap text-red-400 hover:text-red-300">
                <i data-lucide="trash-2" class="w-3.5 h-3.5 shrink-0"></i>
                <span>${t('common.remove')}</span>
              </button>
            </div>

            <div x-show="Boolean($store.settings.wikiCoverUrl)" x-cloak class="space-y-1.5 pt-0.5">
              <div class="flex items-center justify-between text-[11px]">
                <span class="text-[var(--wiki-text-muted)]">${t('dashboard.intensity')}</span>
                <span class="font-mono text-[10.5px] font-semibold tabular-nums text-[var(--wiki-accent)]"
                  x-text="\`\${$store.settings.wikiCoverOpacity ?? 65}%\`">65%</span>
              </div>
              <input type="range" min="10" max="100" step="1"
                data-masthead-opacity-range="true"
                :value="$store.settings.wikiCoverOpacity ?? 65"
                @input="$store.settings.setWikiCoverOpacity($event.target.value)"
                @change="$store.settings.saveGlobalSettings()"
                class="wiki-range rounded-full"
                :style="(() => { const p = Math.round((($store.settings.wikiCoverOpacity ?? 65) - 10) / 90 * 100); return \`background: linear-gradient(to right, var(--wiki-accent) 0%, var(--wiki-accent) \${p}%, var(--wiki-border-strong) \${p}%, var(--wiki-border-strong) 100%);\`; })()"
                aria-label="${escapeHtmlAttr(t('dashboard.intensityAria'))}" />
            </div>
          </div>

          <!-- 2. Emblema independiente -->
          <div class="space-y-2.5 pt-3 border-t border-[var(--wiki-border)]">
            <span class="block text-[10px] font-semibold uppercase tracking-wider text-[var(--wiki-text-muted)]">
              ${t('dashboard.emblemLabel')}
            </span>
            <div class="flex items-center justify-between gap-2 flex-nowrap">
              <button type="button"
                @click="customizeOpen = false; $refs.wikiEmblemInput.click()"
                class="wiki-flat-btn inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap text-[var(--wiki-accent)] hover:underline">
                <i data-lucide="upload" class="w-3.5 h-3.5 shrink-0"></i>
                <span x-text="$store.settings.wikiEmblemUrl ? $store.i18n.t('common.change') : $store.i18n.t('dashboard.uploadEmblem')">${t('dashboard.uploadEmblem')}</span>
              </button>
              <button type="button"
                x-show="Boolean($store.settings.wikiEmblemUrl)" x-cloak
                data-masthead-crop-emblem="true"
                @click="customizeOpen = false; $store.settings.openCropperForWikiEmblem()"
                class="wiki-flat-btn inline-flex items-center gap-1 text-[11px] whitespace-nowrap text-[var(--wiki-text-main)] hover:text-[var(--wiki-accent)]">
                <i data-lucide="crop" class="w-3.5 h-3.5 shrink-0"></i>
                <span>${t('dashboard.frame')}</span>
              </button>
              <button type="button"
                x-show="Boolean($store.settings.wikiEmblemUrl)" x-cloak
                @click="$store.settings.removeWikiEmblemImage()"
                class="wiki-flat-btn inline-flex items-center gap-1 text-[11px] whitespace-nowrap text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text-main)]">
                <i data-lucide="rotate-ccw" class="w-3 h-3 shrink-0"></i>
                <span>${t('dashboard.favicon')}</span>
              </button>
            </div>
            <label class="flex items-center justify-between gap-3 cursor-pointer pt-0.5 select-none">
              <span class="text-xs text-[var(--wiki-text-main)]">${t('dashboard.hideEmblem')}</span>
              <button type="button" role="switch"
                :aria-checked="String(Boolean($store.settings.wikiHideEmblem))"
                @click="$store.settings.toggleWikiHideEmblem(); $nextTick(() => clampHeroPosition(true))"
                class="fandom-masthead-switch"
                :class="$store.settings.wikiHideEmblem ? 'is-on' : ''"
                data-protect-radius="true">
                <span class="fandom-masthead-switch-knob" data-protect-circle="true" data-protect-radius="true"></span>
              </button>
            </label>
          </div>

          <!-- 3. Detalles opcionales -->
          <div class="space-y-2.5 pt-3 border-t border-[var(--wiki-border)]">
            <span class="block text-[10px] font-semibold uppercase tracking-wider text-[var(--wiki-text-muted)]">
              ${t('dashboard.visualDetails')}
            </span>
            <label class="flex items-center justify-between gap-3 cursor-pointer select-none">
              <div class="min-w-0">
                <span class="block text-xs text-[var(--wiki-text-main)]">${t('dashboard.liveQuote')}</span>
                <span class="block text-[10px] text-[var(--wiki-text-muted)]">${t('dashboard.liveQuoteHint')}</span>
              </div>
              <button type="button" role="switch"
                data-masthead-toggle-quote="true"
                :aria-checked="String(Boolean($store.settings.wikiShowLiveQuote))"
                @click="$store.settings.toggleWikiShowLiveQuote()"
                class="fandom-masthead-switch shrink-0"
                :class="$store.settings.wikiShowLiveQuote ? 'is-on' : ''"
                data-protect-radius="true">
                <span class="fandom-masthead-switch-knob" data-protect-circle="true" data-protect-radius="true"></span>
              </button>
            </label>

            <label class="flex items-center justify-between gap-3 cursor-pointer select-none">
              <span class="text-xs text-[var(--wiki-text-main)]">${t('dashboard.topAccentBar')}</span>
              <button type="button" role="switch"
                :aria-checked="String(Boolean($store.settings.wikiShowAccentBar))"
                @click="$store.settings.toggleWikiShowAccentBar()"
                class="fandom-masthead-switch shrink-0"
                :class="$store.settings.wikiShowAccentBar ? 'is-on' : ''"
                data-protect-radius="true">
                <span class="fandom-masthead-switch-knob" data-protect-circle="true" data-protect-radius="true"></span>
              </button>
            </label>

            <div class="pt-1.5 border-t border-[var(--wiki-border)] flex items-center justify-between gap-2">
              <button type="button" @click="openLayoutEditor()"
                class="wiki-flat-btn is-primary !px-0 text-[11px]">
                <i data-lucide="move" class="w-3.5 h-3.5"></i>
                <span>${t('dashboard.adjustPositionScale')}</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      <!-- Barra de edición de posición y escala (plana, sin cajas, visible solo al ajustar) -->
      <div x-show="layoutEditMode && !$store.settings.wikiHeaderCollapsed" x-cloak
        data-masthead-layout-bar="true"
        @keydown.escape.window="layoutEditMode = false"
        class="relative z-30 px-5 py-2.5 border-t flex flex-wrap items-center gap-x-5 gap-y-2.5"
        style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border-strong);">

        <!-- Matriz de anclaje 3×3 sin caja -->
        <div class="flex items-center gap-3 shrink-0">
          <div class="grid grid-cols-3 gap-1" title="${escapeHtmlAttr(t('dashboard.anchorGridTitle'))}">
            <template x-for="pt in [
              { x: 'left', y: 'top', tk: 'dashboard.anchors.topLeft' },
              { x: 'center', y: 'top', tk: 'dashboard.anchors.topCenter' },
              { x: 'right', y: 'top', tk: 'dashboard.anchors.topRight' },
              { x: 'left', y: 'center', tk: 'dashboard.anchors.centerLeft' },
              { x: 'center', y: 'center', tk: 'dashboard.anchors.center' },
              { x: 'right', y: 'center', tk: 'dashboard.anchors.centerRight' },
              { x: 'left', y: 'bottom', tk: 'dashboard.anchors.bottomLeft' },
              { x: 'center', y: 'bottom', tk: 'dashboard.anchors.bottomCenter' },
              { x: 'right', y: 'bottom', tk: 'dashboard.anchors.bottomRight' }
            ]" :key="pt.x + '-' + pt.y">
              <button type="button"
                @click="$store.settings.setWikiHeroAnchor(pt.x, pt.y); $nextTick(() => clampHeroPosition(true))"
                :title="$store.i18n.t(pt.tk)"
                class="w-3.5 h-3.5 flex items-center justify-center cursor-pointer transition-transform hover:scale-125">
                <span class="w-2 h-2 rounded-sm transition-colors"
                  :style="($store.settings.wikiHeroAlignX === pt.x && $store.settings.wikiHeroAlignY === pt.y)
                    ? 'background: var(--wiki-accent);'
                    : 'background: var(--wiki-border-strong);'"></span>
              </button>
            </template>
          </div>
          <span class="wiki-flat-divider !h-6"></span>
        </div>

        <!-- Sliders de Escala de Emblema, Escala de Título y Alto de Portada -->
        <div class="flex-1 min-w-[260px] grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="space-y-1">
            <div class="flex justify-between text-[10.5px]">
              <span style="color: var(--wiki-text-muted);">${t('dashboard.sliderEmblem')}</span>
              <span class="font-mono font-semibold" style="color: var(--wiki-accent);" x-text="($store.settings.wikiEmblemSize || 44) + 'px'"></span>
            </div>
            <input type="range" min="28" max="180" step="2"
              :value="$store.settings.wikiEmblemSize || 44"
              @input="$store.settings.setWikiEmblemSize($event.target.value, false); $nextTick(() => clampHeroPosition(false))"
              @change="clampHeroPosition(false); $store.settings.saveGlobalSettings()"
              class="wiki-range" />
          </div>

          <div class="space-y-1">
            <div class="flex justify-between text-[10.5px]">
              <span style="color: var(--wiki-text-muted);">${t('dashboard.sliderTitle')}</span>
              <span class="font-mono font-semibold" style="color: var(--wiki-accent);" x-text="($store.settings.wikiTitleScale || 100) + '%'"></span>
            </div>
            <input type="range" min="70" max="180" step="5"
              :value="$store.settings.wikiTitleScale || 100"
              @input="$store.settings.setWikiTitleScale($event.target.value, false); $nextTick(() => clampHeroPosition(false))"
              @change="clampHeroPosition(false); $store.settings.saveGlobalSettings()"
              class="wiki-range" />
          </div>

          <div class="space-y-1">
            <div class="flex justify-between text-[10.5px]">
              <span style="color: var(--wiki-text-muted);">${t('dashboard.sliderCoverHeight')}</span>
              <span class="font-mono font-semibold" style="color: var(--wiki-accent);" x-text="($store.settings.wikiHeroHeight || 136) + 'px'"></span>
            </div>
            <input type="range" min="104" max="360" step="4"
              :value="$store.settings.wikiHeroHeight || 136"
              @input="$store.settings.setWikiHeroHeight($event.target.value, false); $nextTick(() => clampHeroPosition(false))"
              @change="clampHeroPosition(false); $store.settings.saveGlobalSettings()"
              class="wiki-range" />
          </div>
        </div>

        <!-- Toggles planos + Restablecer + Listo -->
        <div class="flex items-center gap-2 shrink-0 flex-wrap">
          <button type="button" @click="$store.settings.toggleWikiHeroStack(); $nextTick(() => clampHeroPosition(true))"
            class="wiki-flat-tab !py-1 !px-2 text-[11px]"
            :class="{ 'is-active': $store.settings.wikiHeroStack }"
            title="${escapeHtmlAttr(t('dashboard.stackTitle'))}">
            <span x-text="$store.settings.wikiHeroStack ? $store.i18n.t('dashboard.stacked') : $store.i18n.t('dashboard.inline')"></span>
          </button>
          <button type="button" @click="$store.settings.toggleWikiHideTitle(); $nextTick(() => clampHeroPosition(true))"
            class="wiki-flat-tab !py-1 !px-2 text-[11px]"
            :class="{ 'is-active': $store.settings.wikiHideTitle }"
            title="${escapeHtmlAttr(t('dashboard.emblemOnlyTitle'))}">
            <span>${t('dashboard.emblemOnly')}</span>
          </button>
          <span class="wiki-flat-divider"></span>
          <button type="button" @click="$store.settings.resetWikiHeroLayout(); $nextTick(() => clampHeroPosition(true))"
            class="wiki-flat-btn text-[11px]" title="${escapeHtmlAttr(t('dashboard.resetLayoutTitle'))}">
            <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
            <span>${t('common.reset')}</span>
          </button>
          <button type="button" @click="layoutEditMode = false"
            class="wiki-flat-btn is-primary text-xs font-semibold">
            <i data-lucide="check" class="w-3.5 h-3.5"></i>
            <span>${t('common.done')}</span>
          </button>
        </div>
      </div>

      <!-- Sub-navegación estilo Fandom (Pestañas de Categorías y Filtros) -->
      <div class="fandom-community-subnav">
        <div class="fandom-subnav-tabs">
          <button type="button" class="fandom-subnav-tab"
            :class="{ 'is-active': $store.characters.activeFolderId === 'all' && !$store.characters.filterFavorite }"
            @click="$store.characters.filterFavorite = false; $store.characters.setActiveFolder('all')">
            <i data-lucide="layers" class="w-3.5 h-3.5"></i>
            <span>${t('dashboard.allSheets')}</span>
            <span class="opacity-45 text-[11px] font-mono tabular-nums" x-text="$store.characters.list.length"></span>
          </button>

          <button type="button" class="fandom-subnav-tab"
            x-show="$store.characters.list.some(c => c.isFavorite) || $store.characters.filterFavorite"
            x-cloak
            :class="{ 'is-active': $store.characters.filterFavorite }"
            @click="$store.characters.toggleFilterFavorite()">
            <i data-lucide="star" class="w-3.5 h-3.5 text-amber-400"></i>
            <span>${t('dashboard.favorites')}</span>
            <span class="opacity-45 text-[11px] font-mono tabular-nums" x-text="$store.characters.list.filter(c => c.isFavorite).length"></span>
          </button>

          <button type="button" class="fandom-subnav-tab is-folder-tab"
            data-folder-drop-id="unassigned"
            x-show="$store.characters.folders.length > 0 && ($store.characters.unassignedCharCount > 0 || $store.characters.activeFolderId === 'unassigned' || $store.characters.isDraggingAssignedChar())"
            x-cloak
            :class="{
              'is-active': $store.characters.activeFolderId === 'unassigned' && !$store.characters.filterFavorite,
              'is-drop-ready': $store.characters.dragOverFolderId === 'unassigned',
              'is-just-dropped': $store.characters.recentlyUpdatedFolderId === 'unassigned'
            }"
            @click="$store.characters.filterFavorite = false; $store.characters.setActiveFolder('unassigned')"
            @dragover.prevent="$store.characters.handleDragOverFolder($event, 'unassigned')"
            @dragleave="$store.characters.handleDragLeaveFolder($event, 'unassigned')"
            @drop.stop.prevent="$store.characters.handleDropOnFolder($event, 'unassigned')"
            title="${escapeHtmlAttr(t('dashboard.unassignedTitle'))}">
            <i data-lucide="folder" class="w-3.5 h-3.5 opacity-70"></i>
            <span>${t('dashboard.unassigned')}</span>
            <span class="opacity-45 text-[11px] font-mono tabular-nums" x-text="$store.characters.unassignedCharCount"></span>
          </button>

          <!-- Carpetas y Universos Dinámicos (con Logo/Ícono real y Drag-to-Reorder) -->
          <template x-for="folder in $store.characters.folders" :key="folder.id">
            <button type="button" class="fandom-subnav-tab is-folder-tab"
              :data-folder-drop-id="folder.id"
              :data-folder-reorder-id="folder.id"
              draggable="false"
              :style="\`--folder-color: \${folder.color || 'var(--wiki-accent)'};\`"
              :class="{
                'is-active': $store.characters.activeFolderId === folder.id && !$store.characters.filterFavorite,
                'is-drop-ready': $store.characters.dragOverFolderId === folder.id,
                'is-folder-reorder-target': $store.characters.dragOverFolderOrderId === folder.id,
                'is-folder-dragging': $store.characters.draggingFolderId === folder.id,
                'is-just-dropped': $store.characters.recentlyUpdatedFolderId === folder.id
              }"
              @pointerdown="$store.characters.startFolderPointerDrag($event, folder)"
              @click="$store.characters.filterFavorite = false; $store.characters.setActiveFolder(folder.id)"
              @dragstart="$store.characters.startFolderDrag($event, folder.id)"
              @dragend="$store.characters.endFolderDrag()"
              @dragover.prevent="$store.characters.handleDragOverFolder($event, folder.id)"
              @dragleave="$store.characters.handleDragLeaveFolder($event, folder.id)"
              @drop.stop.prevent="$store.characters.handleDropOnFolder($event, folder.id)"
              :title="$store.i18n.t('dashboard.openFolderDragTitle', { name: folder.name })">
              <template x-if="folder.customLogo">
                <span class="w-4 h-4 rounded overflow-hidden inline-flex items-center justify-center shrink-0 border"
                  :style="\`border-color: \${folder.color || 'var(--wiki-accent)'};\`">
                  <img :src="folder.customLogo" class="w-full h-full object-cover"
                    :style="$store.characters.getFolderLogoStyle(folder)" draggable="false" alt="" />
                </span>
              </template>
              <template x-if="!folder.customLogo">
                <span class="w-3.5 h-3.5 inline-flex items-center justify-center shrink-0 pointer-events-none"
                  x-html="$store.characters.renderFolderIconSvg(folder.icon, 'w-3.5 h-3.5', folder.color || 'var(--wiki-accent)')"></span>
              </template>
              <span x-text="folder.name"></span>
              <span class="opacity-45 text-[11px] font-mono tabular-nums" x-text="$store.characters.getFolderCharCount(folder.id)"></span>
            </button>
          </template>

          <!-- Botón Añadir Categoría -->
          <button type="button" class="fandom-subnav-tab text-[var(--wiki-accent)]"
            @click="$store.characters.openCreateFolderModal()" title="${escapeHtmlAttr(t('dashboard.addCategoryTitle'))}">
            <i data-lucide="folder-plus" class="w-3.5 h-3.5"></i>
            <span>${t('dashboard.addCategory')}</span>
          </button>
        </div>

        <!-- Acciones compactas en modo colapsado -->
        <div class="fandom-subnav-compact-actions"
          x-show="$store.settings.wikiHeaderCollapsed" x-cloak>
          <button type="button"
            class="fandom-subnav-compact-btn text-[var(--wiki-accent)] font-semibold"
            @click="$store.characters.createNew()"
            title="${escapeHtmlAttr(t('dashboard.createSheetTitle'))}">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i>
            <span>${t('dashboard.sheetShort')}</span>
          </button>
          <button type="button"
            data-masthead-expand-trigger="true"
            class="fandom-subnav-compact-btn"
            @click="$store.settings.toggleWikiHeaderCollapsed()"
            title="${escapeHtmlAttr(t('dashboard.expandHeaderTitle'))}">
            <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Barra Contextual de Carpeta Activa (FUERA del banner para que su menú desplegable nunca se recorte) -->
    <template x-if="$store.characters.activeFolder && !$store.characters.filterFavorite">
      <div class="relative z-30 -mt-1.5 px-3 py-2 bg-[var(--wiki-bg-elevated)] border border-[var(--wiki-border-strong)] flex flex-wrap items-center justify-between gap-2 text-xs overflow-visible"
        x-data="{ openAddChars: false }">
        <div class="flex items-center gap-2 min-w-0">
          <template x-if="$store.characters.activeFolder.customLogo">
            <span class="w-5 h-5 rounded overflow-hidden inline-flex items-center justify-center shrink-0 border"
              :style="\`border-color: \${$store.characters.activeFolder.color || 'var(--wiki-accent)'};\`">
              <img :src="$store.characters.activeFolder.customLogo" class="w-full h-full object-cover"
                :style="$store.characters.getFolderLogoStyle($store.characters.activeFolder)" alt="" />
            </span>
          </template>
          <template x-if="!$store.characters.activeFolder.customLogo">
            <span class="w-4 h-4 inline-flex items-center justify-center shrink-0"
              x-html="$store.characters.renderFolderIconSvg($store.characters.activeFolder.icon, 'w-4 h-4', $store.characters.activeFolder.color || 'var(--wiki-accent)')"></span>
          </template>
          <span class="font-semibold text-white truncate" x-text="$store.characters.activeFolder.name"></span>
          <span class="text-slate-400 font-mono text-[11px]"
            x-text="$store.i18n.t('dashboard.folderSheetCount', { count: $store.characters.getFolderCharCount($store.characters.activeFolder.id) })"></span>
        </div>

        <div class="flex items-center gap-1.5 flex-wrap relative">
          <div class="relative" @click.outside="openAddChars = false">
            <button type="button" class="souls-btn souls-btn-primary text-[11px] py-1 px-2.5 cursor-pointer flex items-center gap-1"
              @click="openAddChars = !openAddChars"
              title="${escapeHtmlAttr(t('dashboard.addSheetsTitle'))}">
              <i data-lucide="plus" class="w-3 h-3"></i>
              <span>${t('dashboard.addSheets')}</span>
            </button>

            <div x-show="openAddChars" x-cloak
              class="absolute right-0 top-full mt-1.5 w-64 max-h-64 overflow-y-auto p-1.5 bg-[var(--wiki-bg-elevated)] border border-[var(--wiki-border-strong)] z-[60] shadow-2xl space-y-0.5">
              <div class="px-2 py-1 text-[10px] font-mono uppercase text-slate-400 border-b border-white/10"
                x-text="$store.i18n.t('dashboard.addToFolder', { name: $store.characters.activeFolder.name })">
              </div>
              <template x-for="cand in $store.characters.list.filter(c => c.folderId !== $store.characters.activeFolderId)" :key="cand.id">
                <button type="button"
                  @click="$store.characters.moveCharacterToFolder(cand.id, $store.characters.activeFolderId)"
                  class="w-full text-left px-2 py-1.5 hover:bg-white/10 flex items-center justify-between gap-2 text-slate-200 cursor-pointer">
                  <span class="flex items-center gap-2 min-w-0">
                    <template x-if="$store.characters.getCharCardThumbUrl(cand)">
                      <img :src="$store.app.getOptimizedImageUrl($store.characters.getCharCardThumbUrl(cand))"
                        class="w-5 h-5 rounded object-cover shrink-0 border border-white/15" alt="" />
                    </template>
                    <template x-if="!$store.characters.getCharCardThumbUrl(cand)">
                      <span class="w-5 h-5 rounded bg-white/10 flex items-center justify-center text-[10px] font-bold text-slate-300 shrink-0"
                        x-text="(cand.name || '?').slice(0, 1).toUpperCase()"></span>
                    </template>
                    <span class="truncate" x-text="cand.name || cand.basics?.fullName || $store.i18n.t('common.unnamed')"></span>
                  </span>
                  <span class="text-[10px] font-mono text-[var(--wiki-accent)] shrink-0">${t('dashboard.addShort')}</span>
                </button>
              </template>
              <div x-show="$store.characters.list.filter(c => c.folderId !== $store.characters.activeFolderId).length === 0"
                class="px-2 py-2 text-[11px] text-slate-400 italic text-center">
                ${t('dashboard.allInFolder')}
              </div>
            </div>
          </div>

          <button type="button" class="souls-btn text-[11px] py-1 px-2 cursor-pointer flex items-center gap-1"
            @click="$store.characters.openEditFolderModal($store.characters.activeFolder)" title="${escapeHtmlAttr(t('dashboard.editFolderTitle'))}">
            <i data-lucide="pencil" class="w-3 h-3"></i>
            <span>${t('common.edit')}</span>
          </button>

          <button type="button" class="souls-btn text-[11px] py-1 px-2 cursor-pointer !text-rose-400 flex items-center gap-1"
            @click="$store.characters.confirmDeleteFolder($store.characters.activeFolder)" title="${escapeHtmlAttr(t('dashboard.deleteFolderTitle'))}">
            <i data-lucide="trash-2" class="w-3 h-3"></i>
            <span>${t('common.delete')}</span>
          </button>
        </div>
      </div>
    </template>`;
}

function renderSearchAndSortBar(): string {
  const optionsHtml = getDashboardSortOptions()
    .map((opt) => `<option value="${opt.value}">${opt.label}</option>`)
    .join('\n          ');

  return `
    <!-- 2. BARRA DE HERRAMIENTAS UNIFICADA (BÚSQUEDA, COLECCIONES, VISTA Y ORDEN) -->
    <div class="fandom-search-bar-row">
      <div class="fandom-search-field">
        <i data-lucide="search" class="w-4 h-4 fandom-search-icon"></i>
        <input type="text"
          x-model="$store.characters.searchQuery"
          placeholder="${escapeHtmlAttr(t('dashboard.searchPlaceholder'))}"
          aria-label="${escapeHtmlAttr(t('dashboard.searchAria'))}"
          class="fandom-search-input" />
        <button type="button" x-show="$store.characters.searchQuery" @click="$store.characters.searchQuery = ''"
          class="fandom-search-clear" title="${escapeHtmlAttr(t('dashboard.clearSearch'))}">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>

      <!-- Controles de Colecciones, Vista y Orden -->
      <div class="flex flex-wrap items-center gap-2 min-w-0 max-w-full w-full sm:w-auto">
        <!-- Botón discreto para mostrar/ocultar mazo visual de Colecciones -->
        <button
          type="button"
          x-show="!$store.characters.loading && $store.characters.activeFolderId === 'all' && !$store.characters.filterFavorite && $store.characters.folders.length > 0"
          x-cloak
          class="souls-btn text-xs py-1.5 px-2.5 shrink-0"
          :style="$store.characters.showFolderDeck ? 'border-color: var(--wiki-accent); color: var(--wiki-accent); background: var(--wiki-accent-dim);' : ''"
          @click="$store.characters.toggleFolderDeck()"
          :title="$store.characters.showFolderDeck ? $store.i18n.t('dashboard.hideCollectionsTitle') : $store.i18n.t('dashboard.showCollectionsTitle')">
          <i data-lucide="folder" class="w-3.5 h-3.5 shrink-0"></i>
          <span>${t('dashboard.collections')}</span>
          <span class="font-mono text-[10.5px] opacity-60 tabular-nums" x-text="$store.characters.folders.length"></span>
        </button>

        <!-- Selector de Modo de Vista (Cuadrícula vs Panorámica) -->
        <div class="wiki-segmented" role="group" aria-label="${escapeHtmlAttr(t('dashboard.viewModeAria'))}">
          <button
            type="button"
            class="wiki-segmented-btn"
            :class="$store.characters.rosterViewMode !== 'banner' ? 'is-active' : ''"
            @click="$store.characters.setRosterViewMode('grid')"
            title="${escapeHtmlAttr(t('dashboard.viewGridTitle'))}"
          >
            <i data-lucide="layout-grid" class="w-3.5 h-3.5 shrink-0"></i>
            <span>${t('dashboard.viewGrid')}</span>
          </button>
          <button
            type="button"
            class="wiki-segmented-btn"
            :class="$store.characters.rosterViewMode === 'banner' ? 'is-active' : ''"
            @click="$store.characters.setRosterViewMode('banner')"
            title="${escapeHtmlAttr(t('dashboard.viewBannerTitle'))}"
          >
            <i data-lucide="rows-3" class="w-3.5 h-3.5 shrink-0"></i>
            <span>${t('dashboard.viewBanner')}</span>
          </button>
        </div>

        <!-- Selector de Orden en una sola línea -->
        <div class="fandom-sort-field">
          <i data-lucide="arrow-up-down" class="w-3.5 h-3.5 shrink-0 opacity-65" style="color: var(--wiki-text-muted);"></i>
          <select x-model="$store.characters.sortBy" aria-label="${escapeHtmlAttr(t('dashboard.sortAria'))}" class="souls-input text-xs py-1.5 px-2.5 !w-auto">
            ${optionsHtml}
          </select>
        </div>
      </div>
    </div>`;
}

function renderSkeletonAndEmpty(): string {
  return `
      <!-- Esqueleto de Carga (Cuadrícula) -->
      <template x-if="$store.characters.loading && $store.characters.rosterViewMode !== 'banner'">
        <div class="fandom-roster-grid">
          <template x-for="i in 6" :key="\`skel-\${i}\`">
            <div class="fandom-card animate-pulse">
              <div class="fandom-card-thumb bg-white/5"></div>
              <div class="fandom-card-body space-y-2">
                <div class="h-5 w-3/4 bg-white/10"></div>
                <div class="h-3 w-1/2 bg-white/5"></div>
              </div>
            </div>
          </template>
        </div>
      </template>

      <!-- Esqueleto de Carga (Panorámica) -->
      <template x-if="$store.characters.loading && $store.characters.rosterViewMode === 'banner'">
        <div class="fandom-roster-banner-grid">
          <template x-for="i in 4" :key="\`skel-banner-\${i}\`">
            <div class="fandom-card fandom-card-banner animate-pulse">
              <div class="fandom-banner-inner">
                <div class="flex items-center gap-3.5">
                  <div class="w-16 h-16 bg-white/10 shrink-0"></div>
                  <div class="flex-1 space-y-2">
                    <div class="h-5 w-1/2 bg-white/10"></div>
                    <div class="h-3 w-2/3 bg-white/5"></div>
                  </div>
                </div>
                <div class="h-3 w-1/3 bg-white/5"></div>
              </div>
            </div>
          </template>
        </div>
      </template>

      <!-- Estado Vacío -->
      <template x-if="!$store.characters.loading && $store.characters.paginatedList.length === 0">
        <div class="p-12 text-center bg-[var(--wiki-bg-canvas)] border border-[var(--wiki-border-strong)] max-w-lg mx-auto">
          <i data-lucide="book-open" class="w-10 h-10 mx-auto text-slate-500 mb-3"></i>
          <h3 class="font-wiki-serif text-lg text-white mb-1">${t('dashboard.emptyTitle')}</h3>
          <p class="text-xs text-slate-400 mb-4">${t('dashboard.emptyDesc')}</p>
          <div class="flex items-center justify-center gap-2">
            <button type="button" class="souls-btn text-xs py-1.5 px-3"
              @click="$store.characters.clearDashboardFilters(); $store.characters.setActiveFolder('all');">
              ${t('dashboard.viewAllSheets')}
            </button>
            <button type="button" class="souls-btn souls-btn-primary text-xs py-1.5 px-3"
              @click="$store.characters.createNew()">
              ${t('dashboard.createFirstSheet')}
            </button>
          </div>
        </div>
      </template>`;
}

function renderFolderCollectionDeck(): string {
  return `
    <!-- 2B. TARJETAS-MAZO DE COLECCIONES (DESPLEGABLE DESDE LA BARRA PARA EVITAR DUPLICIDAD VISUAL) -->
    <section
      class="folder-deck-section fandom-deck-panel"
      x-show="!$store.characters.loading && $store.characters.showFolderDeck && $store.characters.activeFolderId === 'all' && !$store.characters.filterFavorite && $store.characters.folders.length > 0"
      x-cloak
      aria-label="${escapeHtmlAttr(t('dashboard.collectionsAria'))}">
      <div class="flex items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--wiki-border);">
        <div class="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider" style="color: var(--wiki-text-muted);">
          <i data-lucide="folder" class="w-3.5 h-3.5 text-[var(--wiki-accent)]"></i>
          <span>${t('dashboard.collections')}</span>
          <span class="opacity-50 tabular-nums" x-text="$store.characters.folders.length"></span>
        </div>
        <button type="button"
          class="text-[11px] font-mono flex items-center gap-1 px-2 py-0.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
          style="color: var(--wiki-text-muted);"
          @click="$store.characters.toggleFolderDeck()"
          title="${escapeHtmlAttr(t('dashboard.hideDeckTitle'))}">
          <i data-lucide="chevron-up" class="w-3 h-3"></i>
          <span>${t('common.hide')}</span>
        </button>
      </div>

      <div class="folder-deck-grid pt-2">
        <template x-for="folder in $store.characters.folders" :key="\`deck-\${folder.id}\`">
          <div class="folder-deck-card group"
            :data-folder-drop-id="folder.id"
            draggable="false"
            :style="\`--folder-color: \${folder.color || 'var(--wiki-accent)'};\`"
            :class="{
              'is-drop-ready': $store.characters.dragOverFolderId === folder.id,
              'is-folder-reorder-target': $store.characters.dragOverFolderOrderId === folder.id,
              'is-folder-dragging': $store.characters.draggingFolderId === folder.id,
              'is-just-dropped': $store.characters.recentlyUpdatedFolderId === folder.id
            }"
            @pointerdown="$store.characters.startFolderPointerDrag($event, folder)"
            @click="$store.characters.filterFavorite = false; $store.characters.setActiveFolder(folder.id)"
            @dragstart="$store.characters.startFolderDrag($event, folder.id)"
            @dragend="$store.characters.endFolderDrag()"
            @dragover.prevent="$store.characters.handleDragOverFolder($event, folder.id)"
            @dragleave="$store.characters.handleDragLeaveFolder($event, folder.id)"
            @drop.stop.prevent="$store.characters.handleDropOnFolder($event, folder.id)"
            :title="$store.i18n.t('dashboard.openCollectionTitle', { name: folder.name })">

            <!-- Izquierda: Logo/Ícono + Nombre + Contador + Acciones rápidas -->
            <div class="flex items-center gap-2 min-w-0 flex-1">
              <div class="w-8 h-8 rounded-md overflow-hidden flex items-center justify-center shrink-0 border"
                :style="\`background-color: \${$store.app.hexToRgba(folder.color || '#00F0FF', 0.14)}; border-color: \${$store.app.hexToRgba(folder.color || '#00F0FF', 0.45)};\`">
                <template x-if="folder.customLogo">
                  <img :src="folder.customLogo" class="w-full h-full object-cover"
                    :style="$store.characters.getFolderLogoStyle(folder)" draggable="false" alt="" />
                </template>
                <template x-if="!folder.customLogo">
                  <span class="w-4 h-4 flex items-center justify-center pointer-events-none"
                    x-html="$store.characters.renderFolderIconSvg(folder.icon, 'w-4 h-4', folder.color || 'var(--wiki-accent)')"></span>
                </template>
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <h4 class="text-xs font-semibold text-white truncate leading-tight" x-text="folder.name"></h4>
                </div>
                <div class="flex items-center gap-1.5 mt-0.5">
                  <span class="text-[10.5px] font-mono text-slate-400 leading-none"
                    x-text="$store.i18n.t('dashboard.deckSheetCount', { count: $store.characters.getFolderCharCount(folder.id) })"></span>
                  <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" @click.stop>
                    <button type="button"
                      @click.stop="$store.characters.openEditFolderModal(folder)"
                      class="p-0.5 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                      title="${escapeHtmlAttr(t('dashboard.editFolderTitle'))}">
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                      </svg>
                    </button>
                    <button type="button"
                      @click.stop="$store.characters.confirmDeleteFolder(folder)"
                      class="p-0.5 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      title="${escapeHtmlAttr(t('dashboard.deleteFolderTitle'))}">
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M3 6h18" />
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Derecha: Abanico en miniatura de las fichas dentro de esta colección -->
            <template x-if="$store.characters.getFolderPreviewChars(folder.id, 3).length > 0">
              <div class="folder-deck-fan"
                :data-count="$store.characters.getFolderPreviewChars(folder.id, 3).length">
                <template x-for="(pChar, pIdx) in $store.characters.getFolderPreviewChars(folder.id, 3)" :key="pChar.id">
                  <div class="folder-deck-mini-card" :data-fan="pIdx">
                    <template x-if="$store.characters.getCharCardThumbUrl(pChar)">
                      <img :src="$store.app.getOptimizedImageUrl($store.characters.getCharCardThumbUrl(pChar))"
                        class="w-full h-full object-cover" loading="lazy" draggable="false" alt="" />
                    </template>
                    <template x-if="!$store.characters.getCharCardThumbUrl(pChar)">
                      <div class="w-full h-full flex items-center justify-center text-[11px] font-bold text-slate-300 bg-white/5"
                        x-text="(pChar.name || '?').slice(0, 1).toUpperCase()"></div>
                    </template>
                  </div>
                </template>
              </div>
            </template>

            <template x-if="$store.characters.getFolderPreviewChars(folder.id, 3).length === 0">
              <div class="folder-deck-empty-slot shrink-0" title="${escapeHtmlAttr(t('dashboard.dropSheetHere'))}">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14" /><path d="M12 5v14" />
                </svg>
              </div>
            </template>
          </div>
        </template>
      </div>
    </section>`;
}

function renderBannerCharacterCards(): string {
  return `
      <!-- Vista Panorámica Horizontal 16:5 (Banner Mode) -->
      <div class="fandom-roster-banner-grid" x-show="!$store.characters.loading && $store.characters.paginatedList.length > 0 && $store.characters.rosterViewMode === 'banner'">
        <template x-for="char in $store.characters.paginatedList" :key="\`banner-\${char.id}\`">
          <div class="fandom-card fandom-card-banner group"
            x-data="{ isMenuOpen: false }"
            :data-char-drop-id="char.id"
            draggable="false"
            :class="{
              'has-banner': Boolean(char.basics?.bannerDataUrl || char.visualSettings?.backgroundUrl),
              'is-active-char': char.id === $store.characters.activeId,
              'is-menu-open': isMenuOpen,
              'is-card-dragging': $store.characters.draggingCharId === char.id,
              'is-card-stack-target': $store.characters.dragOverCharId === char.id
            }"
            :style="\`--char-accent: \${$store.characters.getCharAccentColor(char)};\${isMenuOpen ? ' overflow: visible !important; z-index: 40 !important;' : ''}\`"
            @pointerdown="$store.characters.startCharPointerDrag($event, char)"
            @dragstart="$store.characters.startCharDrag($event, char.id)"
            @dragend="$store.characters.endCharDrag()"
            @dragover="$store.characters.handleDragOverChar($event, char.id)"
            @dragleave="$store.characters.handleDragLeaveChar($event, char.id)"
            @drop="$store.characters.handleDropOnChar($event, char.id)"
            @click="$store.characters.openCharacterSheet(char.id)"
            :title="$store.i18n.t('dashboard.openSheetDragTitle', { name: char.name || $store.i18n.t('common.unnamed') })">

            <!-- Overlay táctil al apilar otra ficha encima -->
            <div x-show="$store.characters.dragOverCharId === char.id" x-cloak class="card-stack-drop-overlay">
              <div class="card-stack-drop-pill">
                <svg class="w-4 h-4 text-[var(--wiki-accent)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
                <span x-text="$store.characters.getCharStackDropLabel(char)"></span>
              </div>
            </div>

            <div class="fandom-banner-accent-rail"></div>

            <!-- Fondo Panorámico con Banner del Personaje -->
            <template x-if="char.basics?.bannerDataUrl || char.visualSettings?.backgroundUrl">
              <div class="fandom-banner-bg">
                <img
                  :src="$store.app.getOptimizedImageUrl(char.basics?.bannerDataUrl || char.visualSettings?.backgroundUrl)"
                  class="fandom-banner-bg-img"
                  :style="char.basics?.bannerDataUrl ? (char.basics?.bannerTransform || '') : ''"
                  loading="lazy"
                  decoding="async"
                  alt=""
                />
                <div class="fandom-banner-scrim"></div>
              </div>
            </template>

            <template x-if="!char.basics?.bannerDataUrl && !char.visualSettings?.backgroundUrl">
              <div class="fandom-banner-fallback-tint"></div>
            </template>

            <!-- Botones Flotantes Superiores (aparecen suavemente al pasar el cursor para dejar lucir el arte) -->
            <div class="absolute top-3 right-3 z-30 flex items-center gap-1" @click.stop>
              <button
                type="button"
                @click.stop="$store.characters.toggleFavorite(char.id)"
                class="fandom-card-action-btn wimsf-pop-on-active w-7 h-7 rounded-lg flex items-center justify-center border-0 transition-all cursor-pointer"
                :class="char.isFavorite ? 'opacity-100 is-active-pop' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'"
                :style="char.isFavorite
                  ? { color: 'var(--wiki-accent)' }
                  : {}"
                :title="char.isFavorite ? $store.i18n.t('dashboard.removeFavoriteTitle') : $store.i18n.t('dashboard.markFavoriteTitle')"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" :fill="char.isFavorite ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </button>

              <div class="relative">
                <button
                  type="button"
                  @click.stop="isMenuOpen = !isMenuOpen"
                  class="fandom-card-action-btn w-7 h-7 rounded-lg flex items-center justify-center border-0 cursor-pointer transition-all"
                  :class="isMenuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'"
                  title="${escapeHtmlAttr(t('dashboard.sheetOptionsTitle'))}"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="1.5" />
                    <circle cx="19" cy="12" r="1.5" />
                    <circle cx="5" cy="12" r="1.5" />
                  </svg>
                </button>

                <div
                  x-show="isMenuOpen"
                  x-data="{ folderOpen: false }"
                  x-effect="if (!isMenuOpen) folderOpen = false"
                  @click.outside="isMenuOpen = false"
                  x-transition:leave="transition ease-in duration-100"
                  x-transition:leave-start="opacity-100 translate-y-0 scale-100"
                  x-transition:leave-end="opacity-0 -translate-y-1 scale-[0.97]"
                  x-cloak
                  class="wimsf-cascade-menu absolute right-0 top-full mt-1 w-52 p-1.5 rounded-xl border shadow-2xl z-50 space-y-0.5 text-xs"
                  style="background-color: var(--wiki-bg-elevated); border-color: var(--wiki-border-strong);"
                >
                  <!-- Fila compacta: Favorita + Proteger -->
                  <div class="grid grid-cols-2 gap-1 pb-1 mb-0.5 border-b" style="border-color: var(--wiki-border);">
                    <button
                      type="button"
                      @click.stop="$store.characters.toggleFavorite(char.id); isMenuOpen = false"
                      class="px-2 py-1.5 rounded-lg flex items-center justify-center gap-1.5 hover:bg-white/10 cursor-pointer text-[11px] font-medium transition-colors"
                      :style="char.isFavorite ? { color: 'var(--wiki-accent)', background: 'color-mix(in srgb, var(--wiki-accent) 12%, transparent)' } : { color: 'var(--wiki-text-main)' }"
                      :title="char.isFavorite ? $store.i18n.t('dashboard.removeFavoriteTitle') : $store.i18n.t('dashboard.markFavoriteTitle')"
                    >
                      <svg class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);" viewBox="0 0 24 24" :fill="char.isFavorite ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                      <span>${t('dashboard.favorite')}</span>
                    </button>

                    <button
                      type="button"
                      @click.stop="$store.characters.toggleLocked(char.id); isMenuOpen = false"
                      class="px-2 py-1.5 rounded-lg flex items-center justify-center gap-1.5 hover:bg-white/10 cursor-pointer text-[11px] font-medium transition-colors"
                      :style="char.isLocked ? { color: 'var(--wiki-accent)', background: 'color-mix(in srgb, var(--wiki-accent) 12%, transparent)' } : { color: 'var(--wiki-text-main)' }"
                      :title="char.isLocked ? $store.i18n.t('dashboard.unlockSheetTitle') : $store.i18n.t('dashboard.protectSheetTitle')"
                    >
                      <svg class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      <span x-text="char.isLocked ? $store.i18n.t('dashboard.protected') : $store.i18n.t('dashboard.protect')"></span>
                    </button>
                  </div>

                  <button
                    type="button"
                    @click.stop="$store.characters.duplicate(char.id); isMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                    style="color: var(--wiki-text-main);"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                    </svg>
                    <span>${t('dashboard.duplicateSheet')}</span>
                  </button>

                  <button
                    type="button"
                    @click.stop="$store.characters.openSheetConverterModal(char.id); isMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                    style="color: var(--wiki-text-main);"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="m16 3 4 4-4 4" />
                      <path d="M20 7H4" />
                      <path d="m8 21-4-4 4-4" />
                      <path d="M4 17h16" />
                    </svg>
                    <span x-text="char.sheetType === 'classic' ? $store.i18n.t('dashboard.convertToSheetA') : $store.i18n.t('dashboard.convertToSheetB')"></span>
                  </button>

                  <button
                    type="button"
                    @click.stop="$store.app.openExportModal(char.id); isMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                    style="color: var(--wiki-accent);"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                    <span x-text="char.sheetType === 'classic' ? $store.i18n.t('dashboard.exportDossier') : $store.i18n.t('dashboard.exportImage')"></span>
                  </button>

                  <!-- Submenú desplegable: Mover a Carpeta (evita scroll innecesario) -->
                  <button
                    type="button"
                    @click.stop="folderOpen = !folderOpen"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 hover:bg-white/10 cursor-pointer"
                    style="color: var(--wiki-text-main);"
                  >
                    <span class="flex items-center gap-2 min-w-0">
                      <svg class="w-3.5 h-3.5 shrink-0 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
                      </svg>
                      <span class="truncate">${t('dashboard.saveInFolder')}</span>
                    </span>
                    <svg class="w-3 h-3 shrink-0 opacity-70 transition-transform" :class="folderOpen ? 'rotate-90' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>

                  <div x-show="folderOpen" x-cloak class="pl-2 pr-0.5 py-1 space-y-0.5 max-h-36 overflow-y-auto border-l ml-2" style="border-color: var(--wiki-border);">
                    <template x-for="f in $store.characters.folders" :key="\`bm-\${f.id}\`">
                      <button
                        type="button"
                        @click.stop="$store.characters.moveCharacterToFolder(char.id, f.id); isMenuOpen = false"
                        class="w-full text-left px-2 py-1 rounded-md flex items-center justify-between gap-2 hover:bg-white/10 cursor-pointer"
                        style="color: var(--wiki-text-main);"
                      >
                        <span class="flex items-center gap-2 min-w-0">
                          <span class="w-2 h-2 rounded-full shrink-0" :style="\`background-color: \${f.color || 'var(--wiki-accent)'};\`"></span>
                          <span class="truncate" x-text="f.name"></span>
                        </span>
                        <svg x-show="char.folderId === f.id" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </button>
                    </template>
                    <button
                      x-show="char.folderId"
                      type="button"
                      @click.stop="$store.characters.moveCharacterToFolder(char.id, 'unassigned'); isMenuOpen = false"
                      class="w-full text-left px-2 py-1 rounded-md flex items-center gap-2 hover:bg-white/10 text-slate-300 cursor-pointer"
                    >
                      <span>${t('dashboard.removeFromFolder')}</span>
                    </button>
                    <button
                      type="button"
                      @click.stop="isMenuOpen = false; $store.characters.openCreateFolderForChars([char.id])"
                      class="w-full text-left px-2 py-1 rounded-md flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                      style="color: var(--wiki-accent);"
                    >
                      <span>${t('dashboard.newFolder')}</span>
                    </button>
                  </div>

                  <div class="my-1 border-t" style="border-color: var(--wiki-border);"></div>

                  <button
                    type="button"
                    @click.stop="$store.characters.confirmDelete(char.id); isMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                    <span>${t('dashboard.deleteSheet')}</span>
                  </button>
                </div>
              </div>
            </div>

            <div class="fandom-banner-inner">
              <!-- Cabecera Horizontal: Avatar + Identidad + Etiquetas -->
              <div class="flex items-start gap-3.5 pr-16">
                <div class="relative shrink-0">
                  <div
                    data-avatar-container="true"
                    data-protect-radius="true"
                    class="fandom-banner-avatar"
                    :class="$store.characters.getCardPfpAspect(char) === 'portrait' ? 'w-14 h-[74px]' : 'w-16 h-16'"
                    :style="\`border-color: \${char.isFavorite ? 'var(--wiki-accent)' : $store.characters.getCharAccentColor(char)}; border-radius: \${$store.characters.getAvatarRadiusCss(char)};\`"
                  >
                    <template x-if="char.basics?.useIconForPfp ? Boolean(char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : Boolean(char.basics?.avatarDataUrl || char.basics?.iconDataUrl)">
                      <img
                        :src="$store.app.getOptimizedImageUrl(char.basics?.useIconForPfp ? (char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : (char.basics?.avatarDataUrl || char.basics?.iconDataUrl))"
                        class="w-full h-full object-cover"
                        data-protect-radius="true"
                        :style="\`\${char.basics?.useIconForPfp ? (char.basics?.iconTransform || char.basics?.avatarTransform || '') : (char.basics?.avatarTransform || char.basics?.iconTransform || '')}; border-radius: \${$store.characters.getAvatarRadiusCss(char)};\`"
                        loading="lazy"
                        decoding="async"
                        alt=""
                      />
                    </template>
                    <template x-if="!(char.basics?.useIconForPfp ? Boolean(char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : Boolean(char.basics?.avatarDataUrl || char.basics?.iconDataUrl))">
                      <svg class="w-7 h-7" style="color: var(--wiki-text-dim);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="8" r="5" />
                        <path d="M20 21a8 8 0 0 0-16 0" />
                      </svg>
                    </template>
                  </div>
                  <template x-if="$store.characters.canRenderSteamAvatarFrame(char)">
                    <img :src="char.basics.avatarFrame.url" class="steam-avatar-frame-overlay" loading="lazy" decoding="async" alt="" />
                  </template>
                </div>

                <div class="min-w-0 flex-1 space-y-1">
                  <!-- Nombre firme (sin cajas extra encima del arte) -->
                  <div class="flex items-center gap-2 min-w-0">
                    <h3 class="fandom-card-title !mb-0 truncate" x-text="char.name || $store.i18n.t('common.unnamed')"></h3>
                    <span
                      x-show="char.id === $store.characters.activeId"
                      data-protect-circle="true"
                      data-protect-radius="true"
                      class="w-2 h-2 rounded-full shrink-0"
                      style="background-color: var(--wiki-accent); box-shadow: 0 0 8px var(--wiki-accent);"
                      title="${escapeHtmlAttr(t('dashboard.currentlyOpenTitle'))}"
                    ></span>
                    <span
                      x-show="char.isLocked"
                      class="inline-flex items-center shrink-0 opacity-75"
                      style="color: var(--wiki-accent);"
                      title="${escapeHtmlAttr(t('dashboard.protectedTitle'))}"
                    >
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </span>
                  </div>

                  <!-- Línea tipográfica limpia: Raza · Rol · Apodo -->
                  <p class="fandom-banner-alias text-xs m-0 truncate"
                    x-show="(char.basics?.race && char.basics.race.trim()) || (char.basics?.role && char.basics.role.trim()) || (char.basics?.alias && char.basics.alias.trim() && char.basics.alias.trim().toLowerCase() !== (char.name || '').trim().toLowerCase())"
                    x-text="[
                      char.basics?.race?.trim(),
                      char.basics?.role?.trim(),
                      (char.basics?.alias?.trim() && char.basics.alias.trim().toLowerCase() !== (char.name || '').trim().toLowerCase()) ? ('«' + char.basics.alias.trim() + '»') : ''
                    ].filter(Boolean).join(' · ')"></p>

                  <!-- Metadatos limpios sin cajas pesadas: Carpeta inline + Tier de Poder -->
                  <div class="flex items-center gap-2.5 flex-wrap pt-0.5 text-[11px] font-mono">
                    <template x-if="char.folderId && $store.characters.getFolderById(char.folderId)">
                      <button
                        type="button"
                        @click.stop="$store.characters.filterFavorite = false; $store.characters.setActiveFolder(char.folderId)"
                        class="fandom-folder-inline inline-flex items-center gap-1.5 bg-transparent border-0 p-0 cursor-pointer transition-opacity opacity-85 hover:opacity-100"
                        :title="$store.i18n.t('dashboard.openFolderTitle', { name: $store.characters.getFolderName(char.folderId) })"
                      >
                        <span class="w-2 h-2 rounded-full shrink-0" data-protect-circle="true" data-protect-radius="true"
                          :style="\`background-color: \${$store.characters.getFolderById(char.folderId)?.color || 'var(--wiki-accent)'};\`"></span>
                        <span class="truncate max-w-[150px]" x-text="$store.characters.getFolderName(char.folderId)"></span>
                      </button>
                    </template>
                    <template x-if="!$store.settings.hidePowerScalingTierBadge && char.powerScaling?.tier && char.powerScaling.tier.trim()">
                      <span
                        class="tier-badge font-mono text-[10.5px] opacity-90"
                        style="color: var(--wiki-accent);"
                        x-text="char.powerScaling.tier.trim()"
                      ></span>
                    </template>
                  </div>
                </div>
              </div>

              <!-- Frase Destacada (con rotación) -->
              <template x-if="$store.characters.getFeaturedQuote(char)">
                <div
                  class="fandom-banner-quote"
                  x-data="{
                    currentQuote: $store.characters.getFeaturedQuote(char),
                    init() {
                      this.$watch('$store.characters.quoteRotationIndex', () => {
                        const next = $store.characters.getFeaturedQuote(char);
                        if (next) this.currentQuote = next;
                      });
                    }
                  }"
                >
                  <span class="truncate" x-text="\`“\${currentQuote}”\`" :title="$store.i18n.t('dashboard.quoteTitle', { quote: currentQuote })"></span>
                </div>
              </template>

              <!-- Coincidencia de Búsqueda -->
              <template x-if="$store.characters.searchQuery && $store.characters.getSearchMatch(char, $store.characters.searchQuery).subfieldTag">
                <div class="fandom-banner-meta-pill !max-w-full font-mono" style="color: var(--wiki-link);">
                  <span class="truncate" x-text="$store.i18n.t('dashboard.matchIn', { field: $store.characters.getSearchMatch(char, $store.characters.searchQuery).subfieldTag })"></span>
                </div>
              </template>

              <!-- Pie Panorámico limpio: Fecha discreta, Insignias Steam y tipo de ficha sin cajas -->
              <div class="fandom-banner-footer">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="fandom-banner-date text-[10.5px] font-mono truncate" x-text="$store.characters.formatDate(char.updatedAt)"></span>
                  <template x-if="char.basics?.steamBadges && char.basics.steamBadges.filter(Boolean).length > 0">
                    <div class="flex items-center gap-1 pl-2 border-l border-white/15" @click.stop>
                      <template x-for="(b, bIdx) in char.basics.steamBadges.filter(Boolean).slice(0, 3)" :key="b.id || bIdx">
                        <img :src="b.url" :alt="b.name" :title="b.name" class="w-4 h-4 object-contain" :class="b.isFoil ? 'steam-foil-badge' : ''" loading="lazy" />
                      </template>
                    </div>
                  </template>
                </div>

                <span class="fandom-banner-sheet-tag font-mono text-[10px] uppercase tracking-widest shrink-0"
                  :title="char.sheetType === 'classic' ? $store.i18n.t('dashboard.sheetBTitle') : $store.i18n.t('dashboard.sheetATitle')"
                  x-text="char.sheetType === 'classic' ? $store.i18n.t('common.sheetB') : $store.i18n.t('common.sheetA')"></span>
              </div>
            </div>
          </div>
        </template>
      </div>`;
}

function renderCharacterCard(): string {
  return `
      ${renderBannerCharacterCards()}

      <!-- Cuadrícula de Tarjetas Fandom -->
      <div class="fandom-roster-grid" x-show="!$store.characters.loading && $store.characters.paginatedList.length > 0 && $store.characters.rosterViewMode !== 'banner'">
        <template x-for="char in $store.characters.paginatedList" :key="char.id">
          <div class="fandom-card group"
            x-data="{ isMenuOpen: false }"
            :data-char-drop-id="char.id"
            draggable="false"
            :class="{
              'is-menu-open': isMenuOpen,
              'is-card-dragging': $store.characters.draggingCharId === char.id,
              'is-card-stack-target': $store.characters.dragOverCharId === char.id
            }"
            :style="isMenuOpen ? 'overflow: visible !important; z-index: 40 !important;' : ''"
            @pointerdown="$store.characters.startCharPointerDrag($event, char)"
            @dragstart="$store.characters.startCharDrag($event, char.id)"
            @dragend="$store.characters.endCharDrag()"
            @dragover="$store.characters.handleDragOverChar($event, char.id)"
            @dragleave="$store.characters.handleDragLeaveChar($event, char.id)"
            @drop="$store.characters.handleDropOnChar($event, char.id)"
            @click="$store.characters.openCharacterSheet(char.id)"
            :title="$store.i18n.t('dashboard.openSheetDragTitle', { name: char.name || $store.i18n.t('common.unnamed') })">

            <!-- Overlay táctil al apilar otra ficha encima -->
            <div x-show="$store.characters.dragOverCharId === char.id" x-cloak class="card-stack-drop-overlay">
              <div class="card-stack-drop-pill">
                <svg class="w-4 h-4 text-[var(--wiki-accent)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
                <span x-text="$store.characters.getCharStackDropLabel(char)"></span>
              </div>
            </div>

            <!-- Portada / Báner + Retrato del Personaje -->
            <div class="fandom-card-thumb" :style="isMenuOpen ? 'overflow: visible !important;' : ''">
              <!-- Caso 1: Báner + Imagen/Avatar superpuesta -->
              <template x-if="char.basics?.bannerDataUrl || char.visualSettings?.backgroundUrl">
                <div class="w-full h-full relative overflow-hidden">
                  <img :src="$store.app.getOptimizedImageUrl(char.basics?.bannerDataUrl || char.visualSettings?.backgroundUrl)"
                    :alt="char.name"
                    draggable="false"
                    class="w-full h-full object-cover block"
                    :style="char.basics?.bannerDataUrl ? (char.basics?.bannerTransform || '') : ''"
                    loading="lazy" />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/15 pointer-events-none"></div>

                  <template x-if="char.basics?.useIconForPfp ? Boolean(char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : Boolean(char.basics?.avatarDataUrl || char.basics?.iconDataUrl)">
                    <div class="absolute bottom-2.5 left-2.5 z-10 transition-all"
                      :class="$store.characters.getCardPfpAspect(char) === 'portrait' ? 'w-[72px] h-24' : 'w-16 h-16'">
                      <div class="relative w-full h-full border-2 border-[var(--wiki-accent)] bg-black/75 overflow-hidden"
                        data-protect-radius="true"
                        :style="\`border-radius: \${$store.characters.getAvatarRadiusCss(char)};\`">
                        <img :src="$store.app.getOptimizedImageUrl(char.basics?.useIconForPfp ? (char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : (char.basics?.avatarDataUrl || char.basics?.iconDataUrl))"
                          :alt="char.name"
                          draggable="false"
                          class="w-full h-full object-cover block"
                          :style="char.basics?.useIconForPfp ? (char.basics?.iconTransform || char.basics?.avatarTransform || '') : (char.basics?.avatarTransform || char.basics?.iconTransform || '')"
                          loading="lazy" />
                      </div>
                      <template x-if="$store.characters.canRenderSteamAvatarFrame(char)">
                        <img :src="char.basics.avatarFrame.url" class="steam-avatar-frame-overlay pointer-events-none" alt="" />
                      </template>
                    </div>
                  </template>
                </div>
              </template>

              <!-- Caso 2: Solo Imagen/Retrato o Ícono (sin Báner) -->
              <template x-if="!(char.basics?.bannerDataUrl || char.visualSettings?.backgroundUrl) && (char.basics?.useIconForPfp ? Boolean(char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : Boolean(char.basics?.avatarDataUrl || char.basics?.iconDataUrl))">
                <div class="w-full h-full relative overflow-hidden flex items-center justify-center bg-[var(--wiki-bg-elevated)]">
                  <!-- Fondo ambiental desenfocado -->
                  <img :src="$store.app.getOptimizedImageUrl(char.basics?.useIconForPfp ? (char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : (char.basics?.avatarDataUrl || char.basics?.iconDataUrl))"
                    alt=""
                    aria-hidden="true"
                    draggable="false"
                    class="absolute inset-0 w-full h-full object-cover scale-110 blur-md opacity-25 pointer-events-none"
                    loading="lazy" />
                  <!-- Marco en forma de Retrato (3:4 minimizado) o Ícono (cuadrado 1:1) -->
                  <div class="relative z-10 transition-all"
                    :class="$store.characters.getCardPfpAspect(char) === 'portrait' ? 'w-[138px] h-[184px]' : 'w-24 h-24'">
                    <div class="relative w-full h-full border-2 bg-black/60 overflow-hidden shadow-lg"
                      data-protect-radius="true"
                      :style="\`border-color: \${char.isFavorite ? 'var(--wiki-accent)' : $store.characters.getCharAccentColor(char)}; border-radius: \${$store.characters.getAvatarRadiusCss(char)};\`">
                      <img :src="$store.app.getOptimizedImageUrl(char.basics?.useIconForPfp ? (char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : (char.basics?.avatarDataUrl || char.basics?.iconDataUrl))"
                        :alt="char.name"
                        draggable="false"
                        class="w-full h-full object-cover block"
                        :style="char.basics?.useIconForPfp ? (char.basics?.iconTransform || char.basics?.avatarTransform || '') : (char.basics?.avatarTransform || char.basics?.iconTransform || '')"
                        loading="lazy" />
                    </div>
                    <template x-if="$store.characters.canRenderSteamAvatarFrame(char)">
                      <img :src="char.basics.avatarFrame.url" class="steam-avatar-frame-overlay pointer-events-none" alt="" />
                    </template>
                  </div>
                </div>
              </template>

              <!-- Caso 3: Sin Báner ni Imagen/Avatar/Ícono -->
              <template x-if="!char.basics?.avatarDataUrl && !char.basics?.iconDataUrl && !char.basics?.bannerDataUrl && !char.visualSettings?.backgroundUrl">
                <div class="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-[var(--wiki-bg-elevated)]">
                  <i data-lucide="user" class="w-12 h-12 mb-1 opacity-50"></i>
                  <span class="text-[10px] uppercase font-mono tracking-wider">${t('dashboard.noIllustration')}</span>
                </div>
              </template>

              <!-- Botón Favorito (visible al pasar cursor o si ya es favorita) -->
              <button type="button"
                @click.stop="$store.characters.toggleFavorite(char.id)"
                class="fandom-card-action-btn wimsf-pop-on-active absolute top-2 left-2 z-20 p-1.5 rounded-lg text-xs cursor-pointer transition-all"
                :class="char.isFavorite ? 'opacity-100 is-active-pop' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'"
                :title="char.isFavorite ? $store.i18n.t('header.favorite') : $store.i18n.t('dashboard.markFavoriteTitle')">
                <i data-lucide="star" class="w-3.5 h-3.5"
                  :class="char.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-slate-200 hover:text-amber-300'"></i>
              </button>

              <!-- Menú de Opciones (visible al pasar cursor o cuando está abierto) -->
              <div class="absolute top-2 right-2 z-20" @click.stop>
                <button type="button" @click.stop="isMenuOpen = !isMenuOpen"
                  class="fandom-card-action-btn p-1.5 rounded-lg text-slate-200 hover:text-white cursor-pointer transition-all"
                  :class="isMenuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'"
                  title="${escapeHtmlAttr(t('dashboard.sheetOptionsTitle'))}">
                  <i data-lucide="more-horizontal" class="w-3.5 h-3.5"></i>
                </button>

                <div x-show="isMenuOpen"
                  x-data="{ folderOpen: false }"
                  x-effect="if (!isMenuOpen) folderOpen = false"
                  @click.outside="isMenuOpen = false"
                  x-transition:leave="transition ease-in duration-100"
                  x-transition:leave-start="opacity-100 translate-y-0 scale-100"
                  x-transition:leave-end="opacity-0 -translate-y-1 scale-[0.97]"
                  class="wimsf-cascade-menu absolute right-0 top-full mt-1 w-52 p-1.5 rounded-xl bg-[var(--wiki-bg-elevated)] border border-[var(--wiki-border-strong)] z-30 shadow-2xl text-xs space-y-0.5" x-cloak>
                  <button type="button" @click.stop="$store.characters.duplicate(char.id); isMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/10 flex items-center gap-2 text-slate-200 cursor-pointer">
                    <i data-lucide="copy" class="w-3.5 h-3.5 opacity-80"></i>
                    <span>${t('dashboard.duplicateSheet')}</span>
                  </button>
                  <button type="button" @click.stop="$store.characters.openSheetConverterModal(char.id); isMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/10 flex items-center gap-2 text-slate-200 cursor-pointer">
                    <i data-lucide="arrow-right-left" class="w-3.5 h-3.5 opacity-80"></i>
                    <span x-text="char.sheetType === 'classic' ? $store.i18n.t('dashboard.convertToSheetA') : $store.i18n.t('dashboard.convertToSheetB')"></span>
                  </button>
                  <button type="button" @click.stop="$store.app.openExportModal(char.id); isMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                    style="color: var(--wiki-accent);">
                    <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                    <span x-text="char.sheetType === 'classic' ? $store.i18n.t('dashboard.exportDossier') : $store.i18n.t('dashboard.exportImage')"></span>
                  </button>

                  <!-- Mover a Carpeta (desplegable compacto) -->
                  <button type="button" @click.stop="folderOpen = !folderOpen"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/10 flex items-center justify-between gap-2 text-slate-200 cursor-pointer">
                    <span class="flex items-center gap-2 min-w-0">
                      <i data-lucide="folder" class="w-3.5 h-3.5 opacity-80 shrink-0"></i>
                      <span class="truncate">${t('dashboard.saveInFolder')}</span>
                    </span>
                    <i data-lucide="chevron-right" class="w-3 h-3 opacity-70 transition-transform shrink-0" :class="folderOpen ? 'rotate-90' : ''"></i>
                  </button>

                  <div x-show="folderOpen" x-cloak class="pl-2 pr-0.5 py-1 space-y-0.5 max-h-36 overflow-y-auto border-l border-white/10 ml-2">
                    <template x-for="f in $store.characters.folders" :key="f.id">
                      <button type="button"
                        @click.stop="$store.characters.moveCharacterToFolder(char.id, f.id); isMenuOpen = false"
                        class="w-full text-left px-2 py-1 rounded-md hover:bg-white/10 flex items-center justify-between gap-2 text-slate-200 cursor-pointer">
                        <span class="flex items-center gap-2 min-w-0">
                          <span class="w-2 h-2 rounded-full shrink-0" :style="\`background-color: \${f.color || 'var(--wiki-accent)'};\`"></span>
                          <span class="truncate" x-text="f.name"></span>
                        </span>
                        <i x-show="char.folderId === f.id" data-lucide="check" class="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0"></i>
                      </button>
                    </template>
                    <button x-show="char.folderId" type="button"
                      @click.stop="$store.characters.moveCharacterToFolder(char.id, 'unassigned'); isMenuOpen = false"
                      class="w-full text-left px-2 py-1 rounded-md hover:bg-white/10 text-slate-300 cursor-pointer">
                      <span>${t('dashboard.removeFromFolder')}</span>
                    </button>
                    <button type="button"
                      @click.stop="isMenuOpen = false; $store.characters.openCreateFolderForChars([char.id])"
                      class="w-full text-left px-2 py-1 rounded-md hover:bg-white/10 text-[var(--wiki-accent)] cursor-pointer">
                      <span>${t('dashboard.newFolder')}</span>
                    </button>
                  </div>

                  <button type="button" @click.stop="$store.characters.confirmDelete(char.id); isMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400 flex items-center gap-2 cursor-pointer border-t border-white/10 mt-1 pt-1.5">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    <span>${t('common.delete')}</span>
                  </button>
                </div>
              </div>

              <!-- Badge de Tier o Rol -->
              <div x-show="!$store.settings.hidePowerScalingTierBadge" class="absolute bottom-2 right-2 z-10 flex items-center gap-1">
                <span class="tier-badge text-[9.5px] font-mono uppercase font-bold px-1.5 py-0.5 bg-[var(--wiki-bg-header)]/90 border border-white/20 text-[var(--wiki-accent)]"
                  x-text="char.powerScaling?.tier || char.basics?.role || $store.i18n.t('dashboard.sheetShort')"></span>
              </div>
            </div>

            <!-- Cuerpo del Card -->
            <div class="fandom-card-body">
              <div class="flex items-start gap-2.5">
                <template x-if="!char.basics?.useIconForPfp && char.basics?.iconDataUrl">
                  <div class="relative w-9 h-9 overflow-hidden border border-[var(--wiki-border-strong)] bg-black/40 shrink-0 mt-0.5">
                    <img :src="$store.app.getOptimizedImageUrl(char.basics.iconDataUrl)"
                      :alt="char.name"
                      class="w-full h-full object-cover block"
                      :style="char.basics.iconTransform || ''" />
                  </div>
                </template>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-1.5">
                    <h3 class="fandom-card-title truncate" x-text="char.name || char.basics?.fullName || $store.i18n.t('common.unnamed')"></h3>
                    <span class="text-[9.5px] font-mono uppercase tracking-wider opacity-60 shrink-0"
                      style="color: var(--wiki-text-muted);"
                      x-text="char.sheetType === 'classic' ? $store.i18n.t('common.sheetB') : $store.i18n.t('common.sheetA')"
                      :title="char.sheetType === 'classic' ? $store.i18n.t('dashboard.sheetBShortTitle') : $store.i18n.t('dashboard.sheetAShortTitle')"></span>
                  </div>
                  <p class="fandom-card-subtitle truncate"
                    x-text="char.basics?.nickname ? ('«' + char.basics.nickname + '»') : (char.basics?.race || $store.i18n.t('dashboard.encyclopedicEntry'))"></p>
                </div>
              </div>

              <template x-if="char.basics?.quotes?.[0]">
                <p class="text-[11px] italic text-slate-400 font-serif line-clamp-1 mt-2 border-t border-[var(--wiki-border)] pt-1.5">
                  “<span x-text="char.basics.quotes[0]"></span>”
                </p>
              </template>

              <template x-if="char.folderId && $store.characters.getFolderById(char.folderId)">
                <button type="button"
                  @click.stop="$store.characters.filterFavorite = false; $store.characters.setActiveFolder(char.folderId)"
                  class="mt-2 pt-1.5 border-t border-[var(--wiki-border)] flex items-center gap-1.5 text-[10px] font-mono text-slate-400 hover:text-white transition-colors cursor-pointer w-full text-left"
                  :title="\`Abrir carpeta «\${$store.characters.getFolderName(char.folderId)}»\`">
                  <template x-if="$store.characters.getFolderById(char.folderId)?.customLogo">
                    <span class="w-3.5 h-3.5 rounded overflow-hidden inline-flex items-center justify-center shrink-0">
                      <img :src="$store.characters.getFolderById(char.folderId).customLogo" class="w-full h-full object-cover"
                        :style="$store.characters.getFolderLogoStyle($store.characters.getFolderById(char.folderId))" alt="" />
                    </span>
                  </template>
                  <template x-if="!$store.characters.getFolderById(char.folderId)?.customLogo">
                    <span class="w-2 h-2 rounded-full shrink-0"
                      :style="\`background-color: \${$store.characters.getFolderById(char.folderId)?.color || 'var(--wiki-accent)'};\`"></span>
                  </template>
                  <span class="truncate" x-text="$store.characters.getFolderName(char.folderId)"></span>
                </button>
              </template>
            </div>

          </div>
        </template>
      </div>`;
}

function renderPaginationBar(): string {
  return `
      <!-- 4. BARRA DE PAGINACIÓN LIMPIA -->
      <div x-show="!$store.characters.loading && $store.characters.filteredList.length > $store.characters.itemsPerPage" x-cloak
        class="flex items-center justify-between p-3 mt-6 border border-[var(--wiki-border)] bg-[var(--wiki-bg-canvas)] text-xs text-slate-300">
        <div>
          <span>${t('dashboard.paginationPage')} <strong class="text-white" x-text="$store.characters.currentPage"></strong> ${t('dashboard.paginationOf')} <strong class="text-white" x-text="$store.characters.totalPages"></strong></span>
          <span class="mx-1 text-slate-500">·</span>
          <span><strong class="text-[var(--wiki-accent)]" x-text="$store.characters.filteredList.length"></strong> <span x-text="$store.i18n.t('dashboard.paginationTotal', { count: $store.characters.filteredList.length })"></span></span>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" @click="$store.characters.prevPage()" :disabled="$store.characters.currentPage === 1"
            class="souls-btn text-xs py-1 px-2.5 cursor-pointer"
            :class="{ 'opacity-40 cursor-not-allowed': $store.characters.currentPage === 1 }">
            ${t('dashboard.prevPage')}
          </button>
          <button type="button" @click="$store.characters.nextPage()" :disabled="$store.characters.currentPage === $store.characters.totalPages"
            class="souls-btn text-xs py-1 px-2.5 cursor-pointer"
            :class="{ 'opacity-40 cursor-not-allowed': $store.characters.currentPage === $store.characters.totalPages }">
            ${t('dashboard.nextPage')}
          </button>
        </div>
      </div>`;
}

export function renderDashboardView(): string {
  return `<!-- ==============================================================
     PANTALLA PRINCIPAL: ARCHIVO & HUB ESTILO FANDOM WIKI
     Despejado, editorial, flujo web natural y navegación comunitaria.
     ============================================================== -->
<main id="main-dashboard-view" role="main" aria-label="${escapeHtmlAttr(t('dashboard.mainAria'))}"
  x-data="{ isDraggingFiles: false }"
  @keydown.escape.window="if ($store.app.activeView === 'dashboard' && $store.characters.selectedCount > 0) $store.characters.clearSelection()"
  @dragenter.prevent="if (!$store.characters.draggingCharId && !$store.characters.draggingFolderId && $event.dataTransfer?.types?.includes('Files')) isDraggingFiles = true"
  @dragover.prevent="if (!$store.characters.draggingCharId && !$store.characters.draggingFolderId && $event.dataTransfer?.types?.includes('Files')) isDraggingFiles = true"
  @dragleave.prevent="if ($event.relatedTarget === null || $event.target === $el) isDraggingFiles = false"
  @drop.prevent="isDraggingFiles = false; if (!$store.characters.draggingCharId && !$store.characters.draggingFolderId && $event.dataTransfer?.files?.length) $store.characters.handleJSONDrop($event)"
  class="w-full pb-24 relative"
  :style="($store.settings.dashboardBgMode !== 'pattern') ? 'background-color: transparent;' : 'background-color: var(--wiki-bg-outer);'"
  x-show="$store.app.activeView === 'dashboard'">
  ${renderDropOverlay()}

  <div class="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-4 flex flex-col gap-3.5">
    ${renderCommunityBanner()}
    ${renderSearchAndSortBar()}
    ${renderFolderCollectionDeck()}

    <!-- 3. CUADRÍCULA DE FICHAS ESTILO FANDOM WIKI -->
    <div class="w-full">
      ${renderSkeletonAndEmpty()}
      ${renderCharacterCard()}
      ${renderPaginationBar()}
    </div>

  </div>
</main>`;
}

