/**
 * @file src/ui/views/settings/settingsEmojis.ts
 * Gestor editorial plano de Emojis Personalizados: sin cajas ni marcos innecesarios,
 * alineado con la estética limpia de la barra superior.
 */

export function renderSettingsEmojis(): string {
  return `<!-- SUB-PESTAÑA 4: EMOJIS PERSONALIZADOS (ESTILO PLANO SIN CAJAS) -->
<div data-allow-file-drop="true"
  x-data="{
    creatorOpen: false,
    openEmojiMenu: false,
    activeFormTab: 'single',
    isPageDragOver: false,
    isDropZoneOver: false,
    batchCatInput: 'General',
    renamingCat: false,
    renameCatInput: '',
    sandboxOpen: false,
    sandboxText: ''
  }"
  @paste.window="if ($store.app.activeView === 'settings' && $store.settings.activeSubTab === 'emojis') { $store.customEmojis.handlePasteImage($event).then(res => { if (res === 'single') { creatorOpen = true; activeFormTab = 'single'; } }); }"
  @dragover.prevent="if ($event.dataTransfer?.types?.includes('Files')) isPageDragOver = true"
  @dragleave.prevent="if (!$event.currentTarget.contains($event.relatedTarget)) isPageDragOver = false"
  @drop.prevent="(() => {
    isPageDragOver = false;
    const files = Array.from($event.dataTransfer?.files || []).filter(f => f.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|apng)$/i.test(f.name));
    if (files.length === 1) {
      creatorOpen = true;
      activeFormTab = 'single';
      $store.customEmojis.handleFileUpload({ target: { files: [files[0]], value: '' } });
    } else if (files.length > 1) {
      $store.customEmojis.handleBatchUpload(files, batchCatInput || 'General');
    }
  })()"
  class="space-y-4 relative">

  <!-- Overlay visual de arrastrar y soltar en toda la pestaña -->
  <div x-show="isPageDragOver" x-cloak
    class="fixed inset-0 z-50 flex items-center justify-center p-6 pointer-events-none"
    style="background: color-mix(in srgb, var(--wiki-bg-outer) 80%, transparent); backdrop-filter: blur(4px);">
    <div class="px-8 py-6 border-2 border-dashed text-center space-y-2 max-w-md"
      style="background: var(--wiki-bg-elevated); border-color: var(--wiki-accent);">
      <i data-lucide="upload-cloud" class="w-8 h-8 mx-auto" style="color: var(--wiki-accent);"></i>
      <p class="text-sm font-semibold m-0" style="color: var(--wiki-text-main);">Suelta tus imágenes para añadirlas</p>
      <p class="text-xs m-0" style="color: var(--wiki-text-muted);">1 imagen abre el editor; varias se importan en lote automáticamente.</p>
    </div>
  </div>

  <!-- CABECERA + ACCIONES PLANAS EN LÍNEA -->
  <div class="wiki-settings-pane-head flex flex-wrap items-end justify-between gap-3 pb-3 border-b"
    style="border-color: var(--wiki-border);">
    <div class="min-w-0">
      <h2 class="wiki-settings-pane-title">Emojis Personalizados</h2>
      <p class="wiki-settings-pane-desc">Iconos propios (PNG, GIF, WebP animado, SVG) para insertar con <code class="font-mono">:codigo:</code> en cualquier ficha.</p>
    </div>

    <!-- Inputs ocultos -->
    <input type="file" id="import-emojis-json-input" accept=".json" class="hidden"
      @change="$store.customEmojis.importJsonFile($event)">
    <input type="file" id="batch-emoji-uploader" multiple
      accept="image/png,image/gif,image/webp,image/jpeg,image/svg+xml,image/apng,.gif,.png,.webp,.jpg,.jpeg,.svg,.apng"
      class="hidden" @change="$store.customEmojis.handleBatchUpload($event, batchCatInput || 'General')">

    <!-- Acciones principales sin marcos ni cajas -->
    <div class="flex flex-wrap items-center gap-1.5">
      <button type="button"
        @click="if (creatorOpen || $store.customEmojis.editingEmojiId) { creatorOpen = false; $store.customEmojis.resetForm(); } else { activeFormTab = 'single'; creatorOpen = true; }"
        class="wiki-flat-btn is-primary">
        <i data-lucide="plus" class="w-3.5 h-3.5"></i>
        <span x-text="(creatorOpen || $store.customEmojis.editingEmojiId) ? 'Cerrar editor' : 'Añadir emoji'"></span>
      </button>

      <span class="wiki-flat-divider"></span>

      <button type="button" @click="$store.steamEmojis.open('packs')"
        class="wiki-flat-btn" title="Explorar emoticonos oficiales de juegos de Steam">
        <i data-lucide="gamepad-2" class="w-3.5 h-3.5"></i>
        <span>Catálogo Steam</span>
      </button>

      <span class="wiki-flat-divider"></span>

      <div class="relative" @click.outside="openEmojiMenu = false">
        <button type="button" @click="openEmojiMenu = !openEmojiMenu"
          class="wiki-flat-btn !px-1.5" :class="{ 'is-active': openEmojiMenu }" title="Más opciones">
          <i data-lucide="more-horizontal" class="w-4 h-4"></i>
        </button>

        <div x-show="openEmojiMenu" x-cloak
          class="absolute right-0 top-full mt-1.5 w-56 p-1 border shadow-xl z-30 space-y-0.5 text-xs"
          style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border-strong);">
          <button type="button" @click="document.getElementById('batch-emoji-uploader').click(); openEmojiMenu = false"
            class="w-full text-left px-2.5 py-2 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            style="color: var(--wiki-text-main);">
            <i data-lucide="layers" class="w-3.5 h-3.5"></i>
            <span>Subir varios a la vez</span>
          </button>
          <button type="button" @click="document.getElementById('import-emojis-json-input').click(); openEmojiMenu = false"
            class="w-full text-left px-2.5 py-2 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            style="color: var(--wiki-text-main);">
            <i data-lucide="upload" class="w-3.5 h-3.5"></i>
            <span>Importar pack JSON</span>
          </button>
          <button type="button" @click="$store.customEmojis.exportJson(false); openEmojiMenu = false"
            class="w-full text-left px-2.5 py-2 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            style="color: var(--wiki-text-main);">
            <i data-lucide="download" class="w-3.5 h-3.5"></i>
            <span>Exportar colección completa</span>
          </button>
          <button type="button" @click="sandboxOpen = !sandboxOpen; openEmojiMenu = false"
            class="w-full text-left px-2.5 py-2 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            style="color: var(--wiki-text-main);">
            <i data-lucide="text-cursor-input" class="w-3.5 h-3.5"></i>
            <span x-text="sandboxOpen ? 'Ocultar zona de pruebas' : 'Abrir zona de pruebas'"></span>
          </button>
          <button type="button" @click="$store.customEmojis.openPicker(); openEmojiMenu = false"
            class="w-full text-left px-2.5 py-2 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            style="color: var(--wiki-text-main);">
            <i data-lucide="scan" class="w-3.5 h-3.5"></i>
            <span>Abrir selector flotante</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- LÍNEA COMPACTA DE ESTADO Y TAMAÑO (SIN CAJA EXTERIOR) -->
  <div class="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 pb-3 border-b text-xs"
    style="border-color: var(--wiki-border);">
    <!-- Capacidad y memoria en línea -->
    <div class="flex flex-wrap items-center gap-3">
      <div class="flex items-center gap-2.5">
        <span class="font-mono text-[11px]" style="color: var(--wiki-text-main);">
          <strong x-text="$store.customEmojis.totalCount"></strong>
          <span style="color: var(--wiki-text-muted);" x-text="'/ ' + $store.customEmojis.maxCapacity"></span>
        </span>
        <div class="w-24 h-1 overflow-hidden" style="background: var(--wiki-border);">
          <div class="h-full transition-all duration-300"
            :style="'width:' + $store.customEmojis.capacityPercentage + '%; background:' + $store.customEmojis.memoryHealth.color + ';'"></div>
        </div>
        <span class="font-mono text-[11px]" style="color: var(--wiki-text-muted);" x-text="$store.customEmojis.estimatedMemoryFormatted"></span>
      </div>

      <span class="hidden lg:inline-block wiki-flat-divider"></span>

      <span class="hidden lg:inline-flex items-center gap-1.5 text-[11px]" style="color: var(--wiki-text-muted);">
        <i data-lucide="clipboard" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);"></i>
        <span>Arrastra archivos aquí o pega desde el portapapeles</span>
      </span>
    </div>

    <!-- Tamaño inline sin caja contenedora -->
    <div class="flex items-center gap-1 shrink-0">
      <span class="text-[11px] mr-1" style="color: var(--wiki-text-muted);">Tamaño:</span>
      <button type="button" @click="$store.customEmojis.setDisplaySize('compact')"
        :class="{ 'is-active': $store.customEmojis.displaySize === 'compact' }"
        class="wiki-flat-tab !py-1 !px-2 text-[11px]">Compacto</button>
      <button type="button" @click="$store.customEmojis.setDisplaySize('normal')"
        :class="{ 'is-active': $store.customEmojis.displaySize === 'normal' }"
        class="wiki-flat-tab !py-1 !px-2 text-[11px]">Normal</button>
      <button type="button" @click="$store.customEmojis.setDisplaySize('large')"
        :class="{ 'is-active': $store.customEmojis.displaySize === 'large' }"
        class="wiki-flat-tab !py-1 !px-2 text-[11px]">Grande</button>
    </div>
  </div>

  <!-- BARRA DE PROGRESO DE LOTE -->
  <div x-show="$store.customEmojis.isBatchProcessing" x-cloak class="space-y-1.5 py-2 border-b"
    style="border-color: var(--wiki-accent);">
    <div class="flex items-center justify-between text-xs font-mono">
      <span style="color: var(--wiki-accent);">Procesando lote de emojis...</span>
      <span style="color: var(--wiki-text-main);"
        x-text="$store.customEmojis.batchProgress.current + ' / ' + $store.customEmojis.batchProgress.total"></span>
    </div>
    <div class="h-1 w-full overflow-hidden" style="background: var(--wiki-border);">
      <div class="h-full transition-all duration-150"
        :style="'background: var(--wiki-accent); width:' + ($store.customEmojis.batchProgress.total ? Math.round(($store.customEmojis.batchProgress.current / $store.customEmojis.batchProgress.total) * 100) : 0) + '%;'"></div>
    </div>
  </div>

  <!-- CREADOR / EDITOR COLAPSABLE (PLANO CON SOLO SEPARADORES) -->
  <div id="emoji-editor-form-card"
    x-show="creatorOpen || !!$store.customEmojis.editingEmojiId"
    x-cloak
    class="py-4 px-1 border-b space-y-4"
    style="border-color: var(--wiki-border-strong);">

    <div class="flex items-center justify-between gap-2 border-b" style="border-color: var(--wiki-border);">
      <div class="flex items-center gap-2">
        <button type="button" @click="activeFormTab = 'single'"
          :class="{ 'is-active': activeFormTab === 'single' }"
          class="wiki-flat-tab">Uno solo</button>
        <button type="button" @click="activeFormTab = 'batch'"
          :class="{ 'is-active': activeFormTab === 'batch' }"
          class="wiki-flat-tab">Subir varios</button>
      </div>

      <button type="button"
        @click="creatorOpen = false; if ($store.customEmojis.editingEmojiId) $store.customEmojis.resetForm()"
        class="wiki-flat-btn !p-1" title="Cerrar">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>

    <!-- MODO INDIVIDUAL -->
    <div x-show="activeFormTab === 'single'" class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center gap-4">
        <!-- Preview transparente -->
        <div class="w-16 h-16 shrink-0 flex items-center justify-center border border-dashed p-1.5 relative bg-transparent"
          style="border-color: var(--wiki-border-strong);">
          <template x-if="$store.customEmojis.formPreview">
            <img :src="$store.customEmojis.formPreview" alt="Vista previa"
              @error="$store.customEmojis.handlePreviewError()"
              class="max-w-full max-h-full object-contain select-none" />
          </template>
          <template x-if="!$store.customEmojis.formPreview">
            <i data-lucide="image-plus" class="w-5 h-5 opacity-40"></i>
          </template>
          <template x-if="$store.customEmojis.formPreview && ($store.customEmojis.formIsAnimated || $store.customEmojis.isAnimated($store.customEmojis.formPreview))">
            <span class="absolute -bottom-1.5 -right-1.5 px-1 py-0.5 text-[8px] font-mono font-bold uppercase"
              style="background: var(--wiki-accent); color: #0B0F19;">ANIM</span>
          </template>
        </div>

        <div class="flex-1 space-y-1.5 min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <input type="file" id="emoji-file-uploader"
              accept="image/png,image/gif,image/webp,image/jpeg,image/svg+xml,image/apng,.gif,.png,.webp,.jpg,.jpeg,.svg,.apng"
              class="hidden" @change="$store.customEmojis.handleFileUpload($event)">

            <button type="button" @click="document.getElementById('emoji-file-uploader').click()" class="wiki-flat-btn is-primary !px-0">
              <i data-lucide="upload" class="w-3.5 h-3.5"></i>
              <span x-text="$store.customEmojis.isProcessingFile ? 'Procesando...' : ($store.customEmojis.formPreview ? 'Cambiar imagen' : 'Elegir imagen')"></span>
            </button>
            <template x-if="$store.customEmojis.formPreview">
              <span class="wiki-flat-divider"></span>
            </template>
            <template x-if="$store.customEmojis.formPreview">
              <button type="button" @click="$store.customEmojis.openCropperForCurrentEmoji()" class="wiki-flat-btn">
                <i data-lucide="crop" class="w-3.5 h-3.5"></i>
                <span>Recortar 1:1</span>
              </button>
            </template>
          </div>
          <p class="text-[11px] m-0" style="color: var(--wiki-text-muted);">PNG, GIF, WebP animado o SVG (máx. 2 MB). También puedes pegar una imagen copiada.</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="space-y-1">
          <label class="text-[11px] uppercase tracking-wider font-mono block" style="color: var(--wiki-text-muted);">Código</label>
          <input type="text" x-model="$store.customEmojis.formShortcode"
            @input="$store.customEmojis.formShortcode = $store.customEmojis.sanitizeShortcode($event.target.value)"
            class="wiki-flat-input w-full font-mono" placeholder="ej: fuego_azul" maxlength="32" />
        </div>
        <div class="space-y-1">
          <label class="text-[11px] uppercase tracking-wider font-mono block" style="color: var(--wiki-text-muted);">Nombre</label>
          <input type="text" x-model="$store.customEmojis.formName"
            class="wiki-flat-input w-full" placeholder="Descripción corta" maxlength="40" />
        </div>
        <div class="space-y-1">
          <label class="text-[11px] uppercase tracking-wider font-mono block" style="color: var(--wiki-text-muted);">Categoría</label>
          <input type="text" x-model="$store.customEmojis.formCategory" list="emoji-category-datalist"
            class="wiki-flat-input w-full" placeholder="General" maxlength="24" />
          <datalist id="emoji-category-datalist">
            <option value="General"></option>
            <option value="Reacciones"></option>
            <option value="Combate"></option>
            <option value="Objetos"></option>
            <option value="Personaje"></option>
            <option value="Cyberpunk"></option>
            <option value="Gaming"></option>
            <option value="Social"></option>
          </datalist>
        </div>
      </div>

      <!-- Vista previa en texto real -->
      <template x-if="$store.customEmojis.formPreview">
        <div class="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-1.5 flex-wrap" style="color: var(--wiki-text-main);">
            <span class="text-[11px] font-mono uppercase tracking-wider mr-1" style="color: var(--wiki-text-muted);">En texto:</span>
            <span>«El personaje invoca</span>
            <img :src="$store.customEmojis.formPreview" alt="Preview inline" class="custom-inline-emoji" />
            <span>antes de actuar.»</span>
          </div>
          <code class="text-[11px] font-mono" style="color: var(--wiki-accent);"
            x-text="':' + ($store.customEmojis.formShortcode || 'codigo') + ':'"></code>
        </div>
      </template>

      <div class="flex items-center justify-end gap-3 pt-1">
        <template x-if="$store.customEmojis.editingEmojiId">
          <button type="button" @click="$store.customEmojis.resetForm(); creatorOpen = false;" class="wiki-flat-btn">Cancelar edición</button>
        </template>
        <button type="button" @click="if ($store.customEmojis.saveCurrentEmoji()) { creatorOpen = false; }"
          class="wiki-flat-btn is-primary">
          <i data-lucide="check" class="w-3.5 h-3.5"></i>
          <span x-text="$store.customEmojis.editingEmojiId ? 'Guardar cambios' : 'Guardar emoji'"></span>
        </button>
      </div>
    </div>

    <!-- MODO POR LOTE -->
    <div x-show="activeFormTab === 'batch'" x-cloak class="space-y-3">
      <div class="flex flex-wrap items-center gap-3">
        <label class="text-[11px] uppercase tracking-wider font-mono shrink-0" style="color: var(--wiki-text-muted);">Categoría destino:</label>
        <input type="text" x-model="batchCatInput" list="emoji-category-datalist"
          class="wiki-flat-input w-48" placeholder="General" maxlength="24" />
      </div>

      <div class="border border-dashed py-6 px-4 text-center cursor-pointer space-y-1.5 transition-colors bg-transparent"
        :style="isDropZoneOver ? 'border-color: var(--wiki-accent); background: var(--wiki-accent-dim);' : 'border-color: var(--wiki-border-strong);'"
        @dragover.prevent="isDropZoneOver = true"
        @dragleave.prevent="isDropZoneOver = false"
        @drop.prevent.stop="isDropZoneOver = false; isPageDragOver = false; $store.customEmojis.handleBatchUpload($event.dataTransfer.files, batchCatInput)"
        @click="document.getElementById('batch-emoji-uploader').click()">
        <i data-lucide="upload-cloud" class="w-6 h-6 mx-auto" style="color: var(--wiki-accent);"></i>
        <p class="text-xs font-semibold m-0">Arrastra varias imágenes aquí o haz clic para seleccionar</p>
        <p class="text-[11px] m-0" style="color: var(--wiki-text-muted);">Cada archivo usará su nombre como <code class="font-mono">:codigo:</code> preservando animaciones GIF/WebP.</p>
      </div>
    </div>
  </div>

  <!-- ZONA DE PRUEBAS EN VIVO (SANDBOX OPCIONAL) -->
  <div x-show="sandboxOpen" x-cloak class="py-3 border-b space-y-2.5"
    style="border-color: var(--wiki-border-strong);">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 text-xs font-semibold" style="color: var(--wiki-text-main);">
        <i data-lucide="text-cursor-input" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
        <span>Zona de pruebas en vivo</span>
        <span class="text-[11px] font-normal" style="color: var(--wiki-text-muted);">Escribe <code class="font-mono">:</code> para probar el autocompletado.</span>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" @click="$store.customEmojis.openPicker($refs.emojiSandboxTextarea)" class="wiki-flat-btn is-primary !py-0.5">
          <i data-lucide="smile" class="w-3.5 h-3.5"></i>
          <span>Insertar</span>
        </button>
        <button type="button" @click="sandboxOpen = false" class="wiki-flat-btn !p-1" title="Cerrar">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>
    <textarea x-ref="emojiSandboxTextarea" x-model="sandboxText" rows="2"
      class="souls-textarea text-xs"
      placeholder="Escribe aquí por ejemplo :hola: o abre el selector para ver cómo lucen tus emojis..."></textarea>
    <div x-show="sandboxText.trim().length > 0"
      class="pt-1 text-xs leading-relaxed"
      style="color: var(--wiki-text-main);"
      x-html="$store.app.formatRichText(sandboxText)"></div>
  </div>

  <!-- GALERÍA PRINCIPAL -->
  <section class="space-y-3">
    <!-- Barra de herramientas plana: buscador, tipo, orden y selección (CERO cajas) -->
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <!-- Buscador minimalista con solo línea inferior -->
      <div class="relative flex-1 min-w-[200px]">
        <i data-lucide="search" class="w-3.5 h-3.5 absolute left-1 top-1/2 -translate-y-1/2 pointer-events-none"
          style="color: var(--wiki-text-dim);"></i>
        <input type="text" x-model="$store.customEmojis.query"
          class="wiki-flat-input w-full !pl-6 !pr-6"
          placeholder="Buscar por :codigo:, nombre o categoría..." />
        <button type="button" x-show="$store.customEmojis.query" @click="$store.customEmojis.query = ''"
          class="absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer" style="color: var(--wiki-text-muted);">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>

      <!-- Controles planos alineados -->
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" @click="$store.customEmojis.typeFilter = 'all'"
          :class="{ 'is-active': $store.customEmojis.typeFilter === 'all' }"
          class="wiki-flat-tab">Todos</button>
        <button type="button" @click="$store.customEmojis.typeFilter = 'animated'"
          :class="{ 'is-active': $store.customEmojis.typeFilter === 'animated' }"
          class="wiki-flat-tab">
          <i data-lucide="film" class="w-3 h-3"></i>
          <span>Animados</span>
        </button>
        <button type="button" @click="$store.customEmojis.typeFilter = 'static'"
          :class="{ 'is-active': $store.customEmojis.typeFilter === 'static' }"
          class="wiki-flat-tab">Estáticos</button>

        <span class="wiki-flat-divider mx-1"></span>

        <select x-model="$store.customEmojis.sortBy" class="wiki-flat-select text-xs" title="Ordenar emojis">
          <option value="newest">Más recientes</option>
          <option value="usage">Más usados</option>
          <option value="code">Código (A–Z)</option>
          <option value="name">Nombre (A–Z)</option>
        </select>

        <span class="wiki-flat-divider mx-1"></span>

        <button type="button" @click="$store.customEmojis.toggleBatchMode()"
          class="wiki-flat-btn"
          :class="{ 'is-active': $store.customEmojis.isBatchSelectMode }">
          <span x-show="$store.customEmojis.isBatchSelectMode" class="inline-flex"><i data-lucide="check-square" class="w-3.5 h-3.5"></i></span>
          <span x-show="!$store.customEmojis.isBatchSelectMode" class="inline-flex"><i data-lucide="square" class="w-3.5 h-3.5"></i></span>
          <span x-text="$store.customEmojis.isBatchSelectMode ? 'Terminar' : 'Seleccionar'"></span>
        </button>
      </div>
    </div>

    <!-- Barra de selección múltiple (línea limpia sin cajas) -->
    <div x-show="$store.customEmojis.isBatchSelectMode" x-cloak
      class="py-2 border-y flex flex-wrap items-center justify-between gap-2 text-xs"
      style="border-color: var(--wiki-accent); background: color-mix(in srgb, var(--wiki-accent-dim) 45%, transparent);">
      <div class="flex items-center gap-2 pl-2">
        <strong class="font-mono" style="color: var(--wiki-accent);" x-text="\`\${$store.customEmojis.selectedEmojiIds.length} seleccionados\`"></strong>
        <span class="wiki-flat-divider"></span>
        <button type="button" @click="$store.customEmojis.selectAllFiltered()" class="wiki-flat-btn !py-0.5">Todos</button>
        <button type="button" @click="$store.customEmojis.clearSelection()" class="wiki-flat-btn !py-0.5">Ninguno</button>
      </div>
      <div class="flex flex-wrap items-center gap-2 pr-1" x-data="{ moveCategoryInput: '' }">
        <input type="text" x-model="moveCategoryInput" list="emoji-category-datalist"
          placeholder="Mover a categoría..." class="wiki-flat-input text-xs w-36 !py-0.5" />
        <button type="button"
          @click="$store.customEmojis.moveSelectedToCategory(moveCategoryInput); moveCategoryInput = '';"
          :disabled="$store.customEmojis.selectedEmojiIds.length === 0"
          class="wiki-flat-btn !py-0.5">Mover</button>
        <span class="wiki-flat-divider"></span>
        <button type="button"
          @click="$store.customEmojis.exportJson(true)"
          :disabled="$store.customEmojis.selectedEmojiIds.length === 0"
          class="wiki-flat-btn !py-0.5" title="Exportar solo los seleccionados como pack JSON">
          <i data-lucide="download" class="w-3.5 h-3.5"></i>
          <span class="hidden sm:inline">Exportar</span>
        </button>
        <button type="button"
          @click="$store.customEmojis.deleteSelectedEmojis()"
          :disabled="$store.customEmojis.selectedEmojiIds.length === 0"
          class="wiki-flat-btn is-danger !py-0.5" title="Eliminar seleccionados">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>

    <!-- Pestañas de categorías estilo barra superior (sobre una sola línea inferior) -->
    <div class="flex flex-wrap items-center justify-between gap-2 border-b" style="border-color: var(--wiki-border);">
      <div class="flex items-center gap-1 overflow-x-auto -mb-px">
        <button type="button" @click="$store.customEmojis.selectedCategory = 'all'; renamingCat = false;"
          class="wiki-flat-tab"
          :class="{ 'is-active': $store.customEmojis.selectedCategory === 'all' }">
          <span>Todos</span>
          <span class="opacity-60 font-mono text-[10px]" x-text="$store.customEmojis.list.length"></span>
        </button>

        <template x-if="$store.customEmojis.favoriteEmojis.length > 0">
          <button type="button" @click="$store.customEmojis.selectedCategory = 'favorites'; renamingCat = false;"
            class="wiki-flat-tab"
            :class="{ 'is-active': $store.customEmojis.selectedCategory === 'favorites' }">
            <i data-lucide="star" class="w-3 h-3"></i>
            <span>Favoritos</span>
            <span class="opacity-60 font-mono text-[10px]" x-text="$store.customEmojis.favoriteEmojis.length"></span>
          </button>
        </template>

        <template x-for="cat in $store.customEmojis.categories" :key="'cat-' + cat">
          <button type="button" @click="$store.customEmojis.selectedCategory = cat; renamingCat = false;"
            class="wiki-flat-tab"
            :class="{ 'is-active': $store.customEmojis.selectedCategory === cat }">
            <span x-text="cat"></span>
            <span class="opacity-60 font-mono text-[10px]" x-text="$store.customEmojis.getCategoryCount(cat)"></span>
          </button>
        </template>
      </div>

      <!-- Acciones sobre la categoría seleccionada (planas) -->
      <template x-if="$store.customEmojis.selectedCategory !== 'all' && $store.customEmojis.selectedCategory !== 'favorites'">
        <div class="flex items-center gap-1.5 pb-1 shrink-0">
          <template x-if="!renamingCat">
            <div class="flex items-center gap-1.5">
              <button type="button"
                @click="renameCatInput = $store.customEmojis.selectedCategory; renamingCat = true;"
                class="wiki-flat-btn !py-0.5 text-[11px]" title="Renombrar o fusionar esta categoría">
                <i data-lucide="pencil" class="w-3 h-3"></i>
                <span>Renombrar</span>
              </button>
              <span class="wiki-flat-divider"></span>
              <button type="button"
                @click="$store.customEmojis.exportJson(false, $store.customEmojis.selectedCategory)"
                class="wiki-flat-btn !py-0.5 text-[11px]" title="Exportar solo esta categoría como JSON">
                <i data-lucide="download" class="w-3 h-3"></i>
                <span>Exportar</span>
              </button>
            </div>
          </template>
          <template x-if="renamingCat">
            <div class="flex items-center gap-1">
              <input type="text" x-model="renameCatInput" maxlength="24"
                @keydown.enter.prevent="$store.customEmojis.renameCategory($store.customEmojis.selectedCategory, renameCatInput); renamingCat = false;"
                class="wiki-flat-input text-xs w-32 !py-0.5" placeholder="Nuevo nombre" />
              <button type="button"
                @click="$store.customEmojis.renameCategory($store.customEmojis.selectedCategory, renameCatInput); renamingCat = false;"
                class="wiki-flat-btn is-primary !p-1" title="Confirmar">
                <i data-lucide="check" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="renamingCat = false" class="wiki-flat-btn !p-1" title="Cancelar">
                <i data-lucide="x" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </template>
        </div>
      </template>
    </div>

    <!-- Vacío -->
    <template x-if="$store.customEmojis.list.length === 0">
      <div class="py-12 px-4 text-center space-y-2.5">
        <i data-lucide="smile" class="w-8 h-8 mx-auto opacity-50" style="color: var(--wiki-accent);"></i>
        <p class="text-sm font-semibold m-0">Todavía no has añadido emojis</p>
        <p class="text-xs m-0 max-w-md mx-auto" style="color: var(--wiki-text-muted);">
          Arrastra imágenes aquí, pega desde el portapapeles, pulsa «Añadir emoji» o explora el catálogo de Steam.
        </p>
      </div>
    </template>

    <!-- Sin resultados -->
    <template x-if="$store.customEmojis.list.length > 0 && $store.customEmojis.filteredList.length === 0">
      <div class="py-8 text-center space-y-2">
        <p class="text-xs m-0" style="color: var(--wiki-text-muted);">No hay emojis que coincidan con los filtros actuales.</p>
        <button type="button" @click="$store.customEmojis.query = ''; $store.customEmojis.selectedCategory = 'all'; $store.customEmojis.typeFilter = 'all';"
          class="wiki-flat-btn is-primary">Limpiar filtros</button>
      </div>
    </template>

    <!-- Cuadrícula aireada sin marcos pesados por defecto -->
    <template x-if="$store.customEmojis.filteredList.length > 0">
      <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2 max-h-[540px] overflow-y-auto pr-1 pt-1">
        <template x-for="emoji in $store.customEmojis.filteredList" :key="emoji.id">
          <div class="wiki-emoji-tile p-2.5 flex flex-col items-center justify-between gap-2 relative group cursor-default"
            :class="{
              'is-selected': ($store.customEmojis.isBatchSelectMode && $store.customEmojis.isEmojiSelected(emoji.id)) || $store.customEmojis.editingEmojiId === emoji.id,
              'cursor-pointer': $store.customEmojis.isBatchSelectMode
            }"
            @click="$store.customEmojis.isBatchSelectMode && $store.customEmojis.toggleSelectEmoji(emoji.id)">

            <!-- Checkbox de selección múltiple -->
            <template x-if="$store.customEmojis.isBatchSelectMode">
              <div class="absolute top-1.5 left-1.5 z-10" @click.stop>
                <input type="checkbox" :checked="$store.customEmojis.isEmojiSelected(emoji.id)"
                  @change="$store.customEmojis.toggleSelectEmoji(emoji.id)" class="cursor-pointer">
              </div>
            </template>

            <!-- Etiqueta discreta GIF -->
            <template x-if="!$store.customEmojis.isBatchSelectMode && $store.customEmojis.isAnimated(emoji)">
              <span class="absolute top-1.5 left-1.5 text-[8px] font-mono font-bold uppercase tracking-wider leading-none"
                style="color: var(--wiki-accent);">
                GIF
              </span>
            </template>

            <!-- Botón Favorito -->
            <button type="button" @click.stop="$store.customEmojis.toggleFavorite(emoji.id)"
              class="absolute top-1.5 right-1.5 p-0.5 cursor-pointer transition-opacity"
              :class="$store.customEmojis.isFavorite(emoji.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'"
              :style="$store.customEmojis.isFavorite(emoji.id) ? 'color: var(--wiki-accent);' : 'color: var(--wiki-text-muted);'"
              title="Favorito">
              <svg class="w-3.5 h-3.5" :class="$store.customEmojis.isFavorite(emoji.id) ? 'fill-current' : 'fill-none'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </button>

            <!-- Miniatura transparente limpia -->
            <div class="w-12 h-12 mt-1 flex items-center justify-center bg-transparent">
              <img :src="emoji.url" :alt="':' + emoji.shortcode + ':'"
                class="max-w-full max-h-full object-contain select-none pointer-events-none transition-transform duration-150 group-hover:scale-110"
                @error="$event.target.style.display='none'" />
            </div>

            <div class="w-full text-center min-w-0 space-y-0.5">
              <div class="font-mono text-xs truncate font-semibold" style="color: var(--wiki-accent);"
                x-text="':' + emoji.shortcode + ':'" :title="':' + emoji.shortcode + ':'"></div>
              <div class="text-[10px] truncate" style="color: var(--wiki-text-muted);"
                x-text="emoji.category || 'General'"></div>
            </div>

            <!-- Acciones planas reveladas suavemente en hover -->
            <div class="w-full flex items-center justify-center gap-1 pt-1 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" @click.stop>
              <button type="button" @click="$store.customEmojis.copyShortcode(emoji)" class="wiki-flat-btn !p-1" title="Copiar :codigo:">
                <i data-lucide="copy" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="$store.customEmojis.duplicateEmoji(emoji)" class="wiki-flat-btn !p-1" title="Duplicar emoji">
                <i data-lucide="copy-plus" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="$store.customEmojis.editEmoji(emoji); creatorOpen = true; activeFormTab = 'single';" class="wiki-flat-btn !p-1" title="Editar">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="$store.customEmojis.deleteEmoji(emoji.id)" class="wiki-flat-btn is-danger !p-1" title="Eliminar">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>
        </template>
      </div>
    </template>
  </section>
</div>
`;
}
