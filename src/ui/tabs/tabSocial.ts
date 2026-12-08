/**
 * @file src/ui/tabs/tabSocial.ts
 */

export function renderTabSocial(): string {
  return `<!-- =========================================================
           PESTAÑA 4: SOCIAL (3 BLOQUES REESTRUCTURADOS)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'social'" class="space-y-6" data-tab-section="social">
            <div class="form-card space-y-6">
              <!-- Encabezado Principal de la Pestaña -->
              <div class="flex items-center justify-between border-b border-parchment-brown/20 pb-3">
                <div class="flex items-center gap-3">
                  <div
                    class="category-header-icon-box w-9 h-9 rounded-xl bg-accent-cyan/15 border border-accent-cyan/40 flex items-center justify-center text-accent-cyan shrink-0"
                    style="box-shadow: 0 0 12px var(--accent-glow);">
                    <i data-lucide="users-round" class="w-4.5 h-4.5"></i>
                  </div>
                  <div>
                    <h3 class="category-header-title">Entorno Social, Vínculos y Redes de Poder</h3>
                    <p class="category-header-desc">Estatus, identidades públicas, alianzas, deudas, rivales y
                      reputación política del personaje.</p>
                  </div>
                </div>
                <span
                  class="text-[11px] font-mono text-ink-slate/80 uppercase tracking-widest px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/5 hidden sm:inline-block">Estatus
                  y Redes de Influencia</span>
              </div>

              <div class="space-y-6">

                <!-- ──── MÓDULO 1: IDENTIDAD PÚBLICA, FACHADA y ESTATUS SOCIOECONÓMICO ──── -->
                <div class="p-4 rounded-xl border border-accent-gold/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="crown" class="w-4 h-4 text-accent-gold"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-accent-gold">Identidad Pública,
                      Fachada y Estatus</h4>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="flag" class="w-3.5 h-3.5 text-accent-gold"></i> Afiliación / Facción Principal
                      </label>
                      <input type="text" class="form-input" x-model="$store.characters.active.social.faction"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Organización, gremio, casa o independiente..." />
                    </div>

                    <div>
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="award" class="w-3.5 h-3.5 text-accent-gold"></i> Estatus Social y Reputación
                      </label>
                      <input type="text" class="form-input" x-model="$store.characters.active.social.reputation"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Cómo es conocido en su entorno..." />
                    </div>

                    <div>
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="coins" class="w-3.5 h-3.5 text-amber-400"></i> Estilo de Vida y Nivel
                        Socioeconómico
                      </label>
                      <input type="text" class="form-input" x-model="$store.characters.active.social.lifestyleStandard"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Ej. Modesto, acomodado, nómada..." />
                    </div>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="venetian-mask" class="w-3.5 h-3.5 text-purple-400"></i> Máscara Social /
                        Identidad Pública vs. Real
                      </label>
                      <textarea class="form-textarea text-xs" rows="2"
                        x-model="$store.characters.active.social.socialMask"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Cómo se muestra ante desconocidos frente a cómo es en confianza..."></textarea>
                    </div>

                    <div>
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="map-pin" class="w-3.5 h-3.5 text-accent-cyan"></i> Origen y Residencia Actual
                      </label>
                      <input type="text" class="form-input text-xs"
                        x-model="$store.characters.active.social.originResidencia"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Lugar de nacimiento y donde vive actualmente..." />
                    </div>
                  </div>
                </div>

                <!-- ──── MÓDULO 2: COMUNICACIÓN, PERSUASIÓN y RUMORES ──── -->
                <div class="p-4 rounded-xl border border-accent-cyan/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="message-square" class="w-4 h-4 text-accent-cyan"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-accent-cyan">Comunicación,
                      Persuasión y Percepción Pública</h4>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="md:col-span-1">
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="message-circle" class="w-3.5 h-3.5 text-accent-cyan"></i> Estilo de Comunicación
                        y Persuasión
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.social.communicationStyle"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Directo, reservado, diplomático, irónico..."></textarea>
                    </div>

                    <div class="md:col-span-1">
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="megaphone" class="w-3.5 h-3.5 text-amber-400"></i> Rumores y Percepción
                        Pública
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.social.rumorsPublicView"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Lo que la gente comenta sobre él, sea cierto o no..."></textarea>
                    </div>

                    <div class="md:col-span-1">
                      <label class="form-label flex items-center gap-1.5">
                        <i data-lucide="languages" class="w-3.5 h-3.5 text-emerald-400"></i> Idiomas y Dialectos
                        Dominados
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.social.languages"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Idiomas que habla, lee o entiende..." ></textarea>
                    </div>
                  </div>
                </div>

                <!-- ──── MÓDULO 3: VÍNCULOS, DEUDAS, RIVALES y DEPENDIENTES ──── -->
                <div class="p-4 rounded-xl border border-purple-500/25 bg-black/40 space-y-4">
                  <div class="flex items-center gap-2 border-b border-white/10 pb-2">
                    <i data-lucide="git-fork" class="w-4 h-4 text-purple-400"></i>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-purple-400">Deudas, Rivalidades
                      y Personas a Cargo</h4>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label class="form-label flex items-center gap-1.5 text-amber-300">
                        <i data-lucide="scale" class="w-3.5 h-3.5"></i> Deudas y Favores Pendientes
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.social.debtsFavors"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Favores que debe o que alguien le debe..."></textarea>
                    </div>

                    <div>
                      <label class="form-label flex items-center gap-1.5 text-rose-400">
                        <i data-lucide="swords" class="w-3.5 h-3.5"></i> Enemigos y Rivales Declarados
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.social.rivalsEnemies"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Personas o grupos con los que mantiene conflicto..."></textarea>
                    </div>

                    <div>
                      <label class="form-label flex items-center gap-1.5 text-emerald-400">
                        <i data-lucide="shield-check" class="w-3.5 h-3.5"></i> Dependientes y Personas a Cargo
                      </label>
                      <textarea class="form-textarea text-xs" rows="3"
                        x-model="$store.characters.active.social.dependents"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Familiares, aprendices o personas bajo su cuidado..."></textarea>
                    </div>
                  </div>

                  <!-- Matriz Dinámica de Relaciones con PNJs y Personajes -->
                  <div class="pt-3 border-t border-white/10 space-y-3">
                    <div class="flex items-center justify-between">
                      <label class="form-label flex items-center gap-1.5 mb-0 text-accent-gold">
                        <i data-lucide="users" class="w-3.5 h-3.5"></i> Matriz de Relaciones Personales (PNJs y
                        Personajes)
                      </label>
                      <button type="button" class="header-btn-secondary text-xs py-1 px-2.5"
                        @click="$store.characters.addRelation()">
                        <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Añadir Relación
                      </button>
                    </div>

                    <!-- Empty state -->
                    <div
                      x-show="(!$store.characters.active?.social.relations || $store.characters.active?.social.relations.length === 0)"
                      class="text-center py-4 text-ink-slate text-xs italic bg-black/20 rounded-lg border border-dashed border-parchment-brown/25">
                      No se han añadido relaciones individuales todavía. Haz clic en "Añadir Relación" para registrar
                      aliados, rivales o familiares.
                    </div>

                    <!-- Lista de Tarjetas de Relaciones -->
                    <div class="space-y-3" x-show="($store.characters.active?.social.relations || []).length > 0">
                      <template x-for="(rel, index) in $store.characters.active?.social.relations || []" :key="rel.id">
                        <div class="p-3.5 rounded-xl border border-parchment-brown/30 bg-black/50 space-y-3">
                          <div class="flex items-center justify-between border-b border-parchment-brown/20 pb-1.5">
                            <span class="text-xs font-mono font-bold text-accent-gold flex items-center gap-1.5">
                              <i data-lucide="user-round" class="w-3.5 h-3.5"></i>
                              <span x-text="'Relación #' + (index + 1) + (rel.name ? ': ' + rel.name : '')"></span>
                            </span>
                            <button type="button"
                              class="text-ink-slate hover:text-accent-ruby p-1 transition-colors cursor-pointer"
                              @click="$store.characters.removeRelation(rel.id)" title="Eliminar relación">
                              <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                          </div>

                          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label class="form-label text-xs">Nombre del Personaje / PNJ</label>
                              <input type="text" class="form-input text-xs" x-model="rel.name"
                                @input="$store.characters.scheduleAutoSave()" placeholder="Nombre de la persona..." />
                            </div>

                            <div>
                              <label class="form-label text-xs">Tipo de Vínculo</label>
                              <div class="space-y-1">
                                <select class="form-select text-xs"
                                  :value="['Aliado', 'Enemigo', 'Mentor', 'Rival', 'Familia', 'Interés Romántico', 'Neutral', 'Sirviente / Subordinado', 'Protegido / Dependiente'].includes(rel.bondType) ? rel.bondType : 'Otro'"
                                  @change="
                                    if ($event.target.value !== 'Otro') {
                                      rel.bondType = $event.target.value;
                                    } else if (['Aliado', 'Enemigo', 'Mentor', 'Rival', 'Familia', 'Interés Romántico', 'Neutral', 'Sirviente / Subordinado', 'Protegido / Dependiente'].includes(rel.bondType)) {
                                      rel.bondType = '';
                                    }
                                    $store.characters.scheduleAutoSave();
                                  ">
                                  <option value="Aliado">Aliado</option>
                                  <option value="Enemigo">Enemigo</option>
                                  <option value="Mentor">Mentor</option>
                                  <option value="Rival">Rival</option>
                                  <option value="Familia">Familia</option>
                                  <option value="Interés Romántico">Interés Romántico</option>
                                  <option value="Protegido / Dependiente">Protegido / Dependiente</option>
                                  <option value="Sirviente / Subordinado">Sirviente / Subordinado</option>
                                  <option value="Neutral">Neutral</option>
                                  <option value="Otro">Personalizado / Otro...</option>
                                </select>
                                <div
                                  x-show="!['Aliado', 'Enemigo', 'Mentor', 'Rival', 'Familia', 'Interés Romántico', 'Neutral', 'Sirviente / Subordinado', 'Protegido / Dependiente'].includes(rel.bondType)">
                                  <input type="text" class="form-input text-xs" x-model="rel.bondType"
                                    @input="$store.characters.scheduleAutoSave()"
                                    placeholder="Define el tipo de vínculo..." />
                                </div>
                              </div>
                            </div>

                            <div>
                              <label class="form-label text-xs">Estado / Dinámica Actual</label>
                              <input type="text" class="form-input text-xs" x-model="rel.status"
                                @input="$store.characters.scheduleAutoSave()"
                                placeholder="Ej. Cercano, tenso, distanciado..." />
                            </div>
                          </div>

                          <div>
                            <label class="form-label text-xs">Notas y Breve Historia Compartida</label>
                            <textarea class="form-textarea text-xs min-h-[60px]" x-model="rel.description"
                              @input="$store.characters.scheduleAutoSave()"
                              placeholder="Cómo se conocieron y qué papel cumple en su historia..."></textarea>
                          </div>
                        </div>
                      </template>
                    </div>
                  </div>
                </div>

                <!-- ──── MÓDULO 4: FACCIONES, INFLUENCIA y CONTACTOS ──── -->
                <div class="p-4 rounded-xl border border-accent-ruby/25 bg-black/40 space-y-4">
                  <div class="flex items-center justify-between border-b border-white/10 pb-2">
                    <div class="flex items-center gap-2">
                      <i data-lucide="shield" class="w-4 h-4 text-accent-ruby"></i>
                      <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-accent-ruby">Facciones,
                        Reputación Política y Contactos</h4>
                    </div>
                    <button type="button" class="header-btn-secondary text-xs py-0.5 px-2.5"
                      @click="$store.characters.addFactionRelation()">
                      <i data-lucide="plus" class="w-3 h-3"></i> Añadir Facción
                    </button>
                  </div>

                  <!-- Lista de Facciones -->
                  <div class="space-y-2">
                    <template x-for="fac in $store.characters.active?.social.factions || []" :key="fac.id">
                      <div class="p-2 rounded-xl bg-black/40 border border-parchment-brown/25 space-y-2">
                        <div class="flex items-center gap-2">
                          <input type="text" class="form-input text-xs flex-1" x-model="fac.name"
                            @input="$store.characters.scheduleAutoSave()"
                            placeholder="Nombre del grupo o facción..." />
                          <select class="form-select text-xs w-36 sm:w-44"
                            :value="['Venerado', 'Respetado', 'Neutral', 'Desconfiado', 'Hostil', 'Buscado / Proscrito'].includes(fac.affinity) ? fac.affinity : 'Personalizado'"
                            @change="
                              if ($event.target.value !== 'Personalizado') {
                                fac.affinity = $event.target.value;
                              } else if (['Venerado', 'Respetado', 'Neutral', 'Desconfiado', 'Hostil', 'Buscado / Proscrito'].includes(fac.affinity)) {
                                fac.affinity = '';
                              }
                              $store.characters.scheduleAutoSave();
                            ">
                            <option value="Venerado">Venerado</option>
                            <option value="Respetado">Respetado</option>
                            <option value="Neutral">Neutral</option>
                            <option value="Desconfiado">Desconfiado</option>
                            <option value="Hostil">Hostil</option>
                            <option value="Buscado / Proscrito">Buscado / Proscrito</option>
                            <option value="Personalizado">Personalizado...</option>
                          </select>
                          <button type="button" class="text-ink-slate hover:text-accent-ruby p-1 transition-colors"
                            @click="$store.characters.removeFactionRelation(fac.id)" title="Eliminar facción">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                          </button>
                        </div>
                        <div
                          x-show="!['Venerado', 'Respetado', 'Neutral', 'Desconfiado', 'Hostil', 'Buscado / Proscrito'].includes(fac.affinity)">
                          <input type="text" class="form-input text-xs" x-model="fac.affinity"
                            @input="$store.characters.scheduleAutoSave()"
                            placeholder="Describe la relación con esta facción..." />
                        </div>
                      </div>
                    </template>
                    <div
                      x-show="!$store.characters.active?.social.factions || $store.characters.active?.social.factions.length === 0"
                      class="text-xs text-ink-slate italic py-1">
                      No se han añadido facciones secundarias.
                    </div>
                  </div>

                  <!-- Red de Contactos e Influencia -->
                  <div class="pt-2 border-t border-white/10">
                    <label class="form-label flex items-center gap-1.5">
                      <i data-lucide="network" class="w-3.5 h-3.5 text-accent-gold"></i> Red de Contactos, Informantes
                      y Tráfico de Influencia
                    </label>
                    <textarea class="form-textarea min-h-[80px]"
                      x-model="$store.characters.active.social.networkInfluence"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Contactos útiles, informantes o círculos donde tiene llegada..."></textarea>
                  </div>
                </div>

              </div>
            </div>
          </div>
`;
}
