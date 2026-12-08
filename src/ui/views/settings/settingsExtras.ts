/**
 * @file src/ui/views/settings/settingsExtras.ts
 */

export function renderSettingsExtras(): string {
  return `<!-- SUB-PESTAÑA 6: TIER LIST Y SISTEMA (1 COLUMNA CLARA Y DIRECTA) -->
<div x-data="{ showAdvTierlist: false, activeRadiusCategory: 'registered' }" class="space-y-5">

  <div class="wiki-settings-pane-head">
    <h2 class="wiki-settings-pane-title">Tier List y Sistema</h2>
    <p class="wiki-settings-pane-desc">Personaliza cómo se comporta tu Tier List, la animación inicial y herramientas de la app.</p>
  </div>

  <!-- 1. TIER LIST (SIMPLE PRIMERO) -->
  <section class="wiki-settings-section space-y-4">
    <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Tablero Tier List</div>

    <!-- Tamaño de fichas en Tier List -->
    <div class="space-y-2.5">
      <div class="flex items-center justify-between text-xs">
        <span style="color: var(--wiki-text-muted);">Tamaño de las imágenes</span>
        <span class="font-mono font-semibold" style="color: var(--wiki-accent);"
          x-text="$store.tierlist?.tokenSizeLabel || '72px'"></span>
      </div>

      <div class="wiki-segmented w-full">
        <button type="button" @click="$store.tierlist?.setTokenSize(56)" class="wiki-segmented-btn flex-1 justify-center"
          :class="{ 'is-active': ($store.tierlist?.tokenSize || 72) === 56 }">Pequeño</button>
        <button type="button" @click="$store.tierlist?.setTokenSize(72)" class="wiki-segmented-btn flex-1 justify-center"
          :class="{ 'is-active': ($store.tierlist?.tokenSize || 72) === 72 }">Mediano</button>
        <button type="button" @click="$store.tierlist?.setTokenSize(88)" class="wiki-segmented-btn flex-1 justify-center"
          :class="{ 'is-active': ($store.tierlist?.tokenSize || 72) === 88 }">Grande</button>
        <button type="button" @click="$store.tierlist?.setTokenSize(104)" class="wiki-segmented-btn flex-1 justify-center"
          :class="{ 'is-active': ($store.tierlist?.tokenSize || 72) === 104 }">Extra</button>
      </div>

      <input type="range" min="48" max="112" step="4"
        :value="$store.tierlist?.tokenSize || 72"
        @input="$store.tierlist?.setTokenSize($event.target.value)"
        class="wiki-range" />
    </div>

    <!-- Opciones principales -->
    <div class="pt-2 border-t" style="border-color: var(--wiki-border);">
      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">Guardar personajes sin ficha (Invitados)</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">Mantiene en la Tier List imágenes sueltas que añadas aunque no tengan ficha.</div>
        </div>
        <button type="button" role="switch"
          @click="$store.settings.togglePersistGuestCharacters()"
          :aria-checked="$store.settings.persistGuestCharacters"
          :class="{ 'is-on': $store.settings.persistGuestCharacters }"
          class="wiki-switch">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>

      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">Ocultar contadores en cada fila</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">Esconde el número de personajes debajo del título de cada rango.</div>
        </div>
        <button type="button" role="switch"
          @click="$store.settings.toggleHideTierCharacterCount()"
          :aria-checked="$store.settings.hideTierCharacterCount"
          :class="{ 'is-on': $store.settings.hideTierCharacterCount }"
          class="wiki-switch">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>

      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">Ocultar etiqueta «Plantilla»</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">Quita la etiqueta y el borde amarillo en imágenes importadas de TierMaker.</div>
        </div>
        <button type="button" role="switch"
          @click="$store.settings.toggleHideTemplateBadge()"
          :aria-checked="$store.settings.hideTemplateBadge"
          :class="{ 'is-on': $store.settings.hideTemplateBadge }"
          class="wiki-switch">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>

      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">Ocultar etiqueta «Invitado»</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">Quita la etiqueta y el borde morado en personajes sin ficha.</div>
        </div>
        <button type="button" role="switch"
          @click="$store.settings.toggleHideGuestBadge()"
          :aria-checked="$store.settings.hideGuestBadge"
          :class="{ 'is-on': $store.settings.hideGuestBadge }"
          class="wiki-switch">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>

      <div class="wiki-settings-row">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">Caja de herramientas de calificación</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">Muestra conectores (=, &gt;, ≈), insignias y sellos avanzados en la Tier List.</div>
        </div>
        <button type="button" role="switch"
          @click="$store.settings.toggleEnableTierlistToolbox()"
          :aria-checked="$store.settings.enableTierlistToolbox"
          :class="{ 'is-on': $store.settings.enableTierlistToolbox }"
          class="wiki-switch">
          <span class="wiki-switch-thumb"></span>
        </button>
      </div>
    </div>

    <!-- Redondeo de esquinas (colapsado) -->
    <div>
      <button type="button" @click="showAdvTierlist = !showAdvTierlist" class="wiki-accordion-header">
        <div class="flex items-center gap-2.5">
          <i data-lucide="shapes" class="w-4 h-4 text-[var(--wiki-accent)]"></i>
          <div>
            <span class="text-sm font-semibold block">Redondeo de esquinas de fichas</span>
            <span class="text-xs text-[var(--wiki-text-muted)] font-normal block">Cuadrado, suave o círculo según origen</span>
          </div>
        </div>
        <i data-lucide="chevron-down" class="w-4 h-4 text-[var(--wiki-text-muted)] transition-transform shrink-0"
          :class="showAdvTierlist ? 'rotate-180' : ''"></i>
      </button>

      <div x-show="showAdvTierlist" x-collapse class="wiki-accordion-body space-y-4">
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="wiki-segmented">
              <button type="button" @click="activeRadiusCategory = 'registered'"
                :class="{ 'is-active': activeRadiusCategory === 'registered' }"
                class="wiki-segmented-btn">Con ficha</button>
              <button type="button" @click="activeRadiusCategory = 'template'"
                :class="{ 'is-active': activeRadiusCategory === 'template' }"
                class="wiki-segmented-btn">Plantilla</button>
              <button type="button" @click="activeRadiusCategory = 'guest'"
                :class="{ 'is-active': activeRadiusCategory === 'guest' }"
                class="wiki-segmented-btn">Invitados</button>
            </div>

            <button type="button" @click="$store.settings.toggleTierlistBorderRadiusSync()"
              class="souls-btn !px-2.5 !py-1 text-xs"
              :class="{ 'souls-btn-primary': $store.settings.tierlistBorderRadiusSync }"
              title="Aplicar la misma forma a los 3 tipos">
              <i data-lucide="link" class="w-3 h-3"></i>
              <span x-text="$store.settings.tierlistBorderRadiusSync ? 'Sincronizados' : 'Sincronizar'"></span>
            </button>
          </div>

          <div class="grid grid-cols-5 gap-1.5 text-xs">
            <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 0)"
              class="souls-btn !px-1 !py-1.5"
              :class="{ 'souls-btn-primary': $store.settings.getTierlistBorderRadius(activeRadiusCategory) === 0 }">Cuadrado</button>
            <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 12)"
              class="souls-btn !px-1 !py-1.5"
              :class="{ 'souls-btn-primary': $store.settings.getTierlistBorderRadius(activeRadiusCategory) === 12 }">Suave</button>
            <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 25)"
              class="souls-btn !px-1 !py-1.5"
              :class="{ 'souls-btn-primary': $store.settings.getTierlistBorderRadius(activeRadiusCategory) === 25 }">Medio</button>
            <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 38)"
              class="souls-btn !px-1 !py-1.5"
              :class="{ 'souls-btn-primary': $store.settings.getTierlistBorderRadius(activeRadiusCategory) === 38 }">Curvo</button>
            <button type="button" @click="$store.settings.setTierlistBorderRadius(activeRadiusCategory, 50)"
              class="souls-btn !px-1 !py-1.5"
              :class="{ 'souls-btn-primary': $store.settings.getTierlistBorderRadius(activeRadiusCategory) === 50 }">Círculo</button>
          </div>

          <div class="flex items-center gap-3 text-xs">
            <input type="range" min="0" max="50" step="1"
              :value="$store.settings.getTierlistBorderRadius(activeRadiusCategory)"
              @input="$store.settings.setTierlistBorderRadius(activeRadiusCategory, $event.target.value)"
              class="wiki-range flex-1" />
            <span class="font-mono w-10 text-right" style="color: var(--wiki-accent);"
              x-text="$store.settings.getTierlistBorderRadius(activeRadiusCategory) + '%'"></span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 2. ANIMACIÓN DE CARGA Y HERRAMIENTAS -->
  <section class="wiki-settings-section space-y-4">
    <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Inicio y Herramientas</div>

    <div class="space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-sm font-medium text-[var(--wiki-text-main)]">Animación al abrir la aplicación</div>
          <div class="text-xs text-[var(--wiki-text-muted)]">Elige la pantalla de carga que prefieras ver al entrar.</div>
        </div>
        <button type="button" @click="if (window.retriggerBiosBoot) { window.retriggerBiosBoot(); }" class="souls-btn !py-1 text-xs">
          <i data-lucide="zap" class="w-3.5 h-3.5"></i>
          <span>Probar ahora</span>
        </button>
      </div>

      <div class="wiki-segmented w-full">
        <button type="button"
          @click="if (!$store.settings.showSplashScreen) $store.settings.toggleSplashScreen()"
          :class="{ 'is-active': $store.settings.showSplashScreen }"
          class="wiki-segmented-btn flex-1 justify-center">Terminal Retro BIOS</button>
        <button type="button"
          @click="if ($store.settings.showSplashScreen) $store.settings.toggleSplashScreen()"
          :class="{ 'is-active': !$store.settings.showSplashScreen }"
          class="wiki-segmented-btn flex-1 justify-center">Cubo 3D limpio</button>
      </div>
    </div>

    <div class="wiki-settings-row pt-3 border-t" style="border-color: var(--wiki-border);">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Sonido al iniciar</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Reproduce el efecto acústico táctico durante la pantalla de carga.</div>
      </div>
      <button type="button" role="switch" :aria-checked="String(Boolean($store.settings.bootSound))"
        @click="$store.settings.toggleBootSound()" class="wiki-switch shrink-0"
        :class="{ 'is-on': $store.settings.bootSound }" aria-label="Alternar sonido al iniciar">
        <span class="wiki-switch-thumb"></span>
      </button>
    </div>

    <div class="wiki-settings-row pt-3 border-t" style="border-color: var(--wiki-border);">
      <div>
        <div class="text-sm font-medium text-[var(--wiki-text-main)]">Consola de comandos (<kbd class="font-mono">Ctrl + \`</kbd>)</div>
        <div class="text-xs text-[var(--wiki-text-muted)]">Abre registros técnicos y comandos del sistema.</div>
      </div>
      <button type="button" @click="$store.settings.closeModal(); $store.devConsole.openModal()" class="souls-btn shrink-0">
        <i data-lucide="terminal" class="w-3.5 h-3.5"></i>
        <span>Abrir consola</span>
      </button>
    </div>
  </section>

  <!-- 3. FAVICON PERSONALIZADO (SOLO SI ESTÁ DESBLOQUEADO) -->
  <div x-show="$store.settings.faviconEasterEggUnlocked" x-cloak>
    <button type="button" @click="$store.settings.toggleFaviconEngineExpanded()" class="wiki-accordion-header"
      style="border-color: var(--wiki-accent);">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-7 h-7 border flex items-center justify-center shrink-0"
          style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border-strong);">
          <img :src="$store.settings.activeFavicon || '/favicon.png'" alt="Favicon activo"
            class="w-5 h-5 object-contain" @error="$event.target.src = '/favicon.png'" />
        </span>
        <div class="min-w-0">
          <span class="text-sm font-semibold block truncate">Icono de pestaña (Favicon)</span>
          <span class="text-xs text-[var(--wiki-text-muted)] font-normal block truncate"
            x-text="$store.settings.activeFavicon ? ($store.settings.activeFaviconName || 'Personalizado') : 'Predeterminado (/favicon.png)'"></span>
        </div>
      </div>
      <i data-lucide="chevron-down" class="w-4 h-4 text-[var(--wiki-text-muted)] transition-transform shrink-0"
        :class="$store.settings.faviconEngineExpanded ? 'rotate-180' : ''"></i>
    </button>

    <div x-show="$store.settings.faviconEngineExpanded" class="wiki-accordion-body space-y-3.5">

      <!-- Vista Previa en Vivo + Simulador de Pestaña del Navegador -->
      <div class="p-3 border flex flex-wrap items-center justify-between gap-3"
        style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border);">
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <div class="w-12 h-12 border flex items-center justify-center shrink-0"
            style="background: var(--wiki-bg-elevated); border-color: var(--wiki-accent);">
            <img :src="$store.settings.getFaviconPreviewUrl()" alt="Vista previa favicon"
              class="w-9 h-9 object-contain" @error="$event.target.src = '/favicon.png'" />
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <div class="text-xs font-semibold truncate" style="color: var(--wiki-text-main);"
              x-text="$store.settings.getFaviconPreviewName()"></div>
            <!-- Mini pestaña de navegador simulada (16x16 real) -->
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 border text-[10px] font-mono max-w-full"
              style="background: var(--wiki-bg-header); border-color: var(--wiki-border-strong); color: var(--wiki-header-text, var(--wiki-text-main));">
              <img :src="$store.settings.getFaviconPreviewUrl()" alt="" class="w-3.5 h-3.5 object-contain shrink-0"
                @error="$event.target.src = '/favicon.png'" />
              <span class="truncate">¿Where is my Ficha?</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" x-show="$store.settings.activeFavicon" @click="$store.settings.resetFavicon()"
            class="souls-btn !px-2.5 !py-1.5 text-xs" title="Volver al icono predeterminado">
            <span>Restablecer</span>
          </button>
        </div>
      </div>

      <!-- Selector de Modo (Objetos 3D / Jugadores / Subir Imagen) -->
      <div class="wiki-segmented w-full">
        <button type="button" @click="$store.settings.setFaviconEngineMode('custom_heads')"
          :class="{ 'is-active': $store.settings.faviconEngineMode === 'custom_heads' }"
          class="wiki-segmented-btn flex-1 justify-center">Objetos / Cabezas</button>
        <button type="button" @click="$store.settings.setFaviconEngineMode('players')"
          :class="{ 'is-active': $store.settings.faviconEngineMode === 'players' }"
          class="wiki-segmented-btn flex-1 justify-center">Jugadores</button>
        <button type="button" @click="$store.settings.setFaviconEngineMode('upload')"
          :class="{ 'is-active': $store.settings.faviconEngineMode === 'upload' }"
          class="wiki-segmented-btn flex-1 justify-center">Subir imagen</button>
      </div>

      <!-- MODO 1: OBJETOS / CABEZAS 3D -->
      <div x-show="$store.settings.faviconEngineMode === 'custom_heads'" class="space-y-3">
        <div class="flex items-center gap-2">
          <div class="relative flex-1 min-w-0">
            <input type="text" x-model="$store.settings.customHeadSearch"
              @input="$store.settings.searchCustomHeads($store.settings.customHeadSearch)"
              @keydown.enter.prevent="$store.settings.applyCustomHeadFavicon()"
              placeholder="Buscar cabeza (ES/EN), URL, hash o /give..."
              class="souls-input text-xs font-mono w-full !pr-7" />
            <button type="button" x-show="$store.settings.customHeadSearch"
              @click="$store.settings.searchCustomHeads('', 'all')"
              class="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-xs font-mono px-1"
              style="color: var(--wiki-text-muted);" title="Limpiar búsqueda">×</button>
          </div>
          <button type="button" @click="$store.settings.pickRandomCustomHead()"
            class="souls-btn !px-2.5 shrink-0 text-xs" title="Elegir y aplicar una cabeza aleatoria">
            <span>Aleatorio</span>
          </button>
          <button type="button" @click="$store.settings.applyCustomHeadFavicon()"
            class="souls-btn souls-btn-primary shrink-0 text-xs">Aplicar</button>
        </div>

        <div x-show="$store.settings.isLoadingHeads || $store.settings.faviconStatusMessage"
          class="flex items-center justify-between gap-2 text-[11px] font-mono px-2.5 py-1.5 border"
          style="background: var(--wiki-accent-dim); border-color: var(--wiki-accent); color: var(--wiki-text-main);">
          <span class="truncate"
            x-text="$store.settings.isLoadingHeads ? 'Indexando catálogo completo de cabezas...' : $store.settings.faviconStatusMessage"></span>
          <span class="text-[10px] uppercase shrink-0" style="color: var(--wiki-accent);"
            x-text="$store.settings.isLoadingHeads ? 'Cargando' : ($store.settings.faviconStatus === 'valid' ? 'Listo' : ($store.settings.faviconStatus === 'error' ? 'Sin resultados' : 'Info'))"></span>
        </div>

        <!-- Grilla de Cabezas 3D -->
        <div class="border p-2 space-y-2" style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border);">
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
            <template x-for="item in $store.settings.customHeadResults" :key="item.h">
              <button type="button"
                @click="$store.settings.selectCustomHead(item)"
                @dblclick="$store.settings.applyCustomHeadFavicon(item)"
                class="p-2 border flex items-center gap-2 text-left cursor-pointer transition-colors relative"
                :style="($store.settings.selectedCustomHead && $store.settings.selectedCustomHead.h === item.h)
                  ? 'border-color: var(--wiki-accent); background: var(--wiki-accent-dim);'
                  : 'border-color: var(--wiki-border); background: var(--wiki-bg-elevated);'"
                :title="item.n + ' — Clic para previsualizar, doble clic para aplicar'">
                <img :src="'https://mc-heads.net/head/' + item.h + '/64'" :alt="item.n" loading="lazy"
                  class="w-7 h-7 object-contain shrink-0" @error="$event.target.src = '/favicon.png'" />
                <span class="text-xs truncate flex-1" x-text="item.n"></span>
                <span x-show="$store.settings.activeFavicon && $store.settings.activeFavicon.includes(item.h)"
                  class="w-2 h-2 rounded-full shrink-0" data-protect-circle data-protect-radius
                  style="background-color: var(--wiki-accent);" title="Icono activo"></span>
              </button>
            </template>
          </div>

          <div x-show="$store.settings.customHeadResults.length === 0 && !$store.settings.isLoadingHeads"
            class="py-6 text-center text-xs" style="color: var(--wiki-text-muted);">
            Sin coincidencias. Prueba con otro nombre o pega un comando <code class="font-mono">/give</code>.
          </div>

          <div class="flex items-center justify-between gap-2 pt-1.5 border-t text-[11px]"
            style="border-color: var(--wiki-border); color: var(--wiki-text-muted);">
            <span x-text="\`Mostrando \${$store.settings.customHeadResults.length} objetos · Doble clic aplica al instante\`"></span>
            <button type="button" x-show="$store.settings.customHeadHasMore"
              @click="$store.settings.loadMoreCustomHeads()"
              class="souls-btn !px-2.5 !py-0.5 text-[11px] shrink-0">
              Cargar más
            </button>
          </div>
        </div>
      </div>

      <!-- MODO 2: JUGADORES DE MINECRAFT (3D / 2D) -->
      <div x-show="$store.settings.faviconEngineMode === 'players'" class="space-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <input type="text" x-model="$store.settings.minecraftFaviconInput"
            @input="$store.settings.checkFaviconUser()"
            @keydown.enter.prevent="$store.settings.applyMinecraftFavicon()"
            placeholder="Nick de Minecraft (ej: Steve, Notch)"
            class="souls-input text-xs flex-1 min-w-[160px]" />

          <div class="wiki-segmented shrink-0" role="group" aria-label="Estilo de renderizado">
            <button type="button" @click="$store.settings.setFaviconPlayerRenderStyle('3d')"
              :class="{ 'is-active': $store.settings.faviconPlayerRenderStyle !== '2d' }"
              class="wiki-segmented-btn !px-2.5 !py-1 text-xs">3D</button>
            <button type="button" @click="$store.settings.setFaviconPlayerRenderStyle('2d')"
              :class="{ 'is-active': $store.settings.faviconPlayerRenderStyle === '2d' }"
              class="wiki-segmented-btn !px-2.5 !py-1 text-xs">2D</button>
          </div>

          <button type="button" @click="$store.settings.applyMinecraftFavicon()"
            class="souls-btn souls-btn-primary shrink-0 text-xs">Aplicar</button>
        </div>

        <div x-show="$store.settings.faviconStatus || $store.settings.faviconStatusMessage"
          class="flex items-center justify-between gap-2 text-[11px] font-mono px-2.5 py-1.5 border"
          style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border); color: var(--wiki-text-muted);">
          <span class="truncate" x-text="$store.settings.faviconStatusMessage || 'Vista isométrica 3D o frontal 2D con casco.'"></span>
          <span class="inline-flex items-center gap-1 shrink-0"
            :class="$store.settings.faviconStatus === 'valid' ? 'text-emerald-400' : ($store.settings.faviconStatus === 'error' ? 'text-amber-400' : 'text-[var(--wiki-accent)]')">
            <i x-show="$store.settings.faviconStatus === 'checking'" data-lucide="loader-2" class="w-3 h-3 animate-spin"></i>
            <i x-show="$store.settings.faviconStatus === 'valid'" data-lucide="check-circle" class="w-3 h-3"></i>
            <i x-show="$store.settings.faviconStatus === 'error'" data-lucide="alert-triangle" class="w-3 h-3"></i>
            <span x-text="$store.settings.faviconStatus === 'checking' ? 'Comprobando...' : ($store.settings.faviconStatus === 'valid' ? 'Verificada' : ($store.settings.faviconStatus === 'error' ? 'No encontrada' : ''))"></span>
          </span>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <template x-for="nick in ['Steve', 'Alex', 'Notch', 'Herobrine', 'MumboJumbo', 'Technoblade']" :key="nick">
            <button type="button"
              @click="$store.settings.applyMinecraftFavicon(nick)"
              class="souls-btn !px-2.5 !py-1 text-xs"
              :class="{ 'souls-btn-primary': ($store.settings.minecraftFaviconInput || '').toLowerCase() === nick.toLowerCase() && $store.settings.activeFaviconName.toLowerCase().startsWith(nick.toLowerCase()) }"
              x-text="nick"></button>
          </template>
        </div>
      </div>

      <!-- MODO 3: SUBIR IMAGEN LOCAL (CON EDITOR DE ZOOM, ROTACIÓN Y RECORTE 1:1) -->
      <div x-show="$store.settings.faviconEngineMode === 'upload'" class="space-y-2.5">
        <label class="block p-5 border border-dashed text-center cursor-pointer transition-colors hover:border-[var(--wiki-accent)]"
          style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border-strong);">
          <i data-lucide="upload-cloud" class="w-6 h-6 mx-auto mb-1.5" style="color: var(--wiki-accent);"></i>
          <span class="block text-xs font-semibold" style="color: var(--wiki-text-main);">
            Elegir imagen personalizada para la pestaña y el header
          </span>
          <span class="block text-[11px] mt-1" style="color: var(--wiki-text-muted);">
            PNG, JPG, WebP, GIF o SVG · Abre el editor con zoom, encuadre 1:1, rotación y espejo
          </span>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/x-icon"
            class="hidden" @change="$store.settings.handleFaviconFileUpload($event)" />
        </label>

        <div x-show="$store.settings.uploadedFaviconRawUrl || ($store.settings.activeFavicon && $store.settings.activeFavicon.startsWith('data:image/'))"
          class="flex items-center justify-between gap-2 p-2.5 border text-xs"
          style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border);">
          <span style="color: var(--wiki-text-muted);">¿Quieres cambiar el zoom, rotación o encuadre?</span>
          <button type="button" @click="$store.settings.recropUploadedFavicon()"
            class="souls-btn !px-2.5 !py-1 text-xs shrink-0">
            <i data-lucide="crop" class="w-3.5 h-3.5"></i>
            <span>Ajustar / Recortar</span>
          </button>
        </div>
      </div>

      <!-- HISTORIAL DE ICONOS RECIENTES (1 CLIC) -->
      <div x-show="$store.settings.recentFavicons && $store.settings.recentFavicons.length > 0"
        class="pt-2.5 border-t space-y-1.5" style="border-color: var(--wiki-border);">
        <div class="text-[10px] font-mono uppercase tracking-wider" style="color: var(--wiki-text-dim);">
          Recientes
        </div>
        <div class="flex flex-wrap gap-1.5">
          <template x-for="entry in $store.settings.recentFavicons" :key="entry.url">
            <button type="button" @click="$store.settings.applyRecentFavicon(entry)"
              class="souls-btn !px-2 !py-1 text-[11px] inline-flex items-center gap-1.5"
              :style="$store.settings.activeFavicon === entry.url ? 'border-color: var(--wiki-accent); color: var(--wiki-accent);' : ''"
              :title="'Aplicar ' + entry.name">
              <img :src="entry.url" :alt="entry.name" class="w-4 h-4 object-contain shrink-0"
                @error="$event.target.src = '/favicon.png'" />
              <span class="max-w-[110px] truncate" x-text="entry.name"></span>
            </button>
          </template>
        </div>
      </div>

    </div>
  </div>

</div>
`;
}
