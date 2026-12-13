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

  <!-- Lado Derecho: Barra de Comandos agrupada por función (Historial │ Lista y Estilo │ Navegación) -->
  <div class="flex items-center gap-2 shrink-0 flex-wrap">

    <!-- Grupo 1: Historial (Deshacer / Rehacer) -->
    <div class="inline-flex items-center h-9 rounded-xl bg-white/[0.04] border border-white/15 overflow-hidden divide-x divide-white/10">
      <button type="button" @click="$store.tierlist.undo()"
        :disabled="!$store.tierlist.undoStack || $store.tierlist.undoStack.length === 0"
        class="h-full px-2.5 text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center justify-center"
        title="Deshacer último cambio (Ctrl + Z)" aria-label="Deshacer">
        <i data-lucide="undo-2" class="w-4 h-4"></i>
      </button>
      <button type="button" @click="$store.tierlist.redo()"
        :disabled="!$store.tierlist.redoStack || $store.tierlist.redoStack.length === 0"
        class="h-full px-2.5 text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center justify-center"
        title="Rehacer cambio (Ctrl + Y)" aria-label="Rehacer">
        <i data-lucide="redo-2" class="w-4 h-4"></i>
      </button>
    </div>

    <div class="hidden sm:block h-5 w-px bg-white/10 mx-0.5 shrink-0"></div>

    <!-- Grupo 2: Gestión de Lista y Apariencia -->
    <div class="inline-flex items-center gap-1.5">
      <!-- 1. Botón: Mis Listas -->
      <button type="button" @click="$store.tierlist.openListsModal()"
        class="h-9 px-3 sm:px-3.5 rounded-xl border transition-all text-xs font-mono font-bold flex items-center gap-2 cursor-pointer hover:brightness-110"
        style="background-color: var(--wiki-accent-dim, rgba(200,170,110,0.14)); border-color: var(--wiki-accent, var(--accent)); color: var(--text-primary, #ffffff);"
        title="Ver, cambiar y gestionar todas mis Tier Lists guardadas">
        <i data-lucide="folder-kanban" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, var(--accent));"></i>
        <span class="hidden sm:inline">Mis Listas</span>
        <span class="px-1.5 py-0.5 rounded bg-black/35 text-[10px] font-mono font-black leading-none"
          style="color: var(--wiki-accent, var(--accent));"
          x-text="\`\${$store.tierlist.lists.length}\`"></span>
      </button>

      <!-- 2. Menú Desplegable: Apariencia Visual -->
      <div class="relative" x-data="{ openAppearance: false, appearanceTab: 'tokens', activeRadiusCategory: 'registered' }">
        <button type="button" @click="openAppearance = !openAppearance"
          class="h-9 px-3 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-mono font-bold"
          title="Ajustes visuales de fichas y tablero">
          <i data-lucide="sliders-horizontal" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
          <span class="hidden md:inline">Apariencia</span>
        </button>

      <div x-show="openAppearance" @click.outside="openAppearance = false"
        x-transition:enter="transition ease-out duration-150"
        x-transition:enter-start="opacity-0 scale-95 -translate-y-1"
        x-transition:enter-end="opacity-100 scale-100 translate-y-0"
        x-transition:leave="transition ease-in duration-100"
        x-transition:leave-start="opacity-100 scale-100 translate-y-0"
        x-transition:leave-end="opacity-0 scale-95 -translate-y-1"
        class="tierlist-dropdown-surface absolute right-0 top-full mt-2 w-[310px] rounded-2xl border shadow-2xl z-50 overflow-hidden text-xs select-none"
        style="background-color: var(--bg-panel, #14161e); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14));"
        x-cloak>

        <!-- Selector de pestaña compacto (sin scroll infinito) -->
        <div class="p-2.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
          <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border"
            style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
            <button type="button" @click="appearanceTab = 'tokens'"
              class="py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              :style="appearanceTab === 'tokens'
                ? 'background: var(--wiki-accent); color: #111;'
                : 'color: var(--wiki-text-muted);'">
              <i data-lucide="layout-grid" class="w-3.5 h-3.5"></i>
              <span>Fichas</span>
            </button>
            <button type="button" @click="appearanceTab = 'board'"
              class="py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              :style="appearanceTab === 'board'
                ? 'background: var(--wiki-accent); color: #111;'
                : 'color: var(--wiki-text-muted);'">
              <i data-lucide="rows-3" class="w-3.5 h-3.5"></i>
              <span>Tablero</span>
            </button>
          </div>
        </div>

        <!-- PESTAÑA 1: FICHAS -->
        <div x-show="appearanceTab === 'tokens'" class="p-3.5 space-y-3.5 max-h-[70vh] overflow-y-auto custom-scrollbar">

          <!-- Tamaño -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="font-medium" style="color: var(--wiki-text-main);">Tamaño</span>
              <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                x-text="$store.tierlist.tokenSizeLabel"></span>
            </div>
            <input type="range" min="48" max="112" step="4" :value="$store.tierlist.tokenSize || 72"
              @input="$store.tierlist.setTokenSize($el.value)"
              class="wiki-range w-full cursor-pointer" />
            <div class="grid grid-cols-4 gap-1 p-0.5 rounded-lg border text-[10.5px] font-mono"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.tierlist.setTokenSize(56)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.tokenSize || 72) === 56 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                56px
              </button>
              <button type="button" @click="$store.tierlist.setTokenSize(72)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.tokenSize || 72) === 72 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                72px
              </button>
              <button type="button" @click="$store.tierlist.setTokenSize(88)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.tokenSize || 72) === 88 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                88px
              </button>
              <button type="button" @click="$store.tierlist.setTokenSize(104)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.tokenSize || 72) === 104 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                104px
              </button>
            </div>
          </div>

          <!-- Proporción del marco (Cuadrado, Horizontal, Vertical, Panorámico o Auto) -->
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
                title="Original: respeta automáticamente tu recorte o las dimensiones reales de cada imagen sin recortar">
                Auto
              </button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('square')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'square' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Forzar cuadrado clásico (1:1)">
                1:1
              </button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('landscape')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'landscape' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Forzar rectangular horizontal (4:3, ideal Battle Cats)">
                4:3
              </button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('portrait')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'portrait' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Forzar rectangular vertical (3:4, ideal Clash Royale / cartas)">
                3:4
              </button>
              <button type="button" @click="$store.tierlist.setTokenAspectRatio('wide')"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenAspectRatio === 'wide' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Forzar panorámico horizontal (16:9)">
                16:9
              </button>
            </div>
          </div>

          <!-- Encuadre de imagen (cuando se usa una proporción fija) -->
          <div x-show="$store.tierlist.tokenAspectRatio !== 'auto'" class="space-y-1.5">
            <span class="font-medium block" style="color: var(--wiki-text-main);">Encuadre de imagen</span>
            <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border text-[11px]"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.tierlist.setTokenImageFit('cover')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenImageFit === 'cover' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Llena todo el marco (recorta bordes sobrantes)">
                Rellenar
              </button>
              <button type="button" @click="$store.tierlist.setTokenImageFit('contain')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.tokenImageFit === 'contain' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Muestra la imagen completa sin recortar dentro del marco">
                Sin recorte
              </button>
            </div>
          </div>

          <!-- Separación -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="font-medium" style="color: var(--wiki-text-main);">Separación</span>
              <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                x-text="$store.tierlist.itemGapLabel"></span>
            </div>
            <input type="range" min="0" max="36" step="2" :value="$store.tierlist.itemGap ?? 10"
              @input="$store.tierlist.setItemGap($el.value)"
              class="wiki-range w-full cursor-pointer" />
            <div class="grid grid-cols-4 gap-1 p-0.5 rounded-lg border text-[10.5px] font-mono"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.tierlist.setItemGap(0)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.itemGap ?? 10) === 0 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                0px
              </button>
              <button type="button" @click="$store.tierlist.setItemGap(6)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.itemGap ?? 10) === 6 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                6px
              </button>
              <button type="button" @click="$store.tierlist.setItemGap(10)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.itemGap ?? 10) === 10 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                10px
              </button>
              <button type="button" @click="$store.tierlist.setItemGap(18)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.itemGap ?? 10) === 18 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                18px
              </button>
            </div>
          </div>

          <!-- Nombres -->
          <div class="space-y-1.5">
            <span class="font-medium block" style="color: var(--wiki-text-main);">Nombres</span>
            <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[11px]"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.tierlist.setNameplateStyle('below')"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.nameplateStyle || 'below') === 'below' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Debajo
              </button>
              <button type="button" @click="$store.tierlist.setNameplateStyle('overlay')"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.nameplateStyle === 'overlay' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Sobre
              </button>
              <button type="button" @click="$store.tierlist.setNameplateStyle('hidden')"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.nameplateStyle === 'hidden' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Oculto
              </button>
            </div>
          </div>

          <!-- Mostrar marco por tipo de ficha (reubicado desde Configuración → Extras) -->
          <div class="space-y-1.5 pt-2 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium" style="color: var(--wiki-text-main);">Marco de fichas</span>
              <button type="button"
                @click="const allOn = $store.settings.tierlistShowFrameRegistered && $store.settings.tierlistShowFrameGuest && $store.settings.tierlistShowFrameTemplate; $store.settings.tierlistShowFrameRegistered = !allOn; $store.settings.tierlistShowFrameGuest = !allOn; $store.settings.tierlistShowFrameTemplate = !allOn; $store.settings.saveGlobalSettings();"
                class="text-[10.5px] font-mono hover:underline cursor-pointer"
                style="color: var(--wiki-accent);"
                x-text="($store.settings.tierlistShowFrameRegistered && $store.settings.tierlistShowFrameGuest && $store.settings.tierlistShowFrameTemplate) ? 'Quitar todos' : 'Activar todos'">
              </button>
            </div>
            <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[10.5px]"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.settings.toggleTierlistShowFrameRegistered()"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.settings.tierlistShowFrameRegistered ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Mostrar u ocultar el borde alrededor de personajes con ficha">
                Con ficha
              </button>
              <button type="button" @click="$store.settings.toggleTierlistShowFrameGuest()"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.settings.tierlistShowFrameGuest ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Mostrar u ocultar el borde alrededor de personajes invitados">
                Invitados
              </button>
              <button type="button" @click="$store.settings.toggleTierlistShowFrameTemplate()"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.settings.tierlistShowFrameTemplate ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'"
                title="Mostrar u ocultar el borde alrededor de personajes importados / de plantilla">
                Plantilla
              </button>
            </div>
          </div>

          <!-- Redondeo de esquinas en vivo (reubicado desde Configuración → Tier List y Sistema) -->
          <div class="space-y-2 pt-2 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium" style="color: var(--wiki-text-main);">Redondeo de esquinas</span>
              <button type="button" @click="$store.settings.toggleTierlistBorderRadiusSync()"
                class="text-[10.5px] font-mono inline-flex items-center gap-1 hover:underline cursor-pointer"
                :style="$store.settings.tierlistBorderRadiusSync ? 'color: var(--wiki-accent); font-weight: 700;' : 'color: var(--wiki-text-muted);'"
                title="Aplicar la misma forma a los 3 tipos de ficha">
                <i data-lucide="link" class="w-3 h-3"></i>
                <span x-text="$store.settings.tierlistBorderRadiusSync ? 'Sincronizados' : 'Sincronizar'"></span>
              </button>
            </div>

            <div class="grid grid-cols-3 gap-1 p-0.5 rounded-lg border text-[10.5px]"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="activeRadiusCategory = 'registered'"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="activeRadiusCategory === 'registered' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Con ficha
              </button>
              <button type="button" @click="activeRadiusCategory = 'guest'"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="activeRadiusCategory === 'guest' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Invitados
              </button>
              <button type="button" @click="activeRadiusCategory = 'template'"
                class="py-1 px-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="activeRadiusCategory === 'template' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Plantilla
              </button>
            </div>

            <div class="flex items-center gap-2">
              <input type="range" min="0" max="50" step="1"
                :value="$store.settings.getTierlistBorderRadius(activeRadiusCategory)"
                @input="$store.settings.setTierlistBorderRadius(activeRadiusCategory, $el.value)"
                class="wiki-range flex-1 cursor-pointer"
                aria-label="Redondeo de esquinas de fichas" />
              <span class="font-mono text-[11px] font-semibold w-9 text-right" style="color: var(--wiki-accent);"
                x-text="$store.settings.getTierlistBorderRadius(activeRadiusCategory) + '%'"></span>
            </div>

            <div class="grid grid-cols-4 gap-1 p-0.5 rounded-lg border text-[10.5px]"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 0)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.settings.getTierlistBorderRadius(activeRadiusCategory) === 0 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                0%
              </button>
              <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 12)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.settings.getTierlistBorderRadius(activeRadiusCategory) === 12 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Suave
              </button>
              <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 25)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.settings.getTierlistBorderRadius(activeRadiusCategory) === 25 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Medio
              </button>
              <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 50)"
                class="py-1 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.settings.getTierlistBorderRadius(activeRadiusCategory) === 50 ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Círculo
              </button>
            </div>
          </div>

        </div>

        <!-- PESTAÑA 2: TABLERO -->
        <div x-show="appearanceTab === 'board'" class="p-3.5 space-y-3.5" x-cloak>

          <!-- Personalizar Fondo -->
          <button type="button" @click="$store.settings.openModal('environment', 'tierlist'); openAppearance = false"
            class="w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-medium transition-colors cursor-pointer hover:bg-white/[0.06]"
            style="background: var(--wiki-bg-elevated, rgba(255,255,255,0.04)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-main);">
            <span class="flex items-center gap-2">
              <i data-lucide="image" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
              <span>Fondo de Tier List</span>
            </span>
            <i data-lucide="chevron-right" class="w-3.5 h-3.5 opacity-60"></i>
          </button>

          <!-- Opacidad de Filas -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="font-medium" style="color: var(--wiki-text-main);">Opacidad de filas</span>
              <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                x-text="\`\${$store.tierlist.rowOpacity ?? 40}%\`"></span>
            </div>
            <input type="range" min="0" max="100" step="5" :value="$store.tierlist.rowOpacity ?? 40"
              @input="$store.tierlist.setRowOpacity($el.value)"
              class="wiki-range w-full cursor-pointer" />
          </div>

          <!-- Ancho de Columna de Rangos (uniforme para todas las filas) -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="font-medium" style="color: var(--wiki-text-main);">Ancho de bloque de rango</span>
              <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                x-text="$store.app.tierLabelWidth ? ($store.app.tierLabelWidth + 'px') : 'Auto'"></span>
            </div>
            <input type="range" min="60" max="240" step="4"
              :value="$store.app.tierLabelWidth ?? 128"
              @input="$store.app.setTierLabelWidth($el.value)"
              class="wiki-range w-full cursor-pointer"
              aria-label="Ancho de bloque de rango" />
            <div class="grid grid-cols-4 gap-1 text-[10.5px]">
              <button type="button" @click="$store.app.resetTierLabelWidth()"
                class="py-1 px-1.5 rounded border text-center font-semibold transition-colors cursor-pointer"
                :style="!$store.app.tierLabelWidth ? 'background: var(--wiki-accent); color: #111; border-color: var(--wiki-accent);' : 'background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);'">
                Auto
              </button>
              <button type="button" @click="$store.app.setTierLabelWidth(72)"
                class="py-1 px-1.5 rounded border text-center font-semibold transition-colors cursor-pointer"
                :style="$store.app.tierLabelWidth === 72 ? 'background: var(--wiki-accent); color: #111; border-color: var(--wiki-accent);' : 'background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);'">
                72px
              </button>
              <button type="button" @click="$store.app.setTierLabelWidth(100)"
                class="py-1 px-1.5 rounded border text-center font-semibold transition-colors cursor-pointer"
                :style="$store.app.tierLabelWidth === 100 ? 'background: var(--wiki-accent); color: #111; border-color: var(--wiki-accent);' : 'background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);'">
                100px
              </button>
              <button type="button" @click="$store.app.setTierLabelWidth(150)"
                class="py-1 px-1.5 rounded border text-center font-semibold transition-colors cursor-pointer"
                :style="$store.app.tierLabelWidth === 150 ? 'background: var(--wiki-accent); color: #111; border-color: var(--wiki-accent);' : 'background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);'">
                150px
              </button>
            </div>
          </div>

          <!-- Alto Mínimo de Fila (uniforme para todas las filas) -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="font-medium" style="color: var(--wiki-text-main);">Alto mínimo de fila</span>
              <span class="font-mono text-[11px] font-semibold" style="color: var(--wiki-accent);"
                x-text="$store.app.tierRowMinHeight ? ($store.app.tierRowMinHeight + 'px') : 'Auto'"></span>
            </div>
            <input type="range" min="48" max="320" step="4"
              :value="$store.app.tierRowMinHeight ?? 112"
              @input="$store.app.setTierRowMinHeight($el.value)"
              class="wiki-range w-full cursor-pointer"
              aria-label="Alto mínimo de fila" />
            <div class="grid grid-cols-4 gap-1 text-[10.5px]">
              <button type="button" @click="$store.app.resetTierRowMinHeight()"
                class="py-1 px-1.5 rounded border text-center font-semibold transition-colors cursor-pointer"
                :style="!$store.app.tierRowMinHeight ? 'background: var(--wiki-accent); color: #111; border-color: var(--wiki-accent);' : 'background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);'">
                Auto
              </button>
              <button type="button" @click="$store.app.setTierRowMinHeight(56)"
                class="py-1 px-1.5 rounded border text-center font-semibold transition-colors cursor-pointer"
                :style="$store.app.tierRowMinHeight === 56 ? 'background: var(--wiki-accent); color: #111; border-color: var(--wiki-accent);' : 'background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);'">
                56px
              </button>
              <button type="button" @click="$store.app.setTierRowMinHeight(84)"
                class="py-1 px-1.5 rounded border text-center font-semibold transition-colors cursor-pointer"
                :style="$store.app.tierRowMinHeight === 84 ? 'background: var(--wiki-accent); color: #111; border-color: var(--wiki-accent);' : 'background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);'">
                84px
              </button>
              <button type="button" @click="$store.app.setTierRowMinHeight(120)"
                class="py-1 px-1.5 rounded border text-center font-semibold transition-colors cursor-pointer"
                :style="$store.app.tierRowMinHeight === 120 ? 'background: var(--wiki-accent); color: #111; border-color: var(--wiki-accent);' : 'background: var(--wiki-bg-elevated, rgba(0,0,0,0.3)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);'">
                120px
              </button>
            </div>
          </div>

          <!-- Ocultar Rangos Vacíos -->
          <div class="flex items-center justify-between gap-2 py-0.5">
            <span class="font-medium" style="color: var(--wiki-text-main);">Ocultar rangos vacíos</span>
            <button type="button" @click="$store.tierlist.toggleHideEmptyTiers()"
              class="wiki-switch shrink-0"
              :class="{ 'is-on': $store.tierlist.hideEmptyTiers }"
              role="switch" :aria-checked="$store.tierlist.hideEmptyTiers">
              <span class="wiki-switch-thumb"></span>
            </button>
          </div>

          <!-- Alineación del Banco -->
          <div class="space-y-1.5">
            <span class="font-medium block" style="color: var(--wiki-text-main);">Alineación del banco</span>
            <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border text-[11px]"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.tierlist.setPoolAlignment('left')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                :style="($store.tierlist.poolAlignment || 'left') === 'left' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                <i data-lucide="align-left" class="w-3 h-3"></i>
                <span>Izquierda</span>
              </button>
              <button type="button" @click="$store.tierlist.setPoolAlignment('center')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                :style="$store.tierlist.poolAlignment === 'center' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                <i data-lucide="align-center" class="w-3 h-3"></i>
                <span>Centrado</span>
              </button>
            </div>
          </div>

          <!-- Operadores en Fila (solo si la Caja de Herramientas está habilitada) -->
          <div x-show="$store.settings.enableTierlistToolbox" class="space-y-1.5 pt-2 border-t"
            style="border-color: var(--wiki-border, rgba(255,255,255,0.08));" x-cloak>
            <span class="font-medium block" style="color: var(--wiki-text-main);">Operadores en fila</span>
            <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg border text-[11px]"
              style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <button type="button" @click="$store.tierlist.setOperatorDisplayMode('symbol')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="($store.tierlist.operatorDisplayMode || 'symbol') === 'symbol' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Solo símbolo
              </button>
              <button type="button" @click="$store.tierlist.setOperatorDisplayMode('card')"
                class="py-1 px-2 rounded text-center font-semibold transition-colors cursor-pointer"
                :style="$store.tierlist.operatorDisplayMode === 'card' ? 'background: var(--wiki-accent); color: #111;' : 'color: var(--wiki-text-muted);'">
                Bloque y nombre
              </button>
            </div>
          </div>

        </div>

        <!-- Pie compacto: Restablecer -->
        <div class="px-3.5 py-2 border-t flex items-center justify-end"
          style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); background: var(--wiki-bg-elevated, rgba(0,0,0,0.2));">
          <button type="button" @click="$store.tierlist.resetAppearanceDefaults(); $store.app.resetTierLabelWidth(); $store.app.resetTierRowMinHeight()"
            class="text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer hover:text-white"
            style="color: var(--wiki-text-muted);"
            title="Restablecer tamaño (72px), proporción (Auto) y separación (10px)">
            <i data-lucide="rotate-ccw" class="w-3 h-3"></i>
            <span>Restablecer (72px / Auto)</span>
          </button>
        </div>

      </div>
    </div>

    <!-- 3. Menú de Acciones Secundarias / Limpieza (⋯) -->
    <div class="relative" x-data="{ openMore: false }">
      <button type="button" @click="openMore = !openMore"
        class="w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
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
        class="tierlist-dropdown-surface absolute right-0 top-full mt-2 w-64 p-3 rounded-2xl shadow-2xl z-50 space-y-1 text-xs select-none" style="background-color: #0b0f19 !important;"
        x-cloak>

        <div class="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold px-2 py-1 border-b border-white/10 mb-1">
          Alcance de Personajes
        </div>

        <!-- Toggle Fichas Registradas -->
        <button type="button" @click="$store.tierlist.toggleCurrentIncludeRegistered(); openMore = false"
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

        <!-- Toggle Mis Invitados -->
        <button type="button" @click="$store.tierlist.toggleCurrentIncludeGuests(); openMore = false"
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

        <div class="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold px-2 py-1 border-b border-white/10 my-1">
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

        <button type="button" @click="$store.tierlist.exportTierListAsJson(); openMore = false"
          class="w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 text-slate-300 hover:text-purple-300 hover:bg-purple-500/15 transition-colors cursor-pointer font-mono"
          title="Descarga una copia completa de esta Tier List en archivo .json con todas sus imágenes">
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

    <div class="hidden sm:block h-5 w-px bg-white/10 mx-0.5 shrink-0"></div>

    <!-- Grupo 3: Volver al Panel Principal -->
    <button type="button" @click="$store.app.openDashboardView()"
      class="h-9 px-3 rounded-xl bg-transparent hover:bg-white/10 border border-white/15 hover:border-white/30 text-slate-300 hover:text-white transition-colors text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
      title="Regresar a la vista principal del Panel">
      <i data-lucide="arrow-left" class="w-4 h-4"></i>
      <span class="hidden sm:inline">Volver</span>
    </button>

  </div>

</div>
`;
}
