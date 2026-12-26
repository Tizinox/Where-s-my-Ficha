/**
 * @file src/ui/views/customStudioRibbon.ts
 * Cinta superior contextual estilo Word (Ribbon) para el Estudio de Secciones Personalizadas.
 * - Grupos visuales cómodos con subtítulos inferiores (Fuente, Párrafo, Imagen/Contenedor, Ancho, Bloque)
 * - Tamaño de letra libre en px (input editable + desplegable + A↑/A↓) e Interlineado real
 * - Bloques en formato ícono limpio sin desbordamiento horizontal + ScreenTip propio de la app al hover
 */

function renderRibbonBlockTile(): string {
  return `
    <button type="button"
      draggable="false"
      @pointerdown="hideRibbonTip(); startStudioPointerDrag($event, { kind: 'catalog', blockId: blk.id, label: blk.label })"
      @click="hideRibbonTip(); insertFromSidebar(blk.id)"
      @mouseenter="showRibbonTip($el, blk.label, blk.desc, 'Clic para insertar · Arrastra al lienzo')"
      @mouseleave="hideRibbonTip()"
      @focus="showRibbonTip($el, blk.label, blk.desc, 'Clic para insertar · Arrastra al lienzo')"
      @blur="hideRibbonTip()"
      :aria-label="blk.label"
      class="studio-ribbon-tile">
      <span class="studio-ribbon-tile-icon"
        x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + blk.icon + '&quot; class=&quot;w-5 h-5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
      <span class="studio-ribbon-tile-label" x-text="getRibbonShortLabel(blk)"></span>
    </button>
  `;
}

export function renderStudioWordRibbon(): string {
  const tileHtml = renderRibbonBlockTile();

  return `
      <!-- CINTA SUPERIOR CONTEXTUAL ESTILO WORD (RIBBON) -->
      <nav id="studio-ribbon"
        data-studio-ribbon="true"
        x-show="!$store.characters.studioReadOnly && !$store.characters.studioPreviewMode"
        @dragover.prevent="dragOverIdx = null; dragOverPos = null; dragOverFullRow = false; dragOverCol = null; canvasDropActive = false;"
        @drop.prevent="resetDragState()"
        aria-label="Herramientas del editor">

        <!-- Fila 1: Pestañas estilo Word (sin pestañas redundantes) -->
        <div class="studio-ribbon-tabs">
          <div class="studio-ribbon-tab-list" role="tablist">
            <button type="button" role="tab"
              data-ribbon-tab="home"
              :aria-selected="ribbonTab === 'home'"
              @click="ribbonTab = 'home'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'home' && !ribbonCollapsed ? 'is-active' : ''">
              Inicio
            </button>
            <button type="button" role="tab"
              data-ribbon-tab="fields"
              :aria-selected="ribbonTab === 'fields'"
              @click="ribbonTab = 'fields'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'fields' && !ribbonCollapsed ? 'is-active' : ''">
              Campos y Datos
            </button>
            <button type="button" role="tab"
              data-ribbon-tab="layout"
              :aria-selected="ribbonTab === 'layout'"
              @click="ribbonTab = 'layout'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'layout' && !ribbonCollapsed ? 'is-active' : ''">
              Estructura y Texto
            </button>
            <button type="button" role="tab"
              data-ribbon-tab="media"
              :aria-selected="ribbonTab === 'media'"
              @click="ribbonTab = 'media'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'media' && !ribbonCollapsed ? 'is-active' : ''">
              Multimedia y Enlaces
            </button>
            <button type="button" role="tab"
              data-ribbon-tab="rpg"
              :aria-selected="ribbonTab === 'rpg'"
              @click="ribbonTab = 'rpg'; ribbonCollapsed = false; hideRibbonTip(); $nextTick(() => window.lucide?.createIcons?.({ root: $el.closest('#studio-ribbon') }))"
              class="studio-ribbon-tab"
              :class="ribbonTab === 'rpg' && !ribbonCollapsed ? 'is-active' : ''">
              RPG / Avanzados
            </button>
          </div>

          <!-- Estado derecho: destino de inserción, bloque seleccionado y colapsar cinta -->
          <div class="studio-ribbon-status">
            <span x-show="sidebarColTarget !== null" x-cloak
              class="studio-ribbon-pill"
              :style="{ color: accentColor }">
              <span>Insertar en <strong x-text="getSidebarColTargetLabel()"></strong></span>
              <button type="button" @click="sidebarColTarget = null" class="opacity-70 hover:opacity-100 cursor-pointer ml-1" aria-label="Cancelar destino">×</button>
            </span>

            <span x-show="sidebarInsertAfter !== null && sidebarColTarget === null" x-cloak
              class="studio-ribbon-pill"
              :style="{ color: accentColor }">
              <span>Debajo de #<strong x-text="(sidebarInsertAfter ?? 0) + 1"></strong></span>
              <button type="button" @click="sidebarInsertAfter = null" class="opacity-70 hover:opacity-100 cursor-pointer ml-1" aria-label="Cancelar posición">×</button>
            </span>

            <span x-show="selectedField" x-cloak
              data-ribbon-selected-indicator="true"
              class="studio-ribbon-pill">
              <span class="opacity-75" x-text="selectedBlockTypeLabel"></span>
              <button type="button"
                data-ribbon-quick-delete="true"
                @click="hideRibbonTip(); removeSelectedBlock()"
                @mouseenter="showRibbonTip($el, 'Eliminar bloque', 'Elimina el bloque seleccionado (atajo: Supr).')"
                @mouseleave="hideRibbonTip()"
                class="opacity-70 hover:opacity-100 hover:text-rose-400 cursor-pointer ml-1 inline-flex items-center"
                aria-label="Eliminar bloque seleccionado">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="clearSelectedBlock()" class="opacity-60 hover:opacity-100 cursor-pointer ml-0.5" aria-label="Deseleccionar bloque">×</button>
            </span>

            <button type="button"
              @click="ribbonCollapsed = !ribbonCollapsed; hideRibbonTip()"
              @mouseenter="showRibbonTip($el, ribbonCollapsed ? 'Expandir cinta' : 'Contraer cinta', 'Oculta o muestra la barra superior de herramientas.')"
              @mouseleave="hideRibbonTip()"
              class="studio-ribbon-icon-btn"
              aria-label="Contraer o expandir cinta">
              <i data-lucide="chevron-up" class="w-4 h-4 transition-transform duration-150"
                :class="ribbonCollapsed ? 'rotate-180' : ''"></i>
            </button>
          </div>
        </div>

        <!-- Fila 2: Cuerpo de la cinta (más cómodo, agrupado al estilo Word) -->
        <div class="studio-ribbon-body" x-show="!ribbonCollapsed" x-cloak>

          <!-- PESTAÑA 1: INICIO (FORMATO + PROPIEDADES CONTEXTUALES DEL BLOQUE SELECCIONADO) -->
          <div x-show="ribbonTab === 'home'" class="studio-ribbon-row">

            <!-- GRUPO 1: FUENTE (Tamaño px libre + A↑/A↓ + N K S ab + Color + H1-H3) -->
            <div class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <!-- Subfila superior: Tamaño numérico tipo Word + A↑ A↓ + H1/H2/H3 -->
                <div class="flex items-center gap-1">
                  <!-- Combo tamaño de letra (input editable + presets desplegables) -->
                  <div class="relative inline-flex items-center studio-ribbon-size-box"
                    @click.outside="ribbonFontSizeOpen = false">
                    <input type="number"
                      min="9" max="72" step="1"
                      data-ribbon-font-size-input="true"
                      :value="getSelectedFontSizePx()"
                      :disabled="!selectedBlockSupportsTypography"
                      @change="setSelectedFontSizePx($event.target.value)"
                      @keydown.enter.prevent="setSelectedFontSizePx($event.target.value); $event.target.blur()"
                      @mouseenter="showRibbonTip($el.parentElement, 'Tamaño de letra (px)', 'Escribe cualquier tamaño (9–72 px) o elige un valor de la lista.')"
                      @mouseleave="hideRibbonTip()"
                      class="no-multiline studio-ribbon-size-input"
                      aria-label="Tamaño de letra en píxeles" />
                    <button type="button"
                      :disabled="!selectedBlockSupportsTypography"
                      @click.stop="ribbonLineHeightOpen = false; ribbonFontSizeOpen = !ribbonFontSizeOpen; hideRibbonTip()"
                      class="studio-ribbon-size-caret"
                      aria-label="Elegir tamaño de letra">
                      <i data-lucide="chevron-down" class="w-3 h-3"></i>
                    </button>

                    <!-- Desplegable de tamaños (fijo sobre el lienzo sin recortarse) -->
                    <div x-show="ribbonFontSizeOpen" x-cloak
                      data-ribbon-font-size-menu="true"
                      class="studio-ribbon-dropdown left-0 w-20 max-h-56 overflow-y-auto custom-scrollbar">
                      <template x-for="sz in [10, 12, 13, 14, 16, 18, 20, 24, 28, 32, 36, 48]" :key="sz">
                        <button type="button"
                          @click="setSelectedFontSizePx(sz); ribbonFontSizeOpen = false"
                          class="studio-ribbon-dropdown-item font-mono justify-between"
                          :class="Number(getSelectedFontSizePx()) === sz ? 'is-active' : ''">
                          <span x-text="sz"></span>
                          <span class="text-[9.5px] opacity-50">px</span>
                        </button>
                      </template>
                    </div>
                  </div>

                  <button type="button"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="stepSelectedFontSize(2)"
                    @mouseenter="showRibbonTip($el, 'Aumentar tamaño', 'Incrementa el tamaño de letra del bloque seleccionado (+2 px).')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1.5 font-semibold text-xs disabled:opacity-35">
                    <span>A</span><span class="text-[9px] -mt-1.5 opacity-80">▲</span>
                  </button>
                  <button type="button"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="stepSelectedFontSize(-2)"
                    @mouseenter="showRibbonTip($el, 'Disminuir tamaño', 'Reduce el tamaño de letra del bloque seleccionado (-2 px).')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1.5 font-semibold text-[11px] disabled:opacity-35">
                    <span>A</span><span class="text-[9px] -mt-1 opacity-80">▼</span>
                  </button>

                  <!-- H1 / H2 / H3 rápidos cuando el bloque es Encabezado -->
                  <template x-if="selectedField?.type === 'heading'">
                    <div class="inline-flex items-center gap-0.5 pl-1 ml-0.5 border-l" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                      <button type="button"
                        @click="selectedField.level = 1; selectedField.fontSizePx = null; $store.characters.scheduleAutoSave()"
                        @mouseenter="showRibbonTip($el, 'Título H1', 'Encabezado principal grande con línea inferior.')"
                        @mouseleave="hideRibbonTip()"
                        class="studio-ribbon-btn !px-1.5 font-mono text-[11px]"
                        :class="(selectedField.level || 1) === 1 ? 'is-active' : ''">H1</button>
                      <button type="button"
                        @click="selectedField.level = 2; selectedField.fontSizePx = null; $store.characters.scheduleAutoSave()"
                        @mouseenter="showRibbonTip($el, 'Subtítulo H2', 'Encabezado secundario de sección.')"
                        @mouseleave="hideRibbonTip()"
                        class="studio-ribbon-btn !px-1.5 font-mono text-[11px]"
                        :class="selectedField.level === 2 ? 'is-active' : ''">H2</button>
                      <button type="button"
                        @click="selectedField.level = 3; selectedField.fontSizePx = null; $store.characters.scheduleAutoSave()"
                        @mouseenter="showRibbonTip($el, 'Encabezado H3', 'Etiqueta compacta en mayúsculas.')"
                        @mouseleave="hideRibbonTip()"
                        class="studio-ribbon-btn !px-1.5 font-mono text-[11px]"
                        :class="selectedField.level === 3 ? 'is-active' : ''">H3</button>
                    </div>
                  </template>
                </div>

                <!-- Subfila inferior: Negrita, Cursiva, Subrayado, Tachado + Color (estilo visual directo, sin insertar markdown ni HTML crudo) -->
                <div class="flex items-center gap-0.5">
                  <button type="button"
                    data-ribbon-bold-btn="true"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="toggleSelectedTypography('textBold')"
                    @mouseenter="showRibbonTip($el, 'Negrita', 'Activa o desactiva el texto en negrita en este bloque.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn font-bold min-w-[28px] justify-center text-xs disabled:opacity-35"
                    :class="selectedField?.textBold ? 'is-active' : ''">N</button>
                  <button type="button"
                    data-ribbon-italic-btn="true"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="toggleSelectedTypography('textItalic')"
                    @mouseenter="showRibbonTip($el, 'Cursiva', 'Activa o desactiva el estilo en cursiva en este bloque.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn italic font-serif min-w-[28px] justify-center text-xs disabled:opacity-35"
                    :class="selectedField?.textItalic ? 'is-active' : ''">K</button>
                  <button type="button"
                    data-ribbon-underline-btn="true"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="toggleSelectedTypography('textUnderline')"
                    @mouseenter="showRibbonTip($el, 'Subrayado', 'Subraya el texto de este bloque.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn underline min-w-[28px] justify-center text-xs disabled:opacity-35"
                    :class="selectedField?.textUnderline ? 'is-active' : ''">S</button>
                  <button type="button"
                    data-ribbon-strike-btn="true"
                    :disabled="!selectedBlockSupportsTypography"
                    @click="toggleSelectedTypography('textStrike')"
                    @mouseenter="showRibbonTip($el, 'Tachado', 'Tacha el texto de este bloque.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn line-through min-w-[28px] justify-center text-xs disabled:opacity-35"
                    :class="selectedField?.textStrike ? 'is-active' : ''">ab</button>

                  <span class="studio-ribbon-sep"></span>

                  <button type="button"
                    data-studio-heading-color-btn="true"
                    :disabled="!selectedField"
                    @click.stop="hideRibbonTip(); openRibbonColorPicker($el)"
                    @mouseenter="showRibbonTip($el, 'Color', getRibbonColorTooltip())"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1.5 inline-flex items-center gap-1 disabled:opacity-35">
                    <span class="font-bold text-xs leading-none" style="color: var(--wiki-text-main);">A</span>
                    <span class="w-3.5 h-3.5 rounded-full border border-white/35 shrink-0"
                      data-protect-circle="true" data-protect-radius="true"
                      :style="{ backgroundColor: getRibbonColorSwatch() }"></span>
                  </button>
                  <button type="button"
                    x-show="hasCustomSelectedColor" x-cloak
                    @click.stop="resetSelectedColor()"
                    @mouseenter="showRibbonTip($el, 'Restablecer color', 'Vuelve al color original de la sección.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1 text-xs opacity-75 hover:opacity-100">↺</button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">Fuente</span>
            </div>

            <!-- GRUPO 2: PÁRRAFO (Alineación + Interlineado) -->
            <div x-show="selectedBlockSupportsTypography" class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <!-- Alineación -->
                <div class="flex items-center gap-0.5">
                  <button type="button"
                    @click="selectedField.textAlign = 'left'; $store.characters.scheduleAutoSave()"
                    @mouseenter="showRibbonTip($el, 'Alinear a la izquierda', 'Alinea el texto al margen izquierdo.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5"
                    :class="(!selectedField?.textAlign || selectedField?.textAlign === 'left') ? 'is-active' : ''">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="15" y1="12" x2="3" y2="12"/><line x1="17" y1="18" x2="3" y2="18"/></svg>
                  </button>
                  <button type="button"
                    @click="selectedField.textAlign = 'center'; $store.characters.scheduleAutoSave()"
                    @mouseenter="showRibbonTip($el, 'Centrar', 'Centra horizontalmente el contenido del bloque.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5"
                    :class="selectedField?.textAlign === 'center' ? 'is-active' : ''">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="17" y1="12" x2="7" y2="12"/><line x1="19" y1="18" x2="5" y2="18"/></svg>
                  </button>
                  <button type="button"
                    @click="selectedField.textAlign = 'right'; $store.characters.scheduleAutoSave()"
                    @mouseenter="showRibbonTip($el, 'Alinear a la derecha', 'Alinea el texto al margen derecho.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5"
                    :class="selectedField?.textAlign === 'right' ? 'is-active' : ''">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="12" x2="9" y2="12"/><line x1="21" y1="18" x2="7" y2="18"/></svg>
                  </button>
                  <button type="button"
                    x-show="selectedField?.type !== 'heading'"
                    @click="selectedField.textAlign = 'justify'; $store.characters.scheduleAutoSave()"
                    @mouseenter="showRibbonTip($el, 'Justificar', 'Distribuye el texto de manera uniforme entre ambos márgenes.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5"
                    :class="selectedField?.textAlign === 'justify' ? 'is-active' : ''">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="12" x2="3" y2="12"/><line x1="21" y1="18" x2="3" y2="18"/></svg>
                  </button>
                </div>

                <!-- Interlineado (tipo Word) -->
                <div class="relative inline-flex items-center" @click.outside="ribbonLineHeightOpen = false">
                  <button type="button"
                    data-ribbon-line-height-btn="true"
                    @click.stop="ribbonFontSizeOpen = false; ribbonLineHeightOpen = !ribbonLineHeightOpen; hideRibbonTip()"
                    @mouseenter="showRibbonTip($el, 'Interlineado', 'Ajusta el espacio vertical entre líneas de texto (1.0 a 2.5).')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-1 !px-2 text-[11px] font-mono">
                    <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M3 8l3-3 3 3"/><path d="M6 5v14"/><path d="M3 16l3 3 3-3"/>
                      <line x1="13" y1="6" x2="21" y2="6"/><line x1="13" y1="12" x2="21" y2="12"/><line x1="13" y1="18" x2="21" y2="18"/>
                    </svg>
                    <span x-text="getSelectedLineHeightLabel()"></span>
                    <i data-lucide="chevron-down" class="w-3 h-3 opacity-60"></i>
                  </button>

                  <div x-show="ribbonLineHeightOpen" x-cloak
                    data-ribbon-line-height-menu="true"
                    class="studio-ribbon-dropdown left-0 w-36">
                    <template x-for="lh in [
                      { val: 1.0, lbl: '1.0  Compacto' },
                      { val: 1.15, lbl: '1.15  Ceñido' },
                      { val: 1.35, lbl: '1.35  Suave' },
                      { val: 1.5, lbl: '1.5  Normal' },
                      { val: 1.75, lbl: '1.75  Holgado' },
                      { val: 2.0, lbl: '2.0  Doble' },
                      { val: 2.5, lbl: '2.5  Amplio' }
                    ]" :key="lh.val">
                      <button type="button"
                        @click="setSelectedLineHeight(lh.val); ribbonLineHeightOpen = false"
                        class="studio-ribbon-dropdown-item font-mono text-[11px]"
                        :class="Number(selectedField?.lineHeight || 1.5) === lh.val ? 'is-active' : ''"
                        x-text="lh.lbl"></button>
                    </template>
                  </div>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">Párrafo</span>
            </div>

            <!-- GRUPO CONTEXTUAL: IMAGEN -->
            <div x-show="selectedField?.type === 'image'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-1">
                  <button type="button"
                    @click="triggerSelectedImageUpload()"
                    @mouseenter="showRibbonTip($el, selectedField?.value ? 'Cambiar imagen' : 'Subir imagen', 'Carga una imagen o GIF animado desde tu PC.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5" :style="{ color: accentColor }">
                    <i data-lucide="upload" class="w-4 h-4"></i>
                  </button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.reCropCustomFieldImage(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, 'Encuadrar / Recortar', 'Abre el recortador visual para ajustar el encuadre.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5">
                    <i data-lucide="crop" class="w-4 h-4"></i>
                  </button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.rotateCustomFieldImage(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, 'Rotar 90°', 'Gira la imagen 90 grados en sentido horario.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5">
                    <i data-lucide="rotate-cw" class="w-4 h-4"></i>
                  </button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.flipCustomFieldImage(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, 'Voltear horizontalmente', 'Invierte la imagen en espejo.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5">
                    <i data-lucide="flip-horizontal" class="w-4 h-4"></i>
                  </button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.toggleCustomFieldImageFit(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, 'Ajuste de imagen', 'Alterna entre rellenar el marco o encajarla completa sin recortes.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-2 text-[11px] font-mono"
                    x-text="(selectedField?.imageFit || 'cover') === 'cover' ? 'Encajar' : 'Rellenar'"></button>
                  <button type="button" x-show="Boolean(selectedField?.value)"
                    @click="$store.characters.removeCustomFieldImage(studioTab.id, selectedField.id)"
                    @mouseenter="showRibbonTip($el, 'Quitar imagen', 'Vacía el archivo actual manteniendo el bloque de imagen.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1.5 hover:!text-rose-400">
                    <i data-lucide="image-off" class="w-4 h-4"></i>
                  </button>
                </div>

                <div class="flex items-center gap-1">
                  <template x-for="ar in $store.characters.getStudioImageAspects()" :key="ar.id">
                    <button type="button"
                      @click="$store.characters.setStudioImageAspect(selectedField, ar.id)"
                      @mouseenter="showRibbonTip($el, 'Proporción ' + ar.label, 'Cambia la relación de aspecto del marco de imagen.')"
                      @mouseleave="hideRibbonTip()"
                      class="studio-ribbon-btn !px-1.5 !py-0.5 text-[10.5px] font-mono"
                      :class="(selectedField?.aspectRatio || '16/9') === ar.id ? 'is-active' : ''"
                      x-text="ar.label"></button>
                  </template>
                  <span class="studio-ribbon-sep"></span>
                  <button type="button"
                    data-media-lock-toggle="image"
                    @click="$store.characters.toggleStudioFieldLocked(selectedField)"
                    @mouseenter="showRibbonTip($el, $store.characters.isStudioFieldLocked(selectedField) ? 'Imagen protegida' : 'Proteger imagen', 'Si está protegida, la imagen/GIF viaja fija al exportar y no puede reemplazarse en ficha.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !px-1.5 !py-0.5 text-[10.5px] font-mono"
                    :class="$store.characters.isStudioFieldLocked(selectedField) ? '!text-amber-300' : ''">
                    <i data-lucide="lock" class="w-3.5 h-3.5"></i>
                    <span x-text="$store.characters.isStudioFieldLocked(selectedField) ? 'Protegida' : 'Editable'"></span>
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">Imagen</span>
            </div>

            <!-- GRUPO CONTEXTUAL: TARJETA / GRUPO -->
            <div x-show="selectedField?.type === 'card'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-1" data-card-style-picker="true">
                  <template x-for="st in [{ id: 'framed', lbl: 'Marco' }, { id: 'transparent', lbl: 'Sin marco' }, { id: 'section', lbl: 'Sección' }]" :key="st.id">
                    <button type="button"
                      @click="$store.characters.setStudioCardStyle(selectedField, st.id)"
                      @mouseenter="showRibbonTip($el, 'Estilo: ' + st.lbl, 'Cambia el aspecto visual de la tarjeta en la ficha.')"
                      @mouseleave="hideRibbonTip()"
                      class="studio-ribbon-btn !py-0.5 text-[11px]"
                      :class="(selectedField?.cardStyle || 'framed') === st.id ? 'is-active' : ''"
                      x-text="st.lbl"></button>
                  </template>
                  <span class="studio-ribbon-sep"></span>
                  <button type="button"
                    data-card-accent-picker="true"
                    @click.stop="hideRibbonTip(); openStudioColorPicker($el, {
                      channelKey: 'card_' + selectedField.id,
                      label: 'Color de Tarjeta',
                      defaultColor: '#C8AA6E',
                      getHex: () => selectedField.cardColor || '',
                      setHex: (c) => $store.characters.setStudioCardColor(selectedField, c)
                    })"
                    @mouseenter="showRibbonTip($el, 'Color de tarjeta', 'Personaliza el color del título y la barra de acento de esta tarjeta.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1">
                    <span class="w-4 h-4 rounded-full border border-white/35"
                      data-protect-circle="true" data-protect-radius="true"
                      :style="{ backgroundColor: selectedField?.cardColor || accentColor }"></span>
                  </button>
                </div>

                <div class="flex items-center gap-1">
                  <template x-for="bs in [{ id: 'left', lbl: 'Izq.' }, { id: 'top', lbl: 'Arriba' }, { id: 'none', lbl: 'Sin barra' }]" :key="bs.id">
                    <button type="button"
                      @click="$store.characters.setStudioCardBarSide(selectedField, bs.id)"
                      @mouseenter="showRibbonTip($el, 'Barra de acento: ' + bs.lbl, 'Define en qué borde aparece la franja de color.')"
                      @mouseleave="hideRibbonTip()"
                      class="studio-ribbon-btn !py-0.5 text-[10.5px]"
                      :class="(selectedField?.cardBarSide || 'left') === bs.id ? 'is-active' : ''"
                      x-text="bs.lbl"></button>
                  </template>
                  <span class="studio-ribbon-sep"></span>
                  <button type="button"
                    @click="$store.characters.toggleStudioCardHeader(selectedField)"
                    @mouseenter="showRibbonTip($el, 'Título visible', 'Muestra u oculta el encabezado de la tarjeta en la ficha.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[10.5px]"
                    :class="selectedField?.showHeader !== false ? 'is-active' : ''">Título</button>
                  <button type="button"
                    data-card-progress-toggle="true"
                    @click="$store.characters.toggleStudioCardProgress(selectedField)"
                    @mouseenter="showRibbonTip($el, 'Contador de progreso', 'Muestra cuántos campos dentro de la tarjeta están completos (0 / N).')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[10.5px]"
                    :class="selectedField?.showProgress ? 'is-active' : ''">Progreso</button>
                  <button type="button"
                    data-card-unwrap="true"
                    @click="$store.characters.unwrapStudioContainer(selectedField.id); clearSelectedBlock()"
                    @mouseenter="showRibbonTip($el, 'Desagrupar tarjeta', 'Elimina el contenedor conservando todos sus bloques en el documento.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1">
                    <i data-lucide="ungroup" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">Tarjeta</span>
            </div>

            <!-- GRUPO CONTEXTUAL: COLUMNAS -->
            <div x-show="selectedField?.type === 'columns'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-1 font-mono">
                  <template x-if="(selectedField?.columns || []).length === 2">
                    <div class="inline-flex items-center gap-0.5">
                      <button type="button" @click="$store.characters.setColumnsBlockWidths(selectedField.id, [50, 50])"
                        class="studio-ribbon-btn !py-0.5 text-[11px]"
                        :class="Math.round(selectedField.columns[0]?.width) === 50 ? 'is-active' : ''">50/50</button>
                      <button type="button" @click="$store.characters.setColumnsBlockWidths(selectedField.id, [35, 65])"
                        class="studio-ribbon-btn !py-0.5 text-[11px]"
                        :class="Math.round(selectedField.columns[0]?.width) === 35 ? 'is-active' : ''">35/65</button>
                      <button type="button" @click="$store.characters.setColumnsBlockWidths(selectedField.id, [65, 35])"
                        class="studio-ribbon-btn !py-0.5 text-[11px]"
                        :class="Math.round(selectedField.columns[0]?.width) === 65 ? 'is-active' : ''">65/35</button>
                    </div>
                  </template>
                  <template x-if="(selectedField?.columns || []).length === 3">
                    <button type="button" @click="$store.characters.resetColumnsBlockWidths(selectedField.id)"
                      class="studio-ribbon-btn !py-0.5 text-[11px]">Igualar 33%</button>
                  </template>
                </div>
                <div class="flex items-center gap-1">
                  <button type="button"
                    x-show="(selectedField?.columns || []).length < 3"
                    data-columns-add-col="true"
                    @click="$store.characters.addColumnToColumnsBlock(selectedField.id)"
                    @mouseenter="showRibbonTip($el, 'Añadir columna', 'Agrega una tercera columna al grupo.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[11px]">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span>Columna</span>
                  </button>
                  <button type="button"
                    data-columns-unwrap="true"
                    @click="$store.characters.unwrapColumnsBlock(selectedField.id); clearSelectedBlock()"
                    @mouseenter="showRibbonTip($el, 'Desagrupar columnas', 'Saca los bloques de las columnas al flujo normal.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[11px]">
                    <i data-lucide="ungroup" class="w-3.5 h-3.5"></i>
                    <span>Desagrupar</span>
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">Columnas</span>
            </div>

            <!-- GRUPO CONTEXTUAL: FASES / SUB-PESTAÑAS -->
            <div x-show="selectedField?.type === 'tabs'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-1" data-studio-tabs-style-toggle="true">
                  <button type="button"
                    @click="$store.characters.setStudioTabsStyle(selectedField, 'underline')"
                    class="studio-ribbon-btn !py-0.5 text-[11px]"
                    :class="(selectedField?.tabsStyle || 'underline') === 'underline' ? 'is-active' : ''">Línea</button>
                  <button type="button"
                    @click="$store.characters.setStudioTabsStyle(selectedField, 'pills')"
                    class="studio-ribbon-btn !py-0.5 text-[11px]"
                    :class="(selectedField?.tabsStyle || 'underline') === 'pills' ? 'is-active' : ''">Píldoras</button>
                  <button type="button"
                    data-tabs-accent-picker="true"
                    @click.stop="hideRibbonTip(); openStudioColorPicker($el, {
                      channelKey: 'tabs_' + selectedField.id,
                      label: 'Color de Pestañas',
                      defaultColor: '#C8AA6E',
                      getHex: () => selectedField.tabsColor || '',
                      setHex: (c) => $store.characters.setStudioTabsColor(selectedField, c)
                    })"
                    @mouseenter="showRibbonTip($el, 'Color de fases', 'Cambia el color de acento de estas pestañas.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !p-1">
                    <span class="w-4 h-4 rounded-full border border-white/35"
                      data-protect-circle="true" data-protect-radius="true"
                      :style="{ backgroundColor: selectedField?.tabsColor || accentColor }"></span>
                  </button>
                </div>
                <div class="flex items-center gap-1">
                  <button type="button"
                    @click="$store.characters.addStudioTabPane(selectedField)"
                    @mouseenter="showRibbonTip($el, 'Nueva pestaña', 'Añade otra sub-pestaña o fase dentro de este contenedor.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[11px]">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span>Pestaña</span>
                  </button>
                  <button type="button"
                    data-tabs-unwrap="true"
                    @click="$store.characters.unwrapStudioContainer(selectedField.id); clearSelectedBlock()"
                    @mouseenter="showRibbonTip($el, 'Desagrupar fases', 'Saca todos los bloques internos al documento principal.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[11px]">
                    <i data-lucide="ungroup" class="w-3.5 h-3.5"></i>
                    <span>Desagrupar</span>
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">Fases</span>
            </div>

            <!-- GRUPO CONTEXTUAL: ACORDEÓN -->
            <div x-show="selectedField?.type === 'toggle'" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content">
                <button type="button"
                  @click="$store.characters.toggleStudioAccordion(selectedField)"
                  @mouseenter="showRibbonTip($el, selectedField?.collapsed ? 'Desplegar' : 'Plegar', 'Abre o cierra el contenido interno de este acordeón.')"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn text-xs">
                  <span x-text="selectedField?.collapsed ? 'Desplegar' : 'Plegar'"></span>
                </button>
                <button type="button"
                  data-toggle-unwrap="true"
                  @click="$store.characters.unwrapStudioContainer(selectedField.id); clearSelectedBlock()"
                  @mouseenter="showRibbonTip($el, 'Desagrupar acordeón', 'Elimina el desplegable manteniendo sus bloques intactos.')"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !p-1.5">
                  <i data-lucide="ungroup" class="w-4 h-4"></i>
                </button>
              </div>
              <span class="studio-ribbon-group-caption">Acordeón</span>
            </div>

            <!-- GRUPO ANCHO / PROPORCIÓN -->
            <div x-show="selectedBlockSupportsWidth" x-cloak class="studio-ribbon-group">
              <div class="studio-ribbon-group-content flex-col !items-start !gap-1">
                <div class="flex items-center gap-0.5">
                  <template x-for="opt in $store.characters.getStudioWidthOptions()" :key="opt.id">
                    <button type="button"
                      @click="setSelectedFieldWidth(opt.id)"
                      @mouseenter="showRibbonTip($el, 'Ancho ' + opt.label, 'Ajusta cuántas columnas de la fila ocupa este bloque.')"
                      @mouseleave="hideRibbonTip()"
                      class="studio-ribbon-btn !px-1.5 !py-0.5 font-mono text-[11px]"
                      :class="(selectedField?.width || 'full') === opt.id ? 'is-active' : ''"
                      x-text="opt.label"></button>
                  </template>
                </div>
                <div x-show="selectedBlockMeta?.scope === 'root' && (selectedField?.width || 'full') !== 'full'" class="flex items-center">
                  <button type="button"
                    @click="toggleSelectedBreakAfter()"
                    @mouseenter="showRibbonTip($el, 'Fila propia', 'Fuerza que el siguiente bloque salte a una fila nueva debajo.')"
                    @mouseleave="hideRibbonTip()"
                    class="studio-ribbon-btn !py-0.5 text-[10.5px]"
                    :class="selectedField?.breakAfter ? 'is-active' : ''">
                    Fila propia
                  </button>
                </div>
              </div>
              <span class="studio-ribbon-group-caption">Ancho</span>
            </div>

            <!-- GRUPO ACCIONES DEL BLOQUE (Siempre al final, SIN borde derecho sobrante) -->
            <div x-show="Boolean(selectedField)" x-cloak class="studio-ribbon-group !border-r-0 !pr-0 !mr-0">
              <div class="studio-ribbon-group-content">
                <button type="button"
                  x-show="!['heading', 'text_block', 'callout', 'divider', 'spacer', 'accent_bar', 'columns', 'toggle', 'card', 'tabs'].includes(selectedField?.type) && !isFieldLabelVisible(selectedField)"
                  data-ribbon-add-label-btn="true"
                  @click="hideRibbonTip(); openEmptyLabelEditor(selectedField)"
                  @mouseenter="showRibbonTip($el, 'Añadir etiqueta', 'Muestra el campo de título sobre este bloque (cómodo en escritorio y móvil).')"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !px-2 !py-1.5 text-[11px]">
                  <i data-lucide="tag" class="w-3.5 h-3.5"></i>
                  <span>+ Etiqueta</span>
                </button>

                <button type="button"
                  x-show="selectedField?.type !== 'image' && !['heading', 'divider', 'spacer', 'columns', 'toggle', 'card', 'tabs'].includes(selectedField?.type)"
                  data-toggle-block-lock="true"
                  @click="$store.characters.toggleStudioFieldLocked(selectedField)"
                  @mouseenter="showRibbonTip($el, $store.characters.isStudioFieldLocked(selectedField) ? 'Bloque protegido' : 'Proteger bloque', 'Fija el contenido en modo solo lectura dentro de la ficha y al exportarla.')"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !p-2"
                  :class="$store.characters.isStudioFieldLocked(selectedField) ? '!text-amber-300' : ''">
                  <i data-lucide="lock" class="w-4 h-4"></i>
                </button>

                <button type="button"
                  x-show="$store.characters.supportsCharLinksAttachment(selectedField)"
                  data-toggle-charlinks-btn="true"
                  @click="$store.characters.enableFieldCharLinks(selectedField, !selectedField.enableCharLinks)"
                  @mouseenter="showRibbonTip($el, 'Vínculos @Ficha', 'Permite mencionar y enlazar otros personajes escribiendo @ dentro de este campo.')"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !px-2 !py-1.5 font-mono font-bold text-xs"
                  :class="selectedField?.enableCharLinks ? 'is-active' : ''">@</button>

                <button type="button"
                  @click="duplicateSelectedBlock()"
                  @mouseenter="showRibbonTip($el, 'Duplicar bloque', 'Crea una copia exacta debajo de este bloque.')"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !p-2">
                  <i data-lucide="copy" class="w-4 h-4"></i>
                </button>

                <button type="button"
                  @click="hideRibbonTip(); removeSelectedBlock()"
                  @mouseenter="showRibbonTip($el, 'Eliminar bloque', 'Quita este bloque de la sección (puedes deshacer con Ctrl+Z).')"
                  @mouseleave="hideRibbonTip()"
                  class="studio-ribbon-btn !p-2 hover:!text-rose-400">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
              <span class="studio-ribbon-group-caption">Bloque</span>
            </div>

            <!-- Pista discreta cuando ningún bloque está seleccionado -->
            <div x-show="!selectedField" class="flex items-center pl-2 text-xs opacity-65" style="color: var(--wiki-text-muted);">
              Haz clic en cualquier bloque del lienzo para editar su tamaño de letra, interlineado, alineación, encuadre o ancho.
            </div>

          </div>

          <!-- PESTAÑA 2: CAMPOS Y DATOS (ÍCONOS COMPACTOS + SCREENTIP PROPIO) -->
          <div x-show="ribbonTab === 'fields'" x-cloak class="studio-ribbon-tiles-row">
            <template x-for="blk in $store.characters.getStudioFieldBlocks()" :key="blk.id">
              ${tileHtml}
            </template>
          </div>

          <!-- PESTAÑA 3: ESTRUCTURA Y TEXTO (ÍCONOS COMPACTOS + SCREENTIP PROPIO) -->
          <div x-show="ribbonTab === 'layout'" x-cloak class="studio-ribbon-tiles-row">
            <template x-for="blk in $store.characters.getStudioLayoutBlocks(isTargetingColumn, isTargetingColumnsCapableContainer)" :key="blk.id">
              ${tileHtml}
            </template>
          </div>

          <!-- PESTAÑA 4: MULTIMEDIA Y ENLACES (ÍCONOS COMPACTOS + SCREENTIP PROPIO) -->
          <div x-show="ribbonTab === 'media'" x-cloak class="studio-ribbon-tiles-row">
            <template x-for="blk in $store.characters.getStudioMediaBlocks()" :key="blk.id">
              ${tileHtml}
            </template>
          </div>

          <!-- PESTAÑA 5: RPG / AVANZADOS (ÍCONOS COMPACTOS + SCREENTIP PROPIO) -->
          <div x-show="ribbonTab === 'rpg'" x-cloak class="studio-ribbon-tiles-row">
            <template x-for="blk in $store.characters.getStudioRpgBlocks()" :key="blk.id">
              ${tileHtml}
            </template>
          </div>

        </div>

        <!-- SCREENTIP FLOTANTE PROPIO DE LA APP (ESTILO WORD, NUNCA RECORTADO) -->
        <div id="studio-ribbon-tooltip"
          data-studio-ribbon-tooltip="true"
          x-show="ribbonTip.open" x-cloak
          class="studio-ribbon-screentip pointer-events-none"
          :style="{ left: ribbonTip.x + 'px', top: ribbonTip.y + 'px' }">
          <div class="studio-ribbon-screentip-title" x-text="ribbonTip.title"></div>
          <div x-show="ribbonTip.desc" class="studio-ribbon-screentip-desc" x-text="ribbonTip.desc"></div>
          <div x-show="ribbonTip.hint" class="studio-ribbon-screentip-hint" x-text="ribbonTip.hint"></div>
        </div>
      </nav>
  `;
}
