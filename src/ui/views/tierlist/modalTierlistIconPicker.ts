/**
 * @file src/ui/views/tierlist/modalTierlistIconPicker.ts
 * Modal editorial y limpio para personalizar el emblema (imagen/GIF o ícono) de una Tier List.
 */

export function renderModalTierlistIconPicker(): string {
  return `<!-- Modal Selector de Ícono / Emblema Personalizado para la Tier List -->
<div id="tierlist-icon-picker-modal"
  class="fixed inset-0 z-[100020] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
  x-show="$store.tierlist.showIconPickerModal" x-cloak
  x-transition:enter="transition ease-out duration-150"
  x-transition:enter-start="opacity-0"
  x-transition:enter-end="opacity-100"
  x-transition:leave="transition ease-in duration-100"
  x-transition:leave-start="opacity-100"
  x-transition:leave-end="opacity-0"
  @keydown.escape.window="if (!$store.app.showCropper) $store.tierlist.closeIconPicker()"
  @click.self="if (!$store.app.showCropper) $store.tierlist.closeIconPicker()"
  role="dialog" aria-modal="true" aria-labelledby="tierlist-icon-picker-title">

  <div
    data-protect-contrast="true"
    class="relative w-full max-w-xl rounded-xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh] z-10"
    style="background: var(--bg-panel, #14161d); border-color: var(--border-custom, rgba(255,255,255,0.12)); color: var(--text-primary, #eef0f6);"
    @click.stop>

    <!-- Cabecera limpia -->
    <div class="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
      style="background: var(--bg-panel-elevated, #1c1f28); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden relative"
          style="background: var(--bg-input, rgba(0,0,0,0.28)); border-color: var(--border-custom, rgba(255,255,255,0.12)); color: var(--wiki-accent, var(--accent, #C8AA6E));">
          <!-- Imagen personalizada activa -->
          <div x-show="Boolean($store.tierlist.customIconUrl)" class="w-full h-full overflow-hidden flex items-center justify-center absolute inset-0">
            <img :src="$store.tierlist.customIconUrl || ''" class="w-full h-full"
              :style="$store.tierlist.getCustomIconStyle()" alt="" />
          </div>
          <!-- Ícono estándar -->
          <div x-show="!$store.tierlist.customIconUrl" class="flex items-center justify-center w-full h-full">
            <i :data-lucide="$store.tierlist.icon || 'trophy'" class="w-5 h-5"></i>
          </div>
        </div>
        <div class="min-w-0">
          <h3 id="tierlist-icon-picker-title"
            class="font-title text-lg font-bold uppercase tracking-wider leading-tight truncate"
            style="color: var(--text-primary, #eef0f6);">
            Personalizar emblema
          </h3>
          <p class="text-xs truncate mt-0.5" style="color: var(--text-secondary, #94a3b8);">
            Lista: <span class="font-semibold" style="color: var(--wiki-accent, var(--accent, #C8AA6E));"
              x-text="$store.tierlist.title || 'Tier List'"></span>
          </p>
        </div>
      </div>

      <button type="button" @click="$store.tierlist.closeIconPicker()"
        class="wiki-flat-btn !p-1.5 shrink-0"
        title="Cerrar" aria-label="Cerrar selector de emblema">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>

    <!-- Pestañas editoriales planas -->
    <div class="px-5 border-b flex items-center gap-5 shrink-0"
      style="background: var(--bg-panel, #14161d); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
      <button type="button" @click="$store.tierlist.iconPickerTab = 'upload'"
        class="relative py-2.5 text-xs font-mono font-semibold flex items-center gap-2 transition-colors cursor-pointer"
        :style="$store.tierlist.iconPickerTab === 'upload'
          ? 'color: var(--wiki-accent, var(--accent, #C8AA6E));'
          : 'color: var(--text-secondary, #94a3b8);'">
        <i data-lucide="image" class="w-3.5 h-3.5"></i>
        <span>Imagen propia</span>
        <span x-show="$store.tierlist.iconPickerTab === 'upload'"
          class="absolute inset-x-0 bottom-0 h-0.5 rounded-full"
          style="background: var(--wiki-accent, var(--accent, #C8AA6E));"></span>
      </button>

      <button type="button" @click="$store.tierlist.iconPickerTab = 'presets'"
        class="relative py-2.5 text-xs font-mono font-semibold flex items-center gap-2 transition-colors cursor-pointer"
        :style="$store.tierlist.iconPickerTab === 'presets'
          ? 'color: var(--wiki-accent, var(--accent, #C8AA6E));'
          : 'color: var(--text-secondary, #94a3b8);'">
        <i data-lucide="layout-grid" class="w-3.5 h-3.5"></i>
        <span>Biblioteca de íconos</span>
        <span x-show="$store.tierlist.iconPickerTab === 'presets'"
          class="absolute inset-x-0 bottom-0 h-0.5 rounded-full"
          style="background: var(--wiki-accent, var(--accent, #C8AA6E));"></span>
      </button>
    </div>

    <!-- Cuerpo -->
    <div class="p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1">

      <!-- ════ PESTAÑA 1: IMAGEN PROPIA ════ -->
      <div x-show="$store.tierlist.iconPickerTab === 'upload'" class="space-y-4">

        <!-- Con imagen personalizada cargada: vista previa + encuadre compacto (sin duplicación) -->
        <template x-if="$store.tierlist.customIconUrl">
          <div class="space-y-4">
            <div class="p-4 rounded-xl border flex flex-col sm:flex-row items-center gap-4"
              style="background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08));">

              <!-- Preview 1:1 en vivo -->
              <div class="shrink-0 flex flex-col items-center gap-1.5">
                <div class="relative w-24 h-24 rounded-xl border overflow-hidden flex items-center justify-center"
                  style="background: var(--bg-input, rgba(0,0,0,0.35)); border-color: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 55%, transparent);">
                  <img :src="$store.tierlist.customIconUrl" class="w-full h-full pointer-events-none"
                    :style="$store.tierlist.getCustomIconStyle()" alt="Vista previa del emblema" />
                </div>
                <span class="text-[10px] font-mono uppercase tracking-wider" style="color: var(--text-secondary, #94a3b8);">
                  Proporción 1:1
                </span>
              </div>

              <!-- Controles de encuadre y reemplazo -->
              <div class="flex-1 min-w-0 text-center sm:text-left space-y-3">
                <div class="space-y-1">
                  <h4 class="text-sm font-semibold" style="color: var(--text-primary, #eef0f6);">
                    Imagen activa
                  </h4>
                  <p class="text-xs leading-relaxed" style="color: var(--text-secondary, #94a3b8);">
                    Ajusta posición, rotación, espejado y zoom con el editor de encuadre o reemplaza el archivo actual.
                  </p>
                </div>

                <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button type="button" @click="$store.tierlist.openIconCropper()"
                    class="px-3.5 py-2 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 transition-all cursor-pointer hover:brightness-110"
                    style="background: var(--wiki-accent, var(--accent, #C8AA6E)); color: #0c0e14;">
                    <i data-lucide="crop" class="w-3.5 h-3.5"></i>
                    <span>Encuadrar / Editar</span>
                  </button>

                  <label class="wiki-flat-btn !px-2.5 !py-2 text-xs font-mono font-semibold cursor-pointer"
                    title="Elegir otra imagen o GIF">
                    <i data-lucide="upload" class="w-3.5 h-3.5"></i>
                    <span>Cambiar imagen</span>
                    <input type="file" accept="image/*,.gif,.webp" class="hidden"
                      @change="$store.tierlist.handleCustomIconUpload($event)" />
                  </label>

                  <button type="button" @click="$store.tierlist.removeCustomIcon()"
                    class="wiki-flat-btn !px-2.5 !py-2 text-xs font-mono font-semibold !text-rose-400 hover:!text-rose-200"
                    title="Quitar imagen y volver a un ícono de la biblioteca">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    <span>Quitar</span>
                  </button>
                </div>
              </div>
            </div>

            <p class="text-[11px] font-mono text-center" style="color: var(--text-secondary, #94a3b8);">
              Compatible con PNG, JPG, WebP y GIFs animados sin perder fotogramas.
            </p>
          </div>
        </template>

        <!-- Sin imagen cargada: zona limpia de carga -->
        <template x-if="!$store.tierlist.customIconUrl">
          <label
            class="flex flex-col items-center justify-center px-5 py-8 rounded-xl border border-dashed cursor-pointer transition-colors text-center group hover:bg-white/[0.03]"
            style="background: var(--bg-input, rgba(0,0,0,0.22)); border-color: var(--border-custom, rgba(255,255,255,0.16));">
            <div class="w-11 h-11 rounded-xl flex items-center justify-center mb-3 transition-transform group-hover:scale-105"
              style="background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 14%, transparent); color: var(--wiki-accent, var(--accent, #C8AA6E));">
              <i data-lucide="upload-cloud" class="w-5 h-5"></i>
            </div>
            <span class="text-sm font-semibold" style="color: var(--text-primary, #eef0f6);">
              Subir imagen o GIF animado
            </span>
            <span class="text-xs mt-1" style="color: var(--text-secondary, #94a3b8);">
              PNG, JPG, WebP o GIF · Se encuadra en proporción 1:1
            </span>
            <input type="file" accept="image/*,.gif,.webp" class="hidden"
              @change="$store.tierlist.handleCustomIconUpload($event)" />
          </label>
        </template>
      </div>

      <!-- ════ PESTAÑA 2: BIBLIOTECA DE ÍCONOS ════ -->
      <div x-show="$store.tierlist.iconPickerTab === 'presets'" class="space-y-3.5">
        <!-- Buscador -->
        <div class="relative">
          <i data-lucide="search"
            class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-60"
            style="color: var(--text-secondary, #94a3b8);"></i>
          <input type="text" x-model="$store.tierlist.iconSearchQuery"
            placeholder="Buscar ícono o categoría (ej. espada, trofeo, escudo)..."
            class="w-full pl-9 pr-3.5 py-2 rounded-lg border text-xs focus:outline-none transition-colors"
            style="background: var(--bg-input, rgba(0,0,0,0.28)); border-color: var(--border-custom, rgba(255,255,255,0.12)); color: var(--text-primary, #eef0f6);" />
        </div>

        <!-- Rejilla de Íconos -->
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[44vh] overflow-y-auto custom-scrollbar pr-1">
          <template x-for="ic in $store.tierlist.filteredIcons" :key="ic.id">
            <button type="button" @click="$store.tierlist.setTierListIcon(ic.id)"
              class="group/btn px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
              :style="(!$store.tierlist.customIconUrl && $store.tierlist.icon === ic.id)
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 14%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 60%, transparent); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.02)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #cbd5e1);'">

              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors"
                  :style="(!$store.tierlist.customIconUrl && $store.tierlist.icon === ic.id)
                    ? 'color: var(--wiki-accent, var(--accent, #C8AA6E));'
                    : 'color: var(--text-secondary, #94a3b8);'">
                  <i :data-lucide="ic.id" class="w-4 h-4"></i>
                </span>
                <div class="min-w-0">
                  <span class="text-xs font-medium block leading-tight truncate"
                    style="color: var(--text-primary, #eef0f6);"
                    x-text="ic.label"></span>
                  <span class="text-[10px] font-mono block truncate mt-0.5 opacity-70"
                    style="color: var(--text-secondary, #94a3b8);"
                    x-text="ic.category || 'General'"></span>
                </div>
              </div>

              <!-- Check único inmutable en SVG puro -->
              <span x-show="!$store.tierlist.customIconUrl && $store.tierlist.icon === ic.id"
                class="w-4 h-4 shrink-0 flex items-center justify-center"
                style="color: var(--wiki-accent, var(--accent, #C8AA6E));">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </span>
            </button>
          </template>
        </div>

        <p x-show="$store.tierlist.filteredIcons.length === 0" x-cloak
          class="py-6 text-center text-xs font-mono" style="color: var(--text-secondary, #94a3b8);">
          No se encontraron íconos que coincidan con tu búsqueda.
        </p>
      </div>

    </div>

    <!-- Pie del modal -->
    <div class="px-5 py-3 border-t flex items-center justify-between gap-3 shrink-0"
      style="background: var(--bg-panel-elevated, #1c1f28); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
      <span class="text-[11px] font-mono" style="color: var(--text-secondary, #94a3b8);">
        Los cambios se guardan automáticamente
      </span>
      <button type="button" @click="$store.tierlist.closeIconPicker()"
        class="px-4 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer hover:brightness-110"
        style="background: var(--wiki-accent, var(--accent, #C8AA6E)); color: #0c0e14;">
        Listo
      </button>
    </div>
  </div>
</div>
`;
}
