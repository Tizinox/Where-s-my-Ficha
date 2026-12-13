/**
 * @file src/ui/views/customStudioBlocks.ts
 * Renderizador compartido de los bloques estilo Tally para el Estudio ('studio') y Ficha B ('sheet').
 * Mantiene paridad 100% WYSIWYG sin duplicar plantillas.
 */

export function renderStudioBlockTemplates(mode: 'studio' | 'sheet', tabExpr: string, imgDragVar: string): string {
  const isStudio = mode === 'studio';
  const accentExpr = `(${tabExpr}?.accentColor || 'var(--wiki-accent, #C8AA6E)')`;
  const panelBg = isStudio ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.22)';

  const headingActions = isStudio
    ? `
      <div class="flex items-center gap-1 opacity-0 group-hover/sblock:opacity-100 group-focus-within/sblock:opacity-100 transition-opacity shrink-0">
        <button type="button" @click.stop="openSidebarForBlock(fIndex)"
          class="sm:hidden p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
          title="Insertar bloque debajo">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
        </button>
        <button type="button" @click="$store.characters.duplicateStudioField(fIndex)"
          class="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
          title="Duplicar">
          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
        </button>
        <button type="button" @click="$store.characters.removeStudioField(fIndex)"
          class="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"
          title="Eliminar">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>`
    : '';

  const inlineRootRefresh = isStudio
    ? `$nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))`
    : `$nextTick(() => window.lucide?.createIcons?.())`;

  return `
    <!-- 1. ENCABEZADOS (H1 / H2 / H3) -->
    <template x-if="field?.type === 'heading'">
      <div class="flex items-center justify-between gap-2"
        :class="[
          (field.level || 1) === 1 ? 'pb-1.5 border-b' : (field.level === 2 ? 'pb-1 border-b' : 'pb-0.5'),
          ${isStudio ? "fIndex > 0 ? 'pt-2' : 'pt-0'" : "'pt-1'"}
        ]"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        ${
          isStudio
            ? `<input type="text"
                x-model="field.label"
                :data-studio-focus="field.id"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="Título de encabezado..."
                class="no-multiline flex-1 min-w-0 bg-transparent border-none font-bold focus:outline-none placeholder-white/25"
                :class="(field.level || 1) === 1 ? 'text-xl sm:text-2xl tracking-tight' : (field.level === 2 ? 'text-base sm:text-lg' : 'text-xs sm:text-sm uppercase tracking-wider font-mono')"
                :style="\`color: \${${accentExpr}};\`" />`
            : `<h4 class="font-bold m-0 flex-1 min-w-0"
                :class="(field.level || 1) === 1 ? 'text-lg sm:text-xl tracking-tight' : (field.level === 2 ? 'text-base' : 'text-xs uppercase tracking-wider font-mono')"
                :style="\`color: \${${accentExpr}};\`"
                x-html="$store.characters.formatStudioRichText(field.label || 'Encabezado')"></h4>`
        }
        ${headingActions}
      </div>
    </template>

    <!-- 2. TEXTO LIBRE EDITORIAL (Sin caja, escritura fluida estilo Word/Tally) -->
    <template x-if="field?.type === 'text_block'">
      <div class="flex items-start gap-2">
        ${
          isStudio
            ? `<textarea x-model="field.value"
                :data-studio-focus="field.id"
                rows="1"
                x-init="$nextTick(() => { $el.style.height = 'auto'; $el.style.height = Math.max(24, $el.scrollHeight) + 'px'; })"
                @input="
                  $el.style.height = 'auto';
                  $el.style.height = Math.max(24, $el.scrollHeight) + 'px';
                  if ((field.value || '').startsWith('/')) {
                    openSlash(fIndex, field.value, true);
                  } else {
                    if (slashOpen && slashReplaceIdx === fIndex) closeSlash();
                    $store.characters.scheduleAutoSave();
                  }
                "
                @keydown="
                  if (slashOpen && slashReplaceIdx === fIndex) {
                    handleSlashKeydown($event);
                  } else if ($event.key === 'Enter' && !$event.shiftKey) {
                    $event.preventDefault();
                    const nextId = $store.characters.insertStudioField('text_block', fIndex);
                    focusInsertedField(nextId);
                  } else if ($event.key === 'Backspace' && !(field.value || '')) {
                    $event.preventDefault();
                    removeEmptyTextBlock(fIndex);
                  }
                "
                placeholder="Escribe libremente o '/' para insertar un bloque..."
                class="no-rich flex-1 text-sm leading-relaxed focus:outline-none placeholder-white/25 resize-none overflow-hidden"
                style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 2px 0 !important; color: var(--wiki-text-main, #e2e8f0);"></textarea>`
            : `<div x-show="(field.value || '').trim().length > 0"
                class="text-sm leading-relaxed m-0 whitespace-pre-line flex-1"
                style="color: var(--wiki-text-main, #e2e8f0);"
                x-html="$store.characters.formatStudioRichText(field.value)"></div>`
        }
        ${headingActions}
      </div>
    </template>

    <!-- 3. NOTA DESTACADA / CALLOUT -->
    <template x-if="field?.type === 'callout'">
      <div class="p-3.5 rounded-xl border-l-4 border flex items-start gap-3"
        :style="\`background: color-mix(in srgb, \${${accentExpr}} 8%, transparent); border-color: var(--wiki-border, rgba(255,255,255,0.1)); border-left-color: \${${accentExpr}};\`">
        <i data-lucide="bookmark" class="w-4 h-4 shrink-0 mt-0.5" :style="\`color: \${${accentExpr}};\`"></i>
        <div class="flex-1 min-w-0 space-y-1">
          ${
            isStudio
              ? `<input type="text" x-model="field.label" :data-studio-focus="field.id"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Título de la nota..."
                  class="no-multiline w-full bg-transparent border-none text-xs font-semibold focus:outline-none placeholder-white/30"
                  style="color: var(--wiki-text-main, #f1f5f9);" />
                <textarea x-model="field.value" @input="$store.characters.scheduleAutoSave()" rows="2"
                  placeholder="Contenido destacado, advertencia o regla clave..."
                  class="no-rich w-full text-xs leading-relaxed focus:outline-none placeholder-white/25 resize-y"
                  style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; color: var(--wiki-text-muted, #cbd5e1);"></textarea>`
              : `<div x-show="field.label" class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);" x-html="$store.characters.formatStudioRichText(field.label)"></div>
                <textarea x-model="field.value" @input="$store.characters.scheduleAutoSave()" rows="2"
                  placeholder="Nota..."
                  class="no-rich w-full text-xs leading-relaxed focus:outline-none resize-y"
                  style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; color: var(--wiki-text-muted, #cbd5e1);"></textarea>`
          }
        </div>
        ${headingActions}
      </div>
    </template>

    <!-- 4. RESPUESTA LARGA (TEXTAREA) -->
    <template x-if="field?.type === 'textarea'">
      <textarea x-model="field.value"
        @input="$store.characters.scheduleAutoSave()"
        :placeholder="field.placeholder || 'Escribe aquí...'"
        class="${isStudio ? 'souls-textarea' : 'form-textarea'} text-sm leading-relaxed w-full"
        :rows="field?.width === 'full' ? 4 : 3"></textarea>
    </template>

    <!-- 5. RESPUESTA CORTA (INPUT) -->
    <template x-if="field?.type === 'input'">
      <input type="text" x-model="field.value"
        @input="$store.characters.scheduleAutoSave()"
        :placeholder="field.placeholder || 'Escribe un valor breve...'"
        class="no-multiline ${isStudio ? 'souls-input' : 'form-input'} text-sm w-full" />
    </template>

    <!-- 6. ETIQUETAS / OPCIÓN MÚLTIPLE (REWORK DE CATEGORÍA) -->
    <template x-if="field?.type === 'badge_select'">
      <div class="${isStudio ? 'p-3 rounded-xl border space-y-2.5' : 'space-y-2 pt-0.5'}"
        ${isStudio ? `style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));"` : ''}
        x-data="{ newTagText: '' }">
        ${
          isStudio
            ? `<div class="flex items-center justify-between gap-2">
                <span class="text-[11px]" style="color: var(--wiki-text-muted, #94a3b8);">
                  Haz clic para seleccionar. Añade o quita opciones aquí mismo.
                </span>
                <button type="button" @click="$store.characters.toggleFieldMultiSelect(field)"
                  class="text-[10.5px] font-mono px-2 py-0.5 rounded-md border transition-colors cursor-pointer shrink-0"
                  :style="field.multiSelect
                    ? \`background: color-mix(in srgb, \${${accentExpr}} 18%, transparent); border-color: \${${accentExpr}}; color: \${${accentExpr}};\`
                    : 'background: rgba(255,255,255,0.04); border-color: rgba(255,255,255,0.12); color: var(--wiki-text-muted);'"
                  x-text="field.multiSelect ? 'Selección múltiple' : 'Selección única'"></button>
              </div>`
            : ''
        }

        <div class="flex items-center gap-1.5 flex-wrap">
          <template x-for="opt in $store.characters.getFieldTagOptions(field)" :key="opt">
            <span class="inline-flex items-center rounded-lg border text-xs transition-all overflow-hidden"
              :style="$store.characters.isFieldTagSelected(field, opt)
                ? \`background: color-mix(in srgb, \${${accentExpr}} 22%, transparent); border-color: \${${accentExpr}}; color: var(--wiki-text-main, #ffffff);\`
                : 'background: rgba(255,255,255,0.04); border-color: var(--wiki-border, rgba(255,255,255,0.12)); color: var(--wiki-text-muted);'">
              <button type="button" @click="$store.characters.toggleFieldTagSelection(field, opt)"
                class="px-2.5 py-1 font-medium cursor-pointer" x-text="opt"></button>
              ${
                isStudio
                  ? `<button type="button" @click.stop="$store.characters.removeFieldTagOption(field, opt)"
                      class="pr-1.5 pl-0.5 py-1 opacity-50 hover:opacity-100 hover:text-rose-400 cursor-pointer"
                      title="Quitar opción">×</button>`
                  : ''
              }
            </span>
          </template>

          ${
            isStudio
              ? `<div class="inline-flex items-center gap-1 rounded-lg border border-dashed px-2 py-0.5"
                  style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.18));">
                  <input type="text" x-model="newTagText"
                    @keydown.enter.prevent="if ($store.characters.addFieldTagOption(field, newTagText)) newTagText = '';"
                    placeholder="+ Nueva opción"
                    class="no-multiline bg-transparent border-none text-xs w-28 focus:outline-none placeholder-white/35"
                    style="color: var(--wiki-text-main, #f1f5f9);" />
                  <button type="button"
                    @click="if ($store.characters.addFieldTagOption(field, newTagText)) newTagText = '';"
                    class="text-xs font-bold opacity-60 hover:opacity-100 cursor-pointer"
                    style="color: var(--wiki-accent, #C8AA6E);" title="Añadir opción">+</button>
                </div>`
              : ''
          }
        </div>
      </div>
    </template>

    <!-- 7. DESPLEGABLE (DROPDOWN) -->
    <template x-if="field?.type === 'dropdown'">
      <div class="space-y-2" x-data="{ newDropOpt: '' }">
        <select x-model="field.value" @change="$store.characters.scheduleAutoSave()"
          class="${isStudio ? 'souls-select' : 'form-select'} text-sm w-full">
          <option value="">Seleccionar opción...</option>
          <template x-for="opt in $store.characters.getFieldTagOptions(field)" :key="opt">
            <option :value="opt" :selected="field.value === opt" x-text="opt"></option>
          </template>
        </select>
        ${
          isStudio
            ? `<div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                <template x-for="opt in $store.characters.getFieldTagOptions(field)" :key="opt">
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] border"
                    style="background: rgba(255,255,255,0.04); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted);">
                    <span x-text="opt"></span>
                    <button type="button" @click="$store.characters.removeFieldTagOption(field, opt)" class="opacity-55 hover:opacity-100 hover:text-rose-400 cursor-pointer">×</button>
                  </span>
                </template>
                <div class="inline-flex items-center gap-1 rounded-md border border-dashed px-2 py-0.5"
                  style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
                  <input type="text" x-model="newDropOpt"
                    @keydown.enter.prevent="if ($store.characters.addFieldTagOption(field, newDropOpt)) newDropOpt = '';"
                    placeholder="+ Añadir opción"
                    class="no-multiline bg-transparent border-none text-[11px] w-24 focus:outline-none placeholder-white/35"
                    style="color: var(--wiki-text-main, #f1f5f9);" />
                  <button type="button" @click="if ($store.characters.addFieldTagOption(field, newDropOpt)) newDropOpt = '';"
                    class="text-xs font-bold cursor-pointer" style="color: var(--wiki-accent, #C8AA6E);">+</button>
                </div>
              </div>`
            : ''
        }
      </div>
    </template>

    <!-- 8. CASILLAS / CHECKLIST -->
    <template x-if="field?.type === 'checklist'">
      <div class="p-3 rounded-xl border space-y-2"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <template x-for="(item, iIdx) in (field.items || [])" :key="item.id || iIdx">
          <div class="flex items-center gap-2.5 group/chk">
            <button type="button" @click="$store.characters.toggleChecklistItem(field, item.id)"
              class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              :style="item.done
                ? \`background: \${${accentExpr}}; border-color: \${${accentExpr}}; color: #111;\`
                : 'background: transparent; border-color: rgba(255,255,255,0.28);'">
              <i x-show="item.done" data-lucide="check" class="w-3 h-3"></i>
            </button>
            <input type="text" x-model="item.text"
              @input="$store.characters.syncChecklistSummary(field); $store.characters.scheduleAutoSave()"
              @keydown.enter.prevent="$store.characters.addChecklistItem(field, ''); ${inlineRootRefresh}"
              placeholder="Escribe un elemento y pulsa Enter..."
              class="no-multiline flex-1 bg-transparent border-none text-sm focus:outline-none placeholder-white/25"
              :class="item.done ? 'line-through opacity-55' : ''"
              style="color: var(--wiki-text-main, #f1f5f9);" />
            <button type="button" @click="$store.characters.removeChecklistItem(field, item.id)"
              class="opacity-0 group-hover/chk:opacity-100 p-0.5 text-slate-500 hover:text-rose-400 cursor-pointer transition-opacity">
              <i data-lucide="x" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </template>
        <button type="button" @click="$store.characters.addChecklistItem(field, ''); ${inlineRootRefresh}"
          class="inline-flex items-center gap-1.5 text-xs pt-0.5 opacity-70 hover:opacity-100 cursor-pointer transition-opacity"
          style="color: var(--wiki-text-muted, #94a3b8);">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          <span>Añadir elemento</span>
        </button>
      </div>
    </template>

    <!-- 9. NÚMERO / CONTADOR -->
    <template x-if="field?.type === 'number'">
      <div class="flex items-center gap-2 p-2.5 rounded-xl border"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <button type="button" @click="$store.characters.stepNumberField(field, -1)"
          class="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center font-mono font-bold cursor-pointer shrink-0">−</button>
        <input type="number" x-model.number="field.value" @input="$store.characters.scheduleAutoSave()"
          class="flex-1 min-w-0 bg-transparent border-none text-center font-mono font-bold text-base focus:outline-none"
          style="color: var(--wiki-text-main, #f1f5f9);" />
        <input type="text" x-model="field.unit" @input="$store.characters.scheduleAutoSave()"
          placeholder="ud."
          class="no-multiline w-12 bg-transparent border-none text-xs font-mono focus:outline-none placeholder-white/25 text-center"
          style="color: var(--wiki-text-muted);" />
        <button type="button" @click="$store.characters.stepNumberField(field, 1)"
          class="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center font-mono font-bold cursor-pointer shrink-0">+</button>
      </div>
    </template>

    <!-- 10. MEDIDOR / BARRA -->
    <template x-if="field?.type === 'stat'">
      <div class="p-3 rounded-xl border space-y-2.5"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div class="flex items-center justify-between gap-2 text-xs font-mono">
          <div class="flex items-center gap-1.5">
            <input type="number" x-model.number="field.current" @change="$store.characters.scheduleAutoSave()"
              class="souls-input !py-1 !px-2 w-14 text-center font-bold text-xs" />
            <span class="opacity-40">/</span>
            <input type="number" x-model.number="field.max" @change="$store.characters.scheduleAutoSave()"
              class="souls-input !py-1 !px-2 w-14 text-center text-xs" />
          </div>
          <input type="text" x-model="field.unit" @input="$store.characters.scheduleAutoSave()"
            placeholder="pts" class="no-multiline bg-transparent border-none text-right text-xs w-12 focus:outline-none"
            style="color: var(--wiki-text-muted, #94a3b8);" />
        </div>
        <div class="w-full h-2 rounded-full bg-white/10 overflow-hidden">
          <div class="h-full rounded-full transition-all duration-300"
            :style="\`width: \${Math.min(100, Math.max(0, field.max ? (field.current / field.max) * 100 : 100))}%; background-color: \${${accentExpr}};\`"></div>
        </div>
        <div class="flex items-center justify-between text-xs font-mono">
          <div class="flex items-center gap-1">
            <button type="button" @click="field.current = Math.max(0, (Number(field.current) || 0) - 5); $store.characters.scheduleAutoSave()"
              class="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/15 cursor-pointer">-5</button>
            <button type="button" @click="field.current = Math.max(0, (Number(field.current) || 0) - 1); $store.characters.scheduleAutoSave()"
              class="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/15 cursor-pointer">-1</button>
          </div>
          <div class="flex items-center gap-1">
            <button type="button" @click="field.current = field.max ? Math.min(Number(field.max), (Number(field.current) || 0) + 1) : (Number(field.current) || 0) + 1; $store.characters.scheduleAutoSave()"
              class="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/15 cursor-pointer">+1</button>
            <button type="button" @click="field.current = field.max ? Math.min(Number(field.max), (Number(field.current) || 0) + 5) : (Number(field.current) || 0) + 5; $store.characters.scheduleAutoSave()"
              class="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/15 cursor-pointer">+5</button>
          </div>
        </div>
      </div>
    </template>

    <!-- 11. ESCALA LINEAL (LINEAR SCALE) -->
    <template x-if="field?.type === 'scale'">
      <div class="p-3 rounded-xl border space-y-2.5"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div class="flex items-center justify-between gap-2 text-xs">
          ${
            isStudio
              ? `<input type="text" x-model="field.leftLabel" @input="$store.characters.scheduleAutoSave()"
                  placeholder="Extremo izq." class="no-multiline bg-transparent border-none text-xs w-32 focus:outline-none placeholder-white/30" style="color: var(--wiki-text-muted);" />
                <div class="flex items-center gap-1 text-[10px] font-mono" style="color: var(--wiki-text-muted);">
                  <span>Rango:</span>
                  <select x-model.number="field.max" @change="$store.characters.scheduleAutoSave()"
                    class="bg-black/40 border border-white/10 rounded px-1.5 py-0.5 text-[10px]" style="color: var(--wiki-text-main);">
                    <option :value="5">1–5</option>
                    <option :value="7">1–7</option>
                    <option :value="10">1–10</option>
                  </select>
                </div>
                <input type="text" x-model="field.rightLabel" @input="$store.characters.scheduleAutoSave()"
                  placeholder="Extremo der." class="no-multiline bg-transparent border-none text-xs text-right w-32 focus:outline-none placeholder-white/30" style="color: var(--wiki-text-muted);" />`
              : `<span class="text-xs" style="color: var(--wiki-text-muted);" x-text="field.leftLabel || ''"></span>
                <span class="text-xs" style="color: var(--wiki-text-muted);" x-text="field.rightLabel || ''"></span>`
          }
        </div>
        <div class="flex items-center gap-1.5">
          <template x-for="step in $store.characters.getScaleSteps(field)" :key="step">
            <button type="button" @click="field.value = step; $store.characters.scheduleAutoSave()"
              class="flex-1 py-1.5 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer"
              :style="Number(field.value) === step
                ? \`background: color-mix(in srgb, \${${accentExpr}} 24%, transparent); border-color: \${${accentExpr}}; color: var(--wiki-text-main, #ffffff);\`
                : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.09); color: var(--wiki-text-muted);'"
              x-text="step"></button>
          </template>
        </div>
      </div>
    </template>

    <!-- 12. PUNTUACIÓN / ESTRELLAS (RATING) -->
    <template x-if="field?.type === 'rating'">
      <div class="p-3 rounded-xl border flex items-center justify-between gap-3"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div class="flex items-center gap-1.5">
          <template x-for="star in [1, 2, 3, 4, 5]" :key="star">
            <button type="button" @click="field.value = (Number(field.value) === star ? 0 : star); $store.characters.scheduleAutoSave()"
              class="p-1 rounded-md transition-transform hover:scale-115 cursor-pointer"
              :style="star <= (Number(field.value) || 0) ? \`color: \${${accentExpr}};\` : 'color: rgba(255,255,255,0.2);'"
              :title="\`\${star} de 5\`">
              <svg class="w-5 h-5" viewBox="0 0 24 24" :fill="star <= (Number(field.value) || 0) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </button>
          </template>
        </div>
        <span class="text-xs font-mono font-semibold" style="color: var(--wiki-text-muted);"
          x-text="\`\${Number(field.value) || 0} / 5\`"></span>
      </div>
    </template>

    <!-- 13. RANKING / PRIORIDADES -->
    <template x-if="field?.type === 'ranking'">
      <div class="p-3 rounded-xl border space-y-2"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <template x-for="(item, rIdx) in (field.items || [])" :key="item.id || rIdx">
          <div class="flex items-center gap-2 group/rnk">
            <span class="w-6 h-6 rounded-md text-[11px] font-mono font-bold flex items-center justify-center shrink-0"
              :style="\`background: color-mix(in srgb, \${${accentExpr}} 18%, transparent); color: \${${accentExpr}};\`"
              x-text="rIdx + 1"></span>
            <input type="text" x-model="item.text"
              @input="$store.characters.syncRankingSummary(field); $store.characters.scheduleAutoSave()"
              @keydown.enter.prevent="$store.characters.addRankingItem(field, ''); ${inlineRootRefresh}"
              placeholder="Elemento en el ranking..."
              class="no-multiline flex-1 bg-transparent border-none text-sm focus:outline-none placeholder-white/25"
              style="color: var(--wiki-text-main, #f1f5f9);" />
            <div class="flex items-center gap-0.5 opacity-60 group-hover/rnk:opacity-100 shrink-0">
              <button type="button" @click="$store.characters.moveRankingItem(field, rIdx, rIdx - 1)" :disabled="rIdx === 0"
                class="p-0.5 rounded hover:bg-white/10 disabled:opacity-20 cursor-pointer" title="Subir">
                <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="$store.characters.moveRankingItem(field, rIdx, rIdx + 1)" :disabled="rIdx === (field.items || []).length - 1"
                class="p-0.5 rounded hover:bg-white/10 disabled:opacity-20 cursor-pointer" title="Bajar">
                <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="$store.characters.removeRankingItem(field, item.id)"
                class="p-0.5 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer" title="Quitar">
                <i data-lucide="x" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>
        </template>
        <button type="button" @click="$store.characters.addRankingItem(field, ''); ${inlineRootRefresh}"
          class="inline-flex items-center gap-1.5 text-xs pt-0.5 opacity-70 hover:opacity-100 cursor-pointer transition-opacity"
          style="color: var(--wiki-text-muted);">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          <span>Añadir posición</span>
        </button>
      </div>
    </template>

    <!-- 14. TABLA / MATRIZ -->
    <template x-if="field?.type === 'matrix'">
      <div class="p-3 rounded-xl border space-y-2.5 overflow-x-auto"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <table class="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th class="p-1.5 text-left w-32 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));"></th>
              <template x-for="(col, cIdx) in (field.columns || [])" :key="cIdx">
                <th class="p-1.5 border-b font-semibold" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                  <div class="flex items-center gap-1">
                    <input type="text" x-model="field.columns[cIdx]"
                      @input="$store.characters.syncMatrixSummary(field); $store.characters.scheduleAutoSave()"
                      class="no-multiline w-full bg-transparent border-none text-xs font-semibold focus:outline-none text-center"
                      style="color: var(--wiki-text-main);" />
                    ${
                      isStudio
                        ? `<button type="button" x-show="(field.columns || []).length > 1"
                            @click="$store.characters.removeMatrixCol(field, cIdx)"
                            class="opacity-40 hover:opacity-100 hover:text-rose-400 cursor-pointer shrink-0">×</button>`
                        : ''
                    }
                  </div>
                </th>
              </template>
              ${isStudio ? `<th class="w-6 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));"></th>` : ''}
            </tr>
          </thead>
          <tbody>
            <template x-for="(row, rIdx) in (field.rows || [])" :key="row.id || rIdx">
              <tr class="border-b last:border-b-0" style="border-color: rgba(255,255,255,0.06);">
                <td class="p-1.5">
                  <input type="text" x-model="row.label"
                    @input="$store.characters.syncMatrixSummary(field); $store.characters.scheduleAutoSave()"
                    class="no-multiline w-full bg-transparent border-none text-xs font-medium focus:outline-none"
                    style="color: var(--wiki-text-main);" />
                </td>
                <template x-for="(col, cIdx) in (field.columns || [])" :key="cIdx">
                  <td class="p-1">
                    <input type="text" x-model="row.cells[cIdx]"
                      @input="$store.characters.syncMatrixSummary(field); $store.characters.scheduleAutoSave()"
                      placeholder="—"
                      class="no-multiline w-full px-2 py-1 rounded bg-white/[0.04] border border-white/10 text-xs text-center focus:outline-none focus:border-[var(--wiki-accent)]"
                      style="color: var(--wiki-text-main);" />
                  </td>
                </template>
                ${
                  isStudio
                    ? `<td class="p-1 text-center">
                        <button type="button" x-show="(field.rows || []).length > 1"
                          @click="$store.characters.removeMatrixRow(field, rIdx)"
                          class="opacity-40 hover:opacity-100 hover:text-rose-400 cursor-pointer">×</button>
                      </td>`
                    : ''
                }
              </tr>
            </template>
          </tbody>
        </table>
        ${
          isStudio
            ? `<div class="flex items-center gap-3 pt-1 text-xs" style="color: var(--wiki-text-muted);">
                <button type="button" @click="$store.characters.addMatrixRow(field)" class="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i><span>Añadir fila</span>
                </button>
                <button type="button" x-show="(field.columns || []).length < 6" @click="$store.characters.addMatrixCol(field)" class="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i><span>Añadir columna</span>
                </button>
              </div>`
            : ''
        }
      </div>
    </template>

    <!-- 15. FECHA / CRONOLOGÍA -->
    <template x-if="field?.type === 'date'">
      <div class="flex items-center gap-2">
        <template x-if="field.useCalendar">
          <input type="date" x-model="field.value" @input="$store.characters.scheduleAutoSave()"
            class="${isStudio ? 'souls-input' : 'form-input'} text-sm flex-1" />
        </template>
        <template x-if="!field.useCalendar">
          <input type="text" x-model="field.value" @input="$store.characters.scheduleAutoSave()"
            :placeholder="field.placeholder || 'Ej: 14 de Octubre · Año 412'"
            class="no-multiline ${isStudio ? 'souls-input' : 'form-input'} text-sm flex-1" />
        </template>
        ${
          isStudio
            ? `<button type="button" @click="field.useCalendar = !field.useCalendar; $store.characters.scheduleAutoSave()"
                class="souls-btn !py-1.5 !px-2.5 text-[11px] shrink-0"
                :title="field.useCalendar ? 'Cambiar a fecha libre de rol' : 'Cambiar a selector de calendario'">
                <i data-lucide="calendar" class="w-3.5 h-3.5"></i>
                <span x-text="field.useCalendar ? 'Calendario' : 'Libre'"></span>
              </button>`
            : ''
        }
      </div>
    </template>

    <!-- 16. IMAGEN / GIF (Con selector de proporción 16:9, 4:3, 1:1, 3:4) -->
    <template x-if="field?.type === 'image'">
      <div class="p-3 rounded-xl border space-y-2.5 overflow-hidden"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div class="w-full rounded-lg overflow-hidden relative border border-dashed flex items-center justify-center cursor-pointer transition-all"
          :class="$store.characters.getStudioImageAspectClass(field.aspectRatio)"
          :style="${imgDragVar} === field.id
            ? 'border-color: var(--wiki-accent, #C8AA6E); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 10%, transparent);'
            : 'border-color: rgba(255,255,255,0.15); background: rgba(0,0,0,0.3);'"
          @dragover.prevent="${imgDragVar} = field.id"
          @dragleave.prevent="if (${imgDragVar} === field.id) ${imgDragVar} = null"
          @drop.prevent="${imgDragVar} = null; const f = $event.dataTransfer?.files?.[0]; if (f && f.type.startsWith('image/')) { $store.app.openCropper(f, 'custom_field', \`\${${tabExpr}.id}:\${field.id}\`); }"
          @click="if (!field.value) { $el.parentElement.querySelector('input[type=file]')?.click(); } else { $store.app.openLightbox(field.value); }">
          <template x-if="field.value">
            <img :src="field.value" :alt="field.label || 'Imagen'"
              class="w-full h-full object-center"
              :class="(field.imageFit || 'cover') === 'contain' ? 'object-contain' : 'object-cover'"
              :style="field.imageTransform || ''" />
          </template>
          <template x-if="!field.value">
            <div class="text-center p-4 space-y-1 pointer-events-none opacity-70">
              <i data-lucide="image-plus" class="w-6 h-6 mx-auto"></i>
              <div class="text-xs font-medium">Arrastra una imagen o GIF, o haz clic para subir</div>
            </div>
          </template>
        </div>
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-1.5 flex-wrap">
            <label class="souls-btn !py-1 !px-2.5 text-xs cursor-pointer">
              <i data-lucide="upload" class="w-3.5 h-3.5"></i>
              <span x-text="field.value ? 'Cambiar' : 'Subir archivo'"></span>
              <input type="file" accept="image/*,image/gif" class="hidden"
                @change="$store.characters.uploadCustomFieldImage($event, ${tabExpr}.id, field.id)" />
            </label>
            ${
              isStudio
                ? `<div class="inline-flex items-center rounded-md border p-0.5 text-[10px] font-mono"
                    style="background: rgba(0,0,0,0.28); border-color: var(--wiki-border, rgba(255,255,255,0.1));"
                    title="Proporción del marco de imagen">
                    <template x-for="ar in $store.characters.getStudioImageAspects()" :key="ar.id">
                      <button type="button" @click="$store.characters.setStudioImageAspect(field, ar.id)"
                        class="px-1.5 py-0.5 rounded cursor-pointer transition-colors"
                        :style="(field.aspectRatio || '16/9') === ar.id
                          ? \`background: \${${accentExpr}}; color: #111; font-weight: 700;\`
                          : 'color: var(--wiki-text-muted);'"
                        x-text="ar.label"></button>
                    </template>
                  </div>`
                : ''
            }
          </div>
          <div x-show="field.value" class="flex items-center gap-1 flex-wrap">
            <button type="button" @click="$store.characters.reCropCustomFieldImage(${tabExpr}.id, field.id)" class="souls-btn !py-1 !px-2 text-xs" title="Recortar"><i data-lucide="crop" class="w-3.5 h-3.5"></i></button>
            <button type="button" @click="$store.characters.rotateCustomFieldImage(${tabExpr}.id, field.id)" class="souls-btn !py-1 !px-2 text-xs" title="Rotar 90°"><i data-lucide="rotate-cw" class="w-3.5 h-3.5"></i></button>
            <button type="button" @click="$store.characters.flipCustomFieldImage(${tabExpr}.id, field.id)" class="souls-btn !py-1 !px-2 text-xs" title="Espejo"><i data-lucide="flip-horizontal" class="w-3.5 h-3.5"></i></button>
            <button type="button" @click="$store.characters.toggleCustomFieldImageFit(${tabExpr}.id, field.id)" class="souls-btn !py-1 !px-2 text-xs" x-text="(field.imageFit || 'cover') === 'cover' ? 'Encajar' : 'Rellenar'"></button>
            <button type="button" @click="$store.characters.removeCustomFieldImage(${tabExpr}.id, field.id)" class="souls-btn !py-1 !px-2 text-xs text-rose-400" title="Quitar"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
          </div>
        </div>
      </div>
    </template>

    <!-- 17. ENLACE / REFERENCIA (Con previsualización enriquecida y opción editable/fija en ficha) -->
    <template x-if="field?.type === 'link'">
      <div class="p-3 rounded-xl border space-y-2.5"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));"
        x-data="{
          playingYt: false,
          faviconFailed: false,
          editingUrl: false,
          get lp() { return $store.characters.getStudioLinkPreview(field); }
        }"
        x-init="if (field.value && (!field.linkMeta || field.linkMeta.url !== $store.characters.sanitizeStudioUrl(field.value))) { $store.characters.enrichStudioLinkMeta(field); }">
        ${
          isStudio
            ? `<div class="space-y-1.5">
                <input type="text" x-model="field.linkTitle" @input="$store.characters.scheduleAutoSave()"
                  placeholder="Título opcional (si lo dejas vacío se detecta automáticamente)..."
                  class="no-multiline souls-input w-full text-xs" />
                <input type="url" x-model="field.value"
                  @input="playingYt = false; faviconFailed = false; $store.characters.scheduleAutoSave()"
                  @change="$store.characters.enrichStudioLinkMeta(field)"
                  @blur="$store.characters.enrichStudioLinkMeta(field)"
                  placeholder="Pega enlace de Spotify, YouTube, SoundCloud, Wiki, Pinterest..."
                  class="souls-input w-full text-xs font-mono" />
                <div class="flex items-center justify-end">
                  <button type="button"
                    data-media-lock-toggle="link"
                    @click="field.lockMediaUrl = !field.lockMediaUrl; $store.characters.scheduleAutoSave()"
                    class="inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded-md border transition-colors cursor-pointer"
                    :style="field.lockMediaUrl
                      ? \`background: color-mix(in srgb, \${${accentExpr}} 16%, transparent); border-color: \${${accentExpr}}; color: \${${accentExpr}};\`
                      : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted);'"
                    :title="field.lockMediaUrl ? 'Fijo: en la ficha solo se ve la tarjeta sin permitir cambiar la URL' : 'Editable: en la ficha se puede cambiar esta URL'">
                    <span class="inline-flex items-center"
                      x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (field.lockMediaUrl ? 'lock' : 'unlock') + '&quot; class=&quot;w-3 h-3&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <span x-text="field.lockMediaUrl ? 'Fijo en ficha' : 'Editable en ficha'"></span>
                  </button>
                </div>
              </div>`
            : `<div x-show="!field.lockMediaUrl && (lp.kind === 'none' || editingUrl)" class="space-y-1.5">
                <input type="text" x-model="field.linkTitle" @input="$store.characters.scheduleAutoSave()"
                  placeholder="Título opcional..."
                  class="no-multiline form-input w-full text-xs" />
                <div class="flex items-center gap-1.5">
                  <input type="url" x-model="field.value"
                    @input="playingYt = false; faviconFailed = false; $store.characters.scheduleAutoSave()"
                    @change="$store.characters.enrichStudioLinkMeta(field)"
                    @blur="$store.characters.enrichStudioLinkMeta(field)"
                    @keydown.enter.prevent="if (lp.kind !== 'none') { $store.characters.enrichStudioLinkMeta(field); editingUrl = false; }"
                    placeholder="Pega una URL (https://...)"
                    class="form-input flex-1 text-xs font-mono" />
                  <button type="button" x-show="editingUrl && lp.kind !== 'none'"
                    @click="$store.characters.enrichStudioLinkMeta(field); editingUrl = false"
                    class="souls-btn souls-btn-primary !py-1 !px-2.5 text-xs shrink-0">Listo</button>
                </div>
              </div>`
        }

        <!-- A. PREVIEW SPOTIFY (Reproductor oscuro interactivo) -->
        <template x-if="lp.kind === 'spotify'">
          <div class="space-y-1.5">
            <div x-show="field.linkTitle && !${isStudio ? 'true' : 'false'}" class="flex items-center justify-between gap-2 text-xs font-medium px-0.5">
              <span class="truncate" style="color: var(--wiki-text-main);" x-text="field.linkTitle"></span>
              <a :href="lp.url" target="_blank" rel="noopener noreferrer" class="text-[10px] font-mono opacity-65 hover:opacity-100 shrink-0 no-underline" style="color: #1DB954;">Abrir</a>
            </div>
            <iframe :src="lp.embedSrc"
              class="w-full rounded-xl border-0 block"
              :class="lp.compactSpotify ? 'h-[80px]' : 'h-[152px]'"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
          </div>
        </template>

        <!-- B. PREVIEW YOUTUBE / YOUTUBE MUSIC (Miniatura HD + 1 clic para reproducir) -->
        <template x-if="lp.kind === 'youtube'">
          <div class="rounded-xl overflow-hidden border"
            style="background: rgba(0,0,0,0.32); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
            <template x-if="!playingYt">
              <button type="button" @click="playingYt = true"
                class="group/yt relative w-full aspect-video block overflow-hidden bg-black cursor-pointer text-left">
                <img :src="lp.thumbnail" :alt="field.linkTitle || lp.title || 'YouTube'"
                  class="w-full h-full object-cover transition-transform duration-300 group-hover/yt:scale-[1.03]" />
                <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-center justify-center">
                  <span class="w-11 h-11 rounded-full flex items-center justify-center shadow-xl transition-transform group-hover/yt:scale-110"
                    style="background: rgba(255, 0, 51, 0.92); color: #fff;">
                    <i data-lucide="play" class="w-5 h-5 ml-0.5"></i>
                  </span>
                </div>
                <span class="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-black/70 text-white backdrop-blur-sm"
                  x-text="lp.provider"></span>
              </button>
            </template>
            <template x-if="playingYt">
              <div class="w-full aspect-video bg-black">
                <iframe :src="lp.embedSrc" class="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
              </div>
            </template>
            <a :href="lp.url" target="_blank" rel="noopener noreferrer"
              class="flex items-center justify-between gap-2.5 px-3 py-2 no-underline hover:bg-white/[0.04] transition-colors">
              <div class="min-w-0 flex-1">
                <div class="text-xs font-semibold truncate" style="color: var(--wiki-text-main);"
                  x-text="field.linkTitle || lp.title || lp.url"></div>
                <div class="text-[10.5px] truncate opacity-70" style="color: var(--wiki-text-muted);"
                  x-text="lp.author ? (lp.author + ' · ' + lp.provider) : lp.provider"></div>
              </div>
              <i data-lucide="external-link" class="w-3.5 h-3.5 opacity-60 shrink-0"></i>
            </a>
          </div>
        </template>

        <!-- C. PREVIEW SOUNDCLOUD -->
        <template x-if="lp.kind === 'soundcloud'">
          <div class="space-y-1.5">
            <iframe :src="lp.embedSrc" class="w-full h-[116px] rounded-xl border-0 block" allow="autoplay" loading="lazy"></iframe>
          </div>
        </template>

        <!-- D. PREVIEW VIMEO -->
        <template x-if="lp.kind === 'vimeo'">
          <div class="w-full aspect-video rounded-lg overflow-hidden bg-black">
            <iframe :src="lp.embedSrc" class="w-full h-full border-0" allowfullscreen loading="lazy"></iframe>
          </div>
        </template>

        <!-- E. PREVIEW AUDIO DIRECTO (.mp3 / .ogg / .wav) -->
        <template x-if="lp.kind === 'audio'">
          <div class="p-2.5 rounded-xl border space-y-2"
            style="background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
            <div class="flex items-center justify-between gap-2">
              <span class="flex items-center gap-2 min-w-0">
                <i data-lucide="volume-2" class="w-4 h-4 shrink-0" :style="\`color: \${${accentExpr}};\`"></i>
                <span class="text-xs font-semibold truncate" style="color: var(--wiki-text-main);" x-text="field.linkTitle || lp.title"></span>
              </span>
              <a :href="lp.url" target="_blank" rel="noopener noreferrer" class="opacity-60 hover:opacity-100 shrink-0"><i data-lucide="external-link" class="w-3.5 h-3.5"></i></a>
            </div>
            <audio controls :src="lp.embedSrc" class="w-full h-9"></audio>
          </div>
        </template>

        <!-- F. PREVIEW IMAGEN DIRECTA -->
        <template x-if="lp.kind === 'image'">
          <a :href="lp.url" target="_blank" rel="noopener noreferrer"
            class="block rounded-xl overflow-hidden border no-underline hover:border-[var(--wiki-accent)] transition-colors"
            style="background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
            <img :src="lp.thumbnail" :alt="field.linkTitle || lp.title" class="w-full max-h-48 object-cover block" />
            <div class="px-3 py-2 flex items-center justify-between gap-2">
              <span class="text-xs font-medium truncate" style="color: var(--wiki-text-main);" x-text="field.linkTitle || lp.title"></span>
              <i data-lucide="external-link" class="w-3.5 h-3.5 opacity-60 shrink-0"></i>
            </div>
          </a>
        </template>

        <!-- G. TARJETA ENRIQUECIDA WEB (Favicon, dominio, plataforma y miniatura si existe) -->
        <template x-if="lp.kind === 'bookmark'">
          <a :href="lp.url" target="_blank" rel="noopener noreferrer"
            class="group/bk flex items-stretch justify-between gap-3 rounded-xl border overflow-hidden transition-colors hover:border-[var(--wiki-accent)] no-underline"
            style="background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
            <div class="flex items-center gap-2.5 px-3 py-2.5 min-w-0 flex-1">
              <div class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 overflow-hidden border"
                style="background: rgba(255,255,255,0.04); border-color: rgba(255,255,255,0.08);">
                <img x-show="!faviconFailed && lp.favicon" :src="lp.favicon" alt="" class="w-4 h-4 object-contain" @error="faviconFailed = true" />
                <i x-show="faviconFailed || !lp.favicon" data-lucide="link" class="w-3.5 h-3.5" :style="\`color: \${lp.accent || ${accentExpr}};\`"></i>
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-xs font-semibold truncate" style="color: var(--wiki-text-main);"
                  x-text="field.linkTitle || lp.title || lp.host"></div>
                <div class="flex items-center gap-1.5 text-[10.5px] truncate mt-0.5" style="color: var(--wiki-text-muted);">
                  <span class="font-medium truncate" :style="lp.accent ? \`color: \${lp.accent};\` : ''" x-text="lp.provider"></span>
                  <span x-show="lp.author && lp.author !== lp.host && lp.author !== lp.provider" class="opacity-45">·</span>
                  <span x-show="lp.author && lp.author !== lp.host && lp.author !== lp.provider" class="truncate" x-text="lp.author"></span>
                </div>
              </div>
              <i data-lucide="external-link" class="w-3.5 h-3.5 opacity-50 group-hover/bk:opacity-100 shrink-0 transition-opacity"></i>
            </div>
            <template x-if="lp.thumbnail">
              <div class="w-20 shrink-0 bg-black/30">
                <img :src="lp.thumbnail" alt="" class="w-full h-full object-cover" />
              </div>
            </template>
          </a>
        </template>

        ${
          !isStudio
            ? `<div x-show="!field.lockMediaUrl && lp.kind !== 'none' && !editingUrl" class="flex items-center justify-end gap-1.5 pt-0.5">
                <button type="button" data-sheet-edit-url="link" @click="editingUrl = true; ${inlineRootRefresh}"
                  class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] cursor-pointer transition-colors"
                  style="color: var(--wiki-text-muted);">
                  <i data-lucide="pencil" class="w-3 h-3"></i>
                  <span>Cambiar</span>
                </button>
                <button type="button" @click="field.value = ''; field.linkTitle = ''; field.linkMeta = null; playingYt = false; $store.characters.scheduleAutoSave()"
                  class="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md border border-white/10 bg-white/[0.03] hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer transition-colors"
                  style="color: var(--wiki-text-muted);" title="Quitar enlace">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              </div>`
            : ''
        }
      </div>
    </template>

    <!-- 18. AUDIO / TEMA MUSICAL (Spotify / MP3 / Enlace — editable o fijo en ficha) -->
    <template x-if="field?.type === 'audio'">
      <div class="p-3 rounded-xl border space-y-2.5"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));"
        x-data="{ editingUrl: false }">
        ${
          isStudio
            ? `<div class="space-y-1.5">
                <input type="url" x-model="field.value" @input="$store.characters.scheduleAutoSave()"
                  placeholder="Pega un enlace de Spotify o archivo .mp3 / .ogg..."
                  class="souls-input w-full text-xs font-mono" />
                <div class="flex items-center justify-end">
                  <button type="button"
                    data-media-lock-toggle="audio"
                    @click="field.lockMediaUrl = !field.lockMediaUrl; $store.characters.scheduleAutoSave()"
                    class="inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded-md border transition-colors cursor-pointer"
                    :style="field.lockMediaUrl
                      ? \`background: color-mix(in srgb, \${${accentExpr}} 16%, transparent); border-color: \${${accentExpr}}; color: \${${accentExpr}};\`
                      : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted);'"
                    :title="field.lockMediaUrl ? 'Fijo: en la ficha solo se ve el reproductor sin permitir cambiar el audio' : 'Editable: en la ficha se puede cambiar este audio'">
                    <span class="inline-flex items-center"
                      x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (field.lockMediaUrl ? 'lock' : 'unlock') + '&quot; class=&quot;w-3 h-3&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <span x-text="field.lockMediaUrl ? 'Fijo en ficha' : 'Editable en ficha'"></span>
                  </button>
                </div>
              </div>`
            : `<div x-show="!field.lockMediaUrl && (!field.value || editingUrl)" class="flex items-center gap-1.5">
                <input type="url" x-model="field.value" @input="$store.characters.scheduleAutoSave()"
                  @keydown.enter.prevent="if (field.value) editingUrl = false"
                  placeholder="Pega un enlace de Spotify o archivo .mp3 / .ogg..."
                  class="form-input flex-1 text-xs font-mono" />
                <button type="button" x-show="editingUrl && field.value" @click="editingUrl = false"
                  class="souls-btn souls-btn-primary !py-1 !px-2.5 text-xs shrink-0">Listo</button>
              </div>`
        }
        <template x-if="$store.characters.getStudioAudioEmbed(field.value).kind === 'spotify'">
          <iframe :src="$store.characters.getStudioAudioEmbed(field.value).src"
            class="w-full h-[152px] rounded-xl border-0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
        </template>
        <template x-if="$store.characters.getStudioAudioEmbed(field.value).kind === 'direct'">
          <audio controls :src="$store.characters.getStudioAudioEmbed(field.value).src" class="w-full h-10"></audio>
        </template>
        <template x-if="$store.characters.getStudioAudioEmbed(field.value).kind === 'link'">
          <a :href="$store.characters.getStudioAudioEmbed(field.value).src" target="_blank" rel="noopener noreferrer"
            class="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border no-underline hover:border-[var(--wiki-accent)]"
            style="background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
            <span class="flex items-center gap-2 min-w-0">
              <i data-lucide="volume-2" class="w-4 h-4 shrink-0" :style="\`color: \${${accentExpr}};\`"></i>
              <span class="text-xs font-medium truncate" style="color: var(--wiki-text-main);" x-text="field.value"></span>
            </span>
            <i data-lucide="external-link" class="w-3.5 h-3.5 opacity-60 shrink-0"></i>
          </a>
        </template>
        ${
          !isStudio
            ? `<div x-show="!field.lockMediaUrl && field.value && !editingUrl" class="flex items-center justify-end gap-1.5 pt-0.5">
                <button type="button" data-sheet-edit-url="audio" @click="editingUrl = true; ${inlineRootRefresh}"
                  class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] cursor-pointer transition-colors"
                  style="color: var(--wiki-text-muted);">
                  <i data-lucide="pencil" class="w-3 h-3"></i>
                  <span>Cambiar</span>
                </button>
                <button type="button" @click="field.value = ''; $store.characters.scheduleAutoSave()"
                  class="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md border border-white/10 bg-white/[0.03] hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer transition-colors"
                  style="color: var(--wiki-text-muted);" title="Quitar audio">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              </div>`
            : ''
        }
      </div>
    </template>

    <!-- 19. VIDEO / CLIP (YouTube / Vimeo — editable o fijo en ficha) -->
    <template x-if="field?.type === 'video'">
      <div class="p-3 rounded-xl border space-y-2.5"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));"
        x-data="{ editingUrl: false }">
        ${
          isStudio
            ? `<div class="space-y-1.5">
                <input type="url" x-model="field.value" @input="$store.characters.scheduleAutoSave()"
                  placeholder="Pega un enlace de YouTube o Vimeo..."
                  class="souls-input w-full text-xs font-mono" />
                <div class="flex items-center justify-end">
                  <button type="button"
                    data-media-lock-toggle="video"
                    @click="field.lockMediaUrl = !field.lockMediaUrl; $store.characters.scheduleAutoSave()"
                    class="inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded-md border transition-colors cursor-pointer"
                    :style="field.lockMediaUrl
                      ? \`background: color-mix(in srgb, \${${accentExpr}} 16%, transparent); border-color: \${${accentExpr}}; color: \${${accentExpr}};\`
                      : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted);'"
                    :title="field.lockMediaUrl ? 'Fijo: en la ficha solo se muestra el video sin permitir cambiarlo' : 'Editable: en la ficha se puede cambiar este video'">
                    <span class="inline-flex items-center"
                      x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (field.lockMediaUrl ? 'lock' : 'unlock') + '&quot; class=&quot;w-3 h-3&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <span x-text="field.lockMediaUrl ? 'Fijo en ficha' : 'Editable en ficha'"></span>
                  </button>
                </div>
              </div>`
            : `<div x-show="!field.lockMediaUrl && (!field.value || editingUrl)" class="flex items-center gap-1.5">
                <input type="url" x-model="field.value" @input="$store.characters.scheduleAutoSave()"
                  @keydown.enter.prevent="if (field.value) editingUrl = false"
                  placeholder="Pega un enlace de YouTube o Vimeo..."
                  class="form-input flex-1 text-xs font-mono" />
                <button type="button" x-show="editingUrl && field.value" @click="editingUrl = false"
                  class="souls-btn souls-btn-primary !py-1 !px-2.5 text-xs shrink-0">Listo</button>
              </div>`
        }
        <template x-if="$store.characters.getStudioVideoEmbed(field.value)">
          <div class="w-full aspect-video rounded-lg overflow-hidden bg-black">
            <iframe :src="$store.characters.getStudioVideoEmbed(field.value)"
              class="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>
          </div>
        </template>
        ${
          !isStudio
            ? `<div x-show="!field.lockMediaUrl && field.value && !editingUrl" class="flex items-center justify-end gap-1.5 pt-0.5">
                <button type="button" data-sheet-edit-url="video" @click="editingUrl = true; ${inlineRootRefresh}"
                  class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] cursor-pointer transition-colors"
                  style="color: var(--wiki-text-muted);">
                  <i data-lucide="pencil" class="w-3 h-3"></i>
                  <span>Cambiar</span>
                </button>
                <button type="button" @click="field.value = ''; $store.characters.scheduleAutoSave()"
                  class="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md border border-white/10 bg-white/[0.03] hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer transition-colors"
                  style="color: var(--wiki-text-muted);" title="Quitar video">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              </div>`
            : ''
        }
      </div>
    </template>

    <!-- 20. SEPARADOR (Línea pura continua sin huecos cuando no tiene etiqueta) -->
    <template x-if="field?.type === 'divider'">
      ${
        isStudio
          ? `<div class="py-2 flex items-center gap-2 w-full">
              <div class="relative flex-1 flex items-center justify-center min-h-[20px]">
                <div class="h-px w-full" style="background: var(--wiki-border-strong, rgba(255,255,255,0.16));"></div>
                <input type="text" x-model="field.label"
                  :data-studio-focus="field.id"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Etiqueta opcional..."
                  class="no-multiline absolute px-2.5 border-none text-center text-[11px] font-mono uppercase tracking-wider w-44 focus:outline-none placeholder-white/30 transition-opacity"
                  :class="(field.label || '').trim() ? 'opacity-100' : 'opacity-0 group-hover/sblock:opacity-100 focus:opacity-100'"
                  style="background-color: var(--wiki-bg-outer, #16171d); color: var(--wiki-text-muted, #94a3b8);" />
              </div>
              ${headingActions}
            </div>`
          : `<div class="py-2 w-full">
              <template x-if="!(field.label || '').trim()">
                <div class="h-px w-full" style="background: var(--wiki-border-strong, rgba(255,255,255,0.16));"></div>
              </template>
              <template x-if="Boolean((field.label || '').trim())">
                <div class="flex items-center gap-3 w-full">
                  <div class="h-px flex-1" style="background: var(--wiki-border-strong, rgba(255,255,255,0.16));"></div>
                  <span class="text-[11px] font-mono uppercase tracking-wider shrink-0" style="color: var(--wiki-text-muted);" x-text="field.label"></span>
                  <div class="h-px flex-1" style="background: var(--wiki-border-strong, rgba(255,255,255,0.16));"></div>
                </div>
              </template>
            </div>`
      }
    </template>

    <!-- 21. RPG: TIEMPOS Y COSTE -->
    <template x-if="field?.type === 'time_cost'">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl border"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div>
          <span class="text-[10px] font-mono uppercase block mb-1" style="color: var(--wiki-text-muted);">TD (Duración)</span>
          <input type="text" x-model="field.td" @input="$store.characters.scheduleAutoSave()" placeholder="Ej: 3 turnos" class="no-multiline ${isStudio ? 'souls-input' : 'form-input'} w-full text-xs" />
        </div>
        <div>
          <span class="text-[10px] font-mono uppercase block mb-1" style="color: var(--wiki-text-muted);">CD (Enfriamiento)</span>
          <input type="text" x-model="field.cd" @input="$store.characters.scheduleAutoSave()" placeholder="Ej: 5 turnos" class="no-multiline ${isStudio ? 'souls-input' : 'form-input'} w-full text-xs" />
        </div>
        <div>
          <span class="text-[10px] font-mono uppercase block mb-1" style="color: var(--wiki-text-muted);">Coste</span>
          <input type="text" x-model="field.cost" @input="$store.characters.scheduleAutoSave()" placeholder="Ej: 20 MP" class="no-multiline ${isStudio ? 'souls-input' : 'form-input'} w-full text-xs" />
        </div>
      </div>
    </template>

    <!-- 22. RPG: RAREZA -->
    <template x-if="field?.type === 'rarity'">
      <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-2 rounded-xl border"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <template x-for="r in [
          { id: 'comun', label: 'Común', color: '#94a3b8' },
          { id: 'poco_comun', label: 'Poco común', color: '#10b981' },
          { id: 'raro', label: 'Raro', color: '#3b82f6' },
          { id: 'epico', label: 'Épico', color: '#a855f7' },
          { id: 'legendario', label: 'Legendario', color: '#f59e0b' },
          { id: 'mitico', label: 'Mítico', color: '#f43f5e' }
        ]" :key="r.id">
          <button type="button" @click="field.value = r.id; $store.characters.scheduleAutoSave()"
            class="px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-all text-center cursor-pointer"
            :style="field.value === r.id
              ? \`background: color-mix(in srgb, \${r.color} 22%, transparent); border-color: \${r.color}; color: \${r.color};\`
              : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.09); color: var(--wiki-text-muted);'"
            x-text="r.label"></button>
        </template>
      </div>
    </template>
  `;
}
