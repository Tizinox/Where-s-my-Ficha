/**
 * @file src/ui/modals/modalSheetConverter.ts
 * Modal conversor directo y minimalista entre Ficha A (Simple) y Ficha B (Compleja).
 */

export function renderModalSheetConverter(): string {
  return `<!-- ==============================================================
     MODAL CONVERSOR DE FICHA (FICHA A SIMPLE ⇄ FICHA B COMPLEJA)
     ============================================================== -->
<div id="sheet-converter-modal"
  x-data="{
    get summary() {
      const m = $store.characters.sheetConverterModal;
      if (!m?.isOpen) return null;
      return $store.characters.getConversionSummary(m.charId, m.targetType);
    },
    get targetChar() {
      const m = $store.characters.sheetConverterModal;
      if (!m?.charId) return $store.characters.active;
      return $store.characters.list.find(c => c.id === m.charId) || $store.characters.active;
    }
  }"
  x-show="$store.characters.sheetConverterModal?.isOpen"
  x-cloak
  x-transition:enter="transition ease-out duration-150"
  x-transition:enter-start="opacity-0"
  x-transition:enter-end="opacity-100"
  x-transition:leave="transition ease-in duration-100"
  x-transition:leave-start="opacity-100"
  x-transition:leave-end="opacity-0"
  class="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-sheet-converter-title"
  @keydown.escape.window="$store.characters.closeSheetConverterModal()"
  @click.self="$store.characters.closeSheetConverterModal()">

  <div class="w-full max-w-md border shadow-2xl overflow-hidden my-auto"
    style="background-color: var(--bg-panel); border-color: var(--border-custom); color: var(--text-primary);">

    <!-- Cabecera compacta -->
    <div class="flex items-center justify-between gap-3 px-5 py-4 border-b"
      style="border-color: var(--border-subtle); background-color: var(--bg-panel-elevated);">
      <div class="min-w-0">
        <h2 id="modal-sheet-converter-title" class="text-base font-bold tracking-wide truncate"
          style="font-family: var(--font-display, var(--font-title, serif)); color: var(--text-primary);">
          Cambiar formato de ficha
        </h2>
        <p class="text-xs truncate mt-0.5" style="color: var(--text-secondary);"
          x-text="summary?.charName || 'Sin Nombre'"></p>
      </div>
      <button type="button"
        @click="$store.characters.closeSheetConverterModal()"
        class="p-1.5 border cursor-pointer transition-opacity hover:opacity-80 shrink-0"
        style="border-color: var(--border-subtle); background-color: var(--bg-panel); color: var(--text-secondary);"
        title="Cerrar (Esc)"
        aria-label="Cerrar conversor de ficha">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>

    <!-- Cuerpo esencial -->
    <div class="p-5 space-y-4">

      <!-- Cambio de formato en una sola línea visual -->
      <div class="flex items-center justify-between gap-2.5 p-3 border"
        style="background-color: var(--bg-panel-elevated); border-color: var(--border-subtle);">
        <div class="min-w-0 flex-1">
          <span class="block text-[10px] font-mono uppercase tracking-wider" style="color: var(--text-secondary);">Actual</span>
          <span class="block text-sm font-semibold truncate" style="color: var(--text-primary);"
            x-text="summary ? $store.characters.getSheetTypeMeta(summary.sourceType).name : 'Ficha A · Simple'"></span>
        </div>

        <svg class="w-4 h-4 shrink-0" style="color: var(--accent);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5 12h14"></path>
          <path d="m12 5 7 7-7 7"></path>
        </svg>

        <div class="min-w-0 flex-1 text-right">
          <span class="block text-[10px] font-mono uppercase tracking-wider font-semibold" style="color: var(--accent);">Nuevo</span>
          <span class="block text-sm font-bold truncate" style="color: var(--text-primary);"
            x-text="summary ? $store.characters.getSheetTypeMeta(summary.targetType).name : 'Ficha B · Compleja'"></span>
        </div>
      </div>

      <!-- Una sola línea clara sobre los datos -->
      <p class="text-xs leading-relaxed" style="color: var(--text-secondary);"
        x-text="summary?.targetType === 'classic'
          ? 'Se mantendrán todos tus datos actuales y podrás volver a Ficha A cuando quieras.'
          : 'Se mantendrán tus datos actuales. Los campos extra de Ficha B quedan guardados por si decides volver.'"></p>

      <!-- Aviso solo si la ficha está bloqueada -->
      <div x-show="targetChar?.isLocked"
        class="p-2.5 border text-xs flex items-center gap-2"
        style="border-color: rgba(245, 158, 11, 0.45); background-color: rgba(245, 158, 11, 0.1); color: #fcd34d;">
        <i data-lucide="lock" class="w-3.5 h-3.5 shrink-0"></i>
        <span>Ficha bloqueada: usa <strong>Convertir en copia</strong> o desbloquéala primero.</span>
      </div>

    </div>

    <!-- Pie de Acciones -->
    <div class="px-5 py-3.5 border-t flex items-center justify-between gap-2 flex-wrap"
      style="border-color: var(--border-subtle); background-color: var(--bg-panel-elevated);">
      <button type="button"
        @click="$store.characters.closeSheetConverterModal()"
        class="souls-btn text-xs py-1.5 px-3 cursor-pointer">
        Cancelar
      </button>

      <div class="flex items-center gap-2">
        <button id="btn-convert-sheet-copy" type="button"
          @click="$store.characters.confirmSheetConversion({ createCopy: true })"
          class="souls-btn text-xs py-1.5 px-3 cursor-pointer"
          title="Crea una copia convertida y deja la ficha actual intacta">
          En copia
        </button>

        <button id="btn-convert-sheet-confirm" type="button"
          :disabled="targetChar?.isLocked"
          :class="targetChar?.isLocked ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'"
          @click="$store.characters.confirmSheetConversion({ createCopy: false })"
          class="souls-btn souls-btn-primary text-xs py-1.5 px-3.5 font-semibold">
          <span x-text="summary ? 'Pasar a ' + $store.characters.getSheetTypeMeta(summary.targetType).code : 'Convertir'"></span>
        </button>
      </div>
    </div>

  </div>
</div>`;
}
