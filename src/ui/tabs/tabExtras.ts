/**
 * @file src/ui/tabs/tabExtras.ts
 */

export function renderTabExtras(): string {
  return `<!-- =========================================================
               PESTAÑA 10: EXTRAS y GUÍA DE ROL (4 BLOQUES MODULARES)
               ========================================================= -->
          <div x-show="$store.app.currentTab === 'extras'" class="space-y-6" data-tab-section="extras">
            <div class="form-card space-y-6">

              <!-- Encabezado Principal de la Pestaña -->
              <div class="flex items-center justify-between border-b border-parchment-brown/20 pb-3">
                <div class="flex items-center gap-3">
                  <div
                    class="category-header-icon-box w-9 h-9 rounded-xl bg-accent-cyan/15 border border-accent-cyan/40 flex items-center justify-center text-accent-cyan shrink-0"
                    style="box-shadow: 0 0 12px var(--accent-glow);">
                    <i data-lucide="layers" class="w-4.5 h-4.5"></i>
                  </div>
                  <div>
                    <h3 class="category-header-title">Extras, Inspiración, Guía de Rol y Multimedia</h3>
                    <p class="category-header-desc">Concepto creativo, tropos narrativos, reliquias sentimentales,
                      dinámicas de RP y recursos audiovisuales.</p>
                  </div>
                </div>
                <span
                  class="text-[11px] font-mono text-ink-slate/80 uppercase tracking-widest px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/5 hidden sm:inline-block">Recursos
                  Creativos y Roleplay</span>
              </div>

              <div class="space-y-6">

                <!-- ──── MÓDULO 1: CONCEPTO CREATIVO e INSPIRACIÓN NARRATIVA ──── -->
                <div class="p-4 rounded-xl border border-accent-gold/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="lightbulb" class="w-4 h-4 text-accent-gold"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-accent-gold">Concepto Creativo
                      e Inspiración Narrativa</h4>
                  </div>

                  <!-- Inspiración y Rol Narrativo -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label class="form-label text-accent-gold flex items-center gap-1.5 font-bold">
                        <i data-lucide="layers" class="w-3.5 h-3.5"></i> Fuentes de Inspiración / Mezcla de Concepto
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.extras.conceptInspirations"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Obras, personajes o ideas que inspiraron el concepto..."></textarea>
                    </div>

                    <div>
                      <label class="form-label text-emerald-400 flex items-center gap-1.5 font-bold">
                        <i data-lucide="clapperboard" class="w-3.5 h-3.5"></i> Rol Narrativo / Tropo
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.extras.narrativeRoleTropes"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Rol en la historia y dinámicas narrativas habituales..."></textarea>
                    </div>
                  </div>
                </div>

                <!-- ──── MÓDULO 2: RELIQUIAS SENTIMENTALES y ESTÉTICA VISUAL (Púrpura y Oro) ──── -->
                <div class="p-4 rounded-xl border border-purple-500/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="palette" class="w-4 h-4 text-purple-400"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-purple-400">Reliquias
                      Sentimentales y Estética Visual</h4>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label class="form-label text-purple-300 flex items-center gap-1.5 font-bold">
                        <i data-lucide="heart" class="w-3.5 h-3.5"></i> Objetos Sentimentales / Reliquias
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.extras.sentimentalItems"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Objetos con valor personal, recuerdos o pertenencias que siempre lleva..."></textarea>
                    </div>

                    <div>
                      <label class="form-label text-accent-gold flex items-center gap-1.5 font-bold">
                        <i data-lucide="palette" class="w-3.5 h-3.5"></i> Aesthetic / Paleta HEX / Moodboard
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.extras.aestheticMoodboard"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Colores, ambientes, estaciones del año o estética asociada..."></textarea>
                    </div>
                  </div>

                  <!-- Galería de Referencia Visual (Hasta 5 imágenes) -->
                  <div class="pt-3 border-t border-white/10 space-y-3">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2">
                        <i data-lucide="images" class="w-4 h-4 text-accent-cyan"></i>
                        <span class="text-xs font-mono font-bold uppercase tracking-wider text-parchment-cream">Galería
                          de Referencia Visual</span>
                      </div>
                      <span
                        class="text-[11px] text-ink-slate font-mono px-2 py-0.5 rounded-md bg-black/50 border border-white/10"
                        x-text="\`\${($store.characters.active.extras.gallery ?? []).length} / 5 imágenes\`"></span>
                    </div>

                    <div class="gallery-grid">
                      <!-- Celdas de imagen -->
                      <template x-for="img in ($store.characters.active.extras.gallery ?? [])" :key="img.id">
                        <div class="gallery-cell group relative">
                          <div
                            class="w-full flex items-center justify-center bg-parchment-dark/70 rounded-lg overflow-hidden min-h-[130px]">
                            <img :src="img.dataUrl" :alt="'Referencia de vestimenta / personaje'"
                              @click="$store.app.openLightbox(img.dataUrl)" title="Clic para pantalla completa"
                              class="gallery-img transition-all duration-200 cursor-pointer print-exact"
                              :class="(img.imageFit || 'contain') === 'cover' ? 'w-full h-44 object-cover fit-cover' : 'max-h-44 w-auto max-w-full object-contain mx-auto my-auto block fit-contain'" />
                          </div>

                          <!-- Toggle Fit Mode -->
                          <button type="button"
                            class="absolute top-2 left-2 px-2 py-0.5 bg-black/80 backdrop-blur-md text-[10px] rounded border border-white/20 text-parchment-cream hover:text-accent-gold transition-all shadow-md flex items-center gap-1 cursor-pointer z-10"
                            @click.stop="$store.characters.toggleGalleryImageFit(img.id)">
                            <i :data-lucide="(img.imageFit || 'contain') === 'cover' ? 'minimize-2' : 'maximize-2'"
                              class="w-3 h-3"></i>
                            <span x-text="(img.imageFit || 'contain') === 'cover' ? 'Rellenar' : 'Encajar'"></span>
                          </button>

                          <!-- Eliminar -->
                          <button type="button" class="gallery-cell-remove no-print cursor-pointer"
                            @click.stop="$store.characters.removeGalleryImage(img.id)" title="Eliminar imagen">
                            <i data-lucide="x" class="w-3.5 h-3.5"></i>
                          </button>

                          <!-- Badge KB -->
                          <span x-show="img.compressedKB"
                            class="absolute bottom-2 left-2 text-[9px] bg-black/80 text-ink-sage px-1.5 py-0.5 rounded font-mono border border-white/15 pointer-events-none"
                            x-text="img.compressedKB + 'KB'"></span>
                        </div>
                      </template>

                      <!-- Botón Añadir Imagen -->
                      <template x-if="($store.characters.active.extras.gallery ?? []).length < 5">
                        <label for="gallery-upload" class="gallery-add-btn no-print cursor-pointer">
                          <i data-lucide="image-plus" class="w-6 h-6"></i>
                          <span class="text-xs font-mono">Añadir imagen</span>
                        </label>
                      </template>
                      <input id="gallery-upload" type="file" accept="image/*" class="hidden"
                        @change="$store.characters.uploadGalleryImage($event)" />
                    </div>
                  </div>
                </div>

                <!-- ──── MÓDULO 3: GUÍA DE ROL ESCRITO y DINÁMICAS DE RP (Cian y Cobre) ──── -->
                <div class="p-4 rounded-xl border border-accent-cyan/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="message-square" class="w-4 h-4 text-accent-cyan"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-accent-cyan">Guía de Rol
                      Escrito, Dinámicas y Trivia</h4>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label class="form-label text-rose-400 flex items-center gap-1.5 font-bold">
                        <i data-lucide="flame" class="w-3.5 h-3.5"></i> Dinámicas de Rol / Ships (para RP)
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.extras.rpDynamicsShips"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Tipo de tramas, vínculos o interacciones que disfruta jugar..."></textarea>
                    </div>

                    <div>
                      <label class="form-label text-accent-cyan flex items-center gap-1.5 font-bold">
                        <i data-lucide="type" class="w-3.5 h-3.5"></i> Estilo de Diálogo / Formato de Texto
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.extras.dialogueFormattingStyle"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Muletillas, registro verbal o forma particular de hablar..."></textarea>
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                    <div>
                      <label class="form-label text-accent-gold flex items-center gap-1.5">
                        <i data-lucide="help-circle" class="w-3.5 h-3.5"></i> Curiosidades y Trivia
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.extras.curiosities"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Datos curiosos, anécdotas o detalles menores del personaje..."></textarea>
                    </div>

                    <div>
                      <label class="form-label text-accent-copper flex items-center gap-1.5">
                        <i data-lucide="coffee" class="w-3.5 h-3.5"></i> Gustos Secundarios y Hobbies
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.extras.secondaryLikes"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Comida favorita, pasatiempos, libros, música o costumbres..."></textarea>
                    </div>
                  </div>
                </div>

                <!-- ──── MÓDULO 4: MULTIMEDIA, AUDIO y NOTAS PRIVADAS (Rubí y Oro) ──── -->
                <div class="p-4 rounded-xl border border-accent-ruby/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="music" class="w-4 h-4 text-accent-ruby"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-accent-ruby">Multimedia, Audio
                      y Notas Privadas</h4>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <!-- Voz y Referencia Auditiva -->
                    <div class="space-y-3 p-3 rounded-xl bg-black/50 border border-white/10">
                      <div>
                        <label class="form-label text-accent-cyan flex items-center gap-1.5 text-xs font-bold mb-1">
                          <i data-lucide="mic" class="w-3.5 h-3.5"></i> Actor de Voz / Seiyuu
                        </label>
                        <input type="text" class="form-input text-xs bg-black/60"
                          x-model="$store.characters.active.extras.voiceActor"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="Actor de doblaje o referencia de voz..." />
                      </div>

                      <div>
                        <label class="form-label text-ink-teal flex items-center gap-1.5 text-xs font-bold mb-1">
                          <i data-lucide="link" class="w-3.5 h-3.5"></i> Muestra de Voz (URL)
                        </label>
                        <input type="url" class="form-input text-xs bg-black/60 font-mono"
                          x-model="$store.characters.active.extras.voiceUrl"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="https://youtube.com/watch?v=... o Vocaroo" />
                      </div>
                    </div>

                    <!-- Playlist y Ambientación Musical -->
                    <div class="p-3 rounded-xl bg-black/50 border border-white/10">
                      <label class="form-label text-accent-gold flex items-center gap-1.5 text-xs font-bold mb-1">
                        <i data-lucide="music" class="w-3.5 h-3.5"></i> Playlist y Temas Musicales
                      </label>
                      <textarea class="form-textarea text-xs min-h-[90px]" rows="3"
                        x-model="$store.characters.active.extras.playlist" @input="$store.characters.scheduleAutoSave()"
                        placeholder="Canciones, bandas sonoras o enlaces musicales asociados..."></textarea>
                    </div>
                  </div>

                  <!-- Notas Privadas de Rol -->
                  <div class="pt-2 border-t border-white/10">
                    <label class="form-label text-ink-slate flex items-center gap-1.5 font-bold">
                      <i data-lucide="lock" class="w-3.5 h-3.5"></i> Notas de Rol (Privadas / Solo Jugador)
                    </label>
                    <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.extras.roleNotes"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Notas libres para partidas, recordatorios o ideas futuras..."></textarea>
                  </div>
                </div>

              </div>
            </div>
          </div>
`;
}
