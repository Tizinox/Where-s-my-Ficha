/**
 * @file src/ui/views/tierlist/tierlistHeader.ts
 */

export function renderTierlistHeader(): string {
  return `<!-- ──── Header de la Tier List (Cyber Command Header) ──── -->
<div
  class="tierlist-cyber-panel relative z-30 w-full p-4 sm:p-5 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">

  <!-- Lado Izquierdo: Emblema Temático, Título Editable y Metadatos Limpios -->
  <div class="flex items-center gap-3.5 flex-1 min-w-0">
    <!-- Emblema / Selector de Ícono con Soporte para Imagen Personalizada o Icono Vectorial -->
    <button type="button" @click="$store.tierlist.openIconPicker()"
      class="group/ic relative w-13 h-13 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center shrink-0 border transition-all cursor-pointer overflow-hidden hover:scale-[1.03] active:scale-95"
      style="background: color-mix(in srgb, var(--wiki-accent) 12%, var(--wiki-bg-elevated)); border-color: color-mix(in srgb, var(--wiki-accent) 42%, var(--wiki-border-strong)); color: var(--wiki-accent);"
      title="Personalizar el emblema de esta Tier List (Subir imagen propia o elegir ícono)">

      <!-- Si tiene imagen personalizada cargada -->
      <template x-if="$store.tierlist.customIconUrl">
        <div class="w-full h-full overflow-hidden rounded-[inherit] flex items-center justify-center relative">
          <img :src="$store.tierlist.customIconUrl"
            class="w-full h-full pointer-events-none transition-transform"
            :style="$store.tierlist.getCustomIconStyle()" alt="Emblema" />
        </div>
      </template>

      <!-- Si usa un ícono estándar de Lucide -->
      <template x-if="!$store.tierlist.customIconUrl">
        <div class="flex items-center justify-center">
          <i :data-lucide="$store.tierlist.icon || 'trophy'"
            class="w-6 h-6 transition-transform group-hover/ic:scale-110"></i>
        </div>
      </template>

      <!-- Badge lápiz de edición -->
      <span
        class="absolute bottom-1 right-1 w-4 h-4 rounded flex items-center justify-center text-[9px] border z-10 opacity-85 group-hover/ic:opacity-100 transition-opacity"
        style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border-strong); color: var(--wiki-accent);">
        <i data-lucide="pencil" class="w-2.5 h-2.5"></i>
      </span>
    </button>

    <!-- Título Editable y Estadísticas -->
    <div class="min-w-0 flex-1 space-y-1">
      <div class="flex items-center gap-2.5 flex-nowrap">
        <input type="text" x-model="$store.tierlist.title" @change="$store.tierlist.saveState()"
          class="font-title text-2xl sm:text-3xl font-black uppercase tracking-wider bg-transparent border-b border-transparent transition-colors px-1 py-0.5 rounded-sm w-full min-w-0 focus:outline-none"
          style="color: var(--wiki-text-main);"
          title="Haz clic para renombrar esta Tier List" placeholder="Nombre de la Tier List..." />
      </div>

      <!-- Metadatos limpios y coherentes con el tema -->
      <div class="flex items-center gap-2.5 text-xs font-mono flex-wrap" style="color: var(--wiki-text-muted);">
        <span class="flex items-center gap-1">
          <i data-lucide="layers" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
          <strong style="color: var(--wiki-text-main);" x-text="$store.tierlist.tiers.length"></strong>
          <span>rangos</span>
        </span>
        <span class="opacity-35">·</span>
        <span class="flex items-center gap-1">
          <i data-lucide="check-circle" class="w-3.5 h-3.5 text-emerald-500"></i>
          <strong style="color: var(--wiki-text-main);" x-text="$store.tierlist.assignedCount"></strong>
          <span>clasificados</span>
        </span>
        <span class="opacity-35">·</span>
        <span class="flex items-center gap-1">
          <i data-lucide="users" class="w-3.5 h-3.5 opacity-75"></i>
          <strong style="color: var(--wiki-text-main);" x-text="$store.tierlist.totalUnassignedCount"></strong>
          <span>en reserva</span>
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
          <i data-lucide="palette" class="w-4 h-4 shrink-0"></i>
          <span class="hidden md:inline">Apariencia</span>
        </button>

      <div x-show="openAppearance" @click.outside="openAppearance = false"
        x-transition:leave="transition ease-in duration-100"
        x-transition:leave-start="opacity-100 scale-100 translate-y-0"
        x-transition:leave-end="opacity-0 scale-95 -translate-y-1"
        class="tierlist-dropdown-surface wimsf-cascade-menu fixed inset-x-3 bottom-[4.5rem] sm:bottom-auto sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-[280px] max-h-[70vh] overflow-y-auto rounded-xl border shadow-2xl z-50 text-xs select-none"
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
              style="background: var(--wiki-bg-outer); border-color: var(--wiki-border);">
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('auto')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'auto' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'"
                title="Original: respeta automáticamente las proporciones reales de cada imagen">Auto</button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('square')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'square' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'"
                title="Cuadrado clásico (1:1)">1:1</button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('landscape')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'landscape' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'"
                title="Rectangular horizontal (4:3)">4:3</button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('portrait')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'portrait' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'"
                title="Rectangular vertical (3:4)">3:4</button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('wide')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'wide' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'"
                title="Panorámico horizontal (16:9)">16:9</button>
            </div>
          </div>

          <!-- Encuadre de imagen (solo cuando se usa una proporción fija) -->
          <div x-show="$store.tierlist.tokenAspectRatio !== 'auto'" class="space-y-1.5">
            <span class="font-medium block" style="color: var(--wiki-text-main);">Encuadre</span>
            <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border text-[11px]"
              style="background: var(--wiki-bg-outer); border-color: var(--wiki-border);">
              <button type="button" @click="$store.tierlist.setTokenImageFit('cover')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenImageFit === 'cover' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'">Rellenar</button>
              <button type="button" @click="$store.tierlist.setTokenImageFit('contain')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenImageFit === 'contain' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'">Sin recorte</button>
            </div>
          </div>

          <!-- 3. Nombres -->
          <div class="space-y-1.5">
            <span class="font-medium block" style="color: var(--wiki-text-main);">Nombres</span>
            <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[11px]"
              style="background: var(--wiki-bg-outer); border-color: var(--wiki-border);">
              <button type="button" @click="$store.tierlist.setNameplateStyle('below')"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.nameplateStyle || 'below') === 'below' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'">Debajo</button>
              <button type="button" @click="$store.tierlist.setNameplateStyle('overlay')"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.nameplateStyle === 'overlay' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'">Sobre</button>
              <button type="button" @click="$store.tierlist.setNameplateStyle('hidden')"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.nameplateStyle === 'hidden' ? 'background: var(--wiki-accent); color: var(--accent-text, #0B0F19);' : 'color: var(--wiki-text-muted);'">Oculto</button>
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
            class="wiki-flat-btn flex-1 !py-1.5 !px-1.5 text-[11px] font-semibold justify-between"
            style="color: var(--wiki-accent, #C8AA6E);">
            <span class="flex items-center gap-1.5 truncate">
              <i data-lucide="paintbrush" class="w-3.5 h-3.5 shrink-0"></i>
              <span class="truncate">Estudio de apariencia...</span>
            </span>
            <i data-lucide="chevron-right" class="w-3.5 h-3.5 shrink-0 opacity-75"></i>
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
    <div class="relative" x-data="{ openMore: false, showTplPicker: false }" x-effect="if (!openMore) showTplPicker = false">
      <button type="button" @click="openMore = !openMore"
        class="wiki-flat-btn !px-2"
        :class="openMore ? 'is-primary' : ''"
        title="Más opciones (alcance, Modo Zen, exportar, plantillas, limpiar)" aria-label="Más opciones de Tier List">
        <i data-lucide="more-horizontal" class="w-4 h-4"></i>
      </button>

      <div x-show="openMore" @click.outside="openMore = false"
        x-transition:leave="transition ease-in duration-100"
        x-transition:leave-start="opacity-100 scale-100 translate-y-0"
        x-transition:leave-end="opacity-0 scale-95 -translate-y-1"
        class="tierlist-dropdown-surface wimsf-cascade-menu fixed inset-x-3 bottom-[4.5rem] sm:bottom-auto sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-64 max-h-[75vh] overflow-y-auto p-2.5 rounded-xl border shadow-2xl z-50 space-y-1 text-xs select-none"
        x-cloak>

        <div class="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-1 border-b mb-1"
          style="color: var(--wiki-text-muted); border-color: var(--wiki-border);">
          Alcance de Personajes
        </div>

        <!-- Toggle Fichas Registradas -->
        <button type="button" data-tierlist-toggle-registered="true"
          @click.stop="$store.tierlist.toggleCurrentIncludeRegistered()"
          class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer font-mono"
          title="Alternar si las fichas creadas en el programa se muestran en esta lista">
          <div class="flex items-center gap-2">
            <i data-lucide="file-text" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
            <span>Fichas Registradas</span>
          </div>
          <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border"
            :style="$store.tierlist.currentList?.includeRegistered !== false
              ? 'background: var(--wiki-accent-dim); color: var(--wiki-accent); border-color: color-mix(in srgb, var(--wiki-accent) 45%, transparent);'
              : 'background: transparent; color: var(--wiki-text-muted); border-color: var(--wiki-border);'"
            x-text="$store.tierlist.currentList?.includeRegistered !== false ? 'SI' : 'NO'"></span>
        </button>

        <!-- Toggle Mis Invitados -->
        <button type="button" data-tierlist-toggle-guests="true"
          @click.stop="$store.tierlist.toggleCurrentIncludeGuests()"
          class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer font-mono"
          title="Alternar si los invitados manuales se muestran en esta lista">
          <div class="flex items-center gap-2">
            <i data-lucide="user-check" class="w-3.5 h-3.5 text-violet-400"></i>
            <span>Mis Invitados</span>
          </div>
          <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border"
            :style="$store.tierlist.currentList?.includeGuests !== false
              ? 'background: rgba(139,92,246,0.16); color: #a78bfa; border-color: rgba(139,92,246,0.4);'
              : 'background: transparent; color: var(--wiki-text-muted); border-color: var(--wiki-border);'"
            x-text="$store.tierlist.currentList?.includeGuests !== false ? 'SI' : 'NO'"></span>
        </button>

        <div class="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-1 border-b my-1"
          style="color: var(--wiki-text-muted); border-color: var(--wiki-border);">
          Acciones y Respaldo
        </div>

        <!-- Modo Zen / Vista Limpia -->
        <button type="button" @click="$store.tierlist.toggleZenMode(); openMore = false"
          class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer font-mono"
          title="Modo Zen / Vista Limpia: Oculta menús y banco para presentación, capturas y streaming (Tecla Z o Esc)">
          <div class="flex items-center gap-2.5">
            <i data-lucide="eye" class="w-4 h-4" style="color: var(--wiki-accent);"></i>
            <span>Modo Zen</span>
          </div>
          <kbd class="kbd-badge text-[9px] px-1.5 py-0.5 rounded border font-mono font-bold"
            style="border-color: var(--wiki-border); color: var(--wiki-text-muted);">Z</kbd>
        </button>

        <button type="button" data-tierlist-open-visual-export="true"
          @click="$store.tierlist.openExportVisualModal(); openMore = false"
          class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer font-mono"
          title="Exportar esta Tier List como imagen de alta fidelidad (PNG / WebP) o PDF sin compresión">
          <i data-lucide="camera" class="w-4 h-4" style="color: var(--wiki-accent);"></i>
          <span>Exportar Imagen / PDF</span>
        </button>

        <button type="button" @click="$store.tierlist.openExportJsonModal(); openMore = false"
          class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer font-mono"
          title="Exportar esta Tier List en .json (con su clasificación actual o como plantilla en la banca)">
          <i data-lucide="download" class="w-4 h-4 text-purple-400"></i>
          <span>Exportar Tier List (JSON)</span>
        </button>

        <!-- Plantilla rápida de rangos (desplegable compacto sin ocupar espacio extra) -->
        <div>
          <button type="button" @click.stop="showTplPicker = !showTplPicker"
            class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer font-mono"
            title="Cambiar la estructura de rangos usando una plantilla rápida">
            <span class="flex items-center gap-2.5">
              <i data-lucide="layout-list" class="w-4 h-4" style="color: var(--wiki-accent);"></i>
              <span>Plantilla de rangos</span>
            </span>
            <i data-lucide="chevron-down" class="w-3.5 h-3.5 opacity-60 transition-transform duration-150"
              :class="showTplPicker ? 'rotate-180 opacity-100' : ''"></i>
          </button>

          <div x-show="showTplPicker" x-cloak class="pl-3 pr-1 py-1 space-y-0.5">
            <template x-for="tpl in $store.tierlist.tierTemplates" :key="tpl.id">
              <button type="button"
                @click="$store.tierlist.confirmApplyTierTemplate(tpl.id); openMore = false"
                class="tierlist-menu-item w-full text-left px-2 py-1.5 rounded-md flex flex-col transition-colors cursor-pointer">
                <span class="font-semibold text-[11px] leading-tight" style="color: var(--wiki-text-main);" x-text="tpl.name"></span>
                <span class="text-[9.5px] font-mono truncate opacity-65" style="color: var(--wiki-text-muted);" x-text="tpl.summary"></span>
              </button>
            </template>
          </div>
        </div>

        <button type="button" @click="$store.tierlist.confirmResetAllToPool(); openMore = false"
          class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer font-mono">
          <i data-lucide="rotate-ccw" class="w-4 h-4 text-amber-500"></i>
          <span>Devolver todos al banco</span>
        </button>

        <button type="button" @click="$store.tierlist.confirmResetToDefaults(); openMore = false; $nextTick(() => $store.tierlist.refreshIcons())"
          class="w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer font-mono">
          <i data-lucide="trash-2" class="w-4 h-4 text-rose-400"></i>
          <span>Restablecer niveles</span>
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
