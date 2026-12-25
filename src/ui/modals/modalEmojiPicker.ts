/**
 * @file src/ui/modals/modalEmojiPicker.ts
 * Selector flotante de emoticonos personalizados adaptado al tema activo (--wiki-*),
 * con vista previa de inspección tipo Discord y soporte de transparencia limpia.
 */

export function renderModalEmojiPicker(): string {
  return `<!-- ==============================================================
     MODAL FLOTANTE: SELECTOR RÁPIDO DE EMOTICONOS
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

  <!-- Contenedor del Modal (tematizado con variables --wiki-*) -->
  <div class="relative w-full max-w-lg border shadow-2xl overflow-hidden flex flex-col max-h-[85vh] z-10"
    style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border-strong); color: var(--wiki-text-main);"
    @click.stop>

    <!-- Cabecera -->
    <div class="px-4 py-3 border-b flex items-center justify-between gap-3 shrink-0"
      style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border);">
      <div class="flex items-center gap-2.5 min-w-0">
        <i data-lucide="smile" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h3 class="font-title text-sm font-bold uppercase tracking-wider truncate m-0"
              style="color: var(--wiki-text-main);">Selector de Emojis</h3>
            <span class="text-[10px] font-mono px-1.5 py-0.5 border"
              style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border); color: var(--wiki-text-muted);"
              x-text="$store.customEmojis.totalCount"></span>
          </div>
        </div>
      </div>

      <button type="button" @click="$store.customEmojis.closePicker()"
        class="souls-btn !p-1.5 !border-0 !bg-transparent"
        title="Cerrar selector (Esc)">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>

    <!-- Buscador y Filtros -->
    <div class="p-3 border-b space-y-2.5 shrink-0"
      style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border);">
      <div class="relative">
        <i data-lucide="search" class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          style="color: var(--wiki-text-dim);"></i>
        <input type="text" id="emoji-picker-search-input"
          x-model="$store.customEmojis.pickerQuery"
          class="souls-input text-xs font-mono"
          style="padding-left: 32px !important; padding-right: 26px !important;"
          placeholder="Buscar por :codigo: o nombre..." />
        <button type="button" x-show="$store.customEmojis.pickerQuery" @click="$store.customEmojis.pickerQuery = ''"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer" style="color: var(--wiki-text-muted);">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>

      <!-- Filtro de Categorías -->
      <div class="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-0.5">
        <button type="button" @click="$store.customEmojis.pickerCategory = 'all'"
          class="souls-btn !px-2 !py-1 text-[11px] whitespace-nowrap shrink-0"
          :class="{ 'souls-btn-primary': $store.customEmojis.pickerCategory === 'all' }">
          Todos
        </button>

        <template x-if="$store.customEmojis.favoriteEmojis.length > 0">
          <button type="button" @click="$store.customEmojis.pickerCategory = 'favorites'"
            class="souls-btn !px-2 !py-1 text-[11px] whitespace-nowrap shrink-0"
            :class="{ 'souls-btn-primary': $store.customEmojis.pickerCategory === 'favorites' }">
            <i data-lucide="star" class="w-3 h-3"></i>
            <span>Favoritos <span class="opacity-65 tabular-nums ml-0.5" x-text="$store.customEmojis.favoriteEmojis.length"></span></span>
          </button>
        </template>

        <template x-if="$store.customEmojis.recentEmojis.length > 0">
          <button type="button" @click="$store.customEmojis.pickerCategory = 'recents'"
            class="souls-btn !px-2 !py-1 text-[11px] whitespace-nowrap shrink-0"
            :class="{ 'souls-btn-primary': $store.customEmojis.pickerCategory === 'recents' }">
            <i data-lucide="clock" class="w-3 h-3"></i>
            <span>Recientes</span>
          </button>
        </template>

        <template x-for="cat in $store.customEmojis.categories" :key="'pcat-' + cat">
          <button type="button" @click="$store.customEmojis.pickerCategory = cat"
            class="souls-btn !px-2 !py-1 text-[11px] whitespace-nowrap shrink-0"
            :class="{ 'souls-btn-primary': $store.customEmojis.pickerCategory === cat }"
            x-text="cat"></button>
        </template>
      </div>
    </div>

    <!-- Lista / Grilla de Emojis -->
    <div class="p-3 overflow-y-auto custom-scrollbar flex-1 min-h-[220px] max-h-[380px] space-y-3"
      @mouseleave="$store.customEmojis.pickerHoveredEmoji = null">

      <!-- Acceso Rápido: Favoritos y Recientes -->
      <template x-if="!$store.customEmojis.pickerQuery && $store.customEmojis.pickerCategory === 'all' && ($store.customEmojis.favoriteEmojis.length > 0 || $store.customEmojis.recentEmojis.length > 0)">
        <div class="space-y-2 pb-2.5 border-b" style="border-color: var(--wiki-border);">
          <template x-if="$store.customEmojis.favoriteEmojis.length > 0">
            <div class="space-y-1">
              <span class="text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1"
                style="color: var(--wiki-accent);">
                <i data-lucide="star" class="w-3 h-3"></i>
                <span>Favoritos</span>
              </span>
              <div class="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-0.5">
                <template x-for="fav in $store.customEmojis.favoriteEmojis.slice(0, 10)" :key="'fav-strip-' + fav.id">
                  <button type="button"
                    @click="$store.customEmojis.selectEmoji(fav)"
                    @mouseenter="$store.customEmojis.pickerHoveredEmoji = fav"
                    class="w-9 h-9 border flex items-center justify-center p-1 shrink-0 transition-transform hover:scale-110 active:scale-95 cursor-pointer bg-transparent"
                    style="border-color: var(--wiki-border);"
                    :title="fav.name + ' (:' + fav.shortcode + ':)'">
                    <img :src="fav.url" :alt="':' + fav.shortcode + ':'" class="max-w-full max-h-full object-contain select-none pointer-events-none" />
                  </button>
                </template>
              </div>
            </div>
          </template>

          <template x-if="$store.customEmojis.recentEmojis.length > 0">
            <div class="space-y-1">
              <span class="text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1"
                style="color: var(--wiki-text-muted);">
                <i data-lucide="clock" class="w-3 h-3"></i>
                <span>Recientes</span>
              </span>
              <div class="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-0.5">
                <template x-for="rec in $store.customEmojis.recentEmojis.slice(0, 10)" :key="'rec-strip-' + rec.id">
                  <button type="button"
                    @click="$store.customEmojis.selectEmoji(rec)"
                    @mouseenter="$store.customEmojis.pickerHoveredEmoji = rec"
                    class="w-9 h-9 border flex items-center justify-center p-1 shrink-0 transition-transform hover:scale-110 active:scale-95 cursor-pointer bg-transparent"
                    style="border-color: var(--wiki-border);"
                    :title="rec.name + ' (:' + rec.shortcode + ':)'">
                    <img :src="rec.url" :alt="':' + rec.shortcode + ':'" class="max-w-full max-h-full object-contain select-none pointer-events-none" />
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
            <p class="text-xs font-bold uppercase tracking-wider m-0" style="color: var(--wiki-text-main);">
              Aún no tienes emojis guardados
            </p>
            <p class="text-[11px] m-0" style="color: var(--wiki-text-muted);">
              Sube tus propios PNG, WebP o GIFs animados en Ajustes o importa packs de Steam.
            </p>
          </div>
          <button type="button"
            @click="$store.customEmojis.closePicker(); $store.settings.openModal('emojis');"
            class="souls-btn souls-btn-primary text-xs">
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

      <!-- Grilla interactiva -->
      <template x-if="$store.customEmojis.filteredPickerList.length > 0">
        <div class="grid grid-cols-5 sm:grid-cols-6 gap-1.5">
          <template x-for="emoji in $store.customEmojis.filteredPickerList" :key="'pick-' + emoji.id">
            <div role="button" tabindex="0"
              @click="$store.customEmojis.selectEmoji(emoji)"
              @keydown.enter.prevent="$store.customEmojis.selectEmoji(emoji)"
              @mouseenter="$store.customEmojis.pickerHoveredEmoji = emoji"
              class="p-2 border transition-all flex flex-col items-center justify-center gap-1 group cursor-pointer relative hover:scale-105 active:scale-95 bg-transparent"
              style="border-color: var(--wiki-border);"
              :title="emoji.name + ' (:' + emoji.shortcode + ':)'">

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

              <!-- Miniatura transparente -->
              <div class="w-9 h-9 flex items-center justify-center p-0.5 pointer-events-none bg-transparent">
                <img :src="emoji.url" :alt="':' + emoji.shortcode + ':'"
                  class="max-w-full max-h-full object-contain select-none transition-transform group-hover:scale-110"
                  @error="$event.target.style.display='none'" />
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

    <!-- Pie del Picker: Inspector ampliado al pasar el cursor (estilo Discord) + accesos -->
    <div class="px-3.5 py-2.5 border-t flex items-center justify-between gap-3 text-xs shrink-0 min-h-[52px]"
      style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border);">

      <!-- Estado con emoji bajo cursor -->
      <template x-if="$store.customEmojis.pickerHoveredEmoji">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <img :src="$store.customEmojis.pickerHoveredEmoji.url"
            :alt="$store.customEmojis.pickerHoveredEmoji.shortcode"
            class="w-8 h-8 object-contain shrink-0" />
          <div class="min-w-0">
            <div class="font-mono text-xs font-bold truncate" style="color: var(--wiki-accent);"
              x-text="':' + $store.customEmojis.pickerHoveredEmoji.shortcode + ':'"></div>
            <div class="text-[10px] truncate" style="color: var(--wiki-text-muted);"
              x-text="($store.customEmojis.pickerHoveredEmoji.name || '') + ' · ' + ($store.customEmojis.pickerHoveredEmoji.category || 'General')"></div>
          </div>
        </div>
      </template>

      <!-- Estado por defecto -->
      <template x-if="!$store.customEmojis.pickerHoveredEmoji">
        <div class="flex items-center gap-1.5 min-w-0 truncate text-[11px] font-mono" style="color: var(--wiki-text-muted);">
          <i data-lucide="sparkles" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);"></i>
          <span class="truncate">Escribe <code>:codigo:</code> o haz clic para insertar</span>
        </div>
      </template>

      <div class="flex items-center gap-2.5 shrink-0 text-[11px] font-mono">
        <button type="button"
          @click="$store.customEmojis.closePicker(); $store.steamEmojis.open('packs');"
          class="flex items-center gap-1 cursor-pointer transition-colors hover:underline"
          style="color: var(--wiki-accent);">
          <i data-lucide="gamepad-2" class="w-3.5 h-3.5"></i>
          <span>Steam</span>
        </button>

        <button type="button"
          @click="$store.customEmojis.closePicker(); $store.settings.openModal('emojis');"
          class="flex items-center gap-1 cursor-pointer transition-colors hover:underline"
          style="color: var(--wiki-text-main);">
          <i data-lucide="sliders" class="w-3.5 h-3.5"></i>
          <span>Gestionar</span>
        </button>
      </div>
    </div>

  </div>
</div>
`;
}
