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
              Compartir y Reutilizar «<span x-text="sourceTab.label || 'Sección'"></span>»
            </h3>
            <p class="text-[11.5px] m-0 mt-0.5 truncate" style="color: var(--wiki-text-muted, #94a3b8);">
              <span x-text="$store.characters.getSectionReuseBlockCount(sourceTab)"></span>
              <span x-text="$store.characters.getSectionReuseBlockCount(sourceTab) === 1 ? ' bloque' : ' bloques'"></span>
              <span> · Columnas, pestañas, íconos y candados incluidos</span>
            </p>
          </div>
        </div>

        <button type="button" @click="$store.characters.closeSectionReuseModal()"
          class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          aria-label="Cerrar">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>

      <!-- Pestañas de modo: Clonar a fichas vs Guardar plantilla vs Archivo portable .JSON (línea limpia sin cajas) -->
      <div class="grid grid-cols-3 gap-1 border-b"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <button type="button"
          data-reuse-mode="clone"
          @click="$store.characters.sectionReuseMode = 'clone'; $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
          class="py-2.5 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 -mb-[1px] transition-colors cursor-pointer hover:text-white"
          :style="$store.characters.sectionReuseMode === 'clone'
            ? { borderColor: 'var(--wiki-accent, #C8AA6E)', color: 'var(--wiki-accent, #C8AA6E)' }
            : { borderColor: 'transparent', color: 'var(--wiki-text-muted, #94a3b8)' }">
          <i data-lucide="copy-plus" class="w-3.5 h-3.5 shrink-0"></i>
          <span class="truncate">Clonar</span>
        </button>
        <button type="button"
          data-reuse-mode="template"
          @click="$store.characters.sectionReuseMode = 'template'; $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
          class="py-2.5 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 -mb-[1px] transition-colors cursor-pointer hover:text-white"
          :style="$store.characters.sectionReuseMode === 'template'
            ? { borderColor: 'var(--wiki-accent, #C8AA6E)', color: 'var(--wiki-accent, #C8AA6E)' }
            : { borderColor: 'transparent', color: 'var(--wiki-text-muted, #94a3b8)' }">
          <i data-lucide="bookmark-plus" class="w-3.5 h-3.5 shrink-0"></i>
          <span class="truncate">Plantilla</span>
        </button>
        <button type="button"
          data-reuse-mode="portable"
          @click="$store.characters.sectionReuseMode = 'portable'; $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('[role=dialog]') }))"
          class="py-2.5 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 -mb-[1px] transition-colors cursor-pointer hover:text-white"
          :style="$store.characters.sectionReuseMode === 'portable'
            ? { borderColor: 'var(--wiki-accent, #C8AA6E)', color: 'var(--wiki-accent, #C8AA6E)' }
            : { borderColor: 'transparent', color: 'var(--wiki-text-muted, #94a3b8)' }">
          <i data-lucide="package" class="w-3.5 h-3.5 shrink-0"></i>
          <span class="truncate">Archivo .JSON</span>
        </button>
      </div>

      <!-- Selector compartido: Solo estructura vs Con contenido actual (sin cajas rígidas) -->
      <div class="grid grid-cols-2 gap-3">
        <button type="button"
          data-reuse-values="structure"
          @click="$store.characters.sectionReuseIncludeValues = false"
          class="px-3 py-2 rounded-lg text-left transition-all cursor-pointer space-y-0.5 hover:bg-white/[0.05] border-l-2"
          :style="!$store.characters.sectionReuseIncludeValues
            ? { borderLeftColor: 'var(--wiki-accent, #C8AA6E)', background: 'color-mix(in srgb, var(--wiki-accent, #C8AA6E) 9%, transparent)' }
            : { borderLeftColor: 'transparent', background: 'transparent' }">
          <div class="text-xs font-semibold flex items-center gap-1.5"
            :style="!$store.characters.sectionReuseIncludeValues ? { color: 'var(--wiki-accent, #C8AA6E)' } : { color: 'var(--wiki-text-main, #f1f5f9)' }">
            <span>Solo estructura</span>
          </div>
          <div class="text-[10.5px] leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">Campos libres vacíos; conserva íconos y bloques con candado intactos.</div>
        </button>

        <button type="button"
          data-reuse-values="full"
          @click="$store.characters.sectionReuseIncludeValues = true"
          class="px-3 py-2 rounded-lg text-left transition-all cursor-pointer space-y-0.5 hover:bg-white/[0.05] border-l-2"
          :style="$store.characters.sectionReuseIncludeValues
            ? { borderLeftColor: 'var(--wiki-accent, #C8AA6E)', background: 'color-mix(in srgb, var(--wiki-accent, #C8AA6E) 9%, transparent)' }
            : { borderLeftColor: 'transparent', background: 'transparent' }">
          <div class="text-xs font-semibold flex items-center gap-1.5"
            :style="$store.characters.sectionReuseIncludeValues ? { color: 'var(--wiki-accent, #C8AA6E)' } : { color: 'var(--wiki-text-main, #f1f5f9)' }">
            <span>Con datos actuales</span>
          </div>
          <div class="text-[10.5px] leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">Incluye todos los textos, valores, imágenes y GIFs tal como están.</div>
        </button>
      </div>

      <!-- MODO A: CLONAR A OTRAS FICHAS / DUPLICAR EN ESTA MISMA FICHA -->
      <div x-show="$store.characters.sectionReuseMode === 'clone'" class="space-y-3.5">

        <!-- Acción rápida: duplicar en el personaje activo (plana sin marco) -->
        <button type="button"
          data-reuse-duplicate-current="true"
          @click="$store.characters.duplicateSectionInActiveCharacter()"
          class="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left transition-colors hover:bg-white/[0.06] cursor-pointer">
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
                <div class="flex items-center gap-0.5 shrink-0">
                  <button type="button"
                    data-export-template-json-btn="true"
                    @click="$store.characters.exportPersonalTemplateAsJson(tpl.id)"
                    class="p-1 rounded-md hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                    title="Exportar esta plantilla como archivo portable .JSON">
                    <i data-lucide="download" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button"
                    @click="$store.characters.deleteCustomSectionTemplate(tpl.id)"
                    class="p-1 rounded-md hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="Eliminar plantilla">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- MODO C: PORTABILIDAD ENTRE PCs (EXPORTAR / IMPORTAR ARCHIVO .SECTION.JSON) -->
      <div x-show="$store.characters.sectionReuseMode === 'portable'" class="space-y-4" data-reuse-portable-panel="true">

        <!-- Exportar sección actual como paquete autocontenido -->
        <div class="p-3.5 rounded-xl border space-y-3"
          style="background: rgba(255,255,255,0.025); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-bold flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
                <i data-lucide="download" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                <span>Exportar sección portable (.json)</span>
              </div>
              <p class="text-[11px] m-0 mt-0.5 leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">
                Envía este archivo a otra PC: incluye el ícono propio, todos los bloques y cualquier imagen/GIF o dato protegido con candado.
              </p>
            </div>
          </div>

          <!-- Toggle: Proteger diseño al compartir -->
          <label class="flex items-center justify-between gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors hover:bg-white/[0.03]"
            style="background: rgba(0,0,0,0.22); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
            <div class="flex items-center gap-2 min-w-0">
              <i data-lucide="shield-check" class="w-4 h-4 shrink-0"
                :class="$store.characters.sectionReuseLockLayout ? 'text-amber-300' : 'opacity-50'"></i>
              <div class="min-w-0">
                <div class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">Proteger diseño al compartir</div>
                <div class="text-[10.5px] leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">Quien la importe podrá llenar los campos libres sin alterar la estructura ni los elementos con candado.</div>
              </div>
            </div>
            <input type="checkbox"
              data-portable-lock-layout-toggle="true"
              x-model="$store.characters.sectionReuseLockLayout"
              class="w-4 h-4 accent-amber-400 cursor-pointer shrink-0" />
          </label>

          <!-- Resumen en vivo del paquete portable -->
          <template x-if="$store.characters.getPortableExportPreviewStats(sourceTab.id)">
            <div x-data="{ get st() { return $store.characters.getPortableExportPreviewStats(sourceTab.id); } }"
              class="flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono">
              <span class="px-2 py-0.5 rounded-md bg-white/[0.05]" style="color: var(--wiki-text-main);"
                x-text="st.blockCount + (st.blockCount === 1 ? ' bloque' : ' bloques')"></span>
              <span x-show="st.lockedBlockCount > 0"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-amber-300"
                style="background: rgba(245, 158, 11, 0.14);">
                <i data-lucide="lock" class="w-3 h-3"></i>
                <span x-text="st.lockedBlockCount + (st.lockedBlockCount === 1 ? ' protegido' : ' protegidos')"></span>
              </span>
              <span x-show="st.embeddedAssetCount > 0"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-sky-300"
                style="background: rgba(56, 189, 248, 0.14);">
                <i data-lucide="image" class="w-3 h-3"></i>
                <span x-text="st.embeddedAssetCount + (st.embeddedAssetCount === 1 ? ' asset embebido' : ' assets embebidos')"></span>
              </span>
              <span x-show="st.hasGifAssets"
                class="px-2 py-0.5 rounded-md text-fuchsia-300"
                style="background: rgba(217, 70, 239, 0.14);">GIF incluido</span>
              <span class="ml-auto opacity-70" style="color: var(--wiki-text-muted);" x-text="st.sizeLabel"></span>
            </div>
          </template>

          <button type="button"
            data-portable-export-btn="true"
            @click="$store.characters.exportSectionAsPortableJson()"
            class="souls-btn souls-btn-primary w-full justify-center text-xs">
            <i data-lucide="download" class="w-3.5 h-3.5"></i>
            <span>Descargar archivo portable (.section.json)</span>
          </button>
        </div>

        <!-- Importar sección desde otra PC -->
        <div class="p-3.5 rounded-xl border space-y-3"
          style="background: rgba(255,255,255,0.02); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
          <div class="flex items-center justify-between gap-2">
            <div class="text-xs font-bold flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
              <i data-lucide="upload" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
              <span>Importar archivo .JSON recibido</span>
            </div>
            <label class="wiki-flat-btn is-primary !py-1 !px-2.5 text-[11px] cursor-pointer">
              <i data-lucide="upload" class="w-3.5 h-3.5"></i>
              <span>Elegir archivo</span>
              <input type="file" accept=".json,application/json" class="hidden"
                data-portable-import-input="true"
                @change="$store.characters.loadPortableSectionFile($event)" />
            </label>
          </div>

          <div x-show="$store.characters.sectionImportError" x-cloak
            class="px-3 py-2 rounded-lg text-xs text-rose-300 border border-rose-500/35"
            style="background: rgba(244, 63, 94, 0.1);"
            x-text="$store.characters.sectionImportError"></div>

          <!-- Tarjeta de vista previa del archivo importado -->
          <template x-if="$store.characters.sectionImportPreview?.ok">
            <div data-portable-import-preview="true"
              x-data="{ get sm() { return $store.characters.sectionImportPreview.summary; } }"
              class="p-3 rounded-xl border space-y-2.5"
              style="background: rgba(0,0,0,0.28); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent);">
              <div class="flex items-start justify-between gap-2.5">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 flex items-center justify-center shrink-0 overflow-hidden"
                    :style="{ color: sm.accentColor || 'var(--wiki-accent, #C8AA6E)' }">
                    <template x-if="sm.customIconUrl">
                      <img :src="sm.customIconUrl" alt="" class="w-full h-full object-contain" />
                    </template>
                    <template x-if="!sm.customIconUrl">
                      <span class="w-5 h-5 flex items-center justify-center"
                        x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (sm.icon || 'layers') + '&quot; class=&quot;w-5 h-5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    </template>
                  </div>
                  <div class="min-w-0">
                    <div class="text-xs font-bold truncate" style="color: var(--wiki-text-main);" x-text="sm.name"></div>
                    <div class="text-[10.5px] truncate opacity-75" style="color: var(--wiki-text-muted);"
                      x-text="sm.description || 'Sección portable lista para importar'"></div>
                  </div>
                </div>
                <button type="button" @click="$store.characters.clearPortableSectionImport()"
                  class="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer" title="Descartar">
                  <i data-lucide="x" class="w-3.5 h-3.5"></i>
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                <span class="px-1.5 py-0.5 rounded bg-white/[0.06]" x-text="sm.blockCount + (sm.blockCount === 1 ? ' bloque' : ' bloques')"></span>
                <span x-show="sm.lockLayout" class="px-1.5 py-0.5 rounded text-amber-300" style="background: rgba(245, 158, 11, 0.14);">Diseño protegido</span>
                <span x-show="sm.lockedBlockCount > 0" class="px-1.5 py-0.5 rounded text-amber-300" style="background: rgba(245, 158, 11, 0.14);"
                  x-text="sm.lockedBlockCount + ' candados'"></span>
                <span x-show="sm.embeddedAssetCount > 0" class="px-1.5 py-0.5 rounded text-sky-300" style="background: rgba(56, 189, 248, 0.14);"
                  x-text="sm.embeddedAssetCount + ' assets'"></span>
                <span x-show="sm.hasGifAssets" class="px-1.5 py-0.5 rounded text-fuchsia-300" style="background: rgba(217, 70, 239, 0.14);">GIF</span>
                <span class="ml-auto opacity-65" x-text="sm.sizeLabel"></span>
              </div>

              <div class="flex items-center gap-1.5 flex-wrap pt-1">
                <button type="button"
                  data-portable-confirm-sheet="true"
                  @click="$store.characters.confirmImportPortableSection('sheet')"
                  class="souls-btn souls-btn-primary !py-1.5 !px-3 text-[11px] flex-1 justify-center">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                  <span>Añadir a esta ficha</span>
                </button>
                <button type="button"
                  data-portable-confirm-template="true"
                  @click="$store.characters.confirmImportPortableSection('template')"
                  class="souls-btn !py-1.5 !px-2.5 text-[11px]">
                  <i data-lucide="bookmark-plus" class="w-3.5 h-3.5"></i>
                  <span>Solo plantilla</span>
                </button>
              </div>
            </div>
          </template>
        </div>

      </div>

    </div>
  </template>
</div>
`;
}
