/**
 * @file src/ui/views/tierlist/tierlistMultiselectBar.ts
 * Barra flotante compacta de 1 sola línea para acciones sobre personajes seleccionados.
 * Botones planos sin cajas ni marcos internos para una lectura limpia y sin ruido visual.
 */

export function renderTierlistMultiselectBar(): string {
  return `<!-- ══════════════════════════════════════════════════════════════════════════
     BARRA FLOTANTE COMPACTA: SELECCIÓN DE OPERATIVOS
     ══════════════════════════════════════════════════════════════════════════ -->
<div
  x-data="{ moveMenuOpen: false, connectMenuOpen: false, badgesMenuOpen: false, scopeMenuOpen: false }"
  x-effect="if ($store.tierlist.selectedCount === 0) { moveMenuOpen = false; connectMenuOpen = false; badgesMenuOpen = false; scopeMenuOpen = false; }"
  x-show="$store.tierlist.selectedCount > 0"
  x-cloak
  @keydown.escape.window="$store.tierlist.clearSelectedCharacters()"
  x-transition:enter="transition cubic-bezier(0.16, 1, 0.3, 1) duration-200"
  x-transition:enter-start="opacity-0 translate-y-6 scale-95"
  x-transition:enter-end="opacity-100 translate-y-0 scale-100"
  x-transition:leave="transition cubic-bezier(0.16, 1, 0.3, 1) duration-150"
  x-transition:leave-start="opacity-100 translate-y-0 scale-100"
  x-transition:leave-end="opacity-0 translate-y-6 scale-95"
  class="fixed inset-x-0 z-50 flex justify-center px-3 pointer-events-none select-none"
  :class="[
    $store.tierlist.selectedCount > 0 ? '' : 'hidden',
    $store.tierlist.isZenMode ? 'bottom-5' : 'bottom-[4.25rem] md:bottom-5'
  ]">
<div id="tierlist-multiselect-floating-bar"
  class="pointer-events-auto w-fit max-w-full px-3 py-1.5 rounded-xl backdrop-blur-xl border flex flex-wrap items-center justify-center gap-1.5 transition-all overflow-visible"
  :style="$store.tierlist.getMultiselectBarStyle()">

  <!-- Contador compacto + Deseleccionar (sin cajas contenedoras) -->
  <div class="flex items-center gap-1 shrink-0">
    <span class="h-8 px-1.5 flex items-center gap-1 text-xs font-mono font-bold">
      <span class="font-title text-sm font-black text-white leading-none" x-text="$store.tierlist.selectedCount"></span>
      <span class="text-[10px] uppercase tracking-wider hidden sm:inline"
        :style="\`color: \${$store.tierlist.getMultiselectAccentColor()};\`">sel.</span>
    </span>

    <button type="button" @click="$store.tierlist.clearSelectedCharacters()"
      class="wiki-flat-btn !px-1.5 h-8 !text-slate-400 hover:!text-rose-300 shrink-0"
      title="Deseleccionar todo (Esc)"
      aria-label="Deseleccionar todo">
      <i data-lucide="x" class="w-3.5 h-3.5"></i>
    </button>
  </div>

  <div class="h-4 w-px bg-white/15 shrink-0"></div>

  <!-- Mover a rango: chips compactos si son cortos (S/A/B/C/D), desplegable si son nombres largos -->
  <template x-if="!$store.tierlist.hasLongTierLabels && $store.tierlist.tiers.length <= 7">
    <div class="flex flex-wrap items-center justify-center gap-1 shrink-0 max-w-full">
      <template x-for="tier in $store.tierlist.tiers" :key="tier.id">
        <button type="button" @click="$store.tierlist.assignSelectedCharacters(tier.id)"
          class="min-w-[30px] h-7 px-2 rounded-md flex items-center justify-center text-center transition-transform hover:scale-105 active:scale-95 cursor-pointer text-white font-title font-black uppercase text-sm leading-none"
          :style="\`background: \${$store.tierlist.getTierBackground(tier)};\`"
          :title="\`Mover \${$store.tierlist.selectedCount} a Rango \${tier.label}\`">
          <span class="pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" x-text="tier.label"></span>
        </button>
      </template>
    </div>
  </template>

  <template x-if="$store.tierlist.hasLongTierLabels || $store.tierlist.tiers.length > 7">
    <div class="relative shrink-0" @click.outside="moveMenuOpen = false">
      <button type="button"
        @click="moveMenuOpen = !moveMenuOpen; connectMenuOpen = false; badgesMenuOpen = false; scopeMenuOpen = false; $nextTick(() => $store.tierlist.refreshIcons())"
        class="wiki-flat-btn h-8 !px-2 text-xs font-mono font-bold !text-white hover:brightness-110"
        title="Elegir a qué rango mover los seleccionados">
        <span>Mover a</span>
        <i data-lucide="chevron-up" class="w-3.5 h-3.5 opacity-75 transition-transform duration-150"
          :class="moveMenuOpen ? 'rotate-180' : ''"></i>
      </button>

      <!-- Lista desplegable hacia arriba con todos los rangos -->
      <div x-show="moveMenuOpen" x-cloak
        x-transition:enter="transition ease-out duration-150"
        x-transition:enter-start="opacity-0 translate-y-2 scale-95"
        x-transition:enter-end="opacity-100 translate-y-0 scale-100"
        x-transition:leave="transition ease-in duration-100"
        x-transition:leave-start="opacity-100 translate-y-0 scale-100"
        x-transition:leave-end="opacity-0 translate-y-2 scale-95"
        class="tierlist-dropdown-surface absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 max-w-[85vw] max-h-64 overflow-y-auto custom-scrollbar p-1.5 rounded-xl border shadow-2xl space-y-1 z-50"
        style="background-color: var(--bg-panel, #14161d) !important; border-color: var(--border-custom, rgba(255,255,255,0.14));">
        <div class="px-2 py-1 text-[10px] font-mono uppercase tracking-wider font-bold border-b"
          style="color: var(--text-secondary, #94a3b8); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
          Mover <span x-text="$store.tierlist.selectedCount"></span> a rango:
        </div>
        <template x-for="tier in $store.tierlist.tiers" :key="tier.id">
          <button type="button"
            @click="$store.tierlist.assignSelectedCharacters(tier.id); moveMenuOpen = false"
            class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center gap-2.5 transition-colors cursor-pointer group">
            <span class="w-3 h-3 rounded-sm shrink-0 border border-white/25"
              :style="\`background: \${$store.tierlist.getTierBackground(tier)};\`"></span>
            <span class="text-xs font-title font-bold uppercase tracking-wide text-slate-100 group-hover:text-white truncate flex-1"
              x-text="tier.label"></span>
          </button>
        </template>
      </div>
    </div>
  </template>

  <!-- Insignias en lote (aparece si hay 1+ personajes seleccionados en el tablero y las herramientas están habilitadas) -->
  <template x-if="$store.settings.enableTierlistToolbox && $store.tierlist.getSelectedBoardCharacterIds().length > 0">
    <div class="relative shrink-0" @click.outside="badgesMenuOpen = false">
      <button type="button"
        @click="badgesMenuOpen = !badgesMenuOpen; moveMenuOpen = false; connectMenuOpen = false; scopeMenuOpen = false; $nextTick(() => $store.tierlist.refreshIcons())"
        class="wiki-flat-btn h-8 !px-2 text-xs font-mono font-bold !text-slate-200 hover:!text-white"
        title="Asignar o quitar insignias a los seleccionados">
        <span>Insignias</span>
        <i data-lucide="chevron-up" class="w-3 h-3 opacity-70 transition-transform duration-150"
          :class="badgesMenuOpen ? 'rotate-180' : ''"></i>
      </button>

      <div x-show="badgesMenuOpen" x-cloak
        x-transition:enter="transition ease-out duration-150"
        x-transition:enter-start="opacity-0 translate-y-2 scale-95"
        x-transition:enter-end="opacity-100 translate-y-0 scale-100"
        class="tierlist-dropdown-surface absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 rounded-xl border shadow-2xl z-50 w-56 space-y-2"
        style="background-color: var(--bg-panel, #14161d) !important; border-color: var(--border-custom, rgba(255,255,255,0.14));">
        <div class="text-[10px] font-mono uppercase tracking-wider font-bold px-1"
          style="color: var(--text-secondary, #94a3b8);">
          Aplicar insignia
        </div>
        <div class="flex flex-wrap gap-1 max-h-40 overflow-y-auto custom-scrollbar">
          <template x-for="b in $store.tierlist.getBatchBadgeTools()" :key="'batch-b-' + b.id">
            <button type="button"
              @click="$store.tierlist.toggleModifierForMultiple($store.tierlist.getSelectedBoardCharacterIds(), b.id, true); $store.tierlist.recordRecentTool(b.id)"
              class="min-w-[34px] h-7 px-1.5 rounded-lg font-mono font-black text-xs cursor-pointer transition-colors hover:bg-white/10"
              :style="{ color: b.color }"
              :title="b.name"
              x-text="b.symbol"></button>
          </template>
        </div>
        <div class="pt-1.5 border-t flex items-center justify-between gap-1"
          style="border-color: var(--border-subtle, rgba(255,255,255,0.08));">
          <button type="button"
            @click="$store.tierlist.clearModifiersForMultiple($store.tierlist.getSelectedBoardCharacterIds()); badgesMenuOpen = false"
            class="wiki-flat-btn is-danger !py-1 !px-1.5 text-[11px] w-full justify-center">
            <i data-lucide="badge-x" class="w-3.5 h-3.5"></i>
            <span>Quitar insignias</span>
          </button>
        </div>
      </div>
    </div>
  </template>

  <!-- Conectores y Agrupación en bloque (2+ seleccionados en el mismo tier; incluye conectores propios y [ ] / ( )) -->
  <template x-if="$store.tierlist.getSelectedCharactersTierInfo()">
    <div class="relative shrink-0" @click.outside="connectMenuOpen = false">
      <button type="button"
        @click="connectMenuOpen = !connectMenuOpen; moveMenuOpen = false; badgesMenuOpen = false; scopeMenuOpen = false"
        class="wiki-flat-btn h-8 !px-2 text-xs font-mono font-bold !text-slate-200 hover:!text-white"
        title="Intercalar conectores o englobar los operativos seleccionados">
        <span>Conectar</span>
        <i data-lucide="chevron-up" class="w-3 h-3 opacity-70 transition-transform duration-150"
          :class="connectMenuOpen ? 'rotate-180' : ''"></i>
      </button>

      <div x-show="connectMenuOpen" x-cloak
        x-transition:enter="transition ease-out duration-150"
        x-transition:enter-start="opacity-0 translate-y-2 scale-95"
        x-transition:enter-end="opacity-100 translate-y-0 scale-100"
        class="tierlist-dropdown-surface absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 rounded-xl border shadow-2xl z-50 w-56 space-y-2"
        style="background-color: var(--bg-panel, #14161d) !important; border-color: var(--border-custom, rgba(255,255,255,0.14));">
        <div class="text-[10px] font-mono uppercase tracking-wider font-bold px-1"
          style="color: var(--text-secondary, #94a3b8);">
          Intercalar entre sí
        </div>
        <div class="flex flex-wrap gap-1 max-h-36 overflow-y-auto custom-scrollbar">
          <template x-for="op in $store.tierlist.getBatchRowTools()" :key="'batch-op-' + op.id">
            <button type="button"
              @click="$store.tierlist.interleaveOperatorBetweenSelected(op.id); $store.tierlist.recordRecentTool(op.id); connectMenuOpen = false"
              class="min-w-[34px] h-7 px-1.5 rounded-lg font-mono font-black text-xs cursor-pointer transition-colors hover:bg-white/10"
              :style="{ color: op.color }"
              :title="op.name"
              x-text="op.symbol"></button>
          </template>
        </div>

        <div class="pt-1.5 border-t space-y-1" style="border-color: var(--border-subtle, rgba(255,255,255,0.08));">
          <div class="text-[10px] font-mono uppercase tracking-wider font-bold px-1"
            style="color: var(--text-secondary, #94a3b8);">
            Englobar bloque
          </div>
          <div class="grid grid-cols-2 gap-1">
            <button type="button" @click="$store.tierlist.wrapSelectedWithPair('bracket'); connectMenuOpen = false"
              class="wiki-flat-btn !py-1 !px-2 text-[11px] justify-center font-mono font-bold text-sky-300"
              title="Rodea los seleccionados con [ y ]">[ Paquete ]</button>
            <button type="button" @click="$store.tierlist.wrapSelectedWithPair('paren'); connectMenuOpen = false"
              class="wiki-flat-btn !py-1 !px-2 text-[11px] justify-center font-mono font-bold text-purple-300"
              title="Rodea los seleccionados con ( y )">( Condición )</button>
          </div>
        </div>
      </div>
    </div>
  </template>

  <!-- Alcance de Invitados seleccionados (solo aparece si hay 1+ invitado manual seleccionado) -->
  <template x-if="$store.tierlist.selectedManualGuestCount > 0">
    <div class="relative shrink-0" @click.outside="scopeMenuOpen = false">
      <button type="button"
        @click="scopeMenuOpen = !scopeMenuOpen; moveMenuOpen = false; connectMenuOpen = false; badgesMenuOpen = false; $nextTick(() => $store.tierlist.refreshIcons())"
        class="wiki-flat-btn h-8 !px-2 text-xs font-mono font-bold !text-slate-200 hover:!text-white"
        title="Cambiar si los invitados seleccionados aparecen solo en esta Tier List o en todas">
        <span x-show="$store.tierlist.selectedManualGuestScopeSummary === 'global'" x-cloak class="inline-flex items-center justify-center shrink-0">
          <i data-lucide="globe" class="w-3.5 h-3.5 text-cyan-300"></i>
        </span>
        <span x-show="$store.tierlist.selectedManualGuestScopeSummary !== 'global'" class="inline-flex items-center justify-center shrink-0">
          <i data-lucide="lock" class="w-3.5 h-3.5 text-violet-300"></i>
        </span>
        <span class="hidden sm:inline"
          x-text="$store.tierlist.selectedManualGuestScopeSummary === 'list'
            ? 'Solo aquí'
            : ($store.tierlist.selectedManualGuestScopeSummary === 'global' ? 'Global' : 'Alcance')"></span>
        <i data-lucide="chevron-up" class="w-3 h-3 opacity-70 transition-transform duration-150"
          :class="scopeMenuOpen ? 'rotate-180' : ''"></i>
      </button>

      <div x-show="scopeMenuOpen" x-cloak
        x-transition:enter="transition ease-out duration-150"
        x-transition:enter-start="opacity-0 translate-y-2 scale-95"
        x-transition:enter-end="opacity-100 translate-y-0 scale-100"
        class="tierlist-dropdown-surface absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-1.5 rounded-xl border shadow-2xl z-50 w-56 space-y-1 text-xs font-mono"
        style="background-color: var(--bg-panel, #14161d) !important; border-color: var(--border-custom, rgba(255,255,255,0.14));">
        <div class="px-2 py-1 text-[10px] uppercase tracking-wider font-bold border-b"
          style="color: var(--text-secondary, #94a3b8); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
          Alcance <span class="opacity-65 tabular-nums ml-0.5" x-text="$store.tierlist.selectedManualGuestCount"></span>
        </div>
        <button type="button"
          @click="$store.tierlist.setSelectedGuestsScope('list'); scopeMenuOpen = false"
          class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center justify-between gap-2 transition-colors cursor-pointer"
          :class="$store.tierlist.selectedManualGuestScopeSummary === 'list' ? 'bg-violet-500/15 text-violet-200 font-bold' : 'text-slate-200'">
          <span class="flex items-center gap-2 min-w-0">
            <i data-lucide="lock" class="w-3.5 h-3.5 text-violet-400 shrink-0"></i>
            <span class="truncate">Solo esta Tier List</span>
          </span>
          <i x-show="$store.tierlist.selectedManualGuestScopeSummary === 'list'" data-lucide="check" class="w-3.5 h-3.5 text-violet-300 shrink-0"></i>
        </button>
        <button type="button"
          @click="$store.tierlist.setSelectedGuestsScope('global'); scopeMenuOpen = false"
          class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center justify-between gap-2 transition-colors cursor-pointer"
          :class="$store.tierlist.selectedManualGuestScopeSummary === 'global' ? 'bg-cyan-500/15 text-cyan-200 font-bold' : 'text-slate-200'">
          <span class="flex items-center gap-2 min-w-0">
            <i data-lucide="globe" class="w-3.5 h-3.5 text-cyan-400 shrink-0"></i>
            <span class="truncate">Todas las Tier Lists</span>
          </span>
          <i x-show="$store.tierlist.selectedManualGuestScopeSummary === 'global'" data-lucide="check" class="w-3.5 h-3.5 text-cyan-300 shrink-0"></i>
        </button>
      </div>
    </div>
  </template>

  <!-- Devolver al Banco -->
  <button type="button" @click="$store.tierlist.unassignSelectedCharacters()"
    class="wiki-flat-btn h-8 !px-2 text-xs font-mono font-bold !text-slate-200 hover:!text-white shrink-0"
    title="Devolver los seleccionados al banco de reserva">
    <span>Al Banco</span>
  </button>

  <div class="h-4 w-px bg-white/15 shrink-0"></div>

  <!-- Eliminar seleccionados -->
  <button type="button" @click="$store.tierlist.confirmDeleteSelectedCharacters()"
    class="wiki-flat-btn h-8 !px-2 text-xs font-mono font-bold !text-rose-400 hover:!text-rose-200 shrink-0"
    title="Eliminar operativos seleccionados">
    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
    <span class="hidden sm:inline">Eliminar</span>
  </button>

</div>
</div>
`;
}
