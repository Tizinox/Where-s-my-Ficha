/**
 * @file src/ui/views/tierlist/tierlistHeader.ts
 */

export function renderTierlistHeader(): string {
  return `<!-- ──── Header de la Tier List (Cyber Command Header) ──── -->
<div
  class="tierlist-cyber-panel relative z-30 w-full p-4 sm:p-5 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">

  <!-- Lado Izquierdo: Emblema Temático, Título Editable y Chips Informativos -->
  <div class="flex items-center gap-4 flex-1 min-w-0">
    <!-- Emblema / Selector de Ícono con Soporte para Imagen Personalizada o Icono Vectorial -->
    <button type="button" @click="$store.tierlist.openIconPicker()"
      class="group/ic relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center shrink-0 border-2 border-amber-400/40 bg-gradient-to-br from-amber-400/20 via-amber-500/10 to-transparent text-amber-300 hover:border-amber-400 hover:scale-105 shadow-[0_0_20px_rgba(251,191,36,0.3)] transition-all cursor-pointer overflow-hidden"
      title="Personalizar el emblema de esta Tier List (Subir imagen propia o elegir ícono)">

      <!-- Si tiene imagen personalizada cargada -->
      <template x-if="$store.tierlist.customIconUrl">
        <div class="w-full h-full overflow-hidden rounded-xl flex items-center justify-center relative">
          <img :src="$store.tierlist.customIconUrl"
            class="w-full h-full pointer-events-none transition-transform"
            :style="$store.tierlist.getCustomIconStyle()" alt="Emblema" />
        </div>
      </template>

      <!-- Si usa un ícono estándar de Lucide -->
      <template x-if="!$store.tierlist.customIconUrl">
        <div class="flex items-center justify-center">
          <i :data-lucide="$store.tierlist.icon || 'trophy'"
            class="w-7 h-7 transition-transform group-hover/ic:scale-110 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"></i>
        </div>
      </template>

      <!-- Badge lápiz de edición -->
      <span
        class="absolute bottom-1 right-1 w-4 h-4 rounded-md bg-black/90 border border-amber-400/80 text-amber-300 flex items-center justify-center text-[9px] shadow-sm z-10">
        <i data-lucide="pencil" class="w-2.5 h-2.5"></i>
      </span>
    </button>

    <!-- Título Editable y Estadísticas -->
    <div class="min-w-0 flex-1 space-y-1">
      <div class="flex items-center gap-2.5 flex-nowrap">
        <input type="text" x-model="$store.tierlist.title" @change="$store.tierlist.saveState()"
          class="font-title text-2xl sm:text-3xl font-black uppercase tracking-wider text-white bg-transparent border-b-2 border-transparent hover:border-white/20 focus:border-cyan-400 focus:bg-white/[0.03] transition-all px-1.5 py-0.5 rounded-lg w-full min-w-0 placeholder-white/30"
          title="Haz clic para renombrar esta Tier List" placeholder="Nombre de la Tier List..." />
      </div>

      <!-- Metadatos / Chips Informativos -->
      <div class="flex items-center gap-3 text-xs font-mono text-slate-400 flex-wrap">
        <span class="flex items-center gap-1 text-slate-300">
          <i data-lucide="layers" class="w-3.5 h-3.5 text-cyan-400"></i>
          <strong class="text-white" x-text="$store.tierlist.tiers.length"></strong> <span
            class="text-slate-400">rangos</span>
        </span>
        <span class="text-white/20">•</span>
        <span class="flex items-center gap-1 text-slate-300">
          <i data-lucide="check-circle" class="w-3.5 h-3.5 text-emerald-400"></i>
          <strong class="text-white" x-text="$store.tierlist.assignedCount"></strong> <span
            class="text-slate-400">clasificados</span>
        </span>
        <span class="text-white/20">•</span>
        <span class="flex items-center gap-1 text-slate-300">
          <i data-lucide="users" class="w-3.5 h-3.5 text-purple-400"></i>
          <strong class="text-white" x-text="$store.tierlist.totalUnassignedCount"></strong> <span
            class="text-slate-400">en reserva</span>
        </span>
      </div>
    </div>
  </div>

  <!-- Lado Derecho: Barra de Comandos plana sin marcos (Historial │ Lista y Estilo │ Navegación) -->
  <div class="flex items-center gap-1.5 shrink-0 flex-wrap">

    <!-- Grupo 1: Historial (Deshacer / Rehacer) -->
    <div class="inline-flex items-center gap-0.5">
      <button type="button" @click="$store.tierlist.undo()"
        :disabled="!$store.tierlist.undoStack || $store.tierlist.undoStack.length === 0"
        class="wiki-flat-btn !px-2 disabled:opacity-30 disabled:cursor-not-allowed"
        title="Deshacer último cambio (Ctrl + Z)" aria-label="Deshacer">
        <i data-lucide="undo-2" class="w-4 h-4"></i>
      </button>
      <button type="button" @click="$store.tierlist.redo()"
        :disabled="!$store.tierlist.redoStack || $store.tierlist.redoStack.length === 0"
        class="wiki-flat-btn !px-2 disabled:opacity-30 disabled:cursor-not-allowed"
        title="Rehacer cambio (Ctrl + Y)" aria-label="Rehacer">
        <i data-lucide="redo-2" class="w-4 h-4"></i>
      </button>
    </div>

    <div class="hidden sm:block h-4 w-px bg-white/10 mx-0.5 shrink-0"></div>

    <!-- Grupo 2: Gestión de Lista y Apariencia -->
    <div class="inline-flex items-center gap-1">
      <!-- 1. Botón: Mis Listas -->
      <button type="button" @click="$store.tierlist.openListsModal()"
        class="wiki-flat-btn is-primary"
        title="Ver, cambiar y gestionar todas mis Tier Lists guardadas">
        <i data-lucide="folder-kanban" class="w-4 h-4 shrink-0"></i>
        <span class="hidden sm:inline">Mis Listas</span>
        <span class="text-[10.5px] font-mono opacity-80 tabular-nums"
          x-text="\`\${$store.tierlist.lists.length}\`"></span>
      </button>

      <!-- 2. Menú Rápido: Apariencia (3 controles esenciales sin scroll + acceso al Estudio visual) -->
      <div class="relative" x-data="{ openAppearance: false }">
        <button type="button" @click="openAppearance = !openAppearance"
          class="wiki-flat-btn"
          :class="openAppearance ? 'is-primary' : ''"
          title="Ajustes rápidos de apariencia y acceso al Estudio visual">
          <i data-lucide="sliders-horizontal" class="w-4 h-4 shrink-0"></i>
          <span class="hidden md:inline">Apariencia</span>
        </button>

      <div x-show="openAppearance" @click.outside="openAppearance = false"
        x-transition:enter="transition ease-out duration-150"
        x-transition:enter-start="opacity-0 scale-95 -translate-y-1"
        x-transition:enter-end="opacity-100 scale-100 translate-y-0"
        x-transition:leave="transition ease-in duration-100"
        x-transition:leave-start="opacity-100 scale-100 translate-y-0"
        x-transition:leave-end="opacity-0 scale-95 -translate-y-1"
        class="tierlist-dropdown-surface fixed inset-x-3 bottom-[4.5rem] sm:bottom-auto sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-[280px] max-h-[70vh] overflow-y-auto rounded-2xl border shadow-2xl z-50 text-xs select-none"
        style="background-color: var(--bg-panel, #14161e); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14));"
        x-cloak>

        <!-- 3 Controles Rápidos (sin scroll ni filas redundantes) -->
        <div class="p-3.5 space-y-3.5">

          <!-- 1. Tamaño (solo slider + valor) -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="font-medium" style="color: var(--wiki-text-main);">Tamaño</span>
              <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                x-text="$store.tierlist.tokenSizeLabel"></span>
            </div>
            <input type="range" min="48" max="112" step="4" :value="$store.tierlist.tokenSize || 72"
              @input="$store.tierlist.setTokenSize($el.value)"
              class="wiki-range w-full cursor-pointer"
              aria-label="Tamaño de fichas" />
          </div>

          <!-- 2. Proporción -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium" style="color: var(--wiki-text-main);">Proporción</span>
              <span class="font-mono text-[10.5px] font-semibold" style="color: var(--wiki-accent);"
                x-text="$store.tierlist.tokenAspectRatioLabel"></span>
            </div>
            <div class="grid grid-cols-5 gap-1 p-0.5 rounded-lg border text-[10.5px] font-mono"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('auto')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'auto' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Original: respeta automáticamente las proporciones reales de cada imagen">Auto</button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('square')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'square' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Cuadrado clásico (1:1)">1:1</button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('landscape')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'landscape' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Rectangular horizontal (4:3)">4:3</button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('portrait')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'portrait' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Rectangular vertical (3:4)">3:4</button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('wide')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'wide' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Panorámico horizontal (16:9)">16:9</button>
            </div>
          </div>

          <!-- Encuadre de imagen (solo cuando se usa una proporción fija) -->
          <div x-show="$store.tierlist.tokenAspectRatio !== 'auto'" class="space-y-1.5">
            <span class="font-medium block" style="color: var(--wiki-text-main);">Encuadre</span>
            <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border text-[11px]"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.tierlist.setTokenImageFit('cover')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenImageFit === 'cover' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Rellenar</button>
              <button type="button" @click="$store.tierlist.setTokenImageFit('contain')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenImageFit === 'contain' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Sin recorte</button>
            </div>
          </div>

          <!-- 3. Nombres -->
          <div class="space-y-1.5">
            <span class="font-medium block" style="color: var(--wiki-text-main);">Nombres</span>
            <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[11px]"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.tierlist.setNameplateStyle('below')"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.nameplateStyle || 'below') === 'below' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Debajo</button>
              <button type="button" @click="$store.tierlist.setNameplateStyle('overlay')"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.nameplateStyle === 'overlay' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Sobre</button>
              <button type="button" @click="$store.tierlist.setNameplateStyle('hidden')"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.nameplateStyle === 'hidden' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">Oculto</button>
            </div>
          </div>

          <!-- 4. Contador de operativos clasificados -->
          <div class="flex items-center justify-between gap-2 pt-2 border-t"
            style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
            <span class="font-medium text-[11px]" style="color: var(--wiki-text-main);">Contador «clasificados»</span>
            <button type="button"
              data-toggle-classified-counter="true"
              @click="$store.tierlist.toggleShowClassifiedCounter()"
              class="px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-colors cursor-pointer"
              :style="$store.tierlist.showClassifiedCounter
                ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 18%, transparent); color: var(--wiki-accent, #C8AA6E);'
                : 'background: rgba(255,255,255,0.06); color: var(--wiki-text-muted);'"
              x-text="$store.tierlist.showClassifiedCounter ? 'VISIBLE' : 'OCULTO'"></button>
          </div>
        </div>

        <!-- Pie: Acceso al Estudio completo con previsualización + Restablecer -->
        <div class="px-3 py-2.5 border-t flex items-center justify-between gap-2"
          style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); background: var(--wiki-bg-elevated, rgba(0,0,0,0.22));">
          <button type="button"
            data-open-tierlist-appearance-studio="true"
            @click="openAppearance = false; $store.app.openTierlistAppearanceStudio()"
            class="flex-1 py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center justify-between gap-1.5 transition-colors cursor-pointer hover:brightness-115"
            style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 42%, transparent); color: var(--wiki-accent, #C8AA6E);">
            <span class="flex items-center gap-1.5 truncate">
              <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5 shrink-0"></i>
              <span class="truncate">Estudio de apariencia...</span>
            </span>
            <i data-lucide="chevron-right" class="w-3.5 h-3.5 shrink-0"></i>
          </button>

          <button type="button"
            @click="$store.tierlist.resetAppearanceDefaults(); $store.app.resetTierLabelWidth(); $store.app.resetTierRowMinHeight()"
            class="p-1.5 rounded-lg border border-transparent hover:border-white/15 hover:bg-white/5 transition-colors cursor-pointer shrink-0"
            style="color: var(--wiki-text-muted);"
            title="Restablecer valores por defecto (72px / Auto)">
            <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
          </button>
        </div>

      </div>
    </div>

    <!-- 3. Menú de Acciones Secundarias / Limpieza (⋯) -->
    <div class="relative" x-data="{ openMore: false }">
      <button type="button" @click="openMore = !openMore"
        class="wiki-flat-btn !px-2"
        :class="openMore ? 'is-primary' : ''"
        title="Más opciones (alcance, Modo Zen, exportar, limpiar)" aria-label="Más opciones de Tier List">
        <i data-lucide="more-horizontal" class="w-4 h-4"></i>
      </button>

      <div x-show="openMore" @click.outside="openMore = false"
        x-transition:enter="transition ease-out duration-150"
        x-transition:enter-start="opacity-0 scale-95 -translate-y-1"
        x-transition:enter-end="opacity-100 scale-100 translate-y-0"
        x-transition:leave="transition ease-in duration-100"
        x-transition:leave-start="opacity-100 scale-100 translate-y-0"
        x-transition:leave-end="opacity-0 scale-95 -translate-y-1"
        class="tierlist-dropdown-surface fixed inset-x-3 bottom-[4.5rem] sm:bottom-auto sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-64 max-h-[70vh] overflow-y-auto p-3 rounded-2xl border shadow-2xl z-50 space-y-1 text-xs select-none"
        style="background-color: var(--bg-panel, #14161d) !important; border-color: var(--border-custom, rgba(255,255,255,0.12));"
        x-cloak>

        <div class="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-1 border-b mb-1"
          style="color: var(--text-secondary, #94a3b8); border-color: var(--border-subtle, rgba(255,255,255,0.1));">
          Alcance de Personajes
        </div>

        <!-- Toggle Fichas Registradas (no cierra el menú para permitir alternar ambos rápido) -->
        <button type="button" data-tierlist-toggle-registered="true"
          @click.stop="$store.tierlist.toggleCurrentIncludeRegistered()"
          class="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer font-mono"
          title="Alternar si las fichas creadas en el programa se muestran en esta lista">
          <div class="flex items-center gap-2">
            <i data-lucide="file-text" class="w-3.5 h-3.5 text-cyan-400"></i>
            <span>Fichas Registradas</span>
          </div>
          <span class="px-2 py-0.5 rounded text-[9px] font-bold"
            :class="$store.tierlist.currentList?.includeRegistered !== false ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40' : 'bg-white/5 text-slate-500 border border-white/10'"
            x-text="$store.tierlist.currentList?.includeRegistered !== false ? 'SI' : 'NO'"></span>
        </button>

        <!-- Toggle Mis Invitados (no cierra el menú para permitir alternar ambos rápido) -->
        <button type="button" data-tierlist-toggle-guests="true"
          @click.stop="$store.tierlist.toggleCurrentIncludeGuests()"
          class="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer font-mono"
          title="Alternar si los invitados manuales se muestran en esta lista">
          <div class="flex items-center gap-2">
            <i data-lucide="user-check" class="w-3.5 h-3.5 text-violet-400"></i>
            <span>Mis Invitados</span>
          </div>
          <span class="px-2 py-0.5 rounded text-[9px] font-bold"
            :class="$store.tierlist.currentList?.includeGuests !== false ? 'bg-violet-500/20 text-violet-300 border border-violet-400/40' : 'bg-white/5 text-slate-500 border border-white/10'"
            x-text="$store.tierlist.currentList?.includeGuests !== false ? 'SI' : 'NO'"></span>
        </button>

        <div class="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-1 border-b my-1"
          style="color: var(--text-secondary, #94a3b8); border-color: var(--border-subtle, rgba(255,255,255,0.1));">
          Acciones y Respaldo
        </div>

        <!-- Modo Zen / Vista Limpia -->
        <button type="button" @click="$store.tierlist.toggleZenMode(); openMore = false"
          class="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-slate-300 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer font-mono"
          title="Modo Zen / Vista Limpia: Oculta menús y banco para presentación, capturas y streaming (Tecla Z o Esc)">
          <div class="flex items-center gap-2.5">
            <i data-lucide="eye" class="w-4 h-4 text-cyan-400"></i>
            <span>Modo Zen</span>
          </div>
          <kbd class="kbd-badge text-[9px] px-1.5 py-0.5 rounded bg-black/40 border border-white/10 font-mono text-slate-400 font-bold">Z</kbd>
        </button>

        <button type="button" data-tierlist-open-visual-export="true"
          @click="$store.tierlist.openExportVisualModal(); openMore = false"
          class="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer font-mono"
          title="Exportar esta Tier List como imagen de alta fidelidad (PNG / WebP) o PDF sin compresión">
          <i data-lucide="camera" class="w-4 h-4" style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
          <span>Exportar Imagen / PDF</span>
        </button>

        <button type="button" @click="$store.tierlist.openExportJsonModal(); openMore = false"
          class="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-slate-300 hover:text-purple-300 hover:bg-purple-500/15 transition-colors cursor-pointer font-mono"
          title="Exportar esta Tier List en .json (con su clasificación actual o como plantilla en la banca)">
          <i data-lucide="download" class="w-4 h-4 text-purple-400"></i>
          <span>Exportar Tier List (JSON)</span>
        </button>

        <button type="button" @click="$store.tierlist.confirmResetAllToPool(); openMore = false"
          class="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-slate-300 hover:text-amber-300 hover:bg-amber-500/10 transition-colors cursor-pointer font-mono">
          <i data-lucide="rotate-ccw" class="w-4 h-4 text-amber-400"></i>
          <span>Devolver todos al banco</span>
        </button>

        <button type="button" @click="$store.tierlist.confirmResetToDefaults(); openMore = false; $nextTick(() => $store.tierlist.refreshIcons())"
          class="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-rose-300 hover:text-rose-200 hover:bg-rose-500/15 transition-colors cursor-pointer font-mono">
          <i data-lucide="trash-2" class="w-4 h-4 text-rose-400"></i>
          <span>Restablecer niveles por defecto</span>
        </button>
      </div>
    </div>
    </div>

    <div class="hidden sm:block h-4 w-px bg-white/10 mx-0.5 shrink-0"></div>

    <!-- Grupo 3: Volver al Panel Principal -->
    <button type="button" @click="$store.app.openDashboardView()"
      class="wiki-flat-btn"
      title="Regresar a la vista principal del Panel">
      <i data-lucide="arrow-left" class="w-4 h-4"></i>
      <span class="hidden sm:inline">Volver</span>
    </button>

  </div>

</div>
`;
}
