/**
 * @file src/ui/modals/modalExport.ts
 * Modal unificado de exportación de ficha (layout editorial 2 columnas al estilo Tier List):
 *  - Izquierda: vista previa completa y en vivo de la ficha
 *  - Derecha: controles organizados (Contenido, Estilo, Fondo de ficha, Formato y Nitidez)
 *  - Pestañas: Imagen PNG / WebP · PDF con Imágenes · Archivo JSON (solo JSON en Ficha B)
 */

import { renderSatelliteRing } from '@ui/components/satelliteRing';

export function renderModalExport(): string {
  return `<!-- ==============================================================
     MODAL UNIFICADO DE EXPORTACIÓN DE FICHA (2 COLUMNAS · SNAPDOM + PDF-LIB)
     ============================================================== -->
<div id="export-modal"
  x-data
  x-show="$store.app.showExportModal"
  x-cloak
  x-transition:enter="transition ease-out duration-150"
  x-transition:enter-start="opacity-0"
  x-transition:enter-end="opacity-100"
  x-transition:leave="transition ease-in duration-100"
  x-transition:leave-start="opacity-100"
  x-transition:leave-end="opacity-0"
  class="fixed inset-0 z-[100050] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm"
  role="dialog"
  aria-modal="true"
  aria-labelledby="export-modal-title"
  @keydown.escape.window="$store.app.closeExportModal()"
  @click.self="$store.app.closeExportModal()">

  <div data-protect-contrast="true"
    class="relative w-full max-w-5xl max-h-[92dvh] rounded-xl border shadow-2xl overflow-hidden flex flex-col"
    style="background-color: var(--wiki-bg-canvas, var(--bg-panel, #14161d)); border-color: var(--wiki-border-strong, var(--border-custom, rgba(255,255,255,0.12))); color: var(--wiki-text-main, var(--text-primary, #eef0f6));"
    @click.stop>

    <!-- Cabecera limpia + pestañas de formato -->
    <div class="px-5 pt-3.5 border-b shrink-0 space-y-2.5"
      style="border-color: var(--wiki-border, var(--border-subtle, rgba(255,255,255,0.08))); background-color: var(--wiki-bg-elevated, var(--bg-panel-elevated, #1c1f28));">

      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <svg class="w-5 h-5 shrink-0" style="color: var(--wiki-accent, var(--accent, #C8AA6E));" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h2 id="export-modal-title"
                class="text-base sm:text-lg font-bold truncate m-0 leading-tight"
                style="font-family: var(--font-wiki-serif, var(--font-display, serif)); color: var(--wiki-text-main, var(--text-primary));"
                x-text="$store.app.exportTargetChar?.name || 'Personaje sin nombre'">
              </h2>
              <span x-show="$store.app.exportTargetChar?.meta?.universe"
                class="text-[10.5px] font-mono px-2 py-0.5 rounded bg-white/5"
                style="color: var(--wiki-text-muted, var(--text-secondary));"
                x-text="$store.app.exportTargetChar?.meta?.universe || ''">
              </span>
            </div>
            <p class="text-[11.5px] m-0 mt-0.5 truncate" style="color: var(--wiki-text-muted, var(--text-secondary));">
              Exportar Ficha · Captura fiel con colores, formato enriquecido y emojis
            </p>
          </div>
        </div>

        <button type="button"
          @click="$store.app.closeExportModal()"
          class="wiki-flat-btn !p-1.5 shrink-0"
          title="Cerrar (Esc)"
          aria-label="Cerrar ventana de exportación">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <!-- Pestañas limpias con línea inferior (sin cajas) -->
      <div class="flex items-center gap-4 overflow-x-auto" role="tablist" aria-label="Formato de exportación">
        <button type="button"
          x-show="$store.app.exportTargetChar?.sheetType !== 'classic'"
          role="tab"
          :aria-selected="$store.app.exportModalTab === 'image'"
          @click="$store.app.setExportModalTab('image')"
          class="py-2 text-xs font-semibold border-b-2 -mb-[1px] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          :style="$store.app.exportModalTab === 'image'
            ? { borderBottomColor: 'var(--wiki-accent, var(--accent, #C8AA6E))', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
            : { borderBottomColor: 'transparent', color: 'var(--wiki-text-muted, var(--text-secondary))' }">
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
          <span>Imagen PNG</span>
        </button>

        <button type="button"
          x-show="$store.app.exportTargetChar?.sheetType !== 'classic'"
          role="tab"
          :aria-selected="$store.app.exportModalTab === 'pdf'"
          @click="$store.app.setExportModalTab('pdf')"
          class="py-2 text-xs font-semibold border-b-2 -mb-[1px] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          :style="$store.app.exportModalTab === 'pdf'
            ? { borderBottomColor: 'var(--wiki-accent, var(--accent, #C8AA6E))', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
            : { borderBottomColor: 'transparent', color: 'var(--wiki-text-muted, var(--text-secondary))' }">
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <path d="M8 13h2a2 2 0 0 1 0 4H8v-4z" />
            <path d="M14 13v4" />
          </svg>
          <span>PDF con Imágenes</span>
        </button>

        <button type="button"
          role="tab"
          :aria-selected="$store.app.exportModalTab === 'json'"
          @click="$store.app.setExportModalTab('json')"
          class="py-2 text-xs font-semibold border-b-2 -mb-[1px] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          :style="$store.app.exportModalTab === 'json'
            ? { borderBottomColor: 'var(--wiki-accent, var(--accent, #C8AA6E))', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
            : { borderBottomColor: 'transparent', color: 'var(--wiki-text-muted, var(--text-secondary))' }">
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="12" y1="18" x2="12" y2="12" />
            <polyline points="9 15 12 12 15 15" />
          </svg>
          <span>Archivo JSON</span>
        </button>
      </div>
    </div>

    <!-- ============================================================
         PESTAÑA 1: IMAGEN PNG / WEBP (2 COLUMNAS: PREVIEW + OPCIONES)
         ============================================================ -->
    <div x-show="$store.app.exportModalTab === 'image'"
      data-export-image-layout="split"
      class="flex-1 min-h-0 flex flex-col overflow-hidden">

      <div class="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden">

        <!-- Izquierda: Vista previa real y completa de la ficha -->
        <div class="lg:col-span-7 xl:col-span-8 max-h-[42vh] lg:max-h-none shrink-0 lg:shrink flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r"
          style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); background: rgba(0, 0, 0, 0.34);">

          <!-- Barra de estado de la vista previa -->
          <div class="px-4 py-2 border-b flex items-center justify-between gap-2 text-[11px] font-mono shrink-0"
            style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); color: var(--wiki-text-muted, #94a3b8);">
            <div class="flex items-center gap-2 min-w-0">
              <span>Vista previa</span>
              <span x-show="$store.app.exportImageMeta.width > 0 && !$store.app.exportImageLoading"
                class="px-2 py-0.5 rounded bg-white/5 text-[10px] truncate"
                x-text="$store.app.exportImageMeta.width + '×' + $store.app.exportImageMeta.height + ' px · ~' + $store.app.exportImageMeta.sizeKb + ' KB'"></span>
            </div>
            <button type="button"
              @click="$store.app.refreshExportImagePreview()"
              :disabled="$store.app.exportImageLoading"
              class="wiki-flat-btn !px-2 !py-0.5 text-[10.5px] font-mono disabled:opacity-40"
              title="Regenerar vista previa">
              <svg class="w-3 h-3" :class="$store.app.exportImageLoading ? 'animate-spin' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
              <span>Actualizar</span>
            </button>
          </div>

          <!-- Lienzo de vista previa con encaje completo o scroll limpio -->
          <div class="flex-1 min-h-0 overflow-auto custom-scrollbar p-4 flex items-start justify-center relative"
            :style="$store.app.exportImageBackground === 'transparent'
              ? { backgroundImage: 'linear-gradient(45deg, rgba(255,255,255,0.05) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.05) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.05) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.05) 75%)', backgroundSize: '16px 16px', backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px' }
              : {}">

            <div x-show="$store.app.exportImageLoading"
              class="my-auto py-12 text-center space-y-2.5 text-xs font-mono"
              style="color: var(--wiki-text-muted, #94a3b8);">
              ${renderSatelliteRing('w-7 h-7', 'mx-auto')}
              <p class="m-0">Capturando ficha fiel con colores, formato y emojis...</p>
            </div>

            <div x-show="!$store.app.exportImageLoading && $store.app.exportImageError"
              class="my-auto p-4 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-200 text-xs font-mono max-w-md text-center space-y-2.5">
              <p class="m-0 font-semibold" x-text="$store.app.exportImageError"></p>
              <button type="button" @click="$store.app.refreshExportImagePreview()" class="souls-btn souls-btn-primary text-xs">
                Reintentar
              </button>
            </div>

            <img x-show="!$store.app.exportImageLoading && !$store.app.exportImageError && $store.app.exportImagePreviewUrl"
              :src="$store.app.exportImagePreviewUrl"
              :alt="'Imagen exportada de ' + ($store.app.exportTargetChar?.name || 'Ficha')"
              class="max-w-full h-auto block rounded-lg shadow-2xl border border-white/10" />
          </div>
        </div>

        <!-- Derecha: Todas las opciones agrupadas como en Tier List -->
        <div class="lg:col-span-5 xl:col-span-4 flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-5">

          <!-- 1. Contenido -->
          <div class="space-y-2">
            <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
              style="color: var(--wiki-text-muted, #94a3b8);">
              Contenido
            </span>
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button"
                @click="$store.app.setExportImagePreset('complete')"
                class="px-2.5 py-2 rounded-lg text-center transition-colors cursor-pointer space-y-0.5 hover:bg-white/[0.06]"
                :style="$store.app.exportImagePreset === 'complete'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                <span class="block text-xs font-semibold">Ficha Completa</span>
                <span class="block text-[9.5px] opacity-75">Dossier entero</span>
              </button>

              <button type="button"
                @click="$store.app.setExportImagePreset('compact')"
                class="px-2.5 py-2 rounded-lg text-center transition-colors cursor-pointer space-y-0.5 hover:bg-white/[0.06]"
                :style="$store.app.exportImagePreset === 'compact'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                <span class="block text-xs font-semibold">Tarjeta Resumida</span>
                <span class="block text-[9.5px] opacity-75">Compacta social</span>
              </button>
            </div>
          </div>

          <!-- 2. Estilo / Paleta -->
          <div class="space-y-2">
            <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
              style="color: var(--wiki-text-muted, #94a3b8);">
              Estilo de ficha
            </span>
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button" data-export-image-theme="theme"
                @click="$store.app.setExportImageTheme('theme')"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="$store.app.exportImageTheme === 'theme'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                Tema Actual
              </button>

              <button type="button" data-export-image-theme="dark"
                @click="$store.app.setExportImageTheme('dark')"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="$store.app.exportImageTheme === 'dark'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                Oscuro
              </button>

              <button type="button" data-export-image-theme="light"
                @click="$store.app.setExportImageTheme('light')"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="$store.app.exportImageTheme === 'light'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                Papel Claro
              </button>
            </div>
          </div>

          <!-- 3. Fondo de la lámina (Fondo de ficha / Sólido / Sin fondo) -->
          <div class="space-y-2">
            <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
              style="color: var(--wiki-text-muted, #94a3b8);">
              Fondo
            </span>
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button" data-export-image-bg="sheet"
                @click="$store.app.setExportImageBackground('sheet')"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="($store.app.exportImageBackground || 'sheet') === 'sheet'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                De la ficha
              </button>

              <button type="button" data-export-image-bg="solid"
                @click="$store.app.setExportImageBackground('solid')"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="$store.app.exportImageBackground === 'solid'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                Sólido
              </button>

              <button type="button" data-export-image-bg="transparent"
                @click="$store.app.setExportImageBackground('transparent')"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="$store.app.exportImageBackground === 'transparent'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                Sin fondo
              </button>
            </div>
            <p class="text-[10.5px] m-0 opacity-75 leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">
              «De la ficha» usa tu imagen de fondo o cuadrícula configurada en Fondo de ficha.
            </p>
          </div>

          <!-- 4. Formato de salida -->
          <div class="space-y-2">
            <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
              style="color: var(--wiki-text-muted, #94a3b8);">
              Formato de salida
            </span>
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" data-export-image-format="png"
                @click="$store.app.setExportImageFormat('png')"
                class="px-2.5 py-2 rounded-lg text-center transition-colors cursor-pointer space-y-0.5 hover:bg-white/[0.06]"
                :style="($store.app.exportImageFormat || 'png') === 'png'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                <span class="block text-xs font-mono font-bold">PNG</span>
                <span class="block text-[9.5px] opacity-75">Sin pérdida</span>
              </button>

              <button type="button" data-export-image-format="webp"
                @click="$store.app.setExportImageFormat('webp')"
                class="px-2.5 py-2 rounded-lg text-center transition-colors cursor-pointer space-y-0.5 hover:bg-white/[0.06]"
                :style="$store.app.exportImageFormat === 'webp'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                <span class="block text-xs font-mono font-bold">WebP</span>
                <span class="block text-[9.5px] opacity-75">Ligero HD</span>
              </button>
            </div>
          </div>

          <!-- 5. Nitidez / Escala -->
          <div class="space-y-2">
            <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
              style="color: var(--wiki-text-muted, #94a3b8);">
              Nitidez / Escala
            </span>
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button" @click="$store.app.setExportImageScale(1)"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer space-y-0.5 hover:bg-white/[0.06]"
                :style="$store.app.exportImageScale === 1
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                <span class="block text-xs font-mono font-bold">1x</span>
                <span class="block text-[9.5px] opacity-75">Estándar</span>
              </button>

              <button type="button" @click="$store.app.setExportImageScale(2)"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer space-y-0.5 hover:bg-white/[0.06]"
                :style="($store.app.exportImageScale || 2) === 2
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                <span class="block text-xs font-mono font-bold">2x</span>
                <span class="block text-[9.5px] opacity-75">Retina HD</span>
              </button>

              <button type="button" @click="$store.app.setExportImageScale(3)"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer space-y-0.5 hover:bg-white/[0.06]"
                :style="$store.app.exportImageScale === 3
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                <span class="block text-xs font-mono font-bold">3x</span>
                <span class="block text-[9.5px] opacity-75">Ultra 4K</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      <!-- Pie de acciones Imagen -->
      <div class="px-5 py-3 border-t flex flex-wrap items-center justify-between gap-3 shrink-0"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); background-color: var(--wiki-bg-elevated, var(--bg-panel-elevated));">
        <p class="text-[11.5px] m-0" style="color: var(--wiki-text-muted, var(--text-secondary));">
          Captura fiel con colores del tema, texto enriquecido, fuentes locales y emojis.
        </p>
        <div class="flex items-center gap-2 ml-auto">
          <button type="button"
            @click="$store.app.copyExportImage()"
            :disabled="$store.app.exportImageLoading"
            class="souls-btn text-xs">
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            <span>Copiar Imagen</span>
          </button>

          <button type="button"
            @click="$store.app.downloadExportImage()"
            :disabled="$store.app.exportImageLoading"
            class="souls-btn souls-btn-primary text-xs">
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span x-text="$store.app.exportImageFormat === 'webp' ? 'Descargar WebP' : 'Descargar PNG'">Descargar PNG</span>
          </button>
        </div>
      </div>
    </div>

    <!-- ============================================================
         PESTAÑA 2: PDF SIN PÉRDIDA (2 COLUMNAS: PREVIEW + OPCIONES)
         ============================================================ -->
    <div x-show="$store.app.exportModalTab === 'pdf'"
      class="flex-1 min-h-0 flex flex-col overflow-hidden">

      <div class="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden">

        <!-- Izquierda: Vista previa PDF -->
        <div class="lg:col-span-7 xl:col-span-8 max-h-[42vh] lg:max-h-none shrink-0 lg:shrink flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r"
          style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); background: rgba(0, 0, 0, 0.34);">

          <div class="px-4 py-2 border-b flex items-center justify-between gap-2 text-[11px] font-mono shrink-0"
            style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); color: var(--wiki-text-muted, #94a3b8);">
            <div class="flex items-center gap-2 min-w-0">
              <span>Vista previa PDF</span>
              <span x-show="$store.app.exportPdfPageCount > 0 && !$store.app.exportPdfLoading"
                class="px-2 py-0.5 rounded bg-white/5 text-[10px]"
                x-text="$store.app.exportPdfPageCount + ($store.app.exportPdfPageCount === 1 ? ' lámina' : ' páginas')"></span>
            </div>
            <button type="button"
              @click="$store.app.refreshExportPdfPreview()"
              :disabled="$store.app.exportPdfLoading"
              class="wiki-flat-btn !px-2 !py-0.5 text-[10.5px] font-mono disabled:opacity-40"
              title="Regenerar vista previa del PDF">
              <svg class="w-3 h-3" :class="$store.app.exportPdfLoading ? 'animate-spin' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
              <span>Actualizar</span>
            </button>
          </div>

          <div class="flex-1 min-h-0 overflow-auto custom-scrollbar p-4 flex flex-col items-center">
            <div x-show="$store.app.exportPdfLoading"
              class="my-auto py-12 text-center space-y-2.5 text-xs font-mono"
              style="color: var(--wiki-text-muted, #94a3b8);">
              ${renderSatelliteRing('w-7 h-7', 'mx-auto')}
              <p class="m-0">Capturando ficha en lámina PDF sin pérdida...</p>
            </div>

            <div x-show="!$store.app.exportPdfLoading && $store.app.exportPdfError"
              class="my-auto p-4 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-200 text-xs font-mono max-w-md text-center space-y-2.5">
              <p class="m-0 font-semibold" x-text="$store.app.exportPdfError"></p>
              <button type="button" @click="$store.app.refreshExportPdfPreview()" class="souls-btn souls-btn-primary text-xs">
                Reintentar
              </button>
            </div>

            <div x-show="!$store.app.exportPdfLoading && !$store.app.exportPdfError && $store.app.exportPdfPreviews.length > 0"
              class="w-full space-y-4">
              <template x-for="(pageUrl, pIdx) in $store.app.exportPdfPreviews" :key="pIdx">
                <img :src="pageUrl"
                  :alt="'Página ' + (pIdx + 1) + ' del PDF'"
                  class="max-w-full h-auto block mx-auto rounded-lg shadow-2xl border border-white/10" />
              </template>
            </div>
          </div>
        </div>

        <!-- Derecha: Opciones PDF -->
        <div class="lg:col-span-5 xl:col-span-4 flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-5">

          <!-- 1. Estilo -->
          <div class="space-y-2">
            <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
              style="color: var(--wiki-text-muted, #94a3b8);">
              Estilo de lámina
            </span>
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button"
                @click="$store.app.setExportPdfTheme('theme')"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="$store.app.exportPdfTheme === 'theme'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                Tema Actual
              </button>
              <button type="button"
                @click="$store.app.setExportPdfTheme('light')"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="$store.app.exportPdfTheme === 'light'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                Editorial Claro
              </button>
              <button type="button"
                @click="$store.app.setExportPdfTheme('dark')"
                class="px-2 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="$store.app.exportPdfTheme === 'dark'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                Oscuro
              </button>
            </div>
          </div>

          <!-- 2. Fondo -->
          <div class="space-y-2">
            <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
              style="color: var(--wiki-text-muted, #94a3b8);">
              Fondo
            </span>
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" data-export-pdf-bg="sheet"
                @click="$store.app.setExportPdfBackground('sheet')"
                class="px-2.5 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="($store.app.exportPdfBackground || 'sheet') === 'sheet'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                De la ficha
              </button>
              <button type="button" data-export-pdf-bg="solid"
                @click="$store.app.setExportPdfBackground('solid')"
                class="px-2.5 py-2 rounded-lg text-center transition-colors cursor-pointer text-[11px] font-semibold hover:bg-white/[0.06]"
                :style="$store.app.exportPdfBackground === 'solid'
                  ? { background: 'color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent)', color: 'var(--wiki-accent, var(--accent, #C8AA6E))' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'var(--wiki-text-muted, #94a3b8)' }">
                Sólido
              </button>
            </div>
          </div>

          <!-- 3. Imágenes -->
          <div class="pt-2 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
            <label class="flex items-center justify-between gap-2 py-1.5 text-xs cursor-pointer select-none"
              style="color: var(--wiki-text-main, var(--text-primary));">
              <span>Incluir retratos, galería e ítems</span>
              <input type="checkbox"
                class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 cursor-pointer"
                :checked="$store.app.exportPdfIncludeImages"
                @change="$store.app.toggleExportPdfImages()" />
            </label>
          </div>
        </div>
      </div>

      <!-- Pie de descarga PDF -->
      <div class="px-5 py-3 border-t flex flex-wrap items-center justify-between gap-3 shrink-0"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); background-color: var(--wiki-bg-elevated, var(--bg-panel-elevated));">
        <p class="text-[11.5px] m-0" style="color: var(--wiki-text-muted, var(--text-secondary));">
          Lámina PDF sin pérdida conservando colores, negritas, cursivas, fondo y emojis.
        </p>
        <button type="button"
          @click="$store.app.downloadExportPdf()"
          :disabled="$store.app.exportPdfLoading"
          class="souls-btn souls-btn-primary text-xs ml-auto">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>Descargar PDF</span>
        </button>
      </div>
    </div>

    <!-- ============================================================
         PESTAÑA 3: RESPALDO JSON DE FICHA
         ============================================================ -->
    <div x-show="$store.app.exportModalTab === 'json'" class="flex-1 p-5 sm:p-7 overflow-y-auto">
      <div class="max-w-xl mx-auto rounded-xl border p-5 sm:p-6 space-y-4"
        style="background-color: var(--wiki-bg-elevated, var(--bg-panel-elevated)); border-color: var(--wiki-border-strong, var(--border-custom));">
        <div>
          <span class="block text-[11px] font-mono uppercase tracking-widest mb-1"
            style="color: var(--wiki-accent, var(--accent));">Respaldo Portable</span>
          <h3 class="text-base sm:text-lg font-bold m-0"
            style="font-family: var(--font-wiki-serif, serif); color: var(--wiki-text-main, var(--text-primary));">
            Exportar Ficha en JSON
          </h3>
          <p class="text-xs sm:text-sm mt-1.5 leading-relaxed m-0"
            style="color: var(--wiki-text-muted, var(--text-secondary));">
            Guarda todos los datos editables de esta ficha —incluyendo pestañas personalizadas, relaciones, citas y retratos— para restaurarla o compartirla con otro usuario de Where's my Ficha.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5 pt-2">
          <button type="button" @click="$store.app.copyTargetJSON()" class="souls-btn text-xs sm:text-sm">
            Copiar JSON
          </button>
          <button type="button" @click="$store.app.exportTargetJSON()" class="souls-btn souls-btn-primary text-xs sm:text-sm">
            Descargar .json
          </button>
        </div>
      </div>
    </div>

  </div>
</div>`;
}
