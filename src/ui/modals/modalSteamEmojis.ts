/**
 * @file src/ui/modals/modalSteamEmojis.ts
 * Catálogo y explorador de emoticonos de Steam adaptado al tema activo (--wiki-*),
 * con previews transparentes y diseño editorial consistente.
 */

export function renderModalSteamEmojis(): string {
  return `<!-- ==============================================================
     MODAL: CATÁLOGO Y EXPLORADOR DE EMOTICONOS DE STEAM
     ============================================================== -->
<div id="steam-emojis-modal" x-data x-show="$store.steamEmojis.isOpen" x-cloak
  class="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm"
  @keydown.escape.window="$store.steamEmojis.close()" x-transition:enter="transition ease-out duration-200"
  x-transition:enter-start="opacity-0 scale-95" x-transition:enter-end="opacity-100 scale-100"
  x-transition:leave="transition ease-in duration-150" x-transition:leave-start="opacity-100 scale-100"
  x-transition:leave-end="opacity-0 scale-95">

  <!-- Backdrop -->
  <div class="absolute inset-0" @click="$store.steamEmojis.close()"></div>

  <!-- Ventana Modal -->
  <template x-if="$store.steamEmojis.isOpen">
    <div
      class="relative z-10 w-full max-w-5xl max-h-[92vh] flex flex-col border shadow-2xl overflow-hidden"
      style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border-strong); color: var(--wiki-text-main);"
      @click.stop>

      <!-- 1. Cabecera -->
      <div class="px-4 sm:px-5 py-3.5 border-b flex items-center justify-between gap-4 shrink-0"
        style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border);">
        <div class="flex items-center gap-3 min-w-0">
          <i data-lucide="gamepad-2" class="w-5 h-5 shrink-0" style="color: var(--wiki-accent);"></i>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="font-title text-base sm:text-lg font-bold uppercase tracking-wider truncate m-0"
                style="color: var(--wiki-text-main);">
                Catálogo de Emoticonos de Steam
              </h2>
              <span class="text-[10px] font-mono uppercase px-1.5 py-0.5 border shrink-0"
                style="background: var(--wiki-accent-dim); border-color: var(--wiki-accent); color: var(--wiki-accent);">
                Steam CDN
              </span>
            </div>
            <p class="text-xs truncate m-0" style="color: var(--wiki-text-muted);">
              Añade emoticonos oficiales de tus juegos para usarlos con <code class="font-mono" style="color: var(--wiki-accent);">:codigo:</code> en cualquier ficha.
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2.5 shrink-0">
          <div class="hidden md:flex items-center gap-1.5 px-2.5 py-1 border text-xs font-mono"
            style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border); color: var(--wiki-text-muted);">
            <span>Librería:</span>
            <strong style="color: var(--wiki-text-main);" x-text="$store.customEmojis.totalCount + ' / ' + $store.customEmojis.maxCapacity"></strong>
          </div>

          <button type="button" @click="$store.steamEmojis.close()"
            class="souls-btn !p-1.5 !border-0 !bg-transparent" title="Cerrar (Esc)">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>
      </div>

      <!-- 2. Subpestañas -->
      <div class="px-4 sm:px-5 py-2.5 border-b flex items-center justify-between gap-3 shrink-0 flex-wrap"
        style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border);">
        <div class="wiki-segmented">
          <button type="button" @click="$store.steamEmojis.setTab('packs')"
            class="wiki-segmented-btn inline-flex items-center gap-1.5"
            :class="{ 'is-active': $store.steamEmojis.activeTab === 'packs' }">
            <i data-lucide="package" class="w-3.5 h-3.5"></i>
            <span>Packs Populares</span>
            <span class="font-mono text-[10px] opacity-65 tabular-nums" x-text="$store.steamEmojis.allPacks.length"></span>
          </button>

          <button type="button" @click="$store.steamEmojis.setTab('search')"
            class="wiki-segmented-btn inline-flex items-center gap-1.5"
            :class="{ 'is-active': $store.steamEmojis.activeTab === 'search' }">
            <i data-lucide="search" class="w-3.5 h-3.5"></i>
            <span>Buscar por Juego</span>
          </button>

          <button type="button" @click="$store.steamEmojis.setTab('installed')"
            class="wiki-segmented-btn inline-flex items-center gap-1.5"
            :class="{ 'is-active': $store.steamEmojis.activeTab === 'installed' }">
            <i data-lucide="check-circle" class="w-3.5 h-3.5"></i>
            <span>Instalados</span>
            <span class="font-mono text-[10px] opacity-65 tabular-nums" x-text="$store.steamEmojis.installedSteamEmojis.length"></span>
          </button>
        </div>

        <template x-if="$store.steamEmojis.selectedPack && $store.steamEmojis.activeTab === 'packs'">
          <button type="button" @click="$store.steamEmojis.closePackDetail()"
            class="souls-btn !py-1 !px-2.5 text-xs">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
            <span>Ver todos los packs</span>
          </button>
        </template>
      </div>

      <!-- 3. Contenido Scrolleable -->
      <div class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 custom-scrollbar">

        <!-- SUB-TAB A: PACKS POPULARES -->
        <div x-show="$store.steamEmojis.activeTab === 'packs'" class="space-y-5">

          <!-- Vista Detallada de Pack Individual -->
          <template x-if="$store.steamEmojis.selectedPack">
            <div class="space-y-4">
              <div class="p-4 border flex flex-col md:flex-row md:items-center justify-between gap-4"
                style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border-strong);">
                <div class="flex items-center gap-3.5">
                  <div class="w-12 h-12 flex items-center justify-center shrink-0 bg-transparent">
                    <img :src="$store.steamEmojis.selectedPack.icon" :alt="$store.steamEmojis.selectedPack.name" class="w-full h-full object-contain" />
                  </div>
                  <div>
                    <div class="flex items-center gap-2 flex-wrap">
                      <h3 class="font-title text-base font-bold uppercase tracking-wider m-0" style="color: var(--wiki-text-main);" x-text="$store.steamEmojis.selectedPack.name"></h3>
                      <span class="px-1.5 py-0.5 text-[10px] font-mono uppercase border"
                        style="background: var(--wiki-accent-dim); color: var(--wiki-accent); border-color: var(--wiki-accent);"
                        x-text="$store.steamEmojis.selectedPack.badge"></span>
                    </div>
                    <p class="text-xs mt-0.5 mb-0" style="color: var(--wiki-text-muted);" x-text="$store.steamEmojis.selectedPack.description"></p>
                    <span class="text-[11px] font-mono block mt-1" style="color: var(--wiki-text-dim);"
                      x-text="$store.steamEmojis.selectedPack.emojis.length + ' emoticonos · Categoría: ' + $store.steamEmojis.selectedPack.category"></span>
                  </div>
                </div>

                <div class="flex items-center gap-2 shrink-0 flex-wrap">
                  <button type="button" @click="$store.steamEmojis.installPack($store.steamEmojis.selectedPack)"
                    class="souls-btn souls-btn-primary text-xs">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span>Añadir Pack Completo</span>
                  </button>
                  <button type="button" @click="$store.steamEmojis.uninstallPack($store.steamEmojis.selectedPack)"
                    class="souls-btn souls-btn-danger text-xs">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    <span>Desinstalar</span>
                  </button>
                </div>
              </div>

              <!-- Grid de Emoticonos del Pack -->
              <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                <template x-for="emoji in $store.steamEmojis.selectedPack.emojis" :key="emoji.shortcode">
                  <div class="p-3 border transition-colors flex flex-col items-center text-center justify-between gap-2 group relative"
                    :style="$store.steamEmojis.isEmojiAdded(emoji.shortcode)
                      ? 'border-color: var(--wiki-accent); background: var(--wiki-accent-dim);'
                      : 'border-color: var(--wiki-border); background: var(--wiki-bg-elevated);'">

                    <template x-if="$store.steamEmojis.isEmojiAdded(emoji.shortcode)">
                      <span class="absolute top-1 right-1 px-1 py-0.5 font-mono font-bold text-[8px] uppercase"
                        style="background: var(--wiki-accent); color: #0B0F19;">
                        AÑADIDO
                      </span>
                    </template>

                    <div class="w-11 h-11 flex items-center justify-center shrink-0 bg-transparent group-hover:scale-110 transition-transform">
                      <img :src="emoji.url" :alt="emoji.name" class="max-w-full max-h-full object-contain" loading="lazy" @error="$event.target.style.display='none'" />
                    </div>

                    <div class="w-full min-w-0">
                      <span class="font-mono text-xs font-semibold truncate block" style="color: var(--wiki-accent);" x-text="':' + emoji.shortcode + ':'"></span>
                      <p class="text-[10px] truncate m-0" style="color: var(--wiki-text-muted);" x-text="emoji.name"></p>
                    </div>

                    <button type="button" @click="$store.steamEmojis.toggleEmoji(emoji, $store.steamEmojis.selectedPack.category)"
                      class="souls-btn w-full !py-1 !px-2 text-[10px]"
                      :class="$store.steamEmojis.isEmojiAdded(emoji.shortcode) ? 'souls-btn-danger' : ''">
                      <span x-text="$store.steamEmojis.isEmojiAdded(emoji.shortcode) ? 'Quitar' : '+ Añadir'"></span>
                    </button>
                  </div>
                </template>
              </div>
            </div>
          </template>

          <!-- Vista General de Packs -->
          <template x-if="!$store.steamEmojis.selectedPack">
            <div class="space-y-4">
              <div class="relative">
                <i data-lucide="search" class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style="color: var(--wiki-text-dim);"></i>
                <input type="text"
                  class="souls-input text-xs"
                  style="padding-left: 34px !important; padding-right: 30px !important;"
                  placeholder="Filtrar packs por juego o temática (Counter-Strike, Portal, Undertale, Hollow Knight, Terraria)..."
                  x-model="$store.steamEmojis.query" />
                <button type="button" x-show="$store.steamEmojis.query" @click="$store.steamEmojis.query = ''"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer" style="color: var(--wiki-text-muted);">
                  <i data-lucide="x" class="w-3.5 h-3.5"></i>
                </button>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <template x-for="pack in $store.steamEmojis.filteredPacks" :key="pack.id">
                  <div class="p-4 border transition-colors flex flex-col justify-between gap-3 group"
                    style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border);">
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex items-center gap-3 min-w-0">
                        <div class="w-11 h-11 flex items-center justify-center shrink-0 bg-transparent group-hover:scale-105 transition-transform">
                          <img :src="pack.icon" :alt="pack.name" class="w-full h-full object-contain" @error="$event.target.style.display='none'" />
                        </div>
                        <div class="min-w-0">
                          <div class="flex items-center gap-2 flex-wrap">
                            <h4 class="font-title text-sm font-bold uppercase tracking-wider truncate m-0" style="color: var(--wiki-text-main);" x-text="pack.name"></h4>
                            <span class="px-1.5 py-0.5 text-[9px] font-mono uppercase border"
                              style="background: var(--wiki-accent-dim); color: var(--wiki-accent); border-color: var(--wiki-accent);"
                              x-text="pack.badge"></span>
                          </div>
                          <p class="text-[11px] line-clamp-1 mt-0.5 mb-0" style="color: var(--wiki-text-muted);" x-text="pack.description"></p>
                        </div>
                      </div>

                      <span class="text-[10px] font-mono shrink-0 px-2 py-0.5 border"
                        :style="$store.steamEmojis.isPackFullyAdded(pack)
                          ? 'background: var(--wiki-accent-dim); color: var(--wiki-accent); border-color: var(--wiki-accent);'
                          : 'background: var(--wiki-bg-canvas); color: var(--wiki-text-muted); border-color: var(--wiki-border);'"
                        x-text="$store.steamEmojis.getPackAddedCount(pack) + ' / ' + pack.emojis.length"></span>
                    </div>

                    <!-- Miniaturas del pack (transparentes) -->
                    <div class="py-1.5 px-2 border flex items-center gap-2 overflow-x-auto custom-scrollbar"
                      style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border);">
                      <template x-for="emoji in pack.emojis.slice(0, 8)" :key="emoji.shortcode">
                        <div class="w-7 h-7 p-0.5 shrink-0 flex items-center justify-center relative bg-transparent"
                          :title="':' + emoji.shortcode + ': - ' + emoji.name">
                          <img :src="emoji.url" :alt="emoji.shortcode" class="w-full h-full object-contain" loading="lazy" @error="$event.target.style.display='none'" />
                          <template x-if="$store.steamEmojis.isEmojiAdded(emoji.shortcode)">
                            <div class="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full" style="background: var(--wiki-accent);"></div>
                          </template>
                        </div>
                      </template>
                      <template x-if="pack.emojis.length > 8">
                        <span class="text-[10px] font-mono shrink-0 px-1" style="color: var(--wiki-text-muted);"
                          x-text="'+' + (pack.emojis.length - 8)"></span>
                      </template>
                    </div>

                    <div class="flex items-center justify-between gap-2 pt-1 border-t" style="border-color: var(--wiki-border);">
                      <button type="button" @click="$store.steamEmojis.openPackDetail(pack)"
                        class="souls-btn !py-1 !px-2.5 text-xs">
                        <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                        <span>Ver Emoticonos</span>
                      </button>

                      <button type="button" @click="$store.steamEmojis.installPack(pack)"
                        class="souls-btn !py-1 !px-3 text-xs"
                        :class="{ 'souls-btn-primary': !$store.steamEmojis.isPackFullyAdded(pack) }">
                        <i data-lucide="check" class="w-3.5 h-3.5" x-show="$store.steamEmojis.isPackFullyAdded(pack)"></i>
                        <i data-lucide="download" class="w-3.5 h-3.5" x-show="!$store.steamEmojis.isPackFullyAdded(pack)"></i>
                        <span x-text="$store.steamEmojis.isPackFullyAdded(pack) ? 'Instalado' : '+ Añadir Pack'"></span>
                      </button>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </template>
        </div>

        <!-- SUB-TAB B: CATÁLOGO LIBRE POR JUEGO -->
        <div x-show="$store.steamEmojis.activeTab === 'search'" class="space-y-5">
          <div class="space-y-3">
            <div class="relative">
              <i data-lucide="search" class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style="color: var(--wiki-accent);" :class="$store.steamEmojis.isSearching ? 'animate-spin' : ''"></i>
              <input type="text"
                class="souls-input text-xs"
                style="padding-left: 34px !important; padding-right: 30px !important;"
                placeholder="Busca cualquier juego de Steam (PAYDAY 2, Dead by Daylight, Dark Souls, Celeste, OMORI, Rust)..."
                x-model="$store.steamEmojis.searchQuery"
                @input.debounce.300ms="$store.steamEmojis.onSearchInput()" />
              <button type="button" x-show="$store.steamEmojis.searchQuery" @click="$store.steamEmojis.searchQuery = ''; $store.steamEmojis.searchResults = []"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer" style="color: var(--wiki-text-muted);">
                <i data-lucide="x" class="w-3.5 h-3.5"></i>
              </button>
            </div>

            <!-- Resultados de autocompletado -->
            <div x-show="$store.steamEmojis.searchResults.length > 0"
              class="p-2 border space-y-1 max-h-56 overflow-y-auto custom-scrollbar shadow-lg"
              style="background: var(--wiki-bg-elevated); border-color: var(--wiki-accent);">
              <div class="text-[10px] font-mono px-2 py-1 uppercase font-bold tracking-wider" style="color: var(--wiki-accent);">
                Juegos encontrados:
              </div>
              <template x-for="game in $store.steamEmojis.searchResults" :key="game.appid">
                <button type="button" @click="$store.steamEmojis.selectGame(game); $store.steamEmojis.searchResults = []"
                  class="w-full px-3 py-2 text-left text-xs hover:bg-white/10 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  style="color: var(--wiki-text-main);">
                  <span class="font-semibold truncate" x-text="game.name"></span>
                  <span class="text-[10px] font-mono shrink-0" style="color: var(--wiki-text-muted);" x-text="'AppID: ' + game.appid"></span>
                </button>
              </template>
            </div>

            <!-- Juegos destacados -->
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[11px] font-mono mr-1" style="color: var(--wiki-text-muted);">Populares:</span>
              <template x-for="fg in $store.steamEmojis.featuredGames" :key="fg.appid">
                <button type="button" @click="$store.steamEmojis.selectGame(fg)"
                  class="souls-btn !px-2.5 !py-1 text-xs"
                  :class="{ 'souls-btn-primary': $store.steamEmojis.selectedGame?.appid === fg.appid }"
                  x-text="fg.name"></button>
              </template>
            </div>
          </div>

          <!-- Cabecera del Juego Seleccionado -->
          <template x-if="$store.steamEmojis.selectedGame">
            <div class="p-3.5 border flex flex-col md:flex-row md:items-center justify-between gap-3"
              style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border-strong);">
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="font-title text-base font-bold uppercase tracking-wider truncate m-0" style="color: var(--wiki-text-main);" x-text="$store.steamEmojis.selectedGame.name"></h3>
                  <span class="px-1.5 py-0.5 text-[10px] font-mono border"
                    style="background: var(--wiki-bg-canvas); border-color: var(--wiki-border); color: var(--wiki-text-muted);"
                    x-text="'AppID: ' + $store.steamEmojis.selectedGame.appid"></span>
                </div>
                <p class="text-xs mt-0.5 mb-0" style="color: var(--wiki-text-muted);"
                  x-text="$store.steamEmojis.selectedGameEmojis.length + ' emoticonos disponibles en Steam para este juego.'"></p>
              </div>

              <button type="button" @click="$store.steamEmojis.installAllFromActiveGame()"
                :disabled="$store.steamEmojis.isLoading || $store.steamEmojis.selectedGameEmojis.length === 0"
                class="souls-btn souls-btn-primary text-xs disabled:opacity-50 shrink-0">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                <span>Añadir Todos</span>
              </button>
            </div>
          </template>

          <!-- Spinner -->
          <div x-show="$store.steamEmojis.isLoading" class="flex flex-col items-center justify-center py-14 space-y-3">
            <div class="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin" style="border-color: var(--wiki-accent); border-top-color: transparent;"></div>
            <p class="text-xs font-mono uppercase tracking-wider m-0" style="color: var(--wiki-accent);">Cargando emoticonos de Steam...</p>
          </div>

          <!-- Vacío -->
          <div x-show="!$store.steamEmojis.isLoading && $store.steamEmojis.selectedGame && $store.steamEmojis.selectedGameEmojis.length === 0"
            class="flex flex-col items-center justify-center py-14 text-center space-y-2.5">
            <i data-lucide="inbox" class="w-9 h-9" style="color: var(--wiki-text-muted);"></i>
            <p class="text-sm font-semibold m-0">No se detectaron emoticonos para este juego</p>
            <p class="text-xs max-w-sm m-0" style="color: var(--wiki-text-muted);">Prueba buscando otro título o elige uno de los juegos recomendados.</p>
          </div>

          <!-- Grid del Juego -->
          <div x-show="!$store.steamEmojis.isLoading && $store.steamEmojis.selectedGameEmojis.length > 0"
            class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            <template x-for="emoji in $store.steamEmojis.selectedGameEmojis" :key="emoji.shortcode">
              <div class="p-3 border transition-colors flex flex-col items-center text-center justify-between gap-2 group relative"
                :style="$store.steamEmojis.isEmojiAdded(emoji.shortcode)
                  ? 'border-color: var(--wiki-accent); background: var(--wiki-accent-dim);'
                  : 'border-color: var(--wiki-border); background: var(--wiki-bg-elevated);'">

                <template x-if="$store.steamEmojis.isEmojiAdded(emoji.shortcode)">
                  <span class="absolute top-1 right-1 px-1 py-0.5 font-mono font-bold text-[8px] uppercase"
                    style="background: var(--wiki-accent); color: #0B0F19;">AÑADIDO</span>
                </template>

                <div class="w-11 h-11 flex items-center justify-center shrink-0 bg-transparent group-hover:scale-110 transition-transform">
                  <img :src="emoji.url" :alt="emoji.name" class="max-w-full max-h-full object-contain" loading="lazy" @error="$event.target.style.display='none'" />
                </div>

                <div class="w-full min-w-0">
                  <span class="font-mono text-xs font-semibold truncate block" style="color: var(--wiki-accent);" x-text="':' + emoji.shortcode + ':'"></span>
                  <p class="text-[10px] truncate m-0" style="color: var(--wiki-text-muted);" x-text="emoji.name"></p>
                </div>

                <button type="button" @click="$store.steamEmojis.toggleEmoji(emoji, $store.steamEmojis.selectedGame?.name || 'Steam')"
                  class="souls-btn w-full !py-1 !px-2 text-[10px]"
                  :class="$store.steamEmojis.isEmojiAdded(emoji.shortcode) ? 'souls-btn-danger' : ''">
                  <span x-text="$store.steamEmojis.isEmojiAdded(emoji.shortcode) ? 'Quitar' : '+ Añadir'"></span>
                </button>
              </div>
            </template>
          </div>
        </div>

        <!-- SUB-TAB C: INSTALADOS -->
        <div x-show="$store.steamEmojis.activeTab === 'installed'" class="space-y-4">
          <div class="flex items-center justify-between border-b pb-2 text-xs font-mono" style="border-color: var(--wiki-border);">
            <span>Emoticonos de Steam en tu librería <span class="opacity-65 tabular-nums ml-1" x-text="$store.steamEmojis.installedSteamEmojis.length"></span></span>
            <span style="color: var(--wiki-text-muted);">Listos para usar con :codigo:</span>
          </div>

          <div x-show="$store.steamEmojis.installedSteamEmojis.length === 0"
            class="flex flex-col items-center justify-center py-14 text-center space-y-3">
            <i data-lucide="package-open" class="w-10 h-10" style="color: var(--wiki-text-muted);"></i>
            <p class="text-sm font-semibold m-0">Aún no has añadido emojis de Steam</p>
            <p class="text-xs max-w-sm m-0" style="color: var(--wiki-text-muted);">Explora «Packs Populares» o «Buscar por Juego» para añadir emoticonos con un clic.</p>
            <button type="button" @click="$store.steamEmojis.setTab('packs')" class="souls-btn souls-btn-primary text-xs">
              Ver Packs Populares
            </button>
          </div>

          <div x-show="$store.steamEmojis.installedSteamEmojis.length > 0"
            class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            <template x-for="emoji in $store.steamEmojis.installedSteamEmojis" :key="emoji.id">
              <div class="p-3 border flex flex-col items-center text-center justify-between gap-2 group"
                style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border);">
                <div class="w-11 h-11 flex items-center justify-center shrink-0 bg-transparent group-hover:scale-110 transition-transform">
                  <img :src="emoji.url" :alt="emoji.name" class="max-w-full max-h-full object-contain" loading="lazy" @error="$event.target.style.display='none'" />
                </div>
                <div class="w-full min-w-0">
                  <span class="font-mono text-xs font-semibold truncate block" style="color: var(--wiki-accent);" x-text="':' + emoji.shortcode + ':'"></span>
                  <p class="text-[10px] truncate m-0" style="color: var(--wiki-text-muted);" x-text="emoji.name"></p>
                </div>
                <button type="button" @click="$store.customEmojis.deleteEmoji(emoji.id)"
                  class="souls-btn souls-btn-danger w-full !py-1 !px-2 text-[10px]">
                  Eliminar
                </button>
              </div>
            </template>
          </div>
        </div>

      </div>

      <!-- 4. Pie -->
      <div class="px-4 sm:px-5 py-3 border-t flex items-center justify-between gap-3 shrink-0 flex-wrap"
        style="background: var(--wiki-bg-elevated); border-color: var(--wiki-border);">
        <div class="text-xs font-mono flex items-center gap-1.5" style="color: var(--wiki-text-muted);">
          <i data-lucide="smile" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
          <span>Se sincronizan en IndexedDB y se autocompletan al escribir <code>:codigo:</code>.</span>
        </div>

        <button type="button" @click="$store.steamEmojis.close()" class="souls-btn souls-btn-primary text-xs">
          Listo
        </button>
      </div>

    </div>
  </template>
</div>
`;
}
