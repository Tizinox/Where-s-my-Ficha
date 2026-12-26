/**
 * @file src/ui/views/customStudio.ts
 * Estudio de Sección Personalizada estilo Tally / Word:
 * - Biblioteca lateral izquierda de bloques (1 clic o arrastrar con línea guía exacta arriba/abajo)
 * - Lienzo libre tipo documento sin cajas ni barras de comandos (escribe donde quieras + `/` con autocompletado)
 * - Limpieza global garantizada del estado de arrastre (sin líneas atascadas ni saltos al fondo)
 */

import { renderStudioBlockTemplates } from './customStudioBlocks';
import { renderStudioWordRibbon } from './customStudioRibbon';
import { renderCustomSectionGroupsHtml } from '@ui/tabs/tabCustom';

let _cachedStudioPreviewHtml: string | null = null;
function getStudioLivePreviewGroupsHtml(): string {
  if (_cachedStudioPreviewHtml === null) {
    _cachedStudioPreviewHtml = renderCustomSectionGroupsHtml('studioTab', 'isDraggingStudioImg');
  }
  return _cachedStudioPreviewHtml;
}

function mountStudioLivePreview(el: HTMLElement | null): void {
  if (!el || el.dataset.previewMounted === '1') return;
  el.dataset.previewMounted = '1';
  el.innerHTML = getStudioLivePreviewGroupsHtml();
  const alpine = (window as any).Alpine;
  if (alpine && typeof alpine.initTree === 'function') {
    (el as any)._x_ignoreSelf = true;
    try {
      Array.from(el.children).forEach((child) => alpine.initTree(child));
    } finally {
      delete (el as any)._x_ignoreSelf;
    }
  }
  (window as any).lucide?.createIcons?.({ root: el });
  setTimeout(() => {
    if (el.isConnected) {
      (window as any).lucide?.createIcons?.({ root: el });
    }
  }, 30);
}

if (typeof window !== 'undefined') {
  (window as any)._wimsfGetStudioLivePreviewHtml = getStudioLivePreviewGroupsHtml;
  (window as any)._wimsfMountStudioLivePreview = mountStudioLivePreview;
}

function renderSidebarBlockRow(): string {
  return `
    <button type="button"
      draggable="false"
      @pointerdown="startStudioPointerDrag($event, { kind: 'catalog', blockId: blk.id, label: blk.label })"
      @click="insertFromSidebar(blk.id)"
      :title="blk.desc"
      class="group/sbitem w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors cursor-pointer hover:bg-white/[0.06] active:scale-[0.99]">
      <span class="w-5 h-5 flex items-center justify-center shrink-0 transition-colors opacity-75 group-hover/sbitem:opacity-100"
        style="color: var(--wiki-text-muted, #94a3b8);"
        x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + blk.icon + '&quot; class=&quot;w-4 h-4&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
      <div class="min-w-0 flex-1">
        <div class="text-xs font-medium truncate flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
          <span class="truncate" x-text="blk.label"></span>
          <span x-show="blk.group === 'rpg'" class="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-white/10 opacity-70 shrink-0">RPG</span>
        </div>
        <div class="text-[10.5px] truncate opacity-75" style="color: var(--wiki-text-muted, #94a3b8);" x-text="blk.desc"></div>
      </div>
      <span class="opacity-0 group-hover/sbitem:opacity-60 text-[10px] font-mono shrink-0" style="color: var(--wiki-accent, #C8AA6E);">+</span>
    </button>
  `;
}

function renderNestedContainerChildren(listExpr: string, emptyHint: string, allowBentoGrid = false): string {
  const gridContainerClass = allowBentoGrid
    ? 'grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-3.5 flex-1'
    : 'flex flex-col gap-3.5 flex-1';
  const itemSpanExpr = allowBentoGrid
    ? `['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix', 'columns', 'collection'].includes(field?.type)
        ? 'col-span-12'
        : (field?.width === 'quarter' ? 'col-span-12 sm:col-span-6 md:col-span-3'
          : field?.width === 'third' ? 'col-span-12 md:col-span-4'
          : field?.width === 'half' ? 'col-span-12 md:col-span-6'
          : field?.width === 'two-thirds' ? 'col-span-12 md:col-span-8'
          : field?.width === 'three-quarters' ? 'col-span-12 md:col-span-9'
          : 'col-span-12')`
    : `''`;
  const stretchClassExpr = allowBentoGrid
    ? `''`
    : `(field?.type === 'textarea' && cFieldIdx === ((${listExpr}).length - 1)) ? 'is-col-stretch-textarea' : ''`;

  return `
    <!-- BLOQUES APILADOS O EN GRILLA 12 COLS DENTRO DEL CONTENEDOR -->
    <div x-show="(${listExpr}).length > 0" class="${gridContainerClass}">
      <template x-for="(field, cFieldIdx) in (${listExpr})" :key="field?.id || cFieldIdx">
        <div class="group/cblock relative rounded-lg transition-all min-w-0"
          :data-flip-key="field?.id || ('c-' + cFieldIdx)"
          :data-studio-child-block="colBlockId"
          :data-studio-child-col="colIdx ?? 'g'"
          :data-studio-child-idx="cFieldIdx"
          draggable="false"
          @mousedown.stop="selectBlock(field, $event)"
          @focusin.stop="selectBlock(field)"
          :class="[
            ${itemSpanExpr},
            ${stretchClassExpr},
            isBlockSelected(field?.id) ? 'studio-block-selected' : '',
            (draggedColRef?.colBlockId === colBlockId && (draggedColRef?.colIdx ?? null) === (colIdx ?? null) && draggedColRef?.fieldIdx === cFieldIdx) ? 'opacity-35' : ''
          ]">

          <!-- Guía horizontal arriba dentro del contenedor -->
          <div x-show="hasActiveDrag && dragOverCol?.colBlockId === colBlockId && (dragOverCol?.colIdx ?? null) === (colIdx ?? null) && dragOverCol?.fieldIdx === cFieldIdx && dragOverCol?.pos === 'before'" x-cloak
            data-col-drop-indicator="before"
            class="pointer-events-none absolute -top-2 inset-x-0 z-30 flex items-center">
            <span class="w-2 h-2 rounded-full shrink-0 -ml-1"
              :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
            <div class="h-[2.5px] flex-1 rounded-full"
              :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
          </div>

          <!-- Guía horizontal abajo dentro del contenedor -->
          <div x-show="hasActiveDrag && dragOverCol?.colBlockId === colBlockId && (dragOverCol?.colIdx ?? null) === (colIdx ?? null) && dragOverCol?.fieldIdx === cFieldIdx && dragOverCol?.pos === 'after'" x-cloak
            data-col-drop-indicator="after"
            class="pointer-events-none absolute -bottom-2 inset-x-0 z-30 flex items-center">
            <span class="w-2 h-2 rounded-full shrink-0 -ml-1"
              :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
            <div class="h-[2.5px] flex-1 rounded-full"
              :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
          </div>

          <!-- Indicador de acoplar @ficha sobre bloque de texto hijo (object :style para no pisar display:none de x-show en undo) -->
          <div x-show="hasActiveDrag && dragOverCol?.colBlockId === colBlockId && (dragOverCol?.colIdx ?? null) === (colIdx ?? null) && dragOverCol?.fieldIdx === cFieldIdx && dragOverCol?.pos === 'attach_char_link'" x-cloak
            class="pointer-events-none absolute inset-0 z-40 rounded-xl border-2 flex items-center justify-center"
            :style="{ borderColor: accentColor, background: 'color-mix(in srgb, ' + accentColor + ' 14%, rgba(0,0,0,0.45))' }">
            <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold shadow-lg"
              :style="\`background: \${accentColor}; color: #111;\`">Soltar para activar vínculos @ficha</span>
          </div>

          ${
            allowBentoGrid
              ? `<!-- SUB-CONTENEDOR DE COLUMNAS ARRASTRADO DENTRO DE UNA TARJETA -->
                <template x-if="field?.type === 'columns'">
                  <div x-data="{ innerColId: field.id }" class="rounded-xl border border-dashed p-2 space-y-2"
                    style="border-color: var(--wiki-border, rgba(255,255,255,0.12)); background: rgba(255,255,255,0.015);">
                    <div class="flex items-center justify-between gap-2 text-[10px] font-mono opacity-75" style="color: var(--wiki-text-muted);">
                      <span class="flex items-center gap-1">
                        <span @pointerdown.stop="startStudioPointerDrag($event, { kind: 'column', colBlockId, colIdx, fieldIdx: cFieldIdx, field })"
                          class="cursor-grab active:cursor-grabbing p-0.5 hover:text-white touch-none"><i data-lucide="grip-vertical" class="w-3 h-3"></i></span>
                        <i data-lucide="columns-2" class="w-3 h-3" :style="\`color: \${accentColor};\`"></i>
                        <span>Columnas</span>
                      </span>
                      <div class="flex items-center gap-1">
                        <button type="button" @click="$store.characters.duplicateStudioColumnField(colBlockId, colIdx, cFieldIdx)"
                          class="p-0.5 rounded hover:bg-white/10 hover:text-white cursor-pointer" title="Duplicar"><i data-lucide="copy" class="w-3 h-3"></i></button>
                        <button type="button" @click="$store.characters.removeStudioColumnField(colBlockId, colIdx, cFieldIdx)"
                          class="p-0.5 rounded hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer" title="Eliminar"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
                      </div>
                    </div>
                    <div class="studio-columns-row">
                      <template x-for="(subPane, subIdx) in (field.columns || [])" :key="subPane.id || subIdx">
                        <div class="contents">
                          <div class="studio-column-pane rounded-lg border p-2.5 gap-3.5"
                            :data-studio-pane-block="innerColId"
                            :data-studio-pane-col="subIdx"
                            :style="\`--col-weight: \${subPane.width || 50}; border-color: var(--wiki-border, rgba(255,255,255,0.09));\`">
                            <template x-for="(field, subFIdx) in (subPane.fields || [])" :key="field?.id || subFIdx">
                              <div class="group/subblock studio-col-item relative flex flex-col gap-1 rounded-md transition-all"
                                :data-flip-key="field?.id || ('sc-' + subFIdx)"
                                :data-studio-child-block="innerColId"
                                :data-studio-child-col="subIdx"
                                :data-studio-child-idx="subFIdx"
                                draggable="false"
                                @mousedown.stop="selectBlock(field)"
                                @focusin.stop="selectBlock(field)"
                                :class="[
                                  isBlockSelected(field?.id) ? 'studio-block-selected' : '',
                                  (field?.type === 'textarea' && subFIdx === ((subPane.fields || []).length - 1)) ? 'is-col-stretch-textarea' : ''
                                ]">
                                <div class="flex items-center justify-between gap-1 shrink-0"
                                  x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type) && isFieldLabelVisible(field)">
                                  <span @pointerdown.stop="startStudioPointerDrag($event, { kind: 'column', colBlockId: innerColId, colIdx: subIdx, fieldIdx: subFIdx, field })"
                                    class="w-4 h-5 rounded flex items-center justify-center opacity-0 group-hover/subblock:opacity-80 hover:!opacity-100 hover:bg-white/10 text-slate-400 hover:text-white cursor-grab active:cursor-grabbing select-none shrink-0 transition-opacity touch-none"
                                    title="Arrastra para mover este bloque">
                                    <i data-lucide="grip-vertical" class="w-3 h-3"></i>
                                  </span>
                                  <input type="text" x-model="field.label"
                                    :data-studio-label-input="field.id"
                                    @focus="editingEmptyLabelId = field.id"
                                    @blur="handleLabelBlur(field)"
                                    @keydown.enter.prevent="$el.blur()"
                                    @input="$store.characters.scheduleAutoSave()"
                                    placeholder="Campo..."
                                    class="no-multiline flex-1 min-w-0 bg-transparent border-none text-[11.5px] font-semibold focus:outline-none placeholder-white/25"
                                    style="color: var(--wiki-text-main, #f1f5f9);" />
                                  <div class="flex items-center gap-0.5 shrink-0">
                                    <span x-show="$store.characters.isStudioFieldLocked(field)" x-cloak
                                      class="text-amber-300/85 shrink-0" title="Bloque protegido">
                                      <i data-lucide="lock" class="w-3 h-3"></i>
                                    </span>
                                    <button type="button"
                                      data-studio-nested-delete="true"
                                      @click.stop="$store.characters.removeStudioColumnField(innerColId, subIdx, subFIdx)"
                                      class="p-0.5 rounded opacity-0 group-hover/subblock:opacity-75 hover:!opacity-100 hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer transition-opacity"
                                      title="Eliminar bloque">
                                      <i data-lucide="trash-2" class="w-3 h-3"></i>
                                    </button>
                                  </div>
                                </div>
                                <!-- Píldora compacta interna arriba-derecha cuando no hay etiqueta (sin solapar el bloque superior) -->
                                <div x-show="!$store.characters.studioReadOnly && !['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type) && !isFieldLabelVisible(field)" x-cloak
                                  data-studio-empty-label-bar="true"
                                  class="absolute top-1.5 right-1.5 z-20 inline-flex items-center gap-0.5 rounded-md px-1 py-0.5 border shadow-md backdrop-blur-sm opacity-0 pointer-events-none group-hover/subblock:opacity-100 group-hover/subblock:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto transition-opacity"
                                  :class="(isBlockSelected(field?.id) || $store.characters.isStudioFieldLocked(field)) ? '!opacity-95 !pointer-events-auto' : ''"
                                  style="background: color-mix(in srgb, var(--wiki-bg-panel, #16181f) 90%, transparent); border-color: var(--wiki-border, rgba(255,255,255,0.14));">
                                  <span @pointerdown.stop="startStudioPointerDrag($event, { kind: 'column', colBlockId: innerColId, colIdx: subIdx, fieldIdx: subFIdx, field })"
                                    class="w-4 h-4 rounded inline-flex items-center justify-center hover:bg-white/10 text-slate-400 hover:text-white cursor-grab active:cursor-grabbing select-none shrink-0 touch-none"
                                    title="Arrastra para mover este bloque">
                                    <i data-lucide="grip-vertical" class="w-3 h-3"></i>
                                  </span>
                                  <button type="button"
                                    data-studio-add-label-btn="true"
                                    @click.stop="openEmptyLabelEditor(field)"
                                    class="px-1 py-0 text-[10px] font-medium leading-4 rounded hover:bg-white/10 text-slate-200 hover:text-white cursor-pointer transition-colors"
                                    title="Añadir título a este campo">
                                    + Etiqueta
                                  </button>
                                  <span x-show="$store.characters.isStudioFieldLocked(field)" x-cloak
                                    class="w-4 h-4 inline-flex items-center justify-center text-amber-300/85 shrink-0" title="Bloque protegido">
                                    <i data-lucide="lock" class="w-2.5 h-2.5"></i>
                                  </span>
                                  <button type="button"
                                    data-studio-nested-delete="true"
                                    @click.stop="$store.characters.removeStudioColumnField(innerColId, subIdx, subFIdx)"
                                    class="w-4 h-4 rounded inline-flex items-center justify-center hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer transition-colors"
                                    title="Eliminar bloque">
                                    <i data-lucide="trash-2" class="w-3 h-3"></i>
                                  </button>
                                </div>
                                ${renderStudioBlockTemplates('studio', 'studioTab', 'isDraggingStudioImg', { nested: true, scope: { colBlockId: 'innerColId', colIdx: 'subIdx', fieldIdx: 'subFIdx' } })}
                              </div>
                            </template>
                            <button type="button" @click.stop="openSidebarForColumn(innerColId, subIdx, null)"
                              class="w-full py-1 mt-auto rounded border border-dashed text-[10px] opacity-60 hover:opacity-100 cursor-pointer flex items-center justify-center gap-1 shrink-0"
                              style="border-color: var(--wiki-border, rgba(255,255,255,0.12)); color: var(--wiki-text-muted);">
                              <i data-lucide="plus" class="w-3 h-3"></i><span>Bloque</span>
                            </button>
                          </div>
                          <template x-if="subIdx < (field.columns || []).length - 1">
                            <div class="studio-col-divider"
                              @mousedown.prevent.stop="startColDividerResize(innerColId, subIdx, $event, $el.closest('.studio-columns-row'))"
                              @dblclick.prevent.stop="$store.characters.resetColumnsBlockWidths(innerColId)"></div>
                          </template>
                        </div>
                      </template>
                    </div>
                  </div>
                </template>`
              : ''
          }

          <template x-if="field?.type !== 'columns'">
            <div class="studio-cblock-body relative">
              <!-- Cabecera limpia de bloque hijo (se colapsa a 0px si la etiqueta está vacía para paridad 1:1 con Ficha B) -->
              <div class="flex items-center gap-1 mb-1 shrink-0"
                x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type) && isFieldLabelVisible(field)">
                <span @pointerdown.stop="startStudioPointerDrag($event, { kind: 'column', colBlockId, colIdx, fieldIdx: cFieldIdx, field })"
                  class="w-4 h-5 rounded flex items-center justify-center opacity-0 group-hover/cblock:opacity-80 hover:!opacity-100 hover:bg-white/10 text-slate-400 hover:text-white cursor-grab active:cursor-grabbing select-none shrink-0 transition-opacity touch-none"
                  title="Arrastra para mover este bloque dentro o fuera del contenedor">
                  <i data-lucide="grip-vertical" class="w-3 h-3"></i>
                </span>
                <input type="text"
                  x-model="field.label"
                  :data-studio-focus="field.id"
                  :data-studio-label-input="field.id"
                  @focus="editingEmptyLabelId = field.id"
                  @blur="handleLabelBlur(field)"
                  @keydown.enter.prevent="$el.blur()"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Nombre del campo..."
                  class="no-multiline flex-1 min-w-[60px] bg-transparent border-none text-xs font-semibold tracking-wide focus:outline-none placeholder-white/25"
                  style="color: var(--wiki-text-main, #f1f5f9);" />
                <div class="flex items-center gap-0.5 shrink-0">
                  <span x-show="$store.characters.isStudioFieldLocked(field)" x-cloak
                    class="text-amber-300/85 shrink-0" title="Bloque protegido (gestionable desde la cinta superior)">
                    <i data-lucide="lock" class="w-3 h-3"></i>
                  </span>
                  <button type="button"
                    data-studio-nested-delete="true"
                    @click.stop="$store.characters.removeStudioColumnField(colBlockId, colIdx, cFieldIdx)"
                    class="p-0.5 rounded opacity-0 group-hover/cblock:opacity-75 hover:!opacity-100 hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer transition-opacity"
                    title="Eliminar bloque">
                    <i data-lucide="trash-2" class="w-3 h-3"></i>
                  </button>
                </div>
              </div>

              <!-- Píldora compacta interna arriba-derecha cuando la etiqueta está vacía (sin solapar bloques vecinos) -->
              <div x-show="!$store.characters.studioReadOnly && !['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type) && !isFieldLabelVisible(field)" x-cloak
                data-studio-empty-label-bar="true"
                class="absolute top-1.5 right-1.5 z-20 inline-flex items-center gap-0.5 rounded-md px-1 py-0.5 border shadow-md backdrop-blur-sm opacity-0 pointer-events-none group-hover/cblock:opacity-100 group-hover/cblock:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto transition-opacity"
                :class="(isBlockSelected(field?.id) || $store.characters.isStudioFieldLocked(field)) ? '!opacity-95 !pointer-events-auto' : ''"
                style="background: color-mix(in srgb, var(--wiki-bg-panel, #16181f) 90%, transparent); border-color: var(--wiki-border, rgba(255,255,255,0.14));">
                <span @pointerdown.stop="startStudioPointerDrag($event, { kind: 'column', colBlockId, colIdx, fieldIdx: cFieldIdx, field })"
                  class="w-4 h-4 rounded inline-flex items-center justify-center hover:bg-white/10 text-slate-400 hover:text-white cursor-grab active:cursor-grabbing select-none shrink-0 touch-none"
                  title="Arrastra para mover este bloque dentro o fuera del contenedor">
                  <i data-lucide="grip-vertical" class="w-3 h-3"></i>
                </span>
                <button type="button"
                  data-studio-add-label-btn="true"
                  @click.stop="openEmptyLabelEditor(field)"
                  class="px-1 py-0 text-[10px] font-medium leading-4 rounded hover:bg-white/10 text-slate-200 hover:text-white cursor-pointer transition-colors"
                  title="Añadir título a este campo">
                  + Etiqueta
                </button>
                <span x-show="$store.characters.isStudioFieldLocked(field)" x-cloak
                  class="w-4 h-4 inline-flex items-center justify-center text-amber-300/85 shrink-0" title="Bloque protegido (gestionable desde la cinta superior)">
                  <i data-lucide="lock" class="w-2.5 h-2.5"></i>
                </span>
                <button type="button"
                  data-studio-nested-delete="true"
                  @click.stop="$store.characters.removeStudioColumnField(colBlockId, colIdx, cFieldIdx)"
                  class="w-4 h-4 rounded inline-flex items-center justify-center hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer transition-colors"
                  title="Eliminar bloque">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              </div>

              <!-- Tirador compacto de arrastre + borrado discreto para bloques inline (heading/text/callout/divider/accent_bar) -->
              <div class="studio-cblock-content flex items-start gap-1">
                <span x-show="['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type)"
                  @pointerdown.stop="startStudioPointerDrag($event, { kind: 'column', colBlockId, colIdx, fieldIdx: cFieldIdx, field })"
                  class="w-4 h-5 mt-0.5 rounded flex items-center justify-center opacity-0 group-hover/cblock:opacity-80 hover:!opacity-100 hover:bg-white/10 text-slate-400 hover:text-white cursor-grab active:cursor-grabbing select-none shrink-0 touch-none"
                  title="Arrastra para mover este bloque">
                  <i data-lucide="grip-vertical" class="w-3 h-3"></i>
                </span>
                <div class="studio-cblock-inner flex-1 min-w-0">
                  ${renderStudioBlockTemplates('studio', 'studioTab', 'isDraggingStudioImg', { nested: true })}
                </div>
                <button type="button"
                  x-show="['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type)"
                  data-studio-nested-delete="true"
                  @click.stop="$store.characters.removeStudioColumnField(colBlockId, colIdx, cFieldIdx)"
                  class="w-5 h-5 mt-0.5 rounded flex items-center justify-center opacity-0 group-hover/cblock:opacity-75 hover:!opacity-100 hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer shrink-0 transition-opacity"
                  title="Eliminar bloque">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              </div>
            </div>
          </template>
        </div>
      </template>
    </div>

    <!-- ESTADO VACÍO DEL CONTENEDOR -->
    <div x-show="(${listExpr}).length === 0"
      class="flex-1 min-h-[72px] rounded-lg border border-dashed flex flex-col items-center justify-center gap-1.5 p-3 text-center"
      style="border-color: var(--wiki-border, rgba(255,255,255,0.12));">
      <span class="text-[11px] opacity-60" style="color: var(--wiki-text-muted);">
        ${emptyHint}
      </span>
      <button type="button"
        @click.stop="openSidebarForColumn(colBlockId, colIdx, null)"
        data-col-add-block="true"
        class="wiki-flat-btn !py-1 !px-2 text-[11px] whitespace-nowrap">
        <i data-lucide="plus" class="w-3 h-3 shrink-0" :style="\`color: \${accentColor};\`"></i>
        <span>Añadir bloque</span>
      </button>
    </div>

    <!-- PIE DISCRETO PARA APILAR MÁS BLOQUES DENTRO -->
    <div x-show="(${listExpr}).length > 0" class="pt-2 mt-1">
      <button type="button"
        @click.stop="openSidebarForColumn(colBlockId, colIdx, (${listExpr}).length - 1)"
        data-col-add-block="true"
        class="w-full py-1 rounded-lg border border-dashed flex items-center justify-center gap-1 text-[10.5px] opacity-0 group-hover/colpane:opacity-75 hover:!opacity-100 cursor-pointer transition-opacity"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.12)); color: var(--wiki-text-muted);">
        <i data-lucide="plus" class="w-3 h-3"></i>
        <span>Bloque</span>
      </button>
    </div>
  `;
}

export function renderCustomSectionStudio(): string {
  const blockRowHtml = renderSidebarBlockRow();

  return `<!-- ==============================================================
     ESTUDIO DE SECCIÓN ESTILO TALLY (PANTALLA COMPLETA · MONTAJE DIFERIDO)
     ============================================================== -->
<template x-if="$store.characters.studioOpen">
<div id="custom-section-studio"
  x-show="$store.characters.studioOpen"
  x-cloak
  x-transition:enter="transition ease-out duration-200"
  x-transition:enter-start="opacity-0 translate-y-2"
  x-transition:enter-end="opacity-100 translate-y-0"
  x-transition:leave="transition ease-in duration-150"
  x-transition:leave-start="opacity-100 translate-y-0"
  x-transition:leave-end="opacity-0 translate-y-2"
  x-data="{
    sidebarOpen: false,
    ribbonTab: 'home',
    ribbonCollapsed: false,
    ribbonFontSizeOpen: false,
    ribbonLineHeightOpen: false,
    ribbonTip: { open: false, title: '', desc: '', hint: '', x: 0, y: 0 },
    selectedBlockRef: null,
    selectedBlockIds: [],
    bulkMoveMenuOpen: false,
    editingEmptyLabelId: null,
    lastFocusedInputEl: null,
    sidebarQuery: '',
    sidebarInsertAfter: null,
    sidebarColTarget: null,
    sidebarShowRpg: false,
    draggingCatalogBlockId: null,
    canvasDropActive: false,
    freeText: '',
    slashOpen: false,
    slashQuery: '',
    slashInsertAfter: null,
    slashReplaceIdx: null,
    slashColTarget: null,
    slashActiveIdx: 0,
    showRpgBlocks: false,
    draggedIdx: null,
    draggedColRef: null,
    dragOverIdx: null,
    dragOverPos: null,
    dragOverFullRow: false,
    dragRowLineTop: 0,
    dragOverCol: null,
    dragArmedIdx: null,
    dragArmedColKey: null,
    isDraggingStudioImg: null,
    resizingIdx: null,
    resizeStartX: 0,
    resizeStartWidthPx: 0,
    resizeGridWidthPx: 0,
    resizeUndoPushed: false,
    colResizing: null,
    widthMenuIdx: null,
    get studioTab() { return $store.characters.getStudioTab(); },
    get studioFields() { return $store.characters.getStudioFields(); },
    get hasTrailingEmptyTextBlock() {
      const list = this.studioFields;
      if (!list.length) return false;
      const last = list[list.length - 1];
      return Boolean(last && last.type === 'text_block' && !(last.value || '').trim());
    },
    get accentColor() { return this.studioTab?.accentColor || 'var(--wiki-accent, #C8AA6E)'; },
    selectBlock(field, ev = null) {
      if (!field || !field.id) return;
      const isMultiGesture = Boolean(ev && (ev.shiftKey || ev.ctrlKey || ev.metaKey));
      if (isMultiGesture) {
        const tag = ev?.target?.tagName;
        if (ev?.shiftKey && tag !== 'INPUT' && tag !== 'TEXTAREA' && !ev?.target?.isContentEditable) {
          ev.preventDefault();
        }
        const set = new Set(Array.isArray(this.selectedBlockIds) ? this.selectedBlockIds : []);
        if (set.size === 0 && this.selectedBlockRef?.fieldId) {
          set.add(this.selectedBlockRef.fieldId);
        }
        if (set.has(field.id)) {
          set.delete(field.id);
        } else {
          set.add(field.id);
        }
        this.selectedBlockIds = Array.from(set);
        const lastId = this.selectedBlockIds[this.selectedBlockIds.length - 1] || null;
        this.selectedBlockRef = lastId ? { fieldId: lastId } : null;
        this.bulkMoveMenuOpen = false;
        this.$nextTick(() => {
          const rib = document.getElementById('studio-ribbon');
          if (rib) window.lucide?.createIcons?.({ root: rib });
        });
        return;
      }

      // Clic normal (sin Shift/Ctrl): si ya hay multi-selección activa y solo vino un focusin sin evento, no destruirla
      if (!ev && Array.isArray(this.selectedBlockIds) && this.selectedBlockIds.length > 1 && this.selectedBlockIds.includes(field.id)) {
        return;
      }

      this.selectedBlockIds = [];
      this.bulkMoveMenuOpen = false;
      if (this.selectedBlockRef?.fieldId !== field.id) {
        this.selectedBlockRef = { fieldId: field.id };
        this.$nextTick(() => {
          const rib = document.getElementById('studio-ribbon');
          if (rib) window.lucide?.createIcons?.({ root: rib });
        });
      }
    },
    clearSelectedBlock() {
      this.selectedBlockRef = null;
      this.selectedBlockIds = [];
      this.bulkMoveMenuOpen = false;
    },
    isBlockSelected(fieldId) {
      if (!fieldId) return false;
      if (Array.isArray(this.selectedBlockIds) && this.selectedBlockIds.includes(fieldId)) return true;
      return this.selectedBlockRef?.fieldId === fieldId;
    },
    get studioBulkSelectionCount() {
      return Array.isArray(this.selectedBlockIds) ? this.selectedBlockIds.length : 0;
    },
    get studioBulkTargets() {
      if (this.studioBulkSelectionCount < 1) return [];
      return $store.characters.getStudioMoveTargets(this.selectedBlockIds) || [];
    },
    bulkWrapInNewCard() {
      if (this.studioBulkSelectionCount < 1) return;
      const newCardId = $store.characters.wrapStudioFieldsInNewCard(this.selectedBlockIds);
      this.clearSelectedBlock();
      if (newCardId) this.selectedBlockRef = { fieldId: newCardId };
    },
    bulkMoveToTarget(target) {
      if (!target || this.studioBulkSelectionCount < 1) return;
      const moved = $store.characters.moveStudioFieldsBulkToContainer(this.selectedBlockIds, target.id, target.colIdx ?? null);
      if (moved > 0) this.clearSelectedBlock();
    },
    bulkDuplicateSelected() {
      if (this.studioBulkSelectionCount < 1) return;
      const newIds = $store.characters.duplicateStudioFieldsBulk(this.selectedBlockIds);
      if (Array.isArray(newIds) && newIds.length > 0) {
        this.selectedBlockIds = newIds;
        this.selectedBlockRef = { fieldId: newIds[newIds.length - 1] };
      }
    },
    bulkRemoveSelected() {
      if (this.studioBulkSelectionCount < 1) return;
      $store.characters.removeStudioFieldsBulk(this.selectedBlockIds);
      this.clearSelectedBlock();
    },
    get selectedBlockMeta() {
      const fid = this.selectedBlockRef?.fieldId;
      if (!fid) return null;
      const rootList = this.studioFields || [];
      for (let i = 0; i < rootList.length; i++) {
        const f = rootList[i];
        if (!f) continue;
        if (f.id === fid) return { field: f, scope: 'root', fIndex: i };
        if (f.type === 'columns' && Array.isArray(f.columns)) {
          for (let c = 0; c < f.columns.length; c++) {
            const cFields = f.columns[c]?.fields || [];
            const ci = cFields.findIndex(x => x?.id === fid);
            if (ci !== -1) return { field: cFields[ci], scope: 'nested', colBlockId: f.id, colIdx: c, fieldIdx: ci, parentType: 'columns' };
          }
        } else if ((f.type === 'toggle' || f.type === 'card') && Array.isArray(f.fields)) {
          for (let ci = 0; ci < f.fields.length; ci++) {
            const child = f.fields[ci];
            if (!child) continue;
            if (child.id === fid) return { field: child, scope: 'nested', colBlockId: f.id, colIdx: null, fieldIdx: ci, parentType: f.type };
            if (child.type === 'columns' && Array.isArray(child.columns)) {
              for (let sc = 0; sc < child.columns.length; sc++) {
                const sFields = child.columns[sc]?.fields || [];
                const si = sFields.findIndex(x => x?.id === fid);
                if (si !== -1) return { field: sFields[si], scope: 'nested', colBlockId: child.id, colIdx: sc, fieldIdx: si, parentType: 'columns' };
              }
            }
          }
        } else if (f.type === 'tabs' && Array.isArray(f.tabs)) {
          for (let p = 0; p < f.tabs.length; p++) {
            const pFields = f.tabs[p]?.fields || [];
            for (let pi = 0; pi < pFields.length; pi++) {
              const child = pFields[pi];
              if (!child) continue;
              if (child.id === fid) return { field: child, scope: 'nested', colBlockId: f.id, colIdx: p, fieldIdx: pi, parentType: 'tabs' };
              if (child.type === 'columns' && Array.isArray(child.columns)) {
                for (let sc = 0; sc < child.columns.length; sc++) {
                  const sFields = child.columns[sc]?.fields || [];
                  const si = sFields.findIndex(x => x?.id === fid);
                  if (si !== -1) return { field: sFields[si], scope: 'nested', colBlockId: child.id, colIdx: sc, fieldIdx: si, parentType: 'columns' };
                }
              }
            }
          }
        }
      }
      return null;
    },
    get selectedField() {
      return this.selectedBlockMeta?.field || null;
    },
    get selectedBlockSupportsWidth() {
      const meta = this.selectedBlockMeta;
      if (!meta || !meta.field) return false;
      if (['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix', 'columns', 'collection', 'tabs'].includes(meta.field.type)) return false;
      if (meta.scope === 'root') return true;
      return meta.parentType === 'card' || meta.parentType === 'tabs';
    },
    get selectedBlockSupportsTypography() {
      return ['heading', 'text_block', 'textarea', 'input', 'callout'].includes(this.selectedField?.type);
    },
    getSelectedFontSizePx() {
      const f = this.selectedField;
      if (!f) return 14;
      if (Number.isFinite(Number(f.fontSizePx)) && Number(f.fontSizePx) >= 9) return Math.round(Number(f.fontSizePx));
      if (f.type === 'heading') {
        const lvl = Number(f.level) || 1;
        return lvl === 1 ? 20 : (lvl === 2 ? 18 : 12);
      }
      if (f.fontSize === 'sm') return 12;
      if (f.fontSize === 'lg') return 16;
      return f.type === 'callout' ? 12 : 14;
    },
    setSelectedFontSizePx(raw) {
      const f = this.selectedField;
      if (!f || !this.selectedBlockSupportsTypography) return;
      const n = Math.max(9, Math.min(72, Math.round(Number(raw) || 14)));
      f.fontSizePx = n;
      $store.characters.scheduleAutoSave();
    },
    stepSelectedFontSize(delta) {
      if (!this.selectedBlockSupportsTypography) return;
      this.setSelectedFontSizePx(this.getSelectedFontSizePx() + Number(delta || 0));
    },
    getSelectedLineHeightLabel() {
      const lh = Number(this.selectedField?.lineHeight);
      if (Number.isFinite(lh) && lh >= 1) return String(lh);
      return '1.5';
    },
    setSelectedLineHeight(raw) {
      const f = this.selectedField;
      if (!f || !this.selectedBlockSupportsTypography) return;
      const n = Math.max(1.0, Math.min(3.0, Math.round(Number(raw) * 100) / 100));
      f.lineHeight = n;
      $store.characters.scheduleAutoSave();
    },
    showRibbonTip(el, title, desc = '', hint = '') {
      if (!el || !title) return;
      const rect = el.getBoundingClientRect();
      const ribbonEl = el.closest?.('#studio-ribbon');
      const ribbonBottom = ribbonEl ? ribbonEl.getBoundingClientRect().bottom : rect.bottom;
      const tipWidth = 236;
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const idealX = rect.left + (rect.width / 2) - (tipWidth / 2);
      const clampedX = Math.max(12, Math.min(vw - tipWidth - 12, idealX));
      this.ribbonTip = {
        open: true,
        title: String(title || ''),
        desc: String(desc || ''),
        hint: String(hint || ''),
        x: Math.round(clampedX),
        y: Math.round(Math.max(rect.bottom, ribbonBottom) + 6),
      };
    },
    hideRibbonTip() {
      if (this.ribbonTip.open) this.ribbonTip.open = false;
    },
    getRibbonShortLabel(blk) {
      if (!blk) return '';
      const map = {
        input: 'Corta',
        textarea: 'Larga',
        badge_select: 'Etiquetas',
        dropdown: 'Lista',
        checklist: 'Checklist',
        number: 'Número',
        meter: 'Medidor',
        scale: 'Escala',
        rating: 'Estrellas',
        ranking: 'Ranking',
        matrix: 'Tabla',
        date: 'Fecha',
        collection: 'Colección',
        color_palette: 'Paleta',
        heading: 'Título H1',
        heading2: 'Subtítulo',
        heading3: 'H3',
        text_block: 'Párrafo',
        callout: 'Nota',
        columns: 'Columnas',
        card: 'Tarjeta',
        toggle: 'Acordeón',
        tabs: 'Fases',
        divider: 'Divisor',
        spacer: 'Espacio',
        accent_bar: 'Barra',
        image: 'Imagen',
        gallery: 'Galería',
        link: 'Enlace',
        video: 'Video',
        audio: 'Audio',
        char_link: '@Ficha',
        rarity: 'Rareza',
        time_cost: 'Tiempos',
      };
      if (map[blk.id]) return map[blk.id];
      const clean = String(blk.label || '').split('/')[0].trim();
      return clean.length > 12 ? clean.slice(0, 11) + '…' : clean;
    },
    get selectedBlockTypeLabel() {
      const f = this.selectedField;
      if (!f) return '';
      const map = {
        heading: 'Encabezado H' + (f.level || 1),
        text_block: 'Texto libre',
        callout: 'Nota destacada',
        input: 'Respuesta corta',
        textarea: 'Respuesta larga',
        image: 'Imagen / GIF',
        card: 'Tarjeta',
        columns: 'Columnas',
        toggle: 'Acordeón',
        tabs: 'Fases / Pestañas',
        link: 'Enlace',
        audio: 'Audio',
        video: 'Video',
        gallery: 'Galería',
        badge_select: 'Etiquetas',
        dropdown: 'Desplegable',
        checklist: 'Checklist',
        number: 'Número',
        scale: 'Escala',
        rating: 'Puntuación',
        ranking: 'Ranking',
        matrix: 'Tabla',
        date: 'Fecha',
        collection: 'Colección',
        color_palette: 'Paleta',
        char_link: 'Vínculo @ficha',
        accent_bar: 'Barra de acento',
        divider: 'Divisor',
        spacer: 'Espaciador',
      };
      return map[f.type] || 'Bloque';
    },
    captureFocusedInput(e) {
      const t = e?.target;
      if (!t || !['INPUT', 'TEXTAREA'].includes(t.tagName)) return;
      if (t.closest('#studio-block-sidebar') || t.closest('#studio-ribbon')) return;
      this.lastFocusedInputEl = t;
    },
    toggleSelectedTypography(prop) {
      const f = this.selectedField;
      if (!f || !this.selectedBlockSupportsTypography) return;
      if (!['textBold', 'textItalic', 'textUnderline', 'textStrike'].includes(prop)) return;
      f[prop] = !f[prop];
      $store.characters.scheduleAutoSave();
    },
    getRibbonColorSwatch() {
      const f = this.selectedField;
      if (!f) return this.accentColor;
      if (f.type === 'card') return f.cardColor || this.accentColor;
      if (f.type === 'tabs') return f.tabsColor || this.accentColor;
      if (['heading', 'callout', 'accent_bar'].includes(f.type)) return f.barColor || this.accentColor;
      if (f.textColor) return f.textColor;
      return this.accentColor;
    },
    getRibbonColorTooltip() {
      const f = this.selectedField;
      if (!f) return 'Selecciona un bloque para cambiar su color';
      if (f.type === 'card') return 'Color de esta tarjeta';
      if (f.type === 'tabs') return 'Color de estas pestañas';
      if (['heading', 'callout', 'accent_bar'].includes(f.type)) return 'Color de este bloque';
      return 'Color del texto de este bloque';
    },
    get hasCustomSelectedColor() {
      const f = this.selectedField;
      if (!f) return false;
      if (f.type === 'card') return Boolean(f.cardColor);
      if (f.type === 'tabs') return Boolean(f.tabsColor);
      if (['heading', 'callout', 'accent_bar'].includes(f.type)) return Boolean(f.barColor);
      return Boolean(f.textColor);
    },
    resetSelectedColor() {
      const f = this.selectedField;
      if (!f) return;
      if (f.type === 'card') $store.characters.setStudioCardColor(f, '');
      else if (f.type === 'tabs') $store.characters.setStudioTabsColor(f, '');
      else if (['heading', 'callout', 'accent_bar'].includes(f.type)) $store.characters.setStudioBarColor(f, '');
      else {
        f.textColor = '';
        $store.characters.scheduleAutoSave();
      }
    },
    openRibbonColorPicker(triggerEl) {
      const f = this.selectedField;
      if (!f) return;
      if (f.type === 'card') {
        this.openStudioColorPicker(triggerEl, {
          channelKey: 'card_' + f.id,
          label: 'Color de Tarjeta',
          defaultColor: '#C8AA6E',
          getHex: () => f.cardColor || '',
          setHex: (c) => $store.characters.setStudioCardColor(f, c)
        });
        return;
      }
      if (f.type === 'tabs') {
        this.openStudioColorPicker(triggerEl, {
          channelKey: 'tabs_' + f.id,
          label: 'Color de Pestañas',
          defaultColor: '#C8AA6E',
          getHex: () => f.tabsColor || '',
          setHex: (c) => $store.characters.setStudioTabsColor(f, c)
        });
        return;
      }
      if (['heading', 'callout', 'accent_bar'].includes(f.type)) {
        this.openStudioColorPicker(triggerEl, {
          channelKey: 'ribbon_bar_' + f.id,
          label: f.type === 'heading' ? ('Color de H' + (f.level || 1)) : 'Color del bloque',
          defaultColor: this.studioTab?.accentColor || '#C8AA6E',
          getHex: () => f.barColor || '',
          setHex: (c) => $store.characters.setStudioBarColor(f, c)
        });
        return;
      }
      this.openStudioColorPicker(triggerEl, {
        channelKey: 'ribbon_text_' + f.id,
        label: 'Color de texto',
        defaultColor: '#f1f5f9',
        getHex: () => f.textColor || '',
        setHex: (c) => {
          f.textColor = c || '';
          $store.characters.scheduleAutoSave();
        }
      });
    },
    setSelectedFieldWidth(widthId) {
      const meta = this.selectedBlockMeta;
      if (!meta) return;
      if (meta.scope === 'root') {
        $store.characters.setStudioFieldWidth(meta.fIndex, widthId);
      } else {
        $store.characters.setStudioContainerChildWidth(meta.colBlockId, meta.colIdx, meta.fieldIdx, widthId);
      }
    },
    toggleSelectedBreakAfter() {
      const meta = this.selectedBlockMeta;
      if (meta?.scope === 'root') {
        $store.characters.toggleStudioFieldBreakAfter(meta.fIndex);
      }
    },
    duplicateSelectedBlock() {
      const meta = this.selectedBlockMeta;
      if (!meta) return;
      if (meta.scope === 'root') {
        $store.characters.duplicateStudioField(meta.fIndex);
      } else {
        $store.characters.duplicateStudioColumnField(meta.colBlockId, meta.colIdx, meta.fieldIdx);
      }
    },
    removeSelectedBlock() {
      const meta = this.selectedBlockMeta;
      if (!meta) return;
      this.clearSelectedBlock();
      if (meta.scope === 'root') {
        $store.characters.removeStudioField(meta.fIndex);
      } else {
        $store.characters.removeStudioColumnField(meta.colBlockId, meta.colIdx, meta.fieldIdx);
      }
    },
    triggerSelectedImageUpload() {
      const f = this.selectedField;
      if (!f || f.type !== 'image') return;
      const inp = document.querySelector('[data-studio-img-input=&quot;' + f.id + '&quot;]');
      if (inp) inp.click();
    },
    get isTargetingColumn() { return Boolean(this.sidebarColTarget); },
    get isTargetingColumnsCapableContainer() {
      if (!this.sidebarColTarget?.colBlockId) return false;
      const found = $store.characters._findContainerRecursive(this.studioFields, this.sidebarColTarget.colBlockId);
      const t = found?.container?.type;
      return t === 'card' || t === 'tabs';
    },
    get isSlashTargetingColumn() { return Boolean(this.slashColTarget); },
    get hasActiveDrag() { return Boolean(this.draggingCatalogBlockId || this.draggedIdx !== null || this.draggedColRef); },
    get isDraggingContainer() {
      const activeType = this.getActiveDragBlockType();
      return Boolean(activeType && $store.characters.isStudioContainer(activeType));
    },
    getActiveDragBlockType() {
      if (this.draggingCatalogBlockId) {
        if (this.draggingCatalogBlockId === 'heading2' || this.draggingCatalogBlockId === 'heading3') return 'heading';
        return this.draggingCatalogBlockId;
      }
      if (this.draggedIdx !== null) return this.studioFields[this.draggedIdx]?.type || null;
      if (this.draggedColRef) {
        const res = $store.characters._resolveStudioContainerList(this.draggedColRef.colBlockId, this.draggedColRef.colIdx);
        return res?.list?.[this.draggedColRef.fieldIdx]?.type || null;
      }
      return null;
    },
    canDropIntoContainer(colBlockId) {
      const srcType = this.getActiveDragBlockType();
      if (!srcType) return false;
      const found = $store.characters._findContainerRecursive(this.studioFields, colBlockId);
      if (!found?.container) return false;
      if (this.draggedIdx !== null && this.studioFields[this.draggedIdx]?.id === colBlockId) return false;
      return $store.characters._canContainerAcceptBlock(found.container.type, srcType);
    },
    openStudioColorPicker(triggerEl, cfg) {
      window.dispatchEvent(new CustomEvent('wimsf-studio-color-open', { detail: { triggerEl, cfg } }));
    },
    getSidebarColTargetLabel() {
      if (!this.sidebarColTarget) return '';
      const { colBlockId, colIdx } = this.sidebarColTarget;
      const found = $store.characters._findContainerRecursive(this.studioFields, colBlockId);
      const target = found?.container;
      if (colIdx === 'template') return target?.label ? 'Tarjeta «' + target.label + '»' : 'Molde de tarjeta';
      if (target?.type === 'tabs') {
        const pane = target.tabs?.[colIdx] || $store.characters.getStudioTabsActivePane(target);
        return pane?.label ? 'Pestaña «' + pane.label + '»' : 'Pestaña';
      }
      if (colIdx !== null && colIdx !== undefined) return 'Columna ' + (colIdx + 1);
      if (target?.type === 'toggle') return target.label ? 'Acordeón «' + target.label + '»' : 'Acordeón';
      if (target?.type === 'card') return target.label ? 'Tarjeta «' + target.label + '»' : 'Tarjeta';
      return 'Contenedor';
    },
    get sidebarSearchResults() {
      const q = (this.sidebarQuery || '').trim();
      if (!q) return [];
      return $store.characters.getStudioCatalog(q, true, this.isTargetingColumn);
    },
    get filteredBlocks() {
      const q = (this.slashQuery || '').replace(/^\\/+/, '').trim();
      if (q) return $store.characters.getStudioCatalog(q, true, this.isSlashTargetingColumn);
      return $store.characters.getStudioCoreBlocks(this.isSlashTargetingColumn);
    },
    get visiblePaletteBlocks() {
      const q = (this.slashQuery || '').replace(/^\\/+/, '').trim();
      if (q) return this.filteredBlocks;
      return this.showRpgBlocks
        ? [...$store.characters.getStudioCoreBlocks(this.isSlashTargetingColumn), ...$store.characters.getStudioRpgBlocks()]
        : $store.characters.getStudioCoreBlocks(this.isSlashTargetingColumn);
    },
    getActiveDragSource() {
      if (this.draggingCatalogBlockId) return { kind: 'catalog', blockId: this.draggingCatalogBlockId };
      if (this.draggedColRef) return { kind: 'column', ...this.draggedColRef };
      if (this.draggedIdx !== null) return { kind: 'root', index: this.draggedIdx };
      return null;
    },
    resetDragState() {
      this.draggedIdx = null;
      this.draggedColRef = null;
      this.draggingCatalogBlockId = null;
      this.dragOverIdx = null;
      this.dragOverPos = null;
      this.dragOverFullRow = false;
      this.dragRowLineTop = 0;
      this.dragOverCol = null;
      this.dragArmedIdx = null;
      this.dragArmedColKey = null;
      this.canvasDropActive = false;
    },
    startColDividerResize(colBlockId, dividerIdx, event, rowEl) {
      if (!rowEl) return;
      const found = $store.characters._findStudioColumnsBlock(colBlockId);
      const colBlock = found?.colBlock;
      if (!colBlock || !Array.isArray(colBlock.columns) || dividerIdx < 0 || dividerIdx >= colBlock.columns.length - 1) return;
      this.widthMenuIdx = null;
      this.colResizing = {
        colBlockId,
        dividerIdx,
        startX: event.clientX,
        rowWidth: Math.max(240, rowEl.getBoundingClientRect().width),
        initialWidths: colBlock.columns.map((c) => Number(c.width) || Math.round(100 / colBlock.columns.length)),
        undoPushed: false,
      };
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    handleColDividerMove(event) {
      if (!this.colResizing) return;
      const { colBlockId, dividerIdx, startX, rowWidth, initialWidths } = this.colResizing;
      const colCount = initialWidths.length;
      const dividersWidth = (colCount - 1) * 18;
      const usableWidth = Math.max(200, rowWidth - dividersWidth);
      const deltaPct = ((event.clientX - startX) / usableWidth) * 100;
      const pairSum = initialWidths[dividerIdx] + initialWidths[dividerIdx + 1];
      const [nextLeft, nextRight] = $store.characters.snapStudioColumnPair(
        initialWidths[dividerIdx] + deltaPct,
        pairSum,
        colCount
      );
      const nextWidths = [...initialWidths];
      nextWidths[dividerIdx] = nextLeft;
      nextWidths[dividerIdx + 1] = nextRight;

      const found = $store.characters._findStudioColumnsBlock(colBlockId);
      const colBlock = found?.colBlock;
      if (!colBlock || !Array.isArray(colBlock.columns)) return;
      const changed = colBlock.columns.some((c, i) => Math.round(c.width) !== nextWidths[i]);
      if (changed) {
        if (!this.colResizing.undoPushed) {
          $store.characters.pushStudioUndoSnapshot('Ajustar ancho de columnas');
          this.colResizing.undoPushed = true;
        }
        $store.characters.setColumnsBlockWidths(colBlockId, nextWidths, true);
      }
    },
    endColDividerResize() {
      if (!this.colResizing) return;
      this.colResizing = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    },
    startBlockResize(fIndex, event, blockEl) {
      const gridEl = document.getElementById('studio-blocks-grid');
      if (!gridEl || !blockEl) return;
      this.widthMenuIdx = null;
      this.resizingIdx = fIndex;
      this.resizeUndoPushed = false;
      this.resizeStartX = event.clientX;
      this.resizeStartWidthPx = blockEl.getBoundingClientRect().width;
      this.resizeGridWidthPx = gridEl.getBoundingClientRect().width || 720;
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
    },
    handleBlockResizeMove(event) {
      if (this.resizingIdx === null) return;
      const deltaX = event.clientX - this.resizeStartX;
      const targetRatio = (this.resizeStartWidthPx + deltaX) / Math.max(240, this.resizeGridWidthPx);
      const nextWidth = $store.characters.ratioToStudioWidth(targetRatio);
      const curField = this.studioFields[this.resizingIdx];
      if (curField && (curField.width || 'full') !== nextWidth) {
        if (!this.resizeUndoPushed) {
          $store.characters.pushStudioUndoSnapshot('Cambiar proporción del bloque');
          this.resizeUndoPushed = true;
        }
        $store.characters.setStudioFieldWidth(this.resizingIdx, nextWidth, true);
      }
    },
    endBlockResize() {
      if (this.resizingIdx === null) return;
      this.resizingIdx = null;
      this.resizeUndoPushed = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    },
    isDraggedItemFullWidth() {
      if (this.draggingCatalogBlockId) {
        return $store.characters.isStudioCatalogBlockFullWidth(this.draggingCatalogBlockId);
      }
      if (this.draggedIdx !== null) {
        return $store.characters.getStudioFieldCols(this.studioFields[this.draggedIdx]) >= 12;
      }
      if (this.draggedColRef) {
        const res = $store.characters._resolveStudioContainerList(this.draggedColRef.colBlockId, this.draggedColRef.colIdx);
        const child = res?.list?.[this.draggedColRef.fieldIdx];
        return $store.characters.getStudioFieldCols(child) >= 12;
      }
      return false;
    },
    canDropSideOnRoot(fIndex) {
      if (typeof window !== 'undefined' && window.innerWidth < 768) return false;
      if (this.isDraggingContainer) return false;
      const target = this.studioFields[fIndex];
      if (!target) return false;
      if (target.type === 'toggle' || target.type === 'card' || target.type === 'tabs') return false;
      if (this.draggedIdx !== null && this.draggedIdx === fIndex) return false;
      if (target.type === 'columns') {
        const cols = Array.isArray(target.columns) ? target.columns : [];
        if (cols.length >= 3) return false;
        if (this.draggedColRef && this.draggedColRef.colBlockId === target.id) {
          const srcPane = cols[this.draggedColRef.colIdx];
          if (!srcPane || (srcPane.fields || []).length <= 1) return false;
        }
      }
      return true;
    },
    handleBlockDragOver(fIndex, el, event) {
      if (!this.hasActiveDrag) return;
      this.canvasDropActive = false;
      this.dragOverCol = null;

      // Si el cursor sigue sobre el propio bloque arrastrado, no mostrar guía ni moverlo
      if (this.draggedIdx !== null && this.draggedIdx === fIndex) {
        this.dragOverIdx = null;
        this.dragOverPos = null;
        this.dragOverFullRow = false;
        return;
      }

      const rect = el.getBoundingClientRect();
      const targetField = this.studioFields[fIndex];

      // Si se arrastra un bloque char_link directamente sobre un campo de texto (input/textarea/callout), ofrecer acoplamiento @ficha
      if (this.getActiveDragBlockType() === 'char_link' && $store.characters.supportsCharLinksAttachment(targetField)) {
        const relY = (event.clientY - rect.top) / Math.max(1, rect.height);
        if (relY >= 0.22 && relY <= 0.78) {
          this.dragOverIdx = fIndex;
          this.dragOverPos = 'attach_char_link';
          this.dragOverFullRow = false;
          return;
        }
      }

      // Detección de arrastre a los lados (izquierda / derecha) para crear columnas reales
      if (this.canDropSideOnRoot(fIndex)) {
        const edgeRatio = targetField?.type === 'columns' ? 0.11 : 0.22;
        const relX = (event.clientX - rect.left) / Math.max(1, rect.width);
        if (relX <= edgeRatio) {
          this.dragOverIdx = fIndex;
          this.dragOverPos = 'left';
          this.dragOverFullRow = false;
          return;
        }
        if (relX >= 1 - edgeRatio) {
          this.dragOverIdx = fIndex;
          this.dragOverPos = 'right';
          this.dragOverFullRow = false;
          return;
        }
      }

      const pos = event.clientY < (rect.top + rect.height / 2) ? 'before' : 'after';

      let effectiveIdx = fIndex;
      let useFullRow = false;
      let lineTop = 0;

      // Si el bloque arrastrado es de ancho completo (ej. Separador, Encabezado, 100%),
      // encajarlo al inicio/final de toda la fila visual para no partir en dos los bloques lado a lado
      if (this.isDraggedItemFullWidth()) {
        const gridEl = document.getElementById('studio-blocks-grid');
        const items = gridEl ? Array.from(gridEl.querySelectorAll(':scope > .studio-bento-item')) : [];
        if (gridEl && items[fIndex]) {
          const gridRect = gridEl.getBoundingClientRect();
          const targetTop = rect.top;
          let rowStart = fIndex;
          let rowEnd = fIndex;
          let rowMinTop = rect.top;
          let rowMaxBottom = rect.bottom;

          for (let i = fIndex - 1; i >= 0; i--) {
            const r = items[i].getBoundingClientRect();
            if (Math.abs(r.top - targetTop) < 28) {
              rowStart = i;
              rowMinTop = Math.min(rowMinTop, r.top);
              rowMaxBottom = Math.max(rowMaxBottom, r.bottom);
            } else {
              break;
            }
          }
          for (let i = fIndex + 1; i < items.length; i++) {
            const r = items[i].getBoundingClientRect();
            if (Math.abs(r.top - targetTop) < 28) {
              rowEnd = i;
              rowMinTop = Math.min(rowMinTop, r.top);
              rowMaxBottom = Math.max(rowMaxBottom, r.bottom);
            } else {
              break;
            }
          }

          effectiveIdx = pos === 'before' ? rowStart : rowEnd;
          useFullRow = true;
          lineTop = pos === 'before'
            ? Math.max(-8, rowMinTop - gridRect.top - 8)
            : Math.max(0, rowMaxBottom - gridRect.top - 8);
        }
      }

      // Evitar posiciones no-op (donde el bloque quedaría en el mismo sitio)
      if (this.draggedIdx !== null) {
        const rawInsertIdx = pos === 'before' ? effectiveIdx : effectiveIdx + 1;
        const destIdx = rawInsertIdx > this.draggedIdx ? rawInsertIdx - 1 : rawInsertIdx;
        if (destIdx === this.draggedIdx) {
          this.dragOverIdx = null;
          this.dragOverPos = null;
          this.dragOverFullRow = false;
          return;
        }
      }

      this.dragOverIdx = effectiveIdx;
      this.dragOverPos = pos;
      this.dragOverFullRow = useFullRow;
      this.dragRowLineTop = lineTop;
    },
    handleBlockDrop(fIndex) {
      const targetIdx = this.dragOverIdx !== null ? this.dragOverIdx : fIndex;
      const pos = this.dragOverPos;
      const source = this.getActiveDragSource();
      this.resetDragState();

      if (!pos || !source) return;
      if (pos === 'attach_char_link') {
        const targetField = this.studioFields[targetIdx];
        if (targetField) $store.characters.attachCharLinkToField(targetField, source);
        return;
      }
      if (pos === 'left' || pos === 'right') {
        const newId = $store.characters.wrapStudioFieldsInColumns(targetIdx, source, pos);
        if (source.kind === 'catalog' && newId) this.focusInsertedField(newId);
        return;
      }
      if (source.kind === 'catalog') {
        this.insertCatalogAt(source.blockId, pos === 'before' ? targetIdx - 1 : targetIdx, pos);
      } else if (source.kind === 'root' && source.index !== targetIdx) {
        $store.characters.moveStudioFieldRelative(source.index, targetIdx, pos);
      } else if (source.kind === 'column') {
        $store.characters.moveStudioColumnBlockToRoot(source.colBlockId, source.colIdx, source.fieldIdx, targetIdx, pos);
      }
    },
    handleColFieldDragOver(colBlockId, colIdx, cFieldIdx, el, event) {
      if (!this.hasActiveDrag || !this.canDropIntoContainer(colBlockId)) {
        this.dragOverCol = null;
        return;
      }
      this.canvasDropActive = false;
      this.dragOverIdx = null;
      this.dragOverPos = null;
      this.dragOverFullRow = false;

      const normCol = colIdx ?? null;
      const sameContainer = this.draggedColRef && this.draggedColRef.colBlockId === colBlockId && (this.draggedColRef.colIdx ?? null) === normCol;

      if (sameContainer && this.draggedColRef.fieldIdx === cFieldIdx) {
        this.dragOverCol = null;
        return;
      }

      const rect = el.getBoundingClientRect();
      if (this.getActiveDragBlockType() === 'char_link') {
        const resolved = $store.characters._resolveStudioContainerList(colBlockId, colIdx);
        const childTarget = resolved?.list?.[cFieldIdx];
        const relY = (event.clientY - rect.top) / Math.max(1, rect.height);
        if (childTarget && $store.characters.supportsCharLinksAttachment(childTarget) && relY >= 0.22 && relY <= 0.78) {
          this.dragOverCol = { colBlockId, colIdx: normCol, fieldIdx: cFieldIdx, pos: 'attach_char_link' };
          return;
        }
      }

      const pos = event.clientY < (rect.top + rect.height / 2) ? 'before' : 'after';

      if (sameContainer) {
        const rawInsert = pos === 'before' ? cFieldIdx : cFieldIdx + 1;
        const destIdx = rawInsert > this.draggedColRef.fieldIdx ? rawInsert - 1 : rawInsert;
        if (destIdx === this.draggedColRef.fieldIdx) {
          this.dragOverCol = null;
          return;
        }
      }

      this.dragOverCol = { colBlockId, colIdx: normCol, fieldIdx: cFieldIdx, pos };
    },
    handleColPaneDragOver(colBlockId, colIdx, event, paneEl) {
      if (!this.hasActiveDrag) return;
      if (!this.canDropIntoContainer(colBlockId)) {
        this.dragOverCol = null;
        // Si no cabe dentro (ej. arrastrar tarjeta sobre tarjeta), delegar al bloque raíz para que la guía no se atasque
        const rootIdx = this.studioFields.findIndex((f) => f && f.id === colBlockId);
        if (rootIdx !== -1 && paneEl) {
          const rootEl = paneEl.closest('.studio-bento-item');
          if (rootEl) this.handleBlockDragOver(rootIdx, rootEl, event);
        }
        return;
      }
      const normCol = colIdx ?? null;

      // Permitir arrastre al borde exterior izquierdo/derecho de un bloque de 2 columnas para añadir una 3ª columna
      if (normCol !== null && normCol !== 'template') {
        const rootIdx = this.studioFields.findIndex((f) => f && f.id === colBlockId && f.type === 'columns');
        if (rootIdx !== -1 && paneEl && this.canDropSideOnRoot(rootIdx)) {
          const colBlock = this.studioFields[rootIdx];
          const colCount = Array.isArray(colBlock?.columns) ? colBlock.columns.length : 0;
          const rect = paneEl.getBoundingClientRect();
          const relX = (event.clientX - rect.left) / Math.max(1, rect.width);
          if (normCol === 0 && relX <= 0.14) {
            this.dragOverCol = null;
            this.dragOverIdx = rootIdx;
            this.dragOverPos = 'left';
            this.dragOverFullRow = false;
            return;
          }
          if (normCol === colCount - 1 && relX >= 0.86) {
            this.dragOverCol = null;
            this.dragOverIdx = rootIdx;
            this.dragOverPos = 'right';
            this.dragOverFullRow = false;
            return;
          }
        }
      }

      this.canvasDropActive = false;
      this.dragOverIdx = null;
      this.dragOverPos = null;
      this.dragOverFullRow = false;
      this.dragOverCol = { colBlockId, colIdx: normCol, fieldIdx: null, pos: 'end' };
    },
    handleColDrop(colBlockId, colIdx) {
      const normCol = colIdx ?? null;
      // Si el usuario soltó en el borde exterior izquierdo/derecho o el contenedor delegó al bloque raíz
      if (this.dragOverIdx !== null && this.dragOverPos && !this.dragOverCol) {
        this.handleBlockDrop(this.dragOverIdx);
        return;
      }
      const target = this.dragOverCol && this.dragOverCol.colBlockId === colBlockId && (this.dragOverCol.colIdx ?? null) === normCol
        ? this.dragOverCol
        : { colBlockId, colIdx: normCol, fieldIdx: null, pos: 'end' };
      const source = this.getActiveDragSource();
      const canDrop = this.canDropIntoContainer(colBlockId);
      this.resetDragState();

      if (!source || !canDrop) return;
      if (target.pos === 'attach_char_link' && target.fieldIdx !== null) {
        const res = $store.characters._resolveStudioContainerList(target.colBlockId, target.colIdx);
        const childTarget = res?.list?.[target.fieldIdx];
        if (childTarget) $store.characters.attachCharLinkToField(childTarget, source);
        return;
      }
      const newId = $store.characters.moveStudioBlockToColumn(source, target.colBlockId, target.colIdx, target.fieldIdx, target.pos);
      if (source.kind === 'catalog' && newId) this.focusInsertedField(newId);
    },
    handleBottomDropOver() {
      if (!this.hasActiveDrag) return;
      this.dragOverIdx = null;
      this.dragOverPos = null;
      this.dragOverFullRow = false;
      this.dragOverCol = null;
      if (this.draggingCatalogBlockId || this.draggedColRef || (this.draggedIdx !== null && this.draggedIdx < this.studioFields.length - 1)) {
        this.canvasDropActive = true;
      } else {
        this.canvasDropActive = false;
      }
    },
    handleBottomDrop() {
      const source = this.getActiveDragSource();
      const wasActive = this.canvasDropActive;
      this.resetDragState();

      if (!wasActive || !source) return;
      if (source.kind === 'catalog') {
        this.insertCatalogAt(source.blockId, null, 'bottom');
      } else if (source.kind === 'root' && this.studioFields.length > 0 && source.index < this.studioFields.length - 1) {
        $store.characters.moveStudioFieldRelative(source.index, this.studioFields.length - 1, 'after');
      } else if (source.kind === 'column') {
        $store.characters.moveStudioColumnBlockToRoot(source.colBlockId, source.colIdx, source.fieldIdx, null, 'after');
      }
    },
    startStudioPointerDrag(event, src) {
      if ($store.characters.studioReadOnly || this.resizingIdx !== null || this.colResizing !== null) return;
      const engine = window.SmoothDrag;
      if (!engine || !event) return;

      const labelText = src.kind === 'catalog'
        ? (src.label || src.blockId || 'Bloque')
        : ((src.field?.label || '').trim() || this.getBlockDisplayName(src.field?.type) || 'Bloque');
      const badgeText = src.kind === 'catalog' ? '+ Nuevo' : '';
      const sourceEl = src.kind === 'catalog'
        ? null
        : (event.currentTarget?.closest?.('.studio-bento-item, [data-studio-child-block]') || null);

      let prevRootIdx = null;
      let prevRootPos = null;
      let prevChildIdx = null;
      let prevChildPos = null;
      let lastContainerKey = null;

      const findBlockRecursive = (list, targetId) => {
        if (!Array.isArray(list)) return null;
        for (const item of list) {
          if (!item) continue;
          if (item.id === targetId) return item;
          if (Array.isArray(item.fields)) {
            const hit = findBlockRecursive(item.fields, targetId);
            if (hit) return hit;
          }
          if (Array.isArray(item.columns)) {
            for (const c of item.columns) {
              const hit = findBlockRecursive(c?.fields, targetId);
              if (hit) return hit;
            }
          }
          if (Array.isArray(item.tabs)) {
            for (const t of item.tabs) {
              const hit = findBlockRecursive(t?.fields, targetId);
              if (hit) return hit;
            }
          }
        }
        return null;
      };

      const getContainerLabel = (colBlockId, colIdx) => {
        const blk = findBlockRecursive(this.studioFields || [], colBlockId);
        if (!blk) return 'Contenedor';
        if (blk.type === 'card') return '«' + ((blk.label || '').trim() || 'Tarjeta') + '»';
        if (blk.type === 'toggle') return '«' + ((blk.label || '').trim() || 'Acordeón') + '»';
        if (blk.type === 'tabs') {
          const panes = $store.characters.ensureStudioTabsPanes(blk);
          const idx = typeof colIdx === 'number' ? colIdx : $store.characters.getStudioTabsActiveIndex(blk);
          return 'fase «' + ((panes[idx]?.label || '').trim() || ('Fase ' + (idx + 1))) + '»';
        }
        if (blk.type === 'columns') return 'Columna ' + ((typeof colIdx === 'number' ? colIdx : 0) + 1);
        return 'Contenedor';
      };

      const setActiveDragFlags = () => {
        this.draggedIdx = src.kind === 'root' ? src.index : null;
        this.draggedColRef = src.kind === 'column' ? { colBlockId: src.colBlockId, colIdx: src.colIdx ?? null, fieldIdx: src.fieldIdx } : null;
        this.draggingCatalogBlockId = src.kind === 'catalog' ? src.blockId : null;
      };

      engine.beginPointerDrag({
        event,
        threshold: src.kind === 'catalog' ? 7 : 5,
        sourceEl,
        scrollContainer: () => document.getElementById('studio-canvas-scroll'),
        ghost: {
          label: labelText,
          badge: badgeText,
          accent: this.accentColor,
        },
        onStart: () => {
          setActiveDragFlags();
        },
        onMove: ({ clientX, clientY }) => {
          const accent = this.accentColor;

          // Zonas de cancelación segura (header, cinta superior, barra lateral de bloques)
          const cancelSelectors = ['#studio-header', '#studio-ribbon', '#studio-block-sidebar'];
          for (const sel of cancelSelectors) {
            const zone = document.querySelector(sel);
            if (zone) {
              const zr = zone.getBoundingClientRect();
              if (zr.width > 0 && zr.height > 0 && clientX >= zr.left && clientX <= zr.right && clientY >= zr.top && clientY <= zr.bottom) {
                return { indicator: null, result: null };
              }
            }
          }

          // 1. Hover directo sobre una pestaña de un bloque Fases/Pestañas -> cambia a esa fase y resalta
          const tabPills = Array.from(document.querySelectorAll('#studio-blocks-grid [data-studio-tab-pill-block]'));
          for (const pill of tabPills) {
            const pr = pill.getBoundingClientRect();
            if (clientX >= pr.left && clientX <= pr.right && clientY >= pr.top && clientY <= pr.bottom) {
              const colBlockId = pill.getAttribute('data-studio-tab-pill-block');
              const pIdx = Number(pill.getAttribute('data-studio-tab-pill-idx'));
              if (colBlockId && this.canDropIntoContainer(colBlockId)) {
                const tabsBlk = (this.studioFields || []).find(f => f && f.id === colBlockId);
                if (tabsBlk) {
                  const panes = $store.characters.ensureStudioTabsPanes(tabsBlk);
                  if (panes[pIdx] && tabsBlk.activeTabId !== panes[pIdx].id) {
                    $store.characters.selectStudioTabPane(tabsBlk, panes[pIdx].id);
                  }
                }
                return {
                  indicator: {
                    mode: 'outline',
                    x: pr.left - 2,
                    y: pr.top - 2,
                    width: pr.width + 4,
                    height: pr.height + 4,
                    accent,
                    label: '↓ Soltar en ' + getContainerLabel(colBlockId, pIdx),
                  },
                  result: { kind: 'container', colBlockId, colIdx: pIdx, fieldIdx: null, pos: 'end' },
                };
              }
            }
          }

          // 2. Comprobar panes de columnas y contenedores (Tarjeta / Acordeón / Fases) desde el más profundo hacia fuera
          const candidateContainers = Array.from(
            document.querySelectorAll('#studio-blocks-grid [data-studio-pane-block], #studio-blocks-grid [data-studio-container-block]')
          ).reverse();

          for (const contEl of candidateContainers) {
            const cr = contEl.getBoundingClientRect();
            if (cr.width <= 0 || cr.height <= 0) continue;
            if (clientX < cr.left || clientX > cr.right || clientY < cr.top || clientY > cr.bottom) continue;

            const isPane = contEl.hasAttribute('data-studio-pane-block');
            const colBlockId = isPane ? contEl.getAttribute('data-studio-pane-block') : contEl.getAttribute('data-studio-container-block');
            const rawCol = isPane ? contEl.getAttribute('data-studio-pane-col') : null;
            const kind = contEl.getAttribute('data-studio-container-kind') || (isPane ? 'columns' : 'card');

            if (!colBlockId || !this.canDropIntoContainer(colBlockId)) continue;

            // Franja exterior de 14px arriba/abajo en Tarjeta/Acordeón/Fases para poder soltar por fuera
            if (!isPane && (clientY - cr.top <= 14 || cr.bottom - clientY <= 14)) {
              continue;
            }

            // En bloques de 2 columnas raíz, permitir borde exterior izq/der (14%) para crear 3ª columna
            if (isPane) {
              const rootIdx = (this.studioFields || []).findIndex(f => f && f.id === colBlockId && f.type === 'columns');
              const pIdx = Number(rawCol);
              if (rootIdx !== -1 && this.canDropSideOnRoot(rootIdx)) {
                const colCount = Array.isArray(this.studioFields[rootIdx]?.columns) ? this.studioFields[rootIdx].columns.length : 0;
                const relX = (clientX - cr.left) / Math.max(1, cr.width);
                if (pIdx === 0 && relX <= 0.12) {
                  return {
                    indicator: { mode: 'vertical', x: cr.left - 5, y: cr.top, width: 3, height: cr.height, accent, label: '+ Columna izq.', labelSide: 'left' },
                    result: { kind: 'root-side', targetIdx: rootIdx, pos: 'left' },
                  };
                }
                if (pIdx === colCount - 1 && relX >= 0.88) {
                  return {
                    indicator: { mode: 'vertical', x: cr.right + 2, y: cr.top, width: 3, height: cr.height, accent, label: '+ Columna der.', labelSide: 'right' },
                    result: { kind: 'root-side', targetIdx: rootIdx, pos: 'right' },
                  };
                }
              }
            }

            // Determinar colIdx efectivo
            let colIdx = null;
            if (isPane) {
              colIdx = Number(rawCol);
            } else if (kind === 'tabs') {
              const tabsBlk = (this.studioFields || []).find(f => f && f.id === colBlockId);
              colIdx = tabsBlk ? $store.characters.getStudioTabsActiveIndex(tabsBlk) : 0;
            } else if (kind === 'toggle') {
              const togBlk = (this.studioFields || []).find(f => f && f.id === colBlockId);
              if (togBlk && togBlk.collapsed) togBlk.collapsed = false;
            }

            const normColKey = colIdx === null ? 'g' : String(colIdx);
            const containerKey = colBlockId + ':' + normColKey;
            if (lastContainerKey !== containerKey) {
              prevChildIdx = null;
              prevChildPos = null;
              lastContainerKey = containerKey;
            }

            const childEls = Array.from(contEl.querySelectorAll('[data-studio-child-block]')).filter(
              (el) => el.getAttribute('data-studio-child-block') === String(colBlockId) && el.getAttribute('data-studio-child-col') === String(normColKey)
            );

            // Verificar acoplamiento @ficha sobre un campo de texto hijo
            if (this.getActiveDragBlockType() === 'char_link') {
              const resolved = $store.characters._resolveStudioContainerList(colBlockId, colIdx);
              for (let ci = 0; ci < childEls.length; ci++) {
                const chr = childEls[ci].getBoundingClientRect();
                if (clientX >= chr.left && clientX <= chr.right && clientY >= chr.top && clientY <= chr.bottom) {
                  const childField = resolved?.list?.[ci];
                  const relY = (clientY - chr.top) / Math.max(1, chr.height);
                  if (childField && $store.characters.supportsCharLinksAttachment(childField) && relY >= 0.22 && relY <= 0.78) {
                    return {
                      indicator: {
                        mode: 'outline',
                        x: chr.left - 3,
                        y: chr.top - 3,
                        width: chr.width + 6,
                        height: chr.height + 6,
                        accent,
                        label: 'Soltar para activar vínculos @ficha',
                      },
                      result: { kind: 'container', colBlockId, colIdx, fieldIdx: ci, pos: 'attach_char_link' },
                    };
                  }
                }
              }
            }

            if (childEls.length > 0) {
              const sameCont = src.kind === 'column' && src.colBlockId === colBlockId && (src.colIdx ?? null) === (colIdx ?? null);
              const match = engine.resolveLinearDrop(childEls, clientX, clientY, {
                axis: 'vertical',
                hysteresisPx: 8,
                prevIndex: prevChildIdx,
                prevPos: prevChildPos,
                draggedIndex: sameCont ? src.fieldIdx : null,
                gapOffset: 5,
              });
              if (match) {
                prevChildIdx = match.index;
                prevChildPos = match.pos;
                const realIdx = Number(match.el.getAttribute('data-studio-child-idx'));
                return {
                  indicator: {
                    mode: 'horizontal',
                    x: match.lineX,
                    y: match.lineY,
                    width: match.lineWidth,
                    height: 3,
                    accent,
                    label: !isPane ? ('↓ Dentro de ' + getContainerLabel(colBlockId, colIdx)) : '',
                  },
                  result: { kind: 'container', colBlockId, colIdx, fieldIdx: isNaN(realIdx) ? match.index : realIdx, pos: match.pos },
                };
              }
              if (sameCont) {
                return { indicator: null, result: null };
              }
            }

            // Contenedor vacío o cursor en zona libre del contenedor -> resaltar contenedor entero
            return {
              indicator: {
                mode: 'outline',
                x: cr.left,
                y: cr.top,
                width: cr.width,
                height: cr.height,
                accent,
                label: '↓ Se incorporará en ' + getContainerLabel(colBlockId, colIdx),
              },
              result: { kind: 'container', colBlockId, colIdx, fieldIdx: null, pos: 'end' },
            };
          }

          lastContainerKey = null;

          // 3. Zona inferior libre del documento (#studio-bottom-dropzone)
          const gridEl = document.getElementById('studio-blocks-grid');
          const bottomEl = document.getElementById('studio-bottom-dropzone');
          const rootEls = gridEl ? Array.from(gridEl.querySelectorAll(':scope > .studio-bento-item')) : [];

          if (bottomEl) {
            const br = bottomEl.getBoundingClientRect();
            const lastRootBottom = rootEls.length > 0 ? rootEls[rootEls.length - 1].getBoundingClientRect().bottom : br.top;
            if (clientX >= br.left - 32 && clientX <= br.right + 32 && clientY >= Math.max(br.top - 10, lastRootBottom + 8) && clientY <= br.bottom + 80) {
              if (src.kind !== 'root' || src.index < this.studioFields.length - 1) {
                return {
                  indicator: {
                    mode: 'horizontal',
                    x: br.left,
                    y: Math.max(br.top, lastRootBottom + 6),
                    width: br.width,
                    height: 3,
                    accent,
                  },
                  result: { kind: 'bottom' },
                };
              }
              return { indicator: null, result: null };
            }
          }

          // 4. Grilla principal de bloques raíz (tolerante a gaps horizontales y verticales)
          if (!gridEl || rootEls.length === 0) return { indicator: null, result: null };

          const gr = gridEl.getBoundingClientRect();
          if (clientX < gr.left - 80 || clientX > gr.right + 80 || clientY < gr.top - 40 || clientY > gr.bottom + 80) {
            return { indicator: null, result: null };
          }

          // Encontrar el bloque raíz más cercano (incluso si el cursor está sobre un gap)
          let closestIdx = -1;
          let closestDist = Infinity;
          let closestRect = null;
          for (let i = 0; i < rootEls.length; i++) {
            const r = rootEls[i].getBoundingClientRect();
            const dx = clientX < r.left ? r.left - clientX : (clientX > r.right ? clientX - r.right : 0);
            const dy = clientY < r.top ? r.top - clientY : (clientY > r.bottom ? clientY - r.bottom : 0);
            const dist = Math.hypot(dx, dy);
            if (dist < closestDist) {
              closestDist = dist;
              closestIdx = i;
              closestRect = r;
            }
          }

          if (closestIdx < 0 || !closestRect) return { indicator: null, result: null };
          if (src.kind === 'root' && src.index === closestIdx && closestDist === 0) {
            return { indicator: null, result: null };
          }

          const targetField = this.studioFields[closestIdx];

          // 4a. Acoplar @ficha sobre bloque de texto raíz
          if (this.getActiveDragBlockType() === 'char_link' && $store.characters.supportsCharLinksAttachment(targetField) && closestDist === 0) {
            const relY = (clientY - closestRect.top) / Math.max(1, closestRect.height);
            if (relY >= 0.22 && relY <= 0.78) {
              return {
                indicator: {
                  mode: 'outline',
                  x: closestRect.left - 3,
                  y: closestRect.top - 3,
                  width: closestRect.width + 6,
                  height: closestRect.height + 6,
                  accent,
                  label: 'Soltar para activar vínculos @ficha',
                },
                result: { kind: 'root-attach', targetIdx: closestIdx },
              };
            }
          }

          // 4b. Arrastre lateral (izquierda / derecha) para crear columnas reales
          if (closestDist <= 14 && this.canDropSideOnRoot(closestIdx)) {
            const edgeRatio = targetField?.type === 'columns' ? 0.11 : 0.2;
            const relX = (clientX - closestRect.left) / Math.max(1, closestRect.width);
            if (relX <= edgeRatio) {
              return {
                indicator: {
                  mode: 'vertical',
                  x: closestRect.left - 6,
                  y: closestRect.top,
                  width: 3,
                  height: Math.max(24, closestRect.height - 12),
                  accent,
                  label: targetField?.type === 'columns' ? '+ Columna izq.' : 'Columna izq.',
                  labelSide: 'left',
                },
                result: { kind: 'root-side', targetIdx: closestIdx, pos: 'left' },
              };
            }
            if (relX >= 1 - edgeRatio) {
              return {
                indicator: {
                  mode: 'vertical',
                  x: closestRect.right + 3,
                  y: closestRect.top,
                  width: 3,
                  height: Math.max(24, closestRect.height - 12),
                  accent,
                  label: targetField?.type === 'columns' ? '+ Columna der.' : 'Columna der.',
                  labelSide: 'right',
                },
                result: { kind: 'root-side', targetIdx: closestIdx, pos: 'right' },
              };
            }
          }

          // 4c. Inserción arriba / abajo con histéresis suave + encaje de fila completa para bloques 100%
          const midY = closestRect.top + closestRect.height / 2;
          let pos;
          if (prevRootIdx === closestIdx && prevRootPos) {
            if (prevRootPos === 'before' && clientY <= midY + 8) pos = 'before';
            else if (prevRootPos === 'after' && clientY >= midY - 8) pos = 'after';
            else pos = clientY < midY ? 'before' : 'after';
          } else {
            pos = clientY < midY ? 'before' : 'after';
          }

          let effectiveIdx = closestIdx;
          let lineX = closestRect.left;
          let lineWidth = closestRect.width;
          let lineY = pos === 'before' ? (closestRect.top - 7) : (closestRect.bottom - 9);

          if (this.isDraggedItemFullWidth()) {
            const targetTop = closestRect.top;
            let rowStart = closestIdx;
            let rowEnd = closestIdx;
            let rowMinTop = closestRect.top;
            let rowMaxBottom = closestRect.bottom;
            for (let i = closestIdx - 1; i >= 0; i--) {
              const rr = rootEls[i].getBoundingClientRect();
              if (Math.abs(rr.top - targetTop) < 28) {
                rowStart = i;
                rowMinTop = Math.min(rowMinTop, rr.top);
                rowMaxBottom = Math.max(rowMaxBottom, rr.bottom);
              } else break;
            }
            for (let i = closestIdx + 1; i < rootEls.length; i++) {
              const rr = rootEls[i].getBoundingClientRect();
              if (Math.abs(rr.top - targetTop) < 28) {
                rowEnd = i;
                rowMinTop = Math.min(rowMinTop, rr.top);
                rowMaxBottom = Math.max(rowMaxBottom, rr.bottom);
              } else break;
            }
            effectiveIdx = pos === 'before' ? rowStart : rowEnd;
            lineX = gr.left;
            lineWidth = gr.width;
            lineY = pos === 'before' ? (rowMinTop - 7) : (rowMaxBottom - 9);
          }

          // Omitir no-op
          if (src.kind === 'root') {
            const rawInsert = pos === 'before' ? effectiveIdx : effectiveIdx + 1;
            const destIdx = rawInsert > src.index ? rawInsert - 1 : rawInsert;
            if (destIdx === src.index) {
              return { indicator: null, result: null };
            }
          }

          prevRootIdx = closestIdx;
          prevRootPos = pos;

          return {
            indicator: {
              mode: 'horizontal',
              x: lineX,
              y: lineY,
              width: lineWidth,
              height: 3,
              accent,
            },
            result: { kind: 'root', targetIdx: effectiveIdx, pos },
          };
        },
        onDrop: (res) => {
          const source = this.getActiveDragSource();
          this.resetDragState();
          if (!res || !source) return;

          const gridEl = document.getElementById('studio-blocks-grid');
          const applyMutation = () => {
            if (res.kind === 'root-attach') {
              const tf = this.studioFields[res.targetIdx];
              if (tf) $store.characters.attachCharLinkToField(tf, source);
              return;
            }
            if (res.kind === 'root-side') {
              const newId = $store.characters.wrapStudioFieldsInColumns(res.targetIdx, source, res.pos);
              if (source.kind === 'catalog' && newId) this.focusInsertedField(newId);
              return;
            }
            if (res.kind === 'container') {
              if (res.pos === 'attach_char_link' && res.fieldIdx !== null) {
                const resolved = $store.characters._resolveStudioContainerList(res.colBlockId, res.colIdx);
                const childTarget = resolved?.list?.[res.fieldIdx];
                if (childTarget) $store.characters.attachCharLinkToField(childTarget, source);
                return;
              }
              const newId = $store.characters.moveStudioBlockToColumn(source, res.colBlockId, res.colIdx, res.fieldIdx, res.pos);
              if (source.kind === 'catalog' && newId) this.focusInsertedField(newId);
              return;
            }
            if (res.kind === 'bottom') {
              if (source.kind === 'catalog') {
                this.insertCatalogAt(source.blockId, null, 'bottom');
              } else if (source.kind === 'root' && this.studioFields.length > 0 && source.index < this.studioFields.length - 1) {
                $store.characters.moveStudioFieldRelative(source.index, this.studioFields.length - 1, 'after');
              } else if (source.kind === 'column') {
                $store.characters.moveStudioColumnBlockToRoot(source.colBlockId, source.colIdx, source.fieldIdx, null, 'after');
              }
              return;
            }
            if (res.kind === 'root') {
              if (source.kind === 'catalog') {
                this.insertCatalogAt(source.blockId, res.pos === 'before' ? res.targetIdx - 1 : res.targetIdx, res.pos);
              } else if (source.kind === 'root' && source.index !== res.targetIdx) {
                $store.characters.moveStudioFieldRelative(source.index, res.targetIdx, res.pos);
              } else if (source.kind === 'column') {
                $store.characters.moveStudioColumnBlockToRoot(source.colBlockId, source.colIdx, source.fieldIdx, res.targetIdx, res.pos);
              }
            }
          };

          engine.runWithFlip(gridEl, '.studio-bento-item, [data-studio-child-block]', applyMutation, 'data-flip-key', 240);
          setTimeout(() => window.lucide?.createIcons?.({ root: document.getElementById('custom-section-studio') || document.body }), 30);
        },
        onCancel: () => {
          this.resetDragState();
        },
      });
    },
    getBlockDisplayName(type) {
      const map = {
        heading: 'Encabezado', text_block: 'Texto libre', callout: 'Nota', input: 'Respuesta corta',
        textarea: 'Respuesta larga', image: 'Imagen', card: 'Tarjeta', columns: 'Columnas',
        toggle: 'Acordeón', tabs: 'Fases', link: 'Enlace', audio: 'Audio', video: 'Video',
        gallery: 'Galería', badge_select: 'Etiquetas', dropdown: 'Lista', checklist: 'Checklist',
        number: 'Número', meter: 'Medidor', scale: 'Escala', rating: 'Puntuación', ranking: 'Ranking',
        matrix: 'Tabla', date: 'Fecha', collection: 'Colección', color_palette: 'Paleta',
        char_link: '@Ficha', accent_bar: 'Barra', divider: 'Divisor', spacer: 'Espaciador',
      };
      return map[type] || 'Bloque';
    },
    isFieldLabelVisible(field) {
      if (!field) return false;
      return String(field.label || '').trim().length > 0 || this.editingEmptyLabelId === field.id;
    },
    openEmptyLabelEditor(field) {
      if (!field?.id) return;
      this.editingEmptyLabelId = field.id;
      this.$nextTick(() => {
        const input = $el.querySelector('[data-studio-label-input=&quot;' + field.id + '&quot;]');
        if (input && typeof input.focus === 'function') input.focus();
      });
    },
    handleLabelBlur(field) {
      if (!field) return;
      if (!String(field.label || '').trim() && this.editingEmptyLabelId === field.id) {
        this.editingEmptyLabelId = null;
      }
    },
    focusInsertedField(newId) {
      if (!newId) return;
      this.$nextTick(() => {
        window.lucide?.createIcons?.({ root: $el });
        const focusEl = $el.querySelector('[data-studio-focus=&quot;' + newId + '&quot;]');
        if (focusEl && typeof focusEl.focus === 'function') {
          focusEl.focus();
          focusEl.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
        }
      });
    },
    resizeFreeInput() {
      const ta = this.$refs.freeWriteInput;
      if (!ta) return;
      ta.style.height = 'auto';
      ta.style.height = Math.max(26, ta.scrollHeight) + 'px';
    },
    focusFreeWrite() {
      if (this.hasTrailingEmptyTextBlock) {
        const last = this.studioFields[this.studioFields.length - 1];
        if (last?.id) {
          this.focusInsertedField(last.id);
          return;
        }
      }
      this.$nextTick(() => {
        this.$refs.freeWriteInput?.focus();
      });
    },
    commitFreeText(keepFocus = false) {
      const raw = (this.freeText || '').replace(/\\n+$/, '');
      if (!raw.trim() || raw.trim().startsWith('/')) return;
      $store.characters.insertStudioFreeText(raw, null);
      this.freeText = '';
      this.closeSlash();
      this.$nextTick(() => {
        this.resizeFreeInput();
        if (keepFocus) this.$refs.freeWriteInput?.focus();
      });
    },
    handleFreeInput(e) {
      this.resizeFreeInput();
      const val = e.target.value || '';
      if (val.startsWith('/')) {
        this.slashInsertAfter = null;
        this.slashReplaceIdx = null;
        this.slashQuery = val;
        this.slashActiveIdx = 0;
        if (!this.slashOpen) {
          this.slashOpen = true;
          this.$nextTick(() => window.lucide?.createIcons?.({ root: $el }));
        }
      } else if (this.slashOpen && this.slashReplaceIdx === null) {
        this.closeSlash();
      }
    },
    handleFreeKeydown(e) {
      if (this.slashOpen && this.slashReplaceIdx === null) {
        this.handleSlashKeydown(e);
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if ((this.freeText || '').trim()) {
          this.commitFreeText(true);
        }
      }
    },
    removeEmptyTextBlock(idx) {
      const fields = this.studioFields;
      const prevField = idx > 0 ? fields[idx - 1] : null;
      $store.characters.removeStudioFieldSilent(idx);
      this.closeSlash();
      this.$nextTick(() => {
        if (prevField) {
          this.focusInsertedField(prevField.id);
        } else {
          this.focusFreeWrite();
        }
      });
    },
    removeEmptyColumnTextBlock(colBlockId, colIdx, fieldIdx) {
      const resolved = $store.characters._resolveStudioContainerList(colBlockId, colIdx);
      const list = resolved?.list || [];
      const prevField = fieldIdx > 0 ? list[fieldIdx - 1] : null;
      $store.characters.removeStudioColumnField(colBlockId, colIdx, fieldIdx, true);
      this.closeSlash();
      this.$nextTick(() => {
        if (prevField) {
          this.focusInsertedField(prevField.id);
        }
      });
    },
    openSidebarForBlock(afterIndex = null) {
      this.commitFreeText(false);
      this.sidebarColTarget = null;
      this.sidebarInsertAfter = afterIndex;
      this.ribbonTab = 'fields';
      this.ribbonCollapsed = false;
      this.closeSlash();
      this.$nextTick(() => {
        window.lucide?.createIcons?.({ root: $el });
      });
    },
    openSidebarForColumn(colBlockId, colIdx, afterFieldIdx = null) {
      this.commitFreeText(false);
      this.sidebarInsertAfter = null;
      this.sidebarColTarget = { colBlockId, colIdx, afterFieldIdx };
      this.ribbonTab = 'fields';
      this.ribbonCollapsed = false;
      this.closeSlash();
      this.$nextTick(() => {
        window.lucide?.createIcons?.({ root: $el });
      });
    },
    insertFromSidebar(blockId) {
      this.commitFreeText(false);
      let newId = null;
      if (this.sidebarColTarget) {
        const { colBlockId, colIdx, afterFieldIdx } = this.sidebarColTarget;
        newId = $store.characters.insertStudioColumnField(colBlockId, colIdx, blockId, afterFieldIdx);
        this.sidebarColTarget = null;
      } else if (this.sidebarInsertAfter !== null) {
        const targetIdx = this.sidebarInsertAfter;
        newId = $store.characters.insertStudioField(blockId, targetIdx);
        this.sidebarInsertAfter = null;
      } else if (this.selectedBlockMeta?.scope === 'root') {
        newId = $store.characters.insertStudioField(blockId, this.selectedBlockMeta.fIndex);
      } else {
        newId = $store.characters.insertStudioField(blockId, null);
      }
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        this.sidebarOpen = false;
      }
      if (newId) this.selectedBlockRef = { fieldId: newId };
      this.focusInsertedField(newId);
    },
    insertCatalogAt(blockId, afterIndex = null, dropIntent = null) {
      if (!blockId) return;
      this.commitFreeText(false);
      const newId = $store.characters.insertStudioField(blockId, afterIndex, dropIntent);
      this.resetDragState();
      this.sidebarInsertAfter = null;
      this.sidebarColTarget = null;
      this.focusInsertedField(newId);
    },
    openSlash(afterIndex = null, initialQuery = '', replaceMode = false) {
      this.slashColTarget = null;
      this.slashInsertAfter = afterIndex;
      this.slashReplaceIdx = replaceMode ? afterIndex : null;
      this.slashQuery = initialQuery;
      this.slashActiveIdx = 0;
      this.slashOpen = true;
      this.$nextTick(() => {
        window.lucide?.createIcons?.({ root: $el });
      });
    },
    openSlashInColumn(colBlockId, colIdx, fieldIdx = null, initialQuery = '', replaceMode = false) {
      this.slashInsertAfter = null;
      this.slashReplaceIdx = null;
      this.slashColTarget = {
        colBlockId,
        colIdx,
        afterFieldIdx: fieldIdx,
        replaceIdx: replaceMode ? fieldIdx : null,
      };
      this.slashQuery = initialQuery;
      this.slashActiveIdx = 0;
      this.slashOpen = true;
      this.$nextTick(() => {
        window.lucide?.createIcons?.({ root: $el });
      });
    },
    closeSlash() {
      this.slashOpen = false;
      this.slashQuery = '';
      this.slashReplaceIdx = null;
      this.slashColTarget = null;
      this.slashActiveIdx = 0;
    },
    pickBlock(blockId) {
      let newId = null;
      if (this.slashColTarget) {
        const { colBlockId, colIdx, afterFieldIdx, replaceIdx } = this.slashColTarget;
        if (replaceIdx !== null) {
          newId = $store.characters.replaceStudioColumnField(colBlockId, colIdx, replaceIdx, blockId);
        } else {
          newId = $store.characters.insertStudioColumnField(colBlockId, colIdx, blockId, afterFieldIdx);
        }
      } else if (this.slashReplaceIdx !== null) {
        newId = $store.characters.replaceStudioField(this.slashReplaceIdx, blockId);
      } else {
        newId = $store.characters.insertStudioField(blockId, this.slashInsertAfter);
      }
      if ((this.freeText || '').startsWith('/')) {
        this.freeText = '';
        this.$nextTick(() => this.resizeFreeInput());
      }
      this.closeSlash();
      this.focusInsertedField(newId);
    },
    handleSlashKeydown(e) {
      const list = this.visiblePaletteBlocks;
      if (e.key === 'Escape') {
        e.preventDefault();
        if ((this.freeText || '').startsWith('/')) this.freeText = '';
        this.closeSlash();
        return;
      }
      if (!list.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.slashActiveIdx = (this.slashActiveIdx + 1) % list.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.slashActiveIdx = (this.slashActiveIdx - 1 + list.length) % list.length;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = list[this.slashActiveIdx] || list[0];
        if (chosen) this.pickBlock(chosen.id || chosen.type);
      }
    },
    handleGlobalSlashShortcut(e) {
      if (!$store.characters.studioOpen || $store.characters.studioReadOnly || $store.app.showCropper || $store.characters.customTabModalOpen || $store.characters.sectionReuseModalOpen) return;
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        this.commitFreeText(false);
        $store.characters.toggleStudioPreviewMode();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === '\\\\' || e.code === 'Backslash')) {
        e.preventDefault();
        this.sidebarOpen = !this.sidebarOpen;
        return;
      }
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      const isEditingText = activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select' || document.activeElement?.isContentEditable;
      if ((e.key === 'Delete' || (e.key === 'Backspace' && !isEditingText)) && !isEditingText && !e.ctrlKey && !e.metaKey && !e.altKey && this.selectedField) {
        e.preventDefault();
        this.removeSelectedBlock();
        return;
      }
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditingText) return;
      e.preventDefault();
      this.freeText = '/';
      this.openSlash(null, '/', false);
      this.$nextTick(() => {
        this.resizeFreeInput();
        const ta = this.$refs.freeWriteInput;
        if (ta) {
          ta.focus();
          ta.setSelectionRange?.(1, 1);
        }
      });
    },
    closeStudioCleanly() {
      this.resetDragState();
      window.SmoothDrag?.cancelActivePointerDrag?.();
      if (typeof window !== 'undefined') {
        window._wimsfStudioColorReady = false;
        window._wimsfStudioColorCfg = null;
        window._activeCyberColorPickers?.forEach?.(p => p.close?.());
      }
      if (!$store.characters.studioReadOnly) this.commitFreeText(false);
      this.closeSlash();
      $store.characters.closeSectionStudio();
    }
  }"
  @input="if ($event.target && ($event.target.tagName === 'INPUT' || $event.target.tagName === 'TEXTAREA')) window._wimsfStudioInputDirty = true;"
  x-effect="if ($store.characters.studioOpen && !studioTab) $store.characters.closeSectionStudio()"
  @focusin="window._wimsfStudioInputDirty = false; captureFocusedInput($event);"
  @keydown.window="handleGlobalSlashShortcut($event)"
  @keydown.escape.window="if ($store.characters.studioOpen && !$store.app.showCropper && !$store.characters.customTabModalOpen && !$store.characters.sectionReuseModalOpen && !(window._activeCyberColorPickers?.size > 0)) { resetDragState(); endBlockResize(); endColDividerResize(); if (slashOpen) { if ((freeText || '').startsWith('/')) freeText = ''; closeSlash(); } else if (widthMenuIdx !== null) { widthMenuIdx = null; } else if ($store.characters.studioPreviewMode) { $store.characters.toggleStudioPreviewMode(false); } else if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName) && $el.contains(document.activeElement)) { document.activeElement.blur(); } else { closeStudioCleanly(); } }"
  @dragend.window="resetDragState()"
  @drop.window="resetDragState()"
  @blur.window="resetDragState(); endBlockResize(); endColDividerResize();"
  @mousemove.window="if (resizingIdx !== null) handleBlockResizeMove($event); if (colResizing !== null) handleColDividerMove($event);"
  @mouseup.window="dragArmedIdx = null; dragArmedColKey = null; endBlockResize(); endColDividerResize(); if (hasActiveDrag || canvasDropActive || dragOverIdx !== null || dragOverFullRow || dragOverCol !== null) resetDragState();"
  class="fixed inset-0 z-[99990] flex flex-col overflow-hidden"
  style="background-color: var(--wiki-bg-outer, #16171d); color: var(--wiki-text-main, #f1f5f9);"
  role="dialog" aria-modal="true" aria-label="Estudio de sección personalizada">

  <template x-if="$store.characters.studioOpen && studioTab">
    <div class="flex flex-col w-full h-full" x-init="$nextTick(() => { window.lucide?.createIcons?.({ root: $el }); if (studioFields.length === 0 && !$store.characters.studioReadOnly) $refs.freeWriteInput?.focus(); })">

      <!-- BARRA SUPERIOR EDITORIAL PLANA (PARIDAD VISUAL CON EL HEADER PRINCIPAL) -->
      <header id="studio-header" data-protect-contrast="true"
        @dragover.prevent="dragOverIdx = null; dragOverPos = null; dragOverFullRow = false; dragOverCol = null; canvasDropActive = false;"
        @drop.prevent="resetDragState()"
        class="shrink-0 h-14 px-2.5 sm:px-5 border-b flex items-center justify-between gap-2 sm:gap-3 z-40"
        style="background-color: var(--wiki-bg-header); background-image: var(--wiki-bg-header-gradient, none); border-color: var(--wiki-header-border, var(--wiki-border)); color: var(--wiki-header-text, var(--wiki-text-main));">

        <div class="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden">
          <button type="button" @click="closeStudioCleanly()"
            class="wiki-header-action inline-flex shrink-0"
            title="Regresar a la ficha">
            <i data-lucide="arrow-left" class="w-4 h-4 shrink-0"></i>
            <span class="hidden sm:inline" x-text="$store.characters.studioReadOnly ? 'Volver' : 'Volver a la ficha'"></span>
          </button>

          <div class="flex items-center gap-1.5 sm:gap-2 min-w-0 pl-2 border-l"
            style="border-color: var(--wiki-header-divider, rgba(255,255,255,0.12));">
            <button type="button"
              x-show="!$store.characters.studioReadOnly && !$store.characters.studioPreviewMode"
              @click="sidebarOpen = !sidebarOpen; if (sidebarOpen) { $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') })); }"
              :aria-expanded="sidebarOpen"
              aria-controls="studio-block-sidebar"
              class="wiki-header-action sidebar-toggle-btn inline-flex shrink-0"
              :class="{ 'is-active': !sidebarOpen, 'is-collapsed': !sidebarOpen }"
              :title="sidebarOpen ? 'Ocultar biblioteca de bloques' : 'Mostrar biblioteca de bloques'">
              <i data-lucide="panel-left" class="sidebar-toggle-icon w-3.5 h-3.5 shrink-0"></i>
              <span>Bloques</span>
            </button>

            <span x-show="$store.characters.studioReadOnly" x-cloak
              data-studio-readonly-badge="true"
              class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono border shrink-0"
              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 35%, transparent); color: var(--wiki-accent, #C8AA6E);">
              <i data-lucide="lock" class="w-3 h-3 shrink-0"></i>
              <span class="hidden sm:inline">Sistema · Solo lectura</span>
              <span class="sm:hidden">Solo lectura</span>
            </span>

            <div class="hidden md:flex items-center gap-1.5 text-xs min-w-0 pl-1" style="color: var(--wiki-header-muted, var(--wiki-text-muted));">
              <span class="truncate max-w-[150px]" x-text="$store.characters.studioReadOnly ? 'Referencia del sistema' : ($store.characters.active?.basics?.fullName || $store.characters.active?.name || 'Ficha')"></span>
              <span class="opacity-45">/</span>
              <span class="font-serif font-semibold truncate max-w-[190px]" style="color: var(--wiki-header-text, var(--wiki-text-main));" x-text="studioTab.label || 'Nueva Sección'"></span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <!-- Acciones en modo Solo Lectura (Referencia del Sistema) -->
          <div x-show="$store.characters.studioReadOnly" x-cloak class="flex items-center gap-1.5">
            <button type="button"
              data-studio-copy-blueprint="true"
              @click="$store.characters.copySystemBlueprintToSheet(studioTab.blueprintId, true); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
              class="wiki-header-action is-primary inline-flex"
              title="Clonar esta categoría del sistema como una sección editable en tu ficha actual">
              <i data-lucide="copy-plus" class="w-3.5 h-3.5 shrink-0"></i>
              <span>Copiar como sección editable</span>
            </button>
          </div>

          <!-- Acciones en modo Edición normal -->
          <div x-show="!$store.characters.studioReadOnly" class="flex items-center gap-1 sm:gap-1.5">
          <div class="flex items-center gap-0.5 pr-2 border-r"
            style="border-color: var(--wiki-header-divider, rgba(255,255,255,0.12));">
            <button type="button"
              data-studio-undo="true"
              @click="$store.characters.undo(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
              :disabled="!($store.characters.undoStack || []).some(s => s && s.charId === $store.characters.activeId)"
              class="wiki-header-action inline-flex !px-1.5 disabled:opacity-30 disabled:pointer-events-none"
              title="Deshacer (Ctrl+Z)">
              <i data-lucide="undo-2" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button"
              data-studio-redo="true"
              @click="$store.characters.redo(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
              :disabled="!($store.characters.redoStack || []).some(s => s && s.charId === $store.characters.activeId)"
              class="wiki-header-action inline-flex !px-1.5 disabled:opacity-30 disabled:pointer-events-none"
              title="Rehacer (Ctrl+Y)">
              <i data-lucide="redo-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <!-- Estado de Auto-Guardado limpio (idéntico al header principal, sin caja) -->
          <div class="hidden lg:flex items-center px-1.5 shrink-0">
            <template x-if="$store.characters.saveStatus === 'saving'">
              <span class="text-[11px] font-mono text-[var(--wiki-accent)] flex items-center gap-1 select-none whitespace-nowrap">
                <svg class="w-3.5 h-3.5 animate-spin shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
                <span>Guardando...</span>
              </span>
            </template>
            <template x-if="$store.characters.saveStatus === 'pending'">
              <button type="button" @click="$store.characters.forceSave()"
                class="text-[11px] font-mono text-amber-400/90 hover:text-amber-300 flex items-center gap-1 px-1 py-0.5 transition-colors cursor-pointer whitespace-nowrap"
                title="Cambios pendientes. Clic o Ctrl+S para guardar">
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                <span>Guardar</span>
              </button>
            </template>
            <template x-if="$store.characters.saveStatus !== 'saving' && $store.characters.saveStatus !== 'pending' && $store.characters.saveStatus !== 'error'">
              <span class="text-[11px] font-mono text-emerald-400/90 flex items-center gap-1 select-none whitespace-nowrap"
                title="Guardado automático activo">
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Guardado</span>
              </span>
            </template>
            <template x-if="$store.characters.saveStatus === 'error'">
              <button type="button" @click="$store.characters.forceSave()"
                class="text-[11px] font-mono text-rose-400/90 hover:text-rose-300 flex items-center gap-1 px-1 py-0.5 transition-colors cursor-pointer whitespace-nowrap"
                title="Error al guardar. Clic para reintentar">
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" x2="12" y1="8" y2="12" />
                  <line x1="12" x2="12.01" y1="16" y2="16" />
                </svg>
                <span>Error</span>
              </button>
            </template>
          </div>

          <div class="flex items-center gap-1 pl-1.5 border-l"
            style="border-color: var(--wiki-header-divider, rgba(255,255,255,0.12));">
            <button type="button" @click="closeStudioCleanly()"
              class="wiki-header-action is-primary inline-flex"
              title="Finalizar edición y volver a la ficha">
              <i data-lucide="check" class="w-3.5 h-3.5 shrink-0"></i>
              <span>Listo</span>
            </button>
          </div>
          </div>
        </div>
      </header>

      <!-- DOCK VERTICAL DISCRETO EN ESQUINA INFERIOR DERECHA (SOLO ÍCONOS: VISTA PREVIA, COMPARTIR, CONFIGURAR) -->
      <div x-show="!$store.characters.studioReadOnly && !$store.characters.studioPreviewMode" x-cloak
        data-studio-corner-dock="true"
        class="fixed bottom-4 right-5 z-40 flex flex-col items-center gap-2 select-none">
        <button type="button"
          data-studio-preview-toggle="true"
          @click="commitFreeText(false); $store.characters.toggleStudioPreviewMode(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
          class="wiki-flat-btn !p-2 opacity-70 hover:opacity-100 transition-opacity"
          title="Vista previa en vivo (así lo verán en la ficha, con candados activos)">
          <i data-lucide="eye" class="w-4 h-4 shrink-0"></i>
        </button>

        <button type="button"
          data-studio-reuse-btn="true"
          @click="commitFreeText(false); $store.characters.openSectionReuseModal(studioTab.id, 'portable')"
          class="wiki-flat-btn !p-2 opacity-70 hover:opacity-100 transition-opacity"
          title="Compartir, guardar plantilla, clonar a otras fichas o exportar .JSON">
          <i data-lucide="share-2" class="w-4 h-4 shrink-0"></i>
        </button>

        <button type="button"
          data-studio-config-btn="true"
          @click="commitFreeText(false); $store.characters.openCreateCustomTabModal(studioTab.id)"
          class="wiki-flat-btn !p-2 opacity-70 hover:opacity-100 transition-opacity"
          title="Configurar ícono, imagen propia o color de acento">
          <i data-lucide="settings" class="w-4 h-4 shrink-0"></i>
        </button>
      </div>

      ${renderStudioWordRibbon()}

      <!-- CUERPO DIVIDIDO: BIBLIOTECA LATERAL IZQUIERDA (OPCIONAL) + LIENZO EDITORIAL -->
      <div class="flex-1 flex min-h-0 overflow-hidden relative">

        <!-- Fondo oscuro en móvil cuando se abre la barra lateral -->
        <div x-show="sidebarOpen && !$store.characters.studioReadOnly && !$store.characters.studioPreviewMode" x-cloak
          x-transition:enter="transition ease-out duration-200"
          x-transition:enter-start="opacity-0"
          x-transition:enter-end="opacity-100"
          x-transition:leave="transition ease-in duration-150"
          x-transition:leave-start="opacity-100"
          x-transition:leave-end="opacity-0"
          @click="sidebarOpen = false"
          class="lg:hidden absolute inset-0 bg-black/55 backdrop-blur-[1px] z-20"></div>

        <!-- BARRA LATERAL IZQUIERDA DE BLOQUES (ANIMACIÓN SUAVE ESTILO SECCIONES) -->
        <aside id="studio-block-sidebar"
          x-show="!$store.characters.studioReadOnly && !$store.characters.studioPreviewMode"
          :class="sidebarOpen ? 'is-open' : 'is-collapsed'"
          :aria-hidden="!sidebarOpen || $store.characters.studioReadOnly || $store.characters.studioPreviewMode"
          @dragover.prevent="dragOverIdx = null; dragOverPos = null; dragOverFullRow = false; dragOverCol = null; canvasDropActive = false;"
          @drop.prevent="resetDragState()"
          class="shrink-0 h-full border-r flex flex-col z-30 shadow-2xl lg:shadow-none"
          style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border, rgba(255,255,255,0.08));"
          aria-label="Biblioteca de bloques">
          <div class="studio-sidebar-inner w-72 max-w-[85vw] flex flex-col h-full">

          <!-- Cabecera y buscador del panel lateral -->
          <div class="p-3 border-b space-y-2.5 shrink-0" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold tracking-wide" style="color: var(--wiki-text-main, #f1f5f9);">Insertar bloque</span>
              <button type="button" @click="sidebarOpen = false"
                class="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                title="Ocultar barra lateral">
                <i data-lucide="x" class="w-3.5 h-3.5"></i>
              </button>
            </div>

            <!-- Buscador rápido -->
            <div class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border"
              style="background: rgba(0,0,0,0.28); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <i data-lucide="search" class="w-3.5 h-3.5 opacity-55 shrink-0"></i>
              <input type="text"
                x-ref="sidebarSearchInput"
                x-model="sidebarQuery"
                placeholder="Buscar bloque..."
                class="no-multiline flex-1 min-w-0 bg-transparent border-none text-xs focus:outline-none placeholder-white/35"
                style="color: var(--wiki-text-main, #f1f5f9);" />
              <button type="button" x-show="sidebarQuery" @click="sidebarQuery = ''"
                class="opacity-55 hover:opacity-100 cursor-pointer" title="Limpiar búsqueda">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </div>

            <!-- Indicador de inserción dentro de una columna o contenedor específico -->
            <div x-show="sidebarColTarget !== null" x-cloak
              class="px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px]"
              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 40%, transparent); color: var(--wiki-accent, #C8AA6E);">
              <span class="truncate">Insertar en <strong class="font-mono" x-text="getSidebarColTargetLabel()"></strong></span>
              <button type="button" @click="sidebarColTarget = null"
                class="opacity-75 hover:opacity-100 cursor-pointer shrink-0 font-bold"
                title="Insertar al final del documento">×</button>
            </div>

            <!-- Indicador de inserción debajo de un bloque específico -->
            <div x-show="sidebarInsertAfter !== null && sidebarColTarget === null" x-cloak
              class="px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px]"
              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 40%, transparent); color: var(--wiki-accent, #C8AA6E);">
              <span class="truncate">Insertar debajo del bloque #<span class="font-mono font-bold" x-text="(sidebarInsertAfter ?? 0) + 1"></span></span>
              <button type="button" @click="sidebarInsertAfter = null"
                class="opacity-75 hover:opacity-100 cursor-pointer shrink-0 font-bold"
                title="Insertar al final del documento">×</button>
            </div>

            <p x-show="sidebarInsertAfter === null && sidebarColTarget === null" class="text-[10.5px] m-0 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
              Haz clic para insertar o arrastra a los lados de un bloque para crear columnas.
            </p>
          </div>

          <!-- Lista categorizada o resultados filtrados -->
          <div class="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-4">

            <!-- Resultados de búsqueda -->
            <template x-if="sidebarQuery.trim().length > 0">
              <div class="space-y-1">
                <div class="px-2 text-[10px] font-mono uppercase tracking-wider opacity-60" style="color: var(--wiki-text-muted);">
                  Resultados <span class="tabular-nums ml-1" x-text="sidebarSearchResults.length"></span>
                </div>
                <template x-for="blk in sidebarSearchResults" :key="blk.id">
                  ${blockRowHtml}
                </template>
                <div x-show="sidebarSearchResults.length === 0" class="px-3 py-6 text-center text-xs opacity-70" style="color: var(--wiki-text-muted);">
                  Sin resultados para "<span x-text="sidebarQuery"></span>".
                </div>
              </div>
            </template>

            <!-- Categorías estilo Tally (sin búsqueda activa) -->
            <template x-if="sidebarQuery.trim().length === 0">
              <div class="space-y-4">

                <!-- 1. Campos y Datos -->
                <section class="studio-sb-section space-y-1" style="--sec-i: 0;">
                  <h4 class="px-2 text-[10px] font-mono font-semibold uppercase tracking-wider m-0 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
                    Campos y Datos
                  </h4>
                  <template x-for="blk in $store.characters.getStudioFieldBlocks()" :key="blk.id">
                    ${blockRowHtml}
                  </template>
                </section>

                <!-- 2. Estructura y Texto -->
                <section class="studio-sb-section space-y-1 pt-2 border-t" style="--sec-i: 1; border-color: var(--wiki-border, rgba(255,255,255,0.07));">
                  <h4 class="px-2 text-[10px] font-mono font-semibold uppercase tracking-wider m-0 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
                    Estructura y Texto
                  </h4>
                  <template x-for="blk in $store.characters.getStudioLayoutBlocks(isTargetingColumn, isTargetingColumnsCapableContainer)" :key="blk.id">
                    ${blockRowHtml}
                  </template>
                </section>

                <!-- 3. Multimedia y Enlaces -->
                <section class="studio-sb-section space-y-1 pt-2 border-t" style="--sec-i: 2; border-color: var(--wiki-border, rgba(255,255,255,0.07));">
                  <h4 class="px-2 text-[10px] font-mono font-semibold uppercase tracking-wider m-0 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
                    Multimedia y Enlaces
                  </h4>
                  <template x-for="blk in $store.characters.getStudioMediaBlocks()" :key="blk.id">
                    ${blockRowHtml}
                  </template>
                </section>

                <!-- 4. RPG / Avanzados (plegable) -->
                <section class="studio-sb-section space-y-1 pt-2 border-t" style="--sec-i: 3; border-color: var(--wiki-border, rgba(255,255,255,0.07));">
                  <button type="button"
                    @click="sidebarShowRpg = !sidebarShowRpg; $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('aside') }))"
                    class="w-full px-2 py-1.5 rounded-lg flex items-center justify-between text-[10.5px] font-mono font-semibold uppercase tracking-wider hover:bg-white/5 cursor-pointer transition-colors"
                    style="color: var(--wiki-text-muted, #94a3b8);">
                    <span class="flex items-center gap-1.5">
                      <i data-lucide="sparkles" class="w-3 h-3 opacity-75"></i>
                      <span>RPG / Avanzados</span>
                    </span>
                    <span class="inline-flex transition-transform" :class="sidebarShowRpg ? 'rotate-180' : ''">
                      <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                    </span>
                  </button>
                  <div x-show="sidebarShowRpg" x-cloak class="space-y-1 pt-0.5">
                    <template x-for="blk in $store.characters.getStudioRpgBlocks()" :key="blk.id">
                      ${blockRowHtml}
                    </template>
                  </div>
                </section>

              </div>
            </template>

          </div>
          </div>
        </aside>

        <!-- LIENZO EDITORIAL CENTRADO (SIN DROP EN EL CONTENEDOR GLOBAL PARA EVITAR SALTOS AL FONDO) -->
        <div id="studio-canvas-scroll" class="flex-1 overflow-y-auto custom-scrollbar flex flex-col"
          @click="if (slashOpen) closeSlash(); if (widthMenuIdx !== null) widthMenuIdx = null; if ($event.target === $el || $event.target.hasAttribute('data-studio-canvas-bg')) clearSelectedBlock();">

          <!-- MODO VISTA PREVIA EN VIVO (EXACTAMENTE COMO SE VERÁ EN FICHA B, CON CANDADOS ACTIVOS; MONTAJE LAZY UNA SOLA VEZ POR SESIÓN DE STUDIO) -->
          <div x-data="{ previewEverOpened: false }"
            x-effect="if ($store.characters.studioPreviewMode) previewEverOpened = true"
            x-show="$store.characters.studioPreviewMode"
            class="flex-1 flex flex-col">
          <template x-if="previewEverOpened">
          <div data-studio-live-preview="true"
            x-init="$nextTick(() => window.lucide?.createIcons?.({ root: $el }))"
            class="w-full max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-5 flex-1">

            <!-- Indicador mínimo flotante en esquina inferior derecha (apilado vertical: Candado + Volver al editor) -->
            <div data-studio-preview-corner-hud="true"
              class="fixed bottom-4 right-5 z-40 flex flex-col items-center gap-2 select-none">
              <button type="button"
                data-studio-preview-layout-lock="true"
                @click="$store.characters.toggleSectionLayoutLock(studioTab)"
                class="wiki-flat-btn !p-1.5 inline-flex items-center gap-1 transition-opacity opacity-70 hover:opacity-100"
                :class="(studioTab.lockLayout || $store.characters.getSectionProtectionStats(studioTab).lockedBlockCount > 0) ? '!text-amber-300' : 'text-[var(--wiki-text-muted)]'"
                :title="(studioTab.lockLayout ? 'Diseño protegido' : 'Proteger diseño') + ($store.characters.getSectionProtectionStats(studioTab).lockedBlockCount > 0 ? ' · ' + $store.characters.getSectionProtectionStats(studioTab).lockedBlockCount + ($store.characters.getSectionProtectionStats(studioTab).lockedBlockCount === 1 ? ' bloque protegido' : ' bloques protegidos') : '')">
                <i data-lucide="lock" class="w-4 h-4"></i>
                <span x-show="$store.characters.getSectionProtectionStats(studioTab).lockedBlockCount > 0"
                  class="text-[10.5px] font-mono tabular-nums"
                  x-text="$store.characters.getSectionProtectionStats(studioTab).lockedBlockCount"></span>
              </button>
              <button type="button"
                data-studio-preview-eye-indicator="true"
                @click="$store.characters.toggleStudioPreviewMode(false)"
                class="wiki-flat-btn !p-1.5 inline-flex items-center transition-opacity opacity-75 hover:opacity-100"
                :style="{ color: accentColor }"
                title="Modo vista previa · Clic para volver al editor">
                <i data-lucide="eye" class="w-4 h-4"></i>
              </button>
            </div>

            <!-- Cabecera preview de la sección (se compacta automáticamente si no hay título ni descripción) -->
            <header x-show="(studioTab.label || '').trim().length > 0 || (studioTab.description || '').trim().length > 0 || studioTab.lockLayout"
              class="form-card !py-3.5 !px-5 flex items-center justify-between gap-3 flex-wrap"
              :style="{ borderLeft: '3px solid ' + accentColor }">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-8 h-8 flex items-center justify-center shrink-0 overflow-hidden relative select-none"
                  :style="{ color: accentColor }">
                  <template x-if="studioTab.customIconUrl">
                    <div class="w-full h-full relative overflow-hidden flex items-center justify-center">
                      <img :src="studioTab.customIconUrl" alt=""
                        :class="studioTab.customIconIsGif ? '' : 'w-full h-full object-contain'"
                        :style="studioTab.customIconIsGif ? (studioTab.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
                    </div>
                  </template>
                  <template x-if="!studioTab.customIconUrl">
                    <span class="w-6 h-6 flex items-center justify-center"
                      x-effect="(() => { const ic = studioTab?.icon || 'layers'; $el.innerHTML = '<i data-lucide=&quot;' + ic + '&quot; class=&quot;w-6 h-6&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                  </template>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <h3 x-show="(studioTab.label || '').trim().length > 0"
                      data-studio-custom-color="true"
                      class="category-header-title truncate"
                      :style="{ color: studioTab.titleColor || accentColor }"
                      x-html="$store.characters.formatStudioRichText(studioTab.label || '')"></h3>
                    <span x-show="studioTab.lockLayout" x-cloak
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono text-amber-300 border border-amber-400/35"
                      style="background: rgba(245, 158, 11, 0.12);">
                      <i data-lucide="shield-check" class="w-3 h-3"></i>
                      <span>Diseño protegido</span>
                    </span>
                  </div>
                  <p x-show="(studioTab.description || '').trim().length > 0"
                    class="category-header-desc truncate"
                    x-html="$store.characters.formatStudioRichText(studioTab.description || '')"></p>
                </div>
              </div>
            </header>

            <!-- Renderizador idéntico a Ficha B (inyectado bajo demanda e inicializado síncronamente con Alpine.initTree al abrir Vista Previa) -->
            <div data-studio-live-preview-body="true"
              class="wiki-editorial-fields"
              x-init="window._wimsfMountStudioLivePreview?.($el)"></div>
          </div>
          </template>
          </div>

          <!-- LIENZO DE EDICIÓN NORMAL (ANCHO 1:1 CON VISTA PREVIA Y FICHA B) -->
          <div x-show="!$store.characters.studioPreviewMode"
            data-studio-canvas-bg="true"
            class="w-full max-w-5xl mx-auto px-4 sm:px-8 pt-4 sm:pt-5 pb-8 space-y-5 flex-1 flex flex-col">

            <!-- AVISO DE SOLO LECTURA (REFERENCIA DE CATEGORÍA DEL SISTEMA) -->
            <div x-show="$store.characters.studioReadOnly" x-cloak
              data-studio-readonly-banner="true"
              class="rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs"
              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 8%, rgba(0,0,0,0.28)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 30%, transparent);">
              <div class="flex items-center gap-2 min-w-0">
                <i data-lucide="eye" class="w-4 h-4 shrink-0" :style="\`color: \${accentColor};\`"></i>
                <span style="color: var(--wiki-text-main, #f1f5f9);">
                  Vista de referencia (solo lectura). Explora la estructura de esta categoría del sistema o cópiala para editarla libremente.
                </span>
              </div>
              <button type="button"
                @click="$store.characters.copySystemBlueprintToSheet(studioTab.blueprintId, true)"
                class="wiki-flat-btn is-primary !py-1 !px-2.5 text-[11px] shrink-0">
                <i data-lucide="copy-plus" class="w-3.5 h-3.5"></i>
                <span>Copiar a mi ficha</span>
              </button>
            </div>

            <!-- CABECERA DEL DOCUMENTO (ZONA PROHIBIDA DE SOLTADO: ARRASTRAR AQUÍ CANCELA LIMPIAMENTE) -->
            <div
              @dragover.prevent="dragOverIdx = null; dragOverPos = null; dragOverFullRow = false; dragOverCol = null; canvasDropActive = false;"
              @drop.prevent="resetDragState()"
              class="space-y-1.5 pb-4 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
              <div class="flex items-center gap-3.5">
                <button type="button"
                  :disabled="$store.characters.studioReadOnly"
                  @click="if (!$store.characters.studioReadOnly) { commitFreeText(false); $store.characters.openCreateCustomTabModal(studioTab.id); }"
                  :title="$store.characters.studioReadOnly ? 'Categoría de referencia del sistema' : 'Cambiar ícono o subir imagen propia'"
                  class="w-10 h-10 flex items-center justify-center shrink-0 overflow-hidden relative transition-transform select-none"
                  :class="$store.characters.studioReadOnly ? 'cursor-default' : 'cursor-pointer hover:scale-105'"
                  :style="\`color: \${accentColor};\`">
                  <template x-if="studioTab.customIconUrl">
                    <div class="w-full h-full relative overflow-hidden flex items-center justify-center">
                      <img :src="studioTab.customIconUrl" alt=""
                        :class="studioTab.customIconIsGif ? '' : 'w-full h-full object-contain'"
                        :style="studioTab.customIconIsGif ? (studioTab.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
                    </div>
                  </template>
                  <template x-if="!studioTab.customIconUrl">
                    <span class="w-8 h-8 flex items-center justify-center"
                      x-effect="(() => { const ic = studioTab?.icon || 'layers'; $el.innerHTML = '<i data-lucide=&quot;' + ic + '&quot; class=&quot;w-8 h-8&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                  </template>
                </button>

                <input type="text"
                  x-model="studioTab.label"
                  :readonly="$store.characters.studioReadOnly"
                  data-studio-custom-color="true"
                  @input="if (!$store.characters.studioReadOnly) { $store.characters.scheduleAutoSave(); $store.app.tabsVersion++; }"
                  placeholder="Título de la sección..."
                  class="no-multiline w-full bg-transparent border-none py-0.5 text-2xl sm:text-4xl font-bold leading-snug tracking-tight focus:outline-none placeholder-white/25"
                  :style="{ color: studioTab.titleColor || accentColor, fontFamily: 'var(--font-wiki-heading, inherit)' }" />
                <div x-show="!$store.characters.studioReadOnly" class="flex items-center gap-1 shrink-0">
                  <button type="button"
                    @click.stop="openStudioColorPicker($el, { channelKey: 'tab_title_' + studioTab.id, label: 'Color del título principal', defaultColor: studioTab?.accentColor || '#C8AA6E', getHex: () => studioTab.titleColor || '', setHex: (c) => { $store.characters.pushUndoSnapshot?.('Color del título principal'); studioTab.titleColor = c || ''; $store.characters.scheduleAutoSave(); } })"
                    class="w-4 h-4 rounded-full border border-white/30 hover:scale-110 transition-transform cursor-pointer shrink-0 opacity-75 hover:opacity-100"
                    :style="{ backgroundColor: studioTab.titleColor || accentColor }"
                    title="Cambiar color del título principal"></button>
                  <button type="button"
                    x-show="!!studioTab.titleColor" x-cloak
                    @click.stop="$store.characters.pushUndoSnapshot?.('Restablecer color del título'); studioTab.titleColor = ''; $store.characters.scheduleAutoSave();"
                    class="p-0.5 text-[10px] opacity-70 hover:opacity-100 cursor-pointer"
                    style="color: var(--wiki-text-muted, #94a3b8);"
                    title="Volver al color de la sección">↺</button>
                </div>
              </div>

              <input type="text"
                x-model="studioTab.description"
                :readonly="$store.characters.studioReadOnly"
                @input="if (!$store.characters.studioReadOnly) $store.characters.scheduleAutoSave()"
                placeholder="Añade una breve descripción o subtítulo (opcional)..."
                class="no-multiline w-full bg-transparent border-none text-sm focus:outline-none placeholder-white/25 pl-0 sm:pl-[54px]"
                style="color: var(--wiki-text-muted, #94a3b8);" />
            </div>

            <!-- PIZARRA CONTINUA DE BLOQUES (GRILLA BENTO 12 COLUMNAS + REDIMENSIONADO EN BORDE) -->
            <div id="studio-blocks-grid" x-show="studioFields.length > 0"
              @dragleave="if (!$el.contains($event.relatedTarget)) { dragOverIdx = null; dragOverPos = null; dragOverFullRow = false; }"
              class="studio-bento-grid relative grid grid-cols-1 md:grid-cols-12 gap-x-5 gap-y-6"
              :class="$store.characters.studioReadOnly ? 'pointer-events-none select-none opacity-95' : ''">

              <!-- LÍNEA GUÍA DE FILA COMPLETA (CUANDO SE ARRASTRA UN SEPARADOR / BLOQUE 100% SOBRE UNA FILA DIVIDIDA) -->
              <div x-show="hasActiveDrag && dragOverFullRow && dragOverIdx !== null" x-cloak
                data-drop-indicator="full-row"
                class="pointer-events-none absolute inset-x-0 z-40 flex items-center"
                :style="{ top: dragRowLineTop + 'px' }">
                <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1"
                  :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                <div class="h-[2.5px] flex-1 rounded-full"
                  :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
              </div>

              <template x-for="(field, fIndex) in studioFields" :key="field?.id || fIndex">
                <div
                  x-init="$nextTick(() => $store.characters.bindStudioBentoItem($el, $el.querySelector(':scope > .studio-bento-inner')))"
                  :data-flip-key="field?.id || ('r-' + fIndex)"
                  :data-studio-root-idx="fIndex"
                  draggable="false"
                  @mousedown="selectBlock(field, $event)"
                  @focusin="selectBlock(field)"
                  class="studio-bento-item group/sblock relative rounded-xl transition-all"
                  :class="[
                    ['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix', 'columns', 'collection', 'tabs'].includes(field.type)
                      ? 'col-span-12'
                      : (field.width === 'quarter' ? 'col-span-12 sm:col-span-6 md:col-span-3'
                        : field.width === 'third' ? 'col-span-12 md:col-span-4'
                        : field.width === 'half' ? 'col-span-12 md:col-span-6'
                        : field.width === 'two-thirds' ? 'col-span-12 md:col-span-8'
                        : field.width === 'three-quarters' ? 'col-span-12 md:col-span-9'
                        : 'col-span-12'),
                    (fIndex > 0 && studioFields[fIndex - 1]?.breakAfter) ? 'md:col-start-1' : '',
                    isBlockSelected(field?.id) ? 'studio-block-selected' : '',
                    draggedIdx === fIndex ? 'opacity-35' : ''
                  ]">

                  <!-- LÍNEA GUÍA EXACTA ARRIBA (DROP BEFORE) -->
                  <div x-show="hasActiveDrag && !dragOverFullRow && dragOverIdx === fIndex && dragOverPos === 'before'" x-cloak
                    data-drop-indicator="before"
                    class="pointer-events-none absolute -top-2 inset-x-0 z-30 flex items-center">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                    <div class="h-[2.5px] flex-1 rounded-full"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
                  </div>

                  <!-- LÍNEA GUÍA EXACTA ABAJO (DROP AFTER) -->
                  <div x-show="hasActiveDrag && !dragOverFullRow && dragOverIdx === fIndex && dragOverPos === 'after'" x-cloak
                    data-drop-indicator="after"
                    class="pointer-events-none absolute bottom-1.5 inset-x-0 z-30 flex items-center">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                    <div class="h-[2.5px] flex-1 rounded-full"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
                  </div>

                  <!-- GUÍA VERTICAL IZQUIERDA (ARRASTRAR AL LADO -> CREA COLUMNA IZQUIERDA) -->
                  <div x-show="hasActiveDrag && dragOverIdx === fIndex && dragOverPos === 'left'" x-cloak
                    data-drop-indicator="left"
                    class="pointer-events-none absolute -left-2.5 top-0 bottom-3 z-40 flex flex-col items-center">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0 -mt-1"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                    <div class="w-[3px] flex-1 rounded-full"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 10px \${accentColor};\`"></div>
                    <span class="absolute left-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold whitespace-nowrap shadow-lg"
                      :style="\`background: \${accentColor}; color: #111;\`"
                      x-text="field.type === 'columns' ? '+ Columna izq.' : 'Columna izq.'"></span>
                  </div>

                  <!-- GUÍA VERTICAL DERECHA (ARRASTRAR AL LADO -> CREA COLUMNA DERECHA) -->
                  <div x-show="hasActiveDrag && dragOverIdx === fIndex && dragOverPos === 'right'" x-cloak
                    data-drop-indicator="right"
                    class="pointer-events-none absolute -right-2.5 top-0 bottom-3 z-40 flex flex-col items-center">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0 -mt-1"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                    <div class="w-[3px] flex-1 rounded-full"
                      :style="\`background: \${accentColor}; box-shadow: 0 0 10px \${accentColor};\`"></div>
                    <span class="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold whitespace-nowrap shadow-lg"
                      :style="\`background: \${accentColor}; color: #111;\`"
                      x-text="field.type === 'columns' ? '+ Columna der.' : 'Columna der.'"></span>
                  </div>

                  <!-- INDICADOR DE ACOPLAR @FICHA DIRECTO SOBRE BLOQUE DE TEXTO -->
                  <div x-show="hasActiveDrag && dragOverIdx === fIndex && dragOverPos === 'attach_char_link'" x-cloak
                    data-drop-indicator="attach-char-link"
                    class="pointer-events-none absolute inset-0 z-40 rounded-xl border-2 flex items-center justify-center"
                    :style="{ borderColor: accentColor, background: 'color-mix(in srgb, ' + accentColor + ' 14%, rgba(0,0,0,0.45))' }">
                    <span class="px-3 py-1 rounded-full text-xs font-semibold shadow-lg"
                      :style="\`background: \${accentColor}; color: #111;\`">Soltar para activar vínculos @ficha</span>
                  </div>

                  <!-- TIRADOR DE REDIMENSIONADO EN EL BORDE DERECHO (ARRASTRAR HORIZONTALMENTE EN 12 COLS) -->
                  <div x-show="!$store.characters.studioReadOnly && !['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix', 'columns', 'collection', 'tabs'].includes(field.type)"
                    data-resize-handle="right"
                    class="studio-resize-handle hidden md:flex"
                    :class="resizingIdx === fIndex ? 'is-resizing' : ''"
                    @mousedown.prevent.stop="startBlockResize(fIndex, $event, $el.parentElement)"
                    @dblclick.prevent.stop="$store.characters.setStudioFieldWidth(fIndex, 'full')"
                    title="Arrastra el borde derecho para ajustar la proporción (doble clic = 100%)"></div>

                  <!-- BADGE FLOTANTE EN VIVO JUNTO AL TIRADOR DERECHO (NO TAPA BOTONES SUPERIORES) -->
                  <div x-show="resizingIdx === fIndex" x-cloak
                    data-resize-badge="live"
                    class="pointer-events-none absolute top-1/2 -translate-y-1/2 right-2 z-40 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shadow-lg"
                    :style="{ background: accentColor, color: '#111' }"
                    x-text="$store.characters.getStudioWidthLabel(field.width)"></div>

                  <!-- CONTROLES DEL BLOQUE (anclados a la esquina superior derecha; unificados con + Etiqueta si está vacía) -->
                  <div x-show="!$store.characters.studioReadOnly"
                    data-studio-block-controls="true"
                    class="flex items-center gap-0.5 absolute opacity-0 pointer-events-none group-hover/sblock:opacity-100 group-hover/sblock:pointer-events-auto group-focus-within/sblock:opacity-100 group-focus-within/sblock:pointer-events-auto transition-opacity z-20 rounded-md px-0.5 py-0.5 border shadow-sm backdrop-blur-sm"
                    style="background: color-mix(in srgb, var(--wiki-bg-panel, #16181f) 92%, transparent); border-color: var(--wiki-border, rgba(255,255,255,0.12));"
                    :class="[
                      ['columns', 'card', 'toggle', 'tabs'].includes(field.type)
                        ? '-top-3 right-2'
                        : (['heading', 'divider', 'spacer'].includes(field.type)
                          ? 'top-0.5 right-0.5'
                          : (isFieldLabelVisible(field) ? '-top-1 right-0' : 'top-1.5 right-1.5')),
                      isBlockSelected(field?.id) ? '!opacity-95 !pointer-events-auto' : ''
                    ]">
                    <button type="button"
                      x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar', 'columns', 'toggle', 'card', 'tabs'].includes(field.type) && !isFieldLabelVisible(field)" x-cloak
                      data-studio-add-label-btn="true"
                      @click.stop="openEmptyLabelEditor(field)"
                      class="px-1.5 py-0 text-[10px] font-medium leading-5 rounded hover:bg-white/10 text-slate-200 hover:text-white cursor-pointer transition-colors"
                      title="Añadir título a este campo">
                      + Etiqueta
                    </button>
                    <span @pointerdown.stop="startStudioPointerDrag($event, { kind: 'root', index: fIndex, field })"
                      class="w-5 h-5 rounded flex items-center justify-center hover:bg-white/10 text-slate-400 hover:text-white cursor-grab active:cursor-grabbing select-none touch-none"
                      title="Arrastra desde aquí para mover este bloque">
                      <i data-lucide="grip-vertical" class="w-3.5 h-3.5"></i>
                    </span>
                    <button type="button" @click.stop="openSidebarForBlock(fIndex)"
                      class="w-5 h-5 rounded flex items-center justify-center hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      title="Añadir bloque debajo (+)">
                      <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    </button>
                    <button type="button"
                      data-studio-gutter-delete="true"
                      @click.stop="if (isBlockSelected(field?.id)) clearSelectedBlock(); $store.characters.removeStudioField(fIndex)"
                      class="w-5 h-5 rounded flex items-center justify-center hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer transition-colors"
                      title="Eliminar este bloque (Supr)">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>

                  <div class="studio-bento-inner">
                    <!-- BLOQUE CONTENEDOR DE COLUMNAS REALES (2-3 COLUMNAS + DIVISOR AJUSTABLE) -->
                    <template x-if="field?.type === 'columns'">
                      <div x-data="{ colBlockId: field.id }"
                        data-studio-columns-block="true"
                        class="rounded-2xl border border-transparent hover:border-white/[0.08] transition-colors p-1.5 -mx-1.5 space-y-2"
                        :style="colResizing?.colBlockId === field.id ? \`border-color: color-mix(in srgb, \${accentColor} 45%, transparent); background: rgba(255,255,255,0.015);\` : ''">

                        <!-- Indicador mínimo de columnas (presets, +columna, desagrupar y eliminar ahora viven en la cinta Inicio) -->
                        <div x-show="colResizing?.colBlockId === field.id" x-cloak
                          class="flex items-center gap-1.5 px-1 text-[10.5px] font-mono" style="color: var(--wiki-text-muted, #94a3b8);">
                          <i data-lucide="columns-2" class="w-3.5 h-3.5" :style="\`color: \${accentColor};\`"></i>
                          <span class="uppercase tracking-wider font-semibold">Columnas</span>
                          <span class="opacity-65" x-text="(field.columns || []).map(c => Math.round(c.width || 50) + '%').join(' / ')"></span>
                        </div>

                        <!-- FILA FLEX DE COLUMNAS CON DIVISOR VERTICAL ARRASTRABLE -->
                        <div class="studio-columns-row">
                          <template x-for="(colPane, colIdx) in (field.columns || [])" :key="colPane.id || colIdx">
                            <div class="contents">
                              <!-- PANE DE COLUMNA INDIVIDUAL -->
                              <div class="studio-column-pane group/colpane relative rounded-xl border transition-colors p-2.5"
                                :data-studio-pane-block="colBlockId"
                                :data-studio-pane-col="colIdx"
                                :style="\`--col-weight: \${colPane.width || 50}; border-color: \${(dragOverCol?.colBlockId === colBlockId && dragOverCol?.colIdx === colIdx && dragOverCol?.pos === 'end') ? accentColor : 'var(--wiki-border, rgba(255,255,255,0.08))'}; background: \${(dragOverCol?.colBlockId === colBlockId && dragOverCol?.colIdx === colIdx && dragOverCol?.pos === 'end') ? 'color-mix(in srgb, ' + accentColor + ' 6%, transparent)' : 'rgba(255,255,255,0.015)'};\`">

                                <!-- Botón discreto para quitar esta columna (rescata sus bloques) -->
                                <button type="button"
                                  @click.stop="$store.characters.removeColumnFromColumnsBlock(colBlockId, colIdx)"
                                  class="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-md flex items-center justify-center opacity-0 group-hover/colpane:opacity-70 hover:!opacity-100 hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer transition-opacity"
                                  title="Quitar esta columna (sus bloques se conservarán en la columna vecina)">
                                  <i data-lucide="x" class="w-3 h-3"></i>
                                </button>

                                ${renderNestedContainerChildren('colPane.fields || []', 'Arrastra un bloque aquí')}
                              </div>

                              <!-- DIVISOR VERTICAL AJUSTABLE ENTRE COLUMNAS ADYACENTES -->
                              <template x-if="colIdx < (field.columns || []).length - 1">
                                <div class="studio-col-divider"
                                  data-col-divider="true"
                                  :class="(colResizing?.colBlockId === colBlockId && colResizing?.dividerIdx === colIdx) ? 'is-resizing' : ''"
                                  @mousedown.prevent.stop="startColDividerResize(colBlockId, colIdx, $event, $el.closest('.studio-columns-row'))"
                                  @dblclick.prevent.stop="$store.characters.resetColumnsBlockWidths(colBlockId)"
                                  title="Arrastra para ajustar el ancho de las columnas (doble clic = igualar)">
                                  <div x-show="colResizing?.colBlockId === colBlockId && colResizing?.dividerIdx === colIdx" x-cloak
                                    data-col-resize-badge="live"
                                    class="pointer-events-none absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 z-50 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold whitespace-nowrap shadow-xl"
                                    :style="{ background: accentColor, color: '#111' }"
                                    x-text="Math.round(field.columns[colIdx]?.width || 50) + '% / ' + Math.round(field.columns[colIdx + 1]?.width || 50) + '%'"></div>
                                </div>
                              </template>
                            </div>
                          </template>
                        </div>
                      </div>
                    </template>

                    <!-- BLOQUE CONTENEDOR ACORDEÓN / DESPLEGABLE (TOGGLE) -->
                    <template x-if="field?.type === 'toggle'">
                      <div x-data="{ colBlockId: field.id, colIdx: null }"
                        data-studio-toggle-block="true"
                        :data-studio-container-block="colBlockId"
                        data-studio-container-kind="toggle"
                        @dragover.prevent="const _r = $el.getBoundingClientRect(); if (canDropIntoContainer(colBlockId) && ($event.clientY - _r.top) > 12 && (_r.bottom - $event.clientY) > 12) { $event.stopPropagation(); if (field.collapsed) field.collapsed = false; handleColPaneDragOver(colBlockId, null, $event, $el); }"
                        @dragleave="if (!$el.contains($event.relatedTarget) && dragOverCol?.colBlockId === colBlockId && (dragOverCol?.colIdx ?? null) === null) dragOverCol = null;"
                        @drop.prevent="if (dragOverCol?.colBlockId === colBlockId && canDropIntoContainer(colBlockId)) { $event.stopPropagation(); handleColDrop(colBlockId, null); }"
                        class="group/colpane relative rounded-2xl border transition-all min-w-0"
                        :style="(() => {
                          const isTargeted = hasActiveDrag && dragOverCol?.colBlockId === colBlockId && canDropIntoContainer(colBlockId);
                          return isTargeted
                            ? { borderColor: accentColor, background: 'color-mix(in srgb, ' + accentColor + ' 7%, rgba(255,255,255,0.02))', boxShadow: '0 0 0 1px ' + accentColor }
                            : { borderColor: 'var(--wiki-border, rgba(255,255,255,0.1))', background: 'rgba(255,255,255,0.02)' };
                        })()">

                        <!-- Indicador claro de incorporación dentro del acordeón -->
                        <div x-show="hasActiveDrag && dragOverCol?.colBlockId === colBlockId && canDropIntoContainer(colBlockId)" x-cloak
                          data-container-drop-badge="toggle"
                          class="pointer-events-none px-3 py-1 text-[10.5px] font-mono font-semibold flex items-center gap-1.5 border-b"
                          :style="{ background: 'color-mix(in srgb, ' + accentColor + ' 16%, transparent)', borderColor: 'color-mix(in srgb, ' + accentColor + ' 35%, transparent)', color: accentColor }">
                          <span>↓</span>
                          <span x-text="'Se incorporará dentro del acordeón «' + ((field.label || '').trim() || 'Desplegable') + '»'"></span>
                        </div>

                        <!-- Cabecera del acordeón -->
                        <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-3 py-2.5 min-w-0">
                          <div class="flex items-center gap-1.5 flex-1 min-w-[96px]">
                            <button type="button"
                              data-studio-toggle-trigger="true"
                              @click.stop="$store.characters.toggleStudioAccordion(field)"
                              class="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                              :style="\`color: \${accentColor};\`"
                              :title="field.collapsed ? 'Desplegar sección' : 'Plegar sección'">
                              <i data-lucide="chevron-right" class="w-4 h-4 transition-transform duration-150"
                                :class="field.collapsed ? '' : 'rotate-90'"></i>
                            </button>
                            <input type="text"
                              x-model="field.label"
                              :data-studio-focus="field.id"
                              @input="$store.characters.scheduleAutoSave()"
                              placeholder="Título del desplegable..."
                              class="no-multiline flex-1 min-w-0 bg-transparent border-none text-sm font-semibold focus:outline-none placeholder-white/30"
                              style="color: var(--wiki-text-main, #f1f5f9);" />
                            <span x-show="field.collapsed" x-cloak
                              class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] shrink-0"
                              style="color: var(--wiki-text-muted);"
                              x-text="((field.fields || []).length === 0) ? 'Vacío' : ((field.fields || []).length === 1 ? '1 bloque' : (field.fields || []).length + ' bloques')"></span>
                          </div>
                        </div>

                        <!-- Cuerpo interior desplegable con zona de soltado -->
                        <div x-show="!field.collapsed"
                          class="px-3 pb-3 pt-1"
                          @dragover.prevent.stop="handleColPaneDragOver(colBlockId, null, $event, $el)"
                          @dragleave="if (!$el.contains($event.relatedTarget) && dragOverCol?.colBlockId === colBlockId && (dragOverCol?.colIdx ?? null) === null) dragOverCol = null;"
                          @drop.prevent.stop="handleColDrop(colBlockId, null)">
                          <div class="pl-3 border-l-2 space-y-2"
                            :style="\`border-color: color-mix(in srgb, \${accentColor} 32%, transparent);\`">
                            ${renderNestedContainerChildren('field.fields || []', 'Arrastra bloques aquí dentro del acordeón')}
                          </div>
                        </div>
                      </div>
                    </template>

                    <!-- BLOQUE CONTENEDOR TARJETA / GRUPO (ESTILO NATIVO .form-card SEPARADO IGUAL A LAS SECCIONES DEL SISTEMA) -->
                    <template x-if="field?.type === 'card'">
                      <div x-data="{ colBlockId: field.id, colIdx: null, cardMenuOpen: false, cardIconOpen: false }"
                        data-studio-card-block="true"
                        :data-studio-container-block="colBlockId"
                        data-studio-container-kind="card"
                        @dragover.prevent="const _r = $el.getBoundingClientRect(); if (canDropIntoContainer(colBlockId) && ($event.clientY - _r.top) > 12 && (_r.bottom - $event.clientY) > 12) { $event.stopPropagation(); handleColPaneDragOver(colBlockId, null, $event, $el); }"
                        @dragleave="if (!$el.contains($event.relatedTarget) && dragOverCol?.colBlockId === colBlockId && (dragOverCol?.colIdx ?? null) === null) dragOverCol = null;"
                        @drop.prevent="if (dragOverCol?.colBlockId === colBlockId && canDropIntoContainer(colBlockId)) { $event.stopPropagation(); handleColDrop(colBlockId, null); }"
                        class="group/colpane relative transition-all space-y-3 min-w-0"
                        :class="[
                          (field.cardStyle || 'framed') === 'transparent'
                            ? 'py-2 px-1 rounded-xl'
                            : 'form-card !p-4 sm:!p-5',
                          (field.cardStyle || 'framed') === 'transparent' && (field.cardBarSide || 'left') === 'left'
                            ? 'border-l-[3px] pl-4'
                            : ((field.cardStyle || 'framed') === 'transparent' && (field.cardBarSide || 'left') === 'top' ? 'border-t-[3px] pt-3' : '')
                        ]"
                        :style="(() => {
                          const col = field.cardColor || accentColor;
                          const st = field.cardStyle || 'framed';
                          const side = field.cardBarSide || 'left';
                          const isTargeted = hasActiveDrag && dragOverCol?.colBlockId === colBlockId && canDropIntoContainer(colBlockId);
                          let css = '';
                          if (isTargeted) {
                            css += 'background: color-mix(in srgb, ' + col + ' 8%, var(--wiki-bg-panel, #181a22)); border-color: ' + col + '; box-shadow: 0 0 0 1px ' + col + ';';
                          } else if (st === 'transparent') {
                            css += 'background: transparent; border-color: transparent;';
                          } else if (st === 'section') {
                            css += 'background: color-mix(in srgb, ' + col + ' 4%, var(--wiki-bg-panel, #181a22));';
                          }
                          if (side === 'left') css += ' border-left: 3px solid ' + col + ';';
                          else if (side === 'top') css += ' border-top: 3px solid ' + col + ';';
                          return css;
                        })()">

                        <!-- Indicador claro de incorporación dentro de la tarjeta -->
                        <div x-show="hasActiveDrag && dragOverCol?.colBlockId === colBlockId && canDropIntoContainer(colBlockId)" x-cloak
                          data-container-drop-badge="card"
                          class="pointer-events-none -mx-1 px-2.5 py-1 rounded-lg text-[10.5px] font-mono font-semibold flex items-center gap-1.5"
                          :style="{ background: 'color-mix(in srgb, ' + (field.cardColor || accentColor) + ' 18%, transparent)', color: field.cardColor || accentColor }">
                          <span>↓</span>
                          <span x-text="'Se incorporará dentro de «' + ((field.label || '').trim() || 'Tarjeta') + '»'"></span>
                        </div>

                        <!-- Cabecera nativa de tarjeta (ícono + título/subtítulo alineados + píldora • 0 / N + micro-controles) -->
                        <div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 pb-2.5 border-b min-w-0"
                          :style="\`border-color: var(--wiki-border, rgba(255,255,255,0.09));\`">
                          <div class="flex items-start gap-2.5 flex-1 min-w-[110px]">
                            <!-- Selector de ícono de tarjeta (sistema o imagen propia) -->
                            <div class="relative shrink-0 mt-0.5" @click.stop @click.outside="cardIconOpen = false">
                              <button type="button"
                                data-card-icon-picker-btn="true"
                                @click="cardMenuOpen = false; widthMenuIdx = null; cardIconOpen = !cardIconOpen; $nextTick(() => window.lucide?.createIcons?.({ root: $el.parentElement }))"
                                class="w-6 h-6 rounded-md flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer shrink-0 overflow-hidden"
                                :style="\`color: \${field.cardColor || accentColor};\`"
                                title="Cambiar ícono de la tarjeta (del sistema o propio)">
                                <template x-if="field.cardCustomIconUrl">
                                  <img :src="field.cardCustomIconUrl" alt="" class="w-5 h-5 object-contain" />
                                </template>
                                <template x-if="!field.cardCustomIconUrl && (field.cardIcon || 'box') !== 'none'">
                                  <span class="w-5 h-5 flex items-center justify-center"
                                    x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (field.cardIcon || 'box') + '&quot; class=&quot;w-5 h-5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                                </template>
                                <template x-if="!field.cardCustomIconUrl && field.cardIcon === 'none'">
                                  <span class="w-2 h-2 rounded-full opacity-45" :style="\`background: \${field.cardColor || accentColor};\`"></span>
                                </template>
                              </button>

                              <!-- Popover selector de ícono (sistema + subir propio) -->
                              <div x-show="cardIconOpen" x-cloak
                                data-card-icon-popover="true"
                                class="absolute left-0 mt-1 w-64 p-2.5 rounded-xl border shadow-2xl z-50 space-y-2"
                                style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
                                <div class="flex items-center justify-between gap-2 text-[10.5px] font-mono" style="color: var(--wiki-text-muted);">
                                  <span>Ícono de tarjeta</span>
                                  <button type="button" @click="$store.characters.setStudioCardIcon(field, 'none'); cardIconOpen = false;"
                                    class="hover:text-white cursor-pointer">Sin ícono</button>
                                </div>
                                <div class="grid grid-cols-7 gap-1 max-h-36 overflow-y-auto custom-scrollbar">
                                  <template x-for="ic in $store.characters.getStudioCardIcons()" :key="ic.id">
                                    <button type="button"
                                      @click="$store.characters.setStudioCardIcon(field, ic.id); cardIconOpen = false;"
                                      :title="ic.label"
                                      class="h-7 rounded-md flex items-center justify-center hover:bg-white/10 cursor-pointer transition-colors"
                                      :style="(!field.cardCustomIconUrl && (field.cardIcon || 'box') === ic.id)
                                        ? \`background: color-mix(in srgb, \${field.cardColor || accentColor} 20%, transparent); color: \${field.cardColor || accentColor};\`
                                        : 'color: var(--wiki-text-muted);'"
                                      x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + ic.id + '&quot; class=&quot;w-3.5 h-3.5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></button>
                                  </template>
                                </div>
                                <div class="pt-1.5 border-t flex items-center justify-between gap-2" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                                  <label class="wiki-flat-btn !py-1 !px-2 text-[11px] cursor-pointer flex-1 justify-center">
                                    <i data-lucide="upload" class="w-3 h-3"></i>
                                    <span>Subir ícono propio</span>
                                    <input type="file" accept="image/*,image/gif" class="hidden"
                                      @change="$store.characters.uploadStudioCardIcon($event, field); cardIconOpen = false;" />
                                  </label>
                                  <button type="button" x-show="field.cardCustomIconUrl"
                                    @click="$store.characters.clearStudioCardCustomIcon(field)"
                                    class="p-1 rounded hover:bg-rose-500/15 text-rose-400 cursor-pointer" title="Quitar ícono propio">
                                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div class="flex-1 min-w-0 space-y-0.5">
                              <input type="text"
                                x-model="field.label"
                                :data-studio-focus="field.id"
                                @input="$store.characters.scheduleAutoSave()"
                                placeholder="Título de la tarjeta..."
                                class="no-multiline w-full bg-transparent border-none text-base sm:text-[17px] font-bold tracking-tight leading-snug focus:outline-none placeholder-white/30"
                                :class="field.showHeader === false ? 'opacity-45 line-through' : ''"
                                :style="\`color: \${field.cardColor || accentColor}; font-family: var(--font-wiki-heading, inherit);\`" />
                              <input type="text"
                                x-model="field.cardSubtitle"
                                @input="$store.characters.scheduleAutoSave()"
                                placeholder="Subtítulo opcional..."
                                class="no-multiline w-full bg-transparent border-none text-xs opacity-75 focus:outline-none placeholder-white/25"
                                style="color: var(--wiki-text-muted, #94a3b8);" />
                            </div>
                          </div>

                          <div class="flex items-center gap-1.5 ml-auto shrink-0">
                            <!-- Píldora nativa de progreso (• 0 / N) -->
                            <span x-show="field.showProgress" x-cloak
                              data-card-progress-badge="true"
                              class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                              style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                              <span class="w-1.5 h-1.5 rounded-full"
                                :style="(() => { const p = $store.characters.getStudioCardProgress(field); const c = field.cardColor || accentColor; return p.percent >= 100 && p.total > 0 ? 'background: #10b981;' : (p.filled > 0 ? 'background: ' + c + ';' : 'background: rgba(255,255,255,0.22);'); })()"></span>
                              <span x-text="(() => { const p = $store.characters.getStudioCardProgress(field); return p.filled + ' / ' + p.total; })()"></span>
                            </span>

                            <!-- Acceso directo a opciones de tarjeta en la cinta Inicio (cero menús solapados) -->
                            <button type="button"
                              data-card-options-btn="true"
                              @click.stop="selectBlock(field); ribbonTab = 'home'; ribbonCollapsed = false;"
                              class="p-1 rounded-md opacity-0 group-hover/sblock:opacity-75 hover:!opacity-100 hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer transition-opacity"
                              title="Editar estilo, barra, color y opciones en la cinta superior">
                              <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>
                        </div>

                        <!-- Cuerpo interior de la tarjeta con grilla real 12 columnas y soporte para arrastrar columnas dentro -->
                        <div class="space-y-2 min-w-0"
                          @dragover.prevent.stop="handleColPaneDragOver(colBlockId, null, $event, $el)"
                          @dragleave="if (!$el.contains($event.relatedTarget) && dragOverCol?.colBlockId === colBlockId && (dragOverCol?.colIdx ?? null) === null) dragOverCol = null;"
                          @drop.prevent.stop="handleColDrop(colBlockId, null)">
                          ${renderNestedContainerChildren('field.fields || []', 'Arrastra cualquier bloque o columnas dentro de esta tarjeta', true)}
                        </div>
                      </div>
                    </template>

                    <!-- BLOQUE CONTENEDOR SUB-PESTAÑAS / FASES INTERNAS (TABS) -->
                    <template x-if="field?.type === 'tabs'">
                      <div x-data="{
                          colBlockId: field.id,
                          tabsIconOpen: false,
                          get colIdx() { return $store.characters.getStudioTabsActiveIndex(field); }
                        }"
                        data-studio-tabs-block="true"
                        :data-studio-container-block="colBlockId"
                        data-studio-container-kind="tabs"
                        @dragover.prevent="const _r = $el.getBoundingClientRect(); if (canDropIntoContainer(colBlockId) && ($event.clientY - _r.top) > 12 && (_r.bottom - $event.clientY) > 12) { $event.stopPropagation(); handleColPaneDragOver(colBlockId, colIdx, $event, $el); }"
                        @dragleave="if (!$el.contains($event.relatedTarget) && dragOverCol?.colBlockId === colBlockId) dragOverCol = null;"
                        @drop.prevent="if (dragOverCol?.colBlockId === colBlockId && canDropIntoContainer(colBlockId)) { $event.stopPropagation(); handleColDrop(colBlockId, dragOverCol?.colIdx ?? colIdx); }"
                        class="group/colpane relative form-card !p-4 sm:!p-5 flex flex-col gap-2.5 min-w-0 transition-all"
                        :style="(() => {
                          const col = field.tabsColor || accentColor;
                          const isTargeted = hasActiveDrag && dragOverCol?.colBlockId === colBlockId && canDropIntoContainer(colBlockId);
                          return isTargeted
                            ? { borderColor: col, background: 'color-mix(in srgb, ' + col + ' 8%, var(--wiki-bg-panel, #181a22))', boxShadow: '0 0 0 1px ' + col }
                            : {};
                        })()">

                        <!-- Indicador claro de incorporación dentro de la fase / sub-pestaña -->
                        <div x-show="hasActiveDrag && dragOverCol?.colBlockId === colBlockId && canDropIntoContainer(colBlockId)" x-cloak
                          data-container-drop-badge="tabs"
                          class="pointer-events-none -mx-1 px-2.5 py-1 rounded-lg text-[10.5px] font-mono font-semibold flex items-center gap-1.5"
                          :style="{ background: 'color-mix(in srgb, ' + (field.tabsColor || accentColor) + ' 18%, transparent)', color: field.tabsColor || accentColor }">
                          <span>↓</span>
                          <span x-text="'Se incorporará en la fase «' + ((field.tabs?.[dragOverCol?.colIdx ?? colIdx]?.label || '').trim() || ('Fase ' + ((dragOverCol?.colIdx ?? colIdx) + 1))) + '»'"></span>
                        </div>

                        <!-- Cabecera discreta del bloque de pestañas (ícono personalizable + título opcional + estilo + color + acciones) -->
                        <div class="flex flex-wrap items-center justify-between gap-2 min-w-0">
                          <div class="flex items-center gap-2 flex-1 min-w-[140px]">
                            <!-- Selector de ícono (sistema + subir propio si el secreto está activado) -->
                            <div class="relative shrink-0" @click.stop @click.outside="tabsIconOpen = false">
                              <button type="button"
                                data-tabs-icon-picker-btn="true"
                                @click="tabsIconOpen = !tabsIconOpen; $nextTick(() => window.lucide?.createIcons?.({ root: $el.parentElement }))"
                                class="w-6 h-6 rounded-md flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer shrink-0 overflow-hidden"
                                :class="!(field.label || '').trim() ? 'opacity-50 hover:opacity-100' : ''"
                                :style="{ color: field.tabsColor || accentColor }"
                                title="Cambiar ícono del bloque de fases (visible cuando tiene título)">
                                <template x-if="field.tabsCustomIconUrl">
                                  <img :src="field.tabsCustomIconUrl" alt="" class="w-5 h-5 object-contain" />
                                </template>
                                <template x-if="!field.tabsCustomIconUrl && (field.tabsIcon || 'folder-kanban') !== 'none'">
                                  <span class="w-4 h-4 flex items-center justify-center"
                                    x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (field.tabsIcon || 'folder-kanban') + '&quot; class=&quot;w-4 h-4&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                                </template>
                                <template x-if="!field.tabsCustomIconUrl && field.tabsIcon === 'none'">
                                  <span class="w-2 h-2 rounded-full opacity-45" :style="{ background: field.tabsColor || accentColor }"></span>
                                </template>
                              </button>

                              <!-- Popover selector de ícono de fases -->
                              <div x-show="tabsIconOpen" x-cloak
                                data-tabs-icon-popover="true"
                                class="absolute left-0 mt-1 w-64 p-2.5 rounded-xl border shadow-2xl z-50 space-y-2"
                                style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
                                <div class="flex items-center justify-between gap-2 text-[10.5px] font-mono" style="color: var(--wiki-text-muted);">
                                  <span>Ícono de fases</span>
                                  <button type="button" @click="$store.characters.setStudioTabsIcon(field, 'none'); tabsIconOpen = false;"
                                    class="hover:text-white cursor-pointer">Sin ícono</button>
                                </div>
                                <div class="grid grid-cols-7 gap-1 max-h-36 overflow-y-auto custom-scrollbar">
                                  <template x-for="ic in $store.characters.getStudioCardIcons()" :key="ic.id">
                                    <button type="button"
                                      @click="$store.characters.setStudioTabsIcon(field, ic.id); tabsIconOpen = false;"
                                      :title="ic.label"
                                      class="h-7 rounded-md flex items-center justify-center hover:bg-white/10 cursor-pointer transition-colors"
                                      :style="(!field.tabsCustomIconUrl && (field.tabsIcon || 'folder-kanban') === ic.id)
                                        ? { background: 'color-mix(in srgb, ' + (field.tabsColor || accentColor) + ' 20%, transparent)', color: field.tabsColor || accentColor }
                                        : { color: 'var(--wiki-text-muted)' }"
                                      x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + ic.id + '&quot; class=&quot;w-3.5 h-3.5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></button>
                                  </template>
                                </div>
                                <!-- Subir ícono propio (solo si el secreto "Where is my favicon" está desbloqueado) -->
                                <div x-show="$store.settings.faviconEasterEggUnlocked || field.tabsCustomIconUrl" x-cloak
                                  data-tabs-custom-icon-upload="true"
                                  class="pt-1.5 border-t flex items-center justify-between gap-2"
                                  style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                                  <label x-show="$store.settings.faviconEasterEggUnlocked"
                                    class="wiki-flat-btn !py-1 !px-2 text-[11px] cursor-pointer flex-1 justify-center">
                                    <i data-lucide="upload" class="w-3 h-3"></i>
                                    <span>Subir ícono propio</span>
                                    <input type="file" accept="image/*,image/gif" class="hidden"
                                      @change="$store.characters.uploadStudioTabsIcon($event, field); tabsIconOpen = false;" />
                                  </label>
                                  <button type="button" x-show="field.tabsCustomIconUrl"
                                    @click="$store.characters.clearStudioTabsCustomIcon(field)"
                                    class="p-1 rounded hover:bg-rose-500/15 text-rose-400 cursor-pointer" title="Quitar ícono propio">
                                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                  </button>
                                </div>
                              </div>
                            </div>

                            <input type="text"
                              x-model="field.label"
                              :data-studio-focus="field.id"
                              @input="$store.characters.scheduleAutoSave()"
                              placeholder="Título opcional (ej. Fases de combate, Builds)..."
                              class="no-multiline w-full bg-transparent border-none py-0.5 text-sm font-bold leading-snug tracking-tight focus:outline-none placeholder-white/25"
                              :style="{ color: field.tabsColor || accentColor, fontFamily: 'var(--font-wiki-heading, inherit)' }" />
                          </div>
                        </div>

                        <!-- Barra interactiva de sub-pestañas (soporta renombrar inline y soltar bloques sobre cualquier pestaña) -->
                        <div data-studio-tabs-bar="true"
                          class="flex flex-wrap items-center gap-1.5 min-w-0"
                          :class="(field.tabsStyle || 'underline') === 'underline' ? 'border-b pb-0' : 'pb-1'"
                          :style="(field.tabsStyle || 'underline') === 'underline' ? { borderColor: 'var(--wiki-border, rgba(255,255,255,0.1))' } : {}">

                          <template x-for="(pane, pIdx) in $store.characters.ensureStudioTabsPanes(field)" :key="pane.id || pIdx">
                            <div
                              data-studio-tab-item="true"
                              :data-studio-tab-pill-block="colBlockId"
                              :data-studio-tab-pill-idx="pIdx"
                              @click.stop="$store.characters.selectStudioTabPane(field, pane.id)"
                              @dragover.prevent.stop="handleColPaneDragOver(colBlockId, pIdx, $event, $el)"
                              @dragleave="if (!$el.contains($event.relatedTarget) && dragOverCol?.colBlockId === colBlockId && dragOverCol?.colIdx === pIdx) dragOverCol = null;"
                              @drop.prevent.stop="handleColDrop(colBlockId, pIdx)"
                              class="group/tabitem relative flex items-center gap-1 transition-all cursor-pointer select-none"
                              :class="[
                                (field.tabsStyle || 'underline') === 'pills'
                                  ? 'px-2.5 py-1.5 rounded-lg text-xs font-semibold'
                                  : 'px-2.5 py-2 text-xs font-semibold border-b-2 -mb-[1px]'
                              ]"
                              :style="(() => {
                                const col = field.tabsColor || accentColor;
                                const isActive = pane.id === field.activeTabId;
                                const isDropOver = hasActiveDrag && dragOverCol?.colBlockId === colBlockId && dragOverCol?.colIdx === pIdx;
                                if ((field.tabsStyle || 'underline') === 'pills') {
                                  if (isDropOver) return { background: 'color-mix(in srgb, ' + col + ' 26%, transparent)', color: col, boxShadow: '0 0 0 1px ' + col };
                                  if (isActive) return { background: 'color-mix(in srgb, ' + col + ' 18%, transparent)', color: col };
                                  return { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' };
                                }
                                if (isDropOver) return { borderColor: col, color: col, background: 'color-mix(in srgb, ' + col + ' 14%, transparent)' };
                                if (isActive) return { borderColor: col, color: col };
                                return { borderColor: 'transparent', color: 'var(--wiki-text-muted, #94a3b8)' };
                              })()">

                              <!-- Activa: input inline editable para renombrar directamente -->
                              <template x-if="pane.id === field.activeTabId">
                                <input type="text"
                                  data-studio-tab-label-input="true"
                                  x-model="pane.label"
                                  @click.stop
                                  @input="$store.characters.scheduleAutoSave()"
                                  :size="Math.max(5, Math.min(24, (pane.label || '').length + 1))"
                                  placeholder="Nombre..."
                                  class="no-multiline bg-transparent border-none text-xs font-semibold focus:outline-none placeholder-white/30 min-w-[44px] max-w-[180px]"
                                  :style="{ color: field.tabsColor || accentColor }" />
                              </template>

                              <!-- Inactiva: texto limpio -->
                              <template x-if="pane.id !== field.activeTabId">
                                <span class="truncate max-w-[160px]" x-text="pane.label || ('Fase ' + (pIdx + 1))"></span>
                              </template>

                              <!-- Contador discreto de bloques dentro de esta pestaña -->
                              <span x-show="(pane.fields || []).length > 0"
                                class="text-[9.5px] font-mono px-1 py-0.2 rounded opacity-65 shrink-0"
                                style="background: rgba(255,255,255,0.06);"
                                x-text="(pane.fields || []).length"></span>

                              <!-- Micro-acciones de la pestaña activa (mover izq/der, duplicar, eliminar) -->
                              <div x-show="pane.id === field.activeTabId"
                                class="flex items-center gap-0.5 pl-0.5 ml-0.5 border-l"
                                style="border-color: rgba(255,255,255,0.12);"
                                @click.stop>
                                <button type="button"
                                  x-show="pIdx > 0"
                                  @click="$store.characters.moveStudioTabPane(field, pIdx, -1)"
                                  class="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                                  title="Mover pestaña a la izquierda">
                                  <i data-lucide="chevron-left" class="w-3 h-3"></i>
                                </button>
                                <button type="button"
                                  x-show="pIdx < (field.tabs || []).length - 1"
                                  @click="$store.characters.moveStudioTabPane(field, pIdx, 1)"
                                  class="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                                  title="Mover pestaña a la derecha">
                                  <i data-lucide="chevron-right" class="w-3 h-3"></i>
                                </button>
                                <button type="button"
                                  @click="$store.characters.duplicateStudioTabPane(field, pIdx)"
                                  class="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                                  title="Duplicar esta pestaña con sus bloques">
                                  <i data-lucide="copy" class="w-3 h-3"></i>
                                </button>
                                <button type="button"
                                  x-show="(field.tabs || []).length > 1"
                                  @click="$store.characters.removeStudioTabPane(field, pIdx)"
                                  class="p-0.5 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"
                                  title="Eliminar esta pestaña">
                                  <i data-lucide="x" class="w-3 h-3"></i>
                                </button>
                              </div>
                            </div>
                          </template>

                          <!-- Botón plano + Pestaña -->
                          <button type="button"
                            data-studio-tabs-add="true"
                            @click.stop="$store.characters.addStudioTabPane(field)"
                            class="wiki-flat-btn !py-1 !px-2 text-[11px] ml-0.5 shrink-0"
                            title="Añadir nueva sub-pestaña / fase">
                            <i data-lucide="plus" class="w-3.5 h-3.5 shrink-0" :style="{ color: field.tabsColor || accentColor }"></i>
                            <span>Pestaña</span>
                          </button>
                        </div>

                        <!-- Cuerpo de la sub-pestaña activa (grilla 12 columnas + soporte para arrastrar columnas o cualquier bloque) -->
                        <div class="space-y-2 min-w-0 pt-0.5"
                          @dragover.prevent.stop="handleColPaneDragOver(colBlockId, colIdx, $event, $el)"
                          @dragleave="if (!$el.contains($event.relatedTarget) && dragOverCol?.colBlockId === colBlockId && (dragOverCol?.colIdx ?? null) === colIdx) dragOverCol = null;"
                          @drop.prevent.stop="handleColDrop(colBlockId, colIdx)">
                          ${renderNestedContainerChildren('($store.characters.getStudioTabsActivePane(field)?.fields || [])', 'Arrastra bloques o columnas aquí para construir esta pestaña', true)}
                        </div>
                      </div>
                    </template>

                    <!-- ETIQUETA LIMPIA DEL BLOQUE (colapsa a 0px si está vacía para paridad exacta con Ficha B) -->
                    <div x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar', 'columns', 'toggle', 'card', 'tabs'].includes(field.type) && isFieldLabelVisible(field)"
                      class="flex items-center justify-between gap-2 mb-1.5 pr-16 min-w-0">
                      <div class="flex items-center gap-1.5 flex-1 min-w-0">
                        <input type="text"
                          x-model="field.label"
                          :data-studio-focus="field.id"
                          :data-studio-label-input="field.id"
                          @focus="editingEmptyLabelId = field.id"
                          @blur="handleLabelBlur(field)"
                          @keydown.enter.prevent="$el.blur()"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="Nombre del campo..."
                          class="no-multiline w-full bg-transparent border-none text-xs font-semibold tracking-wide focus:outline-none placeholder-white/25"
                          style="color: var(--wiki-text-main, #f1f5f9);" />
                      </div>
                      <span x-show="$store.characters.isStudioFieldLocked(field)" x-cloak
                        class="text-amber-300/85 shrink-0" title="Bloque protegido (gestionable desde la cinta superior)">
                        <i data-lucide="lock" class="w-3.5 h-3.5"></i>
                      </span>
                    </div>

                    <!-- Insignia pasiva de bloqueo cuando el bloque raíz está protegido y sin etiqueta -->
                    <span x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar', 'columns', 'toggle', 'card', 'tabs'].includes(field.type) && !isFieldLabelVisible(field) && $store.characters.isStudioFieldLocked(field)" x-cloak
                      class="absolute top-2 right-2 z-10 inline-flex items-center justify-center w-5 h-5 rounded-md bg-black/55 backdrop-blur-[2px] text-amber-300/85 pointer-events-none select-none group-hover/sblock:opacity-0 transition-opacity"
                      title="Bloque protegido">
                      <i data-lucide="lock" class="w-2.5 h-2.5"></i>
                    </span>

                    <!-- RENDERIZADOR COMPARTIDO DE LOS TIPOS DE BLOQUE (EXCLUYE CONTENEDORES) -->
                    <template x-if="!['columns', 'toggle', 'card', 'tabs'].includes(field?.type)">
                      <div>
                        ${renderStudioBlockTemplates('studio', 'studioTab', 'isDraggingStudioImg')}
                      </div>
                    </template>
                  </div>

                </div>
              </template>
            </div>

            <!-- HOJA EN BLANCO TIPO WORD / TALLY (SIN CAJA NI BARRA: ESCRIBE LIBREMENTE O '/' PARA AUTOCOMPLETADO) -->
            <div id="studio-bottom-dropzone"
              x-show="!$store.characters.studioReadOnly"
              class="relative pt-1 flex-1 flex flex-col"
              @click.stop
              @dragover.prevent.stop="handleBottomDropOver()"
              @dragleave="if (!$el.contains($event.relatedTarget)) canvasDropActive = false;"
              @drop.prevent.stop="handleBottomDrop()">

              <!-- LÍNEA GUÍA AL FINAL SOLO SI EL CURSOR ENTRA ESTRICTAMENTE EN EL ESPACIO INFERIOR -->
              <div x-show="canvasDropActive && dragOverIdx === null && dragOverCol === null && hasActiveDrag" x-cloak
                data-drop-indicator="end"
                class="pointer-events-none flex items-center pb-2">
                <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1"
                  :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></span>
                <div class="h-[2.5px] flex-1 rounded-full"
                  :style="\`background: \${accentColor}; box-shadow: 0 0 8px \${accentColor};\`"></div>
              </div>

              <textarea
                x-ref="freeWriteInput"
                x-show="!hasTrailingEmptyTextBlock || slashOpen || (freeText || '').length > 0"
                data-studio-free-write="true"
                x-model="freeText"
                rows="1"
                @input="handleFreeInput($event)"
                @keydown="handleFreeKeydown($event)"
                @blur="if (!slashOpen) commitFreeText(false)"
                placeholder="Empieza a escribir o pulsa '/' para insertar un bloque..."
                class="no-rich w-full text-sm leading-relaxed focus:outline-none placeholder-white/25 resize-none overflow-hidden"
                style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 2px 0 !important; min-height: 26px; color: var(--wiki-text-main, #e2e8f0);"></textarea>

              <!-- PALETA DE AUTOCOMPLETADO '/' (SOLO VISIBLE AL ESCRIBIR '/') -->
              <div x-show="slashOpen" x-cloak
                x-transition:enter="transition ease-out duration-150"
                x-transition:enter-start="opacity-0 translate-y-1 scale-[0.99]"
                x-transition:enter-end="opacity-100 translate-y-0 scale-100"
                class="rounded-2xl border shadow-2xl overflow-hidden z-40"
                :class="(slashReplaceIdx !== null || slashColTarget !== null) ? 'fixed bottom-6 left-1/2 -translate-x-1/2 w-[min(28rem,calc(100vw-2rem))]' : 'mt-1.5 max-w-md'"
                style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">

                <div class="px-3 py-2 border-b flex items-center justify-between gap-2 text-[11px]" style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); color: var(--wiki-text-muted);">
                  <span class="flex items-center gap-1.5 font-mono">
                    <i data-lucide="search" class="w-3.5 h-3.5 opacity-60"></i>
                    <span x-text="slashQuery || '/'"></span>
                  </span>
                  <button type="button" @click="if ((freeText || '').startsWith('/')) freeText = ''; closeSlash();" class="p-0.5 opacity-55 hover:opacity-100 cursor-pointer">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>

                <!-- Lista filtrada de comandos -->
                <div class="p-1.5 max-h-72 overflow-y-auto custom-scrollbar space-y-0.5">
                  <template x-for="(blk, idx) in visiblePaletteBlocks" :key="blk.id">
                    <button type="button"
                      @mousedown.prevent="pickBlock(blk.id)"
                      @mouseenter="slashActiveIdx = idx"
                      class="w-full px-2.5 py-2 rounded-xl flex items-center gap-3 text-left transition-colors cursor-pointer"
                      :style="slashActiveIdx === idx
                        ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent);'
                        : 'background: transparent;'">
                      <span class="w-5 h-5 flex items-center justify-center shrink-0 transition-colors"
                        :style="slashActiveIdx === idx
                          ? 'color: var(--wiki-accent, #C8AA6E);'
                          : 'color: var(--wiki-text-muted);'"
                        x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + blk.icon + '&quot; class=&quot;w-4 h-4&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                      <div class="min-w-0 flex-1">
                        <div class="text-xs font-semibold flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
                          <span x-text="blk.label"></span>
                          <span x-show="blk.group === 'rpg'" class="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-white/10 opacity-70">RPG</span>
                        </div>
                        <div class="text-[11px] truncate" style="color: var(--wiki-text-muted, #94a3b8);" x-text="blk.desc"></div>
                      </div>
                    </button>
                  </template>

                  <div x-show="visiblePaletteBlocks.length === 0" class="px-3 py-5 text-center text-xs" style="color: var(--wiki-text-muted);">
                    No se encontró ningún bloque para "<span x-text="slashQuery"></span>".
                  </div>

                  <!-- Categoría plegable RPG / Avanzados -->
                  <div x-show="!(slashQuery || '').replace(/^\\/+/, '').trim()" class="pt-1 mt-1 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                    <button type="button"
                      @mousedown.prevent="showRpgBlocks = !showRpgBlocks; $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
                      class="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[11px] font-medium hover:bg-white/5 transition-colors cursor-pointer"
                      style="color: var(--wiki-text-muted, #94a3b8);">
                      <span class="flex items-center gap-1.5">
                        <i data-lucide="sparkles" class="w-3.5 h-3.5 opacity-70"></i>
                        <span>RPG / Avanzados (Tiempos y Rareza)</span>
                      </span>
                      <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform" :class="showRpgBlocks ? 'rotate-180' : ''"></i>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Área vacía clicable debajo del documento: un clic aquí activa la escritura libre de inmediato -->
              <div class="flex-1 min-h-[180px] cursor-text" @click="focusFreeWrite()"></div>
            </div>

          </div>
        </div>

      </div>

      <!-- Barra flotante de selección múltiple (Shift + Clic / Ctrl + Clic) -->
      <div x-show="studioBulkSelectionCount > 1 && !$store.characters.studioPreviewMode"
        x-cloak
        data-studio-bulk-bar="true"
        @keydown.escape.window="if (studioBulkSelectionCount > 0) clearSelectedBlock()"
        class="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] px-3.5 py-2 rounded-xl border shadow-2xl flex items-center gap-2 flex-wrap max-w-[94vw] backdrop-blur-md"
        style="background: color-mix(in srgb, var(--wiki-bg-panel, #161822) 94%, transparent); border-color: var(--wiki-accent, #C8AA6E);">
        <span class="text-xs font-mono font-bold whitespace-nowrap px-1"
          style="color: var(--wiki-accent, #C8AA6E);"
          x-text="studioBulkSelectionCount + ' seleccionados'"></span>
        <span class="wiki-flat-divider"></span>

        <button type="button" @click="bulkWrapInNewCard()"
          class="wiki-flat-btn is-primary !py-1 !px-2 text-xs whitespace-nowrap"
          title="Agrupar todos los bloques seleccionados en una nueva Tarjeta de Grupo">
          <i data-lucide="box" class="w-3.5 h-3.5"></i>
          <span>Agrupar en tarjeta</span>
        </button>

        <div class="relative" x-show="studioBulkTargets.length > 0">
          <button type="button" @click.stop="bulkMoveMenuOpen = !bulkMoveMenuOpen"
            class="wiki-flat-btn !py-1 !px-2 text-xs whitespace-nowrap"
            title="Enviar todos los bloques seleccionados a un grupo, fase o columna existente">
            <i data-lucide="folder" class="w-3.5 h-3.5"></i>
            <span>Enviar a</span>
            <i data-lucide="chevron-up" class="w-3 h-3 opacity-70 transition-transform" :class="bulkMoveMenuOpen ? 'rotate-180' : ''"></i>
          </button>

          <div x-show="bulkMoveMenuOpen" x-cloak
            @click.outside="bulkMoveMenuOpen = false"
            class="absolute bottom-full left-0 mb-2 w-60 max-h-60 overflow-y-auto rounded-xl border shadow-2xl p-1.5 space-y-0.5 z-50"
            style="background: var(--wiki-bg-panel, #161822); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
            <template x-for="tgt in studioBulkTargets" :key="tgt.id + '_' + (tgt.colIdx ?? 'g')">
              <button type="button"
                @click="bulkMoveToTarget(tgt)"
                class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-white/[0.08] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                style="color: var(--wiki-text-main, #f1f5f9);">
                <span class="truncate" x-text="tgt.label"></span>
                <span class="text-[9.5px] font-mono uppercase opacity-55 shrink-0"
                  x-text="tgt.kind === 'card' ? 'Grupo' : (tgt.kind === 'tabs' ? 'Fase' : (tgt.kind === 'columns' ? 'Col' : 'Pleg.'))"></span>
              </button>
            </template>
          </div>
        </div>

        <span class="wiki-flat-divider"></span>

        <button type="button" @click="bulkDuplicateSelected()"
          class="wiki-flat-btn !py-1 !px-1.5 text-xs" title="Duplicar seleccionados">
          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
        </button>

        <button type="button" @click="bulkRemoveSelected()"
          class="wiki-flat-btn is-danger !py-1 !px-1.5 text-xs" title="Eliminar seleccionados">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>

        <button type="button" @click="clearSelectedBlock()"
          class="wiki-flat-btn !py-1 !px-1.5 text-xs opacity-70 hover:opacity-100" title="Limpiar selección (Esc)">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>
  </template>

  <!-- SELECTOR DE COLOR COMPARTIDO DEL ESTUDIO (MONTAJE ÚNICO FUERA DE x-for PARA EVITAR FALLOS DE REACTIVIDAD/PIPETA) -->
  <div id="studio-shared-color-picker"
    x-data="cyberColorPicker({
      label: 'Color',
      defaultColor: '#C8AA6E',
      liveUpdate: true,
      value: () => window._wimsfStudioColorCfg?.getHex?.() || '#C8AA6E',
      onSelect: (hex) => {
        if (window._wimsfStudioColorReady && window._wimsfStudioColorCfg?.setHex) {
          window._wimsfStudioColorCfg.setHex(hex);
        }
      }
    })"
    @wimsf-studio-color-open.window="
      const d = $event.detail || {};
      if (!d.triggerEl || !d.cfg) return;
      window._wimsfStudioColorReady = false;
      window._wimsfStudioColorCfg = d.cfg;
      const presetSwatches = ($store.characters.getStudioCardAccents?.() || []).filter(a => a.color).map(a => ({ color: a.color, title: a.label }));
      openAtAnchor(d.triggerEl, {
        channelKey: d.cfg.channelKey || 'studio_color',
        label: d.cfg.label || 'Color',
        defaultColor: d.cfg.defaultColor || '#C8AA6E',
        swatches: presetSwatches
      });
      window._wimsfStudioColorReady = true;
    ">
    <template x-teleport="body">
      <div x-show="isOpen" x-cloak
        @click.outside="if (!isPickingEyeDropper && !window._wimsfEyeDropperActive) close()"
        @keydown.escape.window="if (isOpen && !isPickingEyeDropper && !window._wimsfEyeDropperActive) close()">
      <div
        data-protect-contrast="true"
        :style="popoverStyle"
        @click.stop
        class="cyber-color-popover w-72 max-w-[94vw] p-3.5 rounded-2xl flex flex-col gap-2.5 bg-[#0b0e14]/98 backdrop-blur-xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.98)]">

        <!-- Encabezado -->
        <div class="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-5 h-5 rounded-full border border-white/60 shadow-inner shrink-0"
              data-swatch data-protect-circle data-protect-radius
              :style="\`background-color: \${currentHex};\`"></span>
            <span class="text-xs font-semibold text-white tracking-wide font-sans truncate" x-text="label"></span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button"
              @click="if (window._wimsfStudioColorCfg?.setHex) window._wimsfStudioColorCfg.setHex(''); close();"
              class="text-[10.5px] font-medium font-sans text-white/75 hover:text-white px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
              title="Usar color del tema actual">Tema</button>
            <button type="button" @click="close()"
              class="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Cerrar (Esc)">
              <i data-lucide="x" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>

        <!-- Cuadro 2D: Saturación y Brillo (SV Box) -->
        <div class="w-full h-28 rounded-lg relative overflow-hidden cursor-crosshair border border-white/20 select-none touch-none"
          :style="\`background-color: hsl(\${h}, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent);\`"
          @pointerdown="handleSvPointerDown($event)">
          <div class="absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.9),0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent"
            data-protect-circle data-protect-radius
            :style="\`left: \${s}%; top: \${100 - v}%;\`"></div>
        </div>

        <!-- Barra Horizontal: Hue (Tono 0 - 360°) -->
        <div class="flex flex-col gap-1">
          <div class="flex items-center justify-between text-[10px] text-white/50 font-mono">
            <span>Tono</span>
            <span x-text="\`\${h}°\`"></span>
          </div>
          <div class="w-full h-3.5 rounded-full relative cursor-pointer border border-black/70 select-none touch-none"
            style="background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%);"
            @pointerdown="handleHuePointerDown($event)">
            <div class="absolute top-1/2 -translate-y-1/2 w-4.5 h-4.5 rounded-full bg-white border border-black/80 shadow-[0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 pointer-events-none"
              data-protect-circle data-protect-radius
              :style="\`left: \${(h / 360) * 100}%;\`"></div>
          </div>
        </div>

        <!-- Fila de Inputs Multimodo (HEX / RGB / HSL) + Pipeta + Copiar -->
        <div class="flex items-center gap-1.5 p-1 rounded-xl bg-[#06080d] border border-white/15">
          <div x-show="mode === 'hex'" class="flex-1 flex items-center gap-1.5 px-2">
            <span class="text-[10px] font-mono font-bold text-amber-400 select-none">HEX</span>
            <input type="text" class="no-multiline w-full px-1 py-0.5 rounded bg-transparent border-none text-xs font-mono font-bold text-white focus:outline-none text-center uppercase"
              maxlength="7"
              x-model="hexInput"
              @input="onHexInput($event)"
              @keydown.enter.prevent="applyColor()"
              spellcheck="false" />
          </div>

          <div x-show="mode === 'rgb'" class="flex-1 flex items-center justify-between gap-1 px-1">
            <div class="flex flex-col items-center flex-1">
              <input type="number" min="0" max="255" class="no-multiline w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
                x-model.number="rgbR" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
              <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">R</span>
            </div>
            <div class="flex flex-col items-center flex-1">
              <input type="number" min="0" max="255" class="no-multiline w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
                x-model.number="rgbG" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
              <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">G</span>
            </div>
            <div class="flex flex-col items-center flex-1">
              <input type="number" min="0" max="255" class="no-multiline w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
                x-model.number="rgbB" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
              <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">B</span>
            </div>
          </div>

          <div x-show="mode === 'hsl'" class="flex-1 flex items-center justify-between gap-1 px-1">
            <div class="flex flex-col items-center flex-1">
              <input type="number" min="0" max="360" class="no-multiline w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
                x-model.number="hslH" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
              <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">H°</span>
            </div>
            <div class="flex flex-col items-center flex-1">
              <input type="number" min="0" max="100" class="no-multiline w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
                x-model.number="hslS" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
              <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">S%</span>
            </div>
            <div class="flex flex-col items-center flex-1">
              <input type="number" min="0" max="100" class="no-multiline w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
                x-model.number="hslL" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
              <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">L%</span>
            </div>
          </div>

          <button type="button" @click="pickWithEyeDropper()"
            class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-amber-300 transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
            title="Cuentagotas: Tomar color de la pantalla">
            <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" @click="copyColor()"
            class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
            title="Copiar código actual">
            <i data-lucide="copy" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" @click="cycleMode()"
            class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
            title="Cambiar formato: HEX / RGB / HSL">
            <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
          </button>
        </div>

        <!-- Paleta de Colores Rápidos -->
        <template x-if="swatches && swatches.length > 0">
          <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
            <template x-for="swatch in swatches" :key="swatch.color">
              <button type="button" data-swatch data-protect-circle data-protect-radius
                class="w-5 h-5 rounded-full border border-black/50 hover:scale-125 transition-transform cursor-pointer shadow-sm"
                :style="\`background-color: \${swatch.color};\`"
                :title="swatch.title || swatch.color"
                @click.prevent="setFromHex(swatch.color, true)"></button>
            </template>
          </div>
        </template>

        <!-- Botón Aplicar Color -->
        <button type="button" @click="applyColor()"
          class="w-full py-1.5 px-3 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-500/60 text-amber-300 hover:text-white text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm">
          <i data-lucide="check" class="w-3.5 h-3.5 stroke-[2.5]"></i>
          <span>Aplicar color</span>
        </button>
      </div>
      </div>
    </template>
  </div>
</div>
</template>
`;
}
