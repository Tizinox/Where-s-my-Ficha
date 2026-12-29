/**
 * @file src/ui/tabs/tabSkills.ts
 * Pestaña Habilidades — Rework armónico Estilo B: 2 columnas simétricas con Armas,
 * acento semántico por tipo, dropzone clicable limpia y parámetros compactos integrados al tema.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

export function renderTabSkills(): string {
  return `<!-- =========================================================
           PESTAÑA 7: HABILIDADES (REWORK ARMÓNICO ESTILO B)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'skills'" class="space-y-6" data-tab-section="skills" x-data="{
              searchQuery: '',
              typeFilter: 'all',
              tagFilter: null,
              collapsedMap: {},
              confirmDeleteId: null,
              highlightedSkillId: null,
              _highlightTimer: null,
              _focusListener: null,
              draggedId: null,
              dragOverId: null,
              isDraggingSkillImg: null,

              init() {
                this.loadCollapsedState();
                this.$watch('$store.characters.activeId', () => {
                  this.loadCollapsedState();
                });
                this._focusListener = (e) => {
                  const id = e?.detail?.id;
                  if (id) this.focusSkillCard(id);
                };
                window.addEventListener('wimsf-focus-skill', this._focusListener);
                this.$watch('$store.app.currentTab', (tab) => {
                  if (tab === 'skills') {
                    const pending = Alpine.store('app')?.pendingFocusSkillId;
                    if (pending) this.focusSkillCard(pending);
                  }
                });
                const initialPending = Alpine.store('app')?.pendingFocusSkillId;
                if (Alpine.store('app')?.currentTab === 'skills' && initialPending) {
                  this.focusSkillCard(initialPending);
                }
              },

              destroy() {
                if (this._focusListener) {
                  window.removeEventListener('wimsf-focus-skill', this._focusListener);
                  this._focusListener = null;
                }
                if (this._highlightTimer) {
                  clearTimeout(this._highlightTimer);
                  this._highlightTimer = null;
                }
              },

              getSkillTypeAccent(type) {
                if (type === 'passive') return '#10b981';
                if (type === 'ultimate') return '#f43f5e';
                if (type === 'reaction') return '#38bdf8';
                if (type === 'transformation') return '#a855f7';
                return 'var(--wiki-accent, #C8AA6E)';
              },

              focusSkillCard(skillId) {
                if (!skillId) return;
                const appStore = Alpine.store('app');
                if (appStore && appStore.pendingFocusSkillId === skillId) {
                  appStore.pendingFocusSkillId = null;
                }
                const list = Alpine.store('characters')?.active?.skills || [];
                if (!list.some(s => s.id === skillId)) return;
                if (!this.filteredSkills.some(s => s.id === skillId)) {
                  this.searchQuery = '';
                  this.typeFilter = 'all';
                  this.tagFilter = null;
                }
                this.collapsedMap = { ...this.collapsedMap, [skillId]: false };
                this.saveCollapsedState();
                this.highlightedSkillId = skillId;
                if (this._highlightTimer) clearTimeout(this._highlightTimer);
                this._highlightTimer = setTimeout(() => {
                  if (this.highlightedSkillId === skillId) this.highlightedSkillId = null;
                }, 1400);
                this.$nextTick(() => {
                  setTimeout(() => {
                    if (typeof document === 'undefined') return;
                    const el = document.getElementById('skill-card-' + skillId);
                    if (el && typeof el.scrollIntoView === 'function') {
                      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  }, 60);
                });
              },

              getLinkedWeapons(skillId) {
                if (!skillId) return [];
                return (Alpine.store('characters')?.active?.weapons || []).filter(w => w.linkedSkillId === skillId);
              },

              countSkillsByType(type) {
                return (Alpine.store('characters')?.active?.skills ?? []).filter(s => (s.type || 'active') === type).length;
              },

              loadCollapsedState() {
                const charId = Alpine.store('characters')?.activeId;
                if (!charId) return;
                try {
                  const raw = localStorage.getItem('superficha_skills_collapsed_' + charId);
                  this.collapsedMap = raw ? JSON.parse(raw) : {};
                } catch (e) {
                  this.collapsedMap = {};
                }
              },

              saveCollapsedState() {
                const charId = Alpine.store('characters')?.activeId;
                if (!charId) return;
                try {
                  localStorage.setItem('superficha_skills_collapsed_' + charId, JSON.stringify(this.collapsedMap));
                } catch (e) {}
              },

              isDraggingCard: false,

              isSkillCollapsed(skill) {
                if (!skill || !skill.id) return false;
                return Boolean(this.collapsedMap[skill.id]);
              },

              toggleSkill(skillId) {
                if (this.isDraggingCard) return;
                if (!skillId) return;
                const next = !Boolean(this.collapsedMap[skillId]);
                this.collapsedMap = { ...this.collapsedMap, [skillId]: next };
                this.saveCollapsedState();
              },

              expandAll() {
                const skills = Alpine.store('characters')?.active?.skills || [];
                const map = {};
                skills.forEach(s => { map[s.id] = false; });
                this.collapsedMap = map;
                this.saveCollapsedState();
                Alpine.store('app')?.toast(Alpine.store('i18n')?.t('tabsCombat.skills.allExpandedToast') || '', 'info', 1500);
              },

              collapseAll() {
                const skills = Alpine.store('characters')?.active?.skills || [];
                const map = {};
                skills.forEach(s => { map[s.id] = true; });
                this.collapsedMap = map;
                this.saveCollapsedState();
                Alpine.store('app')?.toast(Alpine.store('i18n')?.t('tabsCombat.skills.allCollapsedToast') || '', 'info', 1500);
              },

              onAddSkill(type) {
                const newId = Alpine.store('characters').addSkill(type);
                if (newId) {
                  this.collapsedMap[newId] = false;
                  this.saveCollapsedState();
                }
              },

              onDuplicateSkill(skillId) {
                const newId = Alpine.store('characters').duplicateSkill(skillId);
                if (newId) {
                  this.collapsedMap[newId] = false;
                  this.saveCollapsedState();
                }
              },

              getSkillRealIndex(skillId) {
                const list = Alpine.store('characters')?.active?.skills || [];
                return list.findIndex(s => s.id === skillId);
              },

              startSkillPointerDrag(e, skill) {
                if (!e || e.target?.closest?.('button, input, textarea, select, a, .skill-thumb-mini')) return;
                const engine = window.SmoothDrag;
                if (!engine || !skill) return;

                const cardEl = e.currentTarget?.closest?.('.skill-card') || null;
                const listContainer = cardEl?.parentElement || null;
                let prevIdx = null;
                let prevPos = null;

                engine.beginPointerDrag({
                  event: e,
                  threshold: 7,
                  sourceEl: cardEl,
                  ghost: {
                    label: (skill.title || '').trim() || Alpine.store('i18n')?.t('tabsCombat.skills.unnamed'),
                    badge: Alpine.store('i18n')?.t('tabsCombat.skills.dragBadge'),
                  },
                  onStart: () => {
                    this.draggedId = skill.id;
                    this.isDraggingCard = true;
                  },
                  onMove: ({ clientX, clientY }) => {
                    if (!listContainer) return { indicator: null, result: null };
                    const cards = Array.from(listContainer.querySelectorAll(':scope > .skill-card[data-skill-id]'));
                    const draggedIdx = cards.findIndex(c => c.getAttribute('data-skill-id') === String(skill.id));
                    const match = engine.resolveLinearDrop(cards, clientX, clientY, {
                      axis: 'vertical',
                      hysteresisPx: 10,
                      prevIndex: prevIdx,
                      prevPos,
                      draggedIndex: draggedIdx >= 0 ? draggedIdx : null,
                      gapOffset: 8,
                    });
                    if (!match) return { indicator: null, result: null };
                    prevIdx = match.index;
                    prevPos = match.pos;
                    return {
                      indicator: {
                        mode: 'horizontal',
                        x: match.lineX,
                        y: match.lineY,
                        width: match.lineWidth,
                        height: 3,
                      },
                      result: { targetId: match.el.getAttribute('data-skill-id'), pos: match.pos },
                    };
                  },
                  onDrop: (res) => {
                    if (res?.targetId && res.targetId !== String(skill.id)) {
                      engine.runWithFlip(
                        listContainer,
                        ':scope > .skill-card[data-skill-id]',
                        () => {
                          const charStore = Alpine.store('characters');
                          const list = charStore?.active?.skills;
                          if (Array.isArray(list)) {
                            const fromIdx = list.findIndex(s => String(s.id) === String(skill.id));
                            let toIdx = list.findIndex(s => String(s.id) === String(res.targetId));
                            if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
                              if (typeof charStore.pushUndoSnapshot === 'function') charStore.pushUndoSnapshot(Alpine.store('i18n')?.t('tabsCombat.skills.reorderUndo'));
                              const [moved] = list.splice(fromIdx, 1);
                              toIdx = list.findIndex(s => String(s.id) === String(res.targetId));
                              const insertAt = res.pos === 'after' ? toIdx + 1 : toIdx;
                              list.splice(insertAt, 0, moved);
                              charStore.scheduleAutoSave?.();
                            }
                          }
                        },
                        'data-skill-id',
                        240
                      );
                    }
                    this.onDragEnd();
                  },
                  onCancel: () => {
                    this.onDragEnd();
                  },
                });
              },

              onDragStart(e, skillId) {
                this.draggedId = skillId;
                this.isDraggingCard = true;
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(skillId));
                const card = e.currentTarget.closest('.skill-card');
                if (card && e.dataTransfer.setDragImage) {
                  const rect = card.getBoundingClientRect();
                  e.dataTransfer.setDragImage(card, e.clientX - rect.left, e.clientY - rect.top);
                }
              },

              onDragOver(e, skillId) {
                if (!this.draggedId) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                this.dragOverId = skillId;
              },

              onDrop(e, targetId) {
                if (!this.draggedId) return;
                e.preventDefault();
                if (this.draggedId !== targetId) {
                  Alpine.store('characters').reorderSkillsById(this.draggedId, targetId);
                }
                this.draggedId = null;
                this.dragOverId = null;
              },

              onDragEnd() {
                this.draggedId = null;
                this.dragOverId = null;
                setTimeout(() => {
                  this.isDraggingCard = false;
                }, 100);
              },

              addTag(skill, event) {
                const val = event.target.value?.trim();
                if (!val) return;
                if (!Array.isArray(skill.tags)) skill.tags = [];
                const parts = val.split(',').map(p => p.trim().replace(/^#+/, '')).filter(Boolean);
                parts.forEach(p => {
                  if (!skill.tags.includes(p)) {
                    skill.tags.push(p);
                  }
                });
                event.target.value = '';
                Alpine.store('characters').scheduleAutoSave();
              },

              removeTag(skill, tagIndex) {
                if (!Array.isArray(skill.tags)) return;
                skill.tags.splice(tagIndex, 1);
                Alpine.store('characters').scheduleAutoSave();
              },

              get allTags() {
                const set = new Set();
                const list = Alpine.store('characters')?.active?.skills ?? [];
                list.forEach(s => {
                  if (Array.isArray(s.tags)) {
                    s.tags.forEach(t => { if (t && String(t).trim()) set.add(String(t).trim()); });
                  }
                });
                return Array.from(set);
              },

              get filteredSkills() {
                let list = Alpine.store('characters')?.active?.skills ?? [];
                if (this.typeFilter !== 'all') {
                  list = list.filter(s => s.type === this.typeFilter);
                }
                if (this.tagFilter) {
                  list = list.filter(s => Array.isArray(s.tags) && s.tags.includes(this.tagFilter));
                }
                if (this.searchQuery.trim()) {
                  const q = this.searchQuery.trim().toLowerCase();
                  list = list.filter(s =>
                    (s.title || '').toLowerCase().includes(q) ||
                    (s.summary || '').toLowerCase().includes(q) ||
                    (s.effect || '').toLowerCase().includes(q) ||
                    (s.tier || '').toLowerCase().includes(q) ||
                    (s.elementType || '').toLowerCase().includes(q) ||
                    (s.range || '').toLowerCase().includes(q) ||
                    (s.condicion || '').toLowerCase().includes(q) ||
                    (Array.isArray(s.tags) && s.tags.some(t => String(t).toLowerCase().includes(q)))
                  );
                }
                return list;
              }
            }">

            <!-- Toolbar Superior Editorial -->
            <div class="flex items-start sm:items-center justify-between flex-wrap gap-3">
              <div class="flex items-start gap-3 min-w-0">
                <i data-lucide="zap" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                <div class="min-w-0">
                  <h3 class="text-base sm:text-lg font-bold tracking-tight m-0 leading-snug"
                    style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                    ${t('tabsCombat.skills.title')}
                  </h3>
                  <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                    ${t('tabsCombat.skills.subtitle')}
                  </p>
                </div>
              </div>

              <!-- Botones de Acción Global -->
              <div class="flex items-center flex-wrap gap-2">
                <div x-show="($store.characters.active?.skills?.length ?? 0) > 0"
                  class="flex items-center gap-1 no-print">
                  <button type="button"
                    class="wiki-flat-btn !py-1 !px-2 text-xs font-mono"
                    @click="expandAll()" title="${escapeHtmlAttr(t('tabsCombat.skills.expandAllTitle'))}">
                    <i data-lucide="chevrons-down-up" class="w-3.5 h-3.5"></i>
                    <span class="hidden sm:inline">${t('tabsCombat.skills.expandAll')}</span>
                  </button>
                  <button type="button"
                    class="wiki-flat-btn !py-1 !px-2 text-xs font-mono"
                    @click="collapseAll()" title="${escapeHtmlAttr(t('tabsCombat.skills.collapseAllTitle'))}">
                    <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
                    <span class="hidden sm:inline">${t('tabsCombat.skills.collapseAll')}</span>
                  </button>
                </div>

                <!-- Añadir Pasiva / Activa -->
                <button type="button" class="souls-btn !py-1.5 !px-3 text-xs gap-1.5 no-print" @click="onAddSkill('passive')">
                  <i data-lucide="shield" class="w-3.5 h-3.5 text-emerald-400"></i>
                  <span>${t('tabsCombat.skills.addPassive')}</span>
                </button>
                <button type="button" class="souls-btn souls-btn-primary !py-1.5 !px-3 text-xs gap-1.5 no-print" @click="onAddSkill('active')">
                  <i data-lucide="zap" class="w-3.5 h-3.5"></i>
                  <span>${t('tabsCombat.skills.addActive')}</span>
                </button>
              </div>
            </div>

            <!-- Barra de Búsqueda y Filtros por Tipo / Tags -->
            <div x-show="($store.characters.active?.skills?.length ?? 0) > 0"
              class="form-card !p-3.5 space-y-2.5 no-print">
              <div class="flex items-center flex-wrap gap-2.5">
                <div class="relative flex-1 min-w-[200px]">
                  <i data-lucide="search"
                    class="w-3.5 h-3.5 opacity-60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style="color: var(--wiki-text-muted);"></i>
                  <input type="text" x-model="searchQuery"
                    placeholder="${escapeHtmlAttr(t('tabsCombat.skills.searchPlaceholder'))}"
                    style="padding-left: 2.25rem !important; padding-right: 2rem !important;"
                    class="no-multiline form-input text-xs !pl-9 !pr-8 py-1.5 w-full" />
                  <button x-show="searchQuery" type="button" @click="searchQuery = ''"
                    class="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 text-xs cursor-pointer"
                    style="color: var(--wiki-text-muted);">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>

                <!-- Filtro por Tipo (sin cajas; solo muestra tipos con al menos 1 habilidad registrada) -->
                <div class="flex items-center flex-wrap gap-1.5">
                  <button type="button" class="weapon-filter-chip"
                    :class="typeFilter === 'all' ? 'is-active' : ''"
                    @click="typeFilter = 'all'">
                    ${t('tabsCombat.skills.filterAll')} <span class="opacity-65 tabular-nums ml-0.5" x-text="($store.characters.active?.skills ?? []).length"></span>
                  </button>
                  <template x-if="countSkillsByType('active') > 0">
                    <button type="button" class="weapon-filter-chip inline-flex items-center gap-1.5"
                      :class="typeFilter === 'active' ? 'is-active' : ''"
                      @click="typeFilter = (typeFilter === 'active' ? 'all' : 'active')">
                      <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius style="background: var(--wiki-accent, #C8AA6E);"></span>
                      <span>${t('tabsCombat.skills.filterActives')} <span class="opacity-65 tabular-nums ml-0.5" x-text="countSkillsByType('active')"></span></span>
                    </button>
                  </template>
                  <template x-if="countSkillsByType('passive') > 0">
                    <button type="button" class="weapon-filter-chip inline-flex items-center gap-1.5"
                      :style="typeFilter === 'passive' ? { color: '#34d399', borderBottomColor: '#10b981' } : {}"
                      @click="typeFilter = (typeFilter === 'passive' ? 'all' : 'passive')">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-400" data-protect-circle data-protect-radius></span>
                      <span>${t('tabsCombat.skills.filterPassives')} <span class="opacity-65 tabular-nums ml-0.5" x-text="countSkillsByType('passive')"></span></span>
                    </button>
                  </template>
                  <template x-if="countSkillsByType('ultimate') > 0">
                    <button type="button" class="weapon-filter-chip inline-flex items-center gap-1.5"
                      :style="typeFilter === 'ultimate' ? { color: '#fda4af', borderBottomColor: '#f43f5e' } : {}"
                      @click="typeFilter = (typeFilter === 'ultimate' ? 'all' : 'ultimate')">
                      <span class="w-1.5 h-1.5 rounded-full bg-rose-400" data-protect-circle data-protect-radius></span>
                      <span>${t('tabsCombat.skills.filterUltimates')} <span class="opacity-65 tabular-nums ml-0.5" x-text="countSkillsByType('ultimate')"></span></span>
                    </button>
                  </template>
                  <template x-if="countSkillsByType('reaction') > 0">
                    <button type="button" class="weapon-filter-chip inline-flex items-center gap-1.5"
                      :style="typeFilter === 'reaction' ? { color: '#7dd3fc', borderBottomColor: '#38bdf8' } : {}"
                      @click="typeFilter = (typeFilter === 'reaction' ? 'all' : 'reaction')">
                      <span class="w-1.5 h-1.5 rounded-full bg-sky-400" data-protect-circle data-protect-radius></span>
                      <span>${t('tabsCombat.skills.filterReactions')} <span class="opacity-65 tabular-nums ml-0.5" x-text="countSkillsByType('reaction')"></span></span>
                    </button>
                  </template>
                  <template x-if="countSkillsByType('transformation') > 0">
                    <button type="button" class="weapon-filter-chip inline-flex items-center gap-1.5"
                      :style="typeFilter === 'transformation' ? { color: '#d8b4fe', borderBottomColor: '#a855f7' } : {}"
                      @click="typeFilter = (typeFilter === 'transformation' ? 'all' : 'transformation')">
                      <span class="w-1.5 h-1.5 rounded-full bg-purple-400" data-protect-circle data-protect-radius></span>
                      <span>${t('tabsCombat.skills.filterTransformations')} <span class="opacity-65 tabular-nums ml-0.5" x-text="countSkillsByType('transformation')"></span></span>
                    </button>
                  </template>
                </div>
              </div>

              <!-- Nube de Tags -->
              <div x-show="allTags.length > 0"
                class="flex items-center flex-wrap gap-1.5 pt-2 border-t"
                style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                <span class="text-[11px] font-medium mr-1 flex items-center gap-1" style="color: var(--wiki-text-muted);">
                  <i data-lucide="tags" class="w-3 h-3" style="color: var(--wiki-accent);"></i> ${t('tabsCombat.skills.tagsLabel')}
                </span>
                <button type="button" class="skill-tag-filter" :class="tagFilter === null ? 'active' : ''"
                  @click="tagFilter = null">
                  ${t('tabsCombat.skills.tagsAll')}
                </button>
                <template x-for="tag in allTags" :key="tag">
                  <button type="button" class="skill-tag-filter" :class="tagFilter === tag ? 'active' : ''"
                    @click="tagFilter = (tagFilter === tag ? null : tag)">
                    <span x-text="'#' + tag"></span>
                  </button>
                </template>
              </div>
            </div>

            <!-- Estado: Sin habilidades -->
            <div x-show="!$store.characters.active?.skills?.length"
              class="flex flex-col items-center justify-center py-14 gap-3 form-card text-center">
              <i data-lucide="zap" class="w-10 h-10 opacity-30" style="color: var(--wiki-accent);"></i>
              <div class="space-y-1">
                <p class="text-base font-bold m-0" style="color: var(--wiki-text-main); font-family: var(--font-wiki-heading, inherit);">
                  ${t('tabsCombat.skills.emptyTitle')}
                </p>
                <p class="text-xs m-0 opacity-75" style="color: var(--wiki-text-muted);">
                  ${t('tabsCombat.skills.emptyDesc')}
                </p>
              </div>
            </div>

            <!-- Estado: Búsqueda sin resultados -->
            <div x-show="($store.characters.active?.skills?.length > 0) && filteredSkills.length === 0"
              class="form-card text-center py-10 space-y-2">
              <i data-lucide="search-x" class="w-8 h-8 mx-auto opacity-40" style="color: var(--wiki-text-muted);"></i>
              <p class="text-xs m-0" style="color: var(--wiki-text-muted);">${t('tabsCombat.skills.noResults')}</p>
              <button type="button" class="souls-btn !py-1 !px-3 text-xs mx-auto"
                @click="searchQuery = ''; typeFilter = 'all'; tagFilter = null">
                <i data-lucide="rotate-ccw" class="w-3 h-3"></i>
                <span>${t('tabsCombat.skills.resetFilters')}</span>
              </button>
            </div>

            <!-- Lista de Cards de Habilidades -->
            <div class="space-y-4" x-show="filteredSkills.length > 0">
              <template x-for="skill in filteredSkills" :key="skill.id">
                <div class="skill-card group transition-all"
                  :id="'skill-card-' + skill.id"
                  :data-skill-id="skill.id"
                  :class="[
                    'is-' + (skill.type || 'active'),
                    isSkillCollapsed(skill) ? 'is-collapsed' : 'is-expanded',
                    draggedId === skill.id ? 'is-dragging' : '',
                    dragOverId === skill.id ? 'is-drag-over' : '',
                    highlightedSkillId === skill.id ? 'card-focus-flash' : ''
                  ]">

                  <!-- ════ CABECERA DE LA TARJETA (ZONA DE ARRASTRE) ════ -->
                  <div class="skill-card-header flex items-center justify-between gap-3 select-none cursor-pointer"
                    draggable="false"
                    @pointerdown="startSkillPointerDrag($event, skill)"
                    @click="toggleSkill(skill.id)">

                    <!-- Lado Izquierdo: Handle drag + Thumbnail o Emblema de Tipo + Título + Badges -->
                    <div class="flex items-center gap-3 min-w-0 flex-1">
                      <div class="skill-drag-handle p-1 shrink-0 cursor-grab active:cursor-grabbing"
                        title="${escapeHtmlAttr(t('tabsCombat.skills.dragTitle'))}" @click.stop>
                        <svg class="w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/>
                          <circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>
                        </svg>
                      </div>

                      <!-- Miniatura si tiene imagen -->
                      <template x-if="skill.imageDataUrl">
                        <div class="skill-thumb-mini relative overflow-hidden"
                          draggable="false"
                          @click.stop="$store.app.openLightbox(skill.imageDataUrl)"
                          title="${escapeHtmlAttr(t('tabsCombat.skills.openFullscreenTitle'))}">
                          <img :src="skill.imageDataUrl" class="thumb-blur-backdrop" alt="" />
                          <img :src="skill.imageDataUrl" :alt="skill.title || $store.i18n.t('tabsCombat.skills.imageAltFallback')"
                            class="relative z-10 w-full h-full object-center"
                            :style="skill.imageTransform || ''"
                            :class="skill.imageTransform ? '' : ((skill.imageFit || 'cover') === 'contain' ? 'fit-contain' : 'fit-cover')" />
                        </div>
                      </template>

                      <!-- Indicador semántico limpio si no tiene imagen -->
                      <template x-if="!skill.imageDataUrl">
                        <span class="w-2.5 h-2.5 rounded-full shrink-0" data-protect-circle data-protect-radius
                          :style="\`background: \${getSkillTypeAccent(skill.type)};\`"></span>
                      </template>

                      <!-- Textos del Header -->
                      <div class="min-w-0 flex-1 space-y-0.5">
                        <div class="flex items-center gap-2 flex-wrap">
                          <h4 class="text-sm sm:text-base font-bold truncate m-0"
                            style="color: var(--wiki-text-main, #f1f5f9); font-family: var(--font-wiki-heading, inherit);"
                            x-text="skill.title || $store.i18n.t('tabsCombat.skills.untitledSkill')"></h4>

                          <!-- Badge de Tipo Especial -->
                          <template x-if="['ultimate', 'reaction', 'transformation'].includes(skill.type)">
                            <span
                              class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold border shrink-0"
                              :class="{
                                'bg-rose-500/15 border-rose-500/40 text-rose-300': skill.type === 'ultimate',
                                'bg-sky-500/15 border-sky-500/40 text-sky-300': skill.type === 'reaction',
                                'bg-purple-500/15 border-purple-500/40 text-purple-300': skill.type === 'transformation'
                              }"
                              x-text="$store.app.getSkillTypeLabel(skill.type)"></span>
                          </template>

                          <!-- Badge de Rango -->
                          <template x-if="skill.tier && String(skill.tier).trim()">
                            <span
                              class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold border shrink-0"
                              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 14%, transparent); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 38%, transparent); color: var(--wiki-accent, #C8AA6E);">
                              <span x-text="skill.tier"></span>
                            </span>
                          </template>

                          <!-- Badge de Elemento -->
                          <template x-if="skill.elementType && String(skill.elementType).trim()">
                            <span
                              class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold bg-amber-500/12 border border-amber-500/35 text-amber-300 shrink-0">
                              <span x-text="skill.elementType"></span>
                            </span>
                          </template>

                          <!-- Badges Bidireccionales de Armas Vinculadas -->
                          <template x-for="lw in getLinkedWeapons(skill.id)" :key="lw.id">
                            <button type="button"
                              @click.stop="$store.app.focusWeaponById(lw.id)"
                              class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10.5px] font-semibold border shrink-0 max-w-[190px] transition-all hover:brightness-125 cursor-pointer"
                              :style="'color: ' + $store.app.getWeaponRarityColor(lw) + '; border-color: ' + $store.app.hexToRgba($store.app.getWeaponRarityColor(lw), 0.55) + '; background-color: ' + $store.app.hexToRgba($store.app.getWeaponRarityColor(lw), 0.14)"
                              :title="$store.i18n.t('tabsCombat.skills.linkedWeaponTitle', { name: lw.name || $store.i18n.t('tabsCombat.skills.linkedWeaponFallback') })">
                              <svg class="w-3 h-3 pointer-events-none shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/>
                                <line x1="13" x2="19" y1="19" y2="13"/>
                                <line x1="16" x2="20" y1="16" y2="20"/>
                                <line x1="19" x2="21" y1="21" y2="19"/>
                              </svg>
                              <span class="truncate" x-text="lw.name || $store.i18n.t('tabsCombat.skills.linkedWeaponBadgeFallback')"></span>
                            </button>
                          </template>
                        </div>

                        <!-- Resumen corto cuando está colapsada -->
                        <p x-show="isSkillCollapsed(skill)" class="text-xs truncate italic m-0 opacity-75"
                          style="color: var(--wiki-text-muted);"
                          x-text="skill.summary || skill.effect || $store.i18n.t('tabsCombat.skills.noDescription')"></p>

                        <!-- Mini resumen de stats (Coste, CD, TD, Alcance) en vista colapsada -->
                        <div x-show="isSkillCollapsed(skill) && ((skill.cost && String(skill.cost).trim()) || (skill.cd && String(skill.cd).trim()) || (skill.td && String(skill.td).trim()) || (skill.range && String(skill.range).trim()))"
                          class="flex items-center flex-wrap gap-1.5 pt-0.5">
                          <template x-if="skill.cost && String(skill.cost).trim()">
                            <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/12 border border-amber-500/30 text-amber-300 text-[10px] font-mono">
                              <span class="opacity-70">${t('tabsCombat.skills.statCostShort')}</span>
                              <span x-text="skill.cost"></span>
                            </span>
                          </template>
                          <template x-if="skill.cd && String(skill.cd).trim()">
                            <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/12 border border-sky-500/30 text-sky-300 text-[10px] font-mono">
                              <span class="opacity-70">${t('tabsCombat.skills.statCdShort')}</span>
                              <span x-text="skill.cd"></span>
                            </span>
                          </template>
                          <template x-if="skill.td && String(skill.td).trim()">
                            <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-500/12 border border-purple-500/30 text-purple-300 text-[10px] font-mono">
                              <span class="opacity-70">${t('tabsCombat.skills.statTdShort')}</span>
                              <span x-text="skill.td"></span>
                            </span>
                          </template>
                          <template x-if="skill.range && String(skill.range).trim()">
                            <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/12 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono">
                              <span class="opacity-70">${t('tabsCombat.skills.statRangeShort')}</span>
                              <span x-text="skill.range"></span>
                            </span>
                          </template>
                        </div>

                        <!-- Chips de Tags en Header Colapsado -->
                        <div x-show="isSkillCollapsed(skill) && Array.isArray(skill.tags) && skill.tags.length > 0"
                          class="flex items-center flex-wrap gap-1 pt-0.5">
                          <template x-for="t in skill.tags" :key="t">
                            <span
                              class="text-[10px] px-1.5 py-0.2 rounded bg-white/[0.05] opacity-75"
                              style="color: var(--wiki-text-muted);"
                              x-text="'#' + t"></span>
                          </template>
                        </div>
                      </div>
                    </div>

                    <!-- Lado Derecho: Selector Tipo + Reordenar + Duplicar + Borrar + Chevron -->
                    <div class="flex items-center gap-1.5 shrink-0" @click.stop draggable="false">
                      <select class="skill-type-select" x-model="skill.type"
                        @change="$store.characters.scheduleAutoSave()">
                        <option value="active">${t('tabsCombat.skills.types.active')}</option>
                        <option value="passive">${t('tabsCombat.skills.types.passive')}</option>
                        <option value="ultimate">${t('tabsCombat.skills.types.ultimate')}</option>
                        <option value="reaction">${t('tabsCombat.skills.types.reaction')}</option>
                        <option value="transformation">${t('tabsCombat.skills.types.transformation')}</option>
                      </select>

                      <!-- Flechas de Reordenamiento Rápido -->
                      <template x-if="($store.characters.active?.skills?.length || 0) > 1">
                        <div class="flex items-center gap-0.5 border rounded p-0.5 no-print"
                          style="background: var(--wiki-bg-elevated, rgba(0,0,0,0.35)); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                          <button type="button"
                            class="p-1 rounded text-ink-slate hover:text-white hover:bg-white/10 transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                            :disabled="getSkillRealIndex(skill.id) <= 0"
                            @click.stop="$store.characters.moveSkillById(skill.id, -1)"
                            title="${escapeHtmlAttr(t('tabsCombat.skills.moveUpTitle'))}">
                            <svg class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>
                            </svg>
                          </button>
                          <button type="button"
                            class="p-1 rounded text-ink-slate hover:text-white hover:bg-white/10 transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                            :disabled="getSkillRealIndex(skill.id) >= ($store.characters.active?.skills?.length || 1) - 1"
                            @click.stop="$store.characters.moveSkillById(skill.id, 1)"
                            title="${escapeHtmlAttr(t('tabsCombat.skills.moveDownTitle'))}">
                            <svg class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>
                            </svg>
                          </button>
                        </div>
                      </template>

                      <!-- Duplicar -->
                      <button type="button"
                        class="header-btn-ghost p-1.5 rounded hover:text-accent-gold transition-colors cursor-pointer"
                        @click.stop="onDuplicateSkill(skill.id)" title="${escapeHtmlAttr(t('tabsCombat.skills.duplicateTitle'))}">
                        <svg class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                        </svg>
                      </button>

                      <!-- Eliminar con Confirmación -->
                      <div class="relative">
                        <template x-if="confirmDeleteId !== skill.id">
                          <button type="button"
                            class="header-btn-ghost p-1.5 rounded text-ink-slate hover:text-accent-ruby hover:bg-accent-ruby/15 transition-colors cursor-pointer"
                            @click.stop="confirmDeleteId = skill.id" title="${escapeHtmlAttr(t('tabsCombat.skills.deleteTitle'))}">
                            <svg class="w-3.5 h-3.5 text-accent-ruby pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <path d="M3 6h18"/>
                              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                              <line x1="10" x2="10" y1="11" y2="17"/>
                              <line x1="14" x2="14" y1="11" y2="17"/>
                            </svg>
                          </button>
                        </template>

                        <template x-if="confirmDeleteId === skill.id">
                          <div class="skill-delete-confirm" @click.stop>
                            <span class="font-bold">${t('tabsCombat.skills.confirmDeleteQuestion')}</span>
                            <button type="button"
                              class="px-1.5 py-0.5 rounded bg-accent-ruby text-white font-semibold text-[11px] hover:bg-red-600 cursor-pointer"
                              @click.stop="$store.characters.removeSkill(skill.id); confirmDeleteId = null">
                              ${t('tabsCombat.skills.confirmYes')}
                            </button>
                            <button type="button"
                              class="px-1.5 py-0.5 rounded bg-white/10 text-parchment-cream text-[11px] hover:bg-white/20 cursor-pointer"
                              @click.stop="confirmDeleteId = null">
                              ${t('tabsCombat.skills.confirmNo')}
                            </button>
                          </div>
                        </template>
                      </div>

                      <!-- Chevron -->
                      <button type="button"
                        class="header-btn-ghost p-1.5 rounded text-ink-slate hover:text-parchment-cream cursor-pointer"
                        @click.stop="toggleSkill(skill.id)"
                        :title="isSkillCollapsed(skill) ? $store.i18n.t('tabsCombat.skills.expandCardTitle') : $store.i18n.t('tabsCombat.skills.collapseCardTitle')">
                        <svg x-show="isSkillCollapsed(skill)" class="w-4 h-4 pointer-events-none" style="color: var(--wiki-accent);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="m6 9 6 6 6-6"/>
                        </svg>
                        <svg x-show="!isSkillCollapsed(skill)" class="w-4 h-4 pointer-events-none" style="color: var(--wiki-accent);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="m18 15-6-6-6 6"/>
                        </svg>
                      </button>
                    </div>
                  </div>

                  <!-- ════ CUERPO EXPANDIDO (IDENTIDAD + 2 COLUMNAS ARMÓNICAS CON ARMAS) ════ -->
                  <div x-show="!isSkillCollapsed(skill)" x-collapse x-cloak
                    class="mt-4 pt-4 border-t space-y-5"
                    style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">

                    <!-- Fila 1: Identidad (Título y Resumen corto) -->
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div class="space-y-1.5">
                        <label class="form-label !mb-0">${t('tabsCombat.skills.titleLabel')}</label>
                        <input type="text" class="form-input text-sm font-semibold"
                          placeholder="${escapeHtmlAttr(t('tabsCombat.skills.titlePlaceholder'))}" x-model="skill.title"
                          @input="$store.characters.scheduleAutoSave()" />
                      </div>
                      <div class="space-y-1.5">
                        <label class="form-label !mb-0">
                          ${t('tabsCombat.skills.summaryLabel')} <span class="normal-case opacity-60 font-normal">${t('tabsCombat.skills.summaryHint')}</span>
                        </label>
                        <input type="text" class="form-input text-sm"
                          placeholder="${escapeHtmlAttr(t('tabsCombat.skills.summaryPlaceholder'))}" x-model="skill.summary"
                          @input="$store.characters.scheduleAutoSave()" />
                      </div>
                    </div>

                    <!-- Grid 2 Columnas (Izquierda: Visual + Tags | Derecha: Efecto + Parámetros + Repercusión) -->
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

                      <!-- COLUMNA IZQUIERDA (4 cols): Visual 16:9 clicable + Etiquetas -->
                      <div class="lg:col-span-4 space-y-4">
                        <div class="space-y-2">
                          <div class="flex items-center justify-between gap-2">
                            <label class="form-label !mb-0 flex items-center gap-1.5">
                              <i data-lucide="image" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                              <span>${t('tabsCombat.skills.imageLabel')}</span>
                            </label>
                            <span x-show="skill.imageDataUrl"
                              class="text-[10.5px] font-mono cursor-pointer hover:underline inline-flex items-center gap-1"
                              style="color: var(--wiki-accent);"
                              @click="$store.app.openLightbox(skill.imageDataUrl)">
                              <i data-lucide="maximize-2" class="w-3 h-3"></i>
                              <span>${t('tabsCombat.skills.enlarge')}</span>
                            </span>
                          </div>

                          <input :id="'skill-upload-' + skill.id" type="file" accept="image/*,image/webp,image/gif,.webp,.gif" class="hidden"
                            @change="$store.characters.uploadSkillImage($event, skill.id)" />

                          <!-- Dropzone / Visor 16:9 (clic directo para subir cuando está vacío, lightbox si ya tiene imagen) -->
                          <div class="skill-thumb-box group cursor-pointer relative overflow-hidden transition-all duration-200"
                            :class="{
                              'ring-2 ring-accent-gold shadow-lg shadow-accent-gold/20 scale-[1.01]': isDraggingSkillImg === skill.id,
                              '!border-solid': Boolean(skill.imageDataUrl)
                            }"
                            @dragover.prevent="isDraggingSkillImg = skill.id"
                            @dragleave.prevent="if (isDraggingSkillImg === skill.id) isDraggingSkillImg = null"
                            @drop.prevent="
                              isDraggingSkillImg = null;
                              const f = $event.dataTransfer?.files?.[0];
                              if (f && (f.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(f.name || ''))) {
                                $store.app.openCropper(f, 'skill', skill.id);
                              } else {
                                $store.app.toast($store.i18n.t('tabsCombat.skills.invalidImageToast'), 'warning');
                              }
                            "
                            @click="skill.imageDataUrl ? $store.app.openLightbox(skill.imageDataUrl) : document.getElementById('skill-upload-' + skill.id)?.click()"
                            :title="skill.imageDataUrl ? $store.i18n.t('tabsCombat.skills.imageBoxTitleLoaded') : $store.i18n.t('tabsCombat.skills.imageBoxTitleEmpty')">

                            <!-- Imagen cargada (absolute inset-0 evita que los GIFs con position:absolute colapsen a 0px) -->
                            <div x-show="skill.imageDataUrl" class="absolute inset-0 w-full h-full overflow-hidden">
                              <img :src="skill.imageDataUrl" class="thumb-blur-backdrop" alt="" />
                              <img :src="skill.imageDataUrl" :alt="skill.title || $store.i18n.t('tabsCombat.skills.imageAlt')"
                                class="relative z-10 w-full h-full object-center transition-transform duration-200"
                                :style="skill.imageTransform || ''"
                                :class="skill.imageTransform ? '' : ((skill.imageFit || 'cover') === 'contain' ? 'fit-contain' : 'fit-cover')" />
                            </div>

                            <!-- Vacío: clicable y arrastrable directo sin botón gigante -->
                            <div x-show="!skill.imageDataUrl"
                              class="flex flex-col items-center justify-center gap-1.5 p-4 w-full h-full text-center select-none">
                              <i data-lucide="image-plus" class="w-6 h-6 opacity-60 group-hover:opacity-100 transition-opacity" style="color: var(--wiki-accent);"></i>
                              <span class="text-[11px] font-semibold" style="color: var(--wiki-text-main);">
                                ${t('tabsCombat.skills.dropzonePrompt')}
                              </span>
                              <span class="text-[10px] font-mono opacity-60" style="color: var(--wiki-text-muted);">
                                ${t('tabsCombat.skills.dropzoneFormats')}
                              </span>
                            </div>

                            <!-- Indicador DragOver -->
                            <div x-show="isDraggingSkillImg === skill.id"
                              class="absolute inset-0 bg-accent-gold/20 backdrop-blur-[2px] z-30 flex items-center justify-center border-2 border-dashed border-accent-gold">
                              <span class="px-2.5 py-1 rounded bg-black/90 text-accent-gold text-[10.5px] font-bold uppercase tracking-wider flex items-center gap-1">
                                <i data-lucide="download" class="w-3.5 h-3.5 animate-bounce"></i>
                                <span>${t('tabsCombat.skills.dropToCrop')}</span>
                              </span>
                            </div>
                          </div>

                          <!-- Herramientas limpias y ordenadas cuando ya hay imagen -->
                          <div x-show="skill.imageDataUrl" class="space-y-1 pt-1 no-print">
                            <div class="grid grid-cols-2 gap-1">
                              <button type="button" class="wiki-flat-btn justify-center !px-2 !py-1 text-[11px]"
                                @click="$store.characters.reCropSkillImage(skill.id)"
                                title="${escapeHtmlAttr(t('tabsCombat.skills.cropTitle'))}">
                                <i data-lucide="crop" class="w-3.5 h-3.5 shrink-0"></i>
                                <span class="truncate">${t('tabsCombat.skills.cropBtn')}</span>
                              </button>

                              <button type="button" class="wiki-flat-btn justify-center !px-2 !py-1 text-[11px]"
                                @click="$store.characters.toggleSkillImageFit(skill.id)"
                                :title="(skill.imageFit || 'cover') === 'cover' ? $store.i18n.t('tabsCombat.skills.fitModeCoverTitle') : $store.i18n.t('tabsCombat.skills.fitModeContainTitle')">
                                <span x-show="(skill.imageFit || 'cover') === 'cover'" class="inline-flex items-center justify-center shrink-0">
                                  <i data-lucide="minimize-2" class="w-3.5 h-3.5"></i>
                                </span>
                                <span x-show="(skill.imageFit || 'cover') !== 'cover'" x-cloak class="inline-flex items-center justify-center shrink-0">
                                  <i data-lucide="maximize-2" class="w-3.5 h-3.5"></i>
                                </span>
                                <span class="truncate" x-text="(skill.imageFit || 'cover') === 'cover' ? $store.i18n.t('tabsCombat.skills.fitContain') : $store.i18n.t('tabsCombat.skills.fitCover')"></span>
                              </button>
                            </div>

                            <div class="flex items-center justify-between gap-2 pt-1 border-t"
                              style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                              <label :for="'skill-upload-' + skill.id"
                                class="wiki-flat-btn !px-2 !py-1 text-[11px] cursor-pointer"
                                title="${escapeHtmlAttr(t('tabsCombat.skills.changeImageTitle'))}">
                                <i data-lucide="upload" class="w-3.5 h-3.5 shrink-0"></i>
                                <span>${t('tabsCombat.skills.changeImage')}</span>
                              </label>

                              <button type="button"
                                class="wiki-flat-btn !px-2 !py-1 text-[11px] !text-rose-400 hover:!text-rose-200"
                                @click="$store.characters.removeSkillImage(skill.id)"
                                title="${escapeHtmlAttr(t('tabsCombat.skills.removeImageTitle'))}">
                                <i data-lucide="trash-2" class="w-3.5 h-3.5 shrink-0"></i>
                                <span>${t('tabsCombat.skills.removeImage')}</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        <!-- Etiquetas / Tags libres -->
                        <div class="pt-3 border-t space-y-1.5" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                          <label class="form-label !mb-0 flex items-center gap-1.5">
                            <i data-lucide="tags" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                            <span>${t('tabsCombat.skills.tagsFieldLabel')}</span>
                            <span class="normal-case opacity-60 font-normal text-[11px]">${t('tabsCombat.skills.tagsFieldHint')}</span>
                          </label>
                          <div class="form-input flex items-center flex-wrap gap-1.5 p-2 min-h-[40px]">
                            <template x-for="(t, tIndex) in (skill.tags ?? [])" :key="tIndex">
                              <span class="skill-tag-chip" :class="skill.type === 'passive' ? 'passive-tag' : ''">
                                <span x-text="'#' + t"></span>
                                <button type="button" class="skill-tag-chip-remove" @click="removeTag(skill, tIndex)"
                                  title="${escapeHtmlAttr(t('tabsCombat.skills.removeTagTitle'))}">
                                  <svg class="w-2.5 h-2.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M18 6 6 18"></path>
                                    <path d="m6 6 12 12"></path>
                                  </svg>
                                </button>
                              </span>
                            </template>

                            <input type="text" class="no-multiline skill-tag-input text-xs" placeholder="${escapeHtmlAttr(t('tabsCombat.skills.addTagPlaceholder'))}"
                              @keydown.enter.prevent="addTag(skill, $event)" @blur="addTag(skill, $event)" />
                          </div>
                        </div>
                      </div>

                      <!-- COLUMNA DERECHA (8 cols): Efecto + Parámetros compactos + Repercusión -->
                      <div class="lg:col-span-8 space-y-4">
                        <!-- Explicación / Efecto y Condición de Activación -->
                        <div class="grid grid-cols-1 gap-4" :class="['passive', 'reaction', 'transformation'].includes(skill.type) ? 'md:grid-cols-2' : ''">
                          <div class="pl-3 border-l-2 space-y-1.5" :style="\`border-color: \${getSkillTypeAccent(skill.type)};\`">
                            <label class="form-label !mb-0 flex items-center gap-1.5">
                              <i data-lucide="zap" class="w-3.5 h-3.5" :style="\`color: \${getSkillTypeAccent(skill.type)};\`"></i>
                              <span>${t('tabsCombat.skills.effectLabel')}</span>
                            </label>
                            <textarea class="form-textarea text-xs" rows="3"
                              placeholder="${escapeHtmlAttr(t('tabsCombat.skills.effectPlaceholder'))}"
                              x-model="skill.effect" @input="$store.characters.scheduleAutoSave()"></textarea>
                          </div>

                          <div x-show="['passive', 'reaction', 'transformation'].includes(skill.type)"
                            class="pl-3 border-l-2 border-amber-400/60 space-y-1.5">
                            <label class="form-label !mb-0 flex items-center gap-1.5 text-amber-300">
                              <i data-lucide="shield-alert" class="w-3.5 h-3.5"></i>
                              <span>${t('tabsCombat.skills.conditionLabel')}</span>
                            </label>
                            <textarea class="form-textarea text-xs" rows="3"
                              placeholder="${escapeHtmlAttr(t('tabsCombat.skills.conditionPlaceholder'))}"
                              x-model="skill.condicion" @input="$store.characters.scheduleAutoSave()"></textarea>
                          </div>
                        </div>

                        <!-- Parámetros técnicos compactos (mismo estilo de tiles integrados al tema que Armas) -->
                        <div class="space-y-2.5">
                          <div x-show="skill.type !== 'passive'" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div class="weapon-stat-tile">
                              <div class="weapon-stat-tile-label text-purple-300">
                                <i data-lucide="clock" class="w-3.5 h-3.5 text-purple-400"></i>
                                <span>${t('tabsCombat.skills.tdLabel')}</span>
                              </div>
                              <input type="text" class="weapon-stat-tile-input" placeholder="${escapeHtmlAttr(t('tabsCombat.skills.tdPlaceholder'))}"
                                x-model="skill.td" @input="$store.characters.scheduleAutoSave()" />
                            </div>

                            <div class="weapon-stat-tile">
                              <div class="weapon-stat-tile-label text-sky-300">
                                <i data-lucide="refresh-cw" class="w-3.5 h-3.5 text-sky-400"></i>
                                <span>${t('tabsCombat.skills.cdLabel')}</span>
                              </div>
                              <input type="text" class="weapon-stat-tile-input" placeholder="${escapeHtmlAttr(t('tabsCombat.skills.cdPlaceholder'))}"
                                x-model="skill.cd" @input="$store.characters.scheduleAutoSave()" />
                            </div>

                            <div class="weapon-stat-tile">
                              <div class="weapon-stat-tile-label text-amber-300">
                                <i data-lucide="gem" class="w-3.5 h-3.5 text-amber-400"></i>
                                <span>${t('tabsCombat.skills.costLabel')}</span>
                              </div>
                              <input type="text" class="weapon-stat-tile-input" placeholder="${escapeHtmlAttr(t('tabsCombat.skills.costPlaceholder'))}"
                                x-model="skill.cost" @input="$store.characters.scheduleAutoSave()" />
                            </div>
                          </div>

                          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div class="weapon-stat-tile">
                              <div class="weapon-stat-tile-label">
                                <i data-lucide="award" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                                <span>${t('tabsCombat.skills.tierLabel')}</span>
                              </div>
                              <input type="text" class="weapon-stat-tile-input" placeholder="${escapeHtmlAttr(t('tabsCombat.skills.tierPlaceholder'))}"
                                x-model="skill.tier" @input="$store.characters.scheduleAutoSave()" />
                            </div>

                            <div class="weapon-stat-tile">
                              <div class="weapon-stat-tile-label text-cyan-300">
                                <i data-lucide="target" class="w-3.5 h-3.5 text-cyan-400"></i>
                                <span>${t('tabsCombat.skills.rangeLabel')}</span>
                              </div>
                              <input type="text" class="weapon-stat-tile-input" placeholder="${escapeHtmlAttr(t('tabsCombat.skills.rangePlaceholder'))}"
                                x-model="skill.range" @input="$store.characters.scheduleAutoSave()" />
                            </div>

                            <div class="weapon-stat-tile">
                              <div class="weapon-stat-tile-label text-orange-300">
                                <i data-lucide="flame" class="w-3.5 h-3.5 text-orange-400"></i>
                                <span>${t('tabsCombat.skills.elementLabel')}</span>
                              </div>
                              <input type="text" class="weapon-stat-tile-input" placeholder="${escapeHtmlAttr(t('tabsCombat.skills.elementPlaceholder'))}"
                                x-model="skill.elementType" @input="$store.characters.scheduleAutoSave()" />
                            </div>
                          </div>
                        </div>

                        <!-- Repercusión / Desventaja -->
                        <div class="pl-3 border-l-2 border-rose-500/60 space-y-1.5">
                          <label class="form-label !mb-0 flex items-center gap-1.5 text-rose-400">
                            <i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i>
                            <span>${t('tabsCombat.skills.drawbackLabel')}</span>
                            <span class="normal-case opacity-60 font-normal text-[11px]" style="color: var(--wiki-text-muted);">${t('tabsCombat.skills.optionalHint')}</span>
                          </label>
                          <textarea class="form-textarea text-xs" rows="2"
                            placeholder="${escapeHtmlAttr(t('tabsCombat.skills.drawbackPlaceholder'))}"
                            x-model="skill.drawback" @input="$store.characters.scheduleAutoSave()"></textarea>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              </template>
            </div>
          </div>
`;
}
