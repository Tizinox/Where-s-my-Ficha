/**
 * @file src/ui/modals/modalCropper.ts
 */

export function renderModalCropper(): string {
  return `<!-- ==============================================================
     CROPPER MODAL — Ajuste de imágenes (editorial, amplio y sin cajas)
     ============================================================== -->
  <div id="cropper-modal" class="modal-backdrop !z-[100000]" x-show="$store.app.showCropper" x-cloak
    x-data="{ transformMenuOpen: false }"
    x-effect="if (!$store.app.showCropper) transformMenuOpen = false"
    x-transition:enter="transition ease-out duration-200" x-transition:enter-start="opacity-0"
    x-transition:enter-end="opacity-100" x-transition:leave="transition ease-in duration-150"
    x-transition:leave-start="opacity-100" x-transition:leave-end="opacity-0"
    @keydown.escape.window="$store.app.cancelCropper()" role="dialog" aria-modal="true" aria-labelledby="cropper-title">
    <div class="absolute inset-0" @click="$store.app.cancelCropper()"></div>

    <div data-protect-contrast="true" class="modal-box cropper-modal-box relative">
      <!-- Barra superior limpia: título + selector plano de encuadre + cierre -->
      <div class="cropper-modal-header">
        <div class="flex items-baseline gap-3 min-w-0">
          <h2 id="cropper-title" class="font-title text-base sm:text-lg tracking-wide truncate"
            style="color: var(--wiki-text-main);"
            x-text="$store.app.cropperTargetType === 'wiki_cover' ? 'Encuadrar portada' : ($store.app.cropperTargetType === 'wiki_emblem' ? 'Encuadrar emblema (1:1)' : ($store.app.cropperTargetType === 'banner' ? 'Encuadrar banner (16:5)' : ($store.app.cropperTargetType === 'favicon' ? 'Encuadrar favicon (1:1)' : ($store.app.cropperTargetType === 'custom_tab_icon' ? 'Encuadrar ícono de sección (1:1)' : ($store.app.cropperTargetType === 'icon' ? 'Encuadrar ícono (1:1)' : ($store.app.cropperTargetType === 'custom_emoji' ? 'Encuadrar emoticono (1:1)' : ($store.app.cropperTargetType === 'tierlist_guest' ? 'Encuadrar operativo' : ($store.app.cropperTargetType === 'tierlist_icon' ? 'Encuadrar emblema (1:1)' : ($store.app.cropperTargetType === 'folder_icon' ? 'Encuadrar logo de carpeta (1:1)' : ($store.app.cropperTargetType === 'bg_dashboard' ? 'Encuadrar fondo del panel' : ($store.app.cropperTargetType === 'bg_tierlist' ? 'Encuadrar fondo de Tier List' : ($store.app.cropperTargetType === 'bg_character' ? 'Encuadrar fondo de ficha' : ($store.app.cropperTargetType === 'weapon' ? 'Encuadrar arma / artefacto' : ($store.app.cropperTargetType === 'skill' ? 'Encuadrar habilidad (16:9)' : 'Encuadrar imagen (3:4)'))))))))))))))">
          </h2>
          <span x-show="$store.app.cropperTargetType === 'wiki_cover' && $store.app.cropperLiveDimensionLabel" x-cloak
            class="text-[11px] font-mono shrink-0" style="color: var(--wiki-text-muted);"
            x-text="$store.app.cropperLiveDimensionLabel"></span>
        </div>

        <div class="flex items-center gap-3 ml-auto flex-wrap">
          <!-- Pestañas planas de proporción (sin cajas) -->
          <div x-show="$store.app.cropperTargetType === 'wiki_cover' || ($store.app.cropperTargetType === 'custom_emoji' && !$store.app.cropperIsGif) || $store.app.cropperTargetType === 'weapon' || $store.app.cropperTargetType === 'tierlist_guest' || $store.app.cropperTargetType === 'bg_dashboard' || $store.app.cropperTargetType === 'bg_tierlist' || $store.app.cropperTargetType === 'bg_character'"
            class="flex items-center gap-1 flex-wrap">
            <template x-if="$store.app.cropperTargetType === 'custom_emoji' && !$store.app.cropperIsGif">
              <div class="inline-flex items-center gap-1">
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'square' }"
                  @click="$store.app.setCropperAspectRatio('square')"
                  title="Cuadrado clásico 1:1">
                  1:1
                </button>
              </div>
            </template>

            <template x-if="$store.app.cropperTargetType === 'wiki_cover'">
              <div class="inline-flex items-center gap-1">
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'header' }"
                  @click="$store.app.setCropperAspectRatio('header')"
                  title="Proporción exacta de tu cabecera actual">
                  Cabecera exacta
                </button>
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'banner' }"
                  @click="$store.app.setCropperAspectRatio('banner')"
                  title="Proporción panorámica 5:1 (útil si luego aumentas el alto)">
                  5:1
                </button>
              </div>
            </template>

            <template x-if="$store.app.cropperTargetType === 'tierlist_guest'">
              <div class="inline-flex items-center gap-1">
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'square' }"
                  @click="$store.app.setCropperAspectRatio('square')">1:1</button>
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'standard' }"
                  @click="$store.app.setCropperAspectRatio('standard')">4:3</button>
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'vertical' }"
                  @click="$store.app.setCropperAspectRatio('vertical')">3:4</button>
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'horizontal' }"
                  @click="$store.app.setCropperAspectRatio('horizontal')">16:9</button>
              </div>
            </template>

            <template x-if="$store.app.cropperTargetType !== 'tierlist_guest' && $store.app.cropperTargetType !== 'wiki_cover' && $store.app.cropperTargetType !== 'custom_emoji'">
              <div class="inline-flex items-center gap-1">
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'horizontal' }"
                  @click="$store.app.setCropperAspectRatio('horizontal')">16:9</button>
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'ultrawide' }"
                  @click="$store.app.setCropperAspectRatio('ultrawide')">21:9</button>
              </div>
            </template>

            <template x-if="$store.app.cropperTargetType === 'weapon'">
              <div class="inline-flex items-center gap-1">
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'vertical' }"
                  @click="$store.app.setCropperAspectRatio('vertical')">3:4</button>
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'tall' }"
                  @click="$store.app.setCropperAspectRatio('tall')">9:16</button>
                <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
                  :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'square' }"
                  @click="$store.app.setCropperAspectRatio('square')">1:1</button>
              </div>
            </template>

            <button type="button" class="wiki-flat-tab !py-1 !px-2 text-[11px]"
              :class="{ 'is-active': $store.app.cropperAspectRatioMode === 'free' }"
              @click="$store.app.setCropperAspectRatio('free')">
              Libre
            </button>
          </div>

          <button type="button" class="wiki-flat-btn !p-1.5" @click="$store.app.cancelCropper()" title="Cerrar">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>
      </div>

      <!-- Lienzo principal amplio para la imagen -->
      <div class="cropper-modal-body">
        <div class="cropper-stage-wrap">
          <img id="cropper-image" src="" alt="Recortar imagen" />
        </div>
      </div>

      <!-- Pie mínimo y plano: zoom + menú Transformar + Cancelar / Aplicar -->
      <div class="cropper-modal-footer">
        <div class="flex items-center gap-1.5">
          <button type="button" class="wiki-flat-btn !px-2" title="Alejar (o rueda del ratón)"
            @click="$store.app.cropperZoom(-0.15)">
            <i data-lucide="zoom-out" class="w-4 h-4"></i>
          </button>
          <button type="button" class="wiki-flat-btn !px-2" title="Acercar (o rueda del ratón)"
            @click="$store.app.cropperZoom(0.15)">
            <i data-lucide="zoom-in" class="w-4 h-4"></i>
          </button>

          <span class="wiki-flat-divider mx-1"></span>

          <div class="relative" @click.outside="transformMenuOpen = false">
            <button type="button" class="wiki-flat-btn text-[11px]"
              :class="{ 'is-active': transformMenuOpen }"
              @click="transformMenuOpen = !transformMenuOpen">
              <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i>
              <span>Transformar</span>
              <i data-lucide="chevron-up" class="w-3 h-3 transition-transform" :class="transformMenuOpen ? 'rotate-180' : ''"></i>
            </button>

            <div x-show="transformMenuOpen" x-cloak class="cropper-transform-menu">
              <button type="button" class="cropper-transform-item" @click="$store.app.cropperRotate(-90)">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                <span>Rotar -90°</span>
              </button>
              <button type="button" class="cropper-transform-item" @click="$store.app.cropperRotate(90)">
                <i data-lucide="rotate-cw" class="w-3.5 h-3.5"></i>
                <span>Rotar +90°</span>
              </button>
              <button type="button" class="cropper-transform-item" @click="$store.app.cropperFlipX()">
                <i data-lucide="flip-horizontal" class="w-3.5 h-3.5"></i>
                <span>Voltear horizontal</span>
              </button>
              <button type="button" class="cropper-transform-item" @click="$store.app.cropperFlipY()">
                <i data-lucide="flip-vertical" class="w-3.5 h-3.5"></i>
                <span>Voltear vertical</span>
              </button>
              <div class="my-1 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));"></div>
              <button type="button" class="cropper-transform-item" @click="$store.app.cropperReset(); transformMenuOpen = false">
                <i data-lucide="refresh-ccw" class="w-3.5 h-3.5"></i>
                <span>Restablecer encuadre</span>
              </button>
            </div>
          </div>

          <span class="hidden md:inline text-[11px] ml-2 select-none" style="color: var(--wiki-text-muted);">
            Arrastra para encuadrar · Rueda para zoom
          </span>
        </div>

        <div class="flex items-center gap-3 ml-auto">
          <button type="button" class="wiki-flat-btn text-xs" @click="$store.app.cancelCropper()">
            Cancelar
          </button>
          <button type="button" class="wiki-flat-btn is-primary text-xs" @click="$store.app.applyCropper()">
            <i data-lucide="check" class="w-4 h-4"></i>
            <span x-text="$store.app.cropperTargetType === 'wiki_cover' ? 'Aplicar portada' : ($store.app.cropperTargetType === 'wiki_emblem' ? 'Aplicar emblema' : ($store.app.cropperTargetType === 'folder_icon' ? 'Aplicar a carpeta' : ($store.app.cropperTargetType === 'custom_emoji' ? 'Aplicar emoticono' : ($store.app.cropperTargetType === 'tierlist_icon' ? 'Aplicar emblema' : ($store.app.cropperTargetType?.startsWith('bg_') ? 'Aplicar fondo' : 'Aplicar recorte')))))"></span>
          </button>
        </div>
      </div>
    </div>
  </div>
`;
}
