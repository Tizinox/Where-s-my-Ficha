/**
 * @file src/ui/views/tierlist/tierlistMultiselectBar.ts
 * Barra flotante compacta de 1 sola línea para acciones sobre personajes seleccionados.
 * Cuando los rangos tienen nombres largos o son muchos, se agrupan en un desplegable "Mover a rango"
 * para no tapar la pantalla.
 */

export function renderTierlistMultiselectBar(): string {
  return `<!-- ══════════════════════════════════════════════════════════════════════════
     BARRA FLOTANTE COMPACTA: SELECCIÓN DE OPERATIVOS
     ══════════════════════════════════════════════════════════════════════════ -->
<div
  x-data="{ moveMenuOpen: false, connectMenuOpen: false, scopeMenuOpen: false }"
  x-effect="if ($store.tierlist.selectedCount === 0) { moveMenuOpen = false; connectMenuOpen = false; scopeMenuOpen = false; }"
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
  class="pointer-events-auto w-fit max-w-full px-3 py-2 rounded-2xl backdrop-blur-xl border flex flex-wrap items-center justify-center gap-2 transition-all overflow-visible"
  :style="$store.tierlist.getMultiselectBarStyle()">

  <!-- Contador compacto + Deseleccionar -->
  <div class="flex items-center gap-1.5 shrink-0">
    <span class="h-8 px-2.5 rounded-xl border flex items-center gap-1.5 text-xs font-mono font-bold"
      :style="$store.tierlist.getMultiselectIconBoxStyle()">
      <span class="font-title text-sm font-black text-white leading-none" x-text="$store.tierlist.selectedCount"></span>
      <span class="text-[10px] uppercase tracking-wider hidden sm:inline"
        :style="\`color: \${$store.tierlist.getMultiselectAccentColor()};\`">sel.</span>
    </span>

    <button type="button" @click="$store.tierlist.clearSelectedCharacters()"
      class="w-8 h-8 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/50 text-slate-400 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
      title="Deseleccionar todo (Esc)"
      aria-label="Deseleccionar todo">
      <i data-lucide="x" class="w-3.5 h-3.5"></i>
    </button>
  </div>

  <div class="h-5 w-px bg-white/15 shrink-0"></div>

  <!-- Mover a rango: chips compactos si son cortos (S/A/B/C/D), desplegable si son nombres largos -->
  <template x-if="!$store.tierlist.hasLongTierLabels && $store.tierlist.tiers.length <= 7">
    <div class="flex flex-wrap items-center justify-center gap-1 shrink-0 max-w-full">
      <template x-for="tier in $store.tierlist.tiers" :key="tier.id">
        <button type="button" @click="$store.tierlist.assignSelectedCharacters(tier.id)"
          class="min-w-[32px] h-8 px-2.5 rounded-lg flex items-center justify-center text-center transition-transform hover:scale-105 active:scale-95 cursor-pointer border border-white/25 text-white font-title font-black uppercase text-sm leading-none"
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
        @click="moveMenuOpen = !moveMenuOpen; connectMenuOpen = false; scopeMenuOpen = false; $nextTick(() => $store.tierlist.refreshIcons())"
        class="h-8 px-3 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer hover:brightness-110"
        :style="\`background-color: rgba(\${$store.tierlist.getMultiselectRgbChannels()}, 0.18); border-color: rgba(\${$store.tierlist.getMultiselectRgbChannels()}, 0.5); color: #ffffff;\`"
        title="Elegir a qué rango mover los seleccionados">
        <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 shrink-0"
          :style="\`color: \${$store.tierlist.getMultiselectAccentColor()};\`"></i>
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
        style="background-color: #0b0f19 !important;">
        <div class="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold border-b border-white/10">
          Mover <span x-text="$store.tierlist.selectedCount"></span> a rango:
        </div>
        <template x-for="tier in $store.tierlist.tiers" :key="tier.id">
          <button type="button"
            @click="$store.tierlist.assignSelectedCharacters(tier.id); moveMenuOpen = false"
            class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center gap-2.5 transition-colors cursor-pointer group">
            <span class="w-3 h-3 rounded-sm shrink-0 border border-white/30"
              :style="\`background: \${$store.tierlist.getTierBackground(tier)};\`"></span>
            <span class="text-xs font-title font-bold uppercase tracking-wide text-slate-100 group-hover:text-white truncate flex-1"
              x-text="tier.label"></span>
          </button>
        </template>
      </div>
    </div>
  </template>

  <!-- Conectores en bloque (desplegable compacto solo si hay 2+ seleccionados en el mismo tier) -->
  <template x-if="$store.tierlist.getSelectedCharactersTierInfo()">
    <div class="relative shrink-0" @click.outside="connectMenuOpen = false">
      <button type="button"
        @click="connectMenuOpen = !connectMenuOpen; moveMenuOpen = false; scopeMenuOpen = false"
        class="h-8 px-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white text-xs font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer"
        title="Intercalar conectores entre los operativos seleccionados">
        <span>Conectar</span>
        <i data-lucide="chevron-up" class="w-3 h-3 opacity-70 transition-transform duration-150"
          :class="connectMenuOpen ? 'rotate-180' : ''"></i>
      </button>

      <div x-show="connectMenuOpen" x-cloak
        x-transition:enter="transition ease-out duration-150"
        x-transition:enter-start="opacity-0 translate-y-2 scale-95"
        x-transition:enter-end="opacity-100 translate-y-0 scale-100"
        class="tierlist-dropdown-surface absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 rounded-xl border shadow-2xl z-50 w-44 space-y-1.5"
        style="background-color: #0b0f19 !important;">
        <div class="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold px-1">
          Intercalar entre sí
        </div>
        <div class="grid grid-cols-4 gap-1">
          <button type="button" @click="$store.tierlist.interleaveOperatorBetweenSelected('op_gt'); connectMenuOpen = false"
            class="h-7 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-300 border border-emerald-500/40 font-mono font-black text-xs cursor-pointer"
            title="Mayor que (>)">&gt;</button>
          <button type="button" @click="$store.tierlist.interleaveOperatorBetweenSelected('op_eq'); connectMenuOpen = false"
            class="h-7 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 border border-cyan-500/40 font-mono font-black text-xs cursor-pointer"
            title="Equivalente (=)">=</button>
          <button type="button" @click="$store.tierlist.interleaveOperatorBetweenSelected('op_approx'); connectMenuOpen = false"
            class="h-7 rounded-lg bg-sky-500/20 hover:bg-sky-500/40 text-sky-300 border border-sky-500/40 font-mono font-black text-xs cursor-pointer"
            title="Aproximado (≈)">≈</button>
          <button type="button" @click="$store.tierlist.interleaveOperatorBetweenSelected('op_gte'); connectMenuOpen = false"
            class="h-7 rounded-lg bg-sky-500/20 hover:bg-sky-500/40 text-sky-300 border border-sky-500/40 font-mono font-black text-xs cursor-pointer"
            title="Mayor o igual (≥)">≥</button>
          <button type="button" @click="$store.tierlist.interleaveOperatorBetweenSelected('op_dash'); connectMenuOpen = false"
            class="h-7 rounded-lg bg-slate-500/20 hover:bg-slate-500/40 text-slate-300 border border-slate-500/40 font-mono font-black text-xs cursor-pointer"
            title="Raya (—)">—</button>
          <button type="button" @click="$store.tierlist.interleaveOperatorBetweenSelected('op_slash'); connectMenuOpen = false"
            class="h-7 rounded-lg bg-slate-500/20 hover:bg-slate-500/40 text-slate-200 border border-slate-400/40 font-mono font-black text-xs cursor-pointer"
            title="Barra (/)">/</button>
          <button type="button" @click="$store.tierlist.interleaveOperatorBetweenSelected('op_hr'); connectMenuOpen = false"
            class="h-7 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 border border-cyan-500/40 font-mono font-black text-[10px] cursor-pointer"
            title="Línea divisoria">───</button>
          <button type="button" @click="$store.tierlist.interleaveOperatorBetweenSelected('op_matchup'); connectMenuOpen = false"
            class="h-7 rounded-lg bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-500/40 font-mono font-black text-xs cursor-pointer"
            title="Matchup dependiente (⇄)">⇄</button>
        </div>
      </div>
    </div>
  </template>

  <!-- Alcance de Invitados seleccionados (solo aparece si hay 1+ invitado manual seleccionado) -->
  <template x-if="$store.tierlist.selectedManualGuestCount > 0">
    <div class="relative shrink-0" @click.outside="scopeMenuOpen = false">
      <button type="button"
        @click="scopeMenuOpen = !scopeMenuOpen; moveMenuOpen = false; connectMenuOpen = false; $nextTick(() => $store.tierlist.refreshIcons())"
        class="h-8 px-2.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/40 text-violet-200 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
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
        style="background-color: #0b0f19 !important;">
        <div class="px-2 py-1 text-[10px] uppercase tracking-wider text-slate-400 font-bold border-b border-white/10">
          Alcance (<span x-text="$store.tierlist.selectedManualGuestCount"></span>)
        </div>
        <button type="button"
          @click="$store.tierlist.setSelectedGuestsScope('list'); scopeMenuOpen = false"
          class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-violet-500/20 flex items-center justify-between gap-2 transition-colors cursor-pointer"
          :class="$store.tierlist.selectedManualGuestScopeSummary === 'list' ? 'bg-violet-500/20 text-violet-200 font-bold' : 'text-slate-200'">
          <span class="flex items-center gap-2 min-w-0">
            <i data-lucide="lock" class="w-3.5 h-3.5 text-violet-400 shrink-0"></i>
            <span class="truncate">Solo esta Tier List</span>
          </span>
          <i x-show="$store.tierlist.selectedManualGuestScopeSummary === 'list'" data-lucide="check" class="w-3.5 h-3.5 text-violet-300 shrink-0"></i>
        </button>
        <button type="button"
          @click="$store.tierlist.setSelectedGuestsScope('global'); scopeMenuOpen = false"
          class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-cyan-500/20 flex items-center justify-between gap-2 transition-colors cursor-pointer"
          :class="$store.tierlist.selectedManualGuestScopeSummary === 'global' ? 'bg-cyan-500/20 text-cyan-200 font-bold' : 'text-slate-200'">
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
    class="h-8 px-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white text-xs font-mono font-bold flex items-center justify-center transition-colors cursor-pointer shrink-0"
    title="Devolver los seleccionados al banco de reserva">
    <span>Al Banco</span>
  </button>

  <div class="h-5 w-px bg-white/15 shrink-0"></div>

  <!-- Eliminar seleccionados -->
  <button type="button" @click="$store.tierlist.confirmDeleteSelectedCharacters()"
    class="h-8 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 hover:border-rose-400 text-rose-300 hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
    title="Eliminar operativos seleccionados">
    <i data-lucide="trash-2" class="w-3.5 h-3.5 text-rose-400"></i>
    <span class="hidden sm:inline">Eliminar</span>
  </button>

</div>
</div>
`;
}
