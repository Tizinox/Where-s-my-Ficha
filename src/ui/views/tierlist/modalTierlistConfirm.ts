/**
 * @file src/ui/views/tierlist/modalTierlistConfirm.ts
 * Modal de confirmación limpio y compacto adaptable al tema activo para Tier List.
 */

export function renderModalTierlistConfirm(): string {
  return `<!-- Modal de Confirmación para Tier List -->
<div id="tierlist-confirm-modal"
  class="fixed inset-0 z-[100050] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
  x-show="$store.tierlist.confirmDialog.isOpen" x-cloak
  @keydown.escape.window="$store.tierlist.closeConfirm()"
  @keydown.enter.window="$store.tierlist.confirmDialog.isOpen && $store.tierlist.executeConfirm()"
  role="dialog" aria-modal="true" aria-labelledby="tierlist-confirm-modal-title">

  <!-- Backdrop click -->
  <div class="absolute inset-0" @click="$store.tierlist.closeConfirm()"></div>

  <div
    data-protect-contrast="true"
    class="relative w-full max-w-md rounded-xl border shadow-2xl overflow-hidden flex flex-col select-none"
    style="background-color: var(--bg-panel, #14161d); border-color: var(--border-custom, rgba(255,255,255,0.14)); color: var(--text-primary, #f1f5f9);"
    @click.stop>

    <!-- Cabecera limpia -->
    <header class="px-5 py-4 border-b flex items-center justify-between gap-3"
      style="border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, #1c1f28);">
      <div class="flex items-center gap-2.5 min-w-0">
        <i :data-lucide="$store.tierlist.confirmDialog.icon || 'triangle-alert'"
          class="w-5 h-5 shrink-0"
          :class="$store.tierlist.confirmDialog.confirmType === 'warning' ? 'text-amber-400' : 'text-rose-400'"></i>
        <h3 id="tierlist-confirm-modal-title"
          class="font-title text-base font-bold tracking-tight truncate m-0"
          style="color: var(--text-primary, #ffffff);"
          x-text="$store.tierlist.confirmDialog.title"></h3>
      </div>
      <button type="button" @click="$store.tierlist.closeConfirm()"
        class="wiki-flat-btn !p-1 shrink-0"
        aria-label="Cerrar confirmación">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </header>

    <!-- Cuerpo del mensaje -->
    <div class="px-5 py-4 space-y-1.5">
      <p class="text-sm leading-relaxed m-0" style="color: var(--text-primary, #f1f5f9);"
        x-text="$store.tierlist.confirmDialog.message"></p>
      <template x-if="$store.tierlist.confirmDialog.submessage">
        <p class="text-xs leading-relaxed m-0" style="color: var(--text-secondary, #94a3b8);"
          x-text="$store.tierlist.confirmDialog.submessage"></p>
      </template>
    </div>

    <!-- Pie de acciones -->
    <footer class="px-5 py-3.5 border-t flex items-center justify-end gap-2"
      style="border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, #1c1f28);">
      <button type="button" @click="$store.tierlist.closeConfirm()"
        class="wiki-flat-btn !px-3.5 !py-2 text-xs">
        Cancelar
      </button>

      <button type="button" @click="$store.tierlist.executeConfirm()"
        class="px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        :class="$store.tierlist.confirmDialog.confirmType === 'warning'
          ? 'bg-amber-500 hover:bg-amber-400 text-black'
          : 'bg-rose-600 hover:bg-rose-500 text-white'">
        <i :data-lucide="$store.tierlist.confirmDialog.icon || 'check'" class="w-3.5 h-3.5"></i>
        <span x-text="$store.tierlist.confirmDialog.confirmText"></span>
      </button>
    </footer>

  </div>
</div>
`;
}
