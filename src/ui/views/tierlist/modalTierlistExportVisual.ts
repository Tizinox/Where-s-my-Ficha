/**
 * @file src/ui/views/tierlist/modalTierlistExportVisual.ts
 * Modal editorial de exportación visual (PNG / WebP / PDF lossless) con vista previa en vivo
 * impulsado por @zumer/snapdom + pdf-lib.
 */

import { renderSatelliteRing } from '@ui/components/satelliteRing';

export function renderModalTierlistExportVisual(): string {
  return `<!-- Modal de Exportación Visual de Tier List (PNG / WebP / PDF) -->
<div id="tierlist-export-visual-modal"
  class="fixed inset-0 z-[100025] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm"
  x-show="$store.tierlist.showExportVisualModal" x-cloak
  x-transition:enter="transition ease-out duration-150"
  x-transition:enter-start="opacity-0"
  x-transition:enter-end="opacity-100"
  x-transition:leave="transition ease-in duration-100"
  x-transition:leave-start="opacity-100"
  x-transition:leave-end="opacity-0"
  @keydown.escape.window="$store.tierlist.closeExportVisualModal()"
  @click.self="$store.tierlist.closeExportVisualModal()"
  role="dialog" aria-modal="true" aria-labelledby="tierlist-export-visual-title">

  <div data-protect-contrast="true"
    class="relative w-full max-w-5xl max-h-[92dvh] rounded-xl border shadow-2xl overflow-hidden flex flex-col"
    style="background: var(--bg-panel, #14161d); border-color: var(--border-custom, rgba(255,255,255,0.12)); color: var(--text-primary, #eef0f6);"
    @click.stop>

    <!-- Cabecera -->
    <div class="px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0"
      style="background: var(--bg-panel-elevated, #1c1f28); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
      <div class="flex items-center gap-3 min-w-0">
        <span class="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0"
          style="background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 12%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 35%, transparent); color: var(--wiki-accent, var(--accent, #C8AA6E));">
          <i data-lucide="camera" class="w-4 h-4"></i>
        </span>
        <div class="min-w-0">
          <h3 id="tierlist-export-visual-title"
            class="font-title text-lg font-bold uppercase tracking-wider leading-tight truncate"
            style="color: var(--text-primary, #eef0f6);">
            Exportar Imagen / PDF
          </h3>
          <p class="text-xs truncate mt-0.5" style="color: var(--text-secondary, #94a3b8);">
            <span class="font-semibold" style="color: var(--wiki-accent, var(--accent, #C8AA6E));"
              x-text="$store.tierlist.title || 'Tier List'"></span>
            <span> · Captura fiel sin deformaciones</span>
          </p>
        </div>
      </div>

      <button type="button" @click="$store.tierlist.closeExportVisualModal()"
        class="wiki-flat-btn !p-1.5 shrink-0" title="Cerrar" aria-label="Cerrar exportación visual">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>

    <!-- Cuerpo en 2 columnas: Vista previa + Configuración -->
    <div class="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden">

      <!-- Izquierda: Vista previa real -->
      <div class="lg:col-span-7 xl:col-span-8 max-h-[38vh] lg:max-h-none shrink-0 lg:shrink flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r"
        style="border-color: var(--border-subtle, rgba(255,255,255,0.08)); background: rgba(0, 0, 0, 0.32);">

        <!-- Barra de estado de vista previa -->
        <div class="px-4 py-2 border-b flex items-center justify-between gap-2 text-[11px] font-mono shrink-0"
          style="border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);">
          <div class="flex items-center gap-2 min-w-0">
            <span>Vista previa</span>
            <template x-if="$store.tierlist.exportVisualMeta">
              <span class="px-2 py-0.5 rounded bg-white/5 text-[10px] truncate"
                x-text="$store.tierlist.exportVisualMeta"></span>
            </template>
          </div>
          <button type="button"
            @click="$store.tierlist.refreshExportVisualPreview()"
            :disabled="$store.tierlist.exportVisualBusy"
            class="wiki-flat-btn !px-2 !py-0.5 text-[10.5px] font-mono disabled:opacity-40">
            <i data-lucide="refresh-cw" class="w-3 h-3" :class="$store.tierlist.exportVisualBusy ? 'animate-spin' : ''"></i>
            <span>Actualizar</span>
          </button>
        </div>

        <!-- Lienzo de vista previa -->
        <div class="flex-1 min-h-0 overflow-auto custom-scrollbar p-4 flex items-center justify-center relative"
          :style="$store.tierlist.exportVisualBackground === 'transparent' && $store.tierlist.exportVisualFormat !== 'pdf'
            ? 'background-image: linear-gradient(45deg, rgba(255,255,255,0.05) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.05) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.05) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.05) 75%); background-size: 16px 16px; background-position: 0 0, 0 8px, 8px -8px, -8px 0px;'
            : ''">

          <template x-if="$store.tierlist.exportVisualPreviewUrl">
            <img :src="$store.tierlist.exportVisualPreviewUrl"
              alt="Vista previa de exportación de Tier List"
              class="max-w-full max-h-full object-contain rounded-lg shadow-2xl border border-white/10 transition-opacity"
              :class="$store.tierlist.exportVisualBusy ? 'opacity-50' : 'opacity-100'" />
          </template>

          <template x-if="!$store.tierlist.exportVisualPreviewUrl && !$store.tierlist.exportVisualError">
            <div class="py-10 text-center space-y-2.5 text-xs font-mono" style="color: var(--text-secondary, #94a3b8);">
              ${renderSatelliteRing('w-7 h-7', 'mx-auto')}
              <p class="m-0">Generando vista previa fiel del tablero...</p>
            </div>
          </template>

          <template x-if="$store.tierlist.exportVisualError">
            <div class="p-4 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-200 text-xs font-mono max-w-md text-center space-y-2">
              <p class="m-0 font-semibold">No se pudo generar la vista previa</p>
              <p class="m-0 opacity-80" x-text="$store.tierlist.exportVisualError"></p>
            </div>
          </template>
        </div>
      </div>

      <!-- Derecha: Opciones limpias -->
      <div class="lg:col-span-5 xl:col-span-4 flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-5">

        <!-- 1. Formato -->
        <div class="space-y-2">
          <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
            style="color: var(--text-secondary, #94a3b8);">
            Formato de salida
          </span>
          <div class="grid grid-cols-3 gap-1.5">
            <button type="button" data-visual-format="png"
              @click="$store.tierlist.setExportVisualOption('format', 'png')"
              class="px-2.5 py-2 rounded-lg border text-center transition-colors cursor-pointer space-y-0.5"
              :style="$store.tierlist.exportVisualFormat === 'png'
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent); border-color: var(--wiki-accent, var(--accent, #C8AA6E)); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);'">
              <span class="block text-xs font-mono font-bold">PNG</span>
              <span class="block text-[9.5px] opacity-75">Sin pérdida</span>
            </button>

            <button type="button" data-visual-format="webp"
              @click="$store.tierlist.setExportVisualOption('format', 'webp')"
              class="px-2.5 py-2 rounded-lg border text-center transition-colors cursor-pointer space-y-0.5"
              :style="$store.tierlist.exportVisualFormat === 'webp'
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent); border-color: var(--wiki-accent, var(--accent, #C8AA6E)); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);'">
              <span class="block text-xs font-mono font-bold">WebP</span>
              <span class="block text-[9.5px] opacity-75">Ligero HD</span>
            </button>

            <button type="button" data-visual-format="pdf"
              @click="$store.tierlist.setExportVisualOption('format', 'pdf')"
              class="px-2.5 py-2 rounded-lg border text-center transition-colors cursor-pointer space-y-0.5"
              :style="$store.tierlist.exportVisualFormat === 'pdf'
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent); border-color: var(--wiki-accent, var(--accent, #C8AA6E)); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);'">
              <span class="block text-xs font-mono font-bold">PDF</span>
              <span class="block text-[9.5px] opacity-75">Lámina fiel</span>
            </button>
          </div>
        </div>

        <!-- 2. Resolución / Nitidez -->
        <div class="space-y-2">
          <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
            style="color: var(--text-secondary, #94a3b8);">
            Nitidez / Escala
          </span>
          <div class="grid grid-cols-3 gap-1.5">
            <button type="button" data-visual-scale="1"
              @click="$store.tierlist.setExportVisualOption('scale', 1)"
              class="px-2.5 py-2 rounded-lg border text-center transition-colors cursor-pointer space-y-0.5"
              :style="$store.tierlist.exportVisualScale === 1
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent); border-color: var(--wiki-accent, var(--accent, #C8AA6E)); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);'">
              <span class="block text-xs font-mono font-bold">1x</span>
              <span class="block text-[9.5px] opacity-75">Estándar</span>
            </button>

            <button type="button" data-visual-scale="2"
              @click="$store.tierlist.setExportVisualOption('scale', 2)"
              class="px-2.5 py-2 rounded-lg border text-center transition-colors cursor-pointer space-y-0.5"
              :style="$store.tierlist.exportVisualScale === 2
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent); border-color: var(--wiki-accent, var(--accent, #C8AA6E)); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);'">
              <span class="block text-xs font-mono font-bold">2x</span>
              <span class="block text-[9.5px] opacity-75">Retina HD</span>
            </button>

            <button type="button" data-visual-scale="3"
              @click="$store.tierlist.setExportVisualOption('scale', 3)"
              class="px-2.5 py-2 rounded-lg border text-center transition-colors cursor-pointer space-y-0.5"
              :style="$store.tierlist.exportVisualScale === 3
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent); border-color: var(--wiki-accent, var(--accent, #C8AA6E)); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);'">
              <span class="block text-xs font-mono font-bold">3x</span>
              <span class="block text-[9.5px] opacity-75">Ultra 4K</span>
            </button>
          </div>
        </div>

        <!-- 3. Fondo -->
        <div class="space-y-2">
          <span class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
            style="color: var(--text-secondary, #94a3b8);">
            Fondo
          </span>
          <div class="grid grid-cols-3 gap-1.5">
            <button type="button" data-visual-bg="current"
              @click="$store.tierlist.setExportVisualOption('background', 'current')"
              class="px-2 py-2 rounded-lg border text-center transition-colors cursor-pointer text-[11px] font-mono font-semibold"
              :style="$store.tierlist.exportVisualBackground === 'current'
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent); border-color: var(--wiki-accent, var(--accent, #C8AA6E)); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);'">
              Actual
            </button>

            <button type="button" data-visual-bg="theme"
              @click="$store.tierlist.setExportVisualOption('background', 'theme')"
              class="px-2 py-2 rounded-lg border text-center transition-colors cursor-pointer text-[11px] font-mono font-semibold"
              :style="$store.tierlist.exportVisualBackground === 'theme'
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent); border-color: var(--wiki-accent, var(--accent, #C8AA6E)); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);'">
              Sólido
            </button>

            <button type="button" data-visual-bg="transparent"
              :disabled="$store.tierlist.exportVisualFormat === 'pdf'"
              @click="$store.tierlist.setExportVisualOption('background', 'transparent')"
              class="px-2 py-2 rounded-lg border text-center transition-colors cursor-pointer text-[11px] font-mono font-semibold disabled:opacity-35 disabled:cursor-not-allowed"
              :style="$store.tierlist.exportVisualBackground === 'transparent' && $store.tierlist.exportVisualFormat !== 'pdf'
                ? 'background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 16%, transparent); border-color: var(--wiki-accent, var(--accent, #C8AA6E)); color: var(--text-primary, #eef0f6);'
                : 'background: var(--bg-panel-elevated, rgba(255,255,255,0.03)); border-color: var(--border-subtle, rgba(255,255,255,0.08)); color: var(--text-secondary, #94a3b8);'">
              Sin fondo
            </button>
          </div>
        </div>

        <!-- 4. Ajustes de composición -->
        <div class="space-y-2.5 pt-1 border-t" style="border-color: var(--border-subtle, rgba(255,255,255,0.08));">
          <div class="space-y-1 pt-1" x-show="$store.tierlist.exportVisualIncludeHeader">
            <label for="tierlist-export-subtitle-input"
              class="block text-[10.5px] font-mono font-bold uppercase tracking-wider"
              style="color: var(--text-secondary, #94a3b8);">
              Descripción tras «WHERE'S MY FICHA //»
            </label>
            <input id="tierlist-export-subtitle-input"
              type="text"
              data-visual-subtitle-input="true"
              maxlength="120"
              :value="$store.tierlist.subtitle"
              @input="$store.tierlist.setSubtitle($event.target.value, true)"
              placeholder="RANKING MATRIX (o escribe tu descripción...)"
              class="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono focus:outline-none transition-colors"
              style="background: var(--bg-panel-elevated, rgba(0,0,0,0.35)); border-color: var(--border-subtle, rgba(255,255,255,0.12)); color: var(--text-primary, #eef0f6);" />
          </div>

          <label class="flex items-center justify-between gap-2 py-1 cursor-pointer select-none">
            <span class="text-xs" style="color: var(--text-primary, #eef0f6);">Incluir cabecera (emblema y título)</span>
            <input type="checkbox" class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 cursor-pointer"
              :checked="$store.tierlist.exportVisualIncludeHeader"
              @change="$store.tierlist.setExportVisualOption('includeHeader', $event.target.checked)" />
          </label>

          <label class="flex items-center justify-between gap-2 py-1 cursor-pointer select-none transition-opacity"
            :class="$store.tierlist.exportVisualIncludeHeader ? '' : 'opacity-45 pointer-events-none'">
            <span class="text-xs" style="color: var(--text-primary, #eef0f6);">Mostrar «X operativos clasificados»</span>
            <input type="checkbox" data-visual-include-counter="true"
              class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 cursor-pointer"
              :disabled="!$store.tierlist.exportVisualIncludeHeader"
              :checked="$store.tierlist.exportVisualIncludeCounter"
              @change="$store.tierlist.setExportVisualOption('includeCounter', $event.target.checked)" />
          </label>

          <label class="flex items-center justify-between gap-2 py-1 cursor-pointer select-none">
            <span class="text-xs" style="color: var(--text-primary, #eef0f6);">Ocultar tiers vacías</span>
            <input type="checkbox" class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 cursor-pointer"
              :checked="$store.tierlist.exportVisualHideEmpty"
              @change="$store.tierlist.setExportVisualOption('hideEmptyTiers', $event.target.checked)" />
          </label>
        </div>

        <p class="text-[11px] leading-relaxed m-0 opacity-75" style="color: var(--text-secondary, #94a3b8);">
          Los botones de edición, flechas de fila y guías vacías se ocultan automáticamente para que la lámina salga limpia.
        </p>

        <!-- Aviso automático si el tablero tiene avatares GIF animados -->
        <div x-show="$store.tierlist.exportVisualAnimatedCount > 0" x-cloak
          data-export-gif-notice="true"
          class="p-2.5 rounded-lg border text-[11px] leading-relaxed"
          style="background: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 8%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, var(--accent, #C8AA6E)) 30%, transparent); color: var(--text-secondary, #cbd5e1);">
          <strong style="color: var(--wiki-accent, var(--accent, #C8AA6E));"
            x-text="$store.tierlist.exportVisualAnimatedCount === 1 ? '1 avatar animado (.GIF)' : ($store.tierlist.exportVisualAnimatedCount + ' avatares animados (.GIF)')"></strong>:
          en PNG, WebP estático y PDF se captura un fotograma fijo de máxima nitidez.
        </div>
      </div>
    </div>

    <!-- Pie con acciones -->
    <div class="px-5 py-3 border-t flex items-center justify-between gap-2 flex-wrap shrink-0"
      style="background: var(--bg-panel-elevated, #1c1f28); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
      <button type="button"
        data-copy-tierlist-png="true"
        @click="$store.tierlist.copyTierlistVisualToClipboard()"
        :disabled="$store.tierlist.exportVisualBusy"
        class="wiki-flat-btn !px-3 !py-1.5 text-xs font-mono disabled:opacity-40"
        title="Copiar la Tier List como imagen PNG lista para pegar en Discord, WhatsApp o redes">
        <i data-lucide="copy" class="w-3.5 h-3.5"></i>
        <span>Copiar PNG</span>
      </button>

      <div class="flex items-center gap-2 ml-auto">
        <button type="button" @click="$store.tierlist.closeExportVisualModal()"
          class="wiki-flat-btn !px-3 !py-1.5 text-xs font-mono">
          Cerrar
        </button>

        <button type="button"
          data-download-tierlist-visual="true"
          @click="$store.tierlist.downloadTierlistVisual()"
          :disabled="$store.tierlist.exportVisualBusy"
          class="px-4 py-1.5 rounded-lg text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer hover:brightness-110 disabled:opacity-45"
          style="background: var(--wiki-accent, var(--accent, #C8AA6E)); color: #0c0e14;">
          <i data-lucide="download" class="w-3.5 h-3.5"></i>
          <span x-text="$store.tierlist.exportVisualBusy
            ? 'Generando...'
            : ('Descargar ' + String($store.tierlist.exportVisualFormat || 'png').toUpperCase())"></span>
        </button>
      </div>
    </div>
  </div>
</div>
`;
}
