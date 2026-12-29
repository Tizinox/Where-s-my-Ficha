/**
 * @file src/ui/views/settings/settingsEmojis.ts
 * Gestor editorial plano de Emojis Personalizados: sin cajas ni marcos innecesarios,
 * con encuadre real (estáticos y GIFs), auto-recorte de márgenes, vista previa dual tipo Discord,
 * escala por emoji, cola de revisión de lotes, arrastrar a categorías y vista agrupada.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

function renderEmojiTileMarkup(): string {
  return `
    <div class="wiki-emoji-tile p-2.5 flex flex-col items-center justify-between gap-2 relative group cursor-pointer"
      :draggable="!$store.customEmojis.isBatchSelectMode"
      @dragstart="if (!$store.customEmojis.isBatchSelectMode) { $store.customEmojis.draggingEmojiId = emoji.id; $event.dataTransfer.effectAllowed = 'move'; try { $event.dataTransfer.setData('text/plain', emoji.id); } catch {} }"
      @dragend="$store.customEmojis.draggingEmojiId = null; $store.customEmojis.dragOverCategory = '';"
      :class="{
        'is-selected': ($store.customEmojis.isBatchSelectMode && $store.customEmojis.isEmojiSelected(emoji.id)) || $store.customEmojis.editingEmojiId === emoji.id,
        'is-dragging': $store.customEmojis.draggingEmojiId === emoji.id
      }"
      @click="if ($store.customEmojis.isBatchSelectMode) { $store.customEmojis.toggleSelectEmoji(emoji.id); } else { $store.customEmojis.editEmoji(emoji); creatorOpen = true; codeAutoSync = false; urlInputOpen = false; }">

      <!-- Checkbox de selección múltiple -->
      <template x-if="$store.customEmojis.isBatchSelectMode">
        <div class="absolute top-1.5 left-1.5 z-10" @click.stop>
          <input type="checkbox" :checked="$store.customEmojis.isEmojiSelected(emoji.id)"
            @change="$store.customEmojis.toggleSelectEmoji(emoji.id)" class="cursor-pointer">
        </div>
      </template>

      <!-- Etiqueta discreta GIF o Escala personalizada -->
      <template x-if="!$store.customEmojis.isBatchSelectMode && ($store.customEmojis.isAnimated(emoji) || $store.customEmojis.getEmojiScale(emoji) !== 1)">
        <div class="absolute top-1.5 left-1.5 flex items-center gap-1 leading-none">
          <span x-show="$store.customEmojis.isAnimated(emoji)"
            class="text-[8px] font-mono font-bold uppercase tracking-wider"
            style="color: var(--wiki-accent);">GIF</span>
          <span x-show="$store.customEmojis.getEmojiScale(emoji) !== 1"
            class="text-[8px] font-mono tracking-tight"
            style="color: var(--wiki-text-muted);"
            x-text="$store.customEmojis.getEmojiScale(emoji) + '×'"></span>
        </div>
      </template>

      <!-- Botón Favorito -->
      <button type="button" @click.stop="$store.customEmojis.toggleFavorite(emoji.id)"
        class="absolute top-1.5 right-1.5 p-0.5 cursor-pointer transition-opacity"
        :class="$store.customEmojis.isFavorite(emoji.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'"
        :style="$store.customEmojis.isFavorite(emoji.id) ? 'color: var(--wiki-accent);' : 'color: var(--wiki-text-muted);'"
        title="${escapeHtmlAttr(t('settings.emojis.favorite'))}">
        <svg class="w-3.5 h-3.5" :class="$store.customEmojis.isFavorite(emoji.id) ? 'fill-current' : 'fill-none'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      </button>

      <!-- Miniatura transparente limpia (soporta GIF encuadrado CSS) -->
      <div class="w-12 h-12 mt-1 flex items-center justify-center relative overflow-hidden bg-transparent shrink-0">
        <template x-if="$store.customEmojis.getEmojiCropStyle(emoji)">
          <img :src="emoji.url" :alt="':' + emoji.shortcode + ':'"
            :style="$store.customEmojis.getEmojiCropStyle(emoji)"
            class="select-none pointer-events-none block"
            @error="$event.target.style.display='none'" />
        </template>
        <template x-if="!$store.customEmojis.getEmojiCropStyle(emoji)">
          <img :src="emoji.url" :alt="':' + emoji.shortcode + ':'"
            class="max-w-full max-h-full object-contain select-none pointer-events-none transition-transform duration-150 group-hover:scale-110"
            @error="$event.target.style.display='none'" />
        </template>
      </div>

      <div class="w-full text-center min-w-0 space-y-0.5">
        <div class="font-mono text-xs truncate font-semibold" style="color: var(--wiki-accent);"
          x-text="':' + emoji.shortcode + ':'" :title="':' + emoji.shortcode + ':'"></div>
        <div class="text-[10px] truncate" style="color: var(--wiki-text-muted);"
          x-text="emoji.category || 'General'"></div>
      </div>

      <!-- Acciones planas reveladas suavemente en hover -->
      <div class="w-full flex items-center justify-center gap-1 pt-1 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" @click.stop>
        <button type="button" @click="$store.customEmojis.copyShortcode(emoji)" class="wiki-flat-btn !p-1" title="${escapeHtmlAttr(t('settings.emojis.copyCodeTitle'))}">
          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
        </button>
        <button type="button" @click="$store.customEmojis.duplicateEmoji(emoji)" class="wiki-flat-btn !p-1" title="${escapeHtmlAttr(t('settings.emojis.duplicateTitle'))}">
          <i data-lucide="copy-plus" class="w-3.5 h-3.5"></i>
        </button>
        <button type="button" @click="$store.customEmojis.editEmoji(emoji); creatorOpen = true; codeAutoSync = false; urlInputOpen = false;" class="wiki-flat-btn !p-1" title="${escapeHtmlAttr(t('common.edit'))}">
          <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
        </button>
        <button type="button" @click="$store.customEmojis.deleteEmoji(emoji.id)" class="wiki-flat-btn is-danger !p-1" title="${escapeHtmlAttr(t('common.delete'))}">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>
  `;
}

export function renderSettingsEmojis(): string {
  const tileMarkup = renderEmojiTileMarkup();

  return `<!-- SUB-PESTAÑA 4: EMOJIS PERSONALIZADOS (ESTILO PLANO SIN CAJAS) -->
<div data-allow-file-drop="true"
  x-data="{
    creatorOpen: false,
    openEmojiMenu: false,
    codeAutoSync: true,
    urlInputOpen: false,
    isPageDragOver: false,
    isDropZoneOver: false,
    renamingCat: false,
    renameCatInput: '',
    sandboxOpen: false,
    sandboxText: ''
  }"
  @paste.window="if ($store.app.activeView === 'settings' && $store.settings.activeSubTab === 'emojis') { $store.customEmojis.handlePasteImage($event).then(res => { if (res === 'single') { creatorOpen = true; codeAutoSync = !$store.customEmojis.formShortcode; } }); }"
  @dragover.prevent="if ($event.dataTransfer?.types?.includes('Files')) isPageDragOver = true"
  @dragleave.prevent="if (!$event.currentTarget.contains($event.relatedTarget)) isPageDragOver = false"
  @drop.prevent="(() => {
    isPageDragOver = false;
    const files = Array.from($event.dataTransfer?.files || []).filter(f => f.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|apng)$/i.test(f.name));
    if (files.length === 1) {
      creatorOpen = true;
      $store.customEmojis.handleFileUpload({ target: { files: [files[0]], value: '' } }).then(() => { codeAutoSync = !$store.customEmojis.formShortcode; });
    } else if (files.length > 1) {
      $store.customEmojis.stageBatchFiles(files, $store.customEmojis.formCategory || 'General');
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
      <p class="text-sm font-semibold m-0" style="color: var(--wiki-text-main);">${t('settings.emojis.dropTitle')}</p>
      <p class="text-xs m-0" style="color: var(--wiki-text-muted);">${t('settings.emojis.dropDesc')}</p>
    </div>
  </div>

  <!-- CABECERA + ACCIONES PLANAS EN LÍNEA -->
  <div class="wiki-settings-pane-head flex flex-wrap items-end justify-between gap-3 pb-3 border-b"
    style="border-color: var(--wiki-border);">
    <div class="min-w-0">
      <h2 class="wiki-settings-pane-title">${t('settings.emojis.title')}</h2>
      <p class="wiki-settings-pane-desc">${t('settings.emojis.descPrefix')} <code class="font-mono">:codigo:</code> ${t('settings.emojis.descSuffix')}</p>
    </div>

    <!-- Inputs ocultos -->
    <input type="file" id="import-emojis-json-input" accept=".json" class="hidden"
      @change="$store.customEmojis.importJsonFile($event)">

    <!-- Acciones principales sin marcos ni cajas -->
    <div class="flex flex-wrap items-center gap-1.5">
      <button type="button"
        @click="if (creatorOpen || $store.customEmojis.editingEmojiId) { creatorOpen = false; urlInputOpen = false; $store.customEmojis.resetForm(); codeAutoSync = true; } else { $store.customEmojis.resetForm(); codeAutoSync = true; urlInputOpen = false; creatorOpen = true; }"
        class="wiki-flat-btn is-primary">
        <i data-lucide="plus" class="w-3.5 h-3.5"></i>
        <span x-text="(creatorOpen || $store.customEmojis.editingEmojiId) ? $store.i18n.t('settings.emojis.closeEditor') : $store.i18n.t('settings.emojis.addEmoji')"></span>
      </button>

      <span class="wiki-flat-divider"></span>

      <button type="button" @click="$store.steamEmojis.open('packs')"
        class="wiki-flat-btn" title="${escapeHtmlAttr(t('settings.emojis.steamCatalogTitle'))}">
        <i data-lucide="gamepad-2" class="w-3.5 h-3.5"></i>
        <span>${t('settings.emojis.steamCatalog')}</span>
      </button>

      <span class="wiki-flat-divider"></span>

      <div class="relative" @click.outside="openEmojiMenu = false">
        <button type="button" @click="openEmojiMenu = !openEmojiMenu"
          class="wiki-flat-btn !px-1.5" :class="{ 'is-active': openEmojiMenu }" title="${escapeHtmlAttr(t('settings.emojis.moreOptions'))}">
          <i data-lucide="more-horizontal" class="w-4 h-4"></i>
        </button>

        <div x-show="openEmojiMenu" x-cloak
          class="absolute right-0 top-full mt-1.5 w-56 p-1 border shadow-xl z-30 space-y-0.5 text-xs"
          style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border-strong);">
          <button type="button" @click="document.getElementById('import-emojis-json-input').click(); openEmojiMenu = false"
            class="w-full text-left px-2.5 py-2 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            style="color: var(--wiki-text-main);">
            <i data-lucide="upload" class="w-3.5 h-3.5"></i>
            <span>${t('settings.emojis.importPack')}</span>
          </button>
          <button type="button" @click="$store.customEmojis.exportJson(false); openEmojiMenu = false"
            class="w-full text-left px-2.5 py-2 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            style="color: var(--wiki-text-main);">
            <i data-lucide="download" class="w-3.5 h-3.5"></i>
            <span>${t('settings.emojis.exportAll')}</span>
          </button>
          <button type="button" @click="sandboxOpen = !sandboxOpen; openEmojiMenu = false"
            class="w-full text-left px-2.5 py-2 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            style="color: var(--wiki-text-main);">
            <i data-lucide="text-cursor-input" class="w-3.5 h-3.5"></i>
            <span x-text="sandboxOpen ? $store.i18n.t('settings.emojis.hideSandbox') : $store.i18n.t('settings.emojis.openSandbox')"></span>
          </button>
          <button type="button" @click="$store.customEmojis.openPicker(); openEmojiMenu = false"
            class="w-full text-left px-2.5 py-2 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            style="color: var(--wiki-text-main);">
            <i data-lucide="scan" class="w-3.5 h-3.5"></i>
            <span>${t('settings.emojis.openPicker')}</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- LÍNEA COMPACTA DE ESTADO Y TAMAÑO (SIN CAJA EXTERIOR) -->
  <div class="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 pb-3 border-b text-xs"
    style="border-color: var(--wiki-border);">
    <!-- Capacidad y memoria real en línea -->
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
        <span class="font-mono text-[11px]" style="color: var(--wiki-text-muted);"
          title="${escapeHtmlAttr(t('settings.emojis.memoryTitle'))}"
          x-text="$store.customEmojis.estimatedMemoryFormatted"></span>
      </div>

      <span class="hidden lg:inline-block wiki-flat-divider"></span>

      <span class="hidden lg:inline-flex items-center gap-1.5 text-[11px]" style="color: var(--wiki-text-muted);">
        <i data-lucide="clipboard" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);"></i>
        <span>${t('settings.emojis.quickTip')}</span>
      </span>
    </div>

    <!-- Tamaño inline en fichas (calibrado y sincronizado con exportaciones) -->
    <div class="flex items-center gap-1 shrink-0" title="${escapeHtmlAttr(t('settings.emojis.textSizeTitle'))}">
      <span class="text-[11px] mr-1" style="color: var(--wiki-text-muted);">${t('settings.emojis.textSizeLabel')}</span>
      <button type="button" @click="$store.customEmojis.setDisplaySize('compact')"
        :class="{ 'is-active': $store.customEmojis.displaySize === 'compact' }"
        class="wiki-flat-tab !py-1 !px-2 text-[11px]">${t('settings.emojis.sizeCompact')}</button>
      <button type="button" @click="$store.customEmojis.setDisplaySize('normal')"
        :class="{ 'is-active': $store.customEmojis.displaySize === 'normal' }"
        class="wiki-flat-tab !py-1 !px-2 text-[11px]">${t('settings.emojis.sizeNormal')}</button>
      <button type="button" @click="$store.customEmojis.setDisplaySize('large')"
        :class="{ 'is-active': $store.customEmojis.displaySize === 'large' }"
        class="wiki-flat-tab !py-1 !px-2 text-[11px]">${t('settings.emojis.sizeLarge')}</button>
    </div>
  </div>

  <!-- BARRA DE PROGRESO DE LOTE -->
  <div x-show="$store.customEmojis.isBatchProcessing" x-cloak class="space-y-1.5 py-2 border-b"
    style="border-color: var(--wiki-accent);">
    <div class="flex items-center justify-between text-xs font-mono">
      <span style="color: var(--wiki-accent);">${t('settings.emojis.preparingBatch')}</span>
      <span style="color: var(--wiki-text-main);"
        x-text="$store.customEmojis.batchProgress.current + ' / ' + $store.customEmojis.batchProgress.total"></span>
    </div>
    <div class="h-1 w-full overflow-hidden" style="background: var(--wiki-border);">
      <div class="h-full transition-all duration-150"
        :style="'background: var(--wiki-accent); width:' + ($store.customEmojis.batchProgress.total ? Math.round(($store.customEmojis.batchProgress.current / $store.customEmojis.batchProgress.total) * 100) : 0) + '%;'"></div>
    </div>
  </div>

  <!-- COLA DE REVISIÓN PREVIA PARA SUBIDA EN LOTE (PLANA, SIN CAJAS) -->
  <div x-show="$store.customEmojis.batchQueue.length > 0" x-cloak
    class="py-4 px-1 border-b space-y-3"
    style="border-color: var(--wiki-accent);">
    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--wiki-border);">
      <div class="flex items-center gap-2 text-xs font-semibold" style="color: var(--wiki-text-main);">
        <span style="color: var(--wiki-accent);" x-text="$store.i18n.t('settings.emojis.reviewBatch', { count: $store.customEmojis.batchQueue.length })"></span>
        <span class="text-[11px] font-normal" style="color: var(--wiki-text-muted);">${t('settings.emojis.reviewBatchHint')}</span>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" @click="$store.customEmojis.cancelBatchQueue()" class="wiki-flat-btn text-xs">
          ${t('settings.emojis.discard')}
        </button>
        <button type="button" @click="$store.customEmojis.confirmBatchQueue()" class="wiki-flat-btn is-primary text-xs">
          <i data-lucide="check" class="w-3.5 h-3.5"></i>
          <span x-text="$store.i18n.t('settings.emojis.saveBatch', { count: $store.customEmojis.batchQueue.length })"></span>
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div class="space-y-1">
        <label class="text-[11px] uppercase tracking-wider font-mono block" style="color: var(--wiki-text-muted);">${t('settings.emojis.batchCategory')}</label>
        <input type="text" x-model="$store.customEmojis.batchTargetCategory" list="emoji-category-datalist"
          class="wiki-flat-input w-full" placeholder="General" maxlength="24" />
      </div>
      <div class="space-y-1">
        <label class="text-[11px] uppercase tracking-wider font-mono block" style="color: var(--wiki-text-muted);">${t('settings.emojis.batchPrefix')}</label>
        <input type="text" x-model="$store.customEmojis.batchPrefix"
          @input="$store.customEmojis.batchPrefix = $store.customEmojis.sanitizeShortcodeInput($event.target.value)"
          class="wiki-flat-input w-full font-mono" placeholder="${escapeHtmlAttr(t('settings.emojis.batchPrefixPlaceholder'))}" maxlength="16" />
      </div>
    </div>

    <div class="max-h-56 overflow-y-auto divide-y" style="border-color: var(--wiki-border);">
      <template x-for="item in $store.customEmojis.batchQueue" :key="item.tempId">
        <div class="py-2 flex flex-wrap sm:flex-nowrap items-center gap-3 text-xs" style="border-color: var(--wiki-border);">
          <div class="w-8 h-8 shrink-0 flex items-center justify-center relative">
            <img :src="item.preview" :alt="item.shortcode" class="max-w-full max-h-full object-contain select-none" />
            <span x-show="item.isAnimated"
              class="absolute -bottom-1 -right-1 text-[7px] font-mono font-bold uppercase px-0.5"
              style="background: var(--wiki-accent); color: #0B0F19;">GIF</span>
          </div>

          <div class="flex-1 min-w-[140px] flex items-center gap-1.5">
            <span class="font-mono text-[11px] shrink-0" style="color: var(--wiki-text-muted);">:</span>
            <input type="text" x-model="item.shortcode"
              @input="item.shortcode = $store.customEmojis.sanitizeShortcodeInput($event.target.value)"
              class="wiki-flat-input w-full font-mono !py-0.5 text-xs" maxlength="32" />
            <span class="font-mono text-[11px] shrink-0" style="color: var(--wiki-text-muted);">:</span>
          </div>

          <input type="text" x-model="item.name"
            class="wiki-flat-input w-full sm:w-40 !py-0.5 text-xs" placeholder="${escapeHtmlAttr(t('settings.emojis.namePlaceholder'))}" maxlength="40" />

          <span x-show="$store.customEmojis.batchPrefix"
            class="font-mono text-[10px] shrink-0 hidden md:inline"
            style="color: var(--wiki-accent);"
            x-text="':' + $store.customEmojis.getBatchEffectiveShortcode(item) + ':'"></span>

          <button type="button" @click="$store.customEmojis.removeBatchQueueItem(item.tempId)"
            class="wiki-flat-btn is-danger !p-1 shrink-0" title="${escapeHtmlAttr(t('settings.emojis.removeFromBatch'))}">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </template>
    </div>
  </div>

  <!-- CREADOR / EDITOR UNIFICADO (1 IMAGEN = EDITOR · VARIAS = COLA DE LOTE) -->
  <div id="emoji-editor-form-card"
    x-show="creatorOpen || !!$store.customEmojis.editingEmojiId"
    x-cloak
    class="py-4 px-1 border-b space-y-4"
    style="border-color: var(--wiki-border-strong);"
    @dragover.prevent="isDropZoneOver = true"
    @dragleave.prevent="if (!$event.currentTarget.contains($event.relatedTarget)) isDropZoneOver = false"
    @drop.prevent.stop="(() => {
      isDropZoneOver = false;
      isPageDragOver = false;
      const files = Array.from($event.dataTransfer?.files || []).filter(f => f.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|apng)$/i.test(f.name));
      if (files.length === 1) {
        $store.customEmojis.handleFileUpload({ target: { files: [files[0]], value: '' } }).then(() => { codeAutoSync = !$store.customEmojis.formShortcode; });
      } else if (files.length > 1) {
        $store.customEmojis.stageBatchFiles(files, $store.customEmojis.formCategory || 'General');
        if (!$store.customEmojis.editingEmojiId) creatorOpen = false;
      }
    })()">

    <div class="flex items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--wiki-border);">
      <div class="flex items-center gap-2 text-xs font-semibold" style="color: var(--wiki-text-main);">
        <span x-text="$store.customEmojis.editingEmojiId ? $store.i18n.t('settings.emojis.editingEmoji') : $store.i18n.t('settings.emojis.addingEmojis')"></span>
        <span class="text-[11px] font-normal" style="color: var(--wiki-text-muted);"
          x-show="!$store.customEmojis.editingEmojiId">${t('settings.emojis.addingHint')}</span>
      </div>

      <button type="button"
        @click="creatorOpen = false; urlInputOpen = false; codeAutoSync = true; if ($store.customEmojis.editingEmojiId) $store.customEmojis.resetForm()"
        class="wiki-flat-btn !p-1" title="${escapeHtmlAttr(t('common.close'))}">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>

    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center gap-4">
        <!-- Preview principal (soporta GIF encuadrado con recorte real) -->
        <div class="w-16 h-16 shrink-0 flex items-center justify-center border border-dashed relative overflow-hidden bg-transparent transition-colors"
          :class="$store.customEmojis.formCropTransform ? 'p-0' : 'p-1.5'"
          :style="isDropZoneOver ? 'border-color: var(--wiki-accent); background: var(--wiki-accent-dim);' : 'border-color: var(--wiki-border-strong);'">
          <template x-if="$store.customEmojis.formPreview && $store.customEmojis.formCropTransform">
            <img :src="$store.customEmojis.formPreview" alt="${escapeHtmlAttr(t('settings.emojis.previewAlt'))}"
              :style="$store.customEmojis.formCropTransform"
              @error="$store.customEmojis.handlePreviewError()"
              class="select-none block" />
          </template>
          <template x-if="$store.customEmojis.formPreview && !$store.customEmojis.formCropTransform">
            <img :src="$store.customEmojis.formPreview" alt="${escapeHtmlAttr(t('settings.emojis.previewAlt'))}"
              @error="$store.customEmojis.handlePreviewError()"
              class="max-w-full max-h-full object-contain select-none" />
          </template>
          <svg x-show="!$store.customEmojis.formPreview" class="w-5 h-5 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7" />
            <line x1="16" x2="22" y1="5" y2="5" />
            <line x1="19" x2="19" y1="2" y2="8" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
          </svg>
          <span x-show="$store.customEmojis.formPreview && ($store.customEmojis.formIsAnimated || $store.customEmojis.isAnimated($store.customEmojis.formPreview))"
            class="absolute bottom-0 right-0 px-1 py-0.5 text-[7px] font-mono font-bold uppercase leading-none"
            style="background: var(--wiki-accent); color: #0B0F19;">ANIM</span>
        </div>

        <div class="flex-1 space-y-2 min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <input type="file" id="emoji-file-uploader" multiple
              accept="image/png,image/gif,image/webp,image/jpeg,image/svg+xml,image/apng,.gif,.png,.webp,.jpg,.jpeg,.svg,.apng"
              class="hidden"
              @change="$store.customEmojis.handleUnifiedFileUpload($event, $store.customEmojis.formCategory || 'General').then(res => { if (res === 'single') { codeAutoSync = !$store.customEmojis.formShortcode; } else if (res === 'batch' && !$store.customEmojis.editingEmojiId) { creatorOpen = false; } })">

            <button type="button" @click="document.getElementById('emoji-file-uploader').click()" class="wiki-flat-btn is-primary !px-0">
              <i data-lucide="upload" class="w-3.5 h-3.5"></i>
              <span x-text="$store.customEmojis.isProcessingFile ? $store.i18n.t('settings.emojis.processing') : ($store.customEmojis.formPreview ? $store.i18n.t('settings.emojis.changeImage') : $store.i18n.t('settings.emojis.chooseImages'))"></span>
            </button>

            <span class="wiki-flat-divider"></span>

            <button type="button" @click="urlInputOpen = !urlInputOpen"
              class="wiki-flat-btn" :class="{ 'is-active': urlInputOpen }" title="${escapeHtmlAttr(t('settings.emojis.pasteUrlTitle'))}">
              <i data-lucide="link" class="w-3.5 h-3.5"></i>
              <span>${t('settings.emojis.pasteUrl')}</span>
            </button>

            <template x-if="$store.customEmojis.formPreview">
              <span class="wiki-flat-divider"></span>
            </template>
            <template x-if="$store.customEmojis.formPreview">
              <button type="button" @click="$store.customEmojis.openCropperForCurrentEmoji()"
                class="wiki-flat-btn" title="${escapeHtmlAttr(t('settings.emojis.frameTitle'))}">
                <i data-lucide="crop" class="w-3.5 h-3.5"></i>
                <span>${t('settings.emojis.frame')}</span>
              </button>
            </template>

            <template x-if="$store.customEmojis.formPreview && !($store.customEmojis.formIsAnimated || $store.customEmojis.isAnimated($store.customEmojis.formPreview))">
              <button type="button" @click="$store.customEmojis.trimCurrentEmoji()"
                :disabled="$store.customEmojis.isTrimmingEmoji"
                class="wiki-flat-btn" title="${escapeHtmlAttr(t('settings.emojis.trimMarginsTitle'))}">
                <i data-lucide="scissors" class="w-3.5 h-3.5"></i>
                <span x-text="$store.customEmojis.isTrimmingEmoji ? $store.i18n.t('settings.emojis.trimming') : $store.i18n.t('settings.emojis.trimMargins')"></span>
              </button>
            </template>

            <template x-if="$store.customEmojis.formCropTransform || $store.customEmojis.formHasCustomSource">
              <button type="button" @click="$store.customEmojis.clearCurrentCrop()"
                class="wiki-flat-btn" title="${escapeHtmlAttr(t('settings.emojis.originalTitle'))}">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                <span>${t('settings.emojis.original')}</span>
              </button>
            </template>
          </div>

          <!-- Input plano opcional para pegar URL directa -->
          <div x-show="urlInputOpen" x-cloak class="flex items-center gap-2 pt-0.5">
            <input type="url" x-model="$store.customEmojis.formUrlInput"
              @keydown.enter.prevent="if ($store.customEmojis.applyUrlToForm($store.customEmojis.formUrlInput)) { codeAutoSync = !$store.customEmojis.formShortcode; urlInputOpen = false; }"
              class="wiki-flat-input flex-1 text-xs font-mono"
              placeholder="${escapeHtmlAttr(t('settings.emojis.urlPlaceholder'))}" />
            <button type="button"
              @click="if ($store.customEmojis.applyUrlToForm($store.customEmojis.formUrlInput)) { codeAutoSync = !$store.customEmojis.formShortcode; urlInputOpen = false; }"
              class="wiki-flat-btn is-primary text-xs shrink-0">${t('settings.emojis.load')}</button>
          </div>

          <p class="text-[11px] m-0" style="color: var(--wiki-text-muted);">${t('settings.emojis.formatsHint')}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="space-y-1">
          <label class="text-[11px] uppercase tracking-wider font-mono block" style="color: var(--wiki-text-muted);">${t('settings.emojis.codeLabel')}</label>
          <input type="text" x-model="$store.customEmojis.formShortcode"
            @input="const clean = $store.customEmojis.sanitizeShortcodeInput($event.target.value); $store.customEmojis.formShortcode = clean; $event.target.value = clean; codeAutoSync = !clean;"
            class="wiki-flat-input w-full font-mono" placeholder="${escapeHtmlAttr(t('settings.emojis.codePlaceholder'))}" maxlength="32" />
        </div>
        <div class="space-y-1">
          <label class="text-[11px] uppercase tracking-wider font-mono block" style="color: var(--wiki-text-muted);">${t('settings.emojis.nameLabel')}</label>
          <input type="text" x-model="$store.customEmojis.formName"
            @input="if (codeAutoSync || !$store.customEmojis.formShortcode) { $store.customEmojis.formShortcode = $store.customEmojis.sanitizeShortcode($event.target.value); codeAutoSync = true; }"
            class="wiki-flat-input w-full" placeholder="${escapeHtmlAttr(t('settings.emojis.nameDescPlaceholder'))}" maxlength="40" />
        </div>
        <div class="space-y-1">
          <label class="text-[11px] uppercase tracking-wider font-mono block" style="color: var(--wiki-text-muted);">${t('settings.emojis.categoryLabel')}</label>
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

      <!-- Escala individual + Vista previa dual estilo Discord (fondo oscuro y claro) -->
      <template x-if="$store.customEmojis.formPreview">
        <div class="pt-2 border-t flex flex-wrap items-center justify-between gap-4 text-xs"
          style="border-color: var(--wiki-border);">
          <!-- Escala individual del emoji -->
          <div class="flex items-center gap-1.5" title="${escapeHtmlAttr(t('settings.emojis.individualScaleTitle'))}">
            <span class="text-[11px]" style="color: var(--wiki-text-muted);">${t('settings.emojis.individualScale')}</span>
            <button type="button" @click="$store.customEmojis.formScale = 0.85"
              :class="{ 'is-active': Number($store.customEmojis.formScale) === 0.85 }"
              class="wiki-flat-tab !py-0.5 !px-2 text-[11px] font-mono">0.85×</button>
            <button type="button" @click="$store.customEmojis.formScale = 1"
              :class="{ 'is-active': Number($store.customEmojis.formScale) === 1 }"
              class="wiki-flat-tab !py-0.5 !px-2 text-[11px] font-mono">1×</button>
            <button type="button" @click="$store.customEmojis.formScale = 1.2"
              :class="{ 'is-active': Number($store.customEmojis.formScale) === 1.2 }"
              class="wiki-flat-tab !py-0.5 !px-2 text-[11px] font-mono">1.2×</button>
          </div>

          <!-- Previsualización dual Oscuro / Claro estilo Discord (en línea y ampliado) -->
          <div class="flex flex-wrap items-center gap-2">
            <div class="px-2.5 py-1.5 flex items-center gap-2 border text-[13px]"
              style="background: #141720; color: #eceef4; border-color: var(--wiki-border);"
              title="${escapeHtmlAttr(t('settings.emojis.darkBgPreview'))}">
              <span>${t('settings.emojis.previewSampleText')}</span>
              <template x-if="$store.customEmojis.formCropTransform">
                <span class="custom-inline-emoji-frame" :style="'--emoji-scale:' + $store.customEmojis.formScale + ';'">
                  <img :src="$store.customEmojis.formPreview" alt="Preview" :style="$store.customEmojis.formCropTransform" class="custom-inline-emoji-cropped" />
                </span>
              </template>
              <template x-if="!$store.customEmojis.formCropTransform">
                <img :src="$store.customEmojis.formPreview" alt="Preview" class="custom-inline-emoji"
                  :style="'--emoji-scale:' + $store.customEmojis.formScale + ';'" />
              </template>
              <span class="w-8 h-8 relative overflow-hidden inline-flex items-center justify-center shrink-0 ml-1">
                <template x-if="$store.customEmojis.formCropTransform">
                  <img :src="$store.customEmojis.formPreview" alt="Large dark" :style="$store.customEmojis.formCropTransform" class="block" />
                </template>
                <template x-if="!$store.customEmojis.formCropTransform">
                  <img :src="$store.customEmojis.formPreview" alt="Large dark" class="max-w-full max-h-full object-contain" />
                </template>
              </span>
            </div>

            <div class="px-2.5 py-1.5 flex items-center gap-2 border text-[13px]"
              style="background: #f5f2eb; color: #1b1d24; border-color: var(--wiki-border);"
              title="${escapeHtmlAttr(t('settings.emojis.lightBgPreview'))}">
              <span>${t('settings.emojis.previewSampleText')}</span>
              <template x-if="$store.customEmojis.formCropTransform">
                <span class="custom-inline-emoji-frame" :style="'--emoji-scale:' + $store.customEmojis.formScale + ';'">
                  <img :src="$store.customEmojis.formPreview" alt="Preview" :style="$store.customEmojis.formCropTransform" class="custom-inline-emoji-cropped" />
                </span>
              </template>
              <template x-if="!$store.customEmojis.formCropTransform">
                <img :src="$store.customEmojis.formPreview" alt="Preview" class="custom-inline-emoji"
                  :style="'--emoji-scale:' + $store.customEmojis.formScale + ';'" />
              </template>
              <span class="w-8 h-8 relative overflow-hidden inline-flex items-center justify-center shrink-0 ml-1">
                <template x-if="$store.customEmojis.formCropTransform">
                  <img :src="$store.customEmojis.formPreview" alt="Large light" :style="$store.customEmojis.formCropTransform" class="block" />
                </template>
                <template x-if="!$store.customEmojis.formCropTransform">
                  <img :src="$store.customEmojis.formPreview" alt="Large light" class="max-w-full max-h-full object-contain" />
                </template>
              </span>
            </div>

            <code class="text-[11px] font-mono ml-1" style="color: var(--wiki-accent);"
              x-text="':' + ($store.customEmojis.formShortcode || 'codigo') + ':'"></code>
          </div>
        </div>
      </template>

      <!-- Opción contextual: propagar cambio de shortcode a todas las fichas -->
      <template x-if="$store.customEmojis.editingEmojiId && $store.customEmojis.editingOriginalShortcode && $store.customEmojis.sanitizeShortcode($store.customEmojis.formShortcode).toLowerCase() !== $store.customEmojis.editingOriginalShortcode.toLowerCase() && $store.customEmojis.sanitizeShortcode($store.customEmojis.formShortcode).length > 0">
        <label class="flex items-center gap-2 text-xs cursor-pointer select-none pt-1" style="color: var(--wiki-text-main);">
          <input type="checkbox" x-model="$store.customEmojis.propagateRenameToSheets" class="cursor-pointer" />
          <span>
            ${t('settings.emojis.propagatePrefix')}
            <code class="font-mono" style="color: var(--wiki-text-muted);" x-text="':' + $store.customEmojis.editingOriginalShortcode + ':'"></code>
            →
            <code class="font-mono" style="color: var(--wiki-accent);" x-text="':' + $store.customEmojis.sanitizeShortcode($store.customEmojis.formShortcode) + ':'"></code>
            ${t('settings.emojis.propagateSuffix')}
          </span>
        </label>
      </template>

      <div class="flex items-center justify-end gap-3 pt-1">
        <button type="button" @click="$store.customEmojis.resetForm(); codeAutoSync = true; urlInputOpen = false; creatorOpen = false;" class="wiki-flat-btn">
          <span x-text="$store.customEmojis.editingEmojiId ? $store.i18n.t('settings.emojis.cancelEdit') : $store.i18n.t('common.cancel')"></span>
        </button>
        <button type="button" @click="if ($store.customEmojis.saveCurrentEmoji()) { creatorOpen = false; urlInputOpen = false; codeAutoSync = true; }"
          class="wiki-flat-btn is-primary">
          <i data-lucide="check" class="w-3.5 h-3.5"></i>
          <span x-text="$store.customEmojis.editingEmojiId ? $store.i18n.t('settings.emojis.saveChanges') : $store.i18n.t('settings.emojis.saveEmoji')"></span>
        </button>
      </div>
    </div>
  </div>

  <!-- ZONA DE PRUEBAS EN VIVO (SANDBOX OPCIONAL) -->
  <div x-show="sandboxOpen" x-cloak class="py-3 border-b space-y-2.5"
    style="border-color: var(--wiki-border-strong);">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 text-xs font-semibold" style="color: var(--wiki-text-main);">
        <i data-lucide="text-cursor-input" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
        <span>${t('settings.emojis.sandboxTitle')}</span>
        <span class="text-[11px] font-normal" style="color: var(--wiki-text-muted);">${t('settings.emojis.sandboxHintPrefix')} <code class="font-mono">:</code> ${t('settings.emojis.sandboxHintSuffix')}</span>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" @click="$store.customEmojis.openPicker($refs.emojiSandboxTextarea)" class="wiki-flat-btn is-primary !py-0.5">
          <i data-lucide="smile" class="w-3.5 h-3.5"></i>
          <span>${t('settings.emojis.insert')}</span>
        </button>
        <button type="button" @click="sandboxOpen = false" class="wiki-flat-btn !p-1" title="${escapeHtmlAttr(t('common.close'))}">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>
    <textarea x-ref="emojiSandboxTextarea" x-model="sandboxText" rows="2"
      class="souls-textarea text-xs"
      placeholder="${escapeHtmlAttr(t('settings.emojis.sandboxPlaceholder'))}"></textarea>
    <div x-show="sandboxText.trim().length > 0"
      class="pt-1 text-xs leading-relaxed"
      style="color: var(--wiki-text-main);"
      x-html="$store.app.formatRichText(sandboxText)"></div>
  </div>

  <!-- GALERÍA PRINCIPAL -->
  <section class="space-y-3">
    <!-- Barra de herramientas plana: buscador, tipo, orden, vista y selección (CERO cajas) -->
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <!-- Buscador minimalista con solo línea inferior -->
      <div class="relative flex-1 min-w-[200px]">
        <i data-lucide="search" class="w-3.5 h-3.5 absolute left-1 top-1/2 -translate-y-1/2 pointer-events-none"
          style="color: var(--wiki-text-dim);"></i>
        <input type="text" x-model="$store.customEmojis.query"
          class="wiki-flat-input w-full !pl-6 !pr-6"
          placeholder="${escapeHtmlAttr(t('settings.emojis.searchPlaceholder'))}" />
        <button type="button" x-show="$store.customEmojis.query" @click="$store.customEmojis.query = ''"
          class="absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer" style="color: var(--wiki-text-muted);">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>

      <!-- Controles planos alineados -->
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" @click="$store.customEmojis.typeFilter = 'all'"
          :class="{ 'is-active': $store.customEmojis.typeFilter === 'all' }"
          class="wiki-flat-tab">${t('common.all')}</button>
        <button type="button" @click="$store.customEmojis.typeFilter = 'animated'"
          :class="{ 'is-active': $store.customEmojis.typeFilter === 'animated' }"
          class="wiki-flat-tab">
          <i data-lucide="film" class="w-3 h-3"></i>
          <span>${t('settings.emojis.filterAnimated')}</span>
        </button>
        <button type="button" @click="$store.customEmojis.typeFilter = 'static'"
          :class="{ 'is-active': $store.customEmojis.typeFilter === 'static' }"
          class="wiki-flat-tab">${t('settings.emojis.filterStatic')}</button>
        <button type="button" @click="$store.customEmojis.typeFilter = 'unused'"
          :class="{ 'is-active': $store.customEmojis.typeFilter === 'unused' }"
          class="wiki-flat-tab" title="${escapeHtmlAttr(t('settings.emojis.filterUnusedTitle'))}">
          <span>${t('settings.emojis.filterUnused')}</span>
          <span x-show="$store.customEmojis.unusedCount > 0" class="opacity-60 font-mono text-[10px]"
            x-text="$store.customEmojis.unusedCount"></span>
        </button>

        <span class="wiki-flat-divider mx-1"></span>

        <select x-model="$store.customEmojis.sortBy" class="wiki-flat-select text-xs" title="${escapeHtmlAttr(t('settings.emojis.sortAria'))}">
          <option value="newest">${t('settings.emojis.sortNewest')}</option>
          <option value="usage">${t('settings.emojis.sortUsage')}</option>
          <option value="code">${t('settings.emojis.sortCode')}</option>
          <option value="name">${t('settings.emojis.sortName')}</option>
        </select>

        <span class="wiki-flat-divider mx-1"></span>

        <!-- Alternar vista Grilla vs Agrupada por categoría -->
        <button type="button" @click="$store.customEmojis.setViewMode('grid')"
          class="wiki-flat-btn !p-1" :class="{ 'is-active': $store.customEmojis.viewMode === 'grid' }"
          title="${escapeHtmlAttr(t('settings.emojis.viewGridTitle'))}">
          <i data-lucide="layout-grid" class="w-3.5 h-3.5"></i>
        </button>
        <button type="button" @click="$store.customEmojis.setViewMode('grouped')"
          class="wiki-flat-btn !p-1" :class="{ 'is-active': $store.customEmojis.viewMode === 'grouped' }"
          title="${escapeHtmlAttr(t('settings.emojis.viewGroupedTitle'))}">
          <i data-lucide="layout-list" class="w-3.5 h-3.5"></i>
        </button>

        <span class="wiki-flat-divider mx-1"></span>

        <button type="button" @click="$store.customEmojis.toggleBatchMode()"
          class="wiki-flat-btn"
          :class="{ 'is-active': $store.customEmojis.isBatchSelectMode }">
          <span x-show="$store.customEmojis.isBatchSelectMode" class="inline-flex"><i data-lucide="check-square" class="w-3.5 h-3.5"></i></span>
          <span x-show="!$store.customEmojis.isBatchSelectMode" class="inline-flex"><i data-lucide="square" class="w-3.5 h-3.5"></i></span>
          <span x-text="$store.customEmojis.isBatchSelectMode ? $store.i18n.t('settings.emojis.finishSelect') : $store.i18n.t('settings.emojis.select')"></span>
        </button>
      </div>
    </div>

    <!-- Barra de selección múltiple (línea limpia sin cajas) -->
    <div x-show="$store.customEmojis.isBatchSelectMode" x-cloak
      class="py-2 border-y flex flex-wrap items-center justify-between gap-2 text-xs"
      style="border-color: var(--wiki-accent); background: color-mix(in srgb, var(--wiki-accent-dim) 45%, transparent);">
      <div class="flex items-center gap-2 pl-2">
        <strong class="font-mono" style="color: var(--wiki-accent);" x-text="$store.i18n.t('settings.emojis.selectedCount', { count: $store.customEmojis.selectedEmojiIds.length })"></strong>
        <span class="wiki-flat-divider"></span>
        <button type="button" @click="$store.customEmojis.selectAllFiltered()" class="wiki-flat-btn !py-0.5">${t('common.all')}</button>
        <button type="button" @click="$store.customEmojis.clearSelection()" class="wiki-flat-btn !py-0.5">${t('common.none')}</button>
      </div>
      <div class="flex flex-wrap items-center gap-2 pr-1" x-data="{ moveCategoryInput: '' }">
        <input type="text" x-model="moveCategoryInput" list="emoji-category-datalist"
          placeholder="${escapeHtmlAttr(t('settings.emojis.moveToCategoryPlaceholder'))}" class="wiki-flat-input text-xs w-36 !py-0.5" />
        <button type="button"
          @click="$store.customEmojis.moveSelectedToCategory(moveCategoryInput); moveCategoryInput = '';"
          :disabled="$store.customEmojis.selectedEmojiIds.length === 0"
          class="wiki-flat-btn !py-0.5">${t('settings.emojis.move')}</button>
        <span class="wiki-flat-divider"></span>
        <button type="button"
          @click="$store.customEmojis.exportJson(true)"
          :disabled="$store.customEmojis.selectedEmojiIds.length === 0"
          class="wiki-flat-btn !py-0.5" title="${escapeHtmlAttr(t('settings.emojis.exportSelectedTitle'))}">
          <i data-lucide="download" class="w-3.5 h-3.5"></i>
          <span class="hidden sm:inline">${t('common.export')}</span>
        </button>
        <button type="button"
          @click="$store.customEmojis.deleteSelectedEmojis()"
          :disabled="$store.customEmojis.selectedEmojiIds.length === 0"
          class="wiki-flat-btn is-danger !py-0.5" title="${escapeHtmlAttr(t('settings.emojis.deleteSelectedTitle'))}">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>

    <!-- Pestañas de categorías (también destino de arrastrar y soltar) -->
    <div class="flex flex-wrap items-center justify-between gap-2 border-b" style="border-color: var(--wiki-border);">
      <div class="flex items-center gap-1 overflow-x-auto -mb-px">
        <button type="button" @click="$store.customEmojis.selectedCategory = 'all'; renamingCat = false;"
          class="wiki-flat-tab"
          :class="{ 'is-active': $store.customEmojis.selectedCategory === 'all' }">
          <span>${t('common.all')}</span>
          <span class="opacity-60 font-mono text-[10px]" x-text="$store.customEmojis.list.length"></span>
        </button>

        <template x-if="$store.customEmojis.favoriteEmojis.length > 0">
          <button type="button" @click="$store.customEmojis.selectedCategory = 'favorites'; renamingCat = false;"
            class="wiki-flat-tab"
            :class="{ 'is-active': $store.customEmojis.selectedCategory === 'favorites' }">
            <i data-lucide="star" class="w-3 h-3"></i>
            <span>${t('settings.emojis.favorites')}</span>
            <span class="opacity-60 font-mono text-[10px]" x-text="$store.customEmojis.favoriteEmojis.length"></span>
          </button>
        </template>

        <template x-for="cat in $store.customEmojis.categories" :key="'cat-' + cat">
          <button type="button" @click="$store.customEmojis.selectedCategory = cat; renamingCat = false;"
            @dragover.prevent="if ($store.customEmojis.draggingEmojiId) $store.customEmojis.dragOverCategory = cat"
            @dragleave="if ($store.customEmojis.dragOverCategory === cat) $store.customEmojis.dragOverCategory = ''"
            @drop.prevent.stop="if ($store.customEmojis.draggingEmojiId) $store.customEmojis.moveEmojiToCategory($store.customEmojis.draggingEmojiId, cat)"
            class="wiki-flat-tab"
            :class="{
              'is-active': $store.customEmojis.selectedCategory === cat,
              'is-drag-over': $store.customEmojis.dragOverCategory === cat
            }">
            <span x-text="cat"></span>
            <span class="opacity-60 font-mono text-[10px]" x-text="$store.customEmojis.getCategoryCount(cat)"></span>
          </button>
        </template>
      </div>

      <!-- Indicador al arrastrar un emoji hacia las categorías -->
      <span x-show="$store.customEmojis.draggingEmojiId" x-cloak
        class="text-[11px] font-mono pb-1 shrink-0" style="color: var(--wiki-accent);">
        ${t('settings.emojis.dropOnCategoryHint')}
      </span>

      <!-- Acciones sobre la categoría seleccionada (planas) -->
      <template x-if="!$store.customEmojis.draggingEmojiId && $store.customEmojis.selectedCategory !== 'all' && $store.customEmojis.selectedCategory !== 'favorites'">
        <div class="flex items-center gap-1.5 pb-1 shrink-0">
          <template x-if="!renamingCat">
            <div class="flex items-center gap-1.5">
              <button type="button"
                @click="renameCatInput = $store.customEmojis.selectedCategory; renamingCat = true;"
                class="wiki-flat-btn !py-0.5 text-[11px]" title="${escapeHtmlAttr(t('settings.emojis.renameCategoryTitle'))}">
                <i data-lucide="pencil" class="w-3 h-3"></i>
                <span>${t('settings.emojis.rename')}</span>
              </button>
              <span class="wiki-flat-divider"></span>
              <button type="button"
                @click="$store.customEmojis.exportJson(false, $store.customEmojis.selectedCategory)"
                class="wiki-flat-btn !py-0.5 text-[11px]" title="${escapeHtmlAttr(t('settings.emojis.exportCategoryTitle'))}">
                <i data-lucide="download" class="w-3 h-3"></i>
                <span>${t('common.export')}</span>
              </button>
              <template x-if="$store.customEmojis.selectedCategory !== 'General'">
                <span class="wiki-flat-divider"></span>
              </template>
              <template x-if="$store.customEmojis.selectedCategory !== 'General'">
                <button type="button"
                  @click="$store.customEmojis.deleteCategory($store.customEmojis.selectedCategory)"
                  class="wiki-flat-btn is-danger !py-0.5 text-[11px]" title="${escapeHtmlAttr(t('settings.emojis.deleteCategoryTitle'))}">
                  <i data-lucide="folder-minus" class="w-3 h-3"></i>
                  <span>${t('common.remove')}</span>
                </button>
              </template>
            </div>
          </template>
          <template x-if="renamingCat">
            <div class="flex items-center gap-1">
              <input type="text" x-model="renameCatInput" maxlength="24"
                @keydown.enter.prevent="$store.customEmojis.renameCategory($store.customEmojis.selectedCategory, renameCatInput); renamingCat = false;"
                class="wiki-flat-input text-xs w-32 !py-0.5" placeholder="${escapeHtmlAttr(t('settings.emojis.newNamePlaceholder'))}" />
              <button type="button"
                @click="$store.customEmojis.renameCategory($store.customEmojis.selectedCategory, renameCatInput); renamingCat = false;"
                class="wiki-flat-btn is-primary !p-1" title="${escapeHtmlAttr(t('common.confirm'))}">
                <i data-lucide="check" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="renamingCat = false" class="wiki-flat-btn !p-1" title="${escapeHtmlAttr(t('common.cancel'))}">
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
        <p class="text-sm font-semibold m-0">${t('settings.emojis.emptyTitle')}</p>
        <p class="text-xs m-0 max-w-md mx-auto" style="color: var(--wiki-text-muted);">
          ${t('settings.emojis.emptyDesc')}
        </p>
      </div>
    </template>

    <!-- Sin resultados -->
    <template x-if="$store.customEmojis.list.length > 0 && $store.customEmojis.filteredList.length === 0">
      <div class="py-8 text-center space-y-2">
        <p class="text-xs m-0" style="color: var(--wiki-text-muted);"
          x-text="$store.customEmojis.typeFilter === 'unused' ? $store.i18n.t('settings.emojis.allInUse') : $store.i18n.t('settings.emojis.noMatches')"></p>
        <button type="button" @click="$store.customEmojis.query = ''; $store.customEmojis.selectedCategory = 'all'; $store.customEmojis.typeFilter = 'all';"
          class="wiki-flat-btn is-primary">${t('settings.emojis.clearFilters')}</button>
      </div>
    </template>

    <!-- VISTA 1: Cuadrícula aireada -->
    <template x-if="$store.customEmojis.filteredList.length > 0 && $store.customEmojis.viewMode === 'grid'">
      <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2 max-h-[540px] overflow-y-auto pr-1 pt-1">
        <template x-for="emoji in $store.customEmojis.filteredList" :key="emoji.id">
          ${tileMarkup}
        </template>
      </div>
    </template>

    <!-- VISTA 2: Agrupada por categorías desplegables (estilo Discord) -->
    <template x-if="$store.customEmojis.filteredList.length > 0 && $store.customEmojis.viewMode === 'grouped'">
      <div class="space-y-4 max-h-[560px] overflow-y-auto pr-1 pt-1">
        <template x-for="group in $store.customEmojis.groupedFilteredList" :key="'grp-' + group.category">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2 pb-1.5 border-b" style="border-color: var(--wiki-border);">
              <button type="button" @click="$store.customEmojis.toggleCategoryCollapsed(group.category)"
                class="flex items-center gap-1.5 text-xs font-semibold cursor-pointer bg-transparent border-0 p-0"
                style="color: var(--wiki-text-main);">
                <span x-show="!$store.customEmojis.isCategoryCollapsed(group.category)" class="inline-flex">
                  <i data-lucide="chevron-down" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                </span>
                <span x-show="$store.customEmojis.isCategoryCollapsed(group.category)" class="inline-flex">
                  <i data-lucide="chevron-right" class="w-3.5 h-3.5" style="color: var(--wiki-text-muted);"></i>
                </span>
                <span x-text="group.category"></span>
                <span class="font-mono text-[10px]" style="color: var(--wiki-text-muted);" x-text="group.emojis.length"></span>
              </button>

              <button type="button" @click="$store.customEmojis.exportJson(false, group.category)"
                class="wiki-flat-btn !py-0.5 text-[11px]" title="${escapeHtmlAttr(t('settings.emojis.exportThisCategory'))}">
                <i data-lucide="download" class="w-3 h-3"></i>
                <span>${t('common.export')}</span>
              </button>
            </div>

            <div x-show="!$store.customEmojis.isCategoryCollapsed(group.category)"
              class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
              <template x-for="emoji in group.emojis" :key="'g-' + emoji.id">
                ${tileMarkup}
              </template>
            </div>
          </div>
        </template>
      </div>
    </template>
  </section>
</div>
`;
}
