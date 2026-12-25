/**
 * @file src/ui/views/tierlist/modalTierlistDividerTitle.ts
 * Modal editorial tema-nativo para nombrar o dejar limpia una línea divisoria horizontal en Tier List.
 */

export function renderModalTierlistDividerTitle(): string {
  return `<!-- Modal Editorial Tema-Nativo: Título de Separador Horizontal -->
<div id="modal-tierlist-divider-title"
  class="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
  x-show="$store.tierlist.dividerTitleModal.isOpen" x-cloak
  @keydown.escape.window="$store.tierlist.dividerTitleModal.isOpen && $store.tierlist.closeDividerTitleModal()"
  role="dialog" aria-modal="true" aria-labelledby="divider-title-modal-heading">

  <div class="absolute inset-0 cursor-pointer" @click="$store.tierlist.closeDividerTitleModal()"></div>

  <div data-protect-contrast="true"
    class="relative w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden flex flex-col transition-all select-none animate-scale-in"
    style="background-color: var(--wiki-bg-panel, #14161e); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); color: var(--wiki-text-main, #eef0f6);"
    @click.stop>

    <!-- Cabecera -->
    <header class="px-5 py-4 border-b flex items-center justify-between gap-3"
      style="background-color: var(--wiki-bg-elevated, #191c25); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
      <div class="min-w-0">
        <h3 id="divider-title-modal-heading"
          class="text-base font-bold tracking-tight leading-snug truncate"
          style="font-family: var(--font-wiki-heading, var(--font-display, inherit)); color: var(--wiki-text-main);">
          Separador horizontal
        </h3>
        <p class="text-xs opacity-70 mt-0.5 truncate" style="color: var(--wiki-text-muted);">
          Pon un nombre a la subdivisión o déjalo vacío para línea continua.
        </p>
      </div>
      <button type="button" @click="$store.tierlist.closeDividerTitleModal()"
        class="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        title="Cerrar (Esc)">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </header>

    <!-- Cuerpo -->
    <div class="p-5 space-y-4">
      <!-- Vista previa limpia -->
      <div class="px-3.5 py-3 rounded-xl border"
        style="background: var(--wiki-bg-canvas, rgba(0,0,0,0.28)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
        <div class="w-full py-2 flex items-center justify-center min-h-[36px] overflow-hidden">
          <template x-if="!$store.tierlist.dividerTitleModal.title.trim()">
            <div class="h-[2px] w-full rounded-full"
              :style="{ background: 'linear-gradient(90deg, transparent 0%, ' + ($store.settings.accentColor || '#C8AA6E') + ' 50%, transparent 100%)' }"></div>
          </template>

          <template x-if="$store.tierlist.dividerTitleModal.title.trim()">
            <div class="w-full flex items-center justify-between gap-3">
              <div class="h-[2px] flex-1 rounded-full"
                :style="{ background: 'linear-gradient(90deg, transparent 0%, ' + ($store.settings.accentColor || '#C8AA6E') + ' 100%)' }"></div>
              <span class="font-mono font-bold text-xs tracking-wider uppercase truncate max-w-[200px]"
                :style="{ color: $store.settings.accentColor || 'var(--wiki-accent, #C8AA6E)' }"
                x-text="$store.tierlist.dividerTitleModal.title.trim()"></span>
              <div class="h-[2px] flex-1 rounded-full"
                :style="{ background: 'linear-gradient(90deg, ' + ($store.settings.accentColor || '#C8AA6E') + ' 0%, transparent 100%)' }"></div>
            </div>
          </template>
        </div>
      </div>

      <!-- Campo de nombre -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <label for="divider-title-input" class="form-label !mb-0 text-xs">Nombre de subdivisión</label>
          <span class="text-[10.5px] opacity-60" style="color: var(--wiki-text-muted);">Enter para guardar</span>
        </div>
        <div class="relative">
          <input id="divider-title-input" type="text"
            x-model="$store.tierlist.dividerTitleModal.title"
            @keydown.enter.prevent="$store.tierlist.saveDividerTitle()"
            placeholder="Ej. Top Tier, Mid Tier, Variantes..."
            maxlength="40"
            class="no-multiline form-input w-full !pr-8 text-sm" />
          <button type="button" x-show="$store.tierlist.dividerTitleModal.title"
            @click="$store.tierlist.dividerTitleModal.title = ''"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
            title="Vaciar texto">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>

      <!-- Sugerencias planas -->
      <div class="flex items-center gap-1.5 flex-wrap">
        <template x-for="preset in ['Top Tier', 'Mid Tier', 'Low Tier', 'Variantes', 'Equipo B', 'Fase 1']" :key="preset">
          <button type="button" @click="$store.tierlist.dividerTitleModal.title = preset"
            class="wiki-flat-btn !py-0.5 !px-2 text-[11px]"
            x-text="preset"></button>
        </template>
      </div>
    </div>

    <!-- Pie -->
    <footer class="px-5 py-3.5 border-t flex items-center justify-between gap-2"
      style="background-color: var(--wiki-bg-elevated, #191c25); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
      <button type="button" @click="$store.tierlist.clearDividerTitle()"
        class="wiki-flat-btn !py-1.5 !px-2 text-xs"
        title="Guardar como línea recta continua sin texto">
        <i data-lucide="minus" class="w-3.5 h-3.5"></i>
        <span>Solo línea</span>
      </button>

      <div class="flex items-center gap-2">
        <button type="button" @click="$store.tierlist.closeDividerTitleModal()"
          class="wiki-flat-btn !py-1.5 !px-3 text-xs">
          Cancelar
        </button>
        <button type="button" @click="$store.tierlist.saveDividerTitle()"
          class="px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer hover:brightness-110 active:scale-[0.98]"
          :style="{
            backgroundColor: $store.settings.accentColor || 'var(--wiki-accent, #C8AA6E)',
            color: '#111318'
          }">
          <i data-lucide="check" class="w-3.5 h-3.5"></i>
          <span>Guardar</span>
        </button>
      </div>
    </footer>
  </div>
</div>
`;
}
