/**
 * @file src/ui/tabs/tabBeliefs.ts
 */

export function renderTabBeliefs(): string {
  return `<!-- =========================================================
           PESTAÑA 5: CREENCIAS
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'beliefs'" class="space-y-6" data-tab-section="beliefs">
            <div class="form-card space-y-6">
              <!-- Encabezado Principal de la Pestaña -->
              <div class="flex items-center justify-between border-b border-parchment-brown/20 pb-3">
                <div class="flex items-center gap-3">
                  <div
                    class="category-header-icon-box w-9 h-9 rounded-xl bg-accent-cyan/15 border border-accent-cyan/40 flex items-center justify-center text-accent-cyan shrink-0"
                    style="box-shadow: 0 0 12px var(--accent-glow);">
                    <i data-lucide="compass" class="w-4.5 h-4.5"></i>
                  </div>
                  <div>
                    <h3 class="category-header-title">Creencias, Dogma y Filosofía de Vida</h3>
                    <p class="category-header-desc">Valores rectores, marco espiritual, psicología interna y
                      contradicciones morales del personaje.</p>
                  </div>
                </div>
                <span
                  class="text-[11px] font-mono text-ink-slate/80 uppercase tracking-widest px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/5 hidden sm:inline-block">Filosofía
                  y Marco Espiritual</span>
              </div>

              <div class="space-y-6">

                <!-- ──── MÓDULO 1: FILOSOFÍA CENTRAL, FE y COSMOVISIÓN ──── -->
                <div class="p-4 rounded-xl border border-accent-gold/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="book-open" class="w-4 h-4 text-accent-gold"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-accent-gold">Filosofía Central,
                      Fe y Cosmovisión</h4>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="scale" class="w-3.5 h-3.5 text-accent-gold/80"></i> Código Moral / Filosofía
                        Rectora
                      </label>
                      <textarea class="form-textarea" rows="3" x-model="$store.characters.active.beliefs.moralCode"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Principios que guían sus decisiones y límites personales..."></textarea>
                    </div>

                    <div>
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="sun" class="w-3.5 h-3.5 text-accent-gold/80"></i> Religión / Fe / Dogma
                      </label>
                      <textarea class="form-textarea" rows="3" x-model="$store.characters.active.beliefs.religion"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Fe, tradición espiritual, agnosticismo o escepticismo..."></textarea>
                    </div>
                  </div>

                  <div>
                    <label class="form-label flex items-center gap-1.5">
                      <i data-lucide="globe" class="w-3.5 h-3.5 text-accent-cyan"></i> Visión del Mundo / Cosmovisión
                    </label>
                    <textarea class="form-textarea" rows="2" x-model="$store.characters.active.beliefs.worldview"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Cómo interpreta el mundo, la sociedad o la naturaleza humana..."></textarea>
                  </div>
                </div>

                <!-- ──── MÓDULO 2: IDENTIDAD INTERNA y PSICOLOGÍA DE CREENCIAS ──── -->
                <div class="p-4 rounded-xl border border-accent-cyan/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="user-check" class="w-4 h-4 text-accent-cyan"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-accent-cyan">Identidad Interna
                      y Psicología de Creencias</h4>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="md:col-span-1">
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="user-round" class="w-3.5 h-3.5 text-accent-cyan"></i> Autoimagen / Creencia
                        sobre sí mismo
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.beliefs.selfImage"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Cómo se percibe a sí mismo y qué rol cree cumplir..."></textarea>
                    </div>

                    <div class="md:col-span-1">
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="zap" class="w-3.5 h-3.5 text-amber-400"></i> Origen o Evento Detonante
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.beliefs.originEvent"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Evento o experiencia del pasado que marcó sus convicciones..."></textarea>
                    </div>

                    <div class="md:col-span-1">
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="crown" class="w-3.5 h-3.5 text-purple-400"></i> Actitud ante la Autoridad
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.beliefs.authorityStance"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Cómo reacciona ante órdenes, leyes o figuras de poder..."></textarea>
                    </div>
                  </div>
                </div>

                <!-- ──── MÓDULO 3: TENSIONES MORALES, SESGOS y CONTRADICCIONES ──── -->
                <div class="p-4 rounded-xl border border-purple-500/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="scale" class="w-4 h-4 text-purple-400"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-purple-400">Tensiones Morales,
                      Sesgos y Puntos Ciegos</h4>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="md:col-span-1">
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="split" class="w-3.5 h-3.5 text-purple-400"></i> Creencia Declarada vs. Activa
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.beliefs.statedVsActive"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Diferencia entre lo que dice defender y cómo actúa realmente..."></textarea>
                    </div>

                    <div class="md:col-span-1">
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="eye-off" class="w-3.5 h-3.5 text-amber-400"></i> Contradicciones y Puntos Ciegos
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.beliefs.blindSpots"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Contradicciones que ignora o no quiere admitir..."></textarea>
                    </div>

                    <div class="md:col-span-1">
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="alert-triangle" class="w-3.5 h-3.5 text-rose-400"></i> Prejuicios y Sesgos
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.beliefs.biasesPrejudices"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Desconfianzas, estereotipos o sesgos que arrastra..."></textarea>
                    </div>
                  </div>
                </div>

                <!-- ──── MÓDULO 4: AFECTOS, RECHAZOS y LÍMITES MORALES ──── -->
                <div class="p-4 rounded-xl border border-accent-ruby/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="shield-alert" class="w-4 h-4 text-accent-ruby"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-accent-ruby">Afectos, Rechazos
                      y Límites Innegociables</h4>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label class="form-label flex items-center gap-1.5 text-accent-forest">
                        <i data-lucide="heart" class="w-3.5 h-3.5"></i> Lo que Ama / Valora
                      </label>
                      <textarea class="form-textarea" rows="2" x-model="$store.characters.active.beliefs.loves"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Cosas, personas o gestos que aprecia de verdad..."></textarea>
                    </div>

                    <div>
                      <label class="form-label flex items-center gap-1.5 text-accent-ruby">
                        <i data-lucide="flame" class="w-3.5 h-3.5"></i> Lo que Odia / Detesta
                      </label>
                      <textarea class="form-textarea" rows="2" x-model="$store.characters.active.beliefs.hates"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Actitudes, situaciones o cosas que no tolera..."></textarea>
                    </div>
                  </div>

                  <!-- Línea Roja Destacada -->
                  <div class="p-3 rounded-lg bg-accent-ruby/10 border border-accent-ruby/30">
                    <label class="form-label flex items-center gap-1.5 text-accent-ruby font-bold">
                      <i data-lucide="shield-x" class="w-4 h-4"></i> Línea Roja Infranqueable / Precio Inaceptable
                    </label>
                    <input type="text"
                      class="form-input text-accent-ruby font-medium bg-black/60 border-accent-ruby/40 focus:border-accent-ruby"
                      x-model="$store.characters.active.beliefs.redLine" @input="$store.characters.scheduleAutoSave()"
                      placeholder="Ej. Nunca traicionar a su familia ni dañar inocentes..." />
                    <span class="text-[11px] text-accent-ruby/80 mt-1 block">El principio ético o precio que el personaje nunca cruzará ni pagará bajo ninguna circunstancia sin quebrar su identidad.</span>
                  </div>

                  <div>
                    <label class="form-label flex items-center gap-1.5 text-ink-slate">
                      <i data-lucide="clover" class="w-3.5 h-3.5 text-emerald-400"></i> Supersticiones / Creencias
                      Menores
                    </label>
                    <textarea class="form-textarea" rows="2" x-model="$store.characters.active.beliefs.superstitions"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Cábalas, manías o pequeñas creencias cotidianas..."></textarea>
                  </div>
                </div>

              </div>
            </div>
          </div>
`;
}
