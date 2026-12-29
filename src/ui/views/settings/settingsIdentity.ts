/**
 * @file src/ui/views/settings/settingsIdentity.ts
 * Pestaña Interfaz: apariencia rápida (densidad, esquinas, brillos) y visibilidad con polaridad positiva unificada.
 */

export function renderSettingsIdentity(): string {
  return `<!-- SUB-PESTAÑA: INTERFAZ (APARIENCIA RÁPIDA Y VISIBILIDAD) -->
<div class="space-y-5"
  x-data="{
    generalToggles: [
      { prop: 'hideKeyboardBadges', inverted: true, toggle: 'toggleHideKeyboardBadges', title: 'Mostrar etiquetas de atajos de teclado', desc: 'Muestra indicaciones como Ctrl+K o Esc junto a botones y menús.' },
      { prop: 'showPlaceholders', inverted: false, toggle: 'toggleShowPlaceholders', title: 'Mostrar textos de ejemplo (Placeholders)', desc: 'Muestra sugerencias breves dentro de los campos vacíos en Ficha A y Ficha B.' },
      { prop: 'hideAnimatedFrames', inverted: true, toggle: 'toggleHideAnimatedFrames', title: 'Mostrar marcos de avatar e insignias', desc: 'Muestra los marcos de perfil e insignias especiales sobre los avatares.' },
      { prop: 'hideRecentSheetButton', inverted: true, toggle: 'toggleHideRecentSheetButton', title: 'Mostrar botón de última ficha abierta', desc: 'Muestra en la barra superior un acceso rápido a la ficha editada recientemente.' },
      { prop: 'disableSettingsInteractiveGrid', inverted: true, toggle: 'toggleDisableSettingsInteractiveGrid', title: 'Fondo interactivo en Configuración', desc: 'Activa la cuadrícula reactiva al puntero en ajustes. Desactívala para un fondo estático.' }
    ],
    sheetToggles: [
      { prop: 'hideQuickChips', inverted: true, toggle: 'toggleHideQuickChips', title: 'Mostrar pastillas de sugerencias rápidas', desc: 'Muestra botones clicables de rasgos y opciones rápidas encima de los campos en las fichas.' },
      { prop: 'hidePowerScalingTierBadge', inverted: true, toggle: 'toggleHidePowerScalingTierBadge', title: 'Mostrar etiqueta de Tier de Poder', desc: 'Muestra el rango en las tarjetas del panel y cabecera de cada ficha.' },
      { prop: 'hideCompletenessBar', inverted: true, toggle: 'toggleHideCompletenessBar', title: 'Mostrar barra de completitud', desc: 'Muestra el porcentaje de progreso de llenado dentro de cada ficha.' },
      { prop: 'hideTabFieldCounters', inverted: true, toggle: 'toggleHideTabFieldCounters', title: 'Mostrar contadores de secciones (0/8, 1/6)', desc: 'Muestra el conteo de campos llenos junto a cada sección en la barra lateral de Ficha B.' }
    ],
    isToggleOn(opt) {
      return opt.inverted ? !$store.settings[opt.prop] : Boolean($store.settings[opt.prop]);
    }
  }">

  <!-- Cabecera de sección -->
  <div class="wiki-settings-pane-head flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="wiki-settings-pane-title">Interfaz</h2>
      <p class="wiki-settings-pane-desc">Ajusta la densidad, las esquinas y qué indicadores visuales se muestran en la aplicación.</p>
    </div>
    <button type="button" @click="$store.settings.openActiveThemeInDesigner()" class="wiki-flat-btn is-primary shrink-0">
      <i data-lucide="palette" class="w-3.5 h-3.5"></i>
      <span>Colores y fuentes</span>
    </button>
  </div>

  <!-- 1. APARIENCIA RÁPIDA (DENSIDAD, ESQUINAS Y BRILLOS SIN ENTRAR AL DISEÑADOR) -->
  <section class="wiki-settings-section space-y-3">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)]">Apariencia rápida</div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Densidad de espacio</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Controla qué tan compactos o aireados se muestran los controles y tarjetas.</div>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button type="button" @click="$store.settings.setDensity('compact')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': $store.settings.density === 'compact' }">Compacto</button>
        <button type="button" @click="$store.settings.setDensity('normal')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': ($store.settings.density || 'normal') === 'normal' }">Normal</button>
        <button type="button" @click="$store.settings.setDensity('comfortable')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': $store.settings.density === 'comfortable' }">Amplio</button>
      </div>
    </div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Estilo de esquinas</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Cambia el acabado de bordes en paneles, botones y tarjetas.</div>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button type="button" @click="$store.settings.setCornerStyle('rounded')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': ($store.settings.cornerStyle || 'rounded') === 'rounded' }">Suave</button>
        <button type="button" @click="$store.settings.setCornerStyle('sharp')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': $store.settings.cornerStyle === 'sharp' }">Recto</button>
        <button type="button" @click="$store.settings.setCornerStyle('chamfer')"
          class="wiki-flat-tab !py-1 !px-2 text-xs"
          :class="{ 'is-active': $store.settings.cornerStyle === 'chamfer' }">Biselado</button>
      </div>
    </div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Mostrar resplandores y brillos</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Activa el halo luminoso del tema en bordes y elementos destacados.</div>
      </div>
      <button type="button" role="switch" :aria-checked="String(!$store.settings.disableGlowEffects)"
        class="wiki-switch shrink-0" :class="{ 'is-on': !$store.settings.disableGlowEffects }"
        @click="$store.settings.toggleDisableGlowEffects()">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>
  </section>

  <!-- 2. PANEL PRINCIPAL -->
  <section class="wiki-settings-section space-y-2.5">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)]">Panel principal</div>

    <div class="flex items-center justify-between gap-3">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Degradado oscuro en vista Panorámica</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Ajusta la intensidad del velo oscuro sobre las tarjetas panorámicas del panel (no afecta la cuadrícula).</div>
      </div>
      <span class="font-mono text-xs font-semibold shrink-0" style="color: var(--wiki-accent);"
        x-text="($store.settings.bannerScrimOpacity ?? 100) === 0 ? 'Desactivado' : (($store.settings.bannerScrimOpacity ?? 100) + '%')"></span>
    </div>

    <input type="range" min="0" max="100" step="5"
      :value="$store.settings.bannerScrimOpacity ?? 100"
      @input="$store.settings.setBannerScrimOpacity($event.target.value)"
      class="wiki-range w-full cursor-pointer"
      aria-label="Intensidad del degradado oscuro en tarjetas panorámicas" />

    <div class="flex flex-wrap items-center gap-2">
      <button type="button" @click="$store.settings.setBannerScrimOpacity(0)"
        class="wiki-flat-tab !py-1 !px-1.5"
        :class="{ 'is-active': ($store.settings.bannerScrimOpacity ?? 100) === 0 }">
        Sin velo (0%)
      </button>
      <button type="button" @click="$store.settings.setBannerScrimOpacity(50)"
        class="wiki-flat-tab !py-1 !px-1.5"
        :class="{ 'is-active': ($store.settings.bannerScrimOpacity ?? 100) === 50 }">
        Suave (50%)
      </button>
      <button type="button" @click="$store.settings.setBannerScrimOpacity(100)"
        class="wiki-flat-tab !py-1 !px-1.5"
        :class="{ 'is-active': ($store.settings.bannerScrimOpacity ?? 100) === 100 }">
        Cinematográfico (100%)
      </button>
    </div>
  </section>

  <!-- 3. VISIBILIDAD GENERAL (POLARIDAD POSITIVA: ENCENDIDO = VISIBLE) -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">Visibilidad general</div>

    <template x-for="opt in generalToggles" :key="opt.prop">
      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]" x-text="opt.title"></div>
          <div class="text-xs text-[var(--wiki-text-muted)]" x-text="opt.desc"></div>
        </div>
        <button type="button" role="switch" :aria-checked="String(isToggleOn(opt))"
          class="wiki-switch shrink-0" :class="{ 'is-on': isToggleOn(opt) }"
          @click="$store.settings[opt.toggle]()">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>
    </template>
  </section>

  <!-- 4. ELEMENTOS DENTRO DE LAS FICHAS (POLARIDAD POSITIVA: ENCENDIDO = VISIBLE) -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">Elementos en fichas</div>

    <!-- Íconos decorativos con selector por nivel en lenguaje claro -->
    <div class="py-2.5 border-b border-[var(--wiki-border)] space-y-2">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">Mostrar íconos decorativos</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">Muestra los íconos junto a títulos, secciones y etiquetas dentro de las fichas.</div>
        </div>
        <button type="button" role="switch" :aria-checked="String(!$store.settings.hideAllIcons)"
          class="wiki-switch shrink-0" :class="{ 'is-on': !$store.settings.hideAllIcons }"
          @click="$store.settings.toggleHideAllIcons()">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>

      <button type="button" @click="$store.settings.toggleIconHierarchyExpanded()"
        class="text-xs text-[var(--wiki-text-muted)] hover:text-[var(--wiki-accent)] inline-flex items-center gap-1 cursor-pointer">
        <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform" :class="$store.settings.iconHierarchyExpanded ? 'rotate-180' : ''"></i>
        Personalizar por nivel
      </button>

      <div x-show="$store.settings.iconHierarchyExpanded" class="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
        <button type="button" @click="$store.settings.toggleHideIconsH1()" class="wiki-flat-tab !py-1 !px-1"
          :class="{ 'is-active': !$store.settings.hideIconsH1 }">
          <span>Encabezados principales</span><span class="font-mono text-[10px] opacity-70" x-text="$store.settings.hideIconsH1 ? 'Oculto' : 'Visible'"></span>
        </button>
        <button type="button" @click="$store.settings.toggleHideIconsH2()" class="wiki-flat-tab !py-1 !px-1"
          :class="{ 'is-active': !$store.settings.hideIconsH2 }">
          <span>Títulos de sección</span><span class="font-mono text-[10px] opacity-70" x-text="$store.settings.hideIconsH2 ? 'Oculto' : 'Visible'"></span>
        </button>
        <button type="button" @click="$store.settings.toggleHideIconsH3()" class="wiki-flat-tab !py-1 !px-1"
          :class="{ 'is-active': !$store.settings.hideIconsH3 }">
          <span>Subtítulos de tarjetas</span><span class="font-mono text-[10px] opacity-70" x-text="$store.settings.hideIconsH3 ? 'Oculto' : 'Visible'"></span>
        </button>
        <button type="button" @click="$store.settings.toggleHideIconsLabels()" class="wiki-flat-tab !py-1 !px-1"
          :class="{ 'is-active': !$store.settings.hideIconsLabels }">
          <span>Etiquetas de campo</span><span class="font-mono text-[10px] opacity-70" x-text="$store.settings.hideIconsLabels ? 'Oculto' : 'Visible'"></span>
        </button>
      </div>
    </div>

    <template x-for="opt in sheetToggles" :key="opt.prop">
      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]" x-text="opt.title"></div>
          <div class="text-xs text-[var(--wiki-text-muted)]" x-text="opt.desc"></div>
        </div>
        <button type="button" role="switch" :aria-checked="String(isToggleOn(opt))"
          class="wiki-switch shrink-0" :class="{ 'is-on': isToggleOn(opt) }"
          @click="$store.settings[opt.toggle]()">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>
    </template>
  </section>

</div>`;
}
