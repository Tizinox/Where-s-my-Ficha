/**
 * @file src/ui/modals/modalHotkeys.ts
 */

export function renderModalHotkeys(): string {
  return `<!-- ==============================================================
           MODAL DE ATAJOS DE TECLADO (HOTKEYS GUIDE MODAL)
           ============================================================== -->
  <div id="tactical-hotkeys-modal" class="modal-backdrop z-[999999] p-3 sm:p-6" x-show="$store.app.showHotkeysModal"
    x-cloak x-data x-transition:enter="transition ease-out duration-200" x-transition:enter-start="opacity-0 scale-95"
    x-transition:enter-end="opacity-100 scale-100" x-transition:leave="transition ease-in duration-150"
    x-transition:leave-start="opacity-100 scale-100" x-transition:leave-end="opacity-0 scale-95"
    @keydown.escape.window="$store.app.closeHotkeysModal()" role="dialog" aria-modal="true"
    aria-labelledby="hotkeys-modal-title">
    <div class="absolute inset-0 bg-black/80 backdrop-blur-md" @click="$store.app.closeHotkeysModal()"></div>

    <!-- Modal Dialog Window (Render diferido bajo demanda) -->
    <template x-if="$store.app.showHotkeysModal">
    <div
      data-protect-contrast="true"
      class="modal-box relative w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      style="background-color: var(--wiki-bg-panel, #13151c); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); color: var(--wiki-text-main, #eef0f6);">

      <!-- Modal Header -->
      <div class="px-5 py-4 border-b flex items-center justify-between shrink-0"
        style="background-color: var(--wiki-bg-elevated, #181a22); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div class="flex items-center gap-3 min-w-0">
          <i data-lucide="keyboard" class="w-5 h-5 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
          <div class="min-w-0">
            <h3 id="hotkeys-modal-title"
              class="text-sm sm:text-base font-bold tracking-wide"
              style="font-family: var(--font-display, inherit); color: var(--wiki-text-main, #eef0f6);">
              Atajos de Teclado
            </h3>
            <p class="text-[11px] mt-0.5 opacity-70" style="color: var(--wiki-text-muted, #94a3b8);">
              Comandos prácticos para ahorrar clics y despejar la interfaz
            </p>
          </div>
        </div>

        <button type="button" @click="$store.app.closeHotkeysModal()"
          class="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition-colors cursor-pointer"
          title="Cerrar (Esc)">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>

      <!-- Modal Content: Shortcuts List -->
      <div class="p-5 overflow-y-auto space-y-5 custom-scrollbar text-xs">

        <!-- Bloque 1: Acciones rápidas de Ficha y HUD -->
        <div class="space-y-2">
          <h4 class="text-[10.5px] font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5 opacity-75"
            style="color: var(--wiki-accent, #C8AA6E);">
            <i data-lucide="zap" class="w-3.5 h-3.5"></i> Ficha y Control del HUD
          </h4>
          <div class="divide-y rounded-xl border overflow-hidden"
            style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); background: rgba(255,255,255,0.02);">
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="font-medium">Cambiar tipo de ficha (Ficha A ↔ Ficha B)</div>
                <div class="text-[10.5px] opacity-60">Abre el conversor al instante desde cualquier ficha</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">Alt</kbd> + <kbd class="tactical-kbd">M</kbd>
              </div>
            </div>
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="font-medium">Alternar Secciones / Modo Edición</div>
                <div class="text-[10.5px] opacity-60">Oculta o abre el panel en Ficha B · Edita diseño en Ficha A</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">Alt</kbd> + <kbd class="tactical-kbd">S</kbd>
              </div>
            </div>
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="font-medium">Exportar ficha actual</div>
                <div class="text-[10.5px] opacity-60">Imagen / PDF en Ficha A · Respaldo .JSON en Ficha B</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">Alt</kbd> + <kbd class="tactical-kbd">E</kbd>
              </div>
            </div>
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="font-medium">Proteger / desbloquear ficha</div>
                <div class="text-[10.5px] opacity-60">Activa o quita el modo solo lectura</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">Alt</kbd> + <kbd class="tactical-kbd">L</kbd>
              </div>
            </div>
          </div>
        </div>

        <!-- Bloque 2: Edición, Seguridad y Sistema -->
        <div class="space-y-2">
          <h4 class="text-[10.5px] font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5 opacity-75"
            style="color: var(--wiki-text-muted, #94a3b8);">
            <i data-lucide="shield-check" class="w-3.5 h-3.5"></i> Edición, Seguridad y Consola
          </h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); background: rgba(255,255,255,0.02);">
              <span class="font-medium">Deshacer</span>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">Ctrl</kbd> + <kbd class="tactical-kbd">Z</kbd>
              </div>
            </div>
            <div class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); background: rgba(255,255,255,0.02);">
              <span class="font-medium">Rehacer</span>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">Ctrl</kbd> + <kbd class="tactical-kbd">Y</kbd>
              </div>
            </div>
            <div class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); background: rgba(255,255,255,0.02);">
              <span class="font-medium">Guardar ahora</span>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">Ctrl</kbd> + <kbd class="tactical-kbd">S</kbd>
              </div>
            </div>
            <div class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); background: rgba(255,255,255,0.02);">
              <span class="font-medium">Cerrar ventana / menú</span>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">Esc</kbd>
              </div>
            </div>
            <div class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); background: rgba(255,255,255,0.02);">
              <span class="font-medium">Consola de comandos</span>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">Ctrl</kbd> + <kbd class="tactical-kbd">\`</kbd>
              </div>
            </div>
            <div class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); background: rgba(255,255,255,0.02);">
              <span class="font-medium">Esta guía</span>
              <div class="flex items-center gap-1 shrink-0">
                <kbd class="tactical-kbd">?</kbd>
              </div>
            </div>
          </div>
        </div>

      </div>

      <!-- Modal Footer -->
      <div
        class="px-5 py-3 border-t flex items-center justify-between shrink-0 text-[11px] font-mono"
        style="background-color: var(--wiki-bg-elevated, #181a22); border-color: var(--wiki-border, rgba(255,255,255,0.09)); color: var(--wiki-text-muted, #94a3b8);">
        <span>Pulsa <kbd class="tactical-kbd">Esc</kbd> para cerrar</span>
        <button type="button" @click="$store.app.closeHotkeysModal()"
          class="wiki-flat-btn !px-3 !py-1.5 font-semibold"
          style="color: var(--wiki-accent, #C8AA6E);">
          Listo
        </button>
      </div>

    </div>
    </template>
  </div>
`;
}
