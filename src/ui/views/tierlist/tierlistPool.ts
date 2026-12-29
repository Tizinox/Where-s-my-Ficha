/**
 * @file src/ui/views/tierlist/tierlistPool.ts
 */

import { renderSatelliteRing } from '@ui/components/satelliteRing';

export function renderTierlistPool(): string {
  return `<!-- ──── BANCO DE OPERATIVOS (Unassigned Operatives Pool) ──── -->
<div id="tierlist-pool-panel" class="tierlist-cyber-panel relative z-20 w-full rounded-xl flex flex-col"
  :class="$store.tierlist.isPoolDocked
    ? 'tierlist-pool-docked p-3 sm:p-4 gap-2.5 border'
    : 'p-4 sm:p-6 gap-4'"
  @dragover.prevent="$store.tierlist.handleDragOverPool($event)"
  @dragenter.prevent="$store.tierlist.handleDragEnterPool($event)"
  @dragleave.prevent="$store.tierlist.handleDragLeavePool($event)"
  @drop.prevent.stop="$store.tierlist.handleDropOnPool($event)">

  <!-- Overlay Visual de Dropzone para Importación en Lote de Archivos -->
  <div x-show="$store.tierlist.isExternalFileDragOverPool" x-cloak
    x-transition:enter="transition ease-out duration-150"
    x-transition:enter-start="opacity-0 scale-98"
    x-transition:enter-end="opacity-100 scale-100"
    x-transition:leave="transition ease-in duration-100"
    x-transition:leave-start="opacity-100 scale-100"
    x-transition:leave-end="opacity-0 scale-98"
    class="absolute inset-0 z-50 rounded-xl pointer-events-none">
    <div class="w-full h-full rounded-xl flex flex-col items-center justify-center p-6 text-center backdrop-blur-md border-2 border-dashed"
      style="background-color: color-mix(in srgb, var(--wiki-bg-canvas, #0d1018) 94%, transparent); border-color: var(--wiki-accent, #C8AA6E);">
      <div class="w-14 h-14 rounded-xl flex items-center justify-center mb-3 animate-bounce border"
        style="background: var(--wiki-accent-dim); border-color: var(--wiki-accent); color: var(--wiki-accent);">
        <i data-lucide="image-plus" class="w-7 h-7"></i>
      </div>
      <h3 class="font-title text-xl sm:text-2xl font-bold uppercase tracking-wider"
        style="color: var(--wiki-accent);">
        Suelta aquí tus imágenes o GIFs
      </h3>
      <p class="font-mono text-xs mt-1 max-w-md" style="color: var(--wiki-text-muted);">
        Se importarán automáticamente como operativos invitados individuales con sus nombres de archivo.
      </p>
    </div>
  </div>

  <!-- Top del Banco: Identidad y Barra de Herramientas -->
  <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-4"
    style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
    <!-- Identidad del Banco (sin cajas ni contador redundante) -->
    <div class="flex items-start gap-2.5">
      <i data-lucide="users" class="w-5 h-5 shrink-0 mt-0.5"
        style="color: var(--wiki-accent, #C8AA6E);"></i>
      <div>
        <h3 class="font-title text-lg uppercase font-bold tracking-wider leading-tight"
          style="color: var(--wiki-text-main);">
          Banco de Operativos
        </h3>
        <p x-show="!$store.tierlist.isPoolDocked" class="text-[11px] font-mono mt-0.5" style="color: var(--wiki-text-muted);">
          Arrastra a cualquier fila, haz clic para asignar o pega imágenes con <kbd class="px-1 py-0.2 rounded border text-[10px]" style="border-color: var(--wiki-border);">Ctrl+V</kbd>.
        </p>
      </div>
    </div>

    <!-- Barra de Herramientas y Búsqueda -->
    <div class="flex items-center gap-2 sm:gap-2.5 flex-wrap">
      <!-- Buscador de Operativos (filtra banco + resalta coincidencias en el tablero) -->
      <div class="flex items-center gap-1.5 shrink-0">
        <div class="relative w-36 sm:w-48">
          <i data-lucide="search" class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-60" style="color: var(--wiki-text-muted);"></i>
          <input type="text" x-model="$store.tierlist.searchQuery"
            @keydown.enter.prevent="$store.tierlist.jumpToFirstBoardSearchMatch()"
            placeholder="Buscar en banco y tablero..."
            class="w-full pl-8 pr-7 py-1.5 rounded-lg border text-xs focus:outline-none transition-colors"
            style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border-strong); color: var(--wiki-text-main);" />
          <button type="button" x-show="$store.tierlist.searchQuery" @click="$store.tierlist.searchQuery = ''"
            class="absolute right-2 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
            style="color: var(--wiki-text-muted);" title="Limpiar búsqueda">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
          </button>
        </div>

        <button type="button"
          x-show="$store.tierlist.isBoardSearchActive() && $store.tierlist.boardSearchMatchCount > 0" x-cloak
          @click="$store.tierlist.jumpToFirstBoardSearchMatch()"
          class="px-2 py-1 rounded-md border text-[10px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap"
          style="background: var(--wiki-accent-dim); border-color: color-mix(in srgb, var(--wiki-accent) 45%, transparent); color: var(--wiki-accent);"
          title="Ir a la primera coincidencia resaltada en el tablero (Enter)">
          <span x-text="$store.tierlist.boardSearchMatchCount + ' en tablero'"></span>
        </button>
      </div>

      <!-- Selector de Carpeta del Banco (si existen carpetas creadas) -->
      <template x-if="$store.characters.folders.length > 0">
        <div class="relative shrink-0" x-data="{ openFolderFilter: false }">
          <button type="button" @click="openFolderFilter = !openFolderFilter"
            class="wiki-flat-btn"
            :class="($store.tierlist.poolFolderFilter !== 'all' || openFolderFilter) ? 'is-primary' : ''"
            title="Filtrar banco por carpeta">
            <i data-lucide="folder" class="w-3.5 h-3.5 shrink-0"></i>
            <span class="truncate max-w-[85px]"
              x-text="$store.tierlist.poolFolderFilter === 'all' ? 'Carpetas' : ($store.tierlist.poolFolderFilter === 'unassigned' ? 'Sin Carpeta' : ($store.characters.folders.find(f => f.id === $store.tierlist.poolFolderFilter)?.name || 'Carpeta'))"></span>
            <i data-lucide="chevron-down" class="w-3 h-3 opacity-60 shrink-0"></i>
          </button>

          <div x-show="openFolderFilter" @click.outside="openFolderFilter = false"
            x-transition:leave="transition ease-in duration-100"
            class="tierlist-dropdown-surface wimsf-cascade-menu absolute right-0 top-full mt-1.5 w-52 p-1.5 rounded-xl shadow-2xl z-50 space-y-0.5 text-xs font-mono max-h-60 overflow-y-auto custom-scrollbar"
            x-cloak>
            <button type="button" @click="$store.tierlist.poolFolderFilter = 'all'; openFolderFilter = false"
              class="tierlist-menu-item w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer"
              :style="$store.tierlist.poolFolderFilter === 'all' ? 'background: var(--wiki-accent-dim); color: var(--wiki-accent); font-weight: 700;' : ''">
              <span class="flex items-center gap-2">
                <i data-lucide="layers" class="w-3.5 h-3.5"></i>
                <span>Todas las carpetas</span>
              </span>
              <i x-show="$store.tierlist.poolFolderFilter === 'all'" data-lucide="check" class="w-3 h-3"></i>
            </button>
            <button type="button" @click="$store.tierlist.poolFolderFilter = 'unassigned'; openFolderFilter = false"
              class="tierlist-menu-item w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer"
              :style="$store.tierlist.poolFolderFilter === 'unassigned' ? 'background: var(--wiki-accent-dim); color: var(--wiki-accent); font-weight: 700;' : ''">
              <span class="flex items-center gap-2">
                <i data-lucide="folder-minus" class="w-3.5 h-3.5"></i>
                <span>Sin Carpeta</span>
              </span>
              <i x-show="$store.tierlist.poolFolderFilter === 'unassigned'" data-lucide="check" class="w-3 h-3"></i>
            </button>
            <div class="h-px my-1" style="background: var(--wiki-border);"></div>
            <template x-for="f in $store.characters.folders" :key="f.id">
              <button type="button" @click="$store.tierlist.poolFolderFilter = f.id; openFolderFilter = false"
                class="tierlist-menu-item w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer"
                :style="$store.tierlist.poolFolderFilter === f.id ? 'background: var(--wiki-accent-dim); color: var(--wiki-accent); font-weight: 700;' : ''">
                <span class="flex items-center gap-2 truncate">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="\`background-color: \${f.color || $store.settings.accentColor || '#C8AA6E'};\`"></span>
                  <span class="truncate" x-text="f.name"></span>
                </span>
                <i x-show="$store.tierlist.poolFolderFilter === f.id" data-lucide="check" class="w-3 h-3 shrink-0"></i>
              </button>
            </template>
          </div>
        </div>
      </template>

      <!-- Selector de Ordenamiento -->
      <div class="relative shrink-0" x-data="{ openSort: false }">
        <button type="button" @click="openSort = !openSort"
          class="wiki-flat-btn"
          :class="($store.tierlist.poolSortOrder !== 'default' || openSort) ? 'is-primary' : ''"
          title="Ordenar banco de personajes">
          <i data-lucide="arrow-up-down" class="w-3.5 h-3.5 shrink-0"></i>
          <span x-text="$store.tierlist.poolSortOrder === 'name-asc' ? 'A-Z' : ($store.tierlist.poolSortOrder === 'name-desc' ? 'Z-A' : ($store.tierlist.poolSortOrder === 'type' ? 'Tipo' : 'Orden'))"></span>
        </button>

        <div x-show="openSort" @click.outside="openSort = false"
          x-transition:leave="transition ease-in duration-100"
          class="tierlist-dropdown-surface wimsf-cascade-menu absolute right-0 top-full mt-1.5 w-44 p-1.5 rounded-xl shadow-2xl z-50 space-y-0.5 text-xs font-mono"
          x-cloak>
          <button type="button" @click="$store.tierlist.setPoolSortOrder('default'); openSort = false"
            class="tierlist-menu-item w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer"
            :style="$store.tierlist.poolSortOrder === 'default' ? 'background: var(--wiki-accent-dim); color: var(--wiki-accent); font-weight: 700;' : ''">
            <span>Por defecto</span>
            <i x-show="$store.tierlist.poolSortOrder === 'default'" data-lucide="check" class="w-3 h-3"></i>
          </button>
          <button type="button" @click="$store.tierlist.setPoolSortOrder('name-asc'); openSort = false"
            class="tierlist-menu-item w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer"
            :style="$store.tierlist.poolSortOrder === 'name-asc' ? 'background: var(--wiki-accent-dim); color: var(--wiki-accent); font-weight: 700;' : ''">
            <span>Nombre (A ➔ Z)</span>
            <i x-show="$store.tierlist.poolSortOrder === 'name-asc'" data-lucide="check" class="w-3 h-3"></i>
          </button>
          <button type="button" @click="$store.tierlist.setPoolSortOrder('name-desc'); openSort = false"
            class="tierlist-menu-item w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer"
            :style="$store.tierlist.poolSortOrder === 'name-desc' ? 'background: var(--wiki-accent-dim); color: var(--wiki-accent); font-weight: 700;' : ''">
            <span>Nombre (Z ➔ A)</span>
            <i x-show="$store.tierlist.poolSortOrder === 'name-desc'" data-lucide="check" class="w-3 h-3"></i>
          </button>
          <button type="button" @click="$store.tierlist.setPoolSortOrder('type'); openSort = false"
            class="tierlist-menu-item w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer"
            :style="$store.tierlist.poolSortOrder === 'type' ? 'background: var(--wiki-accent-dim); color: var(--wiki-accent); font-weight: 700;' : ''">
            <span>Por tipo de origen</span>
            <i x-show="$store.tierlist.poolSortOrder === 'type'" data-lucide="check" class="w-3 h-3"></i>
          </button>
        </div>
      </div>

      <!-- Separador visual sutil -->
      <div class="h-4 w-px bg-white/10 shrink-0 mx-0.5"></div>

      <!-- Botón: Seleccionar Todos en Banco -->
      <button type="button" @click="$store.tierlist.selectAllUnassigned()"
        :disabled="$store.tierlist.unassignedCharacters.length === 0"
        class="wiki-flat-btn disabled:opacity-40 disabled:pointer-events-none"
        title="Seleccionar todos los operativos del banco">
        <i data-lucide="check-square" class="w-3.5 h-3.5 shrink-0"></i>
        <span>Todo</span>
      </button>

      <!-- Botón compacto: Posición del Banco (Arriba / Abajo) -->
      <button type="button" @click="$store.tierlist.togglePoolPosition()"
        class="wiki-flat-btn !px-1.5"
        :title="$store.tierlist.poolPosition === 'top' ? 'Mover banco hacia abajo (debajo del tablero)' : 'Mover banco hacia arriba (encima del tablero)'">
        <span x-show="$store.tierlist.poolPosition !== 'top'" class="inline-flex items-center justify-center shrink-0">
          <i data-lucide="arrow-up-to-line" class="w-4 h-4"></i>
        </span>
        <span x-show="$store.tierlist.poolPosition === 'top'" x-cloak class="inline-flex items-center justify-center shrink-0">
          <i data-lucide="arrow-down-to-line" class="w-4 h-4"></i>
        </span>
      </button>

      <!-- Botón compacto: Anclar Banco con scroll interno (ver tablero y banco al mismo tiempo) -->
      <button type="button" @click="$store.tierlist.togglePoolDocked()"
        class="wiki-flat-btn"
        :class="$store.tierlist.isPoolDocked ? 'is-primary' : ''"
        :title="$store.tierlist.isPoolDocked ? 'Desanclar banco (vista expandida completa)' : 'Anclar banco fijo en pantalla con scroll interno para arrastrar sin perder el tablero'">
        <span x-show="!$store.tierlist.isPoolDocked" class="inline-flex items-center justify-center shrink-0">
          <i data-lucide="pin" class="w-3.5 h-3.5"></i>
        </span>
        <span x-show="$store.tierlist.isPoolDocked" x-cloak class="inline-flex items-center justify-center shrink-0">
          <i data-lucide="pin-off" class="w-3.5 h-3.5"></i>
        </span>
        <span class="hidden sm:inline" x-text="$store.tierlist.isPoolDocked ? 'Anclado' : 'Anclar'"></span>
      </button>

      <!-- Separador visual sutil -->
      <div class="h-4 w-px bg-white/10 shrink-0 mx-0.5"></div>

      <!-- Menú Desplegable Unificado: Añadir / Importar Operativos -->
      <div class="relative shrink-0" x-data="{ openAddMenu: false }">
        <button type="button" @click="openAddMenu = !openAddMenu; $nextTick(() => $store.tierlist.refreshIcons())"
          class="wiki-flat-btn is-primary"
          title="Añadir operativos o importar plantillas al banco">
          <i data-lucide="plus" class="w-3.5 h-3.5 shrink-0"></i>
          <span>Añadir</span>
          <i data-lucide="chevron-down" class="w-3 h-3 opacity-70 shrink-0"></i>
        </button>

        <div x-show="openAddMenu" @click.outside="openAddMenu = false"
          x-transition:leave="transition ease-in duration-100"
          class="tierlist-dropdown-surface wimsf-cascade-menu absolute right-0 top-full mt-1.5 w-60 p-2 rounded-xl shadow-2xl z-50 space-y-1 text-xs font-mono"
          x-cloak>
          
          <div class="px-2 py-1 text-[10px] uppercase font-bold tracking-wider border-b"
            style="color: var(--wiki-text-muted); border-color: var(--wiki-border);">
            Añadir a la Reserva
          </div>

          <!-- Opción Unificada: Añadir Invitado(s) (Individual o Lote Automático) -->
          <button type="button" @click="$store.tierlist.openAddGuestModal(); openAddMenu = false"
            class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer">
            <i data-lucide="user-plus" class="w-4 h-4 text-violet-400 shrink-0"></i>
            <div class="min-w-0">
              <p class="font-bold leading-tight">Añadir Invitado(s)</p>
              <p class="text-[9.5px] font-normal truncate opacity-70" style="color: var(--wiki-text-muted);">1 imagen, varias en lote o Ctrl+V</p>
            </div>
          </button>

          <!-- Opción: Importar desde TierMaker / TierBuddy -->
          <button type="button" @click="$store.tierlist.openTierMakerModal(); openAddMenu = false"
            class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer">
            <i data-lucide="globe" class="w-4 h-4 text-amber-500 shrink-0"></i>
            <div class="min-w-0">
              <p class="font-bold leading-tight">TierMaker / TierBuddy</p>
              <p class="text-[9.5px] font-normal truncate opacity-70" style="color: var(--wiki-text-muted);">Importar plantilla desde URL</p>
            </div>
          </button>

          <div class="my-1 border-t" style="border-color: var(--wiki-border);"></div>

          <!-- Opción: Exportar Pack de Invitados -->
          <button type="button" @click="$store.tierlist.exportGuestsPack(); openAddMenu = false"
            class="tierlist-menu-item w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer">
            <i data-lucide="download" class="w-4 h-4 text-emerald-500 shrink-0"></i>
            <div class="min-w-0">
              <p class="font-bold leading-tight">Exportar Pack Invitados</p>
              <p class="text-[9.5px] text-slate-400 font-normal truncate">Guardar paquete en JSON</p>
            </div>
          </button>

          <!-- Opción: Importar Pack de Invitados -->
          <button type="button" @click="$store.tierlist.triggerGuestPackImport(); openAddMenu = false"
            class="w-full text-left px-2.5 py-2 rounded-lg bg-transparent hover:bg-fuchsia-500/15 border-0 text-fuchsia-200 hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer">
            <i data-lucide="upload" class="w-4 h-4 text-fuchsia-300 shrink-0"></i>
            <div class="min-w-0">
              <p class="font-bold leading-tight">Importar Pack Invitados</p>
              <p class="text-[9.5px] text-slate-400 font-normal truncate">Cargar archivo .guestpack.json</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Pestañas de Filtro del Banco (planas, sin cajas ni marcos) -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div class="inline-flex items-center text-xs font-mono flex-wrap gap-1.5">
      <!-- Tab: Todos -->
      <button type="button" @click="$store.tierlist.setPoolTab('all')"
        class="px-2.5 py-1.5 font-semibold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer hover:text-white"
        :style="$store.tierlist.poolTab === 'all'
          ? { color: $store.settings.accentColor || 'var(--wiki-accent, #C8AA6E)', borderBottomColor: $store.settings.accentColor || 'var(--wiki-accent, #C8AA6E)' }
          : { color: 'var(--wiki-text-muted, #94a3b8)', borderBottomColor: 'transparent' }">
        <span>Todos</span>
        <span class="text-[11px] opacity-70 tabular-nums"
          x-text="$store.tierlist.totalUnassignedCount"></span>
      </button>
      <!-- Tab: De Plantilla (Solo si la lista actual tiene personajes importados) -->
      <button type="button" x-show="$store.tierlist.currentTemplateCharacters.length > 0"
        @click="$store.tierlist.setPoolTab('template')"
        class="px-2.5 py-1.5 font-semibold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer hover:text-white"
        :style="$store.tierlist.poolTab === 'template'
          ? { color: '#fbbf24', borderBottomColor: '#fbbf24' }
          : { color: 'var(--wiki-text-muted, #94a3b8)', borderBottomColor: 'transparent' }">
        <i data-lucide="globe" class="w-3.5 h-3.5 text-amber-400"></i>
        <span>De Plantilla</span>
        <span class="text-[11px] opacity-70 tabular-nums"
          x-text="$store.tierlist.templateUnassignedCount"></span>
      </button>
      <!-- Tab: Con Ficha -->
      <button type="button" @click="$store.tierlist.setPoolTab('sheets')"
        class="px-2.5 py-1.5 font-semibold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer hover:text-white"
        :style="$store.tierlist.poolTab === 'sheets'
          ? { color: $store.settings.accentColor || 'var(--wiki-accent, #C8AA6E)', borderBottomColor: $store.settings.accentColor || 'var(--wiki-accent, #C8AA6E)' }
          : { color: 'var(--wiki-text-muted, #94a3b8)', borderBottomColor: 'transparent' }">
        <i data-lucide="file-text" class="w-3.5 h-3.5"></i>
        <span>Con Ficha</span>
        <span class="text-[11px] opacity-70 tabular-nums"
          x-text="$store.tierlist.registeredUnassignedCount"></span>
      </button>
      <!-- Tab: Mis Invitados (Creados manualmente) -->
      <button type="button" @click="$store.tierlist.setPoolTab('guests')"
        class="px-2.5 py-1.5 font-semibold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer hover:text-white"
        :style="$store.tierlist.poolTab === 'guests'
          ? { color: '#c4b5fd', borderBottomColor: '#a78bfa' }
          : { color: 'var(--wiki-text-muted, #94a3b8)', borderBottomColor: 'transparent' }">
        <i data-lucide="user-check" class="w-3.5 h-3.5 text-violet-400"></i>
        <span>Mis Invitados</span>
        <span class="text-[11px] opacity-70 tabular-nums"
          x-text="$store.tierlist.manualGuestUnassignedCount"></span>
      </button>

      <!-- Botones Rápidos de Pack cuando se está en pestaña Invitados (sin cajas) -->
      <template x-if="$store.tierlist.poolTab === 'guests' && $store.tierlist.currentManualGuestCharacters.length > 0">
        <div class="flex items-center gap-1 pl-2 ml-1 border-l border-white/10 shrink-0">
          <button type="button" @click="$store.tierlist.exportGuestsPack()"
            class="wiki-flat-btn !py-1 !px-2 text-[11px] !text-emerald-300 hover:!text-white"
            title="Exportar todos tus invitados manuales a un archivo .guestpack.json">
            <i data-lucide="download" class="w-3 h-3 text-emerald-400"></i>
            <span>Exportar Pack</span>
          </button>
          <button type="button" @click="$store.tierlist.triggerGuestPackImport()"
            class="wiki-flat-btn !py-1 !px-2 text-[11px] !text-fuchsia-300 hover:!text-white"
            title="Importar un paquete de invitados desde archivo .json">
            <i data-lucide="upload" class="w-3 h-3 text-fuchsia-400"></i>
            <span>Importar Pack</span>
          </button>
        </div>
      </template>
    </div>

    <div x-show="!$store.tierlist.isPoolDocked" class="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
      <i data-lucide="info" class="w-3.5 h-3.5 shrink-0" :style="\`color: \${$store.tierlist.getMultiselectAccentColor()};\`"></i>
      <span><kbd class="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 font-bold text-[10px]" :style="\`color: \${$store.tierlist.getMultiselectAccentColor()};\`">W A S D</kbd> desplazarse en banco · <kbd class="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 font-bold text-[10px]" :style="\`color: \${$store.tierlist.getMultiselectAccentColor()};\`">1-9</kbd> clasificar a fila · <kbd class="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 font-bold text-[10px]">0 / Backspace</kbd> devolver · <kbd class="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 font-bold text-[10px]">Shift / Ctrl</kbd> selección múltiple.</span>
    </div>
  </div>

  <!-- Banner HUD: Modo Destino Rápido Activo (montado con x-if para que :style nunca anule display:none) -->
  <template x-if="$store.tierlist.activeTargetTierId">
    <div
      class="px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-xs font-mono shadow-lg animate-fade-in transition-all"
      :style="{
        backgroundColor: 'rgba(' + ($store.settings.rgbChannels || '0, 240, 255') + ', 0.14)',
        border: '1px solid ' + ($store.settings.accentColor || '#00f0ff') + '66'
      }">
      <div class="flex items-center gap-2 flex-wrap">
        <i data-lucide="arrow-down-to-line" class="w-4 h-4 shrink-0"
          :style="{ color: $store.settings.accentColor || 'var(--wiki-accent, #C8AA6E)' }"></i>
        <span class="text-slate-300">Modo Destino Rápido activo: Los clics en los personajes del banco los envían directamente a</span>
        <span class="px-2.5 py-0.5 rounded-md font-title font-black uppercase text-white shadow-sm border border-white/30"
          :style="{ background: $store.tierlist.getTierBackground($store.tierlist.tiers.find(t => t.id === $store.tierlist.activeTargetTierId)) }"
          x-text="\`Rango \${$store.tierlist.tiers.find(t => t.id === $store.tierlist.activeTargetTierId)?.label || ''}\`"></span>
      </div>
      <button type="button" @click.stop="$store.tierlist.clearActiveTargetTier()"
        class="wiki-flat-btn !py-1 !px-2.5 text-xs font-bold shrink-0"
        title="Desactivar modo destino (Esc)">
        <i data-lucide="x" class="w-3 h-3"></i>
        <span>Desactivar (Esc)</span>
      </button>
    </div>
  </template>

  <!-- Cuadrícula de Fichas Disponibles -->
  <div id="tierlist-pool-scroll-grid"
    class="tier-dropzone-grid flex items-center flex-wrap min-h-[95px] p-3.5 rounded-xl bg-black/40 border border-white/5"
    :class="[
      $store.tierlist.poolAlignment === 'center' ? 'justify-center' : 'justify-start',
      $store.tierlist.isPoolDocked ? 'max-h-[34vh] overflow-y-auto custom-scrollbar content-start' : ''
    ]"
    :style="\`gap: \${$store.tierlist.itemGap ?? 10}px;\`"
    @dragover.prevent="$store.tierlist.handlePoolGridDragOver($event)"
    @drop.prevent.stop="$store.tierlist.handleDropOnPool($event)"
    @click="$store.tierlist.handlePoolClick($event)">

    <!-- Estado Vacío Contextual del Banco -->
    <div x-show="$store.tierlist.unassignedCharacters.length === 0"
      class="w-full py-10 text-center text-slate-400 text-xs font-mono space-y-2">
      <template x-if="$store.tierlist.poolTab === 'template'">
        <div class="flex flex-col items-center gap-2">
          <i data-lucide="globe" class="w-8 h-8 text-amber-400/60"></i>
          <p>No hay operativos de la plantilla disponibles en el banco (o ya fueron clasificados en el tablero).</p>
        </div>
      </template>
      <template x-if="$store.tierlist.poolTab === 'guests'">
        <div class="flex flex-col items-center gap-2">
          <i data-lucide="user-plus" class="w-8 h-8 text-violet-400/60"></i>
          <p>No tienes personajes invitados manuales sin ficha añadidos.</p>
          <div class="flex items-center gap-2 pt-1 flex-wrap justify-center">
            <button type="button" @click="$store.tierlist.openAddGuestModal()"
              class="souls-btn souls-btn-primary text-xs">
              + Añadir sin Ficha
            </button>
            <button type="button" @click="$store.tierlist.triggerGuestPackImport()"
              class="souls-btn text-xs">
              <i data-lucide="upload" class="w-3.5 h-3.5"></i>
              <span>Importar Pack (.json)</span>
            </button>
          </div>
        </div>
      </template>
      <template x-if="$store.tierlist.poolTab === 'sheets'">
        <p>No hay operativos con ficha disponibles en el banco (o ya fueron clasificados en el tablero).</p>
      </template>
      <template x-if="$store.tierlist.poolTab === 'all'">
        <div>
          <p
            x-show="!$store.tierlist.searchQuery && $store.characters.list.length === 0 && $store.tierlist.currentManualGuestCharacters.length === 0 && $store.tierlist.currentTemplateCharacters.length === 0">
            No hay personajes disponibles. ¡Crea fichas en el panel, importa una plantilla o añade invitados!
          </p>
          <p
            x-show="!$store.tierlist.searchQuery && ($store.characters.list.length > 0 || $store.tierlist.currentManualGuestCharacters.length > 0 || $store.tierlist.currentTemplateCharacters.length > 0)">
            ¡Excelente trabajo! Todos los operativos disponibles están clasificados en el tablero.
          </p>
          <p x-show="$store.tierlist.searchQuery">Ningún operativo coincide con el filtro de búsqueda.</p>
        </div>
      </template>
    </div>

    <template x-for="(char, charIdx) in $store.tierlist.visibleUnassignedCharacters" :key="char.id">
      <div class="tier-pool-item-wrapper tierlist-pool-item-virtual relative inline-flex items-center shrink-0 group"
        :id="'tier-pool-item-' + char.id"
        :data-pool-char-id="char.id"
        :data-pool-idx="charIdx"
        :class="[showQuickMenu ? 'z-50' : '', $store.tierlist.isCharacterSelected(char.id) ? 'is-pool-selected' : '']"
        x-data="{
          showQuickMenu: false,
          quickMenuPos: '',
          toggleQuickMenuAt(anchorEl) {
            this.showQuickMenu = !this.showQuickMenu;
            if (this.showQuickMenu) {
              const target = anchorEl || this.$el;
              const rect = target.getBoundingClientRect();
              const w = $store.tierlist.hasLongTierLabels ? 240 : 196;
              const left = Math.max(8, Math.min(window.innerWidth - w - 8, rect.left + rect.width / 2 - w / 2));
              const openUp = rect.top > 300 && (rect.bottom + 300 > window.innerHeight || rect.top > window.innerHeight - rect.bottom);
              this.quickMenuPos = openUp
                ? ('position: fixed; z-index: 999950; left: ' + Math.round(left) + 'px; bottom: ' + Math.round(window.innerHeight - rect.top + 8) + 'px;')
                : ('position: fixed; z-index: 999950; left: ' + Math.round(left) + 'px; top: ' + Math.round(rect.bottom + 8) + 'px;');
            }
          }
        }"
        @dragover.prevent.stop="$store.tierlist.handlePoolItemDragOver($event, char.id, charIdx)"
        @dragleave.stop="$store.tierlist.handlePoolItemDragLeave($event)"
        @drop.prevent.stop="$store.tierlist.handlePoolItemDrop($event, char.id, charIdx)">

        <!-- Indicador de Inserción Láser Cyber (Lado Izquierdo) -->
        <div x-show="$store.tierlist.isDragging && $store.tierlist.dragOverTarget?.type === 'pool' && $store.tierlist.dragOverTarget?.charId === char.id && $store.tierlist.dragOverTarget?.side === 'left'"
          class="tier-drop-indicator-line indicator-left"
          :style="\`--indicator-accent: \${$store.settings.accentColor || '#00f0ff'}; --indicator-glow: \${$store.settings.disableGlowEffects ? 'transparent' : ($store.settings.glowColor || $store.settings.accentColor || '#00f0ff')};\`"
          x-cloak></div>

        <!-- Indicador de Inserción Láser Cyber (Lado Derecho) -->
        <div x-show="$store.tierlist.isDragging && $store.tierlist.dragOverTarget?.type === 'pool' && $store.tierlist.dragOverTarget?.charId === char.id && $store.tierlist.dragOverTarget?.side === 'right'"
          class="tier-drop-indicator-line indicator-right"
          :style="\`--indicator-accent: \${$store.settings.accentColor || '#00f0ff'}; --indicator-glow: \${$store.settings.disableGlowEffects ? 'transparent' : ($store.settings.glowColor || $store.settings.accentColor || '#00f0ff')};\`"
          x-cloak></div>

        <div class="tier-operative-token relative p-1 select-none flex flex-col items-center cursor-pointer" draggable="false"
          @mouseenter="$store.tierlist.hoveredCharId = char.id"
          @mouseleave="if ($store.tierlist.hoveredCharId === char.id) $store.tierlist.hoveredCharId = null"
          @pointerdown="$store.tierlist.beginPointerDrag($event, char.id, { type: 'pool' })"
          @click.stop="$store.tierlist.handleTokenClick($event, char.id, null, 'pool')"
          @contextmenu.prevent="toggleQuickMenuAt($el)"
          :class="[
            $store.tierlist.isItemDimmedOnDrag(char.id) ? 'opacity-35 scale-95' : '',
            $store.tierlist.isCharacterSelected(char.id) ? 'scale-105 z-20' : ''
          ]"
          :title="\`\${char.name || 'Sin Nombre'}\${char.role || char.basics?.role ? ' • ' + (char.role || char.basics?.role) : ''}\${$store.tierlist.getCharacterNote(char.id) ? ' — Nota: ' + $store.tierlist.getCharacterNote(char.id) : ''} (Arrastrar: reposicionar en banco o clasificar · Clic: seleccionar · Ctrl+Clic: múltiple · Shift+Clic: rango · Clic derecho: menú)\`">

          <!-- Avatar Wrapper -->
          <div class="relative shrink-0 flex items-center justify-center"
            :style="$store.tierlist.getTokenWrapperStyle(char)">

            <!-- Checkmark badge de Selección Múltiple -->
            <template x-if="$store.tierlist.isCharacterSelected(char.id)">
              <div class="absolute -top-1.5 -right-1.5 z-40 w-5 h-5 rounded-full flex items-center justify-center font-black border-2 border-black animate-scale-in"
                :style="$store.tierlist.getMultiselectBadgeStyle()">
                <i data-lucide="check" class="w-3.5 h-3.5 stroke-[3]"></i>
              </div>
            </template>

            <!-- Botón flotante para menú rápido (visible en hover para fácil acceso en escritorio/móvil) -->
            <button type="button"
              x-show="!$store.tierlist.isCharacterSelected(char.id)"
              @click.stop="toggleQuickMenuAt($el.closest('.tier-operative-token'))"
              class="absolute -top-1.5 -right-1.5 z-30 w-5 h-5 rounded-full bg-slate-900/90 border border-white/30 text-slate-300 hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md cursor-pointer"
              title="Opciones y asignación rápida">
              <i data-lucide="more-horizontal" class="w-3 h-3"></i>
            </button>

            <!-- Caja Interna del Avatar -->
            <div
              class="tier-token-avatar-box overflow-hidden flex items-center justify-center relative"
              :class="[$store.tierlist.getTokenAvatarBoxClass(char), $store.tierlist.getTokenAvatarBoxSizeClass(char)]"
              :style="[ $store.tierlist.getTokenAvatarBoxStyle(char), $store.tierlist.getTokenSelectionBoxStyle(char.id) ].filter(Boolean).join('; ')">

              <template
                x-if="char.basics?.useIconForPfp ? Boolean(char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : Boolean(char.basics?.avatarDataUrl || char.basics?.iconDataUrl)">
                <div class="relative w-full h-full flex items-center justify-center"
                  x-data="{ imgLoaded: false }"
                  x-init="$nextTick(() => { if ($refs.poolImg?.complete && $refs.poolImg?.naturalWidth > 0) imgLoaded = true; })">
                  <div x-show="!imgLoaded" data-export-ignore="true"
                    class="absolute inset-0 flex items-center justify-center bg-[#090c12]/80 pointer-events-none z-10">
                    ${renderSatelliteRing('w-5 h-5')}
                  </div>
                  <img x-ref="poolImg"
                    :src="char.basics?.useIconForPfp ? (char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : (char.basics?.avatarDataUrl || char.basics?.iconDataUrl)"
                    :class="[$store.tierlist.getTokenImageClass(char), 'transition-opacity duration-150', imgLoaded ? 'opacity-100' : 'opacity-0']"
                    @load="imgLoaded = true; $store.tierlist.captureImageRatio(char, $el)"
                    @error="imgLoaded = true"
                    draggable="false"
                    :style="$store.tierlist.getTokenImageStyle(char)"
                    crossorigin="anonymous" loading="lazy" decoding="async" alt="" />
                </div>
              </template>

              <template
                x-if="!(char.basics?.useIconForPfp ? Boolean(char.basics?.iconDataUrl || char.basics?.avatarDataUrl) : Boolean(char.basics?.avatarDataUrl || char.basics?.iconDataUrl))">
                <span class="w-full h-full flex items-center justify-center font-title font-black"
                  :style="\`background: var(--wiki-bg-elevated); color: var(--wiki-text-main); font-size: \${Math.round(($store.tierlist.tokenSize || 72) * 0.32)}px;\`"
                  x-text="(char.name || '?').charAt(0).toUpperCase()"></span>
              </template>

              <!-- Indicador discreto de nota breve -->
              <span x-show="Boolean($store.tierlist.getCharacterNote(char.id))" x-cloak
                data-tierlist-note-dot="true" data-protect-circle="true" data-protect-radius="true"
                class="absolute bottom-1 left-1 w-2 h-2 rounded-full z-30 pointer-events-none ring-1 ring-black/60"
                style="background-color: var(--wiki-accent, #C8AA6E);"></span>

              <!-- Etiqueta PLANTILLA para personajes de TierMaker / plantilla web -->
              <template x-if="$store.tierlist.shouldShowTemplateBadge(char)">
                <span
                  class="absolute top-0.5 left-0.5 px-1 py-0.2 rounded text-[7px] font-mono font-black bg-amber-500 text-black z-20 shadow-md border border-amber-300/40 pointer-events-none">PLANTILLA</span>
              </template>

              <!-- Etiqueta INVITADO para personajes manuales creados por el usuario -->
              <template x-if="$store.tierlist.shouldShowGuestBadge(char)">
                <span
                  class="absolute top-0.5 left-0.5 px-1 py-0.2 rounded text-[7px] font-mono font-black bg-violet-600 text-white z-20 shadow-md border border-violet-300/40 pointer-events-none">INVITADO</span>
              </template>
            </div>

            <!-- Steam Frame Overlay (solo si el avatar es cuadrado perfecto 1:1) -->
            <template x-if="$store.characters.canRenderTierlistSteamFrame(char, $store.tierlist.tokenAspectRatio)">
              <img :src="char.basics.avatarFrame.url" class="steam-avatar-frame-overlay pointer-events-none"
                crossorigin="anonymous" alt="" />
            </template>

            <!-- Banner de Nombre SUPERPUESTO (solo si nameplateStyle === 'overlay') -->
            <template x-if="($store.tierlist.nameplateStyle || 'below') === 'overlay'">
              <div
                class="tier-token-nameplate absolute bottom-0 inset-x-0 px-1 pt-2 pb-0.5 pointer-events-none z-30"
                :class="char.basics?.avatarFrame?.url || char.basics?.avatarShape === 'square' ? 'rounded-b-none' : 'rounded-b-xl'">
                <p class="font-mono text-center text-white truncate font-black leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,1)]"
                  :style="\`font-size: \${Math.max(8, Math.min(11, Math.round(($store.tierlist.tokenSize || 72) * 0.13)))}px;\`"
                  x-text="char.name || 'Operativo'"></p>
              </div>
            </template>
          </div>

          <!-- Banner de Nombre DEBAJO (DEFAULT: marcos y banners de Steam 100% visibles y libres!) -->
          <template x-if="($store.tierlist.nameplateStyle || 'below') === 'below'">
            <div class="tier-token-nameplate-below mt-1 w-full px-1 py-0.5 rounded-md text-center pointer-events-none transition-all"
              :style="$store.tierlist.getTokenNameplateBelowStyle(char)">
              <p class="font-mono text-white font-black truncate leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,1)]"
                :style="\`font-size: \${Math.max(8, Math.min(11, Math.round(($store.tierlist.tokenSize || 72) * 0.13)))}px;\`"
                x-text="char.name || 'Operativo'"></p>
            </div>
          </template>
        </div>

        <!-- Menú Flotante de Asignación Rápida (Teletransportado a body para quedar siempre por encima de otros personajes y del scroll del banco) -->
        <template x-if="showQuickMenu">
          <template x-teleport="body">
          <div @click.outside="showQuickMenu = false"
            @keydown.escape.window="showQuickMenu = false"
            class="tierlist-dropdown-surface wimsf-cascade-menu p-2.5 rounded-xl shadow-2xl text-xs flex flex-col gap-2 select-none"
            :style="quickMenuPos"
            :class="$store.tierlist.hasLongTierLabels ? 'w-56 sm:w-64' : 'w-52'">

            <div
              class="text-[10px] font-mono uppercase tracking-wider font-bold px-1 text-center border-b pb-1"
              style="color: var(--wiki-accent); border-color: var(--wiki-border);">
              Clasificar en:
            </div>

            <div class="grid gap-1.5 max-h-56 overflow-y-auto custom-scrollbar p-0.5"
              :class="$store.tierlist.hasLongTierLabels ? 'grid-cols-2' : 'grid-cols-3'">
              <template x-for="t in $store.tierlist.tiers" :key="t.id">
                <button type="button" @click="$store.tierlist.assignCharacter(char.id, t.id); showQuickMenu = false"
                  class="h-9 px-1.5 py-1 rounded-lg flex items-center justify-center text-center transition-transform hover:scale-105 active:scale-95 cursor-pointer shadow-sm border border-white/20 text-white overflow-hidden relative group/tbtn"
                  :style="\`background: \${$store.tierlist.getTierBackground(t)};\`"
                  :title="t.label">
                  <span class="w-full pointer-events-none font-title font-black uppercase block"
                    :style="$store.tierlist.getQuickMenuLabelStyle(t)"
                    x-text="t.label"></span>
                </button>
              </template>
            </div>

            <!-- Nota breve opcional (1 línea compacta) -->
            <div class="pt-1.5 border-t flex items-center gap-1.5" style="border-color: var(--wiki-border);" @click.stop>
              <i data-lucide="message-square-text" class="w-3.5 h-3.5 shrink-0 opacity-65" style="color: var(--wiki-accent);"></i>
              <input type="text" maxlength="120"
                :value="$store.tierlist.getCharacterNote(char.id)"
                @input="$store.tierlist.setCharacterNote(char.id, $el.value)"
                @keydown.enter.prevent="showQuickMenu = false"
                placeholder="Nota breve (opcional)..."
                class="no-multiline flex-1 min-w-0 bg-transparent border-b text-[11px] py-0.5 focus:outline-none"
                style="border-color: var(--wiki-border); color: var(--wiki-text-main);" />
              <button type="button" x-show="Boolean($store.tierlist.getCharacterNote(char.id))"
                @click="$store.tierlist.setCharacterNote(char.id, '')"
                class="p-0.5 opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                style="color: var(--wiki-text-muted);" title="Borrar nota">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </div>

            <!-- Opción extra: Editar, Promover o Eliminar personaje temporal si es Guest -->
            <template x-if="char.isGuest">
              <div class="mt-0.5 pt-1.5 border-t space-y-0.5" style="border-color: var(--wiki-border);">
                <button type="button" @click="$store.tierlist.promoteGuestToOfficial(char.id); showQuickMenu = false"
                  class="w-full py-1.5 px-2 rounded-lg hover:bg-emerald-500/15 text-emerald-500 font-mono text-[10.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  title="Promover este invitado temporal a una ficha oficial guardada permanentemente">
                  <i data-lucide="sparkles" class="w-3 h-3"></i>
                  <span>Convertir a Ficha Oficial</span>
                </button>
                <button type="button" @click="$store.tierlist.editGuestCharacter(char.id); showQuickMenu = false"
                  class="tierlist-menu-item w-full py-1.5 px-2 rounded-lg font-mono text-[10.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  title="Editar nombre, reencuadrar o cambiar imagen de este invitado">
                  <i data-lucide="crop" class="w-3 h-3"></i>
                  <span>Editar / Encuadrar</span>
                </button>
                <button type="button" @click="$store.tierlist.confirmRemoveGuestCharacter(char.id); showQuickMenu = false"
                  class="w-full py-1.5 px-2 rounded-lg hover:bg-rose-500/15 text-rose-400 font-mono text-[10.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  :title="char.isTemplate ? 'Eliminar este personaje de la plantilla' : 'Eliminar este personaje invitado'">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                  <span x-text="char.isTemplate ? 'Eliminar de la Plantilla' : 'Eliminar Invitado'"></span>
                </button>
              </div>
            </template>
          </div>
          </template>
        </template>

      </div>
    </template>

    <!-- Barra de Paginación / Cargar Más si el Banco supera el lote activo -->
    <div x-show="!$store.tierlist.searchQuery && $store.tierlist.unassignedCharacters.length > $store.tierlist.visibleUnassignedCharacters.length"
      class="w-full flex flex-col sm:flex-row items-center justify-between gap-3 pt-3.5 pb-1 border-t border-white/10 select-none">
      <span class="text-[11px] font-mono text-slate-400">
        Mostrando <strong class="font-bold" :style="'color: ' + ($store.settings.accentColor || '#00f0ff')" x-text="$store.tierlist.visibleUnassignedCharacters.length"></strong> de <strong class="text-white font-bold" x-text="$store.tierlist.unassignedCharacters.length"></strong> operativos en reserva
      </span>
      <div class="flex items-center gap-2">
        <button type="button" @click="$store.tierlist.loadMorePool(80)"
          class="souls-btn souls-btn-primary text-xs">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          <span>Cargar más (+80)</span>
        </button>
        <button type="button" @click="$store.tierlist.loadAllPool()"
          class="souls-btn text-xs">
          <span>Mostrar todos <span class="opacity-65 tabular-nums ml-0.5" x-text="$store.tierlist.unassignedCharacters.length"></span></span>
        </button>
      </div>
    </div>

  </div>

</div>
`;
}
