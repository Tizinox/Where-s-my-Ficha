/**
 * @file src/ui/modals/modalReuseCustomTab.ts
 * Modal para reutilizar secciones personalizadas:
 * - Clonar a una o varias fichas clásicas (Ficha B) o duplicar en la ficha actual
 * - Guardar la sección como Plantilla Personal reutilizable en cualquier ficha
 */

export function renderModalReuseCustomTab(): string {
  return `<!-- ==============================================================
     MODAL: Reutilizar Sección (Clonar a otras fichas / Guardar plantilla)
     ============================================================== -->
<div id="modal-reuse-custom-tab" x-data class="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6"
  x-show="$store.characters.sectionReuseModalOpen" x-cloak
  @keydown.escape.window="if ($store.characters.sectionReuseModalOpen) $store.characters.closeSectionReuseModal()"
  role="dialog" aria-modal="true" aria-labelledby="reuse-custom-tab-title">

  <!-- Backdrop -->
  <div class="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
    x-show="$store.characters.sectionReuseModalOpen"
    x-transition:enter="ease-out duration-200"
    x-transition:enter-start="opacity-0"
    x-transition:enter-end="opacity-100"
    x-transition:leave="ease-in duration-150"
    x-transition:leave-start="opacity-100"
    x-transition:leave-end="opacity-0"
    @click="$store.characters.closeSectionReuseModal()"></div>

  <!-- Contenedor -->
  <template x-if="$store.characters.sectionReuseModalOpen && $store.characters.getSectionReuseSourceTab()">
    <div data-protect-contrast="true"
      x-data="{ get sourceTab() { return $store.characters.getSectionReuseSourceTab(); } }"
      x-init="$nextTick(() => window.lucide?.createIcons?.({ root: $el }))"
      class="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl p-5 sm:p-6 space-y-4 custom-scrollbar"
      style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14));"
      x-transition:enter="ease-out duration-200"
      x-transition:enter-start="opacity-0 scale-95 translate-y-3"
      x-transition:enter-end="opacity-100 scale-100 translate-y-0"
      x-transition:leave="ease-in duration-150"
      x-transition:leave-start="opacity-100 scale-100 translate-y-0"
      x-transition:leave-end="opacity-0 scale-95 translate-y-3">

      <!-- Cabecera -->
      <div class="flex items-center justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-8 h-8 flex items-center justify-center shrink-0 overflow-hidden"
            :style="\`color: \${sourceTab.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`">
            <template x-if="sourceTab.customIconUrl">
              <img :src="sourceTab.customIconUrl" alt="" class="w-full h-full object-contain" />
            </template>
            <template x-if="!sourceTab.customIconUrl">
              <span class="w-5 h-5 flex items-center justify-center"
                x-effect="(() => { const ic = sourceTab?.icon || 'layers'; $el.innerHTML = '<i data-lucide=&quot;' + ic + '&quot; class=&quot;w-5 h-5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
            </template>
          </div>
          <div class="min-w-0">
            <h3 id="reuse-custom-tab-title" class="text-base font-bold truncate m-0" style="color: var(--wiki-text-main, #f1f5f9);">
              Reutilizar «<span x-text="sourceTab.label || 'Sección'"></span>»
            </h3>
            <p class="text-[11.5px] m-0 mt-0.5 truncate" style="color: var(--wiki-text-muted, #94a3b8);">
              <span x-text="$store.characters.getSectionReuseBlockCount(sourceTab)"></span>
              <span x-text="$store.characters.getSectionReuseBlockCount(sourceTab) === 1 ? ' bloque' : ' bloques'"></span>
              <span> · Columnas, acordeones y tarjetas incluidos</span>
            </p>
          </div>
        </div>

        <button type="button" @click="$store.characters.closeSectionReuseModal()"
          class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          aria-label="Cerrar">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>

      <!-- Pestañas de modo: Clonar a fichas vs Guardar como plantilla -->
      <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl border"
        style="background: rgba(0,0,0,0.28); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
        <button type="button"
          data-reuse-mode="clone"
          @click="$store.characters.sectionReuseMode = 'clone'; $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
          class="py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          :style="$store.characters.sectionReuseMode === 'clone'
            ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 18%, transparent); color: var(--wiki-accent, #C8AA6E); border: 1px solid color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent);'
            : 'color: var(--wiki-text-muted, #94a3b8); border: 1px solid transparent;'">
          <i data-lucide="copy-plus" class="w-3.5 h-3.5 shrink-0"></i>
          <span>Clonar a fichas</span>
        </button>
        <button type="button"
          data-reuse-mode="template"
          @click="$store.characters.sectionReuseMode = 'template'; $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
          class="py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          :style="$store.characters.sectionReuseMode === 'template'
            ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 18%, transparent); color: var(--wiki-accent, #C8AA6E); border: 1px solid color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent);'
            : 'color: var(--wiki-text-muted, #94a3b8); border: 1px solid transparent;'">
          <i data-lucide="bookmark-plus" class="w-3.5 h-3.5 shrink-0"></i>
          <span>Guardar plantilla</span>
        </button>
      </div>

      <!-- Selector compartido: Solo estructura vs Con contenido actual -->
      <div class="grid grid-cols-2 gap-2">
        <button type="button"
          data-reuse-values="structure"
          @click="$store.characters.sectionReuseIncludeValues = false"
          class="p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-0.5"
          :style="!$store.characters.sectionReuseIncludeValues
            ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, transparent); border-color: var(--wiki-accent, #C8AA6E);'
            : 'background: rgba(255,255,255,0.025); border-color: var(--wiki-border, rgba(255,255,255,0.1));'">
          <div class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">Solo estructura</div>
          <div class="text-[10.5px] leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">Conserva diseño, títulos y opciones; campos vacíos.</div>
        </button>

        <button type="button"
          data-reuse-values="full"
          @click="$store.characters.sectionReuseIncludeValues = true"
          class="p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-0.5"
          :style="$store.characters.sectionReuseIncludeValues
            ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, transparent); border-color: var(--wiki-accent, #C8AA6E);'
            : 'background: rgba(255,255,255,0.025); border-color: var(--wiki-border, rgba(255,255,255,0.1));'">
          <div class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">Con datos actuales</div>
          <div class="text-[10.5px] leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">Incluye textos, valores e imágenes tal como están.</div>
        </button>
      </div>

      <!-- MODO A: CLONAR A OTRAS FICHAS / DUPLICAR EN ESTA MISMA FICHA -->
      <div x-show="$store.characters.sectionReuseMode === 'clone'" class="space-y-3.5">

        <!-- Acción rápida: duplicar en el personaje activo -->
        <button type="button"
          data-reuse-duplicate-current="true"
          @click="$store.characters.duplicateSectionInActiveCharacter()"
          class="w-full px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors hover:bg-white/[0.05] cursor-pointer"
          style="background: rgba(255,255,255,0.02); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
          <div class="flex items-center gap-2.5 min-w-0">
            <i data-lucide="copy" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
            <div class="min-w-0">
              <div class="text-xs font-semibold truncate" style="color: var(--wiki-text-main, #f1f5f9);">Duplicar en esta misma ficha</div>
              <div class="text-[10.5px] truncate" style="color: var(--wiki-text-muted, #94a3b8);"
                x-text="'Crea una copia independiente en ' + ($store.characters.active?.basics?.fullName || $store.characters.active?.name || 'esta ficha')"></div>
            </div>
          </div>
          <span class="text-[10.5px] font-mono shrink-0" style="color: var(--wiki-accent, #C8AA6E);">Duplicar →</span>
        </button>

        <!-- Lista multi-selección de otras fichas clásicas (Ficha B) -->
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <label class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
              Enviar a otras fichas (Ficha B)
            </label>
            <button type="button"
              x-show="$store.characters.getCloneableTargetCharacters($store.characters.sectionReuseSearch).length > 1"
              @click="$store.characters.selectAllCloneableCharacters()"
              class="text-[10.5px] font-mono cursor-pointer hover:underline"
              style="color: var(--wiki-accent, #C8AA6E);">
              Seleccionar todas
            </button>
          </div>

          <div x-show="$store.characters.getCloneableTargetCharacters('').length > 4"
            class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border"
            style="background: rgba(0,0,0,0.28); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
            <i data-lucide="search" class="w-3.5 h-3.5 opacity-55 shrink-0"></i>
            <input type="text" x-model="$store.characters.sectionReuseSearch"
              placeholder="Buscar personaje..."
              class="no-multiline flex-1 bg-transparent border-none text-xs focus:outline-none placeholder-white/35"
              style="color: var(--wiki-text-main, #f1f5f9);" />
          </div>

          <div class="max-h-52 overflow-y-auto custom-scrollbar space-y-1.5 pr-0.5">
            <template x-for="ch in $store.characters.getCloneableTargetCharacters($store.characters.sectionReuseSearch)" :key="ch.id">
              <button type="button"
                data-reuse-target-char="true"
                @click="$store.characters.toggleSectionReuseTargetChar(ch.id)"
                class="w-full px-2.5 py-2 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer"
                :style="($store.characters.sectionReuseSelectedCharIds || []).includes(ch.id)
                  ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent); border-color: var(--wiki-accent, #C8AA6E);'
                  : 'background: rgba(255,255,255,0.025); border-color: var(--wiki-border, rgba(255,255,255,0.09));'">
                <span class="w-7 h-7 rounded-lg overflow-hidden shrink-0 flex items-center justify-center border border-white/10 bg-black/40 text-xs font-bold"
                  style="color: var(--wiki-accent, #C8AA6E);">
                  <template x-if="ch.basics?.avatarDataUrl || ch.basics?.iconDataUrl">
                    <img :src="ch.basics?.iconDataUrl || ch.basics?.avatarDataUrl" alt="" class="w-full h-full object-cover" />
                  </template>
                  <template x-if="!(ch.basics?.avatarDataUrl || ch.basics?.iconDataUrl)">
                    <span x-text="(ch.basics?.fullName || ch.name || '?').slice(0, 1).toUpperCase()"></span>
                  </template>
                </span>
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-semibold truncate" style="color: var(--wiki-text-main, #f1f5f9);"
                    x-text="ch.basics?.fullName || ch.name || 'Sin nombre'"></div>
                  <div class="text-[10.5px] truncate opacity-70" style="color: var(--wiki-text-muted, #94a3b8);"
                    x-text="ch.basics?.role || ((ch.customTabs?.length || 0) + ' secciones propias')"></div>
                </div>
                <span class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
                  :style="($store.characters.sectionReuseSelectedCharIds || []).includes(ch.id)
                    ? 'background: var(--wiki-accent, #C8AA6E); border-color: var(--wiki-accent, #C8AA6E); color: #111;'
                    : 'border-color: rgba(255,255,255,0.22);'">
                  <svg x-show="($store.characters.sectionReuseSelectedCharIds || []).includes(ch.id)" class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              </button>
            </template>

            <div x-show="$store.characters.getCloneableTargetCharacters($store.characters.sectionReuseSearch).length === 0"
              class="py-6 px-4 rounded-xl border border-dashed text-center text-xs space-y-1"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.12)); color: var(--wiki-text-muted, #94a3b8);">
              <div x-text="$store.characters.sectionReuseSearch ? 'No se encontraron fichas con ese nombre.' : 'Todavía no hay otras fichas clásicas (Ficha B) en tu archivo.'"></div>
              <div class="text-[11px] opacity-75">Puedes guardarla en «Guardar plantilla» para usarla en futuros personajes.</div>
            </div>
          </div>
        </div>

        <!-- Pie del modo clonar -->
        <div class="flex items-center justify-end gap-2 pt-3 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
          <button type="button" @click="$store.characters.closeSectionReuseModal()" class="souls-btn text-xs">
            Cancelar
          </button>
          <button type="button"
            data-reuse-confirm-clone="true"
            @click="$store.characters.cloneSectionToCharacters()"
            :disabled="($store.characters.sectionReuseSelectedCharIds || []).length === 0"
            class="souls-btn souls-btn-primary text-xs disabled:opacity-40 disabled:pointer-events-none">
            <i data-lucide="copy-plus" class="w-3.5 h-3.5"></i>
            <span x-text="($store.characters.sectionReuseSelectedCharIds || []).length <= 1
              ? 'Clonar en ficha'
              : 'Clonar en ' + $store.characters.sectionReuseSelectedCharIds.length + ' fichas'"></span>
          </button>
        </div>
      </div>

      <!-- MODO B: GUARDAR COMO PLANTILLA PERSONAL REUTILIZABLE -->
      <div x-show="$store.characters.sectionReuseMode === 'template'" class="space-y-3.5">
        <form @submit.prevent="$store.characters.saveSectionAsTemplate()" class="space-y-3">
          <div class="space-y-1">
            <label class="block text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
              Nombre de la plantilla <span class="text-rose-400">*</span>
            </label>
            <input type="text"
              x-model="$store.characters.sectionReuseTemplateName"
              placeholder="Ej: Grimorio base, Ficha de Stand, Perfil de Mascota..."
              required
              class="souls-input w-full text-sm" />
          </div>

          <div class="space-y-1">
            <label class="block text-xs font-semibold" style="color: var(--wiki-text-muted, #94a3b8);">
              Nota breve <span class="font-normal opacity-70">(opcional)</span>
            </label>
            <input type="text"
              x-model="$store.characters.sectionReuseTemplateDesc"
              placeholder="Descripción corta para identificar esta plantilla..."
              class="souls-input w-full text-xs" />
          </div>

          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" @click="$store.characters.closeSectionReuseModal()" class="souls-btn text-xs">
              Cerrar
            </button>
            <button type="submit"
              data-reuse-confirm-template="true"
              class="souls-btn souls-btn-primary text-xs">
              <i data-lucide="bookmark-plus" class="w-3.5 h-3.5"></i>
              <span>Guardar plantilla</span>
            </button>
          </div>
        </form>

        <!-- Biblioteca de plantillas guardadas -->
        <div x-show="($store.characters.customSectionTemplates || []).length > 0"
          class="pt-3 border-t space-y-2" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
          <div class="flex items-center justify-between gap-2 text-[11px]" style="color: var(--wiki-text-muted, #94a3b8);">
            <span class="font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">Tus plantillas guardadas</span>
            <span class="opacity-75">Disponibles al crear cualquier sección nueva</span>
          </div>
          <div class="max-h-36 overflow-y-auto custom-scrollbar space-y-1.5">
            <template x-for="tpl in ($store.characters.customSectionTemplates || [])" :key="tpl.id">
              <div class="px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2"
                style="background: rgba(255,255,255,0.025); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-semibold truncate" style="color: var(--wiki-text-main, #f1f5f9);" x-text="tpl.name"></div>
                  <div class="text-[10.5px] truncate opacity-75" style="color: var(--wiki-text-muted, #94a3b8);"
                    x-text="(tpl.blockCount || 0) + ((tpl.blockCount || 0) === 1 ? ' bloque' : ' bloques') + (tpl.includeValues ? ' · con datos' : ' · solo estructura')"></div>
                </div>
                <button type="button"
                  @click="$store.characters.deleteCustomSectionTemplate(tpl.id)"
                  class="p-1 rounded-md hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                  title="Eliminar plantilla">
                  <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </template>
          </div>
        </div>
      </div>

    </div>
  </template>
</div>
`;
}
