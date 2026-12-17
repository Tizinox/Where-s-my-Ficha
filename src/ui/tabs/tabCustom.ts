/**
 * @file src/ui/tabs/tabCustom.ts
 * Vista limpia de una sección personalizada dentro de Ficha B.
 * Renderiza directamente la página diseñada en el Estudio estilo Tally (y mantiene retrocompatibilidad).
 */

import { renderStudioBlockTemplates } from '@ui/views/customStudioBlocks';

export function renderTabCustom(): string {
  return `<!-- ==============================================================
     PESTAÑA MODULAR PARA SECCIONES PERSONALIZADAS POR FICHA
     ============================================================== -->
<div id="tab-custom" class="tab-pane space-y-6"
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
    <div class="form-card space-y-6"
      :style="\`border-left-color: \${currentTabObj.accentColor || 'var(--wiki-accent, var(--accent, #C8AA6E))'};\`">

      <!-- ENCABEZADO LIMPIO DE LA SECCIÓN (SIN MARCO EN EL ÍCONO) -->
      <div class="flex items-center justify-between border-b border-parchment-brown/20 pb-3.5 gap-3 flex-wrap">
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
            <h3 class="category-header-title truncate" x-text="currentTabObj.label"></h3>
            <p class="category-header-desc truncate" x-text="currentTabObj.description || 'Sección personalizada e independiente de este personaje'"></p>
          </div>
        </div>

        <!-- ACCIONES DE GESTIÓN (PLANAS SIN MARCO) -->
        <div class="flex items-center gap-1 shrink-0">
          <button type="button"
            @click="$store.characters.openSectionStudio(currentTabObj.id)"
            class="wiki-flat-btn is-primary">
            <i data-lucide="pen-line" class="w-3.5 h-3.5"></i>
            <span>Editar diseño</span>
          </button>

          <button type="button"
            data-sheet-reuse-btn="true"
            @click="$store.characters.openSectionReuseModal(currentTabObj.id, 'clone')"
            title="Guardar como plantilla personal o clonar a otras fichas"
            class="wiki-flat-btn !p-1.5">
            <i data-lucide="copy-plus" class="w-4 h-4"></i>
          </button>

          <button type="button"
            @click="$store.characters.openCreateCustomTabModal(currentTabObj.id)"
            title="Configurar nombre, ícono o color de la sección"
            class="wiki-flat-btn !p-1.5">
            <i data-lucide="settings" class="w-4 h-4"></i>
          </button>

          <div class="relative" x-show="!confirmDeleteSection">
            <button type="button"
              @click="confirmDeleteSection = true"
              title="Eliminar esta sección permanentemente"
              class="wiki-flat-btn !p-1.5 !text-rose-400 hover:!text-rose-300">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
          </div>

          <div x-show="confirmDeleteSection" x-cloak class="flex items-center gap-1.5 p-1 rounded-lg bg-rose-950/90 border border-rose-500/40">
            <span class="text-[10px] font-mono text-rose-300 px-1 font-bold">¿Borrar?</span>
            <button type="button"
              @click="$store.characters.deleteCustomTab(currentTabObj.id); confirmDeleteSection = false;"
              class="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-mono font-bold cursor-pointer">
              Sí
            </button>
            <button type="button"
              @click="confirmDeleteSection = false"
              class="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-300 text-[10px] font-mono font-bold cursor-pointer">
              No
            </button>
          </div>
        </div>
      </div>

      <!-- ESTADO VACÍO -->
      <template x-if="!hasAnyFields">
        <div class="py-10 px-6 rounded-xl border border-dashed text-center space-y-4"
          style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); background: rgba(0,0,0,0.18);">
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
            <h4 class="text-sm font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">Sección en blanco</h4>
            <p class="text-xs m-0" style="color: var(--wiki-text-muted, #94a3b8);">
              Abre el Estudio para diseñar esta página con bloques arrastrables y comandos <kbd class="font-mono px-1 py-0.5 rounded bg-white/10">/</kbd>.
            </p>
          </div>
          <div class="pt-1">
            <button type="button"
              @click="$store.characters.openSectionStudio(currentTabObj.id)"
              class="souls-btn souls-btn-primary">
              <i data-lucide="pen-line" class="w-4 h-4"></i>
              <span>Abrir Estudio de Sección</span>
            </button>
          </div>
        </div>
      </template>

      <!-- CONTENIDO CONTINUO DE LA SECCIÓN (SIN CAJAS ANIDADAS INNECESARIAS) -->
      <div x-show="hasAnyFields" class="space-y-6">
        <template x-for="(block, bIndex) in (currentTabObj.blocks || [])" :key="block.id || bIndex">
          <div class="space-y-4">

            <!-- Solo mostrar sub-encabezado si existen múltiples bloques legados -->
            <template x-if="(currentTabObj.blocks || []).length > 1 && block.title">
              <div class="flex items-center justify-between border-b pb-2 gap-2" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                <h4 class="text-sm font-bold m-0" :style="\`color: \${block.accentColor || currentTabObj.accentColor || 'var(--wiki-text-main)'};\`" x-text="block.title"></h4>
              </div>
            </template>

            <!-- CAMPOS MODULARES EN GRILLA BENTO DE 12 COLUMNAS (PARIDAD 100% CON EL ESTUDIO) -->
            <template x-if="block.fields && block.fields.length > 0">
              <div class="studio-bento-grid grid grid-cols-1 md:grid-cols-12 gap-x-5 gap-y-5">
                <template x-for="(field, fIndex) in (block.fields || []).filter(Boolean)" :key="field?.id || fIndex">
                  <div class="studio-bento-item"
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
                      (fIndex > 0 && (block.fields || []).filter(Boolean)[fIndex - 1]?.breakAfter) ? 'md:col-start-1' : ''
                    ]">
                    <div class="studio-bento-inner space-y-1.5">
                      <!-- CONTENEDOR DE COLUMNAS REALES EN FICHA B (PARIDAD 100% CON EL ESTUDIO) -->
                      <template x-if="field?.type === 'columns'">
                        <div class="studio-columns-row is-sheet-mode" data-sheet-columns-block="true">
                          <template x-for="(colPane, colIdx) in (field.columns || [])" :key="colPane.id || colIdx">
                            <div class="studio-column-pane space-y-4"
                              :style="\`--col-weight: \${colPane.width || 50};\`">
                              <template x-for="(field, cFieldIdx) in (colPane.fields || []).filter(Boolean)" :key="field?.id || cFieldIdx">
                                <div class="space-y-1.5">
                                  <label x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer'].includes(field?.type) && field?.label"
                                    class="block text-xs font-semibold tracking-wide"
                                    style="color: var(--wiki-text-main, #f1f5f9);"
                                    x-text="field?.label"></label>
                                  ${renderStudioBlockTemplates('sheet', 'currentTabObj', 'isDraggingCustomImg', { nested: true })}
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
                            data-sheet-toggle-trigger="true"
                            @click="$store.characters.toggleStudioAccordion(field)"
                            class="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer">
                            <div class="flex items-center gap-2 min-w-0 flex-1">
                              <i data-lucide="chevron-right"
                                class="w-4 h-4 shrink-0 transition-transform duration-150"
                                :style="\`color: \${currentTabObj.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`"
                                :class="field.collapsed ? '' : 'rotate-90'"></i>
                              <span class="text-sm font-semibold truncate"
                                style="color: var(--wiki-text-main, #f1f5f9);"
                                x-html="$store.characters.formatStudioRichText(field.label || 'Sección desplegable')"></span>
                            </div>
                            <span x-show="field.collapsed && (field.fields || []).length > 0" x-cloak
                              class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] shrink-0"
                              style="color: var(--wiki-text-muted);"
                              x-text="(field.fields || []).length === 1 ? '1 bloque' : (field.fields || []).length + ' bloques'"></span>
                          </button>

                          <div x-show="!field.collapsed" class="px-3.5 pb-3.5 pt-1">
                            <div class="pl-3.5 border-l-2 space-y-4"
                              :style="\`border-color: color-mix(in srgb, \${currentTabObj.accentColor || 'var(--wiki-accent, #C8AA6E)'} 35%, transparent);\`">
                              <template x-for="(field, cFieldIdx) in (field.fields || []).filter(Boolean)" :key="field?.id || cFieldIdx">
                                <div class="space-y-1.5">
                                  <label x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer'].includes(field?.type) && field?.label"
                                    class="block text-xs font-semibold tracking-wide"
                                    style="color: var(--wiki-text-main, #f1f5f9);"
                                    x-text="field?.label"></label>
                                  ${renderStudioBlockTemplates('sheet', 'currentTabObj', 'isDraggingCustomImg', { nested: true })}
                                </div>
                              </template>
                            </div>
                          </div>
                        </div>
                      </template>

                      <!-- CONTENEDOR TARJETA / GRUPO EN FICHA B -->
                      <template x-if="field?.type === 'card'">
                        <div data-sheet-card-block="true"
                          class="rounded-2xl border border-l-[3.5px] p-4 space-y-4"
                          :style="\`border-color: var(--wiki-border, rgba(255,255,255,0.11)); border-left-color: \${field.cardColor || currentTabObj.accentColor || 'var(--wiki-accent, #C8AA6E)'}; background: color-mix(in srgb, \${field.cardColor || currentTabObj.accentColor || 'var(--wiki-accent, #C8AA6E)'} 4%, rgba(0,0,0,0.22));\`">
                          <div x-show="field.showHeader !== false && ((field.label || '').trim().length > 0 || (field.cardSubtitle || '').trim().length > 0 || field.showProgress)"
                            class="pb-2 border-b flex items-start justify-between gap-2"
                            style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                            <div class="min-w-0 flex-1 space-y-0.5">
                              <h4 x-show="(field.label || '').trim().length > 0"
                                class="text-sm font-bold m-0 tracking-tight"
                                :style="\`color: \${field.cardColor || currentTabObj.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`"
                                x-html="$store.characters.formatStudioRichText(field.label)"></h4>
                              <p x-show="(field.cardSubtitle || '').trim().length > 0"
                                class="text-[11px] m-0 opacity-75"
                                style="color: var(--wiki-text-muted, #94a3b8);"
                                x-text="field.cardSubtitle"></p>
                            </div>
                            <span x-show="field.showProgress" x-cloak
                              data-sheet-card-progress="true"
                              class="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold shrink-0"
                              :class="(() => { const p = $store.characters.getStudioCardProgress(field); return p.percent >= 100 && p.total > 0 ? 'bg-emerald-500/15 text-emerald-400' : p.filled > 0 ? 'bg-white/10 text-slate-300' : 'bg-white/5 text-white/40'; })()"
                              x-text="(() => { const p = $store.characters.getStudioCardProgress(field); return p.filled + '/' + p.total; })()"
                              :title="(() => { const p = $store.characters.getStudioCardProgress(field); return p.filled + ' de ' + p.total + ' campos completados (' + p.percent + '%)'; })()"></span>
                          </div>
                          <div class="space-y-4">
                            <template x-for="(field, cFieldIdx) in (field.fields || []).filter(Boolean)" :key="field?.id || cFieldIdx">
                              <div class="space-y-1.5">
                                <label x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer'].includes(field?.type) && field?.label"
                                  class="block text-xs font-semibold tracking-wide"
                                  style="color: var(--wiki-text-main, #f1f5f9);"
                                  x-text="field?.label"></label>
                                ${renderStudioBlockTemplates('sheet', 'currentTabObj', 'isDraggingCustomImg', { nested: true })}
                              </div>
                            </template>
                          </div>
                        </div>
                      </template>

                      <!-- BLOQUES ESTÁNDAR DE NIVEL RAÍZ -->
                      <template x-if="!['columns', 'toggle', 'card'].includes(field?.type)">
                        <div class="space-y-1.5">
                          <!-- Etiqueta del campo -->
                          <label x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer'].includes(field?.type) && field?.label"
                            class="block text-xs font-semibold tracking-wide"
                            style="color: var(--wiki-text-main, #f1f5f9);"
                            x-text="field?.label"></label>

                          <!-- RENDERIZADOR COMPARTIDO DE TODOS LOS BLOQUES DEL ESTUDIO -->
                          ${renderStudioBlockTemplates('sheet', 'currentTabObj', 'isDraggingCustomImg')}
                        </div>
                      </template>
                    </div>
                  </div>
                </template>
              </div>
            </template>

            <!-- RETROCOMPATIBILIDAD CON BLOQUES ANTIGUOS SIN fields[] -->
            <template x-if="!block.fields || block.fields.length === 0">
              <div class="space-y-3">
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

    </div>
  </template>
</div>
`;
}
