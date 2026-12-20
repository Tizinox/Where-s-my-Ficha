/**
 * @file src/ui/views/settings/settingsPresets.ts
 * Vista unificada de Temas y Kits con previsualización elegante integrada
 * en cada tarjeta (sistema y usuario) y controles completos de edición.
 */

export function renderSettingsPresets(): string {
  return `<!-- SUB-PESTAÑA 2: TEMAS Y KITS (PREVISUALIZACIÓN INTEGRADA EN CADA TEMA) -->
<div class="space-y-5" x-data x-init="$store.settings.preloadAllKitFonts()">

  <div class="wiki-settings-pane-head flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="wiki-settings-pane-title">Temas y Kits</h2>
      <p class="wiki-settings-pane-desc">Elige un tema listo para usar o arma tu propio estilo visual en tiempo real con el Diseñador de Kits.</p>
    </div>

    <div class="flex items-center gap-1.5 flex-wrap">
      <template x-if="$store.settings.customFontsEasterEggUnlocked">
        <div class="inline-flex items-center gap-1.5">
          <button type="button"
            data-open-custom-fonts-modal="true"
            @click="$store.settings.openCustomFontsModal()"
            class="wiki-flat-btn"
            title="Abrir gestor de fuentes locales (Living Jukebox)">
            <i data-lucide="type" class="w-3.5 h-3.5"></i>
            <span>Fuentes locales</span>
            <span x-show="($store.settings.customLocalFonts || []).length > 0"
              class="text-[10px] font-mono px-1.5 py-0.5 rounded-full"
              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 18%, transparent); color: var(--wiki-accent, #C8AA6E);"
              x-text="($store.settings.customLocalFonts || []).length"></span>
          </button>
          <span class="wiki-flat-divider"></span>
        </div>
      </template>
      <button type="button" @click="$store.settings.openImportKitModal()" class="wiki-flat-btn" title="Importar kit desde código o JSON">
        <i data-lucide="download" class="w-3.5 h-3.5"></i>
        <span>Importar</span>
      </button>
      <span class="wiki-flat-divider"></span>
      <button type="button" @click="$store.settings.openDesigner()" class="wiki-flat-btn is-primary">
        <i data-lucide="plus" class="w-3.5 h-3.5"></i>
        <span>Crear kit</span>
      </button>
    </div>
  </div>

  <!-- FRANJA PRINCIPAL: TEMA ACTIVO + PERSONALIZAR EN VIVO (PLANO) -->
  <section class="wiki-settings-section flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    x-data="{ get activeKit() { return $store.settings.getActiveThemeKit(); } }">
    <div class="space-y-2 min-w-0">
      <div class="flex items-center gap-2.5 flex-wrap">
        <span class="text-[10px] font-mono font-bold uppercase tracking-wider"
          style="color: var(--wiki-accent);">
          Tema activo
        </span>
        <span class="wiki-flat-divider"></span>
        <span class="text-sm font-semibold text-[var(--wiki-text-main)] truncate"
          x-text="activeKit ? activeKit.name : 'Estilo personalizado'"></span>
      </div>

      <div class="flex items-center gap-3 flex-wrap text-xs" style="color: var(--wiki-text-muted);">
        <div class="flex items-center gap-1.5">
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.accentColor || '#C8AA6E')" title="Primario"></span>
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.secondaryColor || '#8B7355')" title="Secundario"></span>
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.tertiaryColor || '#94A3B8')" title="Terciario"></span>
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.surfaceColor || '#1E1F26')" title="Superficie"></span>
          <span class="w-3.5 h-3.5 rounded-full border border-black/35" data-protect-circle data-protect-radius :style="'background-color:' + ($store.settings.borderColor || '#3D4154')" title="Bordes"></span>
        </div>
        <span class="truncate"
          x-text="\`\${$store.settings.resolveFontName($store.settings.fontDisplay, 'Barlow Condensed')} · \${$store.settings.cornerStyle === 'chamfer' ? 'Biselado' : ($store.settings.cornerStyle === 'sharp' ? 'Recto' : 'Suave')} · \${$store.settings.density === 'compact' ? 'Compacto' : ($store.settings.density === 'comfortable' ? 'Amplio' : 'Normal')}\`"></span>
      </div>
    </div>

    <div class="flex items-center gap-2 shrink-0 flex-wrap">
      <button type="button" @click="$store.settings.openActiveThemeInDesigner()"
        class="wiki-flat-btn is-primary">
        <i data-lucide="palette" class="w-3.5 h-3.5"></i>
        <span>Personalizar tema actual</span>
      </button>
    </div>
  </section>

  <!-- Buscador + filtro por origen (plano sin cajas) -->
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="relative flex-1 min-w-[200px]">
      <i data-lucide="search" class="w-3.5 h-3.5 absolute left-1 top-1/2 -translate-y-1/2 pointer-events-none"
        style="color: var(--wiki-text-dim);"></i>
      <input type="text" x-model="$store.settings.kitSearchQuery"
        placeholder="Buscar tema..."
        class="wiki-flat-input w-full !pl-6 !pr-6" />
      <button type="button" x-show="$store.settings.kitSearchQuery"
        @click="$store.settings.kitSearchQuery = ''"
        class="absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
        style="color: var(--wiki-text-muted);" title="Limpiar">
        <i data-lucide="x" class="w-3.5 h-3.5"></i>
      </button>
    </div>

    <div class="flex items-center gap-1">
      <button type="button" @click="$store.settings.kitCategoryFilter = 'all'"
        :class="{ 'is-active': $store.settings.kitCategoryFilter === 'all' }"
        class="wiki-flat-tab">Todos</button>
      <button type="button" @click="$store.settings.kitCategoryFilter = 'system'"
        :class="{ 'is-active': $store.settings.kitCategoryFilter === 'system' }"
        class="wiki-flat-tab">Incluidos</button>
      <button type="button" @click="$store.settings.kitCategoryFilter = 'custom'"
        :class="{ 'is-active': $store.settings.kitCategoryFilter === 'custom' }"
        class="wiki-flat-tab">Mis kits</button>
    </div>
  </div>

  <!-- CUADRÍCULA UNIFICADA DE TEMAS CON PREVISUALIZACIÓN EDITORIAL EN VIVO -->
  <div id="theme-kits-grid" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <template x-for="kit in $store.settings.filteredThemeKits" :key="kit.id || kit.name">
      <article class="wiki-settings-section wiki-theme-kit-card !p-0 overflow-visible flex flex-col justify-between relative transition-all"
        x-data="{ kitMenuOpen: false, get pv() { return $store.settings.getKitPreviewTokens(kit); } }"
        :class="{ 'is-menu-open': kitMenuOpen }"
        :style="$store.settings.isKitActive(kit) ? 'border-color: var(--wiki-accent); box-shadow: 0 0 0 1px var(--wiki-accent);' : ''">

        <!-- Escenario de Previsualización Elegante del Tema (Header + HUD + Tipografía) -->
        <div class="p-3 pb-0">
          <div class="theme-kit-preview-stage overflow-hidden transition-all"
            data-protect-contrast="true"
            :style="
              'background-color: ' + (pv?.surface || '#1e1f26') + '; ' +
              'border-style: solid; ' +
              'border-width: ' + (pv?.borderWidth || 1) + 'px; ' +
              'border-color: ' + (pv?.border || '#3d4154') + '; ' +
              'border-radius: ' + (pv?.cornerStyle === 'rounded' ? '10px' : '0px') + '; ' +
              'clip-path: ' + (pv?.cornerStyle === 'chamfer' ? 'polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)' : 'none') + '; ' +
              'box-shadow: ' + (pv?.disableGlowEffects ? 'none' : ('0 0 18px ' + (pv?.glow || pv?.accent || '#00F0FF') + '26')) + ';'
            ">

            <!-- Mini Barra Superior (Header armonizado con el tema) -->
            <div class="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b"
              :style="
                'background-color: ' + (pv?.headerBg || '#181920') + '; ' +
                'background-image: ' + (pv?.headerGradient || 'none') + '; ' +
                'border-bottom-color: ' + (pv?.headerBorder || pv?.border || '#3d4154') + '; ' +
                'color: ' + (pv?.headerText || '#eef0f6') + ';'
              ">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2 h-2 rounded-full shrink-0" data-protect-circle data-protect-radius
                  :style="'background-color: ' + (pv?.accent || '#C8AA6E')"></span>
                <span class="text-[9px] font-bold uppercase tracking-wider truncate"
                  :style="'font-family: \\'' + (pv?.fontDisplay || 'Barlow Condensed') + '\\', sans-serif; color: ' + (pv?.headerText || '#eef0f6')">
                  WHERE'S MY FICHA
                </span>
              </div>
              <div class="flex items-center gap-2 text-[8px] uppercase tracking-wider shrink-0"
                :style="'font-family: \\'' + (pv?.fontHud || 'Inter Tight') + '\\', sans-serif;'">
                <span class="pb-0.5 font-semibold"
                  :style="'color: ' + (pv?.accent || '#C8AA6E') + '; border-bottom: 1.5px solid ' + (pv?.accent || '#C8AA6E')">Fichas</span>
                <span :style="'color: ' + (pv?.headerMuted || '#a4aab9')">Tier List</span>
              </div>
            </div>

            <!-- Mini Lienzo del Tema (Título Display + Insignias HUD + Bloque Input) -->
            <div class="p-3 space-y-2"
              :style="'background-color: ' + (pv?.canvasBg || pv?.surface || '#1e1f26') + ';'">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-sm font-bold leading-tight truncate tracking-wide"
                    :style="'font-family: \\'' + (pv?.fontDisplay || 'Barlow Condensed') + '\\', sans-serif; color: ' + (pv?.accent || '#C8AA6E')"
                    x-text="kit.name"></div>
                  <div class="text-[10px] truncate mt-0.5"
                    :style="'font-family: \\'' + (pv?.fontInput || 'Inter Tight') + '\\', sans-serif; color: ' + (pv?.textMuted || '#a0a4b8')">
                    Crónica &amp; Perfil de Personaje
                  </div>
                </div>

                <span x-show="$store.settings.isKitActive(kit)"
                  class="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 shrink-0"
                  :style="'background: ' + (pv?.accent || '#C8AA6E') + '22; color: ' + (pv?.accent || '#C8AA6E') + '; border: 1px solid ' + (pv?.accent || '#C8AA6E') + '; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')">
                  Activo
                </span>
                <span x-show="!$store.settings.isKitActive(kit)"
                  class="text-[9px] font-mono uppercase px-1.5 py-0.5 shrink-0"
                  :style="'color: ' + (pv?.textMuted || '#a0a4b8') + '; border: 1px solid ' + (pv?.border || '#3d4154') + '; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')"
                  x-text="kit.isCustom ? 'Propio' : 'Sistema'">
                </span>
              </div>

              <!-- Fila de Etiquetas HUD + Tier -->
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-semibold"
                  :style="'font-family: \\'' + (pv?.fontHud || 'Inter Tight') + '\\', sans-serif; color: ' + (pv?.secondary || '#8B7355') + '; border: 1px solid ' + (pv?.secondary || '#8B7355') + '60; background: ' + (pv?.secondary || '#8B7355') + '18; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')">
                  HUD · STATS
                </span>
                <span class="px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-bold"
                  :style="'font-family: \\'' + (pv?.fontTierlist || 'Barlow Condensed') + '\\', sans-serif; color: ' + (pv?.tertiary || '#94A3B8') + '; border: 1px solid ' + (pv?.tertiary || '#94A3B8') + '60; background: ' + (pv?.tertiary || '#94A3B8') + '18; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')">
                  TIER S
                </span>
                <span class="ml-auto px-1.5 py-0.5 text-[9px] truncate max-w-[115px]"
                  :style="'font-family: \\'' + (pv?.fontInput || 'Inter Tight') + '\\', monospace; color: ' + (pv?.textMain || '#f0f1f5') + '; background: ' + (pv?.elevatedBg || 'rgba(0,0,0,0.25)') + '; border: 1px solid ' + (pv?.border || '#3d4154') + '; border-radius: ' + (pv?.cornerStyle === 'rounded' ? '4px' : '0px')">
                  &gt; OK_2026
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Metadatos, Paleta de 6 Canales y Acciones Completas -->
        <div class="p-3.5 pt-3 flex flex-col gap-3 flex-1 justify-between">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <p class="text-[11px] m-0 truncate" style="color: var(--wiki-text-muted);"
                x-text="\`\${kit.fontDisplay || 'Estándar'} · \${kit.fontHud || 'Estándar'} · \${kit.cornerStyle === 'chamfer' ? 'Bisel' : (kit.cornerStyle === 'sharp' ? 'Recto' : 'Curvo')}\`"></p>
            </div>

            <!-- Paleta visual completa (6 canales) -->
            <div class="flex items-center gap-1.5">
              <template x-for="swatch in ($store.settings.getKitPalette(kit) || [])" :key="swatch.key || swatch.label">
                <span class="w-4 h-4 rounded-full border border-black/35 shrink-0" data-protect-circle data-protect-radius
                  :style="'background-color: ' + swatch.color + ';'"
                  :title="swatch.label + ': ' + swatch.color"></span>
              </template>
            </div>
          </div>

          <!-- Barra de Acciones planas: Aplicar + Editar/Personalizar + Menú ••• -->
          <div class="flex items-center justify-between gap-2 pt-2 border-t" style="border-color: var(--wiki-border);">
            <button type="button"
              x-show="!$store.settings.isKitActive(kit)"
              @click="$store.settings.applyThemeKit(kit)"
              class="wiki-flat-btn is-primary !px-0">
              <span>Aplicar</span>
            </button>
            <span x-show="$store.settings.isKitActive(kit)"
              class="wiki-flat-btn is-active !px-0 !cursor-default">
              <i data-lucide="check" class="w-3.5 h-3.5"></i>
              <span>En uso</span>
            </span>

            <div class="flex items-center gap-1.5">
              <button type="button"
                @click="$store.settings.openDesigner(kit)"
                class="wiki-flat-btn"
                :title="kit.isCustom ? 'Editar este kit personalizado' : 'Personalizar una copia editable de este tema'">
                <i data-lucide="sliders" class="w-3.5 h-3.5"></i>
                <span x-text="kit.isCustom ? 'Editar' : 'Modificar'"></span>
              </button>

              <span class="wiki-flat-divider"></span>

              <div class="relative" @click.outside="kitMenuOpen = false">
                <button type="button" @click="kitMenuOpen = !kitMenuOpen" class="wiki-flat-btn !p-1" title="Más opciones del kit">
                  <i data-lucide="more-horizontal" class="w-3.5 h-3.5"></i>
                </button>

              <div x-show="kitMenuOpen" x-cloak
                class="absolute right-0 bottom-full mb-1 w-40 p-1 border shadow-xl z-30 space-y-0.5 text-xs"
                style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border-strong);">
                <button type="button" @click="$store.settings.openDesigner(kit); kitMenuOpen = false"
                  class="w-full text-left px-2.5 py-1.5 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  style="color: var(--wiki-text-main);">
                  <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
                  <span x-text="kit.isCustom ? 'Editar kit' : 'Personalizar'"></span>
                </button>
                <button type="button" @click="$store.settings.duplicateKit(kit); kitMenuOpen = false"
                  class="w-full text-left px-2.5 py-1.5 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  style="color: var(--wiki-text-main);">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                  <span>Duplicar</span>
                </button>
                <button type="button" @click="$store.settings.openExportKit(kit); kitMenuOpen = false"
                  class="w-full text-left px-2.5 py-1.5 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                  style="color: var(--wiki-text-main);">
                  <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
                  <span>Exportar JSON</span>
                </button>
                <template x-if="kit.isCustom">
                  <button type="button" @click="$store.settings.deleteCustomKit(kit.id); kitMenuOpen = false"
                    class="w-full text-left px-2.5 py-1.5 hover:bg-rose-500/20 text-rose-400 flex items-center gap-2 cursor-pointer border-t border-white/10">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    <span>Eliminar</span>
                  </button>
                </template>
              </div>
            </div>
            </div>
          </div>
        </div>
      </article>
    </template>
  </div>

  <!-- Estado vacío -->
  <template x-if="$store.settings.filteredThemeKits.length === 0">
    <div class="py-10 text-center space-y-2">
      <p class="text-sm m-0" style="color: var(--wiki-text-muted);">No hay temas que coincidan con tu búsqueda.</p>
      <button type="button"
        @click="$store.settings.kitSearchQuery = ''; $store.settings.kitCategoryFilter = 'all'"
        class="wiki-flat-btn is-primary mt-1">
        Ver todos los temas
      </button>
    </div>
  </template>

</div>
`;
}
