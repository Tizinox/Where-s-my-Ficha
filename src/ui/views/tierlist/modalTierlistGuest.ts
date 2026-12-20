/**
 * @file src/ui/views/tierlist/modalTierlistGuest.ts
 * Modal unificado de creación/edición de operativos sin ficha:
 * - Modo individual en 2 columnas (formulario + vista previa siempre visible sin scroll)
 * - Cambio automático a modo lote al seleccionar o arrastrar 2+ imágenes
 * - Estética limpia adaptable al tema activo del programa
 */

import { renderSatelliteRing } from '@ui/components/satelliteRing';

export function renderModalTierlistGuest(): string {
  return `<!-- Modal Unificado de Personajes sin Ficha (Individual y Lote Automático) -->
<div id="tierlist-guest-modal"
  class="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm"
  x-show="$store.tierlist.showAddGuestModal" x-cloak
  @keydown.escape.window="!$store.app.showCropper && !$store.tierlist.isProcessingBatch && $store.tierlist.closeAddGuestModal()"
  role="dialog" aria-modal="true" aria-labelledby="tierlist-guest-modal-title">

  <!-- Backdrop click (no cierra si el Cropper o el lote está procesando) -->
  <div class="absolute inset-0" @click="!$store.app.showCropper && !$store.tierlist.isProcessingBatch && $store.tierlist.closeAddGuestModal()"></div>

  <div
    data-protect-contrast="true"
    class="relative w-full max-w-2xl sm:max-w-3xl rounded-xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
    style="background-color: var(--bg-panel, #14161d); border-color: var(--border-custom, rgba(255,255,255,0.14)); color: var(--text-primary, #f1f5f9);"
    @click.stop>

    <!-- Cabecera limpia adaptada al tema -->
    <header class="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-3 shrink-0"
      style="border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, #1c1f28);">
      <div class="flex items-center gap-3 min-w-0">
        <i x-show="$store.tierlist.guestModalMode !== 'batch'" data-lucide="user-plus" class="w-5 h-5 shrink-0"
          style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
        <i x-show="$store.tierlist.guestModalMode === 'batch'" data-lucide="images" class="w-5 h-5 shrink-0" x-cloak
          style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h3 id="tierlist-guest-modal-title"
              class="font-title text-base sm:text-lg font-bold tracking-tight leading-snug truncate"
              style="color: var(--text-primary, #ffffff);"
              x-text="$store.tierlist.guestModalMode === 'batch'
                ? 'Añadir operativos en lote'
                : ($store.tierlist.editingGuestId ? 'Editar operativo sin ficha' : 'Añadir operativo sin ficha')"></h3>
            <template x-if="$store.tierlist.guestModalMode === 'batch'">
              <span class="text-[11px] font-mono px-2 py-0.5 rounded-full border shrink-0"
                style="border-color: var(--border-subtle, rgba(255,255,255,0.14)); color: var(--wiki-accent, var(--accent, #C8AA6E)); background: rgba(255,255,255,0.04);"
                x-text="$store.tierlist.batchGuestsQueue.length"></span>
            </template>
          </div>
          <p class="text-xs m-0 mt-0.5 truncate" style="color: var(--text-secondary, #94a3b8);"
            x-text="$store.tierlist.guestModalMode === 'batch'
              ? 'Revisa o edita los nombres detectados antes de añadirlos al banco'
              : ($store.tierlist.editingGuestId
                ? 'Modifica el nombre, categoría o encuadre de este elemento'
                : 'Sube una imagen o selecciona varias a la vez para carga en lote')"></p>
        </div>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <template x-if="$store.tierlist.guestModalMode === 'batch'">
          <button type="button" :disabled="$store.tierlist.isProcessingBatch"
            @click="$store.tierlist.switchGuestModalToSingle()"
            class="wiki-flat-btn !py-1.5 !px-2.5 text-xs disabled:opacity-40"
            title="Volver al formulario individual">
            ← Individual
          </button>
        </template>
        <button type="button" :disabled="$store.tierlist.isProcessingBatch"
          @click="$store.tierlist.closeAddGuestModal()"
          class="wiki-flat-btn !p-1.5 disabled:opacity-40"
          aria-label="Cerrar modal">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>
    </header>

    <!-- ================================================================
         CUERPO MODO INDIVIDUAL (2 COLUMNAS: FORMULARIO + VISTA PREVIA)
         ================================================================ -->
    <div x-show="$store.tierlist.guestModalMode !== 'batch'" class="p-5 sm:p-6 overflow-y-auto custom-scrollbar flex-1">
      <div class="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_208px] gap-5 items-start">

        <!-- Columna izquierda: Datos e imagen -->
        <div class="space-y-4 min-w-0">

          <!-- Alcance (oculto al editar personajes de Plantilla) -->
          <div x-show="!$store.tierlist.editingGuestIsTemplate" class="space-y-1.5">
            <label class="block text-xs font-semibold" style="color: var(--text-primary, #f1f5f9);">
              Disponibilidad
            </label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button type="button"
                @click="$store.tierlist.guestForm.scope = 'list'"
                class="px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5"
                :style="$store.tierlist.guestForm.scope !== 'global'
                  ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, rgba(0,0,0,0.2)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent); color: var(--text-primary, #ffffff);'
                  : 'background: rgba(0,0,0,0.18); border-color: var(--border-subtle, rgba(255,255,255,0.1)); color: var(--text-secondary, #94a3b8);'">
                <i data-lucide="lock" class="w-4 h-4 shrink-0"
                  :style="{ color: $store.tierlist.guestForm.scope !== 'global' ? 'var(--wiki-accent, #C8AA6E)' : 'var(--text-secondary, #94a3b8)' }"></i>
                <div class="min-w-0">
                  <span class="block text-xs font-semibold leading-tight">Solo esta Tier List</span>
                  <span class="block text-[10.5px] opacity-75 truncate"
                    x-text="$store.tierlist.currentList?.title || 'Lista actual'"></span>
                </div>
              </button>

              <button type="button"
                @click="$store.tierlist.guestForm.scope = 'global'"
                class="px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5"
                :style="$store.tierlist.guestForm.scope === 'global'
                  ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, rgba(0,0,0,0.2)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent); color: var(--text-primary, #ffffff);'
                  : 'background: rgba(0,0,0,0.18); border-color: var(--border-subtle, rgba(255,255,255,0.1)); color: var(--text-secondary, #94a3b8);'">
                <i data-lucide="globe" class="w-4 h-4 shrink-0"
                  :style="{ color: $store.tierlist.guestForm.scope === 'global' ? 'var(--wiki-accent, #C8AA6E)' : 'var(--text-secondary, #94a3b8)' }"></i>
                <div class="min-w-0">
                  <span class="block text-xs font-semibold leading-tight">Todas las Tier Lists</span>
                  <span class="block text-[10.5px] opacity-75 truncate">Disponible en general</span>
                </div>
              </button>
            </div>
          </div>

          <!-- Nombre y Rol -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <label class="block text-xs font-semibold" style="color: var(--text-primary, #f1f5f9);">
                Nombre <span class="text-rose-400">*</span>
              </label>
              <input type="text" x-model="$store.tierlist.guestForm.name"
                @keydown.enter.prevent="$store.tierlist.createGuestCharacter()"
                placeholder="Ej: Gojo Satoru, Operativo Alfa..."
                class="no-multiline form-input w-full text-sm" />
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-semibold" style="color: var(--text-primary, #f1f5f9);">
                Rol o categoría <span class="opacity-55 font-normal">(opcional)</span>
              </label>
              <input type="text" x-model="$store.tierlist.guestForm.role"
                @keydown.enter.prevent="$store.tierlist.createGuestCharacter()"
                placeholder="Ej: Villano, DLC, Parte 5..."
                class="no-multiline form-input w-full text-sm" />
            </div>
          </div>

          <!-- Zona de subida / arrastre de imagen(es) -->
          <div class="space-y-1.5">
            <label class="block text-xs font-semibold" style="color: var(--text-primary, #f1f5f9);">
              Imagen o GIF
            </label>
            <label
              @dragover.prevent
              @drop.prevent="$store.tierlist.handleGuestImageFileDrop($event)"
              class="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed cursor-pointer transition-colors text-center group min-h-[112px] w-full hover:border-[var(--wiki-accent)]"
              style="background: rgba(0,0,0,0.2); border-color: var(--border-subtle, rgba(255,255,255,0.16));">
              <i data-lucide="upload"
                class="w-5 h-5 mb-1.5 opacity-65 group-hover:opacity-100 transition-opacity"
                style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
              <span class="text-xs font-semibold" style="color: var(--text-primary, #f1f5f9);"
                x-text="$store.tierlist.editingGuestId ? 'Subir o arrastrar imagen' : 'Subir o arrastrar imagen(es)'"></span>
              <span class="text-[11px] mt-0.5" style="color: var(--text-secondary, #94a3b8);"
                x-text="$store.tierlist.editingGuestId
                  ? 'PNG, JPG, WebP o GIF'
                  : 'PNG, JPG, WebP o GIF · Selecciona varias para modo lote'"></span>
              <input type="file" :multiple="!$store.tierlist.editingGuestId" accept="image/*,.gif,.webp" class="hidden"
                @change="$store.tierlist.handleGuestImageUpload($event)" />
            </label>
          </div>
        </div>

        <!-- Columna derecha: Vista Previa siempre visible sin scrollear -->
        <div class="p-4 rounded-xl border flex flex-col items-center justify-center gap-3 min-w-[136px]"
          style="background: rgba(0,0,0,0.22); border-color: var(--border-subtle, rgba(255,255,255,0.09));">
          <div class="w-full flex items-center justify-between text-[11px]">
            <span class="font-medium" style="color: var(--text-secondary, #94a3b8);">Vista previa</span>
            <span class="font-mono text-[10px] opacity-75" style="color: var(--text-secondary, #94a3b8);"
              x-text="$store.tierlist.tokenAspectRatioLabel"></span>
          </div>

          <div
            class="relative rounded-xl overflow-hidden flex items-center justify-center mx-auto border-2 transition-all shadow-lg bg-black/30"
            :style="[
              $store.tierlist.getTokenPreviewBoxStyle(),
              $store.settings.hideGuestBadge
                ? 'border-color: rgba(255,255,255,0.22);'
                : 'border-color: var(--wiki-accent, #C8AA6E);'
            ].join(' ')">
            <template x-if="$store.tierlist.guestForm.pfpPreview || $store.tierlist.guestForm.pfpUrl">
              <img :src="$store.tierlist.guestForm.pfpPreview || $store.tierlist.guestForm.pfpUrl"
                :class="$store.tierlist.getTokenPreviewImageClass()"
                @load="$store.tierlist.captureGuestPreviewRatio($el)"
                :style="$store.tierlist.guestForm.avatarTransform || ''" alt="Preview" />
            </template>
            <template x-if="!($store.tierlist.guestForm.pfpPreview || $store.tierlist.guestForm.pfpUrl)">
              <span class="font-title text-2xl font-bold opacity-85"
                style="color: var(--wiki-accent, var(--accent, #C8AA6E));"
                x-text="($store.tierlist.guestForm.name || '?').charAt(0).toUpperCase()"></span>
            </template>
            <div
              class="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/80 to-transparent px-1.5 pt-2.5 pb-1 pointer-events-none z-10">
              <p class="text-[9px] font-mono text-center text-white truncate font-bold m-0"
                x-text="$store.tierlist.guestForm.name || 'Sin nombre'"></p>
            </div>
            <template x-if="!$store.settings.hideGuestBadge">
              <span class="absolute top-1 left-1 px-1 rounded text-[7px] font-mono font-bold text-black z-20 pointer-events-none"
                style="background: var(--wiki-accent, #C8AA6E);">GUEST</span>
            </template>
          </div>

          <!-- Acciones sobre la imagen cargada -->
          <template x-if="$store.tierlist.guestForm.pfpPreview || $store.tierlist.guestForm.pfpUrl">
            <div class="flex items-center justify-center gap-1.5 w-full">
              <button type="button" @click="$store.tierlist.openCropperForCurrentGuestImage()"
                class="wiki-flat-btn !py-1 !px-2 text-[11px] flex-1 justify-center"
                title="Rotar, espejar o ajustar encuadre">
                <i data-lucide="crop" class="w-3 h-3"></i>
                <span>Encuadrar</span>
              </button>
              <button type="button" @click="$store.tierlist.clearGuestImage()"
                class="wiki-flat-btn !p-1.5 !text-rose-400 hover:!text-rose-300"
                title="Quitar imagen">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </template>

          <p class="text-[10.5px] text-center m-0 leading-snug opacity-75" style="color: var(--text-secondary, #94a3b8);">
            Se añadirá al banco listo para arrastrar a cualquier rango.
          </p>
        </div>

      </div>
    </div>

    <!-- ================================================================
         CUERPO MODO LOTE AUTOMÁTICO (2+ IMÁGENES)
         ================================================================ -->
    <div x-show="$store.tierlist.guestModalMode === 'batch'" x-cloak
      @dragover.prevent
      @drop.prevent="$store.tierlist.handleGuestImageFileDrop($event)"
      class="p-5 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1">

      <!-- Barra superior de lote: añadir más + disponibilidad -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border border-dashed"
        style="background: rgba(0,0,0,0.18); border-color: var(--border-subtle, rgba(255,255,255,0.15));">
        <div class="flex items-center gap-2.5 min-w-0">
          <i data-lucide="file-check-2" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
          <span class="text-xs truncate" style="color: var(--text-secondary, #cbd5e1);">
            Arrastra más imágenes aquí o edita cada nombre debajo.
          </span>
        </div>
        <label class="wiki-flat-btn is-primary !py-1 !px-2.5 text-xs cursor-pointer shrink-0">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          <span>Añadir más</span>
          <input type="file" multiple accept="image/*,.gif,.webp" class="hidden"
            :disabled="$store.tierlist.isProcessingBatch"
            @change="$store.tierlist.handleGuestImageUpload($event)" />
        </label>
      </div>

      <!-- Alcance del Lote -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button type="button" :disabled="$store.tierlist.isProcessingBatch"
          @click="$store.tierlist.guestForm.scope = 'list'"
          class="px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 disabled:opacity-40"
          :style="$store.tierlist.guestForm.scope !== 'global'
            ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, rgba(0,0,0,0.2)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent); color: var(--text-primary, #ffffff);'
            : 'background: rgba(0,0,0,0.18); border-color: var(--border-subtle, rgba(255,255,255,0.1)); color: var(--text-secondary, #94a3b8);'">
          <i data-lucide="lock" class="w-4 h-4 shrink-0"
            :style="{ color: $store.tierlist.guestForm.scope !== 'global' ? 'var(--wiki-accent, #C8AA6E)' : 'var(--text-secondary, #94a3b8)' }"></i>
          <div class="min-w-0">
            <span class="block text-xs font-semibold leading-tight">Solo esta Tier List</span>
            <span class="block text-[10.5px] opacity-75 truncate"
              x-text="$store.tierlist.currentList?.title || 'Lista actual'"></span>
          </div>
        </button>

        <button type="button" :disabled="$store.tierlist.isProcessingBatch"
          @click="$store.tierlist.guestForm.scope = 'global'"
          class="px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 disabled:opacity-40"
          :style="$store.tierlist.guestForm.scope === 'global'
            ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 12%, rgba(0,0,0,0.2)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent); color: var(--text-primary, #ffffff);'
            : 'background: rgba(0,0,0,0.18); border-color: var(--border-subtle, rgba(255,255,255,0.1)); color: var(--text-secondary, #94a3b8);'">
          <i data-lucide="globe" class="w-4 h-4 shrink-0"
            :style="{ color: $store.tierlist.guestForm.scope === 'global' ? 'var(--wiki-accent, #C8AA6E)' : 'var(--text-secondary, #94a3b8)' }"></i>
          <div class="min-w-0">
            <span class="block text-xs font-semibold leading-tight">Todas las Tier Lists</span>
            <span class="block text-[10.5px] opacity-75 truncate">Disponible en general</span>
          </div>
        </button>
      </div>

      <!-- Acciones Rápidas en Lote -->
      <div class="p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-2 gap-3"
        style="background: rgba(0,0,0,0.2); border-color: var(--border-subtle, rgba(255,255,255,0.09));">
        <div class="space-y-1">
          <label class="text-[11px] font-medium flex items-center gap-1.5" style="color: var(--text-secondary, #94a3b8);">
            <i data-lucide="tag" class="w-3 h-3"></i>
            <span>Rol o categoría común</span>
          </label>
          <div class="flex items-center gap-1.5">
            <input type="text" x-model="$store.tierlist.batchDefaultRole"
              @keydown.enter.prevent="$store.tierlist.applyBatchRoleToAll()"
              placeholder="Ej: DLC 1, Villano..."
              class="no-multiline form-input flex-1 min-w-0 !py-1.5 text-xs" />
            <button type="button" @click="$store.tierlist.applyBatchRoleToAll()"
              class="wiki-flat-btn is-primary !py-1.5 !px-2.5 text-xs shrink-0">
              Aplicar
            </button>
          </div>
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-medium flex items-center gap-1.5" style="color: var(--text-secondary, #94a3b8);">
            <i data-lucide="type" class="w-3 h-3"></i>
            <span>Prefijo a nombres</span>
          </label>
          <div class="flex items-center gap-1.5">
            <input type="text" x-model="$store.tierlist.batchNamePrefix"
              @keydown.enter.prevent="$store.tierlist.applyBatchPrefixToAll()"
              placeholder="Ej: Parte 5 - "
              class="no-multiline form-input flex-1 min-w-0 !py-1.5 text-xs" />
            <button type="button" @click="$store.tierlist.applyBatchPrefixToAll()"
              class="wiki-flat-btn is-primary !py-1.5 !px-2.5 text-xs shrink-0">
              Añadir
            </button>
          </div>
        </div>
      </div>

      <!-- Barra de Progreso durante Importación -->
      <div x-show="$store.tierlist.isProcessingBatch" x-transition class="p-3.5 rounded-xl border space-y-2"
        style="background: rgba(0,0,0,0.28); border-color: var(--border-subtle, rgba(255,255,255,0.12));">
        <div class="flex items-center justify-between text-xs">
          <span class="font-medium flex items-center gap-2" style="color: var(--text-primary, #f1f5f9);">
            ${renderSatelliteRing('w-4 h-4')}
            <span x-text="$store.tierlist.batchProcessingTotal > 0
              ? ('Procesando ' + $store.tierlist.batchProcessingProcessed + ' / ' + $store.tierlist.batchProcessingTotal + ' operativos...')
              : 'Procesando operativos...'"></span>
          </span>
          <span class="font-mono font-semibold" x-text="\`\${$store.tierlist.batchProcessingProgress}%\`"></span>
        </div>
        <div class="w-full h-2 rounded-full bg-white/10 overflow-hidden">
          <div class="h-full rounded-full transition-all duration-200"
            :style="\`width: \${$store.tierlist.batchProcessingProgress}%; background: var(--wiki-accent, #C8AA6E);\`"></div>
        </div>
      </div>

      <!-- Lista de Operativos Detectados -->
      <div class="space-y-2 max-h-[38vh] overflow-y-auto pr-1 custom-scrollbar">
        <template x-for="(item, index) in $store.tierlist.batchGuestsQueue" :key="item.id">
          <div class="p-2.5 rounded-xl border flex items-center gap-3 transition-colors"
            style="background: rgba(0,0,0,0.22); border-color: var(--border-subtle, rgba(255,255,255,0.09));">
            <div class="w-12 h-11 rounded-lg border bg-black/30 overflow-hidden relative shrink-0 flex items-center justify-center"
              style="border-color: var(--border-subtle, rgba(255,255,255,0.12));"
              x-data="{ loaded: false }"
              x-init="$nextTick(() => { if ($refs.qImg?.complete && $refs.qImg?.naturalWidth > 0) loaded = true; })">
              <template x-if="item.previewUrl">
                <div class="relative w-full h-full flex items-center justify-center">
                  <div x-show="!loaded" class="absolute inset-0 flex items-center justify-center pointer-events-none">
                    ${renderSatelliteRing('w-4 h-4')}
                  </div>
                  <img x-ref="qImg" :src="item.previewUrl"
                    class="w-full h-full object-contain transition-opacity duration-150"
                    :class="loaded ? 'opacity-100' : 'opacity-0'"
                    @load="loaded = true" @error="loaded = true"
                    loading="lazy" decoding="async"
                    :style="item.avatarTransform || ''" alt="" />
                </div>
              </template>
              <template x-if="!item.previewUrl">
                <span class="font-title text-base font-bold opacity-80"
                  style="color: var(--wiki-accent, #C8AA6E);"
                  x-text="(item.name || '?').charAt(0).toUpperCase()"></span>
              </template>
              <template x-if="item.isGif">
                <span class="absolute bottom-0 inset-x-0 text-center text-[8px] font-mono font-bold bg-black/80 text-white uppercase">GIF</span>
              </template>
            </div>

            <div class="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_165px] gap-2">
              <input type="text" x-model="item.name" :disabled="$store.tierlist.isProcessingBatch"
                placeholder="Nombre del personaje..."
                class="no-multiline form-input w-full !py-1.5 text-xs" />
              <input type="text" x-model="item.role" :disabled="$store.tierlist.isProcessingBatch"
                placeholder="Rol o categoría..."
                class="no-multiline form-input w-full !py-1.5 text-xs"
                title="Rol, franquicia o categoría" />
            </div>

            <span class="hidden sm:inline text-[10px] font-mono opacity-60 shrink-0 w-12 text-right"
              x-text="item.sizeKB > 0 ? \`\${item.sizeKB} KB\` : 'Pack'"></span>

            <button type="button" :disabled="$store.tierlist.isProcessingBatch"
              @click="$store.tierlist.removeBatchGuestItem(item.id)"
              class="wiki-flat-btn !p-1.5 !text-rose-400 hover:!text-rose-300 shrink-0 disabled:opacity-40"
              title="Descartar este elemento">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </template>
      </div>
    </div>

    <!-- Pie de modal limpio -->
    <footer class="px-5 sm:px-6 py-3.5 border-t flex items-center justify-between gap-3 flex-wrap shrink-0"
      style="border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, #1c1f28);">
      <!-- Lado izquierdo: Convertir en ficha oficial (edición), estado de persistencia (nuevo) o conteo (lote) -->
      <div class="min-w-0">
        <template x-if="$store.tierlist.guestModalMode !== 'batch' && $store.tierlist.editingGuestId">
          <button type="button" @click="$store.tierlist.promoteGuestToOfficial($store.tierlist.editingGuestId)"
            class="wiki-flat-btn !py-1.5 !px-2.5 text-xs !text-emerald-400 hover:!text-emerald-300"
            title="Convertir este invitado en una ficha oficial permanente guardada en tu colección">
            <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
            <span>Convertir en ficha oficial</span>
          </button>
        </template>

        <template x-if="$store.tierlist.guestModalMode !== 'batch' && !$store.tierlist.editingGuestId">
          <span class="text-[11px] inline-flex items-center gap-1.5"
            style="color: var(--text-secondary, #94a3b8);"
            :title="$store.settings.persistGuestCharacters
              ? 'Se guarda en tu navegador y persiste aunque recargues la página.'
              : 'Solo existirá durante esta sesión. Puedes activar la memoria permanente en Configuración ➔ Tier List y Sistema.'">
            <span class="w-1.5 h-1.5 rounded-full shrink-0"
              :class="$store.settings.persistGuestCharacters ? 'bg-emerald-400' : 'bg-amber-400'"></span>
            <span x-text="$store.settings.persistGuestCharacters ? 'Guardado en navegador' : 'Solo esta sesión'"></span>
          </span>
        </template>

        <template x-if="$store.tierlist.guestModalMode === 'batch'">
          <span class="text-xs font-mono" style="color: var(--text-secondary, #94a3b8);"
            x-text="\`\${$store.tierlist.batchGuestsQueue.length} \${$store.tierlist.batchGuestsQueue.length === 1 ? 'operativo listo' : 'operativos listos'}\`"></span>
        </template>
      </div>

      <!-- Lado derecho: Acciones -->
      <div class="flex items-center gap-2 ml-auto">
        <button type="button" :disabled="$store.tierlist.isProcessingBatch"
          @click="$store.tierlist.closeAddGuestModal()"
          class="wiki-flat-btn !px-3.5 !py-2 text-xs disabled:opacity-40">
          Cancelar
        </button>

        <template x-if="$store.tierlist.guestModalMode !== 'batch'">
          <button type="button" @click="$store.tierlist.createGuestCharacter()"
            :disabled="!($store.tierlist.guestForm.name || '').trim()"
            class="souls-btn souls-btn-primary text-xs px-4 py-2 font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer">
            <i data-lucide="check" class="w-3.5 h-3.5"></i>
            <span x-text="$store.tierlist.editingGuestId ? 'Guardar cambios' : 'Añadir al banco'"></span>
          </button>
        </template>

        <template x-if="$store.tierlist.guestModalMode === 'batch'">
          <button type="button"
            :disabled="$store.tierlist.isProcessingBatch || $store.tierlist.batchGuestsQueue.length === 0"
            @click="$store.tierlist.confirmBatchGuestsImport()"
            class="souls-btn souls-btn-primary text-xs px-4 py-2 font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer">
            <i data-lucide="image-plus" class="w-3.5 h-3.5"></i>
            <span x-text="$store.tierlist.guestForm.scope === 'global'
              ? \`Añadir a todas (\${$store.tierlist.batchGuestsQueue.length})\`
              : \`Añadir a esta lista (\${$store.tierlist.batchGuestsQueue.length})\`"></span>
          </button>
        </template>
      </div>
    </footer>
  </div>
</div>
`;
}
