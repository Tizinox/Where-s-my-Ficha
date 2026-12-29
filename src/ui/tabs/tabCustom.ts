/**
 * @file src/ui/tabs/tabCustom.ts
 * Vista limpia de una sección personalizada dentro de Ficha B.
 * Cada Tarjeta de grupo (card) se renderiza como su propia `.form-card` independiente
 * separada por el fondo de la ficha, con paridad visual 100% con las secciones del sistema.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';
import { renderStudioBlockTemplates } from '@ui/views/customStudioBlocks';

function renderSheetFieldLabelHtml(): string {
  return `
    <div x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type) && (field?.label || '').trim().length > 0"
      class="flex items-center justify-between gap-2">
      <label class="block text-xs font-semibold tracking-wide truncate"
        style="color: var(--wiki-text-main, #f1f5f9);"
        x-text="field?.label"></label>
      <span x-show="$store.characters.isStudioFieldLocked(field)" x-cloak
        data-sheet-field-lock-badge="true"
        class="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300/80 shrink-0 select-none"
        title="${escapeHtmlAttr(t('tabsCombat.custom.fieldLockedTitle'))}">
        <i data-lucide="lock" class="w-2.5 h-2.5"></i>
      </span>
    </div>
    <span x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type) && !(field?.label || '').trim() && $store.characters.isStudioFieldLocked(field)" x-cloak
      data-sheet-field-lock-badge="true"
      class="absolute top-2 right-2 z-20 inline-flex items-center justify-center w-5 h-5 rounded-md bg-black/55 backdrop-blur-[2px] text-amber-300/85 pointer-events-none select-none"
      title="${escapeHtmlAttr(t('tabsCombat.custom.fieldLockedTitle'))}">
      <i data-lucide="lock" class="w-2.5 h-2.5"></i>
    </span>
  `;
}

function renderSheetCardSectionHtml(tabExpr = 'currentTabObj', imgDragVar = 'isDraggingCustomImg'): string {
  const fieldLabelHtml = renderSheetFieldLabelHtml();
  return `
    <section data-sheet-card-block="true"
      class="space-y-3 transition-colors"
      :class="[
        (field.cardStyle || 'framed') === 'transparent'
          ? 'py-1'
          : 'form-card !p-4 sm:!p-5',
        (field.cardStyle || 'framed') === 'transparent' && (field.cardBarSide || 'left') === 'left'
          ? 'border-l-[3px] pl-4'
          : ((field.cardStyle || 'framed') === 'transparent' && (field.cardBarSide || 'left') === 'top' ? 'border-t-[3px] pt-3' : '')
      ]"
      :style="(() => {
        const col = field.cardColor || ${tabExpr}.accentColor || 'var(--wiki-accent, #C8AA6E)';
        const st = field.cardStyle || 'framed';
        const side = field.cardBarSide || 'left';
        let css = '';
        if (st === 'transparent') {
          css += 'background: transparent; border-color: transparent;';
        } else if (st === 'section') {
          css += 'background: color-mix(in srgb, ' + col + ' 4%, var(--bg-panel, #181a22));';
        }
        if (side === 'left') css += ' border-left: 3px solid ' + col + ';';
        else if (side === 'top') css += ' border-top: 3px solid ' + col + ';';
        return css;
      })()">
      <header x-show="field.showHeader !== false && ((field.label || '').trim().length > 0 || (field.cardSubtitle || '').trim().length > 0 || field.showProgress)"
        class="flex items-start justify-between gap-3 pb-2.5 border-b"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
        <div class="flex items-start gap-3 min-w-0 flex-1">
          <template x-if="field.cardCustomIconUrl">
            <img :src="field.cardCustomIconUrl" alt="" class="w-5 h-5 rounded object-contain shrink-0 mt-0.5" />
          </template>
          <template x-if="!field.cardCustomIconUrl && (field.cardIcon || 'box') !== 'none'">
            <span class="w-5 h-5 flex items-center justify-center shrink-0 mt-0.5"
              :style="{ color: field.cardColor || ${tabExpr}.accentColor || 'var(--wiki-accent, #C8AA6E)' }"
              x-effect="(() => { const ic = field.cardIcon || 'box'; $el.innerHTML = '<i data-lucide=&quot;' + ic + '&quot; class=&quot;w-5 h-5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
          </template>
          <div class="min-w-0 flex-1">
            <h4 x-show="(field.label || '').trim().length > 0"
              data-studio-custom-color="true"
              class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
              :style="{ color: field.cardColor || ${tabExpr}.accentColor || 'var(--wiki-accent, #C8AA6E)', fontFamily: 'var(--font-wiki-heading, inherit)' }"
              x-html="$store.characters.formatStudioRichText(field.label)"></h4>
            <p x-show="(field.cardSubtitle || '').trim().length > 0"
              class="text-xs m-0 mt-0.5 opacity-75"
              style="color: var(--wiki-text-muted, #94a3b8);"
              x-text="field.cardSubtitle"></p>
          </div>
        </div>
        <span x-show="field.showProgress" x-cloak
          data-sheet-card-progress="true"
          class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
          style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);"
          :title="(() => { const p = $store.characters.getStudioCardProgress(field); return $store.i18n.t('tabsCombat.custom.cardProgressTitle', { filled: p.filled, total: p.total, percent: p.percent }); })()">
          <span class="w-1.5 h-1.5 rounded-full transition-colors"
            :style="(() => { const p = $store.characters.getStudioCardProgress(field); const c = field.cardColor || ${tabExpr}.accentColor || 'var(--wiki-accent, #C8AA6E)'; return p.percent >= 100 && p.total > 0 ? { background: '#10b981' } : (p.filled > 0 ? { background: c } : { background: 'rgba(255,255,255,0.22)' }); })()"></span>
          <span x-text="(() => { const p = $store.characters.getStudioCardProgress(field); return p.filled + ' / ' + p.total; })()"></span>
        </span>
      </header>

      <div x-show="(field.fields || []).filter(Boolean).length > 0" class="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-3.5">
        <template x-for="(field, cFieldIdx) in (field.fields || []).filter(Boolean)" :key="field?.id || cFieldIdx">
          <div class="min-w-0"
            x-show="!(field?.type === 'text_block' && !(field.value || '').trim()) && !(field?.type === 'heading' && !(field.label || '').trim())"
            :class="['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix', 'columns', 'collection'].includes(field?.type)
              ? 'col-span-12'
              : (field?.width === 'quarter' ? 'col-span-12 sm:col-span-6 md:col-span-3'
                : field?.width === 'third' ? 'col-span-12 md:col-span-4'
                : field?.width === 'half' ? 'col-span-12 md:col-span-6'
                : field?.width === 'two-thirds' ? 'col-span-12 md:col-span-8'
                : field?.width === 'three-quarters' ? 'col-span-12 md:col-span-9'
                : 'col-span-12')">
            <!-- Columnas anidadas dentro de una Tarjeta / Grupo -->
            <template x-if="field?.type === 'columns'">
              <div class="studio-columns-row is-sheet-mode" data-sheet-nested-columns="true">
                <template x-for="(colPane, colIdx) in (field.columns || [])" :key="colPane.id || colIdx">
                  <div class="studio-column-pane gap-3.5"
                    :style="{ '--col-weight': colPane.width || 50 }">
                    <template x-for="(field, subIdx) in (colPane.fields || []).filter(Boolean)" :key="field?.id || subIdx">
                      <div class="relative space-y-1.5"
                        :class="[
                          $store.characters.isStudioFieldLocked(field) ? 'studio-field-locked' : '',
                          (field?.type === 'textarea' && subIdx === ((colPane.fields || []).filter(Boolean).length - 1)) ? 'is-col-stretch-textarea' : ''
                        ]">
                        ${fieldLabelHtml}
                        ${renderStudioBlockTemplates('sheet', tabExpr, imgDragVar, { nested: true })}
                      </div>
                    </template>
                  </div>
                </template>
              </div>
            </template>
            <template x-if="field?.type !== 'columns'">
              <div class="relative space-y-1.5" :class="$store.characters.isStudioFieldLocked(field) ? 'studio-field-locked' : ''">
                ${fieldLabelHtml}
                ${renderStudioBlockTemplates('sheet', tabExpr, imgDragVar, { nested: true })}
              </div>
            </template>
          </div>
        </template>
      </div>
    </section>
  `;
}

function renderSheetTabsSectionHtml(tabExpr = 'currentTabObj', imgDragVar = 'isDraggingCustomImg'): string {
  const fieldLabelHtml = renderSheetFieldLabelHtml();
  return `
    <section data-sheet-tabs-block="true"
      class="form-card !p-4 sm:!p-5 flex flex-col gap-3 transition-colors">
      <template x-if="(field.label || '').trim().length > 0">
        <header data-sheet-tabs-header="true" class="flex items-center gap-2.5 min-w-0">
          <template x-if="field.tabsCustomIconUrl">
            <img :src="field.tabsCustomIconUrl" alt="" class="w-5 h-5 rounded object-contain shrink-0" />
          </template>
          <template x-if="!field.tabsCustomIconUrl && (field.tabsIcon || 'folder-kanban') !== 'none'">
            <span class="w-5 h-5 flex items-center justify-center shrink-0"
              :style="{ color: field.tabsColor || ${tabExpr}.accentColor || 'var(--wiki-accent, #C8AA6E)' }"
              x-effect="(() => { const ic = field.tabsIcon || 'folder-kanban'; $el.innerHTML = '<i data-lucide=&quot;' + ic + '&quot; class=&quot;w-4 h-4&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
          </template>
          <h4 data-studio-custom-color="true"
            class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
            :style="{ color: field.tabsColor || ${tabExpr}.accentColor || 'var(--wiki-accent, #C8AA6E)', fontFamily: 'var(--font-wiki-heading, inherit)' }"
            x-html="$store.characters.formatStudioRichText(field.label)"></h4>
        </header>
      </template>

      <!-- Barra interactiva de sub-pestañas en Ficha B -->
      <div data-sheet-tabs-bar="true"
        role="tablist"
        class="flex flex-wrap items-center gap-1.5 min-w-0"
        :class="(field.tabsStyle || 'underline') === 'underline' ? 'border-b pb-0' : 'pb-0.5'"
        :style="(field.tabsStyle || 'underline') === 'underline' ? { borderColor: 'var(--wiki-border, rgba(255,255,255,0.1))' } : {}">
        <template x-for="(pane, pIdx) in $store.characters.ensureStudioTabsPanes(field)" :key="pane.id || pIdx">
          <button type="button"
            role="tab"
            data-allow-when-locked="true"
            data-sheet-tab-trigger="true"
            :aria-selected="pane.id === field.activeTabId ? 'true' : 'false'"
            @click="$store.characters.selectStudioTabPane(field, pane.id)"
            class="transition-all cursor-pointer select-none text-xs sm:text-[13px] font-semibold"
            :class="(field.tabsStyle || 'underline') === 'pills'
              ? 'px-3 py-1.5 rounded-lg'
              : 'px-3 py-2 border-b-2 -mb-[1px]'"
            :style="(() => {
              const col = field.tabsColor || ${tabExpr}.accentColor || 'var(--wiki-accent, #C8AA6E)';
              const isActive = pane.id === field.activeTabId;
              if ((field.tabsStyle || 'underline') === 'pills') {
                return isActive
                  ? { background: 'color-mix(in srgb, ' + col + ' 18%, transparent)', color: col }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' };
              }
              return isActive
                ? { borderColor: col, color: col }
                : { borderColor: 'transparent', color: 'var(--wiki-text-muted, #94a3b8)' };
            })()">
            <span x-text="pane.label || $store.i18n.t('tabsCombat.custom.defaultPhaseLabel', { num: pIdx + 1 })"></span>
          </button>
        </template>
      </div>

      <!-- Contenido de la sub-pestaña activa -->
      <div data-sheet-tabs-panel="true" role="tabpanel">
        <div x-show="($store.characters.getStudioTabsActivePane(field)?.fields || []).filter(Boolean).length > 0"
          class="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-3.5">
          <template x-for="(field, tFieldIdx) in ($store.characters.getStudioTabsActivePane(field)?.fields || []).filter(Boolean)" :key="field?.id || tFieldIdx">
            <div class="min-w-0"
              :class="['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix', 'columns', 'collection'].includes(field?.type)
                ? 'col-span-12'
                : (field?.width === 'quarter' ? 'col-span-12 sm:col-span-6 md:col-span-3'
                  : field?.width === 'third' ? 'col-span-12 md:col-span-4'
                  : field?.width === 'half' ? 'col-span-12 md:col-span-6'
                  : field?.width === 'two-thirds' ? 'col-span-12 md:col-span-8'
                  : field?.width === 'three-quarters' ? 'col-span-12 md:col-span-9'
                  : 'col-span-12')">
              <!-- Columnas anidadas dentro de una sub-pestaña -->
              <template x-if="field?.type === 'columns'">
                <div class="studio-columns-row is-sheet-mode" data-sheet-nested-columns="true">
                  <template x-for="(colPane, colIdx) in (field.columns || [])" :key="colPane.id || colIdx">
                    <div class="studio-column-pane gap-3.5"
                      :style="{ '--col-weight': colPane.width || 50 }">
                      <template x-for="(field, subIdx) in (colPane.fields || []).filter(Boolean)" :key="field?.id || subIdx">
                        <div class="relative space-y-1.5"
                          :class="[
                            $store.characters.isStudioFieldLocked(field) ? 'studio-field-locked' : '',
                            (field?.type === 'textarea' && subIdx === ((colPane.fields || []).filter(Boolean).length - 1)) ? 'is-col-stretch-textarea' : ''
                          ]">
                          ${fieldLabelHtml}
                          ${renderStudioBlockTemplates('sheet', tabExpr, imgDragVar, { nested: true })}
                        </div>
                      </template>
                    </div>
                  </template>
                </div>
              </template>
              <template x-if="field?.type !== 'columns'">
                <div class="relative space-y-1.5" :class="$store.characters.isStudioFieldLocked(field) ? 'studio-field-locked' : ''">
                  ${fieldLabelHtml}
                  ${renderStudioBlockTemplates('sheet', tabExpr, imgDragVar, { nested: true })}
                </div>
              </template>
            </div>
          </template>
        </div>

        <p x-show="($store.characters.getStudioTabsActivePane(field)?.fields || []).filter(Boolean).length === 0"
          class="text-xs italic opacity-60 m-0 py-3 text-center"
          style="color: var(--wiki-text-muted, #94a3b8);">
          ${t('tabsCombat.custom.emptyTabPane')}
        </p>
      </div>
    </section>
  `;
}

export function renderCustomSectionGroupsHtml(tabExpr = 'currentTabObj', imgDragVar = 'isDraggingCustomImg'): string {
  const sheetCardSectionHtml = renderSheetCardSectionHtml(tabExpr, imgDragVar);
  const sheetTabsSectionHtml = renderSheetTabsSectionHtml(tabExpr, imgDragVar);
  const fieldLabelHtml = renderSheetFieldLabelHtml();

  return `
      <!-- CONTENIDO MODULAR: CADA TARJETA DE GRUPO ES UNA .form-card SEPARADA POR EL FONDO DE LA FICHA -->
      <div class="space-y-5">
        <template x-for="(block, bIndex) in (${tabExpr}?.blocks || [])" :key="block.id || bIndex">
          <div class="space-y-5">

            <!-- Solo mostrar sub-encabezado si existen múltiples bloques legados -->
            <template x-if="(${tabExpr}?.blocks || []).length > 1 && block.title">
              <div class="flex items-center justify-between border-b pb-2 gap-2" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                <h4 class="text-sm font-bold m-0" :style="{ color: block.accentColor || ${tabExpr}.accentColor || 'var(--wiki-text-main)' }" x-text="block.title"></h4>
              </div>
            </template>

            <!-- GRUPOS VISUALES SEPARADOS (PARIDAD 100% CON SECCIONES DEL SISTEMA) -->
            <template x-if="block.fields && block.fields.length > 0">
              <div class="space-y-5">
                <template x-for="(group, gIdx) in $store.characters.getSheetRenderGroups(block)" :key="group.id || gIdx">
                  <div>

                    <!-- A) GRUPO DE TARJETAS DE GRUPO Y PESTAÑAS: CADA UNA ES SU PROPIA .form-card FLOTANDO SEPARADA -->
                    <template x-if="group.kind === 'cards'">
                      <div class="grid grid-cols-1 md:grid-cols-12 gap-5" data-sheet-card-group-row="true">
                        <template x-for="(field, fIndex) in group.fields" :key="field?.id || fIndex">
                          <div class="min-w-0"
                            :class="[
                              (field?.type === 'tabs') ? 'col-span-12'
                                : (field?.width === 'quarter') ? 'col-span-12 sm:col-span-6 md:col-span-3'
                                : (field?.width === 'third') ? 'col-span-12 md:col-span-4'
                                : (field?.width === 'half') ? 'col-span-12 md:col-span-6'
                                : (field?.width === 'two-thirds') ? 'col-span-12 md:col-span-8'
                                : (field?.width === 'three-quarters') ? 'col-span-12 md:col-span-9'
                                : 'col-span-12',
                              (fIndex > 0 && group.fields[fIndex - 1]?.breakAfter) ? 'md:col-start-1' : ''
                            ]">
                            <template x-if="field?.type === 'tabs'">
                              ${sheetTabsSectionHtml}
                            </template>
                            <template x-if="field?.type !== 'tabs'">
                              ${sheetCardSectionHtml}
                            </template>
                          </div>
                        </template>
                      </div>
                    </template>

                    <!-- B) COLUMNAS QUE CONTIENEN TARJETAS: SEPARACIÓN REAL ENTRE COLUMNAS Y TARJETAS -->
                    <template x-if="group.kind === 'columns_cards'">
                      <div class="studio-columns-row is-sheet-mode !gap-5" data-sheet-columns-block="true">
                        <template x-for="(colPane, colIdx) in (group.field.columns || [])" :key="colPane.id || colIdx">
                          <div class="studio-column-pane gap-5"
                            :style="{ '--col-weight': colPane.width || 50 }">
                            <template x-for="(field, cFieldIdx) in (colPane.fields || []).filter(Boolean)" :key="field?.id || cFieldIdx">
                              <div :class="(cFieldIdx === ((colPane.fields || []).filter(Boolean).length - 1) && (field?.type === 'card' || field?.type === 'textarea')) ? 'is-col-stretch-slot' : ''">
                                <template x-if="field?.type === 'card'">
                                  ${sheetCardSectionHtml}
                                </template>
                                <template x-if="field?.type !== 'card'">
                                  <div class="form-card !p-5 relative space-y-1.5"
                                    :class="[
                                      $store.characters.isStudioFieldLocked(field) ? 'studio-field-locked' : '',
                                      (field?.type === 'textarea' && cFieldIdx === ((colPane.fields || []).filter(Boolean).length - 1)) ? 'is-col-stretch-textarea' : ''
                                    ]">
                                    ${fieldLabelHtml}
                                    ${renderStudioBlockTemplates('sheet', tabExpr, imgDragVar, { nested: true })}
                                  </div>
                                </template>
                              </div>
                            </template>
                          </div>
                        </template>
                      </div>
                    </template>

                    <!-- C) BLOQUES SUELTOS (FUERA DE TARJETAS): AGRUPADOS EN UNA .form-card LIMPIA Y LEGIBLE -->
                    <template x-if="group.kind === 'loose'">
                      <section class="form-card !p-5 sm:!p-6">
                        <div class="studio-bento-grid grid grid-cols-1 md:grid-cols-12 gap-x-5 gap-y-5">
                          <template x-for="(field, fIndex) in group.fields" :key="field?.id || fIndex">
                            <div class="studio-bento-item"
                              x-show="!(field?.type === 'text_block' && !(field.value || '').trim()) && !(field?.type === 'heading' && !(field.label || '').trim())"
                              x-init="$nextTick(() => $store.characters.bindStudioBentoItem($el, $el.querySelector(':scope > .studio-bento-inner')))"
                              :class="[
                                ['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix', 'columns', 'collection'].includes(field?.type)
                                  ? 'col-span-12'
                                  : (field?.width === 'quarter') ? 'col-span-12 sm:col-span-6 md:col-span-3'
                                  : (field?.width === 'third') ? 'col-span-12 md:col-span-4'
                                  : (field?.width === 'half') ? 'col-span-12 md:col-span-6'
                                  : (field?.width === 'two-thirds') ? 'col-span-12 md:col-span-8'
                                  : (field?.width === 'three-quarters') ? 'col-span-12 md:col-span-9'
                                  : 'col-span-12',
                                (fIndex > 0 && group.fields[fIndex - 1]?.breakAfter) ? 'md:col-start-1' : ''
                              ]">
                              <div class="studio-bento-inner space-y-1.5" :class="$store.characters.isStudioFieldLocked(field) ? 'studio-field-locked' : ''">
                                <!-- CONTENEDOR DE COLUMNAS REALES EN FICHA B -->
                                <template x-if="field?.type === 'columns'">
                                  <div class="studio-columns-row is-sheet-mode" data-sheet-columns-block="true">
                                    <template x-for="(colPane, colIdx) in (field.columns || [])" :key="colPane.id || colIdx">
                                      <div class="studio-column-pane gap-4"
                                        :style="{ '--col-weight': colPane.width || 50 }">
                                        <template x-for="(field, cFieldIdx) in (colPane.fields || []).filter(Boolean)" :key="field?.id || cFieldIdx">
                                          <div class="relative space-y-1.5"
                                            :class="[
                                              $store.characters.isStudioFieldLocked(field) ? 'studio-field-locked' : '',
                                              (field?.type === 'textarea' && cFieldIdx === ((colPane.fields || []).filter(Boolean).length - 1)) ? 'is-col-stretch-textarea' : ''
                                            ]">
                                            ${fieldLabelHtml}
                                            ${renderStudioBlockTemplates('sheet', tabExpr, imgDragVar, { nested: true })}
                                          </div>
                                        </template>
                                      </div>
                                    </template>
                                  </div>
                                </template>

                                <!-- CONTENEDOR ACORDEÓN / DESPLEGABLE EN FICHA B -->
                                <template x-if="field?.type === 'toggle'">
                                  <div data-sheet-toggle-block="true"
                                    class="rounded-2xl border overflow-hidden transition-colors"
                                    style="background: rgba(0,0,0,0.2); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                                    <button type="button"
                                      data-allow-when-locked="true"
                                      data-sheet-toggle-trigger="true"
                                      @click="$store.characters.toggleStudioAccordion(field)"
                                      class="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer">
                                      <div class="flex items-center gap-2 min-w-0 flex-1">
                                        <span class="inline-flex shrink-0 transition-transform duration-150"
                                          :style="{ color: ${tabExpr}.accentColor || 'var(--wiki-accent, #C8AA6E)' }"
                                          :class="field.collapsed ? '' : 'rotate-90'">
                                          <i data-lucide="chevron-right" class="w-4 h-4"></i>
                                        </span>
                                        <span class="text-sm font-semibold truncate"
                                          style="color: var(--wiki-text-main, #f1f5f9);"
                                          x-html="$store.characters.formatStudioRichText(field.label || $store.i18n.t('tabsCombat.custom.defaultToggleLabel'))"></span>
                                      </div>
                                      <span x-show="field.collapsed && (field.fields || []).length > 0" x-cloak
                                        class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] shrink-0"
                                        style="color: var(--wiki-text-muted);"
                                        x-text="$store.i18n.t('tabsCombat.custom.blockCount', { count: (field.fields || []).length })"></span>
                                    </button>

                                    <div x-show="!field.collapsed" class="px-3.5 pb-3.5 pt-1">
                                      <div x-show="(field.fields || []).filter(Boolean).length === 0" class="text-xs opacity-60 italic py-1" style="color: var(--wiki-text-muted);">
                                        ${t('tabsCombat.custom.emptyToggle')}
                                      </div>
                                      <div x-show="(field.fields || []).filter(Boolean).length > 0" class="pl-3.5 border-l-2 space-y-4"
                                        :style="{ borderColor: 'color-mix(in srgb, ' + (${tabExpr}.accentColor || 'var(--wiki-accent, #C8AA6E)') + ' 35%, transparent)' }">
                                        <template x-for="(field, cFieldIdx) in (field.fields || []).filter(Boolean)" :key="field?.id || cFieldIdx">
                                          <div class="relative space-y-1.5" :class="$store.characters.isStudioFieldLocked(field) ? 'studio-field-locked' : ''">
                                            ${fieldLabelHtml}
                                            ${renderStudioBlockTemplates('sheet', tabExpr, imgDragVar, { nested: true })}
                                          </div>
                                        </template>
                                      </div>
                                    </div>
                                  </div>
                                </template>

                                <!-- BLOQUES ESTÁNDAR DE NIVEL RAÍZ -->
                                <template x-if="!['columns', 'toggle', 'card', 'tabs'].includes(field?.type)">
                                  <div class="relative space-y-1.5">
                                    ${fieldLabelHtml}
                                    ${renderStudioBlockTemplates('sheet', tabExpr, imgDragVar)}
                                  </div>
                                </template>
                              </div>
                            </div>
                          </template>
                        </div>
                      </section>
                    </template>

                  </div>
                </template>
              </div>
            </template>

            <!-- RETROCOMPATIBILIDAD CON BLOQUES ANTIGUOS SIN fields[] -->
            <template x-if="!block.fields || block.fields.length === 0">
              <div class="form-card space-y-3">
                <template x-if="block.type === 'text'">
                  <textarea x-model="block.content" @input="$store.characters.scheduleAutoSave()" rows="4" class="form-textarea text-sm w-full"></textarea>
                </template>
                <template x-if="block.type === 'cards'">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <template x-for="(card, cIndex) in (block.items || [])" :key="card.id || cIndex">
                      <div class="p-3.5 rounded-xl border border-white/10 bg-black/30 space-y-2">
                        <input type="text" x-model="card.title" @input="$store.characters.scheduleAutoSave()" class="form-input text-xs font-bold w-full" />
                        <textarea x-model="card.description" @input="$store.characters.scheduleAutoSave()" rows="2" class="form-textarea text-xs w-full"></textarea>
                      </div>
                    </template>
                  </div>
                </template>
              </div>
            </template>

          </div>
        </template>
      </div>
  `;
}

export function renderTabCustom(): string {
  const groupsHtml = renderCustomSectionGroupsHtml('currentTabObj', 'isDraggingCustomImg');

  return `<!-- ==============================================================
     PESTAÑA MODULAR PARA SECCIONES PERSONALIZADAS POR FICHA
     ============================================================== -->
<div id="tab-custom" class="tab-pane space-y-5"
  x-show="$store.characters.active?.customTabs?.some(ct => ct.id === $store.app.currentTab)"
  x-data="{
    get currentTabObj() {
      return $store.characters.active?.customTabs?.find(ct => ct.id === $store.app.currentTab) || null;
    },
    get hasAnyFields() {
      const tab = this.currentTabObj;
      if (!tab || !Array.isArray(tab.blocks)) return false;
      return tab.blocks.some(b => (Array.isArray(b?.fields) && b.fields.length > 0) || (Array.isArray(b?.items) && b.items.length > 0) || Boolean(b?.content));
    },
    confirmDeleteSection: false,
    isDraggingCustomImg: null
  }">

  <template x-if="currentTabObj">
    <div class="space-y-5">

      <!-- BARRA COMPACTA DE CABECERA DE LA SECCIÓN (SEPARADA DE LOS GRUPOS DE CONTENIDO) -->
      <header class="form-card !py-3.5 !px-5 flex items-center justify-between gap-3 flex-wrap"
        :style="\`border-left: 3px solid \${currentTabObj.accentColor || 'var(--wiki-accent, var(--accent, #C8AA6E))'};\`">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-8 h-8 flex items-center justify-center shrink-0 overflow-hidden relative select-none"
            :style="\`color: \${currentTabObj.accentColor || 'var(--wiki-accent, var(--accent, #C8AA6E))'};\`">
            <template x-if="currentTabObj.customIconUrl">
              <div class="w-full h-full relative overflow-hidden flex items-center justify-center">
                <img :src="currentTabObj.customIconUrl" alt=""
                  :class="currentTabObj.customIconIsGif ? '' : 'w-full h-full object-contain'"
                  :style="currentTabObj.customIconIsGif ? (currentTabObj.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
              </div>
            </template>
            <template x-if="!currentTabObj.customIconUrl">
              <span class="w-6 h-6 flex items-center justify-center"
                x-effect="(() => { const ic = currentTabObj?.icon || 'layers'; $el.innerHTML = '<i data-lucide=&quot;' + ic + '&quot; class=&quot;w-6 h-6&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
            </template>
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h3 data-studio-custom-color="true"
                class="category-header-title truncate"
                :style="{ color: currentTabObj.titleColor || currentTabObj.accentColor || 'var(--wiki-accent, var(--accent, #C8AA6E))' }"
                x-html="$store.characters.formatStudioRichText(currentTabObj.label || $store.i18n.t('tabsCombat.custom.defaultSectionLabel'))"></h3>
              <span x-show="currentTabObj.lockLayout" x-cloak
                data-sheet-layout-locked-pill="true"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono text-amber-300 border border-amber-400/35 shrink-0"
                style="background: rgba(245, 158, 11, 0.12);"
                title="${escapeHtmlAttr(t('tabsCombat.custom.layoutLockedTitle'))}">
                <i data-lucide="shield-check" class="w-3 h-3"></i>
                <span>${t('tabsCombat.custom.layoutLockedPill')}</span>
              </span>
            </div>
            <p x-show="(currentTabObj.description || '').trim().length > 0"
              class="category-header-desc truncate"
              x-html="$store.characters.formatStudioRichText(currentTabObj.description || '')"></p>
          </div>
        </div>

        <!-- ACCIONES DE GESTIÓN (PLANAS SIN MARCO) -->
        <div class="flex items-center gap-1 shrink-0 flex-wrap" data-allow-when-locked="true">
          <template x-if="!currentTabObj.lockLayout">
            <button type="button"
              @click="$store.characters.openSectionStudio(currentTabObj.id)"
              class="wiki-flat-btn is-primary">
              <i data-lucide="pen-line" class="w-3.5 h-3.5"></i>
              <span>${t('tabsCombat.custom.editLayout')}</span>
            </button>
          </template>
          <template x-if="currentTabObj.lockLayout">
            <button type="button"
              data-sheet-unlock-layout-btn="true"
              @click="$store.characters.toggleSectionLayoutLock(currentTabObj)"
              class="wiki-flat-btn !text-amber-300 hover:!text-amber-200"
              title="${escapeHtmlAttr(t('tabsCombat.custom.unlockLayoutTitle'))}">
              <i data-lucide="unlock" class="w-3.5 h-3.5"></i>
              <span>${t('tabsCombat.custom.unlockLayout')}</span>
            </button>
          </template>

          <button type="button"
            data-sheet-reuse-btn="true"
            @click="$store.characters.openSectionReuseModal(currentTabObj.id, 'clone')"
            title="${escapeHtmlAttr(t('tabsCombat.custom.reuseTitle'))}"
            class="wiki-flat-btn !p-1.5">
            <i data-lucide="share-2" class="w-4 h-4"></i>
          </button>

          <button type="button"
            x-show="!currentTabObj.lockLayout"
            @click="$store.characters.openCreateCustomTabModal(currentTabObj.id)"
            title="${escapeHtmlAttr(t('tabsCombat.custom.configureTitle'))}"
            class="wiki-flat-btn !p-1.5">
            <i data-lucide="settings" class="w-4 h-4"></i>
          </button>

          <div class="relative" x-show="!confirmDeleteSection && !currentTabObj.lockLayout">
            <button type="button"
              @click="confirmDeleteSection = true"
              title="${escapeHtmlAttr(t('tabsCombat.custom.deleteSectionTitle'))}"
              class="wiki-flat-btn !p-1.5 !text-rose-400 hover:!text-rose-300">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
          </div>

          <div x-show="confirmDeleteSection" x-cloak class="flex items-center gap-1.5 p-1 rounded-lg bg-rose-950/90 border border-rose-500/40">
            <span class="text-[10px] font-mono text-rose-300 px-1 font-bold">${t('tabsCombat.custom.confirmDeleteQuestion')}</span>
            <button type="button"
              @click="$store.characters.deleteCustomTab(currentTabObj.id); confirmDeleteSection = false;"
              class="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-mono font-bold cursor-pointer">
              ${t('tabsCombat.custom.confirmYes')}
            </button>
            <button type="button"
              @click="confirmDeleteSection = false"
              class="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-300 text-[10px] font-mono font-bold cursor-pointer">
              ${t('tabsCombat.custom.confirmNo')}
            </button>
          </div>
        </div>
      </header>

      <!-- ESTADO VACÍO -->
      <template x-if="!hasAnyFields">
        <div class="form-card py-10 px-6 text-center space-y-4">
          <div class="w-11 h-11 mx-auto flex items-center justify-center overflow-hidden relative select-none"
            :style="\`color: \${currentTabObj.accentColor || 'var(--wiki-accent, var(--accent, #C8AA6E))'};\`">
            <template x-if="currentTabObj.customIconUrl">
              <div class="w-full h-full relative overflow-hidden flex items-center justify-center">
                <img :src="currentTabObj.customIconUrl" alt=""
                  :class="currentTabObj.customIconIsGif ? '' : 'w-full h-full object-contain'"
                  :style="currentTabObj.customIconIsGif ? (currentTabObj.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
              </div>
            </template>
            <template x-if="!currentTabObj.customIconUrl">
              <span class="w-8 h-8 flex items-center justify-center"
                x-effect="(() => { const ic = currentTabObj?.icon || 'layers'; $el.innerHTML = '<i data-lucide=&quot;' + ic + '&quot; class=&quot;w-8 h-8&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
            </template>
          </div>
          <div class="max-w-md mx-auto space-y-1">
            <h4 class="text-sm font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">${t('tabsCombat.custom.emptyTitle')}</h4>
            <p class="text-xs m-0" style="color: var(--wiki-text-muted, #94a3b8);">
              ${t('tabsCombat.custom.emptyDesc')}
            </p>
          </div>
          <div class="pt-1">
            <button type="button"
              @click="$store.characters.openSectionStudio(currentTabObj.id)"
              class="souls-btn souls-btn-primary">
              <i data-lucide="pen-line" class="w-4 h-4"></i>
              <span>${t('tabsCombat.custom.openStudioBtn')}</span>
            </button>
          </div>
        </div>
      </template>

      <!-- CONTENIDO MODULAR -->
      <div x-show="hasAnyFields">
        ${groupsHtml}
      </div>

    </div>
  </template>
</div>
`;
}
