/**
 * @file src/ui/tabs/tabExtras.ts
 * Pestaña Extras y Guía de Rol — Estilo B con personalidad: cabeceras con acento,
 * chips de tropo/estética/dinámicas de rol, detector vivo de muestras HEX en moodboard,
 * acceso directo a muestra de voz y bloque destacado de notas privadas.
 */

export function renderTabExtras(): string {
  return `<!-- =========================================================
               PESTAÑA 10: EXTRAS Y GUÍA DE ROL (ESTILO B CON PERSONALIDAD)
               ========================================================= -->
          <div x-show="$store.app.currentTab === 'extras'" class="space-y-5" data-tab-section="extras"
            x-data="{
              galleryDragOver: false,
              tropePresets: ['Protagonista', 'Antihéroe', 'Mentor', 'Rival', 'Estratega', 'Lobo solitario', 'Alivio cómico', 'Trágico'],
              aestheticPresets: ['Nocturno', 'Gótico', 'Minimalista', 'Solar', 'Industrial', 'Melancólico', 'Vintage'],
              rpPresets: ['Slow burn', 'Enemigos a aliados', 'Found family', 'Drama político', 'Acción', 'Slice of life'],
              countFilled(keys) {
                const ex = $store.characters.active?.extras || {};
                return keys.filter(k => typeof ex[k] === 'string' && ex[k].trim().length > 0).length;
              },
              hasToken(fieldKey, token) {
                const raw = String($store.characters.active?.extras?.[fieldKey] || '');
                const parts = raw.split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
                return parts.includes(token.toLowerCase());
              },
              toggleToken(fieldKey, token) {
                const ex = $store.characters.active?.extras;
                if (!ex) return;
                const parts = String(ex[fieldKey] || '').split(',').map(p => p.trim()).filter(Boolean);
                const idx = parts.findIndex(p => p.toLowerCase() === token.toLowerCase());
                if (idx >= 0) parts.splice(idx, 1);
                else parts.push(token);
                ex[fieldKey] = parts.join(', ');
                $store.characters.scheduleAutoSave();
              },
              extractMoodHexes() {
                const raw = String($store.characters.active?.extras?.aestheticMoodboard || '');
                const matches = raw.match(/#[0-9a-fA-F]{6}\\b/g) || [];
                const seen = new Set();
                return matches.filter(hex => {
                  const u = hex.toUpperCase();
                  if (seen.has(u)) return false;
                  seen.add(u);
                  return true;
                }).slice(0, 8);
              },
              isValidHttpUrl(url) {
                return /^https?:\\/\\//i.test(String(url || '').trim());
              }
            }">

            <!-- ──── TARJETA 1: CONCEPTO CREATIVO E INSPIRACIÓN ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="lightbulb" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Concepto creativo e inspiración narrativa
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Referencias de origen, arquetipos y el papel que cumple dentro del relato.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['conceptInspirations','narrativeRoleTropes']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['conceptInspirations','narrativeRoleTropes']) + ' / 2'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="space-y-1.5 flex flex-col justify-end">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="layers" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Fuentes de inspiración / Mezcla de concepto
                  </label>
                  <textarea class="form-textarea text-xs" rows="4"
                    x-model="$store.characters.active.extras.conceptInspirations"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Obras, personajes, mitos o ideas que inspiraron el concepto..."></textarea>
                </div>

                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="clapperboard" class="w-3.5 h-3.5 text-amber-300"></i> Rol narrativo / Tropo
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="tr in tropePresets" :key="tr">
                      <button type="button"
                        @click="toggleToken('narrativeRoleTropes', tr)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('narrativeRoleTropes', tr)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="tr"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.extras.narrativeRoleTropes"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Rol en la historia y dinámicas narrativas habituales..."></textarea>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 2: RELIQUIAS, ESTÉTICA Y GALERÍA VISUAL ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="palette" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Reliquias, estética y galería visual
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Objetos con carga emocional, atmósfera, paleta de colores y referencias gráficas.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="($store.characters.active?.extras?.gallery ?? []).length > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="($store.characters.active?.extras?.gallery ?? []).length + ' ' + (($store.characters.active?.extras?.gallery ?? []).length === 1 ? 'imagen' : 'imágenes')"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-400/50 flex flex-col">
                  <label class="form-label flex items-center gap-1.5 text-rose-300">
                    <i data-lucide="heart" class="w-3.5 h-3.5"></i> Objetos sentimentales / Reliquias
                  </label>
                  <textarea class="form-textarea text-xs flex-1" rows="4"
                    x-model="$store.characters.active.extras.sentimentalItems"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Objetos con valor personal, recuerdos o pertenencias que siempre lleva..."></textarea>
                </div>

                <div class="space-y-2 pt-2.5 border-t-2" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent);">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="palette" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Aesthetic / Paleta HEX / Moodboard
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="aes in aestheticPresets" :key="aes">
                      <button type="button"
                        @click="toggleToken('aestheticMoodboard', aes)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('aestheticMoodboard', aes)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="aes"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.extras.aestheticMoodboard"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Colores (ej. #C8AA6E, #0F172A), estaciones, ambientes o estética asociada..."></textarea>

                  <!-- Muestras HEX detectadas automáticamente -->
                  <div x-show="extractMoodHexes().length > 0" class="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span class="text-[10px] font-mono opacity-60" style="color: var(--wiki-text-muted);">Paleta detectada:</span>
                    <template x-for="hex in extractMoodHexes()" :key="hex">
                      <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono border border-white/15 bg-white/[0.04]"
                        style="color: var(--wiki-text-main, #f1f5f9);">
                        <span class="w-2.5 h-2.5 rounded-full border border-white/35 shrink-0" data-protect-circle data-protect-radius
                          :style="\`background: \${hex};\`"></span>
                        <span x-text="hex.toUpperCase()"></span>
                      </span>
                    </template>
                  </div>
                </div>
              </div>

              <!-- Galería de Referencia Visual (Sin límite, carga múltiple y arrastrar/soltar) -->
              <div class="pt-4 border-t space-y-3" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));"
                @dragover.prevent="galleryDragOver = true"
                @dragleave.self="galleryDragOver = false"
                @drop.prevent="galleryDragOver = false; $store.characters.uploadGalleryFiles($event.dataTransfer?.files)">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-2">
                    <i data-lucide="images" class="w-4 h-4" style="color: var(--wiki-accent, #C8AA6E);"></i>
                    <span class="text-xs font-semibold tracking-wide" style="color: var(--wiki-text-main, #f1f5f9);">Galería de referencia visual</span>
                    <span class="text-[10.5px] font-mono opacity-60 hidden sm:inline" style="color: var(--wiki-text-muted);">· Sin límite</span>
                  </div>
                  <div class="flex items-center gap-2.5">
                    <span x-show="($store.characters.active?.extras?.gallery ?? []).length > 0"
                      class="text-[11px] font-mono opacity-65 hidden md:inline" style="color: var(--wiki-text-muted, #94a3b8);">
                      Clic en una imagen para ampliar · Arrastra para subir más
                    </span>
                    <label for="gallery-upload" class="souls-btn !py-1 !px-2.5 text-xs no-print cursor-pointer">
                      <i data-lucide="image-plus" class="w-3.5 h-3.5"></i>
                      <span>Subir imágenes</span>
                    </label>
                  </div>
                </div>

                <input id="gallery-upload" type="file" accept="image/*" multiple class="hidden"
                  @change="$store.characters.uploadGalleryImage($event)" />

                <!-- Dropzone limpia a ancho completo cuando está vacía -->
                <label for="gallery-upload"
                  x-show="($store.characters.active?.extras?.gallery ?? []).length === 0"
                  class="gallery-dropzone-empty no-print"
                  :class="galleryDragOver ? 'is-dragover' : ''">
                  <i data-lucide="image-plus" class="w-7 h-7 opacity-80" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="space-y-0.5">
                    <div class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
                      Arrastra tus referencias aquí o haz clic para explorar
                    </div>
                    <div class="text-[11px] opacity-70" style="color: var(--wiki-text-muted, #94a3b8);">
                      Puedes subir varias imágenes a la vez (PNG, JPG, WebP o GIF animado) sin límite de cantidad.
                    </div>
                  </div>
                </label>

                <!-- Grid moderno cuando hay imágenes -->
                <div x-show="($store.characters.active?.extras?.gallery ?? []).length > 0" class="gallery-grid">
                  <template x-for="(img, imgIdx) in ($store.characters.active?.extras?.gallery ?? [])" :key="img.id">
                    <div class="gallery-cell group">
                      <div class="relative w-full h-48 flex items-center justify-center bg-black/35 overflow-hidden">
                        <img :src="img.dataUrl" :alt="img.caption || 'Referencia visual del personaje'"
                          @click="$store.app.openLightbox(img.dataUrl)" title="Clic para pantalla completa"
                          class="gallery-img print-exact"
                          :class="(img.imageFit || 'contain') === 'cover' ? 'w-full h-full object-cover fit-cover' : 'max-h-full max-w-full w-auto h-auto object-contain fit-contain'" />

                        <!-- Controles flotantes visibles al pasar el cursor -->
                        <div class="absolute inset-x-2 top-2 flex items-center justify-between gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity z-10 no-print">
                          <div class="flex items-center gap-1">
                            <button type="button"
                              class="px-2 py-1 rounded-md bg-black/80 backdrop-blur-md text-[10px] font-medium border border-white/15 text-parchment-cream hover:text-accent-gold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              @click.stop="$store.characters.toggleGalleryImageFit(img.id)"
                              title="Alternar entre Encajar y Rellenar">
                              <i :data-lucide="(img.imageFit || 'contain') === 'cover' ? 'minimize-2' : 'maximize-2'"
                                class="w-3 h-3"></i>
                              <span x-text="(img.imageFit || 'contain') === 'cover' ? 'Rellenar' : 'Encajar'"></span>
                            </button>
                            <button type="button"
                              class="w-6 h-6 rounded-md bg-black/80 backdrop-blur-md border border-white/15 text-white/75 hover:text-white disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                              :disabled="imgIdx === 0"
                              @click.stop="$store.characters.moveGalleryImage(img.id, -1)"
                              title="Mover a la izquierda">
                              <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
                            </button>
                            <button type="button"
                              class="w-6 h-6 rounded-md bg-black/80 backdrop-blur-md border border-white/15 text-white/75 hover:text-white disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                              :disabled="imgIdx === (($store.characters.active?.extras?.gallery ?? []).length - 1)"
                              @click.stop="$store.characters.moveGalleryImage(img.id, 1)"
                              title="Mover a la derecha">
                              <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>

                          <button type="button" class="gallery-cell-remove"
                            @click.stop="$store.characters.removeGalleryImage(img.id)" title="Eliminar imagen">
                            <i data-lucide="x" class="w-3.5 h-3.5"></i>
                          </button>
                        </div>

                        <!-- Insignia discreta de peso / GIF -->
                        <span x-show="img.compressedKB || img.isGif"
                          class="absolute bottom-2 left-2 text-[9.5px] bg-black/75 backdrop-blur-sm text-white/80 px-1.5 py-0.5 rounded font-mono border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                          x-text="(img.isGif ? 'GIF · ' : '') + (img.compressedKB ? img.compressedKB + ' KB' : '')"></span>
                      </div>

                      <!-- Nota / título breve opcional -->
                      <div class="px-2.5 py-1.5 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                        <input type="text"
                          class="no-multiline w-full bg-transparent border-none text-[11.5px] focus:outline-none placeholder-white/30"
                          style="color: var(--wiki-text-main, #f1f5f9);"
                          x-model="img.caption"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="Etiqueta o nota opcional..." />
                      </div>
                    </div>
                  </template>

                  <!-- Tarjeta para seguir añadiendo sin límite -->
                  <label for="gallery-upload" class="gallery-add-btn no-print"
                    :class="galleryDragOver ? 'is-dragover' : ''">
                    <i data-lucide="image-plus" class="w-6 h-6"></i>
                    <span class="text-xs font-semibold">Añadir más</span>
                    <span class="text-[10.5px] opacity-65 font-normal">Clic o arrastra aquí</span>
                  </label>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 3: GUÍA DE ROL ESCRITO, DINÁMICAS Y TRIVIA ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="message-square" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Guía de rol escrito, dinámicas y trivia
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Tramas ideales, ritmo de diálogo, curiosidades cotidianas y pasatiempos.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['rpDynamicsShips','dialogueFormattingStyle','curiosities','secondaryLikes']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['rpDynamicsShips','dialogueFormattingStyle','curiosities','secondaryLikes']) + ' / 4'"></span>
                </span>
              </header>

              <!-- Dinámicas de rol con chips rápidos -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5 text-orange-300">
                    <i data-lucide="flame" class="w-3.5 h-3.5"></i> Dinámicas de rol / Ships
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="dyn in rpPresets" :key="dyn">
                      <button type="button"
                        @click="toggleToken('rpDynamicsShips', dyn)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('rpDynamicsShips', dyn)
                          ? 'background: rgba(249,115,22,0.18); border-color: rgba(249,115,22,0.55); color: #fdba74;'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="dyn"></button>
                    </template>
                  </div>
                </div>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.extras.rpDynamicsShips"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Tipo de tramas, vínculos o interacciones que disfruta jugar..."></textarea>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 50%, transparent);">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="type" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Estilo de diálogo / Formato
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.extras.dialogueFormattingStyle"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Muletillas, registro verbal o forma particular de hablar..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-sky-400/50">
                  <label class="form-label flex items-center gap-1.5 text-sky-300">
                    <i data-lucide="help-circle" class="w-3.5 h-3.5"></i> Curiosidades y trivia
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.extras.curiosities"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Datos curiosos, anécdotas o detalles menores del personaje..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-emerald-400/50">
                  <label class="form-label flex items-center gap-1.5 text-emerald-400">
                    <i data-lucide="coffee" class="w-3.5 h-3.5"></i> Gustos secundarios y hobbies
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.extras.secondaryLikes"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Comida favorita, pasatiempos, libros, música o costumbres..."></textarea>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 4: MULTIMEDIA, AUDIO Y NOTAS PRIVADAS ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="music" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Multimedia, audio y notas privadas
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Referencia de voz, banda sonora asociada y apuntes reservados para tus partidas.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['voiceActor','voiceUrl','playlist','roleNotes']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['voiceActor','voiceUrl','playlist','roleNotes']) + ' / 4'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="space-y-3">
                  <div class="space-y-1.5">
                    <label class="form-label flex items-center gap-1.5">
                      <i data-lucide="mic" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Actor de voz / Seiyuu
                    </label>
                    <input type="text" class="form-input text-xs"
                      x-model="$store.characters.active.extras.voiceActor"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Actor de doblaje o referencia de voz..." />
                  </div>

                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <label class="form-label !mb-0 flex items-center gap-1.5">
                        <i data-lucide="link" class="w-3.5 h-3.5 text-sky-300"></i> Muestra de voz (URL)
                      </label>
                      <a x-show="isValidHttpUrl($store.characters.active?.extras?.voiceUrl)"
                        :href="$store.characters.active?.extras?.voiceUrl"
                        target="_blank" rel="noopener noreferrer"
                        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border border-sky-400/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25 transition-colors">
                        <span>Abrir</span>
                        <i data-lucide="external-link" class="w-2.5 h-2.5"></i>
                      </a>
                    </div>
                    <input type="url" class="form-input text-xs font-mono"
                      x-model="$store.characters.active.extras.voiceUrl"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="https://youtube.com/watch?v=... o Vocaroo" />
                  </div>
                </div>

                <div class="space-y-1.5">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="music" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Playlist y temas musicales
                  </label>
                  <textarea class="form-textarea text-xs min-h-[106px]" rows="4"
                    x-model="$store.characters.active.extras.playlist" @input="$store.characters.scheduleAutoSave()"
                    placeholder="Canciones, bandas sonoras o enlaces musicales asociados..."></textarea>
                </div>
              </div>

              <!-- Notas de rol privadas destacadas -->
              <div class="pl-3.5 py-2.5 pr-3 rounded-r-xl border-l-2 border-amber-400/70 space-y-1.5"
                style="background: rgba(245, 158, 11, 0.05);">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5 text-amber-300 font-semibold">
                    <i data-lucide="lock" class="w-3.5 h-3.5"></i> Notas de rol
                  </label>
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded-full border border-amber-400/35 bg-amber-500/10 text-amber-300">
                    Privadas · Solo jugador
                  </span>
                </div>
                <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.extras.roleNotes"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Notas libres para partidas, recordatorios, secretos o ideas futuras..."></textarea>
              </div>
            </section>

          </div>
`;
}
