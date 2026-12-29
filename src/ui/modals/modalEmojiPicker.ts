/**
 * @file src/ui/modals/modalEmojiPicker.ts
 * Selector flotante de emoticonos personalizados: diseño editorial plano sin cajas,
 * soporte Shift+clic para inserción múltiple, navegación completa por teclado (flechas + Enter)
 * y renderizado fiel de GIFs encuadrados.
 */

export function renderModalEmojiPicker(): string {
  return `<!-- ==============================================================
     MODAL FLOTANTE: SELECTOR RÁPIDO DE EMOTICONOS (PLANO SIN CAJAS)
     ============================================================== -->
<div id="emoji-picker-modal"
  x-data
  x-show="$store.customEmojis.isPickerOpen"
  x-cloak
  @keydown.escape.window="$store.customEmojis.closePicker()"
  x-transition:enter="transition ease-out duration-150"
  x-transition:enter-start="opacity-0 scale-95"
  x-transition:enter-end="opacity-100 scale-100"
  x-transition:leave="transition ease-in duration-100"
  x-transition:leave-start="opacity-100 scale-100"
  x-transition:leave-end="opacity-0 scale-95"
  class="fixed inset-0 z-[9999999] flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm"
  role="dialog"
  aria-modal="true"
  aria-label="Selector de Emoticonos Personalizados">

  <!-- Backdrop -->
  <div class="absolute inset-0" @click="$store.customEmojis.closePicker()"></div>

  <!-- Contenedor editorial plano del Modal -->
  <div class="wimsf-modal-surface relative w-full max-w-lg border shadow-2xl overflow-hidden flex flex-col max-h-[85vh] z-10"
    style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border-strong); color: var(--wiki-text-main);"
    @click.stop>

    <!-- Cabecera limpia con línea divisoria -->
    <div class="px-4 py-3 border-b flex items-center justify-between gap-3 shrink-0"
      style="border-color: var(--wiki-border);">
      <div class="flex items-center gap-2.5 min-w-0">
        <i data-lucide="smile" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
        <h3 class="font-title text-sm font-bold uppercase tracking-wider truncate m-0"
          style="color: var(--wiki-text-main);">Emojis</h3>
        <span class="text-[11px] font-mono" style="color: var(--wiki-text-muted);"
          x-text="$store.customEmojis.totalCount"></span>
        <span x-show="$store.customEmojis.pickerInsertedCount > 0" x-cloak
          class="text-[11px] font-mono font-semibold"
          style="color: var(--wiki-accent);"
          x-text="'· +' + $store.customEmojis.pickerInsertedCount + ' insertados'"></span>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <button type="button" x-show="$store.customEmojis.pickerInsertedCount > 0" x-cloak
          @click="$store.customEmojis.closePicker()"
          class="wiki-flat-btn is-primary text-xs !py-0.5">
          Listo
        </button>
        <button type="button" @click="$store.customEmojis.closePicker()"
          class="wiki-flat-btn !p-1"
          title="Cerrar selector (Esc)">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>
    </div>

    <!-- Buscador plano + Pestañas de categorías (sin botones con caja) -->
    <div class="px-4 pt-3 pb-0 border-b space-y-2.5 shrink-0"
      style="border-color: var(--wiki-border);">
      <div class="relative">
        <i data-lucide="search" class="w-3.5 h-3.5 absolute left-1 top-1/2 -translate-y-1/2 pointer-events-none"
          style="color: var(--wiki-text-dim);"></i>
        <input type="text" id="emoji-picker-search-input"
          x-model="$store.customEmojis.pickerQuery"
          @input="$store.customEmojis.pickerActiveIndex = 0"
          @keydown="$store.customEmojis.handlePickerKeydown($event, window.innerWidth >= 640 ? 6 : 5)"
          class="wiki-flat-input w-full !pl-6 !pr-6 text-xs font-mono"
          placeholder="Buscar :codigo: o nombre (↑↓←→ y Enter)..." />
        <button type="button" x-show="$store.customEmojis.pickerQuery"
          @click="$store.customEmojis.pickerQuery = ''; $store.customEmojis.pickerActiveIndex = 0;"
          class="absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer" style="color: var(--wiki-text-muted);">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>

      <!-- Pestañas planas de categorías -->
      <div class="flex items-center gap-1 overflow-x-auto custom-scrollbar -mb-px">
        <button type="button" @click="$store.customEmojis.pickerCategory = 'all'; $store.customEmojis.pickerActiveIndex = 0;"
          class="wiki-flat-tab !py-1.5 text-[11px] whitespace-nowrap shrink-0"
          :class="{ 'is-active': $store.customEmojis.pickerCategory === 'all' }">
          Todos
        </button>

        <template x-if="$store.customEmojis.favoriteEmojis.length > 0">
          <button type="button" @click="$store.customEmojis.pickerCategory = 'favorites'; $store.customEmojis.pickerActiveIndex = 0;"
            class="wiki-flat-tab !py-1.5 text-[11px] whitespace-nowrap shrink-0"
            :class="{ 'is-active': $store.customEmojis.pickerCategory === 'favorites' }">
            <i data-lucide="star" class="w-3 h-3"></i>
            <span>Favoritos</span>
            <span class="opacity-60 font-mono text-[10px]" x-text="$store.customEmojis.favoriteEmojis.length"></span>
          </button>
        </template>

        <template x-if="$store.customEmojis.recentEmojis.length > 0">
          <button type="button" @click="$store.customEmojis.pickerCategory = 'recents'; $store.customEmojis.pickerActiveIndex = 0;"
            class="wiki-flat-tab !py-1.5 text-[11px] whitespace-nowrap shrink-0"
            :class="{ 'is-active': $store.customEmojis.pickerCategory === 'recents' }">
            <i data-lucide="clock" class="w-3 h-3"></i>
            <span>Recientes</span>
          </button>
        </template>

        <template x-for="cat in $store.customEmojis.categories" :key="'pcat-' + cat">
          <button type="button" @click="$store.customEmojis.pickerCategory = cat; $store.customEmojis.pickerActiveIndex = 0;"
            class="wiki-flat-tab !py-1.5 text-[11px] whitespace-nowrap shrink-0"
            :class="{ 'is-active': $store.customEmojis.pickerCategory === cat }"
            x-text="cat"></button>
        </template>
      </div>
    </div>

    <!-- Lista / Grilla de Emojis (celdas transparentes sin bordes pesados) -->
    <div class="p-3.5 overflow-y-auto custom-scrollbar flex-1 min-h-[220px] max-h-[380px] space-y-3"
      @mouseleave="$store.customEmojis.pickerHoveredEmoji = null">

      <!-- Acceso Rápido: Favoritos y Recientes -->
      <template x-if="!$store.customEmojis.pickerQuery && $store.customEmojis.pickerCategory === 'all' && ($store.customEmojis.favoriteEmojis.length > 0 || $store.customEmojis.recentEmojis.length > 0)">
        <div class="space-y-2 pb-2.5 border-b" style="border-color: var(--wiki-border);">
          <template x-if="$store.customEmojis.favoriteEmojis.length > 0">
            <div class="space-y-1">
              <span class="text-[10px] font-mono uppercase tracking-wider flex items-center gap-1"
                style="color: var(--wiki-accent);">
                <i data-lucide="star" class="w-3 h-3"></i>
                <span>Favoritos</span>
              </span>
              <div class="flex items-center gap-1 overflow-x-auto custom-scrollbar pb-0.5">
                <template x-for="fav in $store.customEmojis.favoriteEmojis.slice(0, 12)" :key="'fav-strip-' + fav.id">
                  <button type="button"
                    @click="$store.customEmojis.selectEmoji(fav, { keepOpen: $event.shiftKey })"
                    @mouseenter="$store.customEmojis.pickerHoveredEmoji = fav"
                    class="wiki-emoji-tile w-9 h-9 flex items-center justify-center p-1 shrink-0 cursor-pointer"
                    :title="fav.name + ' (:' + fav.shortcode + ':) · Shift+clic para insertar varios'">
                    <span class="w-7 h-7 relative overflow-hidden flex items-center justify-center pointer-events-none">
                      <template x-if="$store.customEmojis.getEmojiCropStyle(fav)">
                        <img :src="fav.url" :alt="':' + fav.shortcode + ':'" :style="$store.customEmojis.getEmojiCropStyle(fav)" class="block select-none" />
                      </template>
                      <template x-if="!$store.customEmojis.getEmojiCropStyle(fav)">
                        <img :src="fav.url" :alt="':' + fav.shortcode + ':'" class="max-w-full max-h-full object-contain select-none" />
                      </template>
                    </span>
                  </button>
                </template>
              </div>
            </div>
          </template>

          <template x-if="$store.customEmojis.recentEmojis.length > 0">
            <div class="space-y-1">
              <span class="text-[10px] font-mono uppercase tracking-wider flex items-center gap-1"
                style="color: var(--wiki-text-muted);">
                <i data-lucide="clock" class="w-3 h-3"></i>
                <span>Recientes</span>
              </span>
              <div class="flex items-center gap-1 overflow-x-auto custom-scrollbar pb-0.5">
                <template x-for="rec in $store.customEmojis.recentEmojis.slice(0, 12)" :key="'rec-strip-' + rec.id">
                  <button type="button"
                    @click="$store.customEmojis.selectEmoji(rec, { keepOpen: $event.shiftKey })"
                    @mouseenter="$store.customEmojis.pickerHoveredEmoji = rec"
                    class="wiki-emoji-tile w-9 h-9 flex items-center justify-center p-1 shrink-0 cursor-pointer"
                    :title="rec.name + ' (:' + rec.shortcode + ':) · Shift+clic para insertar varios'">
                    <span class="w-7 h-7 relative overflow-hidden flex items-center justify-center pointer-events-none">
                      <template x-if="$store.customEmojis.getEmojiCropStyle(rec)">
                        <img :src="rec.url" :alt="':' + rec.shortcode + ':'" :style="$store.customEmojis.getEmojiCropStyle(rec)" class="block select-none" />
                      </template>
                      <template x-if="!$store.customEmojis.getEmojiCropStyle(rec)">
                        <img :src="rec.url" :alt="':' + rec.shortcode + ':'" class="max-w-full max-h-full object-contain select-none" />
                      </template>
                    </span>
                  </button>
                </template>
              </div>
            </div>
          </template>
        </div>
      </template>

      <!-- Galería Vacía -->
      <template x-if="$store.customEmojis.list.length === 0">
        <div class="py-10 px-4 text-center flex flex-col items-center justify-center space-y-3">
          <i data-lucide="smile" class="w-8 h-8 opacity-50" style="color: var(--wiki-accent);"></i>
          <div class="space-y-1 max-w-xs">
            <p class="text-xs font-semibold m-0" style="color: var(--wiki-text-main);">
              Aún no tienes emojis guardados
            </p>
            <p class="text-[11px] m-0" style="color: var(--wiki-text-muted);">
              Sube tus propios PNG, WebP o GIFs animados en Ajustes o importa packs de Steam.
            </p>
          </div>
          <button type="button"
            @click="$store.customEmojis.closePicker(); $store.settings.openModal('emojis');"
            class="wiki-flat-btn is-primary text-xs">
            <i data-lucide="settings" class="w-3.5 h-3.5"></i>
            <span>Ir a Emojis en Ajustes</span>
          </button>
        </div>
      </template>

      <!-- Búsqueda sin coincidencias -->
      <template x-if="$store.customEmojis.list.length > 0 && $store.customEmojis.filteredPickerList.length === 0">
        <div class="py-8 text-center space-y-2">
          <i data-lucide="search-x" class="w-6 h-6 mx-auto" style="color: var(--wiki-text-muted);"></i>
          <p class="text-xs font-mono m-0" style="color: var(--wiki-text-muted);">No se encontraron emojis para esta búsqueda.</p>
        </div>
      </template>

      <!-- Grilla interactiva plana (navegable con flechas y Shift+clic) -->
      <template x-if="$store.customEmojis.filteredPickerList.length > 0">
        <div class="grid grid-cols-5 sm:grid-cols-6 gap-1">
          <template x-for="(emoji, idx) in $store.customEmojis.filteredPickerList" :key="'pick-' + emoji.id">
            <div role="button" tabindex="0"
              :data-picker-idx="idx"
              @click="$store.customEmojis.selectEmoji(emoji, { keepOpen: $event.shiftKey })"
              @keydown.enter.prevent="$store.customEmojis.selectEmoji(emoji, { keepOpen: $event.shiftKey })"
              @mouseenter="$store.customEmojis.pickerHoveredEmoji = emoji; $store.customEmojis.pickerActiveIndex = idx;"
              class="wiki-emoji-tile p-1.5 flex flex-col items-center justify-center gap-1 group cursor-pointer relative"
              :class="{ 'is-selected': $store.customEmojis.pickerActiveIndex === idx }"
              :title="emoji.name + ' (:' + emoji.shortcode + ':) · Shift+clic para insertar varios'">

              <!-- Estrella de Favorito -->
              <button type="button" @click.stop="$store.customEmojis.toggleFavorite(emoji.id)"
                class="absolute top-0.5 right-0.5 p-0.5 transition-opacity cursor-pointer z-10"
                :class="$store.customEmojis.isFavorite(emoji.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'"
                :style="$store.customEmojis.isFavorite(emoji.id) ? 'color: var(--wiki-accent);' : 'color: var(--wiki-text-muted);'"
                :title="$store.customEmojis.isFavorite(emoji.id) ? 'Quitar de favoritos' : 'Marcar como favorito'">
                <svg class="w-2.5 h-2.5" :class="$store.customEmojis.isFavorite(emoji.id) ? 'fill-current' : 'fill-none'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </button>

              <!-- Miniatura transparente (soporta GIF encuadrado) -->
              <div class="w-9 h-9 flex items-center justify-center relative overflow-hidden pointer-events-none bg-transparent">
                <template x-if="$store.customEmojis.getEmojiCropStyle(emoji)">
                  <img :src="emoji.url" :alt="':' + emoji.shortcode + ':'"
                    :style="$store.customEmojis.getEmojiCropStyle(emoji)"
                    class="block select-none"
                    @error="$event.target.style.display='none'" />
                </template>
                <template x-if="!$store.customEmojis.getEmojiCropStyle(emoji)">
                  <img :src="emoji.url" :alt="':' + emoji.shortcode + ':'"
                    class="max-w-full max-h-full object-contain select-none transition-transform group-hover:scale-110"
                    @error="$event.target.style.display='none'" />
                </template>
              </div>

              <!-- Shortcode -->
              <span class="text-[9px] font-mono truncate w-full text-center"
                style="color: var(--wiki-text-muted);"
                x-text="':' + emoji.shortcode + ':'"></span>
            </div>
          </template>
        </div>
      </template>
    </div>

    <!-- Pie del Picker: Inspector ampliado al pasar el cursor (estilo Discord) + accesos planos -->
    <div class="px-4 py-2.5 border-t flex items-center justify-between gap-3 text-xs shrink-0 min-h-[52px]"
      style="border-color: var(--wiki-border);">

      <!-- Estado con emoji bajo cursor / seleccionado -->
      <template x-if="$store.customEmojis.pickerHoveredEmoji">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <div class="w-8 h-8 relative overflow-hidden flex items-center justify-center shrink-0">
            <template x-if="$store.customEmojis.getEmojiCropStyle($store.customEmojis.pickerHoveredEmoji)">
              <img :src="$store.customEmojis.pickerHoveredEmoji.url"
                :alt="$store.customEmojis.pickerHoveredEmoji.shortcode"
                :style="$store.customEmojis.getEmojiCropStyle($store.customEmojis.pickerHoveredEmoji)"
                class="block" />
            </template>
            <template x-if="!$store.customEmojis.getEmojiCropStyle($store.customEmojis.pickerHoveredEmoji)">
              <img :src="$store.customEmojis.pickerHoveredEmoji.url"
                :alt="$store.customEmojis.pickerHoveredEmoji.shortcode"
                class="max-w-full max-h-full object-contain" />
            </template>
          </div>
          <div class="min-w-0">
            <div class="font-mono text-xs font-semibold truncate" style="color: var(--wiki-accent);"
              x-text="':' + $store.customEmojis.pickerHoveredEmoji.shortcode + ':'"></div>
            <div class="text-[10px] truncate" style="color: var(--wiki-text-muted);"
              x-text="($store.customEmojis.pickerHoveredEmoji.name || '') + ' · ' + ($store.customEmojis.pickerHoveredEmoji.category || 'General')"></div>
          </div>
        </div>
      </template>

      <!-- Estado por defecto -->
      <template x-if="!$store.customEmojis.pickerHoveredEmoji">
        <div class="flex items-center gap-1.5 min-w-0 truncate text-[11px]" style="color: var(--wiki-text-muted);">
          <i data-lucide="sparkles" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);"></i>
          <span class="truncate">Shift+clic para insertar varios · ↑↓←→ navegar</span>
        </div>
      </template>

      <div class="flex items-center gap-2 shrink-0 text-[11px]">
        <button type="button"
          @click="$store.customEmojis.closePicker(); $store.steamEmojis.open('packs');"
          class="wiki-flat-btn !py-0.5 !px-1 text-[11px]">
          <i data-lucide="gamepad-2" class="w-3.5 h-3.5"></i>
          <span>Steam</span>
        </button>

        <span class="wiki-flat-divider"></span>

        <button type="button"
          @click="$store.customEmojis.closePicker(); $store.settings.openModal('emojis');"
          class="wiki-flat-btn !py-0.5 !px-1 text-[11px]">
          <i data-lucide="sliders" class="w-3.5 h-3.5"></i>
          <span>Gestionar</span>
        </button>
      </div>
    </div>

  </div>
</div>
`;
}
