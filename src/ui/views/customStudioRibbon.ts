/**
 * @file src/ui/views/customStudioRibbon.ts
 * Cinta superior contextual estilo Word (Ribbon) para el Estudio de Secciones Personalizadas.
 * - Grupos visuales cómodos con subtítulos inferiores (Fuente, Párrafo, Imagen/Contenedor, Ancho, Bloque)
 * - Tamaño de letra libre en px (input editable + desplegable + A↑/A↓) e Interlineado real
 * - Bloques en formato ícono limpio sin desbordamiento horizontal + ScreenTip propio de la app al hover
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

function renderRibbonBlockTile(): string {
  return `
    <button type="button"
      draggable="false"
      @pointerdown="hideRibbonTip(); startStudioPointerDrag($event, { kind: 'catalog', blockId: blk.id, label: blk.label })"
      @click="hideRibbonTip(); insertFromSidebar(blk.id)"
      @mouseenter="showRibbonTip($el, blk.label, blk.desc, $store.i18n.t('studio.ribbon.tileHint'))"
      @mouseleave="hideRibbonTip()"
      @focus="showRibbonTip($el, blk.label, blk.desc, $store.i18n.t('studio.ribbon.tileHint'))"
      @blur="hideRibbonTip()"
      :aria-label="blk.label"
      class="studio-ribbon-tile">
      <span class="studio-ribbon-tile-icon"
        x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + blk.icon + '&quot; class=&quot;w-5 h-5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
      <span class="studio-ribbon-tile-label" x-text="getRibbonShortLabel(blk)"></span>
    </button>
  `;
}

export function renderStudioWordRibbon(): string {
  const tileHtml = renderRibbonBlockTile();

  return `
      <!-- CINTA SUPERIOR CONTEXTUAL ESTILO WORD (RIBBON) -->
      <nav id="studio-ribbon"
        data-studio-ribbon="true"
        x-show="!$store.characters.studioReadOnly && !$store.characters.studioPreviewMode"
        @dragover.prevent="dragOverIdx = null; dragOverPos = null; dragOverFullRow = false; dragOverCol = null; canvasDropActive = false;"
        @drop.prevent="resetDragState()"
        aria-label="${escapeHtmlAttr(t('studio.ribbon.ariaLabel'))}">

        <!-- Fila 1: Pestañas estilo Word (sin pestañas redundantes) -->
        <div class="studio-ribbon-tabs">
          <div class="studio-ribbon-tab-list" role="tablist">
            <button type="button" role="tab"
              data-ribbon-tab="home"
              :aria-selected="ribbonTab === 'home'"
              @click="ribbonTab = 'home'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'home' && !ribbonCollapsed ? 'is-active' : ''">
              ${t('studio.ribbon.tabs.home')}
            </button>
            <button type="button" role="tab"
              data-ribbon-tab="fields"
              :aria-selected="ribbonTab === 'fields'"
              @click="ribbonTab = 'fields'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'fields' && !ribbonCollapsed ? 'is-active' : ''">
              ${t('studio.ribbon.tabs.fields')}
            </button>
            <button type="button" role="tab"
              data-ribbon-tab="layout"
              :aria-selected="ribbonTab === 'layout'"
              @click="ribbonTab = 'layout'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'layout' && !ribbonCollapsed ? 'is-active' : ''">
              ${t('studio.ribbon.tabs.layout')}
            </button>
            <button type="button" role="tab"
              data-ribbon-tab="media"
              :aria-selected="ribbonTab === 'media'"
              @click="ribbonTab = 'media'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'media' && !ribbonCollapsed ? 'is-active' : ''">
              ${t('studio.ribbon.tabs.media')}
            </button>
            <button type="button" role="tab"
              data-ribbon-tab="rpg"
              :aria-selected="ribbonTab === 'rpg'"
              @click="ribbonTab = 'rpg'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'rpg' && !ribbonCollapsed ? 'is-active' : ''">
              ${t('studio.ribbon.tabs.rpg')}
            </button>
          </div>

          <!-- Estado derecho: destino de inserción, bloque seleccionado y colapsar cinta -->
          <div class="studio-ribbon-status">
            <span x-show="sidebarColTarget !== null" x-cloak
              class="studio-ribbon-pill"
              :style="{ color: accentColor }">
              <span>${t('studio.ribbon.insertInPrefix')} <strong x-text="getSidebarColTargetLabel()"></strong></span>
              <button type="button" @click="sidebarColTarget = null" class="opacity-70 hover:opacity-100 cursor-pointer ml-1" aria-label="${escapeHtmlAttr(t('studio.ribbon.cancelTargetAria'))}">×</button>
            </span>

            <span x-show="sidebarInsertAfter !== null && sidebarColTarget === null" x-cloak
              class="studio-ribbon-pill"
              :style="{ color: accentColor }">
              <span>${t('studio.ribbon.belowBlockPrefix')} #<strong x-text="(sidebarInsertAfter ?? 0) + 1"></strong></span>
              <button type="button" @click="sidebarInsertAfter = null" class="opacity-70 hover:opacity-100 cursor-pointer ml-1" aria-label="${escapeHtmlAttr(t('studio.ribbon.cancelPositionAria'))}">×</button>
            </span>

            <span x-show="selectedField" x-cloak
              data-ribbon-selected-indicator="true"
              class="studio-ribbon-pill">
              <span class="opacity-75" x-text="selectedBlockTypeLabel"></span>
              <button type="button"
                data-ribbon-quick-delete="true"
                @click="hideRibbonTip(); removeSelectedBlock()"
                @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.quickDeleteTitle'), $store.i18n.t('studio.ribbon.quickDeleteDesc'))"
                @mouseleave="hideRibbonTip()"
                class="opacity-70 hover:opacity-100 hover:text-rose-400 cursor-pointer ml-1 inline-flex items-center"
                aria-label="${escapeHtmlAttr(t('studio.ribbon.deleteSelectedAria'))}">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="clearSelectedBlock()" class="opacity-60 hover:opacity-100 cursor-pointer ml-0.5" aria-label="${escapeHtmlAttr(t('studio.ribbon.deselectBlockAria'))}">×</button>
            </span>

            <button type="button"
              @click="ribbonCollapsed = !ribbonCollapsed; hideRibbonTip()"
              @mouseenter="showRibbonTip($el, ribbonCollapsed ? $store.i18n.t('studio.ribbon.expandTitle') : $store.i18n.t('studio.ribbon.collapseTitle'), $store.i18n.t('studio.ribbon.toggleDesc'))"
              @mouseleave="hideRibbonTip()"
              class="studio-ribbon-icon-btn"
              aria-label="${escapeHtmlAttr(t('studio.ribbon.toggleAria'))}">
              <i data-lucide="chevron-up" class="w-4 h-4 transition-transform duration-150"
                :class="ribbonCollapsed ? 'rotate-180' : ''"></i>
            </button>
          </div>
        </div>

        <!-- Fila 2: Cuerpo de la cinta (más cómodo, agrupado al estilo Word) -->
        <div class="studio-ribbon-body" x-show="!ribbonCollapsed" x-cloak>

          <!-- PESTAÑA 1: INICIO (FORMATO + PROPIEDADES CONTEXTUALES DEL BLOQUE SELECCIONADO) -->
          <div x-show="ribbonTab === 'home'" class="studio-ribbon-row">

            <!-- GRUPO 1: FUENTE (Tamaño px libre + A↑/A↓ + N K S ab + Color + H1-H3) -->
            <div class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <!-- Subfila superior: Tamaño numérico tipo Word + A↑ A↓ + H1/H2/H3 -->
                <div class="flex items-center gap-1">
                  <!-- Combo tamaño de letra (input editable + presets desplegables) -->
                  <div class="relative inline-flex items-center studio-ribbon-size-box"
                    @click.outside="ribbonFontSizeOpen = false">
                    <input type="number"
                      min="9" max="72" step="1"
                      data-ribbon-font-size-input="true"
                      :value="getSelectedFontSizePx()"
                      :disabled="!selectedBlockSupportsTypography"
                      @change="setSelectedFontSizePx($event.target.value)"
                      @keydown.enter.prevent="setSelectedFontSizePx($event.target.value); $event.target.blur()"
                      @mouseenter="showRibbonTip($el.parentElement, $store.i18n.t('studio.ribbon.font.sizeTitle'), $store.i18n.t('studio.ribbon.font.sizeDesc'))"
                      @mouseleave="hideRibbonTip()"
                      class="no-multiline studio-ribbon-size-input"
                      aria-label="${escapeHtmlAttr(t('studio.ribbon.font.sizeInputAria'))}" />
                    <button type="button"
                      :disabled="!selectedBlockSupportsTypography"
                      @click.stop="ribbonLineHeightOpen = false; ribbonFontSizeOpen = !ribbonFontSizeOpen; hideRibbonTip()"
                      class="studio-ribbon-size-caret"
                      aria-label="${escapeHtmlAttr(t('studio.ribbon.font.sizeMenuAria'))}">
                      <i data-lucide="chevron-down" class="w-3 h-3"></i>
                    </button>

                    <!-- Desplegable de tamaños (fijo sobre el lienzo sin recortarse) -->
                    <div x-show="ribbonFontSizeOpen" x-cloak
                      data-ribbon-font-size-menu="true"
                      class="studio-ribbon-dropdown left-0 w-20 max-h-56 overflow-y-auto custom-scrollbar">
                      <template x-for="sz in [10, 12, 13, 14, 16, 18, 20, 24, 28, 32, 36, 48]" :key="sz">
                        <button type="button"
                          @click="setSelectedFontSizePx(sz); ribbonFontSizeOpen = false"
                          class="studio-ribbon-dropdown-item font-mono justify-between"
                          :class="Number(getSelectedFontSizePx()) === sz ? 'is-active' : ''">
                          <span x-text="sz"></span>
                          <span class="text-[9.5px] opacity-50">px</span>
                        </button>
                      </template>
                    </div>
                  </div>

                  <button type="button"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="stepSelectedFontSize(2)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.increaseTitle'), $store.i18n.t('studio.ribbon.font.increaseDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1.5 font-semibold text-xs disabled:opacity-35">
                    <span>A</span><span class="text-[9px] -mt-1.5 opacity-80">▲</span>
                  </button>
                  <button type="button"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="stepSelectedFontSize(-2)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.decreaseTitle'), $store.i18n.t('studio.ribbon.font.decreaseDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1.5 font-semibold text-[11px] disabled:opacity-35">
                    <span>A</span><span class="text-[9px] -mt-1 opacity-80">▼</span>
                  </button>

                  <!-- H1 / H2 / H3 rápidos cuando el bloque es Encabezado -->
                  <template x-if="selectedField?.type === 'heading'">
                    <div class="inline-flex items-center gap-0.5 pl-1 ml-0.5 border-l" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                      <button type="button"
                        @click="selectedField.level = 1; selectedField.fontSizePx = null; $store.characters.scheduleAutoSave()"
                        @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.h1Title'), $store.i18n.t('studio.ribbon.font.h1Desc'))"
                        @mouseleave="hideRibbonTip()"
                        class="studio-ribbon-btn !px-1.5 font-mono text-[11px]"
                        :class="(selectedField.level || 1) === 1 ? 'is-active' : ''">H1</button>
                      <button type="button"
                        @click="selectedField.level = 2; selectedField.fontSizePx = null; $store.characters.scheduleAutoSave()"
                        @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.h2Title'), $store.i18n.t('studio.ribbon.font.h2Desc'))"
                        @mouseleave="hideRibbonTip()"
                        class="studio-ribbon-btn !px-1.5 font-mono text-[11px]"
                        :class="selectedField.level === 2 ? 'is-active' : ''">H2</button>
                      <button type="button"
                        @click="selectedField.level = 3; selectedField.fontSizePx = null; $store.characters.scheduleAutoSave()"
                        @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.h3Title'), $store.i18n.t('studio.ribbon.font.h3Desc'))"
                        @mouseleave="hideRibbonTip()"
                        class="studio-ribbon-btn !px-1.5 font-mono text-[11px]"
                        :class="selectedField.level === 3 ? 'is-active' : ''">H3</button>
                    </div>
                  </template>
                </div>

                <!-- Subfila inferior: Negrita, Cursiva, Subrayado, Tachado + Color (estilo visual directo, sin insertar markdown ni HTML crudo) -->
                <div class="flex items-center gap-0.5">
                  <button type="button"
                    data-ribbon-bold-btn="true"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="toggleSelectedTypography('textBold')"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.boldTitle'), $store.i18n.t('studio.ribbon.font.boldDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn font-bold min-w-[28px] justify-center text-xs disabled:opacity-35"
                    :class="selectedField?.textBold ? 'is-active' : ''">${t('studio.ribbon.font.boldGlyph')}</button>
                  <button type="button"
                    data-ribbon-italic-btn="true"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="toggleSelectedTypography('textItalic')"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.italicTitle'), $store.i18n.t('studio.ribbon.font.italicDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn italic font-serif min-w-[28px] justify-center text-xs disabled:opacity-35"
                    :class="selectedField?.textItalic ? 'is-active' : ''">${t('studio.ribbon.font.italicGlyph')}</button>
                  <button type="button"
                    data-ribbon-underline-btn="true"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="toggleSelectedTypography('textUnderline')"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.underlineTitle'), $store.i18n.t('studio.ribbon.font.underlineDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn underline min-w-[28px] justify-center text-xs disabled:opacity-35"
                    :class="selectedField?.textUnderline ? 'is-active' : ''">${t('studio.ribbon.font.underlineGlyph')}</button>
                  <button type="button"
                    data-ribbon-strike-btn="true"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="toggleSelectedTypography('textStrike')"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.strikeTitle'), $store.i18n.t('studio.ribbon.font.strikeDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn line-through min-w-[28px] justify-center text-xs disabled:opacity-35"
                    :class="selectedField?.textStrike ? 'is-active' : ''">${t('studio.ribbon.font.strikeGlyph')}</button>

                  <span class="studio-ribbon-sep"></span>

                  <button type="button"
                    data-studio-heading-color-btn="true"
                    :disabled="!selectedField"
                    @click.stop="hideRibbonTip(); openRibbonColorPicker($el)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.common.color'), getRibbonColorTooltip())"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1.5 inline-flex items-center gap-1 disabled:opacity-35">
                    <span class="font-bold text-xs leading-none" style="color: var(--wiki-text-main);">A</span>
                    <span class="w-3.5 h-3.5 rounded-full border border-white/35 shrink-0"
                      data-protect-circle="true" data-protect-radius="true"
                      :style="{ backgroundColor: getRibbonColorSwatch() }"></span>
                  </button>
                  <button type="button"
                    x-show="hasCustomSelectedColor" x-cloak
                    @click.stop="resetSelectedColor()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.font.resetColorTitle'), $store.i18n.t('studio.ribbon.font.resetColorDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1 text-xs opacity-75 hover:opacity-100">↺</button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">${t('studio.ribbon.font.caption')}</span>
            </div>

            <!-- GRUPO 2: PÁRRAFO (Alineación + Interlineado) -->
            <div x-show="selectedBlockSupportsTypography" class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <!-- Alineación -->
                <div class="flex items-center gap-0.5">
                  <button type="button"
                    @click="selectedField.textAlign = 'left'; $store.characters.scheduleAutoSave()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.paragraph.alignLeftTitle'), $store.i18n.t('studio.ribbon.paragraph.alignLeftDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5"
                    :class="(!selectedField?.textAlign || selectedField?.textAlign === 'left') ? 'is-active' : ''">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="15" y1="12" x2="3" y2="12"/><line x1="17" y1="18" x2="3" y2="18"/></svg>
                  </button>
                  <button type="button"
                    @click="selectedField.textAlign = 'center'; $store.characters.scheduleAutoSave()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.paragraph.alignCenterTitle'), $store.i18n.t('studio.ribbon.paragraph.alignCenterDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5"
                    :class="selectedField?.textAlign === 'center' ? 'is-active' : ''">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="17" y1="12" x2="7" y2="12"/><line x1="19" y1="18" x2="5" y2="18"/></svg>
                  </button>
                  <button type="button"
                    @click="selectedField.textAlign = 'right'; $store.characters.scheduleAutoSave()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.paragraph.alignRightTitle'), $store.i18n.t('studio.ribbon.paragraph.alignRightDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5"
                    :class="selectedField?.textAlign === 'right' ? 'is-active' : ''">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="12" x2="9" y2="12"/><line x1="21" y1="18" x2="7" y2="18"/></svg>
                  </button>
                  <button type="button"
                    x-show="selectedField?.type !== 'heading'"
                    @click="selectedField.textAlign = 'justify'; $store.characters.scheduleAutoSave()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.paragraph.justifyTitle'), $store.i18n.t('studio.ribbon.paragraph.justifyDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5"
                    :class="selectedField?.textAlign === 'justify' ? 'is-active' : ''">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="12" x2="3" y2="12"/><line x1="21" y1="18" x2="3" y2="18"/></svg>
                  </button>
                </div>

                <!-- Interlineado (tipo Word) -->
                <div class="relative inline-flex items-center" @click.outside="ribbonLineHeightOpen = false">
                  <button type="button"
                    data-ribbon-line-height-btn="true"
                    @click.stop="ribbonFontSizeOpen = false; ribbonLineHeightOpen = !ribbonLineHeightOpen; hideRibbonTip()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.paragraph.lineHeightTitle'), $store.i18n.t('studio.ribbon.paragraph.lineHeightDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-1 !px-2 text-[11px] font-mono">
                    <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M3 8l3-3 3 3"/><path d="M6 5v14"/><path d="M3 16l3 3 3-3"/>
                      <line x1="13" y1="6" x2="21" y2="6"/><line x1="13" y1="12" x2="21" y2="12"/><line x1="13" y1="18" x2="21" y2="18"/>
                    </svg>
                    <span x-text="getSelectedLineHeightLabel()"></span>
                    <i data-lucide="chevron-down" class="w-3 h-3 opacity-60"></i>
                  </button>

                  <div x-show="ribbonLineHeightOpen" x-cloak
                    data-ribbon-line-height-menu="true"
                    class="studio-ribbon-dropdown left-0 w-36">
                    <template x-for="lh in [
                      { val: 1.0, lbl: $store.i18n.t('studio.ribbon.paragraph.lhCompact') },
                      { val: 1.15, lbl: $store.i18n.t('studio.ribbon.paragraph.lhTight') },
                      { val: 1.35, lbl: $store.i18n.t('studio.ribbon.paragraph.lhSnug') },
                      { val: 1.5, lbl: $store.i18n.t('studio.ribbon.paragraph.lhNormal') },
                      { val: 1.75, lbl: $store.i18n.t('studio.ribbon.paragraph.lhRelaxed') },
                      { val: 2.0, lbl: $store.i18n.t('studio.ribbon.paragraph.lhDouble') },
                      { val: 2.5, lbl: $store.i18n.t('studio.ribbon.paragraph.lhWide') }
                    ]" :key="lh.val">
                      <button type="button"
                        @click="setSelectedLineHeight(lh.val); ribbonLineHeightOpen = false"
                        class="studio-ribbon-dropdown-item font-mono text-[11px]"
                        :class="Number(selectedField?.lineHeight || 1.5) === lh.val ? 'is-active' : ''"
                        x-text="lh.lbl"></button>
                    </template>
                  </div>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">${t('studio.ribbon.paragraph.caption')}</span>
            </div>

            <!-- GRUPO CONTEXTUAL: IMAGEN -->
            <div x-show="selectedField?.type === 'image'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-1">
                  <button type="button"
                    @click="triggerSelectedImageUpload()"
                    @mouseenter="showRibbonTip($el, selectedField?.value ? $store.i18n.t('studio.ribbon.image.changeTitle') : $store.i18n.t('studio.ribbon.image.uploadTitle'), $store.i18n.t('studio.ribbon.image.uploadDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5" :style="{ color: accentColor }">
                    <i data-lucide="upload" class="w-4 h-4"></i>
                  </button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.reCropCustomFieldImage(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.image.cropTitle'), $store.i18n.t('studio.ribbon.image.cropDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5">
                    <i data-lucide="crop" class="w-4 h-4"></i>
                  </button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.rotateCustomFieldImage(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.image.rotateTitle'), $store.i18n.t('studio.ribbon.image.rotateDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5">
                    <i data-lucide="rotate-cw" class="w-4 h-4"></i>
                  </button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.flipCustomFieldImage(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.image.flipTitle'), $store.i18n.t('studio.ribbon.image.flipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5">
                    <i data-lucide="flip-horizontal" class="w-4 h-4"></i>
                  </button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.toggleCustomFieldImageFit(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.image.fitTitle'), $store.i18n.t('studio.ribbon.image.fitDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-2 text-[11px] font-mono"
                    x-text="(selectedField?.imageFit || 'cover') === 'cover' ? $store.i18n.t('studio.ribbon.image.fitContain') : $store.i18n.t('studio.ribbon.image.fitCover')"></button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.removeCustomFieldImage(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.image.removeTitle'), $store.i18n.t('studio.ribbon.image.removeDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5 hover:!text-rose-400">
                    <i data-lucide="image-off" class="w-4 h-4"></i>
                  </button>
                </div>

                <div class="flex items-center gap-1">
                  <template x-for="ar in $store.characters.getStudioImageAspects()" :key="ar.id">
                    <button type="button"
                      @click="$store.characters.setStudioImageAspect(selectedField, ar.id)"
                      @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.image.aspectTitle', { ratio: ar.label }), $store.i18n.t('studio.ribbon.image.aspectDesc'))"
                      @mouseleave="hideRibbonTip()"
                      class="studio-ribbon-btn !px-1.5 !py-0.5 text-[10.5px] font-mono"
                      :class="(selectedField?.aspectRatio || '16/9') === ar.id ? 'is-active' : ''"
                      x-text="ar.label"></button>
                  </template>
                  <span class="studio-ribbon-sep"></span>
                  <button type="button"
                    data-media-lock-toggle="image"
                    @click="$store.characters.toggleStudioFieldLocked(selectedField)"
                    @mouseenter="showRibbonTip($el, $store.characters.isStudioFieldLocked(selectedField) ? $store.i18n.t('studio.ribbon.image.lockedTitle') : $store.i18n.t('studio.ribbon.image.lockTitle'), $store.i18n.t('studio.ribbon.image.lockDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1.5 !py-0.5 text-[10.5px] font-mono"
                    :class="$store.characters.isStudioFieldLocked(selectedField) ? '!text-amber-300' : ''">
                    <i data-lucide="lock" class="w-3.5 h-3.5"></i>
                    <span x-text="$store.characters.isStudioFieldLocked(selectedField) ? $store.i18n.t('studio.ribbon.image.lockedLabel') : $store.i18n.t('studio.ribbon.image.editableLabel')"></span>
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">${t('studio.ribbon.image.caption')}</span>
            </div>

            <!-- GRUPO CONTEXTUAL: TARJETA / GRUPO -->
            <div x-show="selectedField?.type === 'card'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-1" data-card-style-picker="true">
                  <template x-for="st in [{ id: 'framed', lbl: $store.i18n.t('studio.ribbon.card.styleFramed') }, { id: 'transparent', lbl: $store.i18n.t('studio.ribbon.card.styleTransparent') }, { id: 'section', lbl: $store.i18n.t('studio.ribbon.card.styleSection') }]" :key="st.id">
                    <button type="button"
                      @click="$store.characters.setStudioCardStyle(selectedField, st.id)"
                      @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.card.styleTipTitle', { style: st.lbl }), $store.i18n.t('studio.ribbon.card.styleTipDesc'))"
                      @mouseleave="hideRibbonTip()"
                      class="studio-ribbon-btn !py-0.5 text-[11px]"
                      :class="(selectedField?.cardStyle || 'framed') === st.id ? 'is-active' : ''"
                      x-text="st.lbl"></button>
                  </template>
                  <span class="studio-ribbon-sep"></span>
                  <button type="button"
                    data-card-accent-picker="true"
                    @click.stop="hideRibbonTip(); openStudioColorPicker($el, {
                      channelKey: 'card_' + selectedField.id,
                      label: $store.i18n.t('studio.ribbon.card.pickerColorLabel'),
                      defaultColor: '#C8AA6E',
                      getHex: () => selectedField.cardColor || '',
                      setHex: (c) => $store.characters.setStudioCardColor(selectedField, c)
                    })"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.card.colorTipTitle'), $store.i18n.t('studio.ribbon.card.colorTipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1">
                    <span class="w-4 h-4 rounded-full border border-white/35"
                      data-protect-circle="true" data-protect-radius="true"
                      :style="{ backgroundColor: selectedField?.cardColor || accentColor }"></span>
                  </button>
                </div>

                <div class="flex items-center gap-1">
                  <template x-for="bs in [{ id: 'left', lbl: $store.i18n.t('studio.ribbon.card.barLeft') }, { id: 'top', lbl: $store.i18n.t('studio.ribbon.card.barTop') }, { id: 'none', lbl: $store.i18n.t('studio.ribbon.card.barNone') }]" :key="bs.id">
                    <button type="button"
                      @click="$store.characters.setStudioCardBarSide(selectedField, bs.id)"
                      @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.card.barTipTitle', { side: bs.lbl }), $store.i18n.t('studio.ribbon.card.barTipDesc'))"
                      @mouseleave="hideRibbonTip()"
                      class="studio-ribbon-btn !py-0.5 text-[10.5px]"
                      :class="(selectedField?.cardBarSide || 'left') === bs.id ? 'is-active' : ''"
                      x-text="bs.lbl"></button>
                  </template>
                  <span class="studio-ribbon-sep"></span>
                  <button type="button"
                    @click="$store.characters.toggleStudioCardHeader(selectedField)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.card.headerTipTitle'), $store.i18n.t('studio.ribbon.card.headerTipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[10.5px]"
                    :class="selectedField?.showHeader !== false ? 'is-active' : ''">${t('studio.ribbon.card.headerLabel')}</button>
                  <button type="button"
                    data-card-progress-toggle="true"
                    @click="$store.characters.toggleStudioCardProgress(selectedField)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.card.progressTipTitle'), $store.i18n.t('studio.ribbon.card.progressTipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[10.5px]"
                    :class="selectedField?.showProgress ? 'is-active' : ''">${t('studio.ribbon.card.progressLabel')}</button>
                  <button type="button"
                    data-card-unwrap="true"
                    @click="$store.characters.unwrapStudioContainer(selectedField.id); clearSelectedBlock()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.card.unwrapTipTitle'), $store.i18n.t('studio.ribbon.card.unwrapTipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1">
                    <i data-lucide="ungroup" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">${t('studio.ribbon.card.caption')}</span>
            </div>

            <!-- GRUPO CONTEXTUAL: COLUMNAS -->
            <div x-show="selectedField?.type === 'columns'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-1 font-mono">
                  <template x-if="(selectedField?.columns || []).length === 2">
                    <div class="inline-flex items-center gap-0.5">
                      <button type="button" @click="$store.characters.setColumnsBlockWidths(selectedField.id, [50, 50])"
                        class="studio-ribbon-btn !py-0.5 text-[11px]"
                        :class="Math.round(selectedField.columns[0]?.width) === 50 ? 'is-active' : ''">50/50</button>
                      <button type="button" @click="$store.characters.setColumnsBlockWidths(selectedField.id, [35, 65])"
                        class="studio-ribbon-btn !py-0.5 text-[11px]"
                        :class="Math.round(selectedField.columns[0]?.width) === 35 ? 'is-active' : ''">35/65</button>
                      <button type="button" @click="$store.characters.setColumnsBlockWidths(selectedField.id, [65, 35])"
                        class="studio-ribbon-btn !py-0.5 text-[11px]"
                        :class="Math.round(selectedField.columns[0]?.width) === 65 ? 'is-active' : ''">65/35</button>
                    </div>
                  </template>
                  <template x-if="(selectedField?.columns || []).length === 3">
                    <button type="button" @click="$store.characters.resetColumnsBlockWidths(selectedField.id)"
                      class="studio-ribbon-btn !py-0.5 text-[11px]">${t('studio.ribbon.columns.equalize33')}</button>
                  </template>
                </div>
                <div class="flex items-center gap-1">
                  <button type="button"
                    x-show="(selectedField?.columns || []).length < 3"
                    data-columns-add-col="true"
                    @click="$store.characters.addColumnToColumnsBlock(selectedField.id)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.columns.addTipTitle'), $store.i18n.t('studio.ribbon.columns.addTipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[11px]">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span>${t('studio.ribbon.columns.addLabel')}</span>
                  </button>
                  <button type="button"
                    data-columns-unwrap="true"
                    @click="$store.characters.unwrapColumnsBlock(selectedField.id); clearSelectedBlock()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.columns.unwrapTipTitle'), $store.i18n.t('studio.ribbon.columns.unwrapTipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[11px]">
                    <i data-lucide="ungroup" class="w-3.5 h-3.5"></i>
                    <span>${t('studio.ribbon.columns.unwrapLabel')}</span>
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">${t('studio.ribbon.columns.caption')}</span>
            </div>

            <!-- GRUPO CONTEXTUAL: FASES / SUB-PESTAÑAS -->
            <div x-show="selectedField?.type === 'tabs'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-1" data-studio-tabs-style-toggle="true">
                  <button type="button"
                    @click="$store.characters.setStudioTabsStyle(selectedField, 'underline')"
                    class="studio-ribbon-btn !py-0.5 text-[11px]"
                    :class="(selectedField?.tabsStyle || 'underline') === 'underline' ? 'is-active' : ''">${t('studio.ribbon.tabsGroup.styleLine')}</button>
                  <button type="button"
                    @click="$store.characters.setStudioTabsStyle(selectedField, 'pills')"
                    class="studio-ribbon-btn !py-0.5 text-[11px]"
                    :class="(selectedField?.tabsStyle || 'underline') === 'pills' ? 'is-active' : ''">${t('studio.ribbon.tabsGroup.stylePills')}</button>
                  <button type="button"
                    data-tabs-accent-picker="true"
                    @click.stop="hideRibbonTip(); openStudioColorPicker($el, {
                      channelKey: 'tabs_' + selectedField.id,
                      label: $store.i18n.t('studio.ribbon.tabsGroup.pickerColorLabel'),
                      defaultColor: '#C8AA6E',
                      getHex: () => selectedField.tabsColor || '',
                      setHex: (c) => $store.characters.setStudioTabsColor(selectedField, c)
                    })"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.tabsGroup.colorTipTitle'), $store.i18n.t('studio.ribbon.tabsGroup.colorTipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1">
                    <span class="w-4 h-4 rounded-full border border-white/35"
                      data-protect-circle="true" data-protect-radius="true"
                      :style="{ backgroundColor: selectedField?.tabsColor || accentColor }"></span>
                  </button>
                </div>
                <div class="flex items-center gap-1">
                  <button type="button"
                    @click="$store.characters.addStudioTabPane(selectedField)"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.tabsGroup.addTipTitle'), $store.i18n.t('studio.ribbon.tabsGroup.addTipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[11px]">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span>${t('studio.ribbon.tabsGroup.addLabel')}</span>
                  </button>
                  <button type="button"
                    data-tabs-unwrap="true"
                    @click="$store.characters.unwrapStudioContainer(selectedField.id); clearSelectedBlock()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.tabsGroup.unwrapTipTitle'), $store.i18n.t('studio.ribbon.tabsGroup.unwrapTipDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[11px]">
                    <i data-lucide="ungroup" class="w-3.5 h-3.5"></i>
                    <span>${t('studio.ribbon.tabsGroup.unwrapLabel')}</span>
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">${t('studio.ribbon.tabsGroup.caption')}</span>
            </div>

            <!-- GRUPO CONTEXTUAL: ACORDEÓN -->
            <div x-show="selectedField?.type === 'toggle'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content">
                <button type="button"
                  @click="$store.characters.toggleStudioAccordion(selectedField)"
                  @mouseenter="showRibbonTip($el, selectedField?.collapsed ? $store.i18n.t('studio.ribbon.toggle.expand') : $store.i18n.t('studio.ribbon.toggle.collapse'), $store.i18n.t('studio.ribbon.toggle.toggleDesc'))"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn text-xs">
                  <span x-text="selectedField?.collapsed ? $store.i18n.t('studio.ribbon.toggle.expand') : $store.i18n.t('studio.ribbon.toggle.collapse')"></span>
                </button>
                <button type="button"
                  data-toggle-unwrap="true"
                  @click="$store.characters.unwrapStudioContainer(selectedField.id); clearSelectedBlock()"
                  @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.toggle.unwrapTipTitle'), $store.i18n.t('studio.ribbon.toggle.unwrapTipDesc'))"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !p-1.5">
                  <i data-lucide="ungroup" class="w-4 h-4"></i>
                </button>
              </div>
              <span class="studio-ribbon-group-caption">${t('studio.ribbon.toggle.caption')}</span>
            </div>

            <!-- GRUPO ANCHO / PROPORCIÓN -->
            <div x-show="selectedBlockSupportsWidth" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-0.5">
                  <template x-for="opt in $store.characters.getStudioWidthOptions()" :key="opt.id">
                    <button type="button"
                      @click="setSelectedFieldWidth(opt.id)"
                      @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.width.tipTitle', { label: opt.label }), $store.i18n.t('studio.ribbon.width.tipDesc'))"
                      @mouseleave="hideRibbonTip()"
                      class="studio-ribbon-btn !px-1.5 !py-0.5 font-mono text-[11px]"
                      :class="(selectedField?.width || 'full') === opt.id ? 'is-active' : ''"
                      x-text="opt.label"></button>
                  </template>
                </div>
                <div x-show="selectedBlockMeta?.scope === 'root' && (selectedField?.width || 'full') !== 'full'" class="flex items-center">
                  <button type="button"
                    @click="toggleSelectedBreakAfter()"
                    @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.width.ownRow'), $store.i18n.t('studio.ribbon.width.ownRowDesc'))"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[10.5px]"
                    :class="selectedField?.breakAfter ? 'is-active' : ''">
                    ${t('studio.ribbon.width.ownRow')}
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">${t('studio.ribbon.width.caption')}</span>
            </div>

            <!-- GRUPO ACCIONES DEL BLOQUE (Siempre al final, SIN borde derecho sobrante) -->
            <div x-show="Boolean(selectedField)" x-cloak class="studio-ribbon-group !border-r-0 !pr-0 !mr-0">
              <div class="studio-ribbon-group-content">
                <button type="button"
                  x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar', 'columns', 'toggle', 'card', 'tabs'].includes(selectedField?.type) && !isFieldLabelVisible(selectedField)"
                  data-ribbon-add-label-btn="true"
                  @click="hideRibbonTip(); openEmptyLabelEditor(selectedField)"
                  @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.block.addLabelTipTitle'), $store.i18n.t('studio.ribbon.block.addLabelTipDesc'))"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !px-2 !py-1.5 text-[11px]">
                  <i data-lucide="tag" class="w-3.5 h-3.5"></i>
                  <span>${t('studio.ribbon.block.addLabel')}</span>
                </button>

                <button type="button"
                  x-show="selectedField?.type !== 'image' && !['heading', 'divider', 'spacer', 'columns', 'toggle', 'card', 'tabs'].includes(selectedField?.type)"
                  data-toggle-block-lock="true"
                  @click="$store.characters.toggleStudioFieldLocked(selectedField)"
                  @mouseenter="showRibbonTip($el, $store.characters.isStudioFieldLocked(selectedField) ? $store.i18n.t('studio.ribbon.block.lockedTitle') : $store.i18n.t('studio.ribbon.block.lockTitle'), $store.i18n.t('studio.ribbon.block.lockDesc'))"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !p-2"
                  :class="$store.characters.isStudioFieldLocked(selectedField) ? '!text-amber-300' : ''">
                  <i data-lucide="lock" class="w-4 h-4"></i>
                </button>

                <button type="button"
                  x-show="$store.characters.supportsCharLinksAttachment(selectedField)"
                  data-toggle-charlinks-btn="true"
                  @click="$store.characters.enableFieldCharLinks(selectedField, !selectedField.enableCharLinks)"
                  @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.block.charLinksTitle'), $store.i18n.t('studio.ribbon.block.charLinksDesc'))"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !px-2 !py-1.5 font-mono font-bold text-xs"
                  :class="selectedField?.enableCharLinks ? 'is-active' : ''">@</button>

                <button type="button"
                  @click="duplicateSelectedBlock()"
                  @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.block.duplicateTitle'), $store.i18n.t('studio.ribbon.block.duplicateDesc'))"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !p-2">
                  <i data-lucide="copy" class="w-4 h-4"></i>
                </button>

                <button type="button"
                  @click="hideRibbonTip(); removeSelectedBlock()"
                  @mouseenter="showRibbonTip($el, $store.i18n.t('studio.ribbon.block.deleteTitle'), $store.i18n.t('studio.ribbon.block.deleteDesc'))"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !p-2 hover:!text-rose-400">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
              <span class="studio-ribbon-group-caption">${t('studio.ribbon.block.caption')}</span>
            </div>

            <!-- Pista discreta cuando ningún bloque está seleccionado -->
            <div x-show="!selectedField" class="flex items-center pl-2 text-xs opacity-65" style="color: var(--wiki-text-muted);">
              ${t('studio.ribbon.noSelectionHint')}
            </div>

          </div>

          <!-- PESTAÑA 2: CAMPOS Y DATOS (ÍCONOS COMPACTOS + SCREENTIP PROPIO) -->
          <div x-show="ribbonTab === 'fields'" x-cloak class="studio-ribbon-tiles-row">
            <template x-for="blk in $store.characters.getStudioFieldBlocks()" :key="blk.id">
              ${tileHtml}
            </template>
          </div>

          <!-- PESTAÑA 3: ESTRUCTURA Y TEXTO (ÍCONOS COMPACTOS + SCREENTIP PROPIO) -->
          <div x-show="ribbonTab === 'layout'" x-cloak class="studio-ribbon-tiles-row">
            <template x-for="blk in $store.characters.getStudioLayoutBlocks(isTargetingColumn, isTargetingColumnsCapableContainer)" :key="blk.id">
              ${tileHtml}
            </template>
          </div>

          <!-- PESTAÑA 4: MULTIMEDIA Y ENLACES (ÍCONOS COMPACTOS + SCREENTIP PROPIO) -->
          <div x-show="ribbonTab === 'media'" x-cloak class="studio-ribbon-tiles-row">
            <template x-for="blk in $store.characters.getStudioMediaBlocks()" :key="blk.id">
              ${tileHtml}
            </template>
          </div>

          <!-- PESTAÑA 5: RPG / AVANZADOS (ÍCONOS COMPACTOS + SCREENTIP PROPIO) -->
          <div x-show="ribbonTab === 'rpg'" x-cloak class="studio-ribbon-tiles-row">
            <template x-for="blk in $store.characters.getStudioRpgBlocks()" :key="blk.id">
              ${tileHtml}
            </template>
          </div>

        </div>

        <!-- SCREENTIP FLOTANTE PROPIO DE LA APP (ESTILO WORD, NUNCA RECORTADO) -->
        <div id="studio-ribbon-tooltip"
          data-studio-ribbon-tooltip="true"
          x-show="ribbonTip.open" x-cloak
          class="studio-ribbon-screentip pointer-events-none"
          :style="{ left: ribbonTip.x + 'px', top: ribbonTip.y + 'px' }">
          <div class="studio-ribbon-screentip-title" x-text="ribbonTip.title"></div>
          <div x-show="ribbonTip.desc" class="studio-ribbon-screentip-desc" x-text="ribbonTip.desc"></div>
          <div x-show="ribbonTip.hint" class="studio-ribbon-screentip-hint" x-text="ribbonTip.hint"></div>
        </div>
      </nav>
  `;
}
