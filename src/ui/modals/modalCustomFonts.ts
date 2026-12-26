/**
 * @file src/ui/modals/modalCustomFonts.ts
 * Modal dedicado de Fuentes Locales ("Living Jukebox", desbloqueado con "Living Fonts" en consola).
 * Diseño editorial limpio, sin cajas innecesarias: probador de texto y tamaño en vivo,
 * vista de los 4 roles activos con restablecimiento en 1 clic, favoritos, renombrado claro y drag & drop.
 */

import { FONT_FILE_ACCEPT } from '@features/settings/customFontsEngine';

export function renderModalCustomFonts(): string {
  return `<!-- ==============================================================
     MODAL: Gestor de Fuentes Locales (Living Jukebox)
     ============================================================== -->
<div id="modal-custom-fonts"
  x-data="{ dragDepth: 0 }"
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
      @dragenter.prevent="dragDepth++; $store.settings.customFontsDragActive = true"
      @dragover.prevent="$store.settings.customFontsDragActive = true"
      @dragleave.prevent="dragDepth = Math.max(0, dragDepth - 1); if (dragDepth === 0) $store.settings.customFontsDragActive = false"
      @drop.prevent="dragDepth = 0; $store.settings.uploadCustomFontFiles($event)"
      class="relative w-full max-w-3xl max-h-[88dvh] rounded-2xl border shadow-2xl overflow-hidden flex flex-col transition-colors"
      style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); color: var(--wiki-text-main, #f1f5f9);"
      :style="$store.settings.customFontsDragActive ? { borderColor: 'var(--wiki-accent, #C8AA6E)', boxShadow: '0 0 0 1px var(--wiki-accent, #C8AA6E)' } : {}">

      <!-- Overlay limpio al arrastrar archivos sobre el modal -->
      <div x-show="$store.settings.customFontsDragActive" x-cloak
        class="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 backdrop-blur-[3px] border-2 border-dashed rounded-2xl m-2"
        style="background: color-mix(in srgb, var(--wiki-bg-panel, #181a22) 86%, transparent); border-color: var(--wiki-accent, #C8AA6E);">
        <i data-lucide="upload-cloud" class="w-8 h-8" style="color: var(--wiki-accent, #C8AA6E);"></i>
        <div class="text-sm font-bold" style="color: var(--wiki-text-main);">Suelta tus fuentes aquí para añadirlas</div>
        <div class="text-[11px] font-mono opacity-75" style="color: var(--wiki-text-muted);">.woff2 · .woff · .ttf · .otf · .svg · .eot</div>
      </div>

      <!-- Cabecera fija -->
      <div class="px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); background: var(--wiki-bg-elevated, rgba(255,255,255,0.02));">
        <div class="min-w-0 flex items-baseline gap-2.5 flex-wrap">
          <div class="flex items-center gap-2">
            <i data-lucide="type" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
            <h3 id="custom-fonts-modal-title" class="text-base font-bold m-0" style="color: var(--wiki-text-main);">
              Fuentes locales
            </h3>
          </div>
          <span class="text-[10.5px] font-mono uppercase tracking-wider opacity-80"
            style="color: var(--wiki-accent, #C8AA6E);">Living Jukebox</span>
          <span x-show="($store.settings.customLocalFonts || []).length > 0"
            class="text-[11px] font-mono opacity-60"
            style="color: var(--wiki-text-muted);"
            x-text="'· ' + ($store.settings.customLocalFonts || []).length + (($store.settings.customLocalFonts || []).length === 1 ? ' fuente' : ' fuentes')"></span>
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
            class="p-1.5 rounded-lg opacity-65 hover:opacity-100 hover:bg-white/[0.06] cursor-pointer transition-all"
            aria-label="Cerrar fuentes locales"
            title="Cerrar (Esc)">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>
      </div>

      <!-- Barra de roles activos: los 4 canales visibles de un vistazo con limpieza en 1 clic -->
      <div data-custom-fonts-active-bar="true"
        class="px-5 py-2.5 border-b shrink-0 flex items-center justify-between gap-3 flex-wrap"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.08)); background: rgba(0,0,0,0.16);">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1.5 flex-1 min-w-0">
          <template x-for="slot in [
            { id: 'display', label: 'Títulos', val: $store.settings.fontDisplay },
            { id: 'hud', label: 'HUD', val: $store.settings.fontHud },
            { id: 'input', label: 'Campos', val: $store.settings.fontInput },
            { id: 'tierlist', label: 'Tier List', val: $store.settings.fontTierlist }
          ]" :key="slot.id">
            <div class="min-w-0 flex items-center justify-between gap-1">
              <div class="min-w-0">
                <div class="text-[9.5px] font-mono uppercase tracking-wider opacity-55 leading-none mb-0.5"
                  style="color: var(--wiki-text-muted);" x-text="slot.label"></div>
                <div class="text-xs truncate leading-snug"
                  :style="{
                    fontFamily: slot.val ? ('\\'' + slot.val + '\\', sans-serif') : 'inherit',
                    color: $store.settings.isLocalFontAssignedToSlot(slot.id) ? 'var(--wiki-accent, #C8AA6E)' : 'var(--wiki-text-main)'
                  }"
                  :title="slot.val || 'Estándar'"
                  x-text="slot.val || 'Estándar'"></div>
              </div>
              <button type="button"
                x-show="$store.settings.isLocalFontAssignedToSlot(slot.id)" x-cloak
                @click="$store.settings.resetCustomLocalFontSlot(slot.id)"
                class="p-0.5 rounded opacity-55 hover:opacity-100 hover:bg-white/10 cursor-pointer shrink-0 transition-opacity"
                :title="'Restablecer fuente de ' + slot.label"
                :aria-label="'Restablecer fuente de ' + slot.label">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </div>
          </template>
        </div>

        <button type="button"
          x-show="$store.settings.isAnyCustomLocalFontActive()" x-cloak
          data-custom-fonts-reset-all="true"
          @click="$store.settings.resetCustomLocalFontSlot('all')"
          class="wiki-flat-btn !py-1 !px-2 text-[10.5px] shrink-0 opacity-75 hover:opacity-100"
          title="Quitar las fuentes locales de los 4 roles y volver a la fuente del sistema">
          <i data-lucide="rotate-ccw" class="w-3 h-3"></i>
          <span>Restablecer</span>
        </button>
      </div>

      <!-- Barra de probador en vivo + filtros + buscador (solo cuando hay fuentes subidas) -->
      <div x-show="($store.settings.customLocalFonts || []).length > 0"
        class="px-5 py-2.5 border-b shrink-0 space-y-2"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">

        <!-- Fila 1: Filtros planos + Buscador + Tamaño de vista previa -->
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <!-- Filtros sin caja -->
          <div class="flex items-center gap-3 text-[11px]">
            <button type="button"
              @click="$store.settings.customFontsFilter = 'all'"
              class="pb-0.5 border-b-2 cursor-pointer transition-colors inline-flex items-center gap-1.5"
              :class="($store.settings.customFontsFilter || 'all') === 'all' ? 'font-semibold' : 'opacity-60 hover:opacity-100 border-transparent'"
              :style="($store.settings.customFontsFilter || 'all') === 'all' ? { borderColor: 'var(--wiki-accent, #C8AA6E)', color: 'var(--wiki-accent, #C8AA6E)' } : { color: 'var(--wiki-text-main)' }">
              <span>Todas</span>
              <span class="font-mono text-[10px] opacity-65 tabular-nums" x-text="($store.settings.customLocalFonts || []).length"></span>
            </button>

            <button type="button"
              @click="$store.settings.customFontsFilter = 'active'"
              class="pb-0.5 border-b-2 cursor-pointer transition-colors inline-flex items-center gap-1.5"
              :class="$store.settings.customFontsFilter === 'active' ? 'font-semibold' : 'opacity-60 hover:opacity-100 border-transparent'"
              :style="$store.settings.customFontsFilter === 'active' ? { borderColor: 'var(--wiki-accent, #C8AA6E)', color: 'var(--wiki-accent, #C8AA6E)' } : { color: 'var(--wiki-text-main)' }">
              <span>En uso</span>
              <span class="font-mono text-[10px] opacity-65 tabular-nums" x-text="$store.settings.customLocalFontsActiveCount"></span>
            </button>

            <button type="button"
              @click="$store.settings.customFontsFilter = 'favorites'"
              class="pb-0.5 border-b-2 cursor-pointer transition-colors inline-flex items-center gap-1.5"
              :class="$store.settings.customFontsFilter === 'favorites' ? 'font-semibold' : 'opacity-60 hover:opacity-100 border-transparent'"
              :style="$store.settings.customFontsFilter === 'favorites' ? { borderColor: 'var(--wiki-accent, #C8AA6E)', color: 'var(--wiki-accent, #C8AA6E)' } : { color: 'var(--wiki-text-main)' }">
              <span>Favoritas</span>
              <span class="font-mono text-[10px] opacity-65 tabular-nums" x-text="$store.settings.customLocalFontsFavoriteCount"></span>
            </button>
          </div>

          <!-- Buscador + deslizador de tamaño -->
          <div class="flex items-center gap-3 flex-1 sm:flex-initial justify-end min-w-[200px]">
            <div class="flex items-center gap-1.5 flex-1 sm:w-44 min-w-[120px] border-b pb-0.5"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.14));">
              <i data-lucide="search" class="w-3.5 h-3.5 shrink-0 opacity-50"></i>
              <input type="text"
                data-custom-fonts-search="true"
                x-model="$store.settings.customFontsSearchQuery"
                placeholder="Buscar fuente..."
                class="no-multiline w-full bg-transparent border-none text-xs focus:outline-none placeholder-white/30"
                style="color: var(--wiki-text-main);" />
              <button type="button"
                x-show="$store.settings.customFontsSearchQuery"
                @click="$store.settings.customFontsSearchQuery = ''"
                class="opacity-55 hover:opacity-100 cursor-pointer shrink-0"
                title="Limpiar búsqueda">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </div>

            <div class="hidden sm:flex items-center gap-1.5 shrink-0" title="Tamaño del texto de prueba">
              <span class="text-[10px] font-mono opacity-55 tabular-nums w-8 text-right"
                style="color: var(--wiki-text-muted);"
                x-text="($store.settings.customFontsPreviewSize || 20) + 'px'"></span>
              <input type="range"
                min="14" max="32" step="1"
                x-model.number="$store.settings.customFontsPreviewSize"
                class="w-20 accent-[var(--wiki-accent,#C8AA6E)] cursor-pointer h-1"
                aria-label="Tamaño de vista previa de fuentes" />
            </div>
          </div>
        </div>

        <!-- Fila 2: Frase editable en vivo (prueba nombres de PJ, tildes y Ñ en todas tus fuentes a la vez) -->
        <div class="flex items-center gap-2 pt-0.5">
          <span class="text-[10px] font-mono uppercase tracking-wider opacity-50 shrink-0"
            style="color: var(--wiki-text-muted);">Probar texto</span>
          <input type="text"
            data-custom-fonts-preview-input="true"
            x-model="$store.settings.customFontsPreviewText"
            placeholder="Aa Bb Cc · Where's My Ficha — Áéíóú Ñ 0123456789"
            class="no-multiline flex-1 min-w-0 bg-transparent border-b pb-0.5 text-xs focus:outline-none placeholder-white/30"
            style="border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-main);" />
          <button type="button"
            x-show="$store.settings.customFontsPreviewText" x-cloak
            @click="$store.settings.customFontsPreviewText = ''"
            class="text-[10px] font-mono opacity-55 hover:opacity-100 cursor-pointer shrink-0"
            title="Volver al texto de ejemplo">
            Restaurar
          </button>
        </div>
      </div>

      <!-- Cuerpo desplazable -->
      <div class="flex-1 min-h-0 overflow-y-auto custom-scrollbar">

        <!-- Aviso de error -->
        <div x-show="$store.settings.customFontsError" x-cloak
          class="mx-5 mt-3 px-3 py-2 rounded-lg text-xs text-rose-300 border border-rose-500/35 flex items-center justify-between gap-2"
          style="background: rgba(244, 63, 94, 0.1);">
          <span x-text="$store.settings.customFontsError"></span>
          <button type="button" @click="$store.settings.customFontsError = ''"
            class="p-0.5 text-rose-300 opacity-75 hover:opacity-100 cursor-pointer" aria-label="Cerrar aviso">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
          </button>
        </div>

        <!-- Estado vacío: zona limpia de arrastrar y soltar -->
        <template x-if="!$store.settings.customLocalFonts || $store.settings.customLocalFonts.length === 0">
          <div class="p-5">
            <label class="block rounded-xl border border-dashed py-12 px-6 text-center space-y-2 cursor-pointer transition-colors hover:bg-white/[0.03]"
              style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
              <div class="flex justify-center pb-1">
                <i data-lucide="upload-cloud" class="w-7 h-7 opacity-65" style="color: var(--wiki-accent, #C8AA6E);"></i>
              </div>
              <div class="text-sm font-semibold" style="color: var(--wiki-text-main);">
                Arrastra tus archivos de fuente aquí o haz clic para elegirlos
              </div>
              <div class="text-[11px] font-mono opacity-70" style="color: var(--wiki-text-muted);">
                .woff2 · .woff · .ttf · .otf · .svg · .eot — hasta 12 MB por archivo
              </div>
              <input type="file" multiple accept="${FONT_FILE_ACCEPT}" class="hidden"
                @change="$store.settings.uploadCustomFontFiles($event)" />
            </label>
          </div>
        </template>

        <!-- Lista editorial limpia (filas con divisores finos, sin cajas redundantes) -->
        <div x-show="($store.settings.filteredCustomLocalFonts || []).length > 0"
          class="divide-y"
          style="--tw-divide-opacity: 1; border-color: var(--wiki-border, rgba(255,255,255,0.07));">
          <template x-for="font in ($store.settings.filteredCustomLocalFonts || [])" :key="font.id">
            <div data-custom-font-card="true"
              x-data="{ editingName: false, draftName: '', confirmDelete: false }"
              @click.outside="confirmDelete = false"
              class="group/fontrow px-5 py-3.5 transition-colors hover:bg-white/[0.025]"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.07));"
              :style="$store.settings.isCustomLocalFontUsed(font.name) ? { background: 'color-mix(in srgb, var(--wiki-accent, #C8AA6E) 4%, transparent)' } : {}">

              <!-- Línea 1: Estrella + Nombre editable + Metadatos + Roles (toggle ON/OFF) + Borrar seguro -->
              <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <div class="flex items-center gap-2 min-w-0 flex-1">
                  <button type="button"
                    data-custom-font-fav="true"
                    @click="$store.settings.toggleCustomLocalFontFavorite(font.id)"
                    class="p-0.5 rounded cursor-pointer transition-all shrink-0"
                    :class="font.favorite ? 'opacity-100' : 'opacity-30 group-hover/fontrow:opacity-75 hover:!opacity-100'"
                    :style="font.favorite ? { color: 'var(--wiki-accent, #C8AA6E)' } : { color: 'var(--wiki-text-muted)' }"
                    :title="font.favorite ? 'Quitar de favoritas' : 'Marcar como favorita'">
                    <i data-lucide="star" class="w-3.5 h-3.5" :class="font.favorite ? 'fill-current' : ''"></i>
                  </button>

                  <div class="flex items-center gap-1.5 min-w-0" x-show="!editingName">
                    <button type="button"
                      @click="editingName = true; draftName = font.name; $nextTick(() => { $refs.fontNameInput?.focus(); $refs.fontNameInput?.select(); })"
                      class="text-xs font-bold text-left hover:underline cursor-text truncate"
                      style="color: var(--wiki-text-main);"
                      title="Haz clic para renombrar esta fuente"
                      x-text="font.name"></button>
                    <button type="button"
                      @click="editingName = true; draftName = font.name; $nextTick(() => { $refs.fontNameInput?.focus(); $refs.fontNameInput?.select(); })"
                      class="p-0.5 opacity-0 group-hover/fontrow:opacity-65 hover:!opacity-100 cursor-pointer shrink-0 transition-opacity"
                      style="color: var(--wiki-text-muted);"
                      title="Renombrar fuente"
                      aria-label="Renombrar fuente">
                      <i data-lucide="pencil" class="w-3 h-3"></i>
                    </button>
                  </div>

                  <input type="text"
                    x-ref="fontNameInput"
                    x-show="editingName" x-cloak
                    x-model="draftName"
                    maxlength="60"
                    @keydown.enter.prevent="editingName = false; $store.settings.renameCustomLocalFont(font.id, draftName)"
                    @keydown.escape.prevent="editingName = false"
                    @blur="if (editingName) { editingName = false; $store.settings.renameCustomLocalFont(font.id, draftName); }"
                    class="wiki-flat-input !py-0.5 !px-1.5 text-xs font-bold min-w-[150px] max-w-[260px]" />

                  <span class="text-[10px] font-mono uppercase opacity-45 shrink-0"
                    style="color: var(--wiki-text-muted);"
                    x-text="(font.ext || 'ttf').toUpperCase() + ' · ' + $store.settings.formatCustomFontSize(font.sizeBytes)"></span>
                </div>

                <!-- Controles de asignación directa (clic en activo lo quita; Todo solo ilumina si cubre los 4) -->
                <div class="flex items-center gap-1 shrink-0 flex-wrap">
                  <template x-for="target in [
                    { id: 'display', label: 'Títulos' },
                    { id: 'hud', label: 'HUD' },
                    { id: 'input', label: 'Campos' },
                    { id: 'tierlist', label: 'Tier List' }
                  ]" :key="target.id">
                    <button type="button"
                      @click="$store.settings.toggleCustomLocalFont(font.name, target.id)"
                      class="px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-all"
                      :class="$store.settings.isCustomLocalFontUsedInSlot(font.name, target.id) ? 'font-semibold' : 'opacity-60 hover:opacity-100 hover:bg-white/[0.06]'"
                      :style="$store.settings.isCustomLocalFontUsedInSlot(font.name, target.id)
                        ? { color: 'var(--wiki-accent, #C8AA6E)', background: 'color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent)' }
                        : { color: 'var(--wiki-text-main)' }"
                      :title="$store.settings.isCustomLocalFontUsedInSlot(font.name, target.id) ? ('Quitar de ' + target.label) : ('Aplicar a ' + target.label)"
                      x-text="target.label"></button>
                  </template>

                  <span class="w-px h-3.5 mx-0.5 opacity-20" style="background: var(--wiki-text-muted);"></span>

                  <button type="button"
                    @click="$store.settings.toggleCustomLocalFont(font.name, 'all')"
                    class="px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-all"
                    :class="$store.settings.isCustomLocalFontUsedInSlot(font.name, 'all') ? 'font-semibold' : 'opacity-65 hover:opacity-100 hover:bg-white/[0.06]'"
                    :style="$store.settings.isCustomLocalFontUsedInSlot(font.name, 'all')
                      ? { color: 'var(--wiki-accent, #C8AA6E)', background: 'color-mix(in srgb, var(--wiki-accent, #C8AA6E) 16%, transparent)' }
                      : { color: 'var(--wiki-text-main)' }"
                    :title="$store.settings.isCustomLocalFontUsedInSlot(font.name, 'all') ? 'Quitar de todos los roles' : 'Aplicar a los 4 roles'">
                    Todo
                  </button>

                  <!-- Borrado seguro en 2 clics para evitar pérdidas por accidente -->
                  <div class="inline-flex items-center ml-1">
                    <button type="button"
                      x-show="!confirmDelete"
                      @click="confirmDelete = true"
                      class="p-1 rounded opacity-35 group-hover/fontrow:opacity-80 hover:!opacity-100 hover:text-rose-400 cursor-pointer transition-all"
                      title="Eliminar esta fuente local"
                      aria-label="Eliminar fuente">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                    <div x-show="confirmDelete" x-cloak class="inline-flex items-center gap-1 text-[10.5px]">
                      <button type="button"
                        @click="confirmDelete = false; $store.settings.deleteCustomLocalFont(font.id)"
                        class="px-1.5 py-0.5 rounded text-rose-300 hover:text-rose-200 font-semibold cursor-pointer"
                        style="background: rgba(244, 63, 94, 0.18);">
                        ¿Borrar?
                      </button>
                      <button type="button"
                        @click="confirmDelete = false"
                        class="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                        title="Cancelar">
                        <i data-lucide="x" class="w-3 h-3"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Línea 2: Vista previa real interactiva (respeta frase y tamaño elegidos) -->
              <div class="pt-1.5 pl-6 leading-snug truncate select-text"
                :style="{
                  fontFamily: '\\'' + font.name + '\\', sans-serif',
                  fontSize: ($store.settings.customFontsPreviewSize || 20) + 'px',
                  color: 'var(--wiki-text-main)'
                }"
                x-text="($store.settings.customFontsPreviewText || '').trim() || 'Aa Bb Cc · Where\\'s My Ficha — Áéíóú Ñ 0123456789'"></div>
            </div>
          </template>
        </div>

        <!-- Sin resultados de búsqueda o filtro -->
        <div x-show="($store.settings.customLocalFonts || []).length > 0 && ($store.settings.filteredCustomLocalFonts || []).length === 0"
          class="py-10 px-5 text-center space-y-2">
          <p class="text-xs m-0" style="color: var(--wiki-text-muted);"
            x-text="$store.settings.customFontsFilter === 'favorites' && !$store.settings.customFontsSearchQuery
              ? 'Todavía no marcaste ninguna fuente como favorita.'
              : ($store.settings.customFontsFilter === 'active' && !$store.settings.customFontsSearchQuery
                ? 'Ninguna fuente local está aplicada en este momento.'
                : 'No hay fuentes locales que coincidan con tu búsqueda.')"></p>
          <button type="button"
            @click="$store.settings.customFontsSearchQuery = ''; $store.settings.customFontsFilter = 'all'"
            class="wiki-flat-btn is-primary text-xs">
            Mostrar todas
          </button>
        </div>
      </div>

      <!-- Pie minimalista -->
      <div class="px-5 py-2.5 border-t flex items-center justify-between gap-3 shrink-0 text-[11px]"
        style="border-color: var(--wiki-border, rgba(255,255,255,0.09)); background: var(--wiki-bg-elevated, rgba(255,255,255,0.02));">
        <span class="opacity-60 truncate" style="color: var(--wiki-text-muted);">
          Clic en un nombre para renombrar · Clic en un rol activo para quitarlo · Arrastra archivos para subir
        </span>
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
