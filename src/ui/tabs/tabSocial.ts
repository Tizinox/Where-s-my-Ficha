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
              addRelMenuOpen: false,
              relFilter: 'all',
              collapsedRels: {},
              lifestylePresets: ['Indigente', 'Modesto', 'Nómada', 'Acomodado', 'Aristocrático', 'Clandestino'],
              commPresets: ['Directo', 'Diplomático', 'Irónico', 'Reservado', 'Carismático', 'Intimidante', 'Elocuente', 'Cortante'],
              langSuggestions: ['Común', 'Lengua Antigua', 'Señas', 'Jerga Criminal'],
              statusPresets: ['Cercano', 'Leal', 'Tenso', 'Distanciado', 'Secreto', 'Fallecido'],
              bondCatalog: [
                { value: 'Aliado', label: 'Aliado', desc: 'Compañero, amigo o socio de confianza', color: '#10b981', icon: 'shield' },
                { value: 'Rival', label: 'Rival', desc: 'Competencia, desafío o tensión constante', color: '#f97316', icon: 'flame' },
                { value: 'Enemigo', label: 'Enemigo', desc: 'Antagonista o conflicto abierto', color: '#f43f5e', icon: 'swords' },
                { value: 'Familia', label: 'Familia', desc: 'Lazos de sangre, crianza o linaje', color: '#38bdf8', icon: 'users' },
                { value: 'Interés Romántico', label: 'Interés Romántico', desc: 'Vínculo afectivo, atracción o pareja', color: '#ec4899', icon: 'heart' },
                { value: 'Mentor', label: 'Mentor', desc: 'Guía, maestro o figura formativa', color: '#eab308', icon: 'compass' },
                { value: 'Protegido / Dependiente', label: 'Protegido / Dependiente', desc: 'Persona bajo su cuidado o protección', color: '#14b8a6', icon: 'shield-check' },
                { value: 'Sirviente / Subordinado', label: 'Sirviente / Subordinado', desc: 'Asistente, discípulo o lealtad jerárquica', color: '#818cf8', icon: 'user-check' },
                { value: 'Neutral', label: 'Neutral', desc: 'Conocido, contacto o trato distante', color: '#94a3b8', icon: 'user' },
                { value: 'Personalizado', label: 'Personalizado', desc: 'Define tu propia categoría libre', color: 'var(--wiki-accent, #C8AA6E)', icon: 'pen-line' }
              ],
              quickBondTypes: ['Aliado', 'Rival', 'Enemigo', 'Familia', 'Interés Romántico', 'Mentor'],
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
              isStandardBond(bondType) {
                return ['Aliado', 'Enemigo', 'Mentor', 'Rival', 'Familia', 'Interés Romántico', 'Neutral', 'Sirviente / Subordinado', 'Protegido / Dependiente'].includes(bondType);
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
                if (b.includes('neutr')) return '#94a3b8';
                return 'var(--wiki-accent, #C8AA6E)';
              },
              getBondMeta(bondType) {
                const match = this.bondCatalog.find(item => item.value === bondType);
                if (match) return match;
                return { value: bondType || '', label: (bondType || '').trim() || 'Personalizado', color: this.getBondColor(bondType), icon: 'pen-line' };
              },
              addRelationWithType(bondType) {
                const newId = $store.characters.addRelation(bondType);
                this.relFilter = 'all';
                this.addRelMenuOpen = false;
                if (newId) {
                  this.collapsedRels = { ...this.collapsedRels, [newId]: false };
                }
                this.$nextTick(() => window.lucide?.createIcons?.());
              },
              isRelCollapsed(id) {
                return Boolean(this.collapsedRels[id]);
              },
              toggleRelCollapsed(id) {
                this.collapsedRels = { ...this.collapsedRels, [id]: !this.collapsedRels[id] };
              },
              getAllRelations() {
                return Array.isArray($store.characters.active?.social?.relations)
                  ? $store.characters.active.social.relations
                  : [];
              },
              getFilteredRelations() {
                const all = this.getAllRelations();
                if (this.relFilter === 'all') return all;
                if (this.relFilter === '__custom__') return all.filter(r => !this.isStandardBond(r.bondType));
                return all.filter(r => r.bondType === this.relFilter);
              },
              getPresentBondFilters() {
                const all = this.getAllRelations();
                const map = new Map();
                for (const r of all) {
                  const key = this.isStandardBond(r.bondType) ? r.bondType : '__custom__';
                  const label = key === '__custom__' ? 'Personalizado' : r.bondType;
                  const color = this.getBondColor(r.bondType);
                  if (!map.has(key)) map.set(key, { key, label, color, count: 0 });
                  map.get(key).count++;
                }
                return Array.from(map.values());
              },
              getLinkedChar(charId) {
                if (!charId) return null;
                const list = Array.isArray($store.characters.list) ? $store.characters.list : [];
                return list.find(c => c && c.id === charId) || null;
              },
              getLinkedCharAvatar(charObj) {
                if (!charObj) return '';
                return charObj.basics?.avatar || charObj.basics?.icon || '';
              },
              getMentionCandidates(rawName) {
                const list = Array.isArray($store.characters.list) ? $store.characters.list : [];
                const activeId = $store.characters.activeId;
                const raw = String(rawName || '');
                const atIdx = raw.lastIndexOf('@');
                const query = (atIdx >= 0 ? raw.slice(atIdx + 1) : raw)
                  .trim()
                  .toLowerCase()
                  .normalize('NFD')
                  .replace(/[\\u0300-\\u036f]/g, '');
                return list
                  .filter(c => c && c.id && c.id !== activeId)
                  .filter(c => {
                    if (!query) return true;
                    const hay = [
                      c.basics?.name || c.name || '',
                      c.basics?.title || '',
                      c.basics?.alias || '',
                      c.basics?.species || ''
                    ].join(' ').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
                    return hay.includes(query);
                  })
                  .slice(0, 12);
              },
              openLinkedCharacter(charId) {
                if (!charId || !this.getLinkedChar(charId)) return;
                $store.characters.openCharacterSheet(charId);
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
                const clean = String(name || '').replace(/^@+/, '').trim();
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

            <!-- ──── TARJETA 2: RELACIONES PERSONALES (PROTAGONISTA CON SELECTOR DE TIPO + MENCIONES @FICHA) ──── -->
            <section class="form-card form-card-dropdown-host !p-5 sm:!p-6 space-y-4 relative !overflow-visible"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E); overflow: visible;">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="users" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Relaciones y vínculos clave
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Aliados, rivales, enemigos, familia o intereses románticos. Escribe <span class="font-mono font-semibold" style="color: var(--wiki-text-main);">@</span> en el nombre para vincular otra ficha.
                    </p>
                  </div>
                </div>

                <!-- Botón Añadir relación con selector desplegable de categoría -->
                <div class="flex items-center gap-2 shrink-0">
                  <span x-show="getAllRelations().length > 0"
                    class="text-[11px] font-mono px-2.5 py-0.5 rounded-full"
                    style="background: rgba(255,255,255,0.05); color: var(--wiki-text-muted);"
                    x-text="getAllRelations().length + ' ' + (getAllRelations().length === 1 ? 'vínculo' : 'vínculos')"></span>

                  <div class="relative custom-dropdown-wrapper" :class="{ 'is-open z-[99999]': addRelMenuOpen }"
                    @click.outside="addRelMenuOpen = false">
                    <button type="button"
                      data-add-relation-trigger="true"
                      class="souls-btn souls-btn-primary !py-1.5 !px-3 text-xs"
                      @click="addRelMenuOpen = !addRelMenuOpen; if (addRelMenuOpen) $nextTick(() => window.lucide?.createIcons?.())">
                      <i data-lucide="user-plus" class="w-3.5 h-3.5"></i>
                      <span>Añadir relación</span>
                      <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform duration-150"
                        :class="addRelMenuOpen ? 'rotate-180' : 'opacity-80'"></i>
                    </button>

                    <div x-show="addRelMenuOpen" x-cloak x-transition.origin.top.duration.150ms
                      data-add-relation-menu="true"
                      class="custom-dropdown-menu !left-auto right-0 w-72 p-1.5 space-y-0.5">
                      <div class="px-2 py-1 text-[10px] font-mono uppercase tracking-wider opacity-60"
                        style="color: var(--wiki-text-muted);">
                        Elegir tipo de vínculo
                      </div>
                      <template x-for="bOpt in bondCatalog" :key="bOpt.value">
                        <button type="button"
                          @click.stop="addRelationWithType(bOpt.value)"
                          class="custom-dropdown-item w-full text-left flex items-start gap-2.5 !py-2">
                          <span class="w-2.5 h-2.5 rounded-full shrink-0 mt-1" data-protect-circle data-protect-radius
                            :style="\`background: \${bOpt.color};\`"></span>
                          <div class="min-w-0 flex-1">
                            <div class="text-xs font-semibold leading-tight" style="color: var(--wiki-text-main);" x-text="bOpt.label"></div>
                            <div class="text-[10.5px] leading-snug opacity-70 truncate" style="color: var(--wiki-text-muted);" x-text="bOpt.desc"></div>
                          </div>
                        </button>
                      </template>
                    </div>
                  </div>
                </div>
              </header>

              <!-- Estado vacío con atajos de 1 clic -->
              <div x-show="getAllRelations().length === 0"
                class="py-6 px-4 rounded-lg border border-dashed text-center space-y-3"
                style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); background: rgba(0,0,0,0.16);">
                <p class="text-xs m-0 opacity-80" style="color: var(--wiki-text-muted, #94a3b8);">
                  Aún no hay vínculos registrados. Elige una categoría para empezar o usa el menú superior:
                </p>
                <div class="flex items-center justify-center gap-2 flex-wrap">
                  <template x-for="qType in quickBondTypes" :key="qType">
                    <button type="button"
                      @click="addRelationWithType(qType)"
                      class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                      :style="\`background: color-mix(in srgb, \${getBondColor(qType)} 12%, transparent); border-color: color-mix(in srgb, \${getBondColor(qType)} 42%, transparent); color: \${getBondColor(qType)};\`">
                      <span class="w-2 h-2 rounded-full" data-protect-circle data-protect-radius
                        :style="\`background: \${getBondColor(qType)};\`"></span>
                      <span x-text="qType === 'Interés Romántico' ? 'Romance' : qType"></span>
                    </button>
                  </template>
                </div>
              </div>

              <!-- Barra de filtro semántico cuando hay 2+ vínculos de categorías variadas -->
              <div x-show="getAllRelations().length > 1 && getPresentBondFilters().length > 1"
                class="flex items-center gap-1.5 flex-wrap">
                <button type="button"
                  @click="relFilter = 'all'"
                  class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer"
                  :style="relFilter === 'all'
                    ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 20%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main);'
                    : 'background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted);'">
                  <span>Todos</span>
                  <span class="ml-1 font-mono opacity-75" x-text="getAllRelations().length"></span>
                </button>
                <template x-for="bf in getPresentBondFilters()" :key="bf.key">
                  <button type="button"
                    @click="relFilter = (relFilter === bf.key ? 'all' : bf.key)"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer"
                    :style="relFilter === bf.key
                      ? \`background: color-mix(in srgb, \${bf.color} 22%, transparent); border-color: \${bf.color}; color: var(--wiki-text-main);\`
                      : \`background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: \${bf.color};\`">
                    <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                      :style="\`background: \${bf.color};\`"></span>
                    <span x-text="bf.label"></span>
                    <span class="font-mono opacity-75" x-text="bf.count"></span>
                  </button>
                </template>
              </div>

              <!-- Tarjetas editoriales de Relaciones con avatar vinculado, selector semántico y mención @ficha -->
              <div class="space-y-3" x-show="getAllRelations().length > 0">
                <div x-show="getFilteredRelations().length === 0"
                  class="py-4 px-3 rounded-lg border border-dashed text-center text-xs flex items-center justify-center gap-2"
                  style="border-color: var(--wiki-border); color: var(--wiki-text-muted);">
                  <span>No hay vínculos en esta categoría.</span>
                  <button type="button" @click="relFilter = 'all'"
                    class="underline font-semibold cursor-pointer" style="color: var(--wiki-accent, #C8AA6E);">
                    Mostrar todos
                  </button>
                </div>
                <template x-for="(rel, index) in getFilteredRelations()" :key="rel.id">
                  <article class="relation-card rounded-lg border transition-colors relative"
                    :class="(bondOpen || mentionOpen) ? 'is-open-card z-[99999] !overflow-visible' : ''"
                    :style="\`background: var(--wiki-bg-elevated, rgba(255,255,255,0.025)); border-color: var(--wiki-border, rgba(255,255,255,0.1)); border-left: 3px solid \${getBondColor(rel.bondType)};\`"
                    x-data="{
                      bondOpen: false,
                      mentionOpen: false,
                      mentionIdx: 0,
                      get linkedChar() { return getLinkedChar(rel.linkedCharId); },
                      get candidates() { return getMentionCandidates(rel.name); },
                      pickCandidate(c) {
                        if (!c) return;
                        $store.characters.linkRelationToCharacter(rel.id, c.id);
                        this.mentionOpen = false;
                        this.mentionIdx = 0;
                        $nextTick(() => window.lucide?.createIcons?.());
                      }
                    }">

                    <!-- Cabecera plegable del vínculo -->
                    <div class="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer select-none"
                      @click="toggleRelCollapsed(rel.id)">
                      <div class="flex items-center gap-3 min-w-0 flex-1">
                        <!-- Avatar real si está vinculado a una ficha, o monograma semántico -->
                        <div class="w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden relative"
                          :style="\`background: color-mix(in srgb, \${getBondColor(rel.bondType)} 14%, transparent); border-color: color-mix(in srgb, \${getBondColor(rel.bondType)} 45%, transparent); color: \${getBondColor(rel.bondType)};\`"
                          @click.stop="if (linkedChar) openLinkedCharacter(linkedChar.id)"
                          :class="linkedChar ? 'cursor-pointer hover:brightness-110' : ''"
                          :title="linkedChar ? ('Abrir ficha de ' + (linkedChar.basics?.name || rel.name)) : ''">
                          <template x-if="linkedChar && getLinkedCharAvatar(linkedChar)">
                            <img :src="getLinkedCharAvatar(linkedChar)" :alt="rel.name || 'Personaje'"
                              class="w-full h-full object-cover object-top" />
                          </template>
                          <template x-if="!linkedChar || !getLinkedCharAvatar(linkedChar)">
                            <span class="text-sm font-bold" x-text="getInitial(rel.name, index)"></span>
                          </template>
                        </div>

                        <div class="min-w-0 flex-1">
                          <div class="flex items-center gap-2 flex-wrap">
                            <span class="text-sm font-bold truncate" style="color: var(--wiki-text-main, #f1f5f9);"
                              x-text="(linkedChar?.basics?.name || rel.name || '').trim() || ('Vínculo #' + (index + 1))"></span>

                            <!-- Insignia semántica del tipo de vínculo -->
                            <span class="inline-flex items-center gap-1.5 text-[10.5px] font-mono font-semibold px-2 py-0.5 rounded border shrink-0"
                              :style="\`background: color-mix(in srgb, \${getBondColor(rel.bondType)} 14%, transparent); border-color: color-mix(in srgb, \${getBondColor(rel.bondType)} 40%, transparent); color: \${getBondColor(rel.bondType)};\`">
                              <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                                :style="\`background: \${getBondColor(rel.bondType)};\`"></span>
                              <span x-text="rel.bondType?.trim() || 'Personalizado'"></span>
                            </span>

                            <!-- Pill clicable para saltar directo a la ficha vinculada -->
                            <button type="button"
                              x-show="linkedChar"
                              data-linked-char-jump="true"
                              @click.stop="openLinkedCharacter(linkedChar.id)"
                              class="inline-flex items-center gap-1 text-[10.5px] font-mono font-medium px-2 py-0.5 rounded border transition-colors cursor-pointer hover:brightness-115 shrink-0"
                              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 42%, transparent); color: var(--wiki-accent, #C8AA6E);"
                              title="Ir directamente a la ficha vinculada">
                              <i data-lucide="external-link" class="w-3 h-3"></i>
                              <span>Abrir ficha</span>
                            </button>
                          </div>

                          <!-- Línea de resumen / estado (visible siempre, ideal cuando está plegado) -->
                          <p x-show="rel.status?.trim() || (isRelCollapsed(rel.id) && rel.description?.trim())"
                            class="text-xs m-0 mt-0.5 truncate opacity-75"
                            style="color: var(--wiki-text-muted, #94a3b8);"
                            x-text="rel.status?.trim() || rel.description?.trim()"></p>
                        </div>
                      </div>

                      <!-- Acciones rápidas: reordenar, plegar y borrar -->
                      <div class="flex items-center gap-1 shrink-0" @click.stop>
                        <button type="button"
                          x-show="relFilter === 'all' && getAllRelations().length > 1"
                          @click="$store.characters.moveRelation(index, index - 1)"
                          :disabled="index === 0"
                          class="p-1.5 rounded hover:bg-white/10 disabled:opacity-20 transition-colors cursor-pointer"
                          style="color: var(--wiki-text-muted);"
                          title="Subir vínculo">
                          <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button"
                          x-show="relFilter === 'all' && getAllRelations().length > 1"
                          @click="$store.characters.moveRelation(index, index + 1)"
                          :disabled="index === getAllRelations().length - 1"
                          class="p-1.5 rounded hover:bg-white/10 disabled:opacity-20 transition-colors cursor-pointer"
                          style="color: var(--wiki-text-muted);"
                          title="Bajar vínculo">
                          <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button"
                          @click="toggleRelCollapsed(rel.id)"
                          class="p-1.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
                          style="color: var(--wiki-text-muted);"
                          :title="isRelCollapsed(rel.id) ? 'Expandir vínculo' : 'Contraer vínculo'">
                          <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform duration-150"
                            :class="isRelCollapsed(rel.id) ? '-rotate-90' : ''"></i>
                        </button>
                        <button type="button"
                          @click="$store.characters.removeRelation(rel.id)"
                          class="p-1.5 rounded hover:bg-rose-500/15 text-ink-slate hover:text-rose-400 transition-colors cursor-pointer"
                          title="Eliminar relación">
                          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                      </div>
                    </div>

                    <!-- Cuerpo editable del vínculo -->
                    <div x-show="!isRelCollapsed(rel.id)"
                      class="px-4 pb-4 pt-3 border-t space-y-3.5"
                      style="border-color: var(--wiki-border, rgba(255,255,255,0.07));">
                      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">

                        <!-- 1. Nombre con autocompletado @ficha estilo Discord -->
                        <div class="space-y-1.5">
                          <div class="flex items-center justify-between gap-2">
                            <label class="form-label !mb-0 text-xs">Nombre</label>
                            <template x-if="rel.linkedCharId">
                              <button type="button"
                                data-unlink-char-btn="true"
                                @click="$store.characters.unlinkRelationCharacter(rel.id)"
                                class="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded border hover:border-rose-400/50 hover:text-rose-300 transition-colors cursor-pointer"
                                style="background: rgba(255,255,255,0.04); border-color: var(--wiki-border); color: var(--wiki-text-muted);"
                                title="Desvincular de esta ficha (mantiene el nombre escrito)">
                                <i data-lucide="link" class="w-2.5 h-2.5"></i>
                                <span x-text="linkedChar ? 'Vinculada' : 'Ficha borrada'"></span>
                                <i data-lucide="x" class="w-2.5 h-2.5"></i>
                              </button>
                            </template>
                          </div>

                          <div class="relative custom-dropdown-wrapper" :class="{ 'is-open z-[99999]': mentionOpen }"
                            @click.outside="mentionOpen = false">
                            <div class="relative">
                              <input type="text"
                                data-relation-name-input="true"
                                class="no-multiline form-input text-xs !pr-8"
                                x-model="rel.name"
                                @input="
                                  const v = $event.target.value || '';
                                  if (rel.linkedCharId && linkedChar && v.trim() !== (linkedChar.basics?.name || '').trim()) {
                                    rel.linkedCharId = '';
                                  }
                                  if (v.includes('@')) {
                                    mentionOpen = true;
                                    mentionIdx = 0;
                                  } else if (mentionOpen) {
                                    mentionOpen = false;
                                  }
                                  $store.characters.scheduleAutoSave();
                                "
                                @keydown.down.prevent="if (mentionOpen && candidates.length) { mentionIdx = (mentionIdx + 1) % candidates.length; }"
                                @keydown.up.prevent="if (mentionOpen && candidates.length) { mentionIdx = (mentionIdx - 1 + candidates.length) % candidates.length; }"
                                @keydown.enter.prevent="if (mentionOpen && candidates.length) { pickCandidate(candidates[mentionIdx] || candidates[0]); }"
                                @keydown.escape="mentionOpen = false"
                                placeholder="Nombre o @ficha..." />

                              <button type="button"
                                data-mention-trigger="true"
                                @click.stop="mentionOpen = !mentionOpen; mentionIdx = 0; $nextTick(() => window.lucide?.createIcons?.())"
                                class="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded flex items-center justify-center text-xs font-mono font-bold transition-colors cursor-pointer"
                                :style="mentionOpen || linkedChar
                                  ? 'color: var(--wiki-accent, #C8AA6E); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 15%, transparent);'
                                  : 'color: var(--wiki-text-muted); opacity: 0.7;'"
                                title="Vincular con una ficha existente (@)">@</button>
                            </div>

                            <!-- Menú flotante estilo Discord de fichas disponibles -->
                            <div x-show="mentionOpen" x-cloak x-transition.origin.top.duration.120ms
                              data-mention-menu="true"
                              class="custom-dropdown-menu p-1.5 space-y-0.5">
                              <div class="px-2 py-1 text-[10px] font-mono uppercase tracking-wider opacity-65 flex items-center justify-between"
                                style="color: var(--wiki-text-muted);">
                                <span>Vincular ficha existente</span>
                                <span x-text="candidates.length"></span>
                              </div>
                              <div class="max-h-52 overflow-y-auto custom-scrollbar space-y-0.5">
                                <template x-for="(cand, cIdx) in candidates" :key="cand.id">
                                  <button type="button"
                                    @click.stop="pickCandidate(cand)"
                                    @mouseenter="mentionIdx = cIdx"
                                    class="custom-dropdown-item w-full text-left flex items-center gap-2.5 !py-1.5"
                                    :class="mentionIdx === cIdx ? 'is-selected' : ''">
                                    <div class="w-7 h-7 rounded border overflow-hidden flex items-center justify-center shrink-0"
                                      style="background: rgba(0,0,0,0.35); border-color: rgba(255,255,255,0.14);">
                                      <template x-if="getLinkedCharAvatar(cand)">
                                        <img :src="getLinkedCharAvatar(cand)" :alt="cand.basics?.name || ''"
                                          class="w-full h-full object-cover object-top" />
                                      </template>
                                      <template x-if="!getLinkedCharAvatar(cand)">
                                        <span class="text-[11px] font-bold opacity-80" x-text="getInitial(cand.basics?.name || cand.name, cIdx)"></span>
                                      </template>
                                    </div>
                                    <div class="min-w-0 flex-1">
                                      <div class="text-xs font-semibold truncate" x-text="cand.basics?.name || cand.name || 'Sin nombre'"></div>
                                      <div x-show="cand.basics?.title || cand.basics?.species"
                                        class="text-[10px] opacity-75 truncate"
                                        x-text="cand.basics?.title || cand.basics?.species"></div>
                                    </div>
                                    <i data-lucide="check" x-show="rel.linkedCharId === cand.id" class="w-3.5 h-3.5 shrink-0"></i>
                                  </button>
                                </template>
                                <div x-show="candidates.length === 0"
                                  class="px-2 py-3 text-center text-[11px] italic opacity-65"
                                  style="color: var(--wiki-text-muted);">
                                  No hay otras fichas que coincidan.
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <!-- 2. Tipo de vínculo (selector semántico personalizado sin bugs de select nativo) -->
                        <div class="space-y-1.5">
                          <label class="form-label !mb-0 text-xs">Tipo de vínculo</label>
                          <div class="space-y-1.5">
                            <div class="relative custom-dropdown-wrapper" :class="{ 'is-open z-[99999]': bondOpen }"
                              @click.outside="bondOpen = false">
                              <button type="button"
                                data-bond-type-trigger="true"
                                @click="bondOpen = !bondOpen; if (bondOpen) $nextTick(() => window.lucide?.createIcons?.())"
                                class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer min-h-[40px]"
                                :style="\`background: var(--wiki-bg-canvas, rgba(0,0,0,0.28)); border-color: color-mix(in srgb, \${getBondColor(rel.bondType)} 45%, var(--wiki-border, rgba(255,255,255,0.12))); color: var(--wiki-text-main, #f1f5f9);\`">
                                <span class="flex items-center gap-2 min-w-0">
                                  <span class="w-2 h-2 rounded-full shrink-0" data-protect-circle data-protect-radius
                                    :style="\`background: \${getBondColor(rel.bondType)};\`"></span>
                                  <span class="truncate font-medium"
                                    x-text="isStandardBond(rel.bondType) ? rel.bondType : ((rel.bondType || '').trim() ? ('Personalizado: ' + rel.bondType) : 'Personalizado...')"></span>
                                </span>
                                <i data-lucide="chevron-down" class="w-3.5 h-3.5 shrink-0 transition-transform duration-150"
                                  :style="\`color: \${getBondColor(rel.bondType)};\`"
                                  :class="bondOpen ? 'rotate-180' : 'opacity-75'"></i>
                              </button>

                              <div x-show="bondOpen" x-cloak x-transition.origin.top.duration.120ms
                                data-bond-type-menu="true"
                                class="custom-dropdown-menu p-1.5 space-y-0.5 max-h-60 overflow-y-auto custom-scrollbar">
                                <template x-for="bOpt in bondCatalog" :key="bOpt.value">
                                  <button type="button"
                                    @click.stop="
                                      if (bOpt.value === 'Personalizado') {
                                        if (isStandardBond(rel.bondType)) rel.bondType = '';
                                      } else {
                                        rel.bondType = bOpt.value;
                                      }
                                      bondOpen = false;
                                      $store.characters.scheduleAutoSave();
                                    "
                                    class="custom-dropdown-item w-full text-left flex items-center justify-between gap-2 !py-1.5"
                                    :class="(bOpt.value === 'Personalizado' ? !isStandardBond(rel.bondType) : rel.bondType === bOpt.value) ? 'is-selected' : ''">
                                    <span class="flex items-center gap-2 min-w-0">
                                      <span class="w-2 h-2 rounded-full shrink-0" data-protect-circle data-protect-radius
                                        :style="\`background: \${bOpt.color};\`"></span>
                                      <span class="text-xs font-medium truncate" x-text="bOpt.label"></span>
                                    </span>
                                    <i data-lucide="check"
                                      x-show="bOpt.value === 'Personalizado' ? !isStandardBond(rel.bondType) : rel.bondType === bOpt.value"
                                      class="w-3 h-3 shrink-0"></i>
                                  </button>
                                </template>
                              </div>
                            </div>

                            <div x-show="!isStandardBond(rel.bondType)">
                              <input type="text" class="no-multiline form-input text-xs" x-model="rel.bondType"
                                @input="$store.characters.scheduleAutoSave()"
                                placeholder="Define tu tipo de vínculo personalizado..." />
                            </div>
                          </div>
                        </div>

                        <!-- 3. Estado / Dinámica actual con chips rápidos -->
                        <div class="space-y-1.5">
                          <label class="form-label !mb-0 text-xs">Estado / Dinámica actual</label>
                          <input type="text" class="no-multiline form-input text-xs" x-model="rel.status"
                            @input="$store.characters.scheduleAutoSave()"
                            placeholder="Ej. Cercano, tenso, distanciado..." />
                          <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap pt-0.5">
                            <template x-for="st in statusPresets" :key="st">
                              <button type="button"
                                @click="rel.status = (rel.status === st ? '' : st); $store.characters.scheduleAutoSave()"
                                class="px-1.5 py-0.5 rounded text-[10px] border transition-colors cursor-pointer"
                                :style="rel.status === st
                                  ? \`background: color-mix(in srgb, \${getBondColor(rel.bondType)} 22%, transparent); border-color: \${getBondColor(rel.bondType)}; color: var(--wiki-text-main);\`
                                  : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.09); color: var(--wiki-text-muted);'"
                                x-text="st"></button>
                            </template>
                          </div>
                        </div>
                      </div>

                      <!-- Notas e historia compartida -->
                      <div class="space-y-1.5">
                        <label class="form-label !mb-0 text-xs">Notas e historia compartida</label>
                        <textarea class="form-textarea text-xs min-h-[60px]" rows="2" x-model="rel.description"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="Cómo se conocieron, qué los une o separa y qué papel cumple en su historia..."></textarea>
                      </div>
                    </div>
                  </article>
                </template>
              </div>

              <!-- Barra inferior siempre disponible para añadir rápidamente cualquier otra categoría -->
              <div x-show="getAllRelations().length > 0"
                class="pt-2 flex items-center justify-between gap-2 flex-wrap border-t"
                style="border-color: var(--wiki-border, rgba(255,255,255,0.07));">
                <span class="text-[11px] font-mono opacity-65" style="color: var(--wiki-text-muted);">
                  Añadir otro vínculo:
                </span>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <template x-for="qType in quickBondTypes" :key="'foot-' + qType">
                    <button type="button"
                      @click="addRelationWithType(qType)"
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer hover:brightness-115"
                      :style="\`background: color-mix(in srgb, \${getBondColor(qType)} 10%, transparent); border-color: color-mix(in srgb, \${getBondColor(qType)} 35%, transparent); color: \${getBondColor(qType)};\`">
                      <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                        :style="\`background: \${getBondColor(qType)};\`"></span>
                      <span x-text="qType === 'Interés Romántico' ? 'Romance' : qType"></span>
                    </button>
                  </template>
                  <button type="button"
                    @click="addRelationWithType('Personalizado')"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer hover:brightness-115"
                    style="background: rgba(255,255,255,0.04); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16)); color: var(--wiki-text-muted);">
                    <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                      style="background: var(--wiki-accent, #C8AA6E);"></span>
                    <span>Otro</span>
                  </button>
                </div>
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
