/**
 * @file src/ui/views/tierlist/modalTierlistExportJson.ts
 * Modal editorial para exportar una Tier List a .JSON eligiendo entre conservar
 * la posición actual en las tiers o enviar todos los personajes al banco como plantilla.
 */

export function renderModalTierlistExportJson(): string {
  return `<!-- Modal de Opciones de Exportación JSON de Tier List -->
<div id="tierlist-export-json-modal"
  x-data
  class="fixed inset-0 z-[100050] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
  x-show="$store.tierlist.showExportJsonModal" x-cloak
  x-transition:enter="transition ease-out duration-150"
  x-transition:enter-start="opacity-0"
  x-transition:enter-end="opacity-100"
  x-transition:leave="transition ease-in duration-100"
  x-transition:leave-start="opacity-100"
  x-transition:leave-end="opacity-0"
  @keydown.escape.window="$store.tierlist.closeExportJsonModal()"
  @click.self="$store.tierlist.closeExportJsonModal()"
  role="dialog" aria-modal="true" aria-labelledby="tierlist-export-json-title">

  <div data-protect-contrast="true"
    class="relative w-full max-w-lg rounded-xl border shadow-2xl overflow-hidden flex flex-col"
    style="background: var(--bg-panel, #14161d); border-color: var(--border-custom, rgba(255,255,255,0.12)); color: var(--text-primary, #eef0f6);"
    @click.stop
    x-data="{ get stats() { return $store.tierlist.getExportJsonTargetStats(); } }">

    <!-- Cabecera -->
    <div class="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
      style="background: var(--bg-panel-elevated, #1c1f28); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
      <div class="flex items-center gap-3 min-w-0">
        <span class="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0"
          style="background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 12%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 35%, transparent); color: var(--wiki-accent, var(--accent, #C8AA6E));">
          <i data-lucide="download" class="w-4 h-4"></i>
        </span>
        <div class="min-w-0">
          <h3 id="tierlist-export-json-title"
            class="font-title text-lg font-bold uppercase tracking-wider leading-tight truncate"
            style="color: var(--text-primary, #eef0f6);">
            Exportar Tier List (.JSON)
          </h3>
          <p class="text-xs truncate mt-0.5" style="color: var(--text-secondary, #94a3b8);">
            <span class="font-semibold" style="color: var(--wiki-accent, var(--accent, #C8AA6E));" x-text="stats.title"></span>
            <span> · </span>
            <span x-text="stats.tierCount + (stats.tierCount === 1 ? ' tier' : ' tiers')"></span>
            <span> · </span>
            <span x-text="stats.totalCount + (stats.totalCount === 1 ? ' personaje' : ' personajes')"></span>
          </p>
        </div>
      </div>

      <button type="button" @click="$store.tierlist.closeExportJsonModal()"
        class="wiki-flat-btn !p-1.5 shrink-0" title="Cerrar" aria-label="Cerrar modal de exportación JSON">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>

    <!-- Opciones de exportación -->
    <div class="p-5 space-y-3">
      <p class="text-xs m-0" style="color: var(--text-secondary, #94a3b8);">
        Elige cómo quieres guardar los personajes dentro del archivo. En ambos casos se conservan los nombres, colores, orden de cada tier y todas las imágenes.
      </p>

      <div class="space-y-2.5">
        <!-- Opción 1: Posición actual -->
        <button type="button"
          data-export-json-mode="current"
          @click="$store.tierlist.exportJsonMode = 'current'"
          class="w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3"
          :style="$store.tierlist.exportJsonMode === 'current'
            ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 12%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 65%, transparent);'
            : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.025)); border-color: var(--border-subtle, rgba(255,255,255,0.08));'">
          <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
            :style="$store.tierlist.exportJsonMode === 'current'
              ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 20%, transparent); color: var(--wiki-accent, var(--accent, #C8AA6E));'
              : 'background: rgba(255,255,255,0.05); color: var(--text-secondary, #94a3b8);'">
            <i data-lucide="layers" class="w-4 h-4"></i>
          </span>
          <div class="flex-1 min-w-0 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-mono font-bold uppercase tracking-wide" style="color: var(--text-primary, #eef0f6);">
                Tal como están en las tiers
              </span>
              <span class="text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0"
                style="background: rgba(255,255,255,0.06); color: var(--text-secondary, #cbd5e1);"
                x-text="stats.rankedCount + ' en tiers · ' + stats.bankCount + ' en banco'"></span>
            </div>
            <p class="text-xs leading-relaxed m-0" style="color: var(--text-secondary, #94a3b8);">
              Guarda tu clasificación actual exacta con cada personaje en su tier, conectores, divisores y el resto en el banco.
            </p>
          </div>
          <span x-show="$store.tierlist.exportJsonMode === 'current'"
            class="w-5 h-5 shrink-0 flex items-center justify-center mt-0.5"
            style="color: var(--wiki-accent, var(--accent, #C8AA6E));">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </span>
        </button>

        <!-- Opción 2: Todos en el banco (Plantilla) -->
        <button type="button"
          data-export-json-mode="bank"
          @click="$store.tierlist.exportJsonMode = 'bank'"
          class="w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3"
          :style="$store.tierlist.exportJsonMode === 'bank'
            ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 12%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 65%, transparent);'
            : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.025)); border-color: var(--border-subtle, rgba(255,255,255,0.08));'">
          <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
            :style="$store.tierlist.exportJsonMode === 'bank'
              ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 20%, transparent); color: var(--wiki-accent, var(--accent, #C8AA6E));'
              : 'background: rgba(255,255,255,0.05); color: var(--text-secondary, #94a3b8);'">
            <i data-lucide="package" class="w-4 h-4"></i>
          </span>
          <div class="flex-1 min-w-0 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-mono font-bold uppercase tracking-wide" style="color: var(--text-primary, #eef0f6);">
                Todos en la banca (Plantilla)
              </span>
              <span class="text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0"
                style="background: rgba(255,255,255,0.06); color: var(--text-secondary, #cbd5e1);"
                x-text="stats.totalCount + ' en banco · tiers vacías'"></span>
            </div>
            <p class="text-xs leading-relaxed m-0" style="color: var(--text-secondary, #94a3b8);">
              Conserva los nombres y colores de cada tier, pero deja las filas vacías con todos los personajes en la banca listos para clasificar desde cero.
            </p>
          </div>
          <span x-show="$store.tierlist.exportJsonMode === 'bank'"
            class="w-5 h-5 shrink-0 flex items-center justify-center mt-0.5"
            style="color: var(--wiki-accent, var(--accent, #C8AA6E));">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </span>
        </button>
      </div>
    </div>

    <!-- Pie -->
    <div class="px-5 py-3 border-t flex items-center justify-end gap-2 shrink-0"
      style="background: var(--bg-panel-elevated, #1c1f28); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
      <button type="button" @click="$store.tierlist.closeExportJsonModal()"
        class="wiki-flat-btn !px-3 !py-1.5 text-xs font-mono">
        Cancelar
      </button>
      <button type="button"
        data-confirm-export-json="true"
        @click="$store.tierlist.confirmExportJson()"
        class="px-4 py-1.5 rounded-lg text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer hover:brightness-110"
        style="background: var(--wiki-accent, var(--accent, #C8AA6E)); color: #0c0e14;">
        <i data-lucide="download" class="w-3.5 h-3.5"></i>
        <span x-text="$store.tierlist.exportJsonMode === 'bank' ? 'Descargar plantilla (.JSON)' : 'Descargar ranking (.JSON)'"></span>
      </button>
    </div>
  </div>
</div>
`;
}
