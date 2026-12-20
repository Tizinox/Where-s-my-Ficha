/**
 * @file src/ui/modals/modalCustomFonts.ts
 * Modal dedicado de Fuentes Locales ("Living Jukebox", desbloqueado con "Living Fonts" en consola).
 * Mantiene Temas y Kits completamente limpio sin importar cuántas fuentes (20+) suba el usuario.
 */

import { FONT_FILE_ACCEPT } from '@features/settings/customFontsEngine';

export function renderModalCustomFonts(): string {
  return `<!-- ==============================================================
     MODAL: Gestor de Fuentes Locales (Living Jukebox)
     ============================================================== -->
<div id="modal-custom-fonts"
  x-data
  x-show="$store.settings.showCustomFontsModal"
  x-cloak
  @keydown.escape.window="if ($store.settings.showCustomFontsModal) $store.settings.closeCustomFontsModal()"
  class="fixed inset-0 z-[100020] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm"
  role="dialog"
  aria-modal="true"
  aria-labelledby="custom-fonts-modal-title"
  @click.self="$store.settings.closeCustomFontsModal()">

  <template x-if="$store.settings.showCustomFontsModal">
    <div data-living-fonts-panel="true"
      data-protect-contrast="true"
      x-init="$nextTick(() => window.lucide?.createIcons?.({ root: $el }))"
      @dragover.prevent="$store.settings.customFontsDragActive = true"
      @dragleave.self="$store.settings.customFontsDragActive = false"
      @drop.prevent="$store.settings.uploadCustomFontFiles($event)"
      class="relative w-full max-w-2xl max-h-[86dvh] rounded-2xl border shadow-2xl overflow-hidden flex flex-col transition-colors"
      style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); color: var(--wiki-text-main, #f1f5f9);"
      :style="$store.settings.customFontsDragActive ? { borderColor: 'var(--wiki-accent, #C8AA6E)', boxShadow: '0 0 0 1px var(--wiki-accent, #C8AA6E)' } : {}">

      <!-- Cabecera fija -->
      <div class="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.1)); background: var(--wiki-bg-elevated, rgba(255,255,255,0.02));">
        <div class="min-w-0 space-y-0.5">
          <div class="flex items-center gap-2 flex-wrap">
            <i data-lucide="type" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
            <h3 id="custom-fonts-modal-title" class="text-base font-bold m-0 truncate" style="color: var(--wiki-text-main);">
              Fuentes locales
            </h3>
            <span class="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded"
              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent); color: var(--wiki-accent, #C8AA6E);">
              Living Jukebox
            </span>
            <span x-show="($store.settings.customLocalFonts || []).length > 0"
              class="text-[11px] font-mono opacity-70"
              style="color: var(--wiki-text-muted);"
              x-text="($store.settings.customLocalFonts || []).length + (($store.settings.customLocalFonts || []).length === 1 ? ' fuente' : ' fuentes')"></span>
          </div>
          <p class="text-[11.5px] m-0 truncate" style="color: var(--wiki-text-muted);">
            Formatos .woff2, .woff, .ttf, .otf, .svg y .eot · Arrastra archivos aquí o súbelos desde tu PC.
          </p>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <label class="wiki-flat-btn is-primary cursor-pointer"
            data-upload-custom-font-trigger="true"
            :class="$store.settings.customFontsUploading ? 'opacity-50 pointer-events-none' : ''">
            <i data-lucide="upload" class="w-3.5 h-3.5"></i>
            <span x-text="$store.settings.customFontsUploading ? 'Cargando...' : 'Subir fuentes'"></span>
            <input type="file"
              data-upload-custom-font-input="true"
              multiple
              accept="${FONT_FILE_ACCEPT}"
              class="hidden"
              @change="$store.settings.uploadCustomFontFiles($event)" />
          </label>

          <button type="button"
            @click="$store.settings.closeCustomFontsModal()"
            class="wiki-flat-btn !p-1.5"
            aria-label="Cerrar fuentes locales"
            title="Cerrar (Esc)">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>
      </div>

      <!-- Barra de búsqueda (se muestra cuando hay 4 o más fuentes) -->
      <div x-show="($store.settings.customLocalFonts || []).length >= 4"
        class="px-5 py-2.5 border-b shrink-0 flex items-center gap-2"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
        <i data-lucide="search" class="w-3.5 h-3.5 shrink-0 opacity-60"></i>
        <input type="text"
          data-custom-fonts-search="true"
          x-model="$store.settings.customFontsSearchQuery"
          placeholder="Buscar entre tus fuentes subidas..."
          class="wiki-flat-input w-full !py-1 text-xs" />
        <button type="button"
          x-show="$store.settings.customFontsSearchQuery"
          @click="$store.settings.customFontsSearchQuery = ''"
          class="wiki-flat-btn !p-1 shrink-0"
          title="Limpiar búsqueda">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>

      <!-- Cuerpo desplazable -->
      <div class="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-3">

        <!-- Aviso de error -->
        <div x-show="$store.settings.customFontsError" x-cloak
          class="px-3 py-2 rounded-lg text-xs text-rose-300 border border-rose-500/35 flex items-center justify-between gap-2"
          style="background: rgba(244, 63, 94, 0.1);">
          <span x-text="$store.settings.customFontsError"></span>
          <button type="button" @click="$store.settings.customFontsError = ''"
            class="wiki-flat-btn !p-0.5 !text-rose-300" aria-label="Cerrar aviso">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
          </button>
        </div>

        <!-- Estado vacío: zona amplia de arrastrar y soltar -->
        <template x-if="!$store.settings.customLocalFonts || $store.settings.customLocalFonts.length === 0">
          <label class="block rounded-xl border border-dashed py-10 px-5 text-center space-y-2 cursor-pointer transition-colors hover:bg-white/[0.03]"
            style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
            <div class="text-sm font-semibold" style="color: var(--wiki-text-main);">
              Arrastra tus archivos de fuente aquí o haz clic para explorar tu PC
            </div>
            <div class="text-[11px] font-mono opacity-75" style="color: var(--wiki-text-muted);">
              Compatibles: .woff2 · .woff · .ttf · .otf · .svg · .eot (hasta 12 MB por archivo)
            </div>
            <input type="file" multiple accept="${FONT_FILE_ACCEPT}" class="hidden"
              @change="$store.settings.uploadCustomFontFiles($event)" />
          </label>
        </template>

        <!-- Lista de fuentes locales -->
        <template x-for="font in ($store.settings.filteredCustomLocalFonts || [])" :key="font.id">
          <div data-custom-font-card="true"
            x-data="{ editingName: false, draftName: '' }"
            class="rounded-xl border px-3.5 py-3 space-y-2.5 transition-colors"
            style="background: color-mix(in srgb, var(--wiki-bg-elevated, #1c1f28) 65%, transparent); border-color: var(--wiki-border, rgba(255,255,255,0.1));">

            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <button type="button"
                    x-show="!editingName"
                    @click="editingName = true; draftName = font.name; $nextTick(() => { $refs.fontNameInput?.focus(); $refs.fontNameInput?.select(); })"
                    class="text-sm font-bold text-left hover:underline cursor-text truncate"
                    style="color: var(--wiki-text-main);"
                    title="Haz clic para renombrar esta familia tipográfica"
                    x-text="font.name"></button>
                  <input type="text"
                    x-ref="fontNameInput"
                    x-show="editingName" x-cloak
                    x-model="draftName"
                    maxlength="60"
                    @keydown.enter.prevent="editingName = false; $store.settings.renameCustomLocalFont(font.id, draftName)"
                    @keydown.escape.prevent="editingName = false"
                    @blur="if (editingName) { editingName = false; $store.settings.renameCustomLocalFont(font.id, draftName); }"
                    class="wiki-flat-input !py-0.5 !px-1.5 text-sm font-bold min-w-[160px]" />

                  <span class="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/[0.06]"
                    style="color: var(--wiki-accent, #C8AA6E);"
                    x-text="'.' + (font.ext || 'ttf').toUpperCase()"></span>
                  <span class="text-[10px] font-mono opacity-65" style="color: var(--wiki-text-muted);"
                    x-text="$store.settings.formatCustomFontSize(font.sizeBytes)"></span>
                </div>

                <!-- Vista previa real renderizada con la fuente subida -->
                <div class="text-base sm:text-lg leading-snug truncate pt-0.5"
                  :style="'font-family: \\'' + font.name + '\\', sans-serif; color: var(--wiki-text-main);'">
                  Aa Bb Cc · Where's My Ficha — 0123456789
                </div>
              </div>

              <button type="button"
                @click="$store.settings.deleteCustomLocalFont(font.id)"
                class="wiki-flat-btn is-danger !p-1.5 shrink-0"
                title="Eliminar esta fuente local">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>

            <!-- Botones planos para aplicar rápido a cada jerarquía -->
            <div class="flex flex-wrap items-center gap-1 pt-2 border-t text-[11px]"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
              <span class="text-[10px] font-mono uppercase tracking-wider mr-1 opacity-70"
                style="color: var(--wiki-text-muted);">Aplicar a:</span>

              <button type="button"
                @click="$store.settings.applyCustomLocalFont(font.name, 'display')"
                class="wiki-flat-btn !py-1 !px-2 text-[11px]"
                :class="$store.settings.fontDisplay === font.name ? 'is-primary' : ''">
                <span>Títulos</span>
              </button>
              <button type="button"
                @click="$store.settings.applyCustomLocalFont(font.name, 'hud')"
                class="wiki-flat-btn !py-1 !px-2 text-[11px]"
                :class="$store.settings.fontHud === font.name ? 'is-primary' : ''">
                <span>HUD</span>
              </button>
              <button type="button"
                @click="$store.settings.applyCustomLocalFont(font.name, 'input')"
                class="wiki-flat-btn !py-1 !px-2 text-[11px]"
                :class="$store.settings.fontInput === font.name ? 'is-primary' : ''">
                <span>Campos</span>
              </button>
              <button type="button"
                @click="$store.settings.applyCustomLocalFont(font.name, 'tierlist')"
                class="wiki-flat-btn !py-1 !px-2 text-[11px]"
                :class="$store.settings.fontTierlist === font.name ? 'is-primary' : ''">
                <span>Tier List</span>
              </button>
              <span class="wiki-flat-divider"></span>
              <button type="button"
                @click="$store.settings.applyCustomLocalFont(font.name, 'all')"
                class="wiki-flat-btn is-primary !py-1 !px-2 text-[11px]">
                <span>Todo</span>
              </button>
            </div>
          </div>
        </template>

        <!-- Sin resultados de búsqueda -->
        <div x-show="($store.settings.customLocalFonts || []).length > 0 && ($store.settings.filteredCustomLocalFonts || []).length === 0"
          class="py-8 text-center space-y-1.5">
          <p class="text-xs m-0" style="color: var(--wiki-text-muted);">No hay fuentes locales que coincidan con tu búsqueda.</p>
          <button type="button" @click="$store.settings.customFontsSearchQuery = ''"
            class="wiki-flat-btn is-primary text-xs">
            Mostrar todas
          </button>
        </div>
      </div>

      <!-- Pie compacto con resumen activo -->
      <div class="px-5 py-3 border-t flex items-center justify-between gap-3 shrink-0 flex-wrap text-[11px]"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.1)); background: var(--wiki-bg-elevated, rgba(255,255,255,0.02));">
        <div class="truncate font-mono opacity-75" style="color: var(--wiki-text-muted);"
          x-text="'Activas → Títulos: ' + ($store.settings.fontDisplay || 'Estándar') + ' · HUD: ' + ($store.settings.fontHud || 'Estándar')"></div>
        <button type="button"
          @click="$store.settings.closeCustomFontsModal()"
          class="wiki-flat-btn is-primary text-xs shrink-0">
          <span>Listo</span>
        </button>
      </div>
    </div>
  </template>
</div>
`;
}
