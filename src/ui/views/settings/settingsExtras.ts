/**
 * @file src/ui/views/settings/settingsExtras.ts
 * Sub-pestaña dedicada exclusivamente a Tier List (polaridad positiva unificada).
 */

export function renderSettingsExtras(): string {
  return `<!-- SUB-PESTAÑA: TIER LIST (1 COLUMNA CLARA Y DIRECTA) -->
<div class="space-y-5">

  <div class="wiki-settings-pane-head">
    <h2 class="wiki-settings-pane-title">Tier List</h2>
    <p class="wiki-settings-pane-desc">Comportamiento, etiquetas visibles y apariencia del tablero de Tier List.</p>
  </div>

  <!-- Acceso directo al Estudio visual de apariencia de la Tier List -->
  <section class="wiki-settings-section flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div class="flex items-start gap-2.5 min-w-0">
      <i data-lucide="sliders-horizontal" class="w-4 h-4 shrink-0 mt-0.5" style="color: var(--wiki-accent);"></i>
      <div>
        <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Estudio de apariencia de Tier List</div>
        <p class="text-xs mt-0.5 m-0" style="color: var(--wiki-text-muted);">
          Personaliza tamaño, proporción, separación, marcos, redondeo y medidas de filas con <strong>previsualización en vivo</strong>.
        </p>
      </div>
    </div>
    <button type="button"
      data-settings-open-tierlist-studio="true"
      @click="$store.app.openTierlistAppearanceStudio()"
      class="wiki-flat-btn is-primary shrink-0">
      <i data-lucide="eye" class="w-3.5 h-3.5"></i>
      <span>Personalizar con vista previa</span>
    </button>
  </section>

  <!-- 1. COMPORTAMIENTO Y FUNCIONES DE TIER LIST -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">Comportamiento</div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Guardar personajes sin ficha (Invitados)</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Mantiene en la Tier List imágenes sueltas que añadas aunque no tengan ficha.</div>
      </div>
      <button type="button" role="switch"
        @click="$store.settings.togglePersistGuestCharacters()"
        :aria-checked="String(Boolean($store.settings.persistGuestCharacters))"
        :class="{ 'is-on': $store.settings.persistGuestCharacters }"
        class="wiki-switch shrink-0">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Mostrar caja de herramientas de calificación</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Muestra conectores (=, &gt;, ≈), insignias y sellos avanzados en la Tier List.</div>
      </div>
      <button type="button" role="switch"
        @click="$store.settings.toggleEnableTierlistToolbox()"
        :aria-checked="String(Boolean($store.settings.enableTierlistToolbox))"
        :class="{ 'is-on': $store.settings.enableTierlistToolbox }"
        class="wiki-switch shrink-0">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>
  </section>

  <!-- 2. VISIBILIDAD Y ETIQUETAS DEL TABLERO (POLARIDAD POSITIVA: ENCENDIDO = VISIBLE) -->
  <section class="wiki-settings-section space-y-1">
    <div class="text-xs font-semibold uppercase tracking-wider text-[var(--wiki-accent)] mb-2">Visibilidad y etiquetas</div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Mostrar contadores en cada fila</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Muestra el número de personajes debajo del título de cada rango.</div>
      </div>
      <button type="button" role="switch"
        @click="$store.settings.toggleHideTierCharacterCount()"
        :aria-checked="String(!$store.settings.hideTierCharacterCount)"
        :class="{ 'is-on': !$store.settings.hideTierCharacterCount }"
        class="wiki-switch shrink-0">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Mostrar textos de guía en filas</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Muestra «Arrastra personajes...» en filas vacías y el resumen de personajes en filas colapsadas.</div>
      </div>
      <button type="button" role="switch"
        @click="$store.settings.toggleHideTierlistRowGuides()"
        :aria-checked="String(!$store.settings.hideTierlistRowGuides)"
        :class="{ 'is-on': !$store.settings.hideTierlistRowGuides }"
        class="wiki-switch shrink-0">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Mostrar etiqueta «Plantilla»</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Muestra la etiqueta y el borde amarillo en imágenes importadas de TierMaker.</div>
      </div>
      <button type="button" role="switch"
        @click="$store.settings.toggleHideTemplateBadge()"
        :aria-checked="String(!$store.settings.hideTemplateBadge)"
        :class="{ 'is-on': !$store.settings.hideTemplateBadge }"
        class="wiki-switch shrink-0">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>

    <div class="wiki-settings-row">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Mostrar etiqueta «Invitado»</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Muestra la etiqueta y el borde morado en personajes sin ficha.</div>
      </div>
      <button type="button" role="switch"
        @click="$store.settings.toggleHideGuestBadge()"
        :aria-checked="String(!$store.settings.hideGuestBadge)"
        :class="{ 'is-on': !$store.settings.hideGuestBadge }"
        class="wiki-switch shrink-0">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>
  </section>

</div>
`;
}
