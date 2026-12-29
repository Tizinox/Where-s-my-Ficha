/**
 * @file src/ui/tabs/tabSocial.ts
 * Pestaña Social — Estilo B con personalidad: jerarquía editorial, color semántico real,
 * chips rápidos interactivos, etiquetas de idiomas y protagonismo en Relaciones y Facciones.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

function getSocialPresets() {
  return {
    lifestylePresets: [
      t('tabsCore.social.lifestylePresets.destitute'),
      t('tabsCore.social.lifestylePresets.modest'),
      t('tabsCore.social.lifestylePresets.nomadic'),
      t('tabsCore.social.lifestylePresets.wealthy'),
      t('tabsCore.social.lifestylePresets.aristocratic'),
      t('tabsCore.social.lifestylePresets.clandestine'),
    ],
    commPresets: [
      t('tabsCore.social.commPresets.direct'),
      t('tabsCore.social.commPresets.diplomatic'),
      t('tabsCore.social.commPresets.ironic'),
      t('tabsCore.social.commPresets.reserved'),
      t('tabsCore.social.commPresets.charismatic'),
      t('tabsCore.social.commPresets.intimidating'),
      t('tabsCore.social.commPresets.eloquent'),
      t('tabsCore.social.commPresets.blunt'),
    ],
    langSuggestions: [
      t('tabsCore.social.langSuggestions.common'),
      t('tabsCore.social.langSuggestions.ancient'),
      t('tabsCore.social.langSuggestions.sign'),
      t('tabsCore.social.langSuggestions.cant'),
    ],
    statusPresets: [
      t('tabsCore.social.statusPresets.close'),
      t('tabsCore.social.statusPresets.loyal'),
      t('tabsCore.social.statusPresets.tense'),
      t('tabsCore.social.statusPresets.estranged'),
      t('tabsCore.social.statusPresets.secret'),
      t('tabsCore.social.statusPresets.deceased'),
    ],
    bondCatalog: [
      { value: 'Aliado', label: t('tabsCore.social.bonds.ally.label'), short: t('tabsCore.social.bonds.ally.short'), desc: t('tabsCore.social.bonds.ally.desc'), color: '#10b981', icon: 'shield' },
      { value: 'Rival', label: t('tabsCore.social.bonds.rival.label'), short: t('tabsCore.social.bonds.rival.short'), desc: t('tabsCore.social.bonds.rival.desc'), color: '#f97316', icon: 'flame' },
      { value: 'Enemigo', label: t('tabsCore.social.bonds.enemy.label'), short: t('tabsCore.social.bonds.enemy.short'), desc: t('tabsCore.social.bonds.enemy.desc'), color: '#f43f5e', icon: 'swords' },
      { value: 'Familia', label: t('tabsCore.social.bonds.family.label'), short: t('tabsCore.social.bonds.family.short'), desc: t('tabsCore.social.bonds.family.desc'), color: '#38bdf8', icon: 'users' },
      { value: 'Interés Romántico', label: t('tabsCore.social.bonds.romance.label'), short: t('tabsCore.social.bonds.romance.short'), desc: t('tabsCore.social.bonds.romance.desc'), color: '#ec4899', icon: 'heart' },
      { value: 'Mentor', label: t('tabsCore.social.bonds.mentor.label'), short: t('tabsCore.social.bonds.mentor.short'), desc: t('tabsCore.social.bonds.mentor.desc'), color: '#eab308', icon: 'compass' },
      { value: 'Protegido / Dependiente', label: t('tabsCore.social.bonds.ward.label'), short: t('tabsCore.social.bonds.ward.short'), desc: t('tabsCore.social.bonds.ward.desc'), color: '#14b8a6', icon: 'shield-check' },
      { value: 'Sirviente / Subordinado', label: t('tabsCore.social.bonds.subordinate.label'), short: t('tabsCore.social.bonds.subordinate.short'), desc: t('tabsCore.social.bonds.subordinate.desc'), color: '#818cf8', icon: 'user-check' },
      { value: 'Neutral', label: t('tabsCore.social.bonds.neutral.label'), short: t('tabsCore.social.bonds.neutral.short'), desc: t('tabsCore.social.bonds.neutral.desc'), color: '#94a3b8', icon: 'user' },
      { value: 'Personalizado', label: t('tabsCore.social.bonds.custom.label'), short: t('tabsCore.social.bonds.custom.short'), desc: t('tabsCore.social.bonds.custom.desc'), color: 'var(--wiki-accent, #C8AA6E)', icon: 'pen-line' },
    ],
  };
}

export function renderTabSocial(): string {
  const presets = getSocialPresets();

  return `<!-- =========================================================
           PESTAÑA 4: SOCIAL (ESTILO B CON PERSONALIDAD)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'social'" class="space-y-5" data-tab-section="social"
            x-data="{
              newLangText: '',
              addRelMenuOpen: false,
              relFilter: 'all',
              collapsedRels: {},
              lifestylePresets: ${escapeHtmlAttr(JSON.stringify(presets.lifestylePresets))},
              commPresets: ${escapeHtmlAttr(JSON.stringify(presets.commPresets))},
              langSuggestions: ${escapeHtmlAttr(JSON.stringify(presets.langSuggestions))},
              statusPresets: ${escapeHtmlAttr(JSON.stringify(presets.statusPresets))},
              bondCatalog: ${escapeHtmlAttr(JSON.stringify(presets.bondCatalog))},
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
              getBondLabel(bondType) {
                const match = this.bondCatalog.find(item => item.value === bondType);
                if (match) return match.label;
                return (bondType || '').trim() || $store.i18n.t('tabsCore.social.bonds.custom.label');
              },
              getBondShortLabel(bondType) {
                const match = this.bondCatalog.find(item => item.value === bondType);
                if (match) return match.short;
                return (bondType || '').trim() || $store.i18n.t('tabsCore.social.bonds.custom.short');
              },
              getBondMeta(bondType) {
                const match = this.bondCatalog.find(item => item.value === bondType);
                if (match) return match;
                return { value: bondType || '', label: (bondType || '').trim() || $store.i18n.t('tabsCore.social.bonds.custom.label'), color: this.getBondColor(bondType), icon: 'pen-line' };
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
                  const label = key === '__custom__' ? $store.i18n.t('tabsCore.social.bonds.custom.label') : this.getBondLabel(r.bondType);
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
                      ${t('tabsCore.social.publicIdentityTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.social.publicIdentitySubtitle')}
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
                    <i data-lucide="flag" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.social.faction')}
                  </label>
                  <input type="text" class="form-input text-xs" x-model="$store.characters.active.social.faction"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.social.factionPlaceholder'))}" />
                </div>

                <div class="space-y-1.5">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="award" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.social.reputation')}
                  </label>
                  <input type="text" class="form-input text-xs" x-model="$store.characters.active.social.reputation"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.social.reputationPlaceholder'))}" />
                </div>

                <div class="space-y-1.5">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="map-pin" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.social.originResidence')}
                  </label>
                  <input type="text" class="form-input text-xs"
                    x-model="$store.characters.active.social.originResidencia"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.social.originResidencePlaceholder'))}" />
                </div>
              </div>

              <!-- Estilo de vida con chips rápidos clickeables -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="coins" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.social.lifestyle')}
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
                  placeholder="${escapeHtmlAttr(t('tabsCore.social.lifestylePlaceholder'))}" />
              </div>

              <!-- Máscara social destacada editorialmente -->
              <div class="pl-3.5 border-l-2 space-y-1.5" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent);">
                <label class="form-label flex items-center gap-1.5">
                  <i data-lucide="venetian-mask" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.social.socialMask')}
                </label>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.social.socialMask"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('tabsCore.social.socialMaskPlaceholder'))}"></textarea>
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
                      ${t('tabsCore.social.relationsTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.social.relationsSubtitlePrefix')}<span class="font-mono font-semibold" style="color: var(--wiki-text-main);">@</span>${t('tabsCore.social.relationsSubtitleSuffix')}
                    </p>
                  </div>
                </div>

                <!-- Botón Añadir relación con selector desplegable de categoría -->
                <div class="flex items-center gap-2 shrink-0">
                  <span x-show="getAllRelations().length > 0"
                    class="text-[11px] font-mono px-2.5 py-0.5 rounded-full"
                    style="background: rgba(255,255,255,0.05); color: var(--wiki-text-muted);"
                    x-text="$store.i18n.t('tabsCore.social.relationsCount', { count: getAllRelations().length })"></span>

                  <div class="relative custom-dropdown-wrapper" :class="{ 'is-open z-[99999]': addRelMenuOpen }"
                    @click.outside="addRelMenuOpen = false">
                    <button type="button"
                      data-add-relation-trigger="true"
                      class="souls-btn souls-btn-primary !py-1.5 !px-3 text-xs"
                      @click="addRelMenuOpen = !addRelMenuOpen; if (addRelMenuOpen) $nextTick(() => window.lucide?.createIcons?.())">
                      <i data-lucide="user-plus" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCore.social.addRelation')}</span>
                      <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform duration-150"
                        :class="addRelMenuOpen ? 'rotate-180' : 'opacity-80'"></i>
                    </button>

                    <div x-show="addRelMenuOpen" x-cloak x-transition.origin.top.duration.150ms
                      data-add-relation-menu="true"
                      class="custom-dropdown-menu !left-auto right-0 w-72 p-1.5 space-y-0.5">
                      <div class="px-2 py-1 text-[10px] font-mono uppercase tracking-wider opacity-60"
                        style="color: var(--wiki-text-muted);">
                        ${t('tabsCore.social.chooseBondType')}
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
                  ${t('tabsCore.social.emptyRelationsHint')}
                </p>
                <div class="flex items-center justify-center gap-2 flex-wrap">
                  <template x-for="qType in quickBondTypes" :key="qType">
                    <button type="button"
                      @click="addRelationWithType(qType)"
                      class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                      :style="\`background: color-mix(in srgb, \${getBondColor(qType)} 12%, transparent); border-color: color-mix(in srgb, \${getBondColor(qType)} 42%, transparent); color: \${getBondColor(qType)};\`">
                      <span class="w-2 h-2 rounded-full" data-protect-circle data-protect-radius
                        :style="\`background: \${getBondColor(qType)};\`"></span>
                      <span x-text="getBondShortLabel(qType)"></span>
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
                  <span>${t('tabsCore.social.filterAll')}</span>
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
                  <span>${t('tabsCore.social.emptyFilteredRelations')}</span>
                  <button type="button" @click="relFilter = 'all'"
                    class="underline font-semibold cursor-pointer" style="color: var(--wiki-accent, #C8AA6E);">
                    ${t('tabsCore.social.showAllRelations')}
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
                          :title="linkedChar ? $store.i18n.t('tabsCore.social.openSheetOf', { name: linkedChar.basics?.name || rel.name }) : ''">
                          <template x-if="linkedChar && getLinkedCharAvatar(linkedChar)">
                            <img :src="getLinkedCharAvatar(linkedChar)" :alt="rel.name || $store.i18n.t('tabsCore.social.characterAlt')"
                              class="w-full h-full object-cover object-top" />
                          </template>
                          <template x-if="!linkedChar || !getLinkedCharAvatar(linkedChar)">
                            <span class="text-sm font-bold" x-text="getInitial(rel.name, index)"></span>
                          </template>
                        </div>

                        <div class="min-w-0 flex-1">
                          <div class="flex items-center gap-2 flex-wrap">
                            <span class="text-sm font-bold truncate" style="color: var(--wiki-text-main, #f1f5f9);"
                              x-text="(linkedChar?.basics?.name || rel.name || '').trim() || $store.i18n.t('tabsCore.social.bondFallbackName', { index: index + 1 })"></span>

                            <!-- Insignia semántica del tipo de vínculo -->
                            <span class="inline-flex items-center gap-1.5 text-[10.5px] font-mono font-semibold px-2 py-0.5 rounded border shrink-0"
                              :style="\`background: color-mix(in srgb, \${getBondColor(rel.bondType)} 14%, transparent); border-color: color-mix(in srgb, \${getBondColor(rel.bondType)} 40%, transparent); color: \${getBondColor(rel.bondType)};\`">
                              <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                                :style="\`background: \${getBondColor(rel.bondType)};\`"></span>
                              <span x-text="getBondLabel(rel.bondType)"></span>
                            </span>

                            <!-- Pill clicable para saltar directo a la ficha vinculada -->
                            <button type="button"
                              x-show="linkedChar"
                              data-linked-char-jump="true"
                              @click.stop="openLinkedCharacter(linkedChar.id)"
                              class="inline-flex items-center gap-1 text-[10.5px] font-mono font-medium px-2 py-0.5 rounded border transition-colors cursor-pointer hover:brightness-115 shrink-0"
                              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 42%, transparent); color: var(--wiki-accent, #C8AA6E);"
                              title="${escapeHtmlAttr(t('tabsCore.social.openSheetTitle'))}">
                              <i data-lucide="external-link" class="w-3 h-3"></i>
                              <span>${t('tabsCore.social.openSheet')}</span>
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
                          title="${escapeHtmlAttr(t('tabsCore.social.moveBondUpTitle'))}">
                          <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button"
                          x-show="relFilter === 'all' && getAllRelations().length > 1"
                          @click="$store.characters.moveRelation(index, index + 1)"
                          :disabled="index === getAllRelations().length - 1"
                          class="p-1.5 rounded hover:bg-white/10 disabled:opacity-20 transition-colors cursor-pointer"
                          style="color: var(--wiki-text-muted);"
                          title="${escapeHtmlAttr(t('tabsCore.social.moveBondDownTitle'))}">
                          <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button"
                          @click="toggleRelCollapsed(rel.id)"
                          class="p-1.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
                          style="color: var(--wiki-text-muted);"
                          :title="isRelCollapsed(rel.id) ? $store.i18n.t('tabsCore.social.expandBondTitle') : $store.i18n.t('tabsCore.social.collapseBondTitle')">
                          <i data-lucide="chevron-down" class="w-3.5 h-3.5 transition-transform duration-150"
                            :class="isRelCollapsed(rel.id) ? '-rotate-90' : ''"></i>
                        </button>
                        <button type="button"
                          @click="$store.characters.removeRelation(rel.id)"
                          class="p-1.5 rounded hover:bg-rose-500/15 text-ink-slate hover:text-rose-400 transition-colors cursor-pointer"
                          title="${escapeHtmlAttr(t('tabsCore.social.removeRelationTitle'))}">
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
                            <label class="form-label !mb-0 text-xs">${t('tabsCore.social.relNameLabel')}</label>
                            <template x-if="rel.linkedCharId">
                              <button type="button"
                                data-unlink-char-btn="true"
                                @click="$store.characters.unlinkRelationCharacter(rel.id)"
                                class="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded border hover:border-rose-400/50 hover:text-rose-300 transition-colors cursor-pointer"
                                style="background: rgba(255,255,255,0.04); border-color: var(--wiki-border); color: var(--wiki-text-muted);"
                                title="${escapeHtmlAttr(t('tabsCore.social.unlinkCharTitle'))}">
                                <i data-lucide="link" class="w-2.5 h-2.5"></i>
                                <span x-text="linkedChar ? $store.i18n.t('tabsCore.social.linkedBadge') : $store.i18n.t('tabsCore.social.deletedSheetBadge')"></span>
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
                                placeholder="${escapeHtmlAttr(t('tabsCore.social.relNamePlaceholder'))}" />

                              <button type="button"
                                data-mention-trigger="true"
                                @click.stop="mentionOpen = !mentionOpen; mentionIdx = 0; $nextTick(() => window.lucide?.createIcons?.())"
                                class="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded flex items-center justify-center text-xs font-mono font-bold transition-colors cursor-pointer"
                                :style="mentionOpen || linkedChar
                                  ? 'color: var(--wiki-accent, #C8AA6E); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 15%, transparent);'
                                  : 'color: var(--wiki-text-muted); opacity: 0.7;'"
                                title="${escapeHtmlAttr(t('tabsCore.social.mentionTriggerTitle'))}">@</button>
                            </div>

                            <!-- Menú flotante estilo Discord de fichas disponibles -->
                            <div x-show="mentionOpen" x-cloak x-transition.origin.top.duration.120ms
                              data-mention-menu="true"
                              class="custom-dropdown-menu p-1.5 space-y-0.5">
                              <div class="px-2 py-1 text-[10px] font-mono uppercase tracking-wider opacity-65 flex items-center justify-between"
                                style="color: var(--wiki-text-muted);">
                                <span>${t('tabsCore.social.mentionMenuHeader')}</span>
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
                                      <div class="text-xs font-semibold truncate" x-text="cand.basics?.name || cand.name || $store.i18n.t('tabsCore.social.unnamedSheet')"></div>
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
                                  ${t('tabsCore.social.noMatchingSheets')}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <!-- 2. Tipo de vínculo (selector semántico personalizado sin bugs de select nativo) -->
                        <div class="space-y-1.5">
                          <label class="form-label !mb-0 text-xs">${t('tabsCore.social.bondTypeLabel')}</label>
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
                                    x-text="isStandardBond(rel.bondType) ? getBondLabel(rel.bondType) : ((rel.bondType || '').trim() ? $store.i18n.t('tabsCore.social.customBondPrefix', { value: rel.bondType }) : $store.i18n.t('tabsCore.social.customBondEllipsis'))"></span>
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
                                placeholder="${escapeHtmlAttr(t('tabsCore.social.customBondPlaceholder'))}" />
                            </div>
                          </div>
                        </div>

                        <!-- 3. Estado / Dinámica actual con chips rápidos -->
                        <div class="space-y-1.5">
                          <label class="form-label !mb-0 text-xs">${t('tabsCore.social.relStatusLabel')}</label>
                          <input type="text" class="no-multiline form-input text-xs" x-model="rel.status"
                            @input="$store.characters.scheduleAutoSave()"
                            placeholder="${escapeHtmlAttr(t('tabsCore.social.relStatusPlaceholder'))}" />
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
                        <label class="form-label !mb-0 text-xs">${t('tabsCore.social.relNotesLabel')}</label>
                        <textarea class="form-textarea text-xs min-h-[60px]" rows="2" x-model="rel.description"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="${escapeHtmlAttr(t('tabsCore.social.relNotesPlaceholder'))}"></textarea>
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
                  ${t('tabsCore.social.addAnotherBond')}
                </span>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <template x-for="qType in quickBondTypes" :key="'foot-' + qType">
                    <button type="button"
                      @click="addRelationWithType(qType)"
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer hover:brightness-115"
                      :style="\`background: color-mix(in srgb, \${getBondColor(qType)} 10%, transparent); border-color: color-mix(in srgb, \${getBondColor(qType)} 35%, transparent); color: \${getBondColor(qType)};\`">
                      <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                        :style="\`background: \${getBondColor(qType)};\`"></span>
                      <span x-text="getBondShortLabel(qType)"></span>
                    </button>
                  </template>
                  <button type="button"
                    @click="addRelationWithType('Personalizado')"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer hover:brightness-115"
                    style="background: rgba(255,255,255,0.04); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16)); color: var(--wiki-text-muted);">
                    <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                      style="background: var(--wiki-accent, #C8AA6E);"></span>
                    <span>${t('tabsCore.social.otherBond')}</span>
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
                      ${t('tabsCore.social.commTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.social.commSubtitle')}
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
                    <i data-lucide="message-circle" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.social.commStyle')}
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
                  placeholder="${escapeHtmlAttr(t('tabsCore.social.commStylePlaceholder'))}"></textarea>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                <!-- Idiomas como etiquetas interactivas -->
                <div class="space-y-2">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="languages" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.social.languages')}
                  </label>
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <template x-for="lang in getLanguages()" :key="lang">
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium"
                        style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 40%, transparent); color: var(--wiki-text-main, #f1f5f9);">
                        <span x-text="lang"></span>
                        <button type="button" @click="removeLanguage(lang)"
                          class="opacity-55 hover:opacity-100 hover:text-rose-400 cursor-pointer leading-none"
                          title="${escapeHtmlAttr(t('tabsCore.social.removeLanguageTitle'))}">×</button>
                      </span>
                    </template>

                    <div class="inline-flex items-center gap-1 rounded-lg border border-dashed px-2.5 py-1"
                      style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.2));">
                      <input type="text" x-model="newLangText"
                        @keydown.enter.prevent="if (addLanguage(newLangText)) newLangText = '';"
                        placeholder="${escapeHtmlAttr(t('tabsCore.social.addLanguagePlaceholder'))}"
                        class="no-multiline bg-transparent border-none text-xs w-36 focus:outline-none placeholder-white/35"
                        style="color: var(--wiki-text-main, #f1f5f9);" />
                      <button type="button"
                        @click="if (addLanguage(newLangText)) newLangText = '';"
                        class="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
                        style="color: var(--wiki-accent, #C8AA6E);">+</button>
                    </div>
                  </div>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap pt-0.5">
                    <span class="text-[10px] font-mono opacity-55 mr-0.5" style="color: var(--wiki-text-muted);">${t('tabsCore.social.quickLanguagesLabel')}</span>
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
                    <i data-lucide="megaphone" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.social.rumors')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.social.rumorsPublicView"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.social.rumorsPlaceholder'))}"></textarea>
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
                      ${t('tabsCore.social.factionsTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.social.factionsSubtitle')}
                    </p>
                  </div>
                </div>

                <button type="button" class="souls-btn !py-1.5 !px-3 text-xs shrink-0"
                  @click="$store.characters.addFactionRelation(); $nextTick(() => window.lucide?.createIcons?.())">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                  <span>${t('tabsCore.social.addFaction')}</span>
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
                        placeholder="${escapeHtmlAttr(t('tabsCore.social.factionNamePlaceholder'))}" />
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
                        <option value="Venerado">${t('tabsCore.social.factionAffinities.revered')}</option>
                        <option value="Respetado">${t('tabsCore.social.factionAffinities.respected')}</option>
                        <option value="Neutral">${t('tabsCore.social.factionAffinities.neutral')}</option>
                        <option value="Desconfiado">${t('tabsCore.social.factionAffinities.distrusted')}</option>
                        <option value="Hostil">${t('tabsCore.social.factionAffinities.hostile')}</option>
                        <option value="Buscado / Proscrito">${t('tabsCore.social.factionAffinities.wanted')}</option>
                        <option value="Personalizado">${t('tabsCore.social.factionAffinities.custom')}</option>
                      </select>
                      <button type="button" class="text-ink-slate hover:text-rose-400 p-1 opacity-55 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                        @click="$store.characters.removeFactionRelation(fac.id)" title="${escapeHtmlAttr(t('tabsCore.social.removeFactionTitle'))}">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                    <div class="pl-5"
                      x-show="!['Venerado', 'Respetado', 'Neutral', 'Desconfiado', 'Hostil', 'Buscado / Proscrito'].includes(fac.affinity)">
                      <input type="text" class="form-input text-xs" x-model="fac.affinity"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="${escapeHtmlAttr(t('tabsCore.social.customFactionPlaceholder'))}" />
                    </div>
                  </div>
                </template>
              </div>
              <p x-show="!$store.characters.active?.social.factions || $store.characters.active?.social.factions.length === 0"
                class="text-xs italic m-0 py-1 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);">
                ${t('tabsCore.social.emptyFactionsHint')}
              </p>

              <!-- Red de Contactos e Influencia -->
              <div class="pt-4 border-t space-y-1.5" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                <label class="form-label flex items-center gap-1.5">
                  <i data-lucide="network" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.social.networkInfluence')}
                </label>
                <textarea class="form-textarea text-xs min-h-[76px]" rows="3"
                  x-model="$store.characters.active.social.networkInfluence"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('tabsCore.social.networkInfluencePlaceholder'))}"></textarea>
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
                      ${t('tabsCore.social.tensionsTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.social.tensionsSubtitle')}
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
                    <i data-lucide="scale" class="w-3.5 h-3.5"></i> ${t('tabsCore.social.debtsFavors')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.social.debtsFavors"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.social.debtsFavorsPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-500/50">
                  <label class="form-label flex items-center gap-1.5 text-rose-400">
                    <i data-lucide="swords" class="w-3.5 h-3.5"></i> ${t('tabsCore.social.rivalsEnemies')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.social.rivalsEnemies"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.social.rivalsEnemiesPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-emerald-400/50">
                  <label class="form-label flex items-center gap-1.5 text-emerald-400">
                    <i data-lucide="shield-check" class="w-3.5 h-3.5"></i> ${t('tabsCore.social.dependents')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.social.dependents"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.social.dependentsPlaceholder'))}"></textarea>
                </div>
              </div>
            </section>

          </div>
`;
}
