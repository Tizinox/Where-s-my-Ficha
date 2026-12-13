/**
 * @file src/ui/tabs/tabBeliefs.ts
 * Pestaña Creencias — Estilo B con personalidad: cabeceras con acento, chips de arquetipo moral/fe/autoridad,
 * semántica de contradicciones y línea roja infranqueable destacada.
 */

export function renderTabBeliefs(): string {
  return `<!-- =========================================================
           PESTAÑA 5: CREENCIAS (ESTILO B CON PERSONALIDAD)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'beliefs'" class="space-y-5" data-tab-section="beliefs"
            x-data="{
              moralPresets: ['Código de honor', 'Pragmático', 'Altruista', 'Justicia estricta', 'Supervivencia', 'Caótico libre', 'Nihilista'],
              faithPresets: ['Devoto', 'Espiritual', 'Tradicionalista', 'Agnóstico', 'Escéptico', 'Hereje'],
              authorityPresets: ['Respetuoso', 'Obediente', 'Desconfiado', 'Rebelde', 'Indiferente', 'Manipulador'],
              superstitionPresets: ['Amuleto personal', 'Ritual previo', 'Presagios', 'Cábalas', 'Ninguna'],
              countFilled(keys) {
                const b = $store.characters.active?.beliefs || {};
                return keys.filter(k => typeof b[k] === 'string' && b[k].trim().length > 0).length;
              },
              hasToken(fieldKey, token) {
                const raw = String($store.characters.active?.beliefs?.[fieldKey] || '');
                const parts = raw.split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
                return parts.includes(token.toLowerCase());
              },
              toggleToken(fieldKey, token) {
                const b = $store.characters.active?.beliefs;
                if (!b) return;
                const parts = String(b[fieldKey] || '').split(',').map(p => p.trim()).filter(Boolean);
                const idx = parts.findIndex(p => p.toLowerCase() === token.toLowerCase());
                if (idx >= 0) parts.splice(idx, 1);
                else parts.push(token);
                b[fieldKey] = parts.join(', ');
                $store.characters.scheduleAutoSave();
              }
            }">

            <!-- ──── TARJETA 1: FILOSOFÍA CENTRAL, FE Y COSMOVISIÓN ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="book-open" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Filosofía central, fe y cosmovisión
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      La brújula ética que sostiene sus decisiones, su espiritualidad y cómo interpreta el mundo.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['moralCode','religion','worldview']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['moralCode','religion','worldview']) + ' / 3'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="scale" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Código moral / Filosofía rectora
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="preset in moralPresets" :key="preset">
                      <button type="button"
                        @click="toggleToken('moralCode', preset)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('moralCode', preset)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="preset"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.beliefs.moralCode"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Principios que guían sus decisiones y límites personales..."></textarea>
                </div>

                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="sun" class="w-3.5 h-3.5 text-amber-300"></i> Religión / Fe / Dogma
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="preset in faithPresets" :key="preset">
                      <button type="button"
                        @click="toggleToken('religion', preset)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('religion', preset)
                          ? 'background: rgba(245,158,11,0.18); border-color: rgba(245,158,11,0.55); color: #fcd34d;'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="preset"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.beliefs.religion"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Fe, tradición espiritual, agnosticismo o escepticismo..."></textarea>
                </div>
              </div>

              <div class="pl-3.5 border-l-2 space-y-1.5" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent);">
                <label class="form-label flex items-center gap-1.5">
                  <i data-lucide="globe" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Visión del mundo / Cosmovisión
                </label>
                <textarea class="form-textarea text-xs" rows="2" x-model="$store.characters.active.beliefs.worldview"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Cómo interpreta el mundo, la sociedad o la naturaleza humana..."></textarea>
              </div>
            </section>

            <!-- ──── TARJETA 2: IDENTIDAD INTERNA Y CONVICCIONES ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="user-check" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Identidad interna y convicciones
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Cómo se ve a sí mismo, qué herida forjó su postura y cómo responde ante el poder.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['selfImage','originEvent','authorityStance']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['selfImage','originEvent','authorityStance']) + ' / 3'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-1.5">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="user-round" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Autoimagen
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.beliefs.selfImage"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Cómo se percibe a sí mismo y qué rol cree cumplir..."></textarea>
                </div>

                <div class="space-y-1.5">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="zap" class="w-3.5 h-3.5 text-amber-300"></i> Origen o evento detonante
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.beliefs.originEvent"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Evento o experiencia del pasado que marcó sus convicciones..."></textarea>
                </div>
              </div>

              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="crown" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Actitud ante la autoridad
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="stance in authorityPresets" :key="stance">
                      <button type="button"
                        @click="toggleToken('authorityStance', stance)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('authorityStance', stance)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="stance"></button>
                    </template>
                  </div>
                </div>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.beliefs.authorityStance"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Cómo reacciona ante órdenes, leyes o figuras de poder..."></textarea>
              </div>
            </section>

            <!-- ──── TARJETA 3: TENSIONES MORALES, SESGOS Y PUNTOS CIEGOS ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="scale" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Tensiones morales, sesgos y puntos ciegos
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Las grietas entre lo que predica, lo que hace y lo que se niega a ver.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['statedVsActive','blindSpots','biasesPrejudices']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['statedVsActive','blindSpots','biasesPrejudices']) + ' / 3'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2 border-amber-400/50">
                  <label class="form-label flex items-center gap-1.5 text-amber-300">
                    <i data-lucide="split" class="w-3.5 h-3.5"></i> Creencia declarada vs. activa
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.beliefs.statedVsActive"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Diferencia entre lo que dice defender y cómo actúa realmente..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-purple-400/50">
                  <label class="form-label flex items-center gap-1.5 text-purple-300">
                    <i data-lucide="eye-off" class="w-3.5 h-3.5"></i> Contradicciones y puntos ciegos
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.beliefs.blindSpots"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Contradicciones que ignora o no quiere admitir..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-500/50">
                  <label class="form-label flex items-center gap-1.5 text-rose-400">
                    <i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i> Prejuicios y sesgos
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.beliefs.biasesPrejudices"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Desconfianzas, estereotipos o sesgos que arrastra..."></textarea>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 4: AFECTOS, RECHAZOS Y LÍMITES INNEGOCIABLES ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="shield-alert" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Afectos, rechazos y límites innegociables
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Lo que atesora, lo que repudia, la frontera que nunca cruzará y sus pequeñas cábalas.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['loves','hates','redLine','superstitions']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['loves','hates','redLine','superstitions']) + ' / 4'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2 border-emerald-400/50">
                  <label class="form-label flex items-center gap-1.5 text-emerald-400">
                    <i data-lucide="heart" class="w-3.5 h-3.5"></i> Lo que ama / valora
                  </label>
                  <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.beliefs.loves"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Cosas, personas o gestos que aprecia de verdad..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-500/50">
                  <label class="form-label flex items-center gap-1.5 text-rose-400">
                    <i data-lucide="flame" class="w-3.5 h-3.5"></i> Lo que odia / detesta
                  </label>
                  <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.beliefs.hates"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Actitudes, situaciones o cosas que no tolera..."></textarea>
                </div>
              </div>

              <!-- Línea Roja Destacada -->
              <div class="pl-3.5 py-2.5 pr-3 rounded-r-xl border-l-2 border-rose-500 space-y-1.5"
                style="background: rgba(244, 63, 94, 0.06);">
                <label class="form-label flex items-center gap-1.5 text-rose-400 font-bold">
                  <i data-lucide="shield-x" class="w-4 h-4"></i> Línea roja infranqueable / Precio inaceptable
                </label>
                <input type="text"
                  class="form-input text-sm font-medium"
                  x-model="$store.characters.active.beliefs.redLine" @input="$store.characters.scheduleAutoSave()"
                  placeholder="Ej. Nunca traicionar a su familia ni dañar inocentes..." />
                <p class="text-[11px] m-0 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                  Principio ético o precio que el personaje nunca cruzará sin quebrar su identidad.
                </p>
              </div>

              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5 text-teal-300">
                    <i data-lucide="clover" class="w-3.5 h-3.5"></i> Supersticiones / Creencias menores
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="item in superstitionPresets" :key="item">
                      <button type="button"
                        @click="toggleToken('superstitions', item)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('superstitions', item)
                          ? 'background: rgba(20,184,166,0.18); border-color: rgba(20,184,166,0.55); color: #5eead4;'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="item"></button>
                    </template>
                  </div>
                </div>
                <textarea class="form-textarea text-xs" rows="2" x-model="$store.characters.active.beliefs.superstitions"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Cábalas, manías o pequeñas creencias cotidianas..."></textarea>
              </div>
            </section>

          </div>
`;
}
