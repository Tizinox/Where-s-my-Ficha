/**
 * @file src/ui/views/settings/settingsIdentity.ts
 * Pestaña Interfaz: visibilidad de elementos y ayudas visuales (sin duplicar colores/fuentes del Diseñador de Kits).
 */

export function renderSettingsIdentity(): string {
  return `<!-- SUB-PESTAÑA: INTERFAZ (VISIBILIDAD DE ELEMENTOS) -->
<div class="space-y-5"
  x-data="{
    generalToggles: [
      { prop: 'hideKeyboardBadges', toggle: 'toggleHideKeyboardBadges', title: 'Ocultar etiquetas de atajos de teclado', desc: 'Esconde indicaciones como Ctrl+K o Esc en botones y menús.' },
      { prop: 'showPlaceholders', toggle: 'toggleShowPlaceholders', title: 'Mostrar textos de ejemplo (Placeholders)', desc: 'Muestra sugerencias breves dentro de los campos vacíos en Ficha A y Ficha B.' },
      { prop: 'hideAnimatedFrames', toggle: 'toggleHideAnimatedFrames', title: 'Ocultar marcos animados', desc: 'Desactiva las animaciones en marcos de avatar.' },
      { prop: 'hideRecentSheetButton', toggle: 'toggleHideRecentSheetButton', title: 'Ocultar botón de última ficha abierta', desc: 'Quita el acceso rápido a la ficha editada recientemente.' },
      { prop: 'disableSettingsInteractiveGrid', toggle: 'toggleDisableSettingsInteractiveGrid', title: 'Desactivar fondo animado de Configuración', desc: 'Mantiene un fondo sólido estático al navegar por los ajustes.' }
    ],
    sheetToggles: [
      { prop: 'hideQuickChips', toggle: 'toggleHideQuickChips', title: 'Ocultar pastillas de sugerencias rápidas', desc: 'Esconde las pastillas clicables de rasgos y opciones rápidas encima de los campos en las fichas.' },
      { prop: 'hidePowerScalingTierBadge', toggle: 'toggleHidePowerScalingTierBadge', title: 'Ocultar etiqueta de Tier de Poder', desc: 'Esconde el rango en las tarjetas y cabecera de cada ficha.' },
      { prop: 'hideCompletenessBar', toggle: 'toggleHideCompletenessBar', title: 'Ocultar barra de completitud', desc: 'Esconde el porcentaje de progreso dentro de las fichas.' },
      { prop: 'hideTabFieldCounters', toggle: 'toggleHideTabFieldCounters', title: 'Ocultar contadores de secciones (0/8, 1/6)', desc: 'Esconde el conteo de campos llenos junto a cada sección en la barra lateral de Ficha B.' }
    ]
  }">

  <!-- Cabecera de sección -->
  <div class="wiki-settings-pane-head">
    <h2 class="wiki-settings-pane-title">Interfaz</h2>
    <p class="wiki-settings-pane-desc">Elige qué indicadores, íconos y ayudas visuales se muestran en la aplicación y dentro de tus fichas.</p>
  </div>

  <!-- Acceso directo al Diseñador de Temas (donde ahora viven colores, fuentes y bordes) -->
  <section class="wiki-settings-section flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div class="flex items-start gap-2.5 min-w-0">
      <i data-lucide="palette" class="w-4 h-4 shrink-0 mt-0.5" style="color: var(--wiki-accent);"></i>
      <div>
        <div class="text-sm font-semibold text-[var(--wiki-text-main)]">¿Buscas colores, fuentes o bordes?</div>
        <p class="text-xs mt-0.5 m-0" style="color: var(--wiki-text-muted);">
          Toda la personalización visual ahora se configura en tiempo real desde <strong>Temas y Kits</strong> y el Diseñador.
        </p>
      </div>
    </div>

    <div class="flex items-center gap-2 shrink-0 flex-wrap">
      <button type="button" @click="$store.settings.setSubTab('presets')" class="souls-btn text-xs">
        <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
        <span>Ir a Temas y Kits</span>
      </button>
      <button type="button" @click="$store.settings.openActiveThemeInDesigner()" class="souls-btn souls-btn-primary text-xs">
        <i data-lucide="palette" class="w-3.5 h-3.5"></i>
        <span>Personalizar tema actual</span>
      </button>
    </div>
  </section>

  <!-- 1. VISIBILIDAD GENERAL -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">Visibilidad general</div>

    <!-- Intensidad del degradado oscuro cinematográfico en tarjetas panorámicas -->
    <div class="py-3 border-b border-[var(--wiki-border)] space-y-2.5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">Degradado oscuro en tarjetas panorámicas</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">Ajusta qué tan intenso es el velo oscuro sobre los banners del panel principal o desactívalo por completo.</div>
        </div>
        <span class="font-mono text-xs font-semibold shrink-0" style="color: var(--wiki-accent);"
          x-text="($store.settings.bannerScrimOpacity ?? 100) === 0 ? 'Desactivado' : (($store.settings.bannerScrimOpacity ?? 100) + '%')"></span>
      </div>

      <input type="range" min="0" max="100" step="5"
        :value="$store.settings.bannerScrimOpacity ?? 100"
        @input="$store.settings.setBannerScrimOpacity($event.target.value)"
        class="wiki-range w-full cursor-pointer"
        aria-label="Intensidad del degradado oscuro en tarjetas panorámicas" />

      <div class="flex flex-wrap gap-1.5">
        <button type="button" @click="$store.settings.setBannerScrimOpacity(0)"
          class="souls-btn !px-2.5 !py-1 text-xs"
          :style="($store.settings.bannerScrimOpacity ?? 100) === 0 ? 'border-color: var(--wiki-accent); color: var(--wiki-accent); background: var(--wiki-accent-dim);' : ''">
          Desactivado (0%)
        </button>
        <button type="button" @click="$store.settings.setBannerScrimOpacity(50)"
          class="souls-btn !px-2.5 !py-1 text-xs"
          :style="($store.settings.bannerScrimOpacity ?? 100) === 50 ? 'border-color: var(--wiki-accent); color: var(--wiki-accent); background: var(--wiki-accent-dim);' : ''">
          Suave (50%)
        </button>
        <button type="button" @click="$store.settings.setBannerScrimOpacity(100)"
          class="souls-btn !px-2.5 !py-1 text-xs"
          :style="($store.settings.bannerScrimOpacity ?? 100) === 100 ? 'border-color: var(--wiki-accent); color: var(--wiki-accent); background: var(--wiki-accent-dim);' : ''">
          Cinematográfico (100%)
        </button>
      </div>
    </div>

    <template x-for="opt in generalToggles" :key="opt.prop">
      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]" x-text="opt.title"></div>
          <div class="text-xs text-[var(--wiki-text-muted)]" x-text="opt.desc"></div>
        </div>
        <button type="button" role="switch" :aria-checked="$store.settings[opt.prop]"
          class="wiki-switch" :class="$store.settings[opt.prop] ? 'is-on' : ''"
          @click="$store.settings[opt.toggle]()">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>
    </template>
  </section>

  <!-- 2. ELEMENTOS DENTRO DE LAS FICHAS -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">Elementos en fichas</div>

    <!-- Íconos decorativos con selector por jerarquía -->
    <div class="py-2.5 border-b border-[var(--wiki-border)] space-y-2">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">Ocultar íconos decorativos</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">Esconde los íconos de títulos y etiquetas dentro de las fichas.</div>
        </div>
        <button type="button" role="switch" :aria-checked="$store.settings.hideAllIcons"
          class="wiki-switch" :class="$store.settings.hideAllIcons ? 'is-on' : ''"
          @click="$store.settings.toggleHideAllIcons()">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>

      <button type="button" @click="$store.settings.toggleIconHierarchyExpanded()"
        class="text-xs text-[var(--wiki-text-muted)] hover:text-[var(--wiki-accent)] inline-flex items-center gap-1 cursor-pointer">
        <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform" :class="$store.settings.iconHierarchyExpanded ? 'rotate-180' : ''"></i>
        Elegir niveles específicos
      </button>

      <div x-show="$store.settings.iconHierarchyExpanded" class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        <button type="button" @click="$store.settings.toggleHideIconsH1()" class="souls-btn !py-1 text-xs justify-between"
          :style="$store.settings.hideIconsH1 ? 'border-color: var(--wiki-accent); color: var(--wiki-accent);' : ''">
          <span>Títulos H1</span><span class="font-mono text-[10px]" x-text="$store.settings.hideIconsH1 ? 'Oculto' : 'Visible'"></span>
        </button>
        <button type="button" @click="$store.settings.toggleHideIconsH2()" class="souls-btn !py-1 text-xs justify-between"
          :style="$store.settings.hideIconsH2 ? 'border-color: var(--wiki-accent); color: var(--wiki-accent);' : ''">
          <span>Títulos H2</span><span class="font-mono text-[10px]" x-text="$store.settings.hideIconsH2 ? 'Oculto' : 'Visible'"></span>
        </button>
        <button type="button" @click="$store.settings.toggleHideIconsH3()" class="souls-btn !py-1 text-xs justify-between"
          :style="$store.settings.hideIconsH3 ? 'border-color: var(--wiki-accent); color: var(--wiki-accent);' : ''">
          <span>Títulos H3</span><span class="font-mono text-[10px]" x-text="$store.settings.hideIconsH3 ? 'Oculto' : 'Visible'"></span>
        </button>
        <button type="button" @click="$store.settings.toggleHideIconsLabels()" class="souls-btn !py-1 text-xs justify-between"
          :style="$store.settings.hideIconsLabels ? 'border-color: var(--wiki-accent); color: var(--wiki-accent);' : ''">
          <span>Etiquetas</span><span class="font-mono text-[10px]" x-text="$store.settings.hideIconsLabels ? 'Oculto' : 'Visible'"></span>
        </button>
      </div>
    </div>

    <template x-for="opt in sheetToggles" :key="opt.prop">
      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]" x-text="opt.title"></div>
          <div class="text-xs text-[var(--wiki-text-muted)]" x-text="opt.desc"></div>
        </div>
        <button type="button" role="switch" :aria-checked="$store.settings[opt.prop]"
          class="wiki-switch" :class="$store.settings[opt.prop] ? 'is-on' : ''"
          @click="$store.settings[opt.toggle]()">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>
    </template>
  </section>

</div>`;
}
