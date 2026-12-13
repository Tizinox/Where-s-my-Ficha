/**
 * @file src/ui/tabs/tabSocial.ts
 * Pestaña Social — Estilo B con personalidad: jerarquía editorial, color semántico real,
 * chips rápidos interactivos, etiquetas de idiomas y protagonismo en Relaciones y Facciones.
 */

export function renderTabSocial(): string {
  return `<!-- =========================================================
           PESTAÑA 4: SOCIAL (ESTILO B CON PERSONALIDAD)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'social'" class="space-y-5" data-tab-section="social"
            x-data="{
              newLangText: '',
              lifestylePresets: ['Indigente', 'Modesto', 'Nómada', 'Acomodado', 'Aristocrático', 'Clandestino'],
              commPresets: ['Directo', 'Diplomático', 'Irónico', 'Reservado', 'Carismático', 'Intimidante', 'Elocuente', 'Cortante'],
              langSuggestions: ['Común', 'Lengua Antigua', 'Señas', 'Jerga Criminal'],
              countFilled(keys) {
                const s = $store.characters.active?.social || {};
                return keys.filter(k => typeof s[k] === 'string' && s[k].trim().length > 0).length;
              },
              hasToken(fieldKey, token) {
                const raw = String($store.characters.active?.social?.[fieldKey] || '');
                const parts = raw.split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
                return parts.includes(token.toLowerCase());
              },
              toggleToken(fieldKey, token) {
                const s = $store.characters.active?.social;
                if (!s) return;
                const parts = String(s[fieldKey] || '').split(',').map(p => p.trim()).filter(Boolean);
                const idx = parts.findIndex(p => p.toLowerCase() === token.toLowerCase());
                if (idx >= 0) parts.splice(idx, 1);
                else parts.push(token);
                s[fieldKey] = parts.join(', ');
                $store.characters.scheduleAutoSave();
              },
              getLanguages() {
                const raw = String($store.characters.active?.social?.languages || '');
                return raw.split(/[,\\n]+/).map(p => p.trim()).filter(Boolean);
              },
              addLanguage(lang) {
                const clean = String(lang || '').trim();
                const s = $store.characters.active?.social;
                if (!clean || !s) return false;
                const list = this.getLanguages();
                if (!list.some(item => item.toLowerCase() === clean.toLowerCase())) {
                  list.push(clean);
                  s.languages = list.join(', ');
                  $store.characters.scheduleAutoSave();
                }
                return true;
              },
              removeLanguage(lang) {
                const s = $store.characters.active?.social;
                if (!s) return;
                const list = this.getLanguages().filter(item => item.toLowerCase() !== String(lang || '').toLowerCase());
                s.languages = list.join(', ');
                $store.characters.scheduleAutoSave();
              },
              getBondColor(bondType) {
                const b = String(bondType || '').toLowerCase();
                if (b.includes('aliad')) return '#10b981';
                if (b.includes('enemig')) return '#f43f5e';
                if (b.includes('rival')) return '#f97316';
                if (b.includes('mentor')) return '#eab308';
                if (b.includes('famil')) return '#38bdf8';
                if (b.includes('rom')) return '#ec4899';
                if (b.includes('proteg') || b.includes('depend')) return '#14b8a6';
                if (b.includes('sirv') || b.includes('subord')) return '#818cf8';
                return '#94a3b8';
              },
              getFactionColor(affinity) {
                const a = String(affinity || '').toLowerCase();
                if (a.includes('venerad')) return '#eab308';
                if (a.includes('respetad')) return '#10b981';
                if (a.includes('desconf')) return '#f59e0b';
                if (a.includes('hostil')) return '#f43f5e';
                if (a.includes('buscad') || a.includes('proscrit')) return '#a855f7';
                return '#94a3b8';
              },
              getInitial(name, fallbackIdx) {
                const clean = String(name || '').trim();
                return clean ? clean.charAt(0).toUpperCase() : String(fallbackIdx + 1);
              }
            }">

            <!-- ──── TARJETA 1: IDENTIDAD PÚBLICA, FACHADA Y ESTATUS ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="crown" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Identidad pública y estatus
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Posición social, hogar y la máscara que proyecta ante los demás.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['faction','reputation','lifestyleStandard','socialMask','originResidencia']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['faction','reputation','lifestyleStandard','socialMask','originResidencia']) + ' / 5'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="space-y-1.5">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="flag" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Afiliación / Facción principal
                  </label>
                  <input type="text" class="form-input text-xs" x-model="$store.characters.active.social.faction"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Organización, gremio, casa o independiente..." />
                </div>

                <div class="space-y-1.5">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="award" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Estatus social y reputación
                  </label>
                  <input type="text" class="form-input text-xs" x-model="$store.characters.active.social.reputation"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Cómo es conocido en su entorno..." />
                </div>

                <div class="space-y-1.5">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="map-pin" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Origen y residencia actual
                  </label>
                  <input type="text" class="form-input text-xs"
                    x-model="$store.characters.active.social.originResidencia"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Dónde nació y dónde vive hoy..." />
                </div>
              </div>

              <!-- Estilo de vida con chips rápidos clickeables -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="coins" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Estilo de vida y nivel socioeconómico
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="preset in lifestylePresets" :key="preset">
                      <button type="button"
                        @click="toggleToken('lifestyleStandard', preset)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('lifestyleStandard', preset)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="preset"></button>
                    </template>
                  </div>
                </div>
                <input type="text" class="form-input text-xs" x-model="$store.characters.active.social.lifestyleStandard"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Elige uno o más arriba, o describe su nivel de vida..." />
              </div>

              <!-- Máscara social destacada editorialmente -->
              <div class="pl-3.5 border-l-2 space-y-1.5" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent);">
                <label class="form-label flex items-center gap-1.5">
                  <i data-lucide="venetian-mask" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Máscara social — Identidad pública vs. real
                </label>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.social.socialMask"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Cómo se muestra ante desconocidos frente a cómo es en confianza..."></textarea>
              </div>
            </section>

            <!-- ──── TARJETA 2: RELACIONES PERSONALES (PROTAGONISTA CON BADGES SEMÁNTICOS) ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-4"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="users" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Relaciones y vínculos clave
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Aliados, rivales, familia, mentores o intereses románticos que definen su historia.
                    </p>
                  </div>
                </div>

                <div class="flex items-center gap-2 shrink-0">
                  <span x-show="($store.characters.active?.social.relations || []).length > 0"
                    class="text-[11px] font-mono px-2 py-0.5 rounded-full"
                    style="background: rgba(255,255,255,0.05); color: var(--wiki-text-muted);"
                    x-text="($store.characters.active?.social.relations || []).length + ' ' + (($store.characters.active?.social.relations || []).length === 1 ? 'vínculo' : 'vínculos')"></span>
                  <button type="button" class="souls-btn souls-btn-primary !py-1.5 !px-3 text-xs"
                    @click="$store.characters.addRelation('Aliado'); $nextTick(() => window.lucide?.createIcons?.())">
                    <i data-lucide="user-plus" class="w-3.5 h-3.5"></i>
                    <span>Añadir relación</span>
                  </button>
                </div>
              </header>

              <!-- Estado vacío con atajos de 1 clic con color semántico -->
              <div x-show="(!$store.characters.active?.social.relations || $store.characters.active?.social.relations.length === 0)"
                class="py-5 text-center space-y-3">
                <p class="text-xs m-0 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                  Aún no hay vínculos registrados. Crea el primero según su papel en la historia:
                </p>
                <div class="flex items-center justify-center gap-2 flex-wrap">
                  <button type="button"
                    @click="$store.characters.addRelation('Aliado'); $nextTick(() => window.lucide?.createIcons?.())"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                    style="background: rgba(16,185,129,0.12); border-color: rgba(16,185,129,0.4); color: #34d399;">
                    + Aliado
                  </button>
                  <button type="button"
                    @click="$store.characters.addRelation('Rival'); $nextTick(() => window.lucide?.createIcons?.())"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                    style="background: rgba(249,115,22,0.12); border-color: rgba(249,115,22,0.4); color: #fb923c;">
                    + Rival
                  </button>
                  <button type="button"
                    @click="$store.characters.addRelation('Enemigo'); $nextTick(() => window.lucide?.createIcons?.())"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                    style="background: rgba(244,63,94,0.12); border-color: rgba(244,63,94,0.4); color: #fb7185;">
                    + Enemigo
                  </button>
                  <button type="button"
                    @click="$store.characters.addRelation('Familia'); $nextTick(() => window.lucide?.createIcons?.())"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                    style="background: rgba(56,189,248,0.12); border-color: rgba(56,189,248,0.4); color: #38bdf8;">
                    + Familia
                  </button>
                  <button type="button"
                    @click="$store.characters.addRelation('Interés Romántico'); $nextTick(() => window.lucide?.createIcons?.())"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                    style="background: rgba(236,72,153,0.12); border-color: rgba(236,72,153,0.4); color: #f472b6;">
                    + Romance
                  </button>
                </div>
              </div>

              <!-- Lista limpia de Relaciones con inicial circular y badge de color semántico -->
              <div class="divide-y" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));"
                x-show="($store.characters.active?.social.relations || []).length > 0">
                <template x-for="(rel, index) in $store.characters.active?.social.relations || []" :key="rel.id">
                  <div class="py-4 first:pt-1 last:pb-0 space-y-3 group">
                    <div class="flex items-center justify-between gap-2.5">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <span class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border"
                          :style="\`background: color-mix(in srgb, \${getBondColor(rel.bondType)} 18%, transparent); border-color: color-mix(in srgb, \${getBondColor(rel.bondType)} 45%, transparent); color: \${getBondColor(rel.bondType)};\`"
                          x-text="getInitial(rel.name, index)"></span>
                        <span class="text-sm font-semibold truncate" style="color: var(--wiki-text-main, #f1f5f9);"
                          x-text="rel.name?.trim() || ('Vínculo #' + (index + 1))"></span>
                        <span class="text-[10.5px] font-mono font-semibold px-2 py-0.5 rounded-full border shrink-0"
                          :style="\`background: color-mix(in srgb, \${getBondColor(rel.bondType)} 14%, transparent); border-color: color-mix(in srgb, \${getBondColor(rel.bondType)} 40%, transparent); color: \${getBondColor(rel.bondType)};\`"
                          x-text="rel.bondType?.trim() || 'Personalizado'"></span>
                      </div>

                      <button type="button"
                        class="text-ink-slate hover:text-rose-400 p-1 opacity-60 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                        @click="$store.characters.removeRelation(rel.id)" title="Eliminar relación">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pl-0 sm:pl-9">
                      <div class="space-y-1">
                        <label class="form-label text-xs">Nombre</label>
                        <input type="text" class="form-input text-xs" x-model="rel.name"
                          @input="$store.characters.scheduleAutoSave()" placeholder="Nombre de la persona..." />
                      </div>

                      <div class="space-y-1">
                        <label class="form-label text-xs">Tipo de vínculo</label>
                        <div class="space-y-1.5">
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

                      <div class="space-y-1">
                        <label class="form-label text-xs">Estado / Dinámica actual</label>
                        <input type="text" class="form-input text-xs" x-model="rel.status"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="Ej. Cercano, tenso, distanciado..." />
                      </div>

                      <div class="sm:col-span-3 space-y-1">
                        <label class="form-label text-xs">Notas e historia compartida</label>
                        <textarea class="form-textarea text-xs min-h-[56px]" rows="2" x-model="rel.description"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="Cómo se conocieron y qué papel cumple en su historia..."></textarea>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </section>

            <!-- ──── TARJETA 3: VOZ SOCIAL, IDIOMAS Y RUMORES ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="message-square" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Comunicación, idiomas y rumores
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Cómo habla, qué lenguas domina y qué murmuran a sus espaldas.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['communicationStyle','rumorsPublicView','languages']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['communicationStyle','rumorsPublicView','languages']) + ' / 3'"></span>
                </span>
              </header>

              <!-- Estilo de comunicación con rasgos rápidos -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="message-circle" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Estilo de comunicación y persuasión
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="trait in commPresets" :key="trait">
                      <button type="button"
                        @click="toggleToken('communicationStyle', trait)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('communicationStyle', trait)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="trait"></button>
                    </template>
                  </div>
                </div>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.social.communicationStyle"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Marca rasgos arriba o describe cómo negocia, conversa o impone presencia..."></textarea>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                <!-- Idiomas como etiquetas interactivas -->
                <div class="space-y-2">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="languages" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Idiomas y dialectos dominados
                  </label>
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <template x-for="lang in getLanguages()" :key="lang">
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium"
                        style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 40%, transparent); color: var(--wiki-text-main, #f1f5f9);">
                        <span x-text="lang"></span>
                        <button type="button" @click="removeLanguage(lang)"
                          class="opacity-55 hover:opacity-100 hover:text-rose-400 cursor-pointer leading-none"
                          title="Quitar idioma">×</button>
                      </span>
                    </template>

                    <div class="inline-flex items-center gap-1 rounded-lg border border-dashed px-2.5 py-1"
                      style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.2));">
                      <input type="text" x-model="newLangText"
                        @keydown.enter.prevent="if (addLanguage(newLangText)) newLangText = '';"
                        placeholder="+ Añadir idioma (Enter)"
                        class="no-multiline bg-transparent border-none text-xs w-36 focus:outline-none placeholder-white/35"
                        style="color: var(--wiki-text-main, #f1f5f9);" />
                      <button type="button"
                        @click="if (addLanguage(newLangText)) newLangText = '';"
                        class="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
                        style="color: var(--wiki-accent, #C8AA6E);">+</button>
                    </div>
                  </div>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap pt-0.5">
                    <span class="text-[10px] font-mono opacity-55 mr-0.5" style="color: var(--wiki-text-muted);">Rápidos:</span>
                    <template x-for="sLang in langSuggestions" :key="sLang">
                      <button type="button"
                        x-show="!getLanguages().some(l => l.toLowerCase() === sLang.toLowerCase())"
                        @click="addLanguage(sLang)"
                        class="px-1.5 py-0.5 rounded text-[10px] border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] cursor-pointer transition-colors"
                        style="color: var(--wiki-text-muted);"
                        x-text="'+ ' + sLang"></button>
                    </template>
                  </div>
                </div>

                <!-- Rumores y percepción pública -->
                <div class="space-y-1.5">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="megaphone" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Rumores y percepción pública
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.social.rumorsPublicView"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Lo que la gente comenta sobre él, sea cierto o no..."></textarea>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 4: FACCIONES Y RED DE INFLUENCIA ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-4"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="shield" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Facciones y red de influencia
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Reputación ante grupos de poder, gremios, gobiernos y círculos de contactos.
                    </p>
                  </div>
                </div>

                <button type="button" class="souls-btn !py-1.5 !px-3 text-xs shrink-0"
                  @click="$store.characters.addFactionRelation(); $nextTick(() => window.lucide?.createIcons?.())">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                  <span>Añadir facción</span>
                </button>
              </header>

              <!-- Lista de Facciones con color semántico de afinidad -->
              <div x-show="($store.characters.active?.social.factions || []).length > 0"
                class="divide-y" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                <template x-for="fac in $store.characters.active?.social.factions || []" :key="fac.id">
                  <div class="py-2.5 first:pt-1 space-y-2 group">
                    <div class="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
                      <span class="w-2.5 h-2.5 rounded-full shrink-0"
                        :style="\`background: \${getFactionColor(fac.affinity)}; box-shadow: 0 0 8px \${getFactionColor(fac.affinity)};\`"></span>
                      <input type="text" class="form-input text-xs flex-1 min-w-[140px]" x-model="fac.name"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Nombre del grupo o facción..." />
                      <select class="form-select text-xs w-40 sm:w-44 font-medium"
                        :style="\`border-color: color-mix(in srgb, \${getFactionColor(fac.affinity)} 50%, transparent); color: \${getFactionColor(fac.affinity)};\`"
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
                      <button type="button" class="text-ink-slate hover:text-rose-400 p-1 opacity-55 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                        @click="$store.characters.removeFactionRelation(fac.id)" title="Eliminar facción">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                    <div class="pl-5"
                      x-show="!['Venerado', 'Respetado', 'Neutral', 'Desconfiado', 'Hostil', 'Buscado / Proscrito'].includes(fac.affinity)">
                      <input type="text" class="form-input text-xs" x-model="fac.affinity"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Describe la relación con esta facción..." />
                    </div>
                  </div>
                </template>
              </div>
              <p x-show="!$store.characters.active?.social.factions || $store.characters.active?.social.factions.length === 0"
                class="text-xs italic m-0 py-1 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
                Sin facciones secundarias registradas. Pulsa «Añadir facción» para mapear su reputación política.
              </p>

              <!-- Red de Contactos e Influencia -->
              <div class="pt-4 border-t space-y-1.5" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                <label class="form-label flex items-center gap-1.5">
                  <i data-lucide="network" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Red de contactos, informantes e influencia
                </label>
                <textarea class="form-textarea text-xs min-h-[76px]" rows="3"
                  x-model="$store.characters.active.social.networkInfluence"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Contactos útiles, informantes o círculos donde tiene llegada..."></textarea>
              </div>
            </section>

            <!-- ──── TARJETA 5: TENSIONES — DEUDAS, RIVALES Y DEPENDIENTES (ACENTOS SEMÁNTICOS) ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-4"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="git-fork" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Tensiones, deudas y personas a cargo
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Ganchos narrativos activos: lo que debe, a quién enfrenta y a quién protege.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['debtsFavors','rivalsEnemies','dependents']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['debtsFavors','rivalsEnemies','dependents']) + ' / 3'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2 border-amber-400/50">
                  <label class="form-label flex items-center gap-1.5 text-amber-300">
                    <i data-lucide="scale" class="w-3.5 h-3.5"></i> Deudas y favores pendientes
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.social.debtsFavors"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Favores que debe o que alguien le debe..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-500/50">
                  <label class="form-label flex items-center gap-1.5 text-rose-400">
                    <i data-lucide="swords" class="w-3.5 h-3.5"></i> Enemigos y rivales declarados
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.social.rivalsEnemies"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Personas o grupos con los que mantiene conflicto..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-emerald-400/50">
                  <label class="form-label flex items-center gap-1.5 text-emerald-400">
                    <i data-lucide="shield-check" class="w-3.5 h-3.5"></i> Dependientes y personas a cargo
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.social.dependents"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Familiares, aprendices o personas bajo su cuidado..."></textarea>
                </div>
              </div>
            </section>

          </div>
`;
}
