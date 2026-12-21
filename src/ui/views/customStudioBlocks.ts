/**
 * @file src/ui/views/customStudioBlocks.ts
 * Renderizador compartido de los bloques estilo Tally para el Estudio ('studio') y Ficha B ('sheet').
 * Mantiene paridad 100% WYSIWYG sin duplicar plantillas.
 */

export interface StudioBlockRenderOptions {
  nested?: boolean;
  insideCollection?: boolean;
  scope?: {
    colBlockId: string;
    colIdx: string;
    fieldIdx: string;
  };
}

function renderWidthSpanClassExpr(fieldVar = 'field'): string {
  return `[
    ['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix', 'columns', 'collection'].includes(${fieldVar}?.type)
      ? 'col-span-12'
      : (${fieldVar}?.width === 'quarter' ? 'col-span-12 sm:col-span-6 md:col-span-3'
        : ${fieldVar}?.width === 'third' ? 'col-span-12 md:col-span-4'
        : ${fieldVar}?.width === 'half' ? 'col-span-12 md:col-span-6'
        : ${fieldVar}?.width === 'two-thirds' ? 'col-span-12 md:col-span-8'
        : ${fieldVar}?.width === 'three-quarters' ? 'col-span-12 md:col-span-9'
        : 'col-span-12')
  ]`;
}

function renderInlineCharLinksFooter(isStudio: boolean, accentExpr: string): string {
  if (isStudio) {
    return `
      <div x-show="field.enableCharLinks" x-cloak
        data-field-charlinks-badge="true"
        class="flex items-center justify-between gap-2 pt-1.5 text-[11px]"
        style="color: var(--wiki-text-muted, #94a3b8);">
        <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10.5px] font-mono"
          :style="\`background: color-mix(in srgb, \${${accentExpr}} 10%, transparent); border-color: color-mix(in srgb, \${${accentExpr}} 35%, transparent); color: \${${accentExpr}};\`">
          <i data-lucide="contact" class="w-3 h-3"></i>
          <span>Vínculos @ficha activos (escribe @ en la ficha)</span>
        </span>
        <button type="button" @click.stop="$store.characters.enableFieldCharLinks(field, false)"
          class="text-[10.5px] opacity-60 hover:opacity-100 hover:text-rose-400 cursor-pointer px-1"
          title="Desactivar vínculos @ficha en este bloque">Quitar @</button>
      </div>`;
  }
  return `
    <div x-show="field.enableCharLinks" x-cloak
      data-sheet-field-charlinks="true"
      class="pt-1.5 space-y-1.5 relative">
      <!-- Autocompletado @Personaje al escribir @ o pulsar el botón -->
      <div x-show="mentionOpen" x-cloak
        @click.outside="mentionOpen = false; mentionFromText = false;"
        class="p-2 rounded-xl border shadow-2xl space-y-1.5 max-w-xs z-40"
        style="background: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
        <input x-show="!mentionFromText" type="text" x-ref="inlineMentionSearch" x-model="mentionQuery"
          placeholder="Buscar personaje (@)..."
          class="no-multiline form-input text-xs !py-1 w-full" />
        <div class="max-h-40 overflow-y-auto custom-scrollbar space-y-0.5">
          <template x-for="cand in $store.characters.getStudioCharLinkCandidates(field, mentionQuery)" :key="cand.id">
            <button type="button"
              @mousedown.prevent="$store.characters.insertCharMentionInFieldText(field, cand.id, mentionFromText); mentionOpen = false; mentionQuery = ''; mentionFromText = false;"
              class="w-full px-2 py-1.5 rounded-lg flex items-center gap-2 text-left hover:bg-white/[0.08] cursor-pointer">
              <span class="w-5 h-5 rounded overflow-hidden shrink-0 bg-black/40 border border-white/10 flex items-center justify-center text-[9px] font-bold"
                :style="\`color: \${${accentExpr}};\`">
                <template x-if="cand.basics?.iconDataUrl || cand.basics?.avatarDataUrl">
                  <img :src="cand.basics?.iconDataUrl || cand.basics?.avatarDataUrl" alt="" class="w-full h-full object-cover" />
                </template>
                <template x-if="!(cand.basics?.iconDataUrl || cand.basics?.avatarDataUrl)">
                  <span x-text="(cand.basics?.fullName || cand.name || '?').slice(0, 1).toUpperCase()"></span>
                </template>
              </span>
              <span class="text-xs font-medium truncate" style="color: var(--wiki-text-main);"
                x-text="cand.basics?.fullName || cand.name || 'Sin nombre'"></span>
            </button>
          </template>
          <div x-show="$store.characters.getStudioCharLinkCandidates(field, mentionQuery).length === 0"
            class="py-2 text-center text-[11px] opacity-65" style="color: var(--wiki-text-muted);">
            Sin fichas disponibles para vincular.
          </div>
        </div>
      </div>

      <!-- Fichas vinculadas clicables + botón rápido @ -->
      <div class="flex items-center gap-1.5 flex-wrap">
        <template x-for="lnk in (field.links || [])" :key="lnk.id || lnk.charId">
          <span class="inline-flex items-center gap-1.5 pl-1 pr-1.5 py-0.5 rounded-full border text-[11px] group/mlnk"
            style="background: rgba(255,255,255,0.04); border-color: var(--wiki-border, rgba(255,255,255,0.12));">
            <button type="button" @click="$store.characters.openStudioLinkedChar(lnk.charId)"
              class="inline-flex items-center gap-1.5 cursor-pointer hover:underline"
              style="color: var(--wiki-text-main);"
              title="Ir a la ficha de este personaje">
              <span class="w-4 h-4 rounded-full overflow-hidden shrink-0 bg-black/40 flex items-center justify-center text-[9px] font-bold"
                :style="\`color: \${${accentExpr}};\`">
                <template x-if="$store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.iconDataUrl || $store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.avatarDataUrl">
                  <img :src="$store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.iconDataUrl || $store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.avatarDataUrl" alt="" class="w-full h-full object-cover" />
                </template>
                <template x-if="!($store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.iconDataUrl || $store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.avatarDataUrl)">
                  <span x-text="($store.characters.resolveStudioLinkedChar(lnk.charId)?.name || lnk.fallbackName || '?').slice(0, 1).toUpperCase()"></span>
                </template>
              </span>
              <span x-text="'@' + ($store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.fullName || $store.characters.resolveStudioLinkedChar(lnk.charId)?.name || lnk.fallbackName || 'Ficha')"></span>
            </button>
            <button type="button" x-show="!$store.characters.isStudioFieldLocked(field)"
              @click.stop="$store.characters.removeStudioCharLink(field, lnk.charId)"
              class="opacity-50 hover:opacity-100 hover:text-rose-400 cursor-pointer leading-none"
              title="Quitar vínculo">×</button>
          </span>
        </template>
        <button type="button" x-show="!$store.characters.isStudioFieldLocked(field)"
          @click="mentionFromText = false; mentionQuery = ''; mentionOpen = !mentionOpen; if (mentionOpen) $nextTick(() => $refs.inlineMentionSearch?.focus());"
          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-mono opacity-65 hover:opacity-100 hover:bg-white/[0.06] cursor-pointer transition-all"
          style="color: var(--wiki-text-muted);"
          title="Vincular una ficha de personaje (o escribe @ en el texto)">
          <i data-lucide="user-plus" class="w-3 h-3"></i>
          <span>@Ficha</span>
        </button>
      </div>
    </div>`;
}

export function renderStudioBlockTemplates(
  mode: 'studio' | 'sheet',
  tabExpr: string,
  imgDragVar: string,
  options: StudioBlockRenderOptions = {}
): string {
  const isStudio = mode === 'studio';
  const isNested = Boolean(options.nested);
  const insideCollection = Boolean(options.insideCollection);
  const colBlockExpr = options.scope?.colBlockId || 'colBlockId';
  const colIdxExpr = options.scope?.colIdx || 'colIdx';
  const fieldIdxExpr = options.scope?.fieldIdx || (isNested ? 'cFieldIdx' : 'fIndex');
  const accentExpr = `(${tabExpr}?.accentColor || 'var(--wiki-accent, #C8AA6E)')`;
  const panelBg = isStudio ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.22)';
  const hoverGroup = isNested ? 'cblock' : 'sblock';
  const idxExpr = fieldIdxExpr;

  const openSidebarExpr = isNested
    ? `openSidebarForColumn(${colBlockExpr}, ${colIdxExpr}, ${fieldIdxExpr})`
    : `openSidebarForBlock(${fieldIdxExpr})`;
  const duplicateExpr = insideCollection
    ? `$store.characters.duplicateCollectionTemplateField(colParent, ${fieldIdxExpr})`
    : (isNested
      ? `$store.characters.duplicateStudioColumnField(${colBlockExpr}, ${colIdxExpr}, ${fieldIdxExpr})`
      : `$store.characters.duplicateStudioField(${fieldIdxExpr})`);
  const removeExpr = insideCollection
    ? `$store.characters.removeCollectionTemplateField(colParent, ${fieldIdxExpr})`
    : (isNested
      ? `$store.characters.removeStudioColumnField(${colBlockExpr}, ${colIdxExpr}, ${fieldIdxExpr})`
      : `$store.characters.removeStudioField(${fieldIdxExpr})`);

  const headingActions = isStudio
    ? `
      <div class="flex items-center gap-1 opacity-0 group-hover/${hoverGroup}:opacity-100 group-focus-within/${hoverGroup}:opacity-100 transition-opacity shrink-0"
        :class="$store.characters.isStudioFieldLocked(field) ? '!opacity-100' : ''">
        ${
          insideCollection
            ? ''
            : `<button type="button" x-show="field?.type === 'callout'"
                data-toggle-block-lock="true"
                @click.stop="$store.characters.toggleStudioFieldLocked(field)"
                class="p-1 rounded hover:bg-white/10 cursor-pointer transition-colors"
                :class="$store.characters.isStudioFieldLocked(field) ? 'text-amber-300' : 'text-slate-400 hover:text-white'"
                :title="$store.characters.isStudioFieldLocked(field) ? 'Nota protegida: fija y solo lectura en ficha' : 'Proteger esta nota contra edición en ficha'">
                <span class="inline-flex items-center"
                  x-effect="(() => { const lk = $store.characters.isStudioFieldLocked(field); $el.innerHTML = '<i data-lucide=&quot;' + (lk ? 'lock' : 'unlock') + '&quot; class=&quot;w-3.5 h-3.5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
              </button>
              <button type="button" @click.stop="${openSidebarExpr}"
                class="${isNested ? '' : 'sm:hidden '}p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                title="Insertar bloque debajo">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i>
              </button>`
        }
        <button type="button" @click="${duplicateExpr}"
          class="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
          title="Duplicar">
          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
        </button>
        <button type="button" @click="${removeExpr}"
          class="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"
          title="Eliminar">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>`
    : '';

  const textSlashMatchExpr = insideCollection
    ? 'false'
    : (isNested
      ? `(slashOpen && slashColTarget && slashColTarget.colBlockId === ${colBlockExpr} && slashColTarget.colIdx === ${colIdxExpr} && slashColTarget.replaceIdx === ${fieldIdxExpr})`
      : `(slashOpen && slashReplaceIdx === ${fieldIdxExpr})`);
  const textOpenSlashExpr = insideCollection
    ? '$store.characters.scheduleAutoSave()'
    : (isNested
      ? `openSlashInColumn(${colBlockExpr}, ${colIdxExpr}, ${fieldIdxExpr}, field.value, true)`
      : `openSlash(${fieldIdxExpr}, field.value, true)`);
  const textInsertEnterExpr = insideCollection
    ? '$store.characters.scheduleAutoSave();'
    : (isNested
      ? `const nextId = $store.characters.insertStudioColumnField(${colBlockExpr}, ${colIdxExpr}, 'text_block', ${fieldIdxExpr}); focusInsertedField(nextId);`
      : `const nextId = $store.characters.insertStudioField('text_block', ${fieldIdxExpr}); focusInsertedField(nextId);`);
  const textRemoveEmptyExpr = insideCollection
    ? `$store.characters.removeCollectionTemplateField(colParent, ${fieldIdxExpr});`
    : (isNested
      ? `removeEmptyColumnTextBlock(${colBlockExpr}, ${colIdxExpr}, ${fieldIdxExpr});`
      : `removeEmptyTextBlock(${fieldIdxExpr});`);

  const inlineRootRefresh = isStudio
    ? `$nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))`
    : `$nextTick(() => window.lucide?.createIcons?.())`;

  return `
    <!-- 1. ENCABEZADOS (H1 / H2 / H3) -->
    <template x-if="field?.type === 'heading'">
      <div class="group/heading relative w-full"
        ${isStudio ? '' : `x-show="(field.label || '').trim().length > 0"`}
        :class="[
          (field.level || 1) === 1 ? 'pb-1.5 border-b' : (field.level === 2 ? 'pb-1 border-b' : 'pb-0.5'),
          ${isStudio ? `${idxExpr} > 0 ? 'pt-1.5' : 'pt-0'` : `${idxExpr} > 0 ? 'pt-1.5' : 'pt-0'`}
        ]"
        :style="{ borderColor: field.barColor ? ('color-mix(in srgb, ' + field.barColor + ' 35%, transparent)') : 'var(--wiki-border, rgba(255,255,255,0.1))' }">
        ${
          isStudio
            ? `<!-- Barra flotante superior: nunca comprime ni tapa el texto del encabezado -->
              <div x-show="!$store.characters.studioReadOnly"
                data-studio-heading-toolbar="true"
                class="absolute bottom-full right-0 pb-1 z-40 opacity-0 pointer-events-none group-hover/heading:opacity-100 group-hover/heading:pointer-events-auto group-focus-within/heading:opacity-100 group-focus-within/heading:pointer-events-auto transition-opacity">
                <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border shadow-lg backdrop-blur-md whitespace-nowrap"
                  style="background: var(--wiki-bg-elevated, #181a20); border-color: var(--wiki-border, rgba(255,255,255,0.14));">
                  <!-- Cambio rápido H1 / H2 / H3 -->
                  <span class="inline-flex items-center gap-0.5 text-[9.5px] font-mono">
                    <button type="button" @click.stop="field.level = 1; $store.characters.scheduleAutoSave()"
                      class="px-1 py-0.5 rounded cursor-pointer hover:bg-white/10"
                      :style="(field.level || 1) === 1 ? { color: field.barColor || ${accentExpr}, fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }"
                      title="Título H1">H1</button>
                    <button type="button" @click.stop="field.level = 2; $store.characters.scheduleAutoSave()"
                      class="px-1 py-0.5 rounded cursor-pointer hover:bg-white/10"
                      :style="field.level === 2 ? { color: field.barColor || ${accentExpr}, fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }"
                      title="Subtítulo H2">H2</button>
                    <button type="button" @click.stop="field.level = 3; $store.characters.scheduleAutoSave()"
                      class="px-1 py-0.5 rounded cursor-pointer hover:bg-white/10"
                      :style="field.level === 3 ? { color: field.barColor || ${accentExpr}, fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }"
                      title="Encabezado H3">H3</button>
                  </span>
                  <span class="w-px h-3 bg-white/15 shrink-0"></span>
                  <!-- Alineación rápida del encabezado -->
                  <span class="inline-flex items-center gap-0.5">
                    <button type="button" @click.stop="field.textAlign = 'left'; $store.characters.scheduleAutoSave()"
                      class="p-0.5 rounded hover:bg-white/10 cursor-pointer"
                      :style="(!field.textAlign || field.textAlign === 'left') ? { color: field.barColor || ${accentExpr} } : { color: 'var(--wiki-text-muted)' }"
                      title="Alinear a la izquierda">
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="15" y1="12" x2="3" y2="12"/><line x1="17" y1="18" x2="3" y2="18"/></svg>
                    </button>
                    <button type="button" @click.stop="field.textAlign = 'center'; $store.characters.scheduleAutoSave()"
                      class="p-0.5 rounded hover:bg-white/10 cursor-pointer"
                      :style="field.textAlign === 'center' ? { color: field.barColor || ${accentExpr} } : { color: 'var(--wiki-text-muted)' }"
                      title="Centrar encabezado">
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="17" y1="12" x2="7" y2="12"/><line x1="19" y1="18" x2="5" y2="18"/></svg>
                    </button>
                    <button type="button" @click.stop="field.textAlign = 'right'; $store.characters.scheduleAutoSave()"
                      class="p-0.5 rounded hover:bg-white/10 cursor-pointer"
                      :style="field.textAlign === 'right' ? { color: field.barColor || ${accentExpr} } : { color: 'var(--wiki-text-muted)' }"
                      title="Alinear a la derecha">
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="12" x2="9" y2="12"/><line x1="21" y1="18" x2="7" y2="18"/></svg>
                    </button>
                  </span>
                  <span class="w-px h-3 bg-white/15 shrink-0"></span>
                  <!-- Color del encabezado -->
                  <button type="button"
                    data-studio-heading-color-btn="true"
                    data-protect-circle="true"
                    data-protect-radius="true"
                    @click.stop="openStudioColorPicker($el, { channelKey: 'heading_' + field.id, label: 'Color de H' + (field.level || 1), defaultColor: ${tabExpr}?.accentColor || '#C8AA6E', getHex: () => field.barColor || '', setHex: (c) => $store.characters.setStudioBarColor(field, c) })"
                    class="w-3.5 h-3.5 rounded-full border border-white/30 hover:scale-110 transition-transform cursor-pointer shrink-0"
                    :style="{ backgroundColor: field.barColor || ${accentExpr} }"
                    :title="'Cambiar color de este encabezado H' + (field.level || 1)"></button>
                  <button type="button"
                    x-show="!!field.barColor" x-cloak
                    @click.stop="$store.characters.setStudioBarColor(field, '')"
                    class="p-0.5 text-[10px] opacity-70 hover:opacity-100 cursor-pointer"
                    style="color: var(--wiki-text-muted, #94a3b8);"
                    title="Volver al color de la sección">↺</button>
                  <span class="w-px h-3 bg-white/15 shrink-0"></span>
                  ${headingActions}
                </div>
              </div>
              <input type="text"
                x-model="field.label"
                :data-studio-focus="field.id"
                data-studio-custom-color="true"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="Título de encabezado..."
                class="no-multiline block w-full min-w-0 bg-transparent border-none font-bold focus:outline-none placeholder-white/25"
                :class="(field.level || 1) === 1 ? 'text-lg sm:text-xl tracking-tight' : (field.level === 2 ? 'text-base sm:text-lg' : 'text-xs uppercase tracking-wider font-mono')"
                :style="{ color: field.barColor || ${accentExpr}, textAlign: field.textAlign || 'left' }" />`
            : `<h4 data-studio-custom-color="true"
                class="font-bold m-0 w-full min-w-0"
                :class="(field.level || 1) === 1 ? 'text-lg sm:text-xl tracking-tight' : (field.level === 2 ? 'text-base sm:text-lg' : 'text-xs uppercase tracking-wider font-mono')"
                :style="{ color: field.barColor || ${accentExpr}, textAlign: field.textAlign || 'left' }"
                x-html="$store.characters.formatStudioRichText(field.label || '')"></h4>`
        }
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
                x-init="(() => { const syncH = () => { $el.style.height = 'auto'; $el.style.height = Math.max(24, $el.scrollHeight) + 'px'; }; $nextTick(syncH); if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => syncH()); ro.observe($el); } })()"
                @input="
                  $el.style.height = 'auto';
                  $el.style.height = Math.max(24, $el.scrollHeight) + 'px';
                  if ((field.value || '').startsWith('/')) {
                    ${textOpenSlashExpr};
                  } else {
                    if (${textSlashMatchExpr}) closeSlash();
                    $store.characters.scheduleAutoSave();
                  }
                "
                @keydown="
                  if (${textSlashMatchExpr}) {
                    handleSlashKeydown($event);
                  } else if ($event.key === 'Enter' && !$event.shiftKey) {
                    $event.preventDefault();
                    ${textInsertEnterExpr}
                  } else if ($event.key === 'Backspace' && !(field.value || '')) {
                    $event.preventDefault();
                    ${textRemoveEmptyExpr}
                  }
                "
                placeholder="Escribe libremente o '/' para insertar un bloque..."
                class="no-rich flex-1 text-sm leading-relaxed focus:outline-none placeholder-white/25 resize-none overflow-hidden"
                :style="{ background: 'transparent', border: 'none', boxShadow: 'none', padding: '2px 0', color: 'var(--wiki-text-main, #e2e8f0)', textAlign: field.textAlign || 'left' }"></textarea>`
            : `<div x-show="(field.value || '').trim().length > 0"
                class="rich-formatted text-sm leading-relaxed m-0 whitespace-pre-line flex-1"
                :style="{ color: 'var(--wiki-text-main, #e2e8f0)', textAlign: field.textAlign || 'left' }"
                x-html="$store.characters.formatStudioRichText(field.value)"></div>`
        }
        ${headingActions}
      </div>
    </template>

    <!-- 3. NOTA DESTACADA / CALLOUT -->
    <template x-if="field?.type === 'callout'">
      <div x-data="{ mentionOpen: false, mentionQuery: '', mentionFromText: false }"
        class="group/callout p-3.5 rounded-xl border-l-4 border flex items-start gap-3"
        :style="\`background: color-mix(in srgb, \${field.barColor || ${accentExpr}} 8%, transparent); border-color: var(--wiki-border, rgba(255,255,255,0.1)); border-left-color: \${field.barColor || ${accentExpr}};\`">
        <i data-lucide="bookmark" class="w-4 h-4 shrink-0 mt-0.5" :style="\`color: \${field.barColor || ${accentExpr}};\`"></i>
        <div class="flex-1 min-w-0 space-y-1">
          ${
            isStudio
              ? `<div class="flex items-center gap-2">
                  <input type="text" x-model="field.label" :data-studio-focus="field.id"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Título de la nota..."
                    class="no-multiline flex-1 min-w-0 bg-transparent border-none text-xs font-semibold focus:outline-none placeholder-white/30"
                    style="color: var(--wiki-text-main, #f1f5f9);" />
                  <button type="button" x-show="!$store.characters.studioReadOnly"
                    data-callout-color-btn="true"
                    @click.stop="openStudioColorPicker($el, { channelKey: 'callout_' + field.id, label: 'Color de nota', defaultColor: ${tabExpr}?.accentColor || '#C8AA6E', getHex: () => field.barColor || '', setHex: (c) => $store.characters.setStudioBarColor(field, c) })"
                    class="w-3.5 h-3.5 rounded-full border border-white/30 hover:scale-110 transition-all cursor-pointer shrink-0 opacity-0 group-hover/callout:opacity-90 focus-within:opacity-100"
                    :class="field.barColor ? '!opacity-90' : ''"
                    :style="{ backgroundColor: field.barColor || ${accentExpr} }"
                    title="Cambiar color de esta nota destacada"></button>
                </div>
                <template x-if="!$store.characters.isStudioFieldLocked(field)">
                  <textarea x-model="field.placeholder"
                    data-studio-placeholder-input="callout"
                    x-init="$nextTick(() => $store.characters.bindStudioTextareaResize($el, field, true))"
                    x-effect="$store.characters.applyStudioTextareaHeight($el, field, true)"
                    @input="$store.characters.scheduleAutoSave()" rows="2"
                    placeholder="Escribe aquí el texto placeholder de esta nota..."
                    title="Lo que escribas aquí se mostrará como texto placeholder en la ficha (arrastra la esquina inferior derecha para definir su altura)"
                    class="no-rich w-full text-xs leading-relaxed focus:outline-none placeholder-white/25 resize-y"
                    style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; color: var(--wiki-text-muted, #94a3b8);"></textarea>
                </template>
                <template x-if="$store.characters.isStudioFieldLocked(field)">
                  <div class="space-y-1">
                    <textarea x-model="field.value"
                      data-studio-locked-value-input="callout"
                      x-init="$nextTick(() => $store.characters.bindStudioTextareaResize($el, field, true))"
                      x-effect="$store.characters.applyStudioTextareaHeight($el, field, true)"
                      @input="$store.characters.scheduleAutoSave()" rows="2"
                      placeholder="Escribe el texto fijo que verán en la ficha (solo lectura)..."
                      class="no-rich w-full text-xs leading-relaxed focus:outline-none placeholder-amber-200/35 resize-y"
                      style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; color: var(--wiki-text-main, #f1f5f9);"></textarea>
                  </div>
                </template>`
              : `<div x-show="(field.label || '').trim().length > 0" class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);" x-html="$store.characters.formatStudioRichText(field.label)"></div>
                <template x-if="$store.characters.isStudioFieldLocked(field)">
                  <div data-sheet-locked-readonly="callout" class="rich-formatted text-xs leading-relaxed whitespace-pre-line"
                    :style="field.customHeight ? { color: 'var(--wiki-text-main, #e2e8f0)', minHeight: field.customHeight + 'px' } : { color: 'var(--wiki-text-main, #e2e8f0)' }"
                    x-html="$store.characters.formatStudioRichText(field.value || field.placeholder || '')"></div>
                </template>
                <template x-if="!$store.characters.isStudioFieldLocked(field)">
                  <textarea x-model="field.value"
                    x-init="$nextTick(() => $store.characters.bindStudioTextareaResize($el, field, false))"
                    x-effect="$store.characters.applyStudioTextareaHeight($el, field)"
                    @input="
                      $store.characters.scheduleAutoSave();
                      if (field.enableCharLinks) {
                        const m = String(field.value || '').match(/(?:^|\\s)@([^\\s@]*)$/);
                        if (m) { mentionQuery = m[1] || ''; mentionFromText = true; mentionOpen = true; }
                        else if (mentionFromText) { mentionOpen = false; mentionFromText = false; }
                      }
                    "
                    rows="2"
                    :placeholder="field.placeholder || 'Nota...'"
                    class="no-rich w-full text-xs leading-relaxed focus:outline-none resize-y"
                    style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; color: var(--wiki-text-muted, #cbd5e1);"></textarea>
                </template>`
          }
          ${renderInlineCharLinksFooter(isStudio, accentExpr)}
        </div>
        ${headingActions}
      </div>
    </template>

    <!-- 4. RESPUESTA LARGA (TEXTAREA — en Estudio edita el placeholder o texto fijo si está protegido; en Ficha B el valor + soporte @ficha) -->
    <template x-if="field?.type === 'textarea'">
      <div x-data="{ mentionOpen: false, mentionQuery: '', mentionFromText: false }" class="space-y-0.5">
        ${
          isStudio
            ? `<template x-if="!$store.characters.isStudioFieldLocked(field)">
                <textarea x-model="field.placeholder"
                  data-studio-placeholder-input="textarea"
                  x-init="$nextTick(() => $store.characters.bindStudioTextareaResize($el, field, true))"
                  x-effect="$store.characters.applyStudioTextareaHeight($el, field, true)"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Escribe aquí..."
                  title="Lo que escribas aquí se mostrará como texto placeholder en la ficha (arrastra la esquina inferior derecha para fijar su altura en la ficha)"
                  class="no-rich souls-textarea text-sm leading-relaxed w-full resize-y"
                  style="color: var(--wiki-text-muted, #94a3b8);"
                  :rows="field?.width === 'full' ? 4 : 3"></textarea>
              </template>
              <template x-if="$store.characters.isStudioFieldLocked(field)">
                <textarea x-model="field.value"
                  data-studio-locked-value-input="textarea"
                  x-init="$nextTick(() => $store.characters.bindStudioTextareaResize($el, field, true))"
                  x-effect="$store.characters.applyStudioTextareaHeight($el, field, true)"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Escribe aquí el texto fijo que se mostrará protegido (solo lectura) en la ficha..."
                  title="Bloque protegido: este texto viajará fijo al exportar y no podrá editarse en la ficha"
                  class="no-rich souls-textarea text-sm leading-relaxed w-full resize-y"
                  style="color: var(--wiki-text-main, #f1f5f9); border-color: rgba(245, 158, 11, 0.4);"
                  :rows="field?.width === 'full' ? 4 : 3"></textarea>
              </template>`
            : `<template x-if="$store.characters.isStudioFieldLocked(field)">
                <div data-sheet-locked-readonly="textarea"
                  class="p-3 rounded-xl border text-sm leading-relaxed whitespace-pre-line"
                  style="background: rgba(0,0,0,0.2); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-main, #e2e8f0);"
                  x-html="$store.characters.formatStudioRichText(field.value || field.placeholder || '')"></div>
              </template>
              <template x-if="!$store.characters.isStudioFieldLocked(field)">
                <textarea x-model="field.value"
                  x-init="$nextTick(() => $store.characters.bindStudioTextareaResize($el, field, false))"
                  x-effect="$store.characters.applyStudioTextareaHeight($el, field)"
                  @input="
                    $store.characters.scheduleAutoSave();
                    if (field.enableCharLinks) {
                      const m = String(field.value || '').match(/(?:^|\\s)@([^\\s@]*)$/);
                      if (m) { mentionQuery = m[1] || ''; mentionFromText = true; mentionOpen = true; }
                      else if (mentionFromText) { mentionOpen = false; mentionFromText = false; }
                    }
                  "
                  :placeholder="field.placeholder || 'Escribe aquí...'"
                  class="form-textarea text-sm leading-relaxed w-full"
                  :rows="field?.width === 'full' ? 4 : 3"></textarea>
              </template>`
        }
        ${renderInlineCharLinksFooter(isStudio, accentExpr)}
      </div>
    </template>

    <!-- 5. RESPUESTA CORTA (INPUT — en Estudio edita el placeholder o texto fijo si está protegido; en Ficha B el valor + soporte @ficha) -->
    <template x-if="field?.type === 'input'">
      <div x-data="{ mentionOpen: false, mentionQuery: '', mentionFromText: false }" class="space-y-0.5">
        ${
          isStudio
            ? `<template x-if="!$store.characters.isStudioFieldLocked(field)">
                <input type="text" x-model="field.placeholder"
                  data-studio-placeholder-input="input"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Valor breve..."
                  title="Lo que escribas aquí se mostrará como texto placeholder en la ficha"
                  class="no-multiline souls-input text-sm w-full"
                  style="color: var(--wiki-text-muted, #94a3b8);" />
              </template>
              <template x-if="$store.characters.isStudioFieldLocked(field)">
                <input type="text" x-model="field.value"
                  data-studio-locked-value-input="input"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Valor fijo (solo lectura en ficha)..."
                  title="Bloque protegido: este valor viajará fijo al exportar y no podrá editarse en la ficha"
                  class="no-multiline souls-input text-sm w-full"
                  style="color: var(--wiki-text-main, #f1f5f9); border-color: rgba(245, 158, 11, 0.4);" />
              </template>`
            : `<template x-if="$store.characters.isStudioFieldLocked(field)">
                <div data-sheet-locked-readonly="input"
                  class="px-3 py-2 rounded-xl border text-sm"
                  style="background: rgba(0,0,0,0.2); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-main, #e2e8f0);"
                  x-html="$store.characters.formatStudioRichText(field.value || field.placeholder || '—')"></div>
              </template>
              <template x-if="!$store.characters.isStudioFieldLocked(field)">
                <input type="text" x-model="field.value"
                  @input="
                    $store.characters.scheduleAutoSave();
                    if (field.enableCharLinks) {
                      const m = String(field.value || '').match(/(?:^|\\s)@([^\\s@]*)$/);
                      if (m) { mentionQuery = m[1] || ''; mentionFromText = true; mentionOpen = true; }
                      else if (mentionFromText) { mentionOpen = false; mentionFromText = false; }
                    }
                  "
                  :placeholder="field.placeholder || 'Valor breve...'"
                  class="no-multiline form-input text-sm w-full" />
              </template>`
        }
        ${renderInlineCharLinksFooter(isStudio, accentExpr)}
      </div>
    </template>

    <!-- 6. ETIQUETAS / OPCIÓN MÚLTIPLE (REWORK DE CATEGORÍA) -->
    <template x-if="field?.type === 'badge_select'">
      <div class="space-y-2 pt-0.5"
        x-data="{ newTagText: '' }">
        ${
          isStudio
            ? `<div class="flex items-center justify-between gap-2">
                <span class="text-[11px]" style="color: var(--wiki-text-muted, #94a3b8);">
                  Haz clic para seleccionar. Añade o quita opciones aquí mismo.
                </span>
                <button type="button" @click="$store.characters.toggleFieldMultiSelect(field)"
                  class="text-[10.5px] font-mono px-2 py-0.5 rounded-md transition-colors cursor-pointer shrink-0 hover:bg-white/[0.08]"
                  :style="field.multiSelect
                    ? { background: 'color-mix(in srgb, ' + ${accentExpr} + ' 16%, transparent)', color: ${accentExpr}, fontWeight: '600' }
                    : { color: 'var(--wiki-text-muted)' }"
                  x-text="field.multiSelect ? 'Selección múltiple' : 'Selección única'"></button>
              </div>`
            : ''
        }

        <div class="flex items-center gap-1.5 flex-wrap">
          <template x-for="opt in $store.characters.getFieldTagOptions(field)" :key="opt">
            <span class="inline-flex items-center rounded-lg border text-xs transition-all overflow-hidden"
              :style="$store.characters.isFieldTagSelected(field, opt)
                ? \`background: color-mix(in srgb, \${$store.characters.getFieldTagColor(field, opt) || ${accentExpr}} 22%, transparent); border-color: \${$store.characters.getFieldTagColor(field, opt) || ${accentExpr}}; color: var(--wiki-text-main, #ffffff);\`
                : 'background: rgba(255,255,255,0.04); border-color: var(--wiki-border, rgba(255,255,255,0.12)); color: var(--wiki-text-muted);'">
              ${
                isStudio
                  ? `<button type="button" @click.stop="$store.characters.cycleFieldTagColor(field, opt)"
                      class="pl-2 pr-0.5 py-1 flex items-center cursor-pointer opacity-75 hover:opacity-100"
                      title="Cambiar color semántico de esta opción">
                      <span class="w-2 h-2 rounded-full border border-white/30"
                        :style="\`background: \${$store.characters.getFieldTagColor(field, opt) || 'rgba(255,255,255,0.28)'};\`"></span>
                    </button>`
                  : `<span x-show="$store.characters.getFieldTagColor(field, opt)"
                      class="w-2 h-2 rounded-full ml-2 shrink-0"
                      :style="{ background: $store.characters.getFieldTagColor(field, opt) }"></span>`
              }
              <button type="button" @click="$store.characters.toggleFieldTagSelection(field, opt)"
                class="px-2 py-1 font-medium cursor-pointer" x-text="opt"></button>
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

    <!-- 7. DESPLEGABLE AVANZADO (ESTILO POWER SCALING: BUSCADOR, DESCRIPCIONES Y NOTA LIBRE OPCIONAL) -->
    <template x-if="field?.type === 'dropdown'">
      <div class="space-y-2"
        x-data="{
          open: false,
          q: '',
          editingOpts: true,
          newOptLabel: '',
          newOptDesc: ''
        }"
        x-init="editingOpts = $store.characters.getDropdownOptions(field).length <= 4">

        <!-- Trigger + menú flotante anclados juntos para que el menú despliegue justo debajo del botón -->
        <div class="relative custom-dropdown-wrapper"
          :class="{ 'is-open z-[99999]': open }"
          @click.outside="open = false; q = ''">
          <button type="button"
            data-studio-dropdown-trigger="true"
            @click="open = !open; if (open) { q = ''; $nextTick(() => $refs.dropSearch?.focus()); }"
            class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-sm transition-colors cursor-pointer"
            style="background: var(--wiki-bg-canvas, rgba(0,0,0,0.28)); border-color: var(--wiki-border, rgba(255,255,255,0.12)); color: var(--wiki-text-main, #f1f5f9);">
            <span class="truncate text-left font-medium"
              :style="field.value ? 'color: var(--wiki-text-main);' : 'color: var(--wiki-text-muted); opacity: 0.75;'"
              x-text="field.value || field.placeholder || '— Seleccionar opción —'"></span>
            <i data-lucide="chevron-down"
              class="w-4 h-4 shrink-0 transition-transform duration-150"
              :style="\`color: \${${accentExpr}};\`"
              :class="open ? 'rotate-180' : 'opacity-70'"></i>
          </button>

          <div x-show="open" x-cloak x-transition.origin.top.duration.150ms
            data-studio-dropdown-menu="true"
            class="custom-dropdown-menu p-1.5 space-y-1">
            <!-- Buscador instantáneo dentro del desplegable -->
            <div class="sticky top-0 z-10 pb-1.5 mb-1 border-b"
              style="background: var(--wiki-bg-elevated, #181a22); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <div class="relative">
                <i data-lucide="search" class="w-3 h-3 opacity-55 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style="color: var(--wiki-text-muted);"></i>
                <input type="text" x-ref="dropSearch" x-model="q" @click.stop
                  placeholder="Filtrar opción o descripción..."
                  style="padding-left: 1.75rem !important;"
                  class="no-multiline form-input text-[11px] !py-1 !pr-2 w-full" />
              </div>
            </div>

            <div class="max-h-56 overflow-y-auto custom-scrollbar space-y-0.5">
              <div x-show="!q.trim()"
                @click.stop.prevent="$store.characters.selectDropdownOption(field, ''); open = false; q = '';"
                class="custom-dropdown-item text-xs italic opacity-75"
                x-text="field.placeholder || '— Seleccionar opción —'"></div>

              <template x-for="(opt, optIdx) in $store.characters.filterDropdownOptions(field, q)" :key="opt.id || optIdx">
                <div
                  @click.stop.prevent="$store.characters.selectDropdownOption(field, opt.label); open = false; q = '';"
                  class="custom-dropdown-item space-y-0.5 group"
                  :class="field.value === opt.label ? 'is-selected' : ''">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-semibold text-xs" x-text="opt.label"></span>
                    <i data-lucide="check" x-show="field.value === opt.label" class="w-3 h-3 shrink-0"></i>
                  </div>
                  <p x-show="opt.description" class="text-[10.5px] leading-tight m-0 opacity-75" x-text="opt.description"></p>
                </div>
              </template>

              <div x-show="$store.characters.filterDropdownOptions(field, q).length === 0"
                class="px-2 py-3 text-center text-[11px] italic opacity-65"
                style="color: var(--wiki-text-muted);">
                Sin coincidencias para esa búsqueda.
              </div>
            </div>
          </div>
        </div>

        <!-- Campo opcional de nota / valor libre (en Estudio edita el placeholder, en Ficha B el valor) -->
        <template x-if="field.allowCustomNote">
          ${
            isStudio
              ? `<input type="text"
                  x-model="field.customNotePlaceholder"
                  data-studio-placeholder-input="dropdown_note"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Nota o valor personalizado..."
                  title="Lo que escribas aquí se mostrará como texto placeholder en la ficha"
                  class="no-multiline souls-input text-xs w-full"
                  style="color: var(--wiki-text-muted, #94a3b8);" />`
              : `<input type="text"
                  x-model="field.customNote"
                  @input="$store.characters.scheduleAutoSave()"
                  :placeholder="field.customNotePlaceholder || 'Nota o valor personalizado...'"
                  class="no-multiline form-input text-xs w-full" />`
          }
        </template>

        <!-- Descripción contextual de la opción seleccionada -->
        <p x-show="$store.characters.getSelectedDropdownDescription(field)"
          data-studio-dropdown-selected-desc="true"
          class="text-[11px] italic m-0 pt-1.5 border-t opacity-75 leading-snug"
          style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); color: var(--wiki-text-muted);"
          x-text="$store.characters.getSelectedDropdownDescription(field)"></p>

        ${
          isStudio
            ? `<!-- Gestor plegable de opciones con título y descripción (solo en Estudio) -->
              <div data-studio-dropdown-manager="true"
                class="rounded-lg border overflow-hidden"
                style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b"
                  :class="editingOpts ? '' : 'border-b-0'"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                  <button type="button"
                    @click="editingOpts = !editingOpts; ${inlineRootRefresh}"
                    class="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer min-w-0"
                    style="color: var(--wiki-text-main, #f1f5f9);">
                    <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5 shrink-0 opacity-75"
                      :style="\`color: \${${accentExpr}};\`"></i>
                    <span class="truncate">Opciones y descripciones</span>
                    <span class="text-[10px] font-mono px-1.5 py-0.5 rounded opacity-75"
                      style="background: rgba(255,255,255,0.06); color: var(--wiki-text-muted);"
                      x-text="$store.characters.getDropdownOptions(field).length"></span>
                    <i data-lucide="chevron-down" class="w-3.5 h-3.5 shrink-0 opacity-65 transition-transform duration-150"
                      :class="editingOpts ? 'rotate-180' : ''"></i>
                  </button>

                  <button type="button"
                    data-dropdown-note-toggle="true"
                    @click="$store.characters.toggleDropdownCustomNote(field)"
                    class="inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded border transition-colors cursor-pointer shrink-0"
                    :style="field.allowCustomNote
                      ? \`background: color-mix(in srgb, \${${accentExpr}} 16%, transparent); border-color: \${${accentExpr}}; color: \${${accentExpr}};\`
                      : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted);'"
                    title="Mostrar u ocultar el campo de nota personalizada debajo del desplegable">
                    <i data-lucide="pen-line" class="w-3 h-3"></i>
                    <span x-text="field.allowCustomNote ? 'Nota libre: Sí' : 'Nota libre: No'"></span>
                  </button>
                </div>

                <div x-show="editingOpts" x-cloak class="p-2.5 space-y-2">
                  <!-- Personalización rápida de textos guía -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <input type="text"
                      x-model="field.placeholder"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Texto vacío (ej. — Seleccionar nivel —)"
                      class="no-multiline bg-black/25 border rounded px-2 py-1 text-[11px] focus:outline-none placeholder-white/30"
                      style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); color: var(--wiki-text-muted);" />
                    <input type="text"
                      x-show="field.allowCustomNote"
                      x-model="field.customNotePlaceholder"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Guía de nota (ej. Nivel o nota de potencia...)"
                      class="no-multiline bg-black/25 border rounded px-2 py-1 text-[11px] focus:outline-none placeholder-white/30"
                      style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); color: var(--wiki-text-muted);" />
                  </div>

                  <!-- Lista editable de opciones (Título + Descripción + Reordenar) -->
                  <div class="max-h-60 overflow-y-auto custom-scrollbar space-y-1.5 pr-0.5">
                    <template x-for="(opt, oIdx) in $store.characters.getDropdownOptions(field)" :key="opt.id || oIdx">
                      <div class="px-2.5 py-2 rounded-lg border space-y-1 group/dopt"
                        style="background: rgba(0,0,0,0.22); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                        <div class="flex items-center gap-1.5">
                          <span class="text-[10px] font-mono font-bold w-4 text-center opacity-50 shrink-0"
                            style="color: var(--wiki-text-muted);"
                            x-text="oIdx + 1"></span>
                          <input type="text"
                            :value="opt.label"
                            @input="$store.characters.updateDropdownOption(field, oIdx, 'label', $event.target.value)"
                            placeholder="Título de la opción (ej. Tier 11-C)..."
                            class="no-multiline flex-1 min-w-0 bg-transparent border-none text-xs font-semibold focus:outline-none placeholder-white/30"
                            style="color: var(--wiki-text-main, #f1f5f9);" />
                          <div class="flex items-center gap-0.5 opacity-60 group-hover/dopt:opacity-100 shrink-0">
                            <button type="button"
                              @click="$store.characters.moveDropdownOption(field, oIdx, oIdx - 1)"
                              :disabled="oIdx === 0"
                              class="p-0.5 rounded hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                              title="Subir opción">
                              <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                            </button>
                            <button type="button"
                              @click="$store.characters.moveDropdownOption(field, oIdx, oIdx + 1)"
                              :disabled="oIdx === $store.characters.getDropdownOptions(field).length - 1"
                              class="p-0.5 rounded hover:bg-white/10 disabled:opacity-20 cursor-pointer"
                              title="Bajar opción">
                              <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                            </button>
                            <button type="button"
                              @click="$store.characters.removeDropdownOption(field, oIdx)"
                              class="p-0.5 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"
                              title="Eliminar opción">
                              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>
                        </div>
                        <input type="text"
                          :value="opt.description"
                          @input="$store.characters.updateDropdownOption(field, oIdx, 'description', $event.target.value)"
                          placeholder="Descripción o subtexto opcional (se muestra en el menú y al elegirla)..."
                          class="no-multiline w-full bg-transparent border-none text-[11px] focus:outline-none placeholder-white/25 pl-5"
                          style="color: var(--wiki-text-muted, #94a3b8);" />
                      </div>
                    </template>
                  </div>

                  <!-- Añadir nueva opción con título + descripción opcional -->
                  <div class="p-2 rounded-lg border border-dashed space-y-1.5"
                    style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.16)); background: rgba(0,0,0,0.14);">
                    <div class="flex items-center gap-1.5">
                      <input type="text"
                        x-ref="newOptLabelInput"
                        x-model="newOptLabel"
                        @keydown.enter.prevent="if ($store.characters.addDropdownOption(field, newOptLabel, newOptDesc)) { newOptLabel = ''; newOptDesc = ''; ${inlineRootRefresh}; $nextTick(() => $refs.newOptLabelInput?.focus()); }"
                        placeholder="Nueva opción (ej. Tier 8-C, Rango S)..."
                        class="no-multiline flex-1 min-w-0 bg-transparent border-none text-xs font-medium focus:outline-none placeholder-white/35"
                        style="color: var(--wiki-text-main, #f1f5f9);" />
                      <button type="button"
                        @click="if ($store.characters.addDropdownOption(field, newOptLabel, newOptDesc)) { newOptLabel = ''; newOptDesc = ''; ${inlineRootRefresh}; $nextTick(() => $refs.newOptLabelInput?.focus()); }"
                        class="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors shrink-0"
                        :style="\`background: color-mix(in srgb, \${${accentExpr}} 20%, transparent); color: \${${accentExpr}};\`"
                        title="Añadir opción al desplegable">
                        <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                        <span>Añadir</span>
                      </button>
                    </div>
                    <input type="text"
                      x-model="newOptDesc"
                      @keydown.enter.prevent="if ($store.characters.addDropdownOption(field, newOptLabel, newOptDesc)) { newOptLabel = ''; newOptDesc = ''; ${inlineRootRefresh}; $nextTick(() => $refs.newOptLabelInput?.focus()); }"
                      placeholder="Descripción opcional (ej. Punto / Hipoverso Bajo 0-D)..."
                      class="no-multiline w-full bg-transparent border-none text-[11px] focus:outline-none placeholder-white/25"
                      style="color: var(--wiki-text-muted, #94a3b8);" />
                  </div>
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

    <!-- 9. NÚMERO / CONTADOR (en Estudio edita el placeholder numérico, en Ficha B el valor) -->
    <template x-if="field?.type === 'number'">
      <div class="flex items-center gap-2 p-2.5 rounded-xl border"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        ${
          isStudio
            ? `<span class="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center font-mono font-bold opacity-45 shrink-0 select-none">−</span>
              <input type="text" x-model="field.placeholder"
                data-studio-placeholder-input="number"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="0"
                title="Lo que escribas aquí se mostrará como texto placeholder en la ficha"
                class="no-multiline flex-1 min-w-0 bg-transparent border-none text-center font-mono font-semibold text-base focus:outline-none placeholder-white/25"
                style="color: var(--wiki-text-muted, #94a3b8);" />
              <input type="text" x-model="field.unit" @input="$store.characters.scheduleAutoSave()"
                placeholder="ud."
                class="no-multiline w-12 bg-transparent border-none text-xs font-mono focus:outline-none placeholder-white/25 text-center"
                style="color: var(--wiki-text-muted);" />
              <span class="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center font-mono font-bold opacity-45 shrink-0 select-none">+</span>`
            : `<button type="button" @click="$store.characters.stepNumberField(field, -1)"
                class="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center font-mono font-bold cursor-pointer shrink-0">−</button>
              <input type="number" x-model.number="field.value" @input="$store.characters.scheduleAutoSave()"
                :placeholder="field.placeholder || '0'"
                class="flex-1 min-w-0 bg-transparent border-none text-center font-mono font-bold text-base focus:outline-none placeholder-white/25"
                style="color: var(--wiki-text-main, #f1f5f9);" />
              <input type="text" x-model="field.unit" @input="$store.characters.scheduleAutoSave()"
                placeholder="ud."
                class="no-multiline w-12 bg-transparent border-none text-xs font-mono focus:outline-none placeholder-white/25 text-center"
                style="color: var(--wiki-text-muted);" />
              <button type="button" @click="$store.characters.stepNumberField(field, 1)"
                class="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center font-mono font-bold cursor-pointer shrink-0">+</button>`
        }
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

    <!-- 11. ESCALA LINEAL / EJE CONTINUO (LINEAR SCALE / AXIS) -->
    <template x-if="field?.type === 'scale'">
      <div class="p-3 rounded-xl border space-y-2.5"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div class="flex items-center justify-between gap-2 text-xs flex-wrap">
          ${
            isStudio
              ? `<input type="text" x-model="field.leftLabel" @input="$store.characters.scheduleAutoSave()"
                  placeholder="Extremo izq." class="no-multiline bg-transparent border-none text-xs w-32 focus:outline-none placeholder-white/30" style="color: var(--wiki-text-muted);" />
                <div class="flex items-center gap-1.5 text-[10px] font-mono" style="color: var(--wiki-text-muted);">
                  <button type="button" @click="$store.characters.toggleScaleMode(field)"
                    data-scale-mode-toggle="true"
                    class="px-2 py-0.5 rounded-md cursor-pointer transition-colors hover:bg-white/[0.08] hover:text-white"
                    x-text="(field.mode || 'discrete') === 'continuous' ? 'Eje 0–100%' : 'Pasos'"></button>
                  <select x-show="(field.mode || 'discrete') !== 'continuous'" x-model.number="field.max" @change="$store.characters.scheduleAutoSave()"
                    class="bg-black/40 border border-white/10 rounded px-1.5 py-0.5 text-[10px]" style="color: var(--wiki-text-main);">
                    <option :value="5">1–5</option>
                    <option :value="7">1–7</option>
                    <option :value="10">1–10</option>
                  </select>
                </div>
                <input type="text" x-model="field.rightLabel" @input="$store.characters.scheduleAutoSave()"
                  placeholder="Extremo der." class="no-multiline bg-transparent border-none text-xs text-right w-32 focus:outline-none placeholder-white/30" style="color: var(--wiki-text-muted);" />`
              : `<span class="text-xs font-medium" style="color: var(--wiki-text-muted);" x-text="field.leftLabel || ''"></span>
                <span class="text-xs font-medium" style="color: var(--wiki-text-muted);" x-text="field.rightLabel || ''"></span>`
          }
        </div>
        <template x-if="(field.mode || 'discrete') === 'continuous'">
          <div class="flex items-center gap-3">
            <input type="range" min="0" max="100" step="1" x-model.number="field.value"
              @input="$store.characters.scheduleAutoSave()"
              class="wiki-range flex-1 cursor-pointer" />
            <span class="text-xs font-mono font-bold w-10 text-right tabular-nums shrink-0"
              :style="\`color: \${${accentExpr}};\`"
              x-text="(Number(field.value) || 0) + '%'"></span>
          </div>
        </template>
        <template x-if="(field.mode || 'discrete') !== 'continuous'">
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
        </template>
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
                    ${
                      isStudio
                        ? `<input type="text"
                            :value="$store.characters.getMatrixCellPlaceholder(row, cIdx)"
                            data-studio-placeholder-input="matrix_cell"
                            @input="$store.characters.setMatrixCellPlaceholder(row, cIdx, $event.target.value)"
                            placeholder="—"
                            title="Lo que escribas aquí se mostrará como texto placeholder en la ficha"
                            class="no-multiline w-full px-2 py-1 rounded bg-white/[0.04] border border-white/10 text-xs text-center focus:outline-none focus:border-[var(--wiki-accent)] placeholder-white/25"
                            style="color: var(--wiki-text-muted, #94a3b8);" />`
                        : `<input type="text" x-model="row.cells[cIdx]"
                            @input="$store.characters.syncMatrixSummary(field); $store.characters.scheduleAutoSave()"
                            :placeholder="$store.characters.getMatrixCellPlaceholder(row, cIdx) || '—'"
                            class="no-multiline w-full px-2 py-1 rounded bg-white/[0.04] border border-white/10 text-xs text-center focus:outline-none focus:border-[var(--wiki-accent)]"
                            style="color: var(--wiki-text-main);" />`
                    }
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
          ${
            isStudio
              ? `<input type="text" x-model="field.placeholder"
                  data-studio-placeholder-input="date"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Ej: 14 de Octubre · Año 412"
                  title="Lo que escribas aquí se mostrará como texto placeholder en la ficha"
                  class="no-multiline souls-input text-sm flex-1"
                  style="color: var(--wiki-text-muted, #94a3b8);" />`
              : `<input type="text" x-model="field.value" @input="$store.characters.scheduleAutoSave()"
                  :placeholder="field.placeholder || 'Ej: 14 de Octubre · Año 412'"
                  class="no-multiline form-input text-sm flex-1" />`
          }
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

    <!-- 16. IMAGEN / GIF (Con selector de proporción 16:9, 4:3, 1:1, 3:4 y candado de protección) -->
    <template x-if="field?.type === 'image'">
      <div class="p-3 rounded-xl border space-y-2.5 overflow-hidden"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div data-allow-when-locked="true"
          class="w-full rounded-lg overflow-hidden relative flex items-center justify-center transition-all"
          :class="[
            $store.characters.getStudioImageAspectClass(field.aspectRatio),
            (${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}) ? 'border border-dashed cursor-pointer' : (field.value ? 'cursor-pointer' : 'border border-dashed opacity-70')
          ]"
          :style="${imgDragVar} === field.id
            ? { borderColor: 'var(--wiki-accent, #C8AA6E)', background: 'color-mix(in srgb, var(--wiki-accent, #C8AA6E) 10%, transparent)' }
            : { borderColor: 'rgba(255,255,255,0.15)', background: 'rgba(0,0,0,0.3)' }"
          @dragover.prevent="if (${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}) ${imgDragVar} = field.id"
          @dragleave.prevent="if (${imgDragVar} === field.id) ${imgDragVar} = null"
          @drop.prevent="${imgDragVar} = null; if (${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}) { const f = $event.dataTransfer?.files?.[0]; if (f && f.type.startsWith('image/')) { $store.app.openCropper(f, 'custom_field', \`\${${tabExpr}.id}:\${field.id}\`); } }"
          @click="if (field.value) { $store.app.openLightbox(field.value); } else if (${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}) { $el.parentElement.querySelector('input[type=file]')?.click(); }">
          <template x-if="field.value">
            <img :src="field.value" :alt="field.label || 'Imagen'"
              class="w-full h-full object-center"
              :class="(field.imageFit || 'cover') === 'contain' ? 'object-contain' : 'object-cover'"
              :style="field.imageTransform || ''" />
          </template>
          <template x-if="!field.value">
            <div class="text-center p-4 space-y-1 pointer-events-none opacity-70">
              <i data-lucide="image-plus" class="w-6 h-6 mx-auto"></i>
              <div class="text-xs font-medium"
                x-text="${isStudio ? "'Arrastra una imagen o GIF, o haz clic para subir'" : "$store.characters.isStudioFieldLocked(field) ? 'Espacio de imagen protegido (sin archivo)' : 'Arrastra una imagen o GIF, o haz clic para subir'"}"></div>
            </div>
          </template>
        </div>
        <div x-show="${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}"
          data-image-edit-toolbar="true"
          class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-1.5 flex-wrap">
            <label class="souls-btn !py-1 !px-2.5 text-xs cursor-pointer">
              <i data-lucide="upload" class="w-3.5 h-3.5"></i>
              <span x-text="field.value ? 'Cambiar' : 'Subir archivo'"></span>
              <input type="file" accept="image/*,image/gif" class="hidden"
                @change="$store.characters.uploadCustomFieldImage($event, ${tabExpr}.id, field.id)" />
            </label>
            ${
              isStudio
                ? `<div class="inline-flex items-center gap-0.5 text-[10px] font-mono"
                    title="Proporción del marco de imagen">
                    <template x-for="ar in $store.characters.getStudioImageAspects()" :key="ar.id">
                      <button type="button" @click="$store.characters.setStudioImageAspect(field, ar.id)"
                        class="px-1.5 py-0.5 rounded-md cursor-pointer transition-colors hover:bg-white/[0.07]"
                        :style="(field.aspectRatio || '16/9') === ar.id
                          ? { background: 'color-mix(in srgb, ' + ${accentExpr} + ' 18%, transparent)', color: ${accentExpr}, fontWeight: '700' }
                          : { color: 'var(--wiki-text-muted)' }"
                        x-text="ar.label"></button>
                    </template>
                  </div>
                  <button type="button"
                    data-media-lock-toggle="image"
                    @click="$store.characters.toggleStudioFieldLocked(field)"
                    class="inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded-md transition-colors cursor-pointer hover:bg-white/[0.07]"
                    :style="$store.characters.isStudioFieldLocked(field)
                      ? { background: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', fontWeight: '600' }
                      : { color: 'var(--wiki-text-muted)' }"
                    :title="$store.characters.isStudioFieldLocked(field) ? 'Protegida: esta imagen/GIF viajará fija al exportar y no podrá cambiarse en la ficha' : 'Editable: quien reciba la sección podrá cambiar esta imagen'">
                    <span class="inline-flex items-center"
                      x-effect="(() => { const lk = $store.characters.isStudioFieldLocked(field); $el.innerHTML = '<i data-lucide=&quot;' + (lk ? 'lock' : 'unlock') + '&quot; class=&quot;w-3 h-3&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <span x-text="$store.characters.isStudioFieldLocked(field) ? 'Protegida' : 'Editable'"></span>
                  </button>`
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
                    @click="$store.characters.toggleStudioFieldLocked(field)"
                    class="inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded-md transition-colors cursor-pointer hover:bg-white/[0.07]"
                    :style="$store.characters.isStudioFieldLocked(field)
                      ? { background: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', fontWeight: '600' }
                      : { color: 'var(--wiki-text-muted)' }"
                    :title="$store.characters.isStudioFieldLocked(field) ? 'Protegido: en la ficha solo se ve la tarjeta sin permitir cambiar la URL' : 'Editable: en la ficha se puede cambiar esta URL'">
                    <span class="inline-flex items-center"
                      x-effect="(() => { const lk = $store.characters.isStudioFieldLocked(field); $el.innerHTML = '<i data-lucide=&quot;' + (lk ? 'lock' : 'unlock') + '&quot; class=&quot;w-3 h-3&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <span x-text="$store.characters.isStudioFieldLocked(field) ? 'Fijo en ficha' : 'Editable en ficha'"></span>
                  </button>
                </div>
              </div>`
            : `<div x-show="!$store.characters.isStudioFieldLocked(field) && (lp.kind === 'none' || editingUrl)" class="space-y-1.5">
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
              <button type="button" data-allow-when-locked="true" @click="playingYt = true"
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

        <!-- F2. VOCAROO EMBED -->
        <template x-if="lp.kind === 'vocaroo'">
          <div class="rounded-xl overflow-hidden border p-2"
            style="background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
            <iframe :src="lp.embedSrc" class="w-full h-[60px] border-0 rounded-lg" allow="autoplay" loading="lazy"></iframe>
          </div>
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
                <span x-show="faviconFailed || !lp.favicon" class="inline-flex items-center justify-center" :style="{ color: lp.accent || ${accentExpr} }">
                  <i data-lucide="link" class="w-3.5 h-3.5"></i>
                </span>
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
            ? `<div x-show="!$store.characters.isStudioFieldLocked(field) && lp.kind !== 'none' && !editingUrl" class="flex items-center justify-end gap-1.5 pt-0.5">
                <button type="button" data-sheet-edit-url="link" @click="editingUrl = true; ${inlineRootRefresh}"
                  class="wiki-flat-btn !py-0.5 !px-2 text-[11px]">
                  <i data-lucide="pencil" class="w-3 h-3"></i>
                  <span>Cambiar</span>
                </button>
                <button type="button" @click="field.value = ''; field.linkTitle = ''; field.linkMeta = null; playingYt = false; $store.characters.scheduleAutoSave()"
                  class="wiki-flat-btn is-danger !p-1 text-[11px]" title="Quitar enlace">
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
                    @click="$store.characters.toggleStudioFieldLocked(field)"
                    class="inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded-md transition-colors cursor-pointer hover:bg-white/[0.07]"
                    :style="$store.characters.isStudioFieldLocked(field)
                      ? { background: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', fontWeight: '600' }
                      : { color: 'var(--wiki-text-muted)' }"
                    :title="$store.characters.isStudioFieldLocked(field) ? 'Protegido: en la ficha solo se ve el reproductor sin permitir cambiar el audio' : 'Editable: en la ficha se puede cambiar este audio'">
                    <span class="inline-flex items-center"
                      x-effect="(() => { const lk = $store.characters.isStudioFieldLocked(field); $el.innerHTML = '<i data-lucide=&quot;' + (lk ? 'lock' : 'unlock') + '&quot; class=&quot;w-3 h-3&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <span x-text="$store.characters.isStudioFieldLocked(field) ? 'Fijo en ficha' : 'Editable en ficha'"></span>
                  </button>
                </div>
              </div>`
            : `<div x-show="!$store.characters.isStudioFieldLocked(field) && (!field.value || editingUrl)" class="flex items-center gap-1.5">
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
        <template x-if="$store.characters.getStudioAudioEmbed(field.value).kind === 'soundcloud'">
          <iframe :src="$store.characters.getStudioAudioEmbed(field.value).src"
            class="w-full h-[126px] rounded-xl border-0"
            allow="autoplay" loading="lazy"></iframe>
        </template>
        <template x-if="$store.characters.getStudioAudioEmbed(field.value).kind === 'vocaroo'">
          <iframe :src="$store.characters.getStudioAudioEmbed(field.value).src"
            class="w-full h-[60px] rounded-xl border-0"
            allow="autoplay" loading="lazy"></iframe>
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
            ? `<div x-show="!$store.characters.isStudioFieldLocked(field) && field.value && !editingUrl" class="flex items-center justify-end gap-1.5 pt-0.5">
                <button type="button" data-sheet-edit-url="audio" @click="editingUrl = true; ${inlineRootRefresh}"
                  class="wiki-flat-btn !py-0.5 !px-2 text-[11px]">
                  <i data-lucide="pencil" class="w-3 h-3"></i>
                  <span>Cambiar</span>
                </button>
                <button type="button" @click="field.value = ''; $store.characters.scheduleAutoSave()"
                  class="wiki-flat-btn is-danger !p-1 text-[11px]" title="Quitar audio">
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
                    @click="$store.characters.toggleStudioFieldLocked(field)"
                    class="inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded-md transition-colors cursor-pointer hover:bg-white/[0.07]"
                    :style="$store.characters.isStudioFieldLocked(field)
                      ? { background: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', fontWeight: '600' }
                      : { color: 'var(--wiki-text-muted)' }"
                    :title="$store.characters.isStudioFieldLocked(field) ? 'Protegido: en la ficha solo se muestra el video sin permitir cambiarlo' : 'Editable: en la ficha se puede cambiar este video'">
                    <span class="inline-flex items-center"
                      x-effect="(() => { const lk = $store.characters.isStudioFieldLocked(field); $el.innerHTML = '<i data-lucide=&quot;' + (lk ? 'lock' : 'unlock') + '&quot; class=&quot;w-3 h-3&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <span x-text="$store.characters.isStudioFieldLocked(field) ? 'Fijo en ficha' : 'Editable en ficha'"></span>
                  </button>
                </div>
              </div>`
            : `<div x-show="!$store.characters.isStudioFieldLocked(field) && (!field.value || editingUrl)" class="flex items-center gap-1.5">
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
            ? `<div x-show="!$store.characters.isStudioFieldLocked(field) && field.value && !editingUrl" class="flex items-center justify-end gap-1.5 pt-0.5">
                <button type="button" data-sheet-edit-url="video" @click="editingUrl = true; ${inlineRootRefresh}"
                  class="wiki-flat-btn !py-0.5 !px-2 text-[11px]">
                  <i data-lucide="pencil" class="w-3 h-3"></i>
                  <span>Cambiar</span>
                </button>
                <button type="button" @click="field.value = ''; $store.characters.scheduleAutoSave()"
                  class="wiki-flat-btn is-danger !p-1 text-[11px]" title="Quitar video">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              </div>`
            : ''
        }
      </div>
    </template>

    <!-- 20. SEPARADOR (Línea horizontal personalizable: color libre, grosor, estilo y etiqueta) -->
    <template x-if="field?.type === 'divider'">
      ${
        isStudio
          ? `<div data-studio-divider="true" class="py-2 flex items-center gap-2 w-full">
              <div class="flex-1 flex items-center gap-2.5 min-h-[20px]">
                <div class="flex-1 rounded-full"
                  :style="\`height: \${field.barThickness || 1}px; background: \${(field.barStyle || 'solid') === 'gradient' ? 'linear-gradient(90deg, transparent, ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.25))') + ')' : ((field.barStyle || 'solid') === 'dashed' ? 'none' : (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.18))'))}; border-top: \${(field.barStyle || 'solid') === 'dashed' ? ((field.barThickness || 1) + 'px dashed ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.22))')) : 'none'};\`"></div>
                <input type="text" x-model="field.label"
                  :data-studio-focus="field.id"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Etiqueta opcional..."
                  class="no-multiline bg-transparent px-1 border-none text-center text-[11px] font-mono uppercase tracking-wider focus:outline-none placeholder-white/30 transition-all"
                  :class="(field.label || '').trim() ? 'w-40 opacity-100' : 'w-0 group-hover/${hoverGroup}:w-36 focus:w-36 opacity-0 group-hover/${hoverGroup}:opacity-100 focus:opacity-100'"
                  :style="{ color: field.barColor || 'var(--wiki-text-muted, #94a3b8)' }" />
                <div class="flex-1 rounded-full"
                  :style="\`height: \${field.barThickness || 1}px; background: \${(field.barStyle || 'solid') === 'gradient' ? 'linear-gradient(270deg, transparent, ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.25))') + ')' : ((field.barStyle || 'solid') === 'dashed' ? 'none' : (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.18))'))}; border-top: \${(field.barStyle || 'solid') === 'dashed' ? ((field.barThickness || 1) + 'px dashed ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.22))')) : 'none'};\`"></div>
              </div>
              <div class="flex items-center gap-1 opacity-0 group-hover/${hoverGroup}:opacity-100 group-focus-within/${hoverGroup}:opacity-100 transition-opacity shrink-0">
                <button type="button"
                  data-divider-color-btn="true"
                  @click.stop="openStudioColorPicker($el, { channelKey: 'div_' + field.id, label: 'Color de separador', defaultColor: '#C8AA6E', getHex: () => field.barColor || '', setHex: (c) => $store.characters.setStudioBarColor(field, c) })"
                  data-protect-circle data-protect-radius
                  class="w-4 h-4 rounded-full border border-white/30 hover:border-white cursor-pointer shrink-0"
                  :style="\`background: \${field.barColor || ${accentExpr}};\`"
                  title="Elegir color del separador"></button>
                <button type="button"
                  @click.stop="$store.characters.setStudioBarThickness(field, (field.barThickness || 1) >= 3 ? 1 : (field.barThickness || 1) + 1)"
                  class="px-1.5 py-0.5 rounded text-[10px] font-mono hover:bg-white/10 cursor-pointer"
                  style="color: var(--wiki-text-muted);"
                  title="Cambiar grosor (1px / 2px / 3px)"
                  x-text="(field.barThickness || 1) + 'px'"></button>
                <button type="button"
                  @click.stop="$store.characters.setStudioBarStyle(field, (field.barStyle || 'solid') === 'solid' ? 'gradient' : ((field.barStyle || 'solid') === 'gradient' ? 'dashed' : 'solid'))"
                  class="px-1.5 py-0.5 rounded text-[10px] font-mono hover:bg-white/10 cursor-pointer"
                  style="color: var(--wiki-text-muted);"
                  title="Cambiar estilo (sólida / degradado / punteada)"
                  x-text="(field.barStyle || 'solid') === 'gradient' ? 'Degrad.' : ((field.barStyle || 'solid') === 'dashed' ? 'Punteada' : 'Sólida')"></button>
              </div>
              ${headingActions}
            </div>`
          : `<div class="py-2 w-full">
              <template x-if="!(field.label || '').trim()">
                <div class="w-full rounded-full"
                  :style="\`height: \${field.barThickness || 1}px; background: \${(field.barStyle || 'solid') === 'gradient' ? 'linear-gradient(90deg, transparent, ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.25))') + ', transparent)' : ((field.barStyle || 'solid') === 'dashed' ? 'none' : (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.18))'))}; border-top: \${(field.barStyle || 'solid') === 'dashed' ? ((field.barThickness || 1) + 'px dashed ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.22))')) : 'none'};\`"></div>
              </template>
              <template x-if="Boolean((field.label || '').trim())">
                <div class="flex items-center gap-3 w-full">
                  <div class="flex-1 rounded-full"
                    :style="\`height: \${field.barThickness || 1}px; background: \${(field.barStyle || 'solid') === 'gradient' ? 'linear-gradient(90deg, transparent, ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.25))') + ')' : ((field.barStyle || 'solid') === 'dashed' ? 'none' : (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.18))'))}; border-top: \${(field.barStyle || 'solid') === 'dashed' ? ((field.barThickness || 1) + 'px dashed ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.22))')) : 'none'};\`"></div>
                  <span class="text-[11px] font-mono uppercase tracking-wider shrink-0" :style="\`color: \${field.barColor || 'var(--wiki-text-muted)'};\`" x-text="field.label"></span>
                  <div class="flex-1 rounded-full"
                    :style="\`height: \${field.barThickness || 1}px; background: \${(field.barStyle || 'solid') === 'gradient' ? 'linear-gradient(270deg, transparent, ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.25))') + ')' : ((field.barStyle || 'solid') === 'dashed' ? 'none' : (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.18))'))}; border-top: \${(field.barStyle || 'solid') === 'dashed' ? ((field.barThickness || 1) + 'px dashed ' + (field.barColor || 'var(--wiki-border-strong, rgba(255,255,255,0.22))')) : 'none'};\`"></div>
                </div>
              </template>
            </div>`
      }
    </template>

    <!-- 20B. BARRA DE ACENTO VISUAL (HORIZONTAL O VERTICAL DE COLOR LIBRE) -->
    <template x-if="field?.type === 'accent_bar'">
      ${
        isStudio
          ? `<div data-studio-accent-bar="true" class="space-y-1.5">
              <div class="flex items-center justify-between gap-2 opacity-0 group-hover/${hoverGroup}:opacity-100 group-focus-within/${hoverGroup}:opacity-100 transition-opacity">
                <div class="flex items-center gap-1.5 text-[10.5px] font-mono" style="color: var(--wiki-text-muted);">
                  <button type="button"
                    data-accent-bar-color-btn="true"
                    @click.stop="openStudioColorPicker($el, { channelKey: 'bar_' + field.id, label: 'Color de barra', defaultColor: '#C8AA6E', getHex: () => field.barColor || '', setHex: (c) => $store.characters.setStudioBarColor(field, c) })"
                    data-protect-circle data-protect-radius
                    class="w-4 h-4 rounded-full border border-white/30 hover:border-white cursor-pointer shrink-0"
                    :style="\`background: \${field.barColor || ${accentExpr}};\`"
                    title="Elegir color de barra"></button>
                  <button type="button"
                    data-accent-bar-orient-btn="true"
                    @click.stop="$store.characters.toggleStudioBarOrientation(field)"
                    class="px-1.5 py-0.5 rounded hover:bg-white/10 cursor-pointer"
                    x-text="(field.barOrientation || 'horizontal') === 'vertical' ? 'Vertical' : 'Horizontal'"></button>
                  <button type="button"
                    @click.stop="$store.characters.setStudioBarThickness(field, (field.barThickness || 3) >= 6 ? 2 : (field.barThickness || 3) + 2)"
                    class="px-1.5 py-0.5 rounded hover:bg-white/10 cursor-pointer"
                    x-text="(field.barThickness || 3) + 'px'"></button>
                </div>
                ${headingActions}
              </div>

              <!-- Modo Horizontal (etiqueta arriba de la barra, igual que en Vista Previa y Ficha B) -->
              <template x-if="(field.barOrientation || 'horizontal') !== 'vertical'">
                <div class="space-y-1.5 py-1">
                  <input type="text" x-model="field.label"
                    :data-studio-focus="field.id"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Etiqueta o lema opcional sobre la barra..."
                    class="no-multiline w-full bg-transparent border-none text-xs font-semibold focus:outline-none placeholder-white/25"
                    :style="{ color: field.barColor || ${accentExpr}, textAlign: field.textAlign || 'left' }" />
                  <div class="w-full rounded-full transition-all"
                    :style="\`height: \${field.barThickness || 3}px; background: linear-gradient(90deg, \${field.barColor || ${accentExpr}}, color-mix(in srgb, \${field.barColor || ${accentExpr}} 22%, transparent));\`"></div>
                </div>
              </template>

              <!-- Modo Vertical (franja lateral de color + nota/bloque de acento estilo Ficha B) -->
              <template x-if="(field.barOrientation || 'horizontal') === 'vertical'">
                <div class="flex items-stretch gap-3 py-1">
                  <div class="rounded-full shrink-0 transition-all"
                    :style="\`width: \${field.barThickness || 3}px; background: \${field.barColor || ${accentExpr}};\`"></div>
                  <div class="flex-1 min-w-0 space-y-1">
                    <input type="text" x-model="field.label"
                      :data-studio-focus="field.id"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Título de acento (opcional)..."
                      class="no-multiline w-full bg-transparent border-none text-xs font-bold focus:outline-none placeholder-white/25"
                      :style="\`color: \${field.barColor || ${accentExpr}};\`" />
                    <textarea x-model="field.placeholder"
                      data-studio-placeholder-input="accent_bar"
                      x-init="$nextTick(() => $store.characters.bindStudioTextareaResize($el, field, true))"
                      x-effect="$store.characters.applyStudioTextareaHeight($el, field, true)"
                      @input="$store.characters.scheduleAutoSave()"
                      rows="2"
                      placeholder="Texto placeholder opcional junto a la barra vertical..."
                      class="no-rich w-full text-xs leading-relaxed focus:outline-none placeholder-white/25 resize-y"
                      style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; color: var(--wiki-text-muted, #94a3b8);"></textarea>
                  </div>
                </div>
              </template>
            </div>`
          : `<div data-sheet-accent-bar="true" class="w-full">
              <template x-if="(field.barOrientation || 'horizontal') !== 'vertical'">
                <div class="space-y-1.5 py-1">
                  <div x-show="(field.label || '').trim()" class="text-xs font-bold tracking-wide"
                    :style="{ color: field.barColor || ${accentExpr} }"
                    x-html="$store.characters.formatStudioRichText(field.label)"></div>
                  <div class="w-full rounded-full"
                    :style="\`height: \${field.barThickness || 3}px; background: linear-gradient(90deg, \${field.barColor || ${accentExpr}}, color-mix(in srgb, \${field.barColor || ${accentExpr}} 20%, transparent));\`"></div>
                </div>
              </template>
              <template x-if="(field.barOrientation || 'horizontal') === 'vertical'">
                <div class="flex items-stretch gap-3 py-1">
                  <div class="rounded-full shrink-0"
                    :style="\`width: \${field.barThickness || 3}px; background: \${field.barColor || ${accentExpr}};\`"></div>
                  <div class="flex-1 min-w-0 space-y-1">
                    <div x-show="(field.label || '').trim()" class="text-xs font-bold"
                      :style="{ color: field.barColor || ${accentExpr} }"
                      x-html="$store.characters.formatStudioRichText(field.label)"></div>
                    <textarea x-model="field.value"
                      x-init="$nextTick(() => $store.characters.bindStudioTextareaResize($el, field, false))"
                      x-effect="$store.characters.applyStudioTextareaHeight($el, field)"
                      @input="$store.characters.scheduleAutoSave()"
                      rows="2"
                      :placeholder="field.placeholder || 'Escribe aquí...'"
                      class="no-rich w-full text-xs leading-relaxed focus:outline-none resize-y"
                      style="background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; color: var(--wiki-text-main, #e2e8f0);"></textarea>
                  </div>
                </div>
              </template>
            </div>`
      }
    </template>

    <!-- 21. RPG: TIEMPOS Y COSTE (en Estudio edita los placeholders, en Ficha B los valores) -->
    <template x-if="field?.type === 'time_cost'">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl border"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        ${
          isStudio
            ? `<div>
                <span class="text-[10px] font-mono uppercase block mb-1" style="color: var(--wiki-text-muted);">TD (Duración)</span>
                <input type="text" x-model="field.tdPlaceholder"
                  data-studio-placeholder-input="time_cost_td"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Ej: 3 turnos"
                  title="Lo que escribas aquí se mostrará como texto placeholder en la ficha"
                  class="no-multiline souls-input w-full text-xs"
                  style="color: var(--wiki-text-muted, #94a3b8);" />
              </div>
              <div>
                <span class="text-[10px] font-mono uppercase block mb-1" style="color: var(--wiki-text-muted);">CD (Enfriamiento)</span>
                <input type="text" x-model="field.cdPlaceholder"
                  data-studio-placeholder-input="time_cost_cd"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Ej: 5 turnos"
                  title="Lo que escribas aquí se mostrará como texto placeholder en la ficha"
                  class="no-multiline souls-input w-full text-xs"
                  style="color: var(--wiki-text-muted, #94a3b8);" />
              </div>
              <div>
                <span class="text-[10px] font-mono uppercase block mb-1" style="color: var(--wiki-text-muted);">Coste</span>
                <input type="text" x-model="field.costPlaceholder"
                  data-studio-placeholder-input="time_cost_cost"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Ej: 20 MP"
                  title="Lo que escribas aquí se mostrará como texto placeholder en la ficha"
                  class="no-multiline souls-input w-full text-xs"
                  style="color: var(--wiki-text-muted, #94a3b8);" />
              </div>`
            : `<div>
                <span class="text-[10px] font-mono uppercase block mb-1" style="color: var(--wiki-text-muted);">TD (Duración)</span>
                <input type="text" x-model="field.td" @input="$store.characters.scheduleAutoSave()" :placeholder="field.tdPlaceholder || 'Ej: 3 turnos'" class="no-multiline form-input w-full text-xs" />
              </div>
              <div>
                <span class="text-[10px] font-mono uppercase block mb-1" style="color: var(--wiki-text-muted);">CD (Enfriamiento)</span>
                <input type="text" x-model="field.cd" @input="$store.characters.scheduleAutoSave()" :placeholder="field.cdPlaceholder || 'Ej: 5 turnos'" class="no-multiline form-input w-full text-xs" />
              </div>
              <div>
                <span class="text-[10px] font-mono uppercase block mb-1" style="color: var(--wiki-text-muted);">Coste</span>
                <input type="text" x-model="field.cost" @input="$store.characters.scheduleAutoSave()" :placeholder="field.costPlaceholder || 'Ej: 20 MP'" class="no-multiline form-input w-full text-xs" />
              </div>`
        }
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

    <!-- 23. PALETA CROMÁTICA (COLOR_PALETTE) -->
    <template x-if="field?.type === 'color_palette'">
      <div data-studio-color-palette="true"
        class="p-3 rounded-xl border space-y-2.5"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <template x-for="sw in (field.swatches || [])" :key="sw.id">
            <div class="flex items-center gap-2 p-2 rounded-lg border group/sw"
              style="background: rgba(255,255,255,0.025); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
              <label class="relative w-8 h-8 rounded-lg border border-white/25 shrink-0 cursor-pointer overflow-hidden shadow-sm"
                :style="\`background-color: \${sw.hex || '#C8AA6E'};\`"
                title="Elegir color">
                <input type="color" x-model="sw.hex"
                  @input="$store.characters.syncColorPaletteSummary(field); $store.characters.scheduleAutoSave()"
                  class="opacity-0 absolute inset-0 w-full h-full cursor-pointer" />
              </label>
              <div class="min-w-0 flex-1 space-y-0.5">
                <input type="text" x-model="sw.label"
                  @input="$store.characters.syncColorPaletteSummary(field); $store.characters.scheduleAutoSave()"
                  placeholder="Etiqueta (ej. Ojos, Aura...)"
                  class="no-multiline w-full bg-transparent border-none text-xs font-semibold focus:outline-none placeholder-white/30"
                  style="color: var(--wiki-text-main, #f1f5f9);" />
                <div class="flex items-center gap-1.5">
                  <input type="text" x-model="sw.hex" maxlength="7" spellcheck="false"
                    @input="$store.characters.syncColorPaletteSummary(field); $store.characters.scheduleAutoSave()"
                    class="no-multiline w-20 bg-transparent border-none text-[10.5px] font-mono uppercase focus:outline-none"
                    style="color: var(--wiki-text-muted, #94a3b8);" />
                  <button type="button" data-allow-when-locked="true" @click="$store.characters.copyStudioColorHex(sw.hex)"
                    class="text-[10px] opacity-55 hover:opacity-100 cursor-pointer"
                    title="Copiar código HEX">
                    <i data-lucide="copy" class="w-3 h-3"></i>
                  </button>
                </div>
              </div>
              <button type="button" x-show="(field.swatches || []).length > 1"
                @click="$store.characters.removeColorSwatch(field, sw.id)"
                class="p-1 rounded opacity-0 group-hover/sw:opacity-100 hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                title="Quitar color">
                <i data-lucide="x" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </template>
        </div>
        <button type="button" @click="$store.characters.addColorSwatch(field); ${inlineRootRefresh}"
          class="inline-flex items-center gap-1.5 text-xs opacity-75 hover:opacity-100 cursor-pointer transition-opacity"
          style="color: var(--wiki-text-muted);">
          <i data-lucide="plus" class="w-3.5 h-3.5" :style="\`color: \${${accentExpr}};\`"></i>
          <span>Añadir tono</span>
        </button>
      </div>
    </template>

    <!-- 24. VÍNCULO A FICHA DEL ARCHIVO (@PERSONAJE) -->
    <template x-if="field?.type === 'char_link'">
      <div data-studio-char-link="true"
        x-data="{ openPicker: false, q: '' }"
        class="p-3 rounded-xl border space-y-2.5"
        style="background: ${panelBg}; border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div x-show="(field.links || []).length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <template x-for="lnk in (field.links || [])" :key="lnk.id || lnk.charId">
            <div class="p-2 rounded-xl border flex items-center gap-2.5 group/clnk"
              style="background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <button type="button" data-allow-when-locked="true" @click="$store.characters.openStudioLinkedChar(lnk.charId)"
                class="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-white/15 bg-black/40 flex items-center justify-center text-xs font-bold cursor-pointer hover:scale-105 transition-transform"
                :style="\`color: \${${accentExpr}};\`"
                title="Ir a la ficha de este personaje">
                <template x-if="$store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.iconDataUrl || $store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.avatarDataUrl">
                  <img :src="$store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.iconDataUrl || $store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.avatarDataUrl"
                    alt="" class="w-full h-full object-cover" />
                </template>
                <template x-if="!($store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.iconDataUrl || $store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.avatarDataUrl)">
                  <span x-text="($store.characters.resolveStudioLinkedChar(lnk.charId)?.name || lnk.fallbackName || '?').slice(0, 1).toUpperCase()"></span>
                </template>
              </button>
              <div class="min-w-0 flex-1 space-y-0.5">
                <button type="button" data-allow-when-locked="true" @click="$store.characters.openStudioLinkedChar(lnk.charId)"
                  class="text-xs font-semibold truncate block text-left hover:underline cursor-pointer"
                  style="color: var(--wiki-text-main, #f1f5f9);"
                  x-text="$store.characters.resolveStudioLinkedChar(lnk.charId)?.basics?.fullName || $store.characters.resolveStudioLinkedChar(lnk.charId)?.name || lnk.fallbackName || 'Ficha eliminada'"></button>
                <input type="text" x-model="lnk.note"
                  @input="$store.characters.syncCharLinksSummary(field); $store.characters.scheduleAutoSave()"
                  placeholder="Vínculo o rol (ej. Rival, Mentor...)"
                  class="no-multiline w-full bg-transparent border-none text-[11px] focus:outline-none placeholder-white/30"
                  style="color: var(--wiki-text-muted, #94a3b8);" />
              </div>
              <button type="button" @click="$store.characters.removeStudioCharLink(field, lnk.charId)"
                class="p-1 rounded opacity-50 group-hover/clnk:opacity-100 hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                title="Quitar vínculo">
                <i data-lucide="x" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </template>
        </div>

        <div class="relative" @click.outside="openPicker = false">
          <button type="button" @click="openPicker = !openPicker; if (openPicker) { q = ''; $nextTick(() => $refs.clSearch?.focus()); }"
            class="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border cursor-pointer transition-colors hover:bg-white/[0.06]"
            style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); color: var(--wiki-text-main);">
            <i data-lucide="user-plus" class="w-3.5 h-3.5" :style="\`color: \${${accentExpr}};\`"></i>
            <span>Vincular personaje (@)</span>
          </button>

          <div x-show="openPicker" x-cloak
            class="mt-1.5 p-2 rounded-xl border shadow-2xl space-y-1.5 max-w-sm"
            style="background: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
            <input type="text" x-ref="clSearch" x-model="q" placeholder="Buscar ficha en tu archivo..."
              class="no-multiline form-input text-xs !py-1.5 w-full" />
            <div class="max-h-44 overflow-y-auto custom-scrollbar space-y-1">
              <template x-for="cand in $store.characters.getStudioCharLinkCandidates(field, q)" :key="cand.id">
                <button type="button"
                  @click="$store.characters.addStudioCharLink(field, cand.id); openPicker = false; q = '';"
                  class="w-full px-2 py-1.5 rounded-lg flex items-center gap-2 text-left hover:bg-white/[0.07] cursor-pointer">
                  <span class="w-6 h-6 rounded-md overflow-hidden shrink-0 bg-black/40 border border-white/10 flex items-center justify-center text-[10px] font-bold"
                    :style="\`color: \${${accentExpr}};\`">
                    <template x-if="cand.basics?.iconDataUrl || cand.basics?.avatarDataUrl">
                      <img :src="cand.basics?.iconDataUrl || cand.basics?.avatarDataUrl" alt="" class="w-full h-full object-cover" />
                    </template>
                    <template x-if="!(cand.basics?.iconDataUrl || cand.basics?.avatarDataUrl)">
                      <span x-text="(cand.basics?.fullName || cand.name || '?').slice(0, 1).toUpperCase()"></span>
                    </template>
                  </span>
                  <span class="text-xs font-medium truncate" style="color: var(--wiki-text-main);"
                    x-text="cand.basics?.fullName || cand.name || 'Sin nombre'"></span>
                </button>
              </template>
              <div x-show="$store.characters.getStudioCharLinkCandidates(field, q).length === 0"
                class="py-3 text-center text-[11px] opacity-65" style="color: var(--wiki-text-muted);">
                No hay otras fichas disponibles para vincular.
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 25. GALERÍA MULTI-IMAGEN (GALLERY) -->
    <template x-if="field?.type === 'gallery'">
      <div data-studio-gallery="true"
        x-data="{ draggingGal: false }"
        @dragover.prevent="if (${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}) draggingGal = true"
        @dragleave.prevent="if (!$el.contains($event.relatedTarget)) draggingGal = false"
        @drop.prevent="draggingGal = false; if (${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}) $store.characters.addStudioGalleryFiles($event, field)"
        class="p-3 rounded-xl border space-y-3 transition-colors"
        :style="{ background: '${panelBg}', borderColor: draggingGal ? ${accentExpr} : 'var(--wiki-border, rgba(255,255,255,0.1))' }">

        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-[11px] font-mono opacity-75" style="color: var(--wiki-text-muted);"
            x-text="((field.items || []).length === 0) ? 'Sin imágenes aún' : ((field.items || []).length === 1 ? '1 imagen' : (field.items || []).length + ' imágenes')"></span>
          <div class="flex items-center gap-2 flex-wrap">
            ${
              isStudio
                ? `<div class="inline-flex items-center gap-0.5 text-[10px] font-mono">
                    <template x-for="cols in [2, 3, 4]" :key="cols">
                      <button type="button" @click="field.columns = cols; $store.characters.scheduleAutoSave()"
                        class="px-1.5 py-0.5 rounded-md cursor-pointer transition-colors hover:bg-white/[0.07]"
                        :style="(field.columns || 3) === cols ? { background: 'color-mix(in srgb, ' + ${accentExpr} + ' 18%, transparent)', color: ${accentExpr}, fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }"
                        x-text="cols + ' col'"></button>
                    </template>
                  </div>
                  <button type="button"
                    data-media-lock-toggle="gallery"
                    @click="$store.characters.toggleStudioFieldLocked(field)"
                    class="inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded-md transition-colors cursor-pointer hover:bg-white/[0.07]"
                    :style="$store.characters.isStudioFieldLocked(field)
                      ? { background: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', fontWeight: '600' }
                      : { color: 'var(--wiki-text-muted)' }"
                    :title="$store.characters.isStudioFieldLocked(field) ? 'Protegida: estas imágenes/GIFs viajarán fijas al exportar y no podrán editarse en la ficha' : 'Editable: quien reciba la sección podrá modificar esta galería'">
                    <span class="inline-flex items-center"
                      x-effect="(() => { const lk = $store.characters.isStudioFieldLocked(field); $el.innerHTML = '<i data-lucide=&quot;' + (lk ? 'lock' : 'unlock') + '&quot; class=&quot;w-3 h-3&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <span x-text="$store.characters.isStudioFieldLocked(field) ? 'Protegida' : 'Editable'"></span>
                  </button>`
                : ''
            }
            <label x-show="${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}"
              class="wiki-flat-btn is-primary !py-1 !px-2 cursor-pointer">
              <i data-lucide="image-plus" class="w-3.5 h-3.5"></i>
              <span>Añadir imágenes</span>
              <input type="file" accept="image/*,image/gif" multiple class="hidden"
                @change="$store.characters.addStudioGalleryFiles($event, field)" />
            </label>
          </div>
        </div>

        <div x-show="(field.items || []).length > 0"
          class="grid gap-2.5"
          :class="(field.columns || 3) === 2 ? 'grid-cols-1 sm:grid-cols-2' : ((field.columns || 3) === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3')">
          <template x-for="(imgItem, gIdx) in (field.items || [])" :key="imgItem.id || gIdx">
            <div class="group/gal rounded-xl border overflow-hidden flex flex-col"
              style="background: rgba(0,0,0,0.28); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <div data-allow-when-locked="true"
                class="relative aspect-[4/3] overflow-hidden cursor-pointer bg-black/40"
                @click="$store.app.openLightbox(imgItem.dataUrl)">
                <img :src="imgItem.dataUrl" :alt="imgItem.caption || 'Imagen'"
                  class="w-full h-full object-cover transition-transform duration-200 group-hover/gal:scale-105" />
                <div x-show="${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}"
                  class="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover/gal:opacity-100 transition-opacity" @click.stop>
                  <button type="button" x-show="gIdx > 0" @click="$store.characters.moveStudioGalleryItem(field, imgItem.id, -1)"
                    class="w-6 h-6 rounded-md bg-black/75 text-white hover:bg-black flex items-center justify-center cursor-pointer" title="Mover izquierda">
                    <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" x-show="gIdx < (field.items || []).length - 1" @click="$store.characters.moveStudioGalleryItem(field, imgItem.id, 1)"
                    class="w-6 h-6 rounded-md bg-black/75 text-white hover:bg-black flex items-center justify-center cursor-pointer" title="Mover derecha">
                    <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" @click="$store.characters.removeStudioGalleryItem(field, imgItem.id)"
                    class="w-6 h-6 rounded-md bg-rose-600/85 text-white hover:bg-rose-500 flex items-center justify-center cursor-pointer" title="Eliminar imagen">
                    <i data-lucide="trash-2" class="w-3 h-3"></i>
                  </button>
                </div>
              </div>
              <template x-if="${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'}">
                <input type="text" x-model="imgItem.caption"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Pie de foto (opcional)..."
                  class="no-multiline w-full px-2.5 py-1.5 bg-transparent border-t text-[11px] focus:outline-none placeholder-white/30"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); color: var(--wiki-text-muted);" />
              </template>
              <template x-if="${isStudio ? 'false' : '$store.characters.isStudioFieldLocked(field)'}">
                <div x-show="(imgItem.caption || '').trim().length > 0"
                  class="px-2.5 py-1.5 border-t text-[11px] truncate"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); color: var(--wiki-text-muted);"
                  x-text="imgItem.caption"></div>
              </template>
            </div>
          </template>
        </div>

        <label x-show="(field.items || []).length === 0 && (${isStudio ? 'true' : '!$store.characters.isStudioFieldLocked(field)'})"
          class="py-6 px-4 rounded-lg border border-dashed flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer hover:bg-white/[0.03] transition-colors"
          style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); color: var(--wiki-text-muted);">
          <i data-lucide="images" class="w-6 h-6 opacity-65"></i>
          <span class="text-xs font-medium">Arrastra varias imágenes o GIFs aquí, o haz clic para subir</span>
          <input type="file" accept="image/*,image/gif" multiple class="hidden"
            @change="$store.characters.addStudioGalleryFiles($event, field)" />
        </label>
        <div x-show="(field.items || []).length === 0 && (${isStudio ? 'false' : '$store.characters.isStudioFieldLocked(field)'})"
          class="py-4 px-3 text-center text-xs opacity-60 italic" style="color: var(--wiki-text-muted);">
          Galería protegida sin imágenes.
        </div>
      </div>
    </template>

    ${
      !insideCollection
        ? `<!-- 26. COLECCIÓN / TARJETAS REPETIBLES MODULARES (ESTILO HABILIDADES / ARSENAL 100% PERSONALIZABLE) -->
    <template x-if="field?.type === 'collection'">
      <div data-studio-collection="true"
        x-data="{ colSearch: '', colTag: 'all', colParent: field, tfWidthMenu: null }"
        x-effect="colParent = field"
        class="space-y-3.5">

        ${
          isStudio
            ? `<!-- Barra de configuración de colección (solo Estudio) -->
              <div data-collection-schema-bar="true"
                class="p-2.5 rounded-xl border flex items-center justify-between gap-2 flex-wrap text-[11px]"
                style="background: rgba(255,255,255,0.025); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                <div class="flex items-center gap-2 flex-wrap">
                  <button type="button"
                    data-collection-color-btn="true"
                    @click.stop="openStudioColorPicker($el, { channelKey: 'col_' + field.id, label: 'Color de Tarjetas', defaultColor: '#C8AA6E', getHex: () => field.cardColor || '', setHex: (c) => $store.characters.setCollectionCardColor(field, c) })"
                    data-protect-circle data-protect-radius
                    class="w-5 h-5 rounded-full border border-white/30 hover:border-white cursor-pointer shrink-0"
                    :style="\`background: \${field.cardColor || ${accentExpr}};\`"
                    title="Color de acento predeterminado de las tarjetas"></button>

                  <div class="flex items-center gap-1">
                    <span class="text-[10px] font-mono opacity-65" style="color: var(--wiki-text-muted);">Cada tarjeta es:</span>
                    <input type="text" x-model="field.itemNoun" @input="$store.characters.scheduleAutoSave()"
                      placeholder="entrada"
                      title="Nombre singular (ej. habilidad, arma, hechizo, vínculo)"
                      class="no-multiline w-24 px-2 py-0.5 rounded bg-black/35 border border-white/10 text-[11px] font-mono focus:outline-none"
                      style="color: var(--wiki-text-main);" />
                  </div>

                  <div class="inline-flex items-center rounded-md border p-0.5 text-[10px] font-mono"
                    style="background: rgba(0,0,0,0.3); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                    <button type="button" @click="field.layoutCols = 1; $store.characters.scheduleAutoSave()"
                      class="px-1.5 py-0.5 rounded cursor-pointer"
                      :style="(field.layoutCols || 1) === 1 ? \`background: \${field.cardColor || ${accentExpr}}; color: #111; font-weight: 700;\` : 'color: var(--wiki-text-muted);'">1 col</button>
                    <button type="button" @click="field.layoutCols = 2; $store.characters.scheduleAutoSave()"
                      class="px-1.5 py-0.5 rounded cursor-pointer"
                      :style="(field.layoutCols || 1) === 2 ? \`background: \${field.cardColor || ${accentExpr}}; color: #111; font-weight: 700;\` : 'color: var(--wiki-text-muted);'">2 col</button>
                  </div>
                </div>

                <button type="button"
                  data-collection-add-field-btn="true"
                  @click.stop="openSidebarForColumn(field.id, 'template', null)"
                  class="wiki-flat-btn is-primary !py-1 !px-2 text-[11px] shrink-0">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                  <span>Añadir campo a tarjeta</span>
                </button>
              </div>

              <!-- MOLDE VISUAL DE TARJETA (ESTILO HABILIDADES / ARSENAL CON GRILLA REAL DE 12 COLUMNAS) -->
              <div data-collection-template-card="true"
                @dragover.prevent.stop="handleColPaneDragOver(field.id, 'template', $event, $el)"
                @dragleave="if (!$el.contains($event.relatedTarget) && dragOverCol?.colBlockId === field.id && dragOverCol?.colIdx === 'template') dragOverCol = null;"
                @drop.prevent.stop="handleColDrop(field.id, 'template')"
                class="rounded-2xl border border-l-[3.5px] p-4 sm:p-5 space-y-4 transition-colors"
                :style="\`background: color-mix(in srgb, \${field.cardColor || ${accentExpr}} 4%, rgba(0,0,0,0.24)); border-color: \${(dragOverCol?.colBlockId === field.id && dragOverCol?.colIdx === 'template') ? (field.cardColor || ${accentExpr}) : 'var(--wiki-border, rgba(255,255,255,0.12))'}; border-left-color: \${field.cardColor || ${accentExpr}};\`">

                <!-- Cabecera del Molde (Título editable como placeholder + insignia de molde) -->
                <div class="flex items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <div class="flex items-center gap-2.5 flex-1 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" data-protect-circle data-protect-radius
                      :style="\`background: \${field.cardColor || ${accentExpr}};\`"></span>
                    <input type="text"
                      :value="$store.characters.getCollectionPlaceholder(field, 'title', '')"
                      data-studio-placeholder-input="collection_title"
                      @input="$store.characters.setCollectionPlaceholder(field, 'title', $event.target.value)"
                      :placeholder="'Nombre de ' + (field.itemNoun || 'entrada') + '...'"
                      title="Placeholder del título de cada tarjeta en la ficha"
                      class="no-multiline flex-1 min-w-0 bg-transparent border-none text-sm sm:text-base font-bold focus:outline-none placeholder-white/30"
                      style="color: var(--wiki-text-muted, #94a3b8); font-family: var(--font-wiki-heading, inherit);" />
                  </div>
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] opacity-75 shrink-0"
                    style="color: var(--wiki-text-muted);">Molde de tarjeta</span>
                </div>

                <!-- Grilla Bento real de 12 columnas de campos del molde -->
                <div x-show="$store.characters.ensureCollectionTemplateFields(field).length > 0"
                  class="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-4">
                  <template x-for="(field, cFieldIdx) in $store.characters.ensureCollectionTemplateFields(colParent)" :key="field?.id || cFieldIdx">
                    <div class="group/cblock relative rounded-xl p-2 -m-2 transition-colors hover:bg-white/[0.02]"
                      :class="${renderWidthSpanClassExpr('field')}">
                      <div class="flex flex-wrap items-center justify-between gap-1 mb-1.5"
                        x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type)">
                        <input type="text"
                          x-model="field.label"
                          :data-studio-focus="field.id"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="Nombre del campo..."
                          class="no-multiline flex-1 min-w-[72px] bg-transparent border-none text-xs font-semibold tracking-wide focus:outline-none placeholder-white/25"
                          style="color: var(--wiki-text-main, #f1f5f9);" />

                        <div class="flex items-center gap-0.5 ml-auto opacity-0 group-hover/cblock:opacity-100 group-focus-within/cblock:opacity-100 transition-opacity"
                          :class="tfWidthMenu === cFieldIdx ? '!opacity-100' : ''">
                          <div x-show="!['matrix', 'divider'].includes(field.type)" class="relative" @click.stop>
                            <button type="button"
                              data-collection-tf-width-btn="true"
                              @click="tfWidthMenu = (tfWidthMenu === cFieldIdx ? null : cFieldIdx)"
                              class="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold hover:bg-white/10 cursor-pointer"
                              style="color: var(--wiki-text-muted);"
                              title="Cambiar proporción dentro de la tarjeta"
                              x-text="$store.characters.getStudioWidthLabel(field.width)"></button>
                            <div x-show="tfWidthMenu === cFieldIdx" x-cloak @click.outside="tfWidthMenu = null"
                              class="absolute right-0 mt-1 w-32 p-1 rounded-xl border shadow-2xl z-50 space-y-0.5"
                              style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
                              <template x-for="opt in $store.characters.getStudioWidthOptions()" :key="opt.id">
                                <button type="button"
                                  @click="$store.characters.setCollectionTemplateFieldWidth(colParent, cFieldIdx, opt.id); tfWidthMenu = null;"
                                  class="w-full px-2 py-1 rounded-lg flex items-center justify-between gap-2 text-[10.5px] font-mono cursor-pointer hover:bg-white/[0.07]"
                                  :style="(field.width || 'full') === opt.id ? \`color: \${colParent.cardColor || ${accentExpr}}; font-weight: 700;\` : 'color: var(--wiki-text-muted);'">
                                  <span x-text="opt.label"></span>
                                </button>
                              </template>
                            </div>
                          </div>
                          <button type="button" x-show="cFieldIdx > 0"
                            @click="$store.characters.moveCollectionTemplateField(colParent, cFieldIdx, -1)"
                            class="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer" title="Mover antes">
                            <i data-lucide="chevron-left" class="w-3 h-3"></i>
                          </button>
                          <button type="button" x-show="cFieldIdx < (colParent.templateFields || []).length - 1"
                            @click="$store.characters.moveCollectionTemplateField(colParent, cFieldIdx, 1)"
                            class="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer" title="Mover después">
                            <i data-lucide="chevron-right" class="w-3 h-3"></i>
                          </button>
                          <button type="button"
                            @click="$store.characters.duplicateCollectionTemplateField(colParent, cFieldIdx)"
                            class="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer" title="Duplicar campo">
                            <i data-lucide="copy" class="w-3 h-3"></i>
                          </button>
                          <button type="button"
                            @click="$store.characters.removeCollectionTemplateField(colParent, cFieldIdx)"
                            class="p-0.5 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer" title="Quitar campo">
                            <i data-lucide="trash-2" class="w-3 h-3"></i>
                          </button>
                        </div>
                      </div>

                      <div>
                        ${renderStudioBlockTemplates('studio', tabExpr, imgDragVar, { nested: true, insideCollection: true })}
                      </div>
                    </div>
                  </template>
                </div>

                <!-- Pie del molde para arrastrar o sumar más bloques -->
                <div class="pt-2 border-t flex items-center justify-between gap-2 flex-wrap" style="border-color: var(--wiki-border, rgba(255,255,255,0.07));">
                  <span class="text-[11px] opacity-60" style="color: var(--wiki-text-muted);">
                    Arrastra cualquier bloque aquí o pulsa «Añadir campo» para diseñar tu tarjeta ideal.
                  </span>
                  <button type="button"
                    @click.stop="openSidebarForColumn(field.id, 'template', (field.templateFields || []).length - 1)"
                    class="wiki-flat-btn !py-1 !px-2 text-[11px]">
                    <i data-lucide="plus" class="w-3 h-3" :style="\`color: \${field.cardColor || ${accentExpr}};\`"></i>
                    <span>Añadir campo</span>
                  </button>
                </div>
              </div>`
            : `<!-- VISTA FICHA B: BARRA DE BÚSQUEDA, FILTROS Y + AÑADIR (ESTILO HABILIDADES / ARSENAL) -->
              <div class="flex items-center justify-between gap-2.5 flex-wrap">
                <div class="flex items-center gap-2 flex-wrap flex-1 min-w-0">
                  <div x-show="(field.items || []).length > 1" class="relative w-48 max-w-full">
                    <i data-lucide="search" class="w-3.5 h-3.5 opacity-55 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style="color: var(--wiki-text-muted);"></i>
                    <input type="text" data-allow-when-locked="true" x-model="colSearch" :placeholder="'Buscar ' + (field.itemNoun || 'entrada') + '...'"
                      style="padding-left: 1.85rem !important;"
                      class="no-multiline form-input text-xs !py-1.5 !pr-2 w-full" />
                  </div>

                  <div x-show="$store.characters.getCollectionTagFilters(field).length > 0" class="flex items-center gap-1 flex-wrap">
                    <button type="button" data-allow-when-locked="true" @click="colTag = 'all'"
                      class="px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer transition-colors"
                      :style="colTag === 'all'
                        ? \`background: color-mix(in srgb, \${field.cardColor || ${accentExpr}} 18%, transparent); border-color: \${field.cardColor || ${accentExpr}}; color: var(--wiki-text-main);\`
                        : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted);'">
                      Todas
                    </button>
                    <template x-for="tf in $store.characters.getCollectionTagFilters(field)" :key="tf.tag">
                      <button type="button" data-allow-when-locked="true" @click="colTag = (colTag === tf.tag ? 'all' : tf.tag)"
                        class="px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer transition-colors"
                        :style="colTag === tf.tag
                          ? \`background: color-mix(in srgb, \${field.cardColor || ${accentExpr}} 18%, transparent); border-color: \${field.cardColor || ${accentExpr}}; color: var(--wiki-text-main);\`
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted);'"
                        x-text="tf.tag + ' (' + tf.count + ')'"></button>
                    </template>
                  </div>
                </div>

                <div class="flex items-center gap-1 shrink-0">
                  <button type="button" data-allow-when-locked="true" x-show="(field.items || []).length > 1"
                    @click="$store.characters.setAllCollectionItemsCollapsed(field, !(field.items || []).every(i => i.collapsed))"
                    class="wiki-flat-btn !py-1 !px-2 text-[11px]"
                    :title="(field.items || []).every(i => i.collapsed) ? 'Expandir todas' : 'Colapsar todas'">
                    <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button"
                    x-show="!$store.characters.isStudioFieldLocked(field)"
                    data-collection-add-btn="true"
                    @click="$store.characters.addCollectionItem(field); colTag = 'all'; colSearch = ''; ${inlineRootRefresh}"
                    class="wiki-flat-btn is-primary !py-1 !px-2.5">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span x-text="'Añadir ' + (field.itemNoun || 'entrada')"></span>
                  </button>
                </div>
              </div>

              <!-- CUADRÍCULA DE TARJETAS REPETIBLES (ESTILO NATIVO HABILIDADES / ARSENAL) -->
              <div x-show="$store.characters.getFilteredCollectionItems(field, colSearch, colTag).length > 0"
                class="grid grid-cols-1 gap-4"
                :class="(field.layoutCols || 1) === 2 ? 'lg:grid-cols-2' : ''">
                <template x-for="(item, itIdx) in $store.characters.getFilteredCollectionItems(field, colSearch, colTag)" :key="item.id || itIdx">
                  <article data-collection-item-card="true"
                    class="group/colit rounded-2xl border border-l-[3.5px] p-4 sm:p-5 space-y-4 transition-all"
                    :style="\`background: color-mix(in srgb, \${item.color || field.cardColor || ${accentExpr}} 4%, rgba(0,0,0,0.26)); border-color: var(--wiki-border, rgba(255,255,255,0.11)); border-left-color: \${item.color || field.cardColor || ${accentExpr}};\`">

                    <!-- Cabecera estilo Skills / Arsenal (miniatura o punto, título, badges vivos y acciones) -->
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex items-start gap-3 flex-1 min-w-0">
                        <template x-if="$store.characters.getCollectionItemThumb(item)">
                          <button type="button" @click="$store.app.openLightbox($store.characters.getCollectionItemThumb(item))"
                            class="w-11 h-11 rounded-xl overflow-hidden border border-white/15 shrink-0 cursor-pointer bg-black/40">
                            <img :src="$store.characters.getCollectionItemThumb(item)" alt="" class="w-full h-full object-cover" />
                          </button>
                        </template>
                        <template x-if="!$store.characters.getCollectionItemThumb(item)">
                          <span class="w-2.5 h-2.5 rounded-full mt-2 shrink-0" data-protect-circle data-protect-radius
                            :style="\`background: \${item.color || field.cardColor || ${accentExpr}};\`"></span>
                        </template>

                        <div class="min-w-0 flex-1 space-y-1">
                          <div class="flex items-center gap-2 flex-wrap">
                            <input type="text" x-model="item.title"
                              @input="$store.characters.syncCollectionSummary(field); $store.characters.scheduleAutoSave()"
                              :placeholder="$store.characters.getCollectionPlaceholder(field, 'title', 'Nombre de ' + (field.itemNoun || 'entrada') + '...')"
                              class="no-multiline flex-1 min-w-[140px] bg-transparent border-none text-sm sm:text-base font-bold focus:outline-none placeholder-white/30"
                              style="color: var(--wiki-text-main, #f1f5f9); font-family: var(--font-wiki-heading, inherit);" />

                            <!-- Badges vivos auto-extraídos de los campos de la tarjeta -->
                            <template x-for="(bdg, bIdx) in $store.characters.getCollectionItemBadges(item)" :key="bIdx">
                              <span class="inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-semibold border shrink-0"
                                :style="\`background: color-mix(in srgb, \${bdg.color || item.color || field.cardColor || ${accentExpr}} 14%, transparent); border-color: color-mix(in srgb, \${bdg.color || item.color || field.cardColor || ${accentExpr}} 42%, transparent); color: \${bdg.color || item.color || field.cardColor || ${accentExpr}};\`"
                                x-text="bdg.label"></span>
                            </template>
                          </div>

                          <!-- Resumen corto al estar colapsada -->
                          <p x-show="item.collapsed && $store.characters.getCollectionItemSummary(item)"
                            class="text-xs truncate italic m-0 opacity-75"
                            style="color: var(--wiki-text-muted);"
                            x-text="$store.characters.getCollectionItemSummary(item)"></p>
                        </div>
                      </div>

                      <!-- Controles discretos de la tarjeta -->
                      <div class="flex items-center gap-1 shrink-0">
                        <label class="relative w-4 h-4 rounded-full border border-white/25 cursor-pointer shrink-0 overflow-hidden opacity-60 hover:opacity-100 transition-opacity"
                          data-protect-circle data-protect-radius
                          :style="\`background: \${item.color || field.cardColor || ${accentExpr}};\`"
                          title="Color de acento de esta tarjeta">
                          <input type="color" :value="item.color || field.cardColor || '#C8AA6E'"
                            @input="$store.characters.setCollectionItemColor(item, $event.target.value)"
                            class="opacity-0 absolute inset-0 w-full h-full cursor-pointer" />
                        </label>
                        <button type="button" @click="$store.characters.moveCollectionItem(field, item.id, -1)"
                          class="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer" title="Subir">
                          <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" @click="$store.characters.moveCollectionItem(field, item.id, 1)"
                          class="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer" title="Bajar">
                          <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" @click="$store.characters.duplicateCollectionItem(field, item.id)"
                          class="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer" title="Duplicar">
                          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" @click="$store.characters.removeCollectionItem(field, item.id)"
                          class="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer" title="Eliminar">
                          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" @click="$store.characters.toggleCollectionItemCollapsed(field, item.id)"
                          class="p-1 rounded hover:bg-white/10 cursor-pointer"
                          :style="\`color: \${item.color || field.cardColor || ${accentExpr}};\`"
                          :title="item.collapsed ? 'Expandir tarjeta' : 'Colapsar tarjeta'">
                          <i data-lucide="chevron-right" class="w-4 h-4 transition-transform duration-150"
                            :class="item.collapsed ? '' : 'rotate-90'"></i>
                        </button>
                      </div>
                    </div>

                    <!-- Cuerpo expandido: GRILLA REAL 12 COLUMNAS CON LOS CAMPOS PERSONALIZADOS DE LA TARJETA -->
                    <div x-show="!item.collapsed" class="pt-3.5 border-t space-y-4" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                      <!-- A) Tarjeta modular moderna (item.fields[]) -->
                      <template x-if="Array.isArray(item.fields) && item.fields.length > 0">
                        <div class="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-4">
                          <template x-for="(field, cFieldIdx) in item.fields" :key="field?.id || cFieldIdx">
                            <div class="space-y-1.5"
                              :class="${renderWidthSpanClassExpr('field')}"
                              @input="$store.characters.syncCollectionSummary(colParent)">
                              <label x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar'].includes(field?.type) && field?.label"
                                class="block text-xs font-semibold tracking-wide"
                                style="color: var(--wiki-text-main, #f1f5f9);"
                                x-text="field?.label"></label>
                              ${renderStudioBlockTemplates('sheet', tabExpr, imgDragVar, { nested: true, insideCollection: true })}
                            </div>
                          </template>
                        </div>
                      </template>

                      <!-- B) Retrocompatibilidad con tarjetas legadas (sin item.fields) -->
                      <template x-if="!Array.isArray(item.fields) || item.fields.length === 0">
                        <div class="space-y-2.5">
                          <div class="flex items-center gap-2 flex-wrap">
                            <input type="text" x-model="item.tag" @input="$store.characters.syncCollectionSummary(field); $store.characters.scheduleAutoSave()"
                              placeholder="Tipo / Etiqueta..." class="no-multiline form-input text-xs w-32" />
                            <input type="text" x-model="item.subtitle" @input="$store.characters.syncCollectionSummary(field); $store.characters.scheduleAutoSave()"
                              placeholder="Subtítulo..." class="no-multiline form-input text-xs flex-1 min-w-[120px]" />
                          </div>
                          <textarea x-model="item.description" @input="$store.characters.syncCollectionSummary(field); $store.characters.scheduleAutoSave()"
                            rows="2" placeholder="Descripción..." class="form-textarea text-xs leading-relaxed w-full"></textarea>
                        </div>
                      </template>
                    </div>
                  </article>
                </template>
              </div>

              <!-- Estado vacío -->
              <div x-show="(field.items || []).length === 0"
                class="py-8 px-4 rounded-2xl border border-dashed text-center text-xs space-y-2.5"
                style="border-color: var(--wiki-border, rgba(255,255,255,0.14)); color: var(--wiki-text-muted); background: rgba(0,0,0,0.16);">
                <div x-text="'Aún no has añadido ninguna ' + (field.itemNoun || 'entrada') + '.'"></div>
                <button type="button" @click="$store.characters.addCollectionItem(field); ${inlineRootRefresh}"
                  class="wiki-flat-btn is-primary">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                  <span x-text="'Añadir primera ' + (field.itemNoun || 'entrada')"></span>
                </button>
              </div>`
        }
      </div>
    </template>`
        : ''
    }
  `;
}
