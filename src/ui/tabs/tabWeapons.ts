/**
 * @file src/ui/tabs/tabWeapons.ts
 */

export function renderTabWeapons(): string {
  return `<!-- =========================================================
     PESTAÑA 8: ARMAS Y ARTEFACTOS (REDDISEÑO MODULAR DINÁMICO)
     ========================================================= -->
<div x-show="$store.app.currentTab === 'weapons'" class="space-y-6" data-tab-section="weapons" x-data="{
    searchQuery: '',
    rarityFilter: 'all',
    equipFilter: 'all',
    tagFilter: null,
    collapsedWeapons: {},
    confirmDeleteWeaponId: null,
    colorPickerWeaponId: null,
    highlightedWeaponId: null,
    _highlightTimer: null,
    _focusListener: null,
    draggedId: null,
    dragOverId: null,
    isDraggingWeaponImg: null,
    raritySwatches: [
      { color: '#9ca3af', title: 'Común (Gris)' },
      { color: '#22c55e', title: 'Poco Común (Verde)' },
      { color: '#3b82f6', title: 'Rara (Azul)' },
      { color: '#a855f7', title: 'Épica (Púrpura)' },
      { color: '#f59e0b', title: 'Legendaria (Dorado)' },
      { color: '#ef4444', title: 'Mítica (Carmesí)' },
      { color: '#00f0ff', title: 'Única / Cian Neón' },
      { color: '#ec4899', title: 'Rosa / Fucsia' },
      { color: '#14b8a6', title: 'Turquesa' },
      { color: '#f97316', title: 'Naranja Fuego' },
      { color: '#ffffff', title: 'Blanco Puro' },
      { color: '#e2e8f0', title: 'Plata' }
    ],

    get activeColorWeapon() {
      if (!this.colorPickerWeaponId) return null;
      return (Alpine.store('characters')?.active?.weapons || []).find(w => w.id === this.colorPickerWeaponId) || null;
    },

    openWeaponColorPicker(weaponId) {
      if (Alpine.store('characters')?.active?.isLocked) {
        Alpine.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        return;
      }
      this.colorPickerWeaponId = weaponId;
    },

    closeWeaponColorPicker() {
      this.colorPickerWeaponId = null;
    },

    init() {
      this.loadCollapsedState();
      this.$watch('$store.characters.activeId', () => {
        this.loadCollapsedState();
      });
      this._focusListener = (e) => {
        const id = e?.detail?.id;
        if (id) this.focusWeaponCard(id);
      };
      window.addEventListener('wimsf-focus-weapon', this._focusListener);
      this.$watch('$store.app.currentTab', (tab) => {
        if (tab === 'weapons') {
          const pending = Alpine.store('app')?.pendingFocusWeaponId;
          if (pending) this.focusWeaponCard(pending);
        }
      });
      const initialPending = Alpine.store('app')?.pendingFocusWeaponId;
      if (Alpine.store('app')?.currentTab === 'weapons' && initialPending) {
        this.focusWeaponCard(initialPending);
      }
    },

    destroy() {
      if (this._focusListener) {
        window.removeEventListener('wimsf-focus-weapon', this._focusListener);
        this._focusListener = null;
      }
      if (this._highlightTimer) {
        clearTimeout(this._highlightTimer);
        this._highlightTimer = null;
      }
    },

    focusWeaponCard(weaponId) {
      if (!weaponId) return;
      const appStore = Alpine.store('app');
      if (appStore && appStore.pendingFocusWeaponId === weaponId) {
        appStore.pendingFocusWeaponId = null;
      }
      const list = Alpine.store('characters')?.active?.weapons || [];
      if (!list.some(w => w.id === weaponId)) return;
      if (!this.filteredWeapons.some(w => w.id === weaponId)) {
        this.searchQuery = '';
        this.rarityFilter = 'all';
        this.equipFilter = 'all';
        this.tagFilter = null;
      }
      this.collapsedWeapons = { ...this.collapsedWeapons, [weaponId]: false };
      this.saveCollapsedState();
      this.highlightedWeaponId = weaponId;
      if (this._highlightTimer) clearTimeout(this._highlightTimer);
      this._highlightTimer = setTimeout(() => {
        if (this.highlightedWeaponId === weaponId) this.highlightedWeaponId = null;
      }, 1400);
      this.$nextTick(() => {
        setTimeout(() => {
          if (typeof document === 'undefined') return;
          const el = document.getElementById('weapon-card-' + weaponId);
          if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 60);
      });
    },

    getEquipStateLabel(state) {
      const map = {
        equipped: 'Equipada',
        secondary: 'Secundaria',
        stored: 'Inventario'
      };
      return map[state] || '';
    },

    get equippedCount() {
      return (Alpine.store('characters')?.active?.weapons || [])
        .filter(w => w.equipState === 'equipped' || w.equipState === 'secondary').length;
    },

    updateWeaponQuantity(weapon, rawVal) {
      const str = String(rawVal ?? '').trim();
      if (!str) {
        weapon.quantity = null;
      } else {
        const parsed = Math.floor(Number(str));
        weapon.quantity = Number.isFinite(parsed) && parsed > 0 ? parsed : null;
      }
      Alpine.store('characters').scheduleAutoSave();
    },

    loadCollapsedState() {
      const charId = Alpine.store('characters')?.activeId;
      if (!charId) return;
      try {
        const raw = localStorage.getItem('superficha_weapons_collapsed_' + charId);
        this.collapsedWeapons = raw ? JSON.parse(raw) : {};
      } catch (e) {
        this.collapsedWeapons = {};
      }
    },

    saveCollapsedState() {
      const charId = Alpine.store('characters')?.activeId;
      if (!charId) return;
      try {
        localStorage.setItem('superficha_weapons_collapsed_' + charId, JSON.stringify(this.collapsedWeapons));
      } catch (e) {}
    },

    isDraggingCard: false,

    isWeaponCollapsed(weapon) {
      if (!weapon || !weapon.id) return false;
      return Boolean(this.collapsedWeapons[weapon.id]);
    },

    toggleWeapon(weaponId) {
      if (this.isDraggingCard) return;
      if (!weaponId) return;
      const next = !Boolean(this.collapsedWeapons[weaponId]);
      this.collapsedWeapons = { ...this.collapsedWeapons, [weaponId]: next };
      this.saveCollapsedState();
    },

    expandAll() {
      const weapons = Alpine.store('characters')?.active?.weapons || [];
      const map = {};
      weapons.forEach(w => { map[w.id] = false; });
      this.collapsedWeapons = map;
      this.saveCollapsedState();
      Alpine.store('app')?.toast('Todas las armas expandidas.', 'info', 1500);
    },

    collapseAll() {
      const weapons = Alpine.store('characters')?.active?.weapons || [];
      const map = {};
      weapons.forEach(w => { map[w.id] = true; });
      this.collapsedWeapons = map;
      this.saveCollapsedState();
      Alpine.store('app')?.toast('Todas las armas colapsadas.', 'info', 1500);
    },

    onAddWeapon() {
      const newId = Alpine.store('characters').addWeapon();
      if (newId) {
        this.collapsedWeapons[newId] = false;
        this.saveCollapsedState();
      }
    },

    onDuplicateWeapon(weaponId) {
      const newId = Alpine.store('characters').duplicateWeapon(weaponId);
      if (newId) {
        this.collapsedWeapons[newId] = false;
        this.saveCollapsedState();
      }
    },

    getWeaponRealIndex(weaponId) {
      const list = Alpine.store('characters')?.active?.weapons || [];
      return list.findIndex(w => w.id === weaponId);
    },

    startWeaponPointerDrag(e, weapon) {
      if (!e || e.target?.closest?.('button, input, textarea, select, a, .weapon-thumb-mini')) return;
      const engine = window.SmoothDrag;
      if (!engine || !weapon) return;

      const cardEl = e.currentTarget?.closest?.('.weapon-dossier-card') || null;
      const listContainer = cardEl?.parentElement || null;
      let prevIdx = null;
      let prevPos = null;

      engine.beginPointerDrag({
        event: e,
        threshold: 7,
        sourceEl: cardEl,
        ghost: {
          label: (weapon.name || '').trim() || 'Arma sin nombre',
          badge: 'Arsenal',
          accent: Alpine.store('app')?.getWeaponRarityColor?.(weapon),
        },
        onStart: () => {
          this.draggedId = weapon.id;
          this.isDraggingCard = true;
        },
        onMove: ({ clientX, clientY }) => {
          if (!listContainer) return { indicator: null, result: null };
          const cards = Array.from(listContainer.querySelectorAll(':scope > .weapon-dossier-card[data-weapon-id]'));
          const draggedIdx = cards.findIndex(c => c.getAttribute('data-weapon-id') === String(weapon.id));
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
              accent: Alpine.store('app')?.getWeaponRarityColor?.(weapon),
            },
            result: { targetId: match.el.getAttribute('data-weapon-id'), pos: match.pos },
          };
        },
        onDrop: (res) => {
          if (res?.targetId && res.targetId !== String(weapon.id)) {
            engine.runWithFlip(
              listContainer,
              ':scope > .weapon-dossier-card[data-weapon-id]',
              () => {
                const charStore = Alpine.store('characters');
                const list = charStore?.active?.weapons;
                if (Array.isArray(list)) {
                  const fromIdx = list.findIndex(w => String(w.id) === String(weapon.id));
                  let toIdx = list.findIndex(w => String(w.id) === String(res.targetId));
                  if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
                    if (typeof charStore.pushUndoSnapshot === 'function') charStore.pushUndoSnapshot('Reordenar arsenal');
                    const [moved] = list.splice(fromIdx, 1);
                    toIdx = list.findIndex(w => String(w.id) === String(res.targetId));
                    const insertAt = res.pos === 'after' ? toIdx + 1 : toIdx;
                    list.splice(insertAt, 0, moved);
                    charStore.scheduleAutoSave?.();
                  }
                }
              },
              'data-weapon-id',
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

    onDragStart(e, weaponId) {
      this.draggedId = weaponId;
      this.isDraggingCard = true;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(weaponId));
      const card = e.currentTarget.closest('.weapon-dossier-card');
      if (card && e.dataTransfer.setDragImage) {
        const rect = card.getBoundingClientRect();
        e.dataTransfer.setDragImage(card, e.clientX - rect.left, e.clientY - rect.top);
      }
    },

    onDragOver(e, weaponId) {
      if (!this.draggedId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      this.dragOverId = weaponId;
    },

    onDrop(e, targetId) {
      if (!this.draggedId) return;
      e.preventDefault();
      if (this.draggedId !== targetId) {
        Alpine.store('characters').reorderWeaponsById(this.draggedId, targetId);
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

    addWeaponTag(weapon, event) {
      const val = (event.target.value || '').trim();
      if (!val) return;
      if (!Array.isArray(weapon.tags)) weapon.tags = [];
      const parts = val.split(',').map(s => s.trim().replace(/^#+/, '')).filter(Boolean);
      parts.forEach(p => {
        if (!weapon.tags.includes(p)) weapon.tags.push(p);
      });
      event.target.value = '';
      Alpine.store('characters').scheduleAutoSave();
    },

    removeWeaponTag(weapon, index) {
      if (Array.isArray(weapon.tags)) {
        weapon.tags.splice(index, 1);
        Alpine.store('characters').scheduleAutoSave();
      }
    },

    getLinkedSkill(weapon) {
      if (!weapon.linkedSkillId) return null;
      return (Alpine.store('characters').active?.skills || []).find(s => s.id === weapon.linkedSkillId) || null;
    },

    get availableRarities() {
      const canonical = ['Común', 'Poco Común', 'Rara', 'Épica', 'Legendaria', 'Mítica', 'Única / Artefacto'];
      const weapons = Alpine.store('characters')?.active?.weapons || [];
      const presentSet = new Set();
      weapons.forEach(w => {
        const r = (w.rarity || 'Común').trim() || 'Común';
        presentSet.add(r);
      });
      const ordered = canonical.filter(r => presentSet.has(r));
      presentSet.forEach(r => {
        if (!ordered.includes(r)) ordered.push(r);
      });
      return ordered;
    },

    getRarityChipColor(rarityName) {
      const appStore = Alpine.store('app');
      const preset = appStore?.defaultRarityColors?.[rarityName] || appStore?.rarityColors?.[rarityName];
      if (preset) return preset;
      const sample = (Alpine.store('characters')?.active?.weapons || []).find(w => ((w.rarity || 'Común').trim() || 'Común') === rarityName && w.rarityColor);
      return sample?.rarityColor || '#9ca3af';
    },

    get allTags() {
      const set = new Set();
      const weapons = Alpine.store('characters')?.active?.weapons || [];
      weapons.forEach(w => {
        if (Array.isArray(w.tags)) {
          w.tags.forEach(t => { if (t && String(t).trim()) set.add(String(t).trim()); });
        }
      });
      return Array.from(set);
    },

    get filteredWeapons() {
      let list = Alpine.store('characters')?.active?.weapons ?? [];
      if (this.rarityFilter !== 'all') {
        list = list.filter(w => (w.rarity || 'Común') === this.rarityFilter);
      }
      if (this.equipFilter === 'equipped') {
        list = list.filter(w => w.equipState === 'equipped' || w.equipState === 'secondary');
      }
      if (this.tagFilter) {
        list = list.filter(w => Array.isArray(w.tags) && w.tags.includes(this.tagFilter));
      }
      if (this.searchQuery.trim()) {
        const q = this.searchQuery.trim().toLowerCase();
        list = list.filter(w =>
          (w.name || '').toLowerCase().includes(q) ||
          (w.weaponType || '').toLowerCase().includes(q) ||
          (w.damage || '').toLowerCase().includes(q) ||
          (w.properties || '').toLowerCase().includes(q) ||
          (w.lore || '').toLowerCase().includes(q) ||
          (w.rarity || '').toLowerCase().includes(q) ||
          (Array.isArray(w.tags) && w.tags.some(t => String(t).toLowerCase().includes(q)))
        );
      }
      return list;
    }
  }">

  <!-- ════ TOOLBAR SUPERIOR EDITORIAL ════ -->
  <div class="flex items-start sm:items-center justify-between flex-wrap gap-3">
    <div class="flex items-start gap-3 min-w-0">
      <i data-lucide="sword" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
      <div class="min-w-0">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h3 class="text-base sm:text-lg font-bold tracking-tight m-0 leading-snug"
            style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
            Arsenal y artefactos
          </h3>
          <span class="text-[11px] font-mono px-2.5 py-0.5 rounded-full"
            style="background: rgba(255,255,255,0.05); color: var(--wiki-text-muted, #94a3b8);"
            x-text="\`\${$store.characters.active?.weapons?.length || 0} \${($store.characters.active?.weapons?.length === 1) ? 'ítem' : 'ítems'}\`"></span>
        </div>
        <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
          Armas, reliquias arcanas, equipo y artefactos clave con rareza y vínculo directo a habilidades.
        </p>
      </div>
    </div>

    <!-- Botones de Acción Global -->
    <div class="flex items-center flex-wrap gap-2">
      <div x-show="($store.characters.active?.weapons?.length || 0) > 0"
        class="flex items-center gap-1 no-print">
        <button type="button" class="wiki-flat-btn !py-1 !px-2 text-xs font-mono"
          @click="expandAll()" title="Expandir todas las tarjetas">
          <i data-lucide="chevrons-down-up" class="w-3.5 h-3.5"></i>
          <span class="hidden sm:inline">Expandir</span>
        </button>
        <button type="button" class="wiki-flat-btn !py-1 !px-2 text-xs font-mono"
          @click="collapseAll()" title="Colapsar todas las tarjetas">
          <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
          <span class="hidden sm:inline">Colapsar</span>
        </button>
      </div>

      <button type="button"
        class="souls-btn souls-btn-primary !py-1.5 !px-3 text-xs gap-1.5 no-print cursor-pointer"
        @click="onAddWeapon()">
        <i data-lucide="plus" class="w-3.5 h-3.5"></i>
        <span>Añadir Arma / Artefacto</span>
      </button>
    </div>
  </div>

  <!-- ════ BARRA DE BÚSQUEDA Y FILTROS ════ -->
  <div x-show="($store.characters.active?.weapons?.length || 0) > 0"
    class="form-card !p-3.5 space-y-2.5 no-print">
    <div class="flex items-center flex-wrap gap-2.5">
      <div class="relative flex-1 min-w-[200px]">
        <i data-lucide="search"
          class="w-3.5 h-3.5 opacity-60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          style="color: var(--wiki-text-muted);"></i>
        <input type="text" x-model="searchQuery"
          placeholder="Buscar arma por nombre, tipo, daño, lore o etiqueta..."
          style="padding-left: 2.25rem !important; padding-right: 2rem !important;"
          class="no-multiline form-input text-xs !pl-9 !pr-8 py-1.5 w-full" />
        <button x-show="searchQuery" type="button" @click="searchQuery = ''"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 text-xs cursor-pointer"
          style="color: var(--wiki-text-muted);">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>

      <!-- Filtro por Rareza -->
      <div class="flex items-center flex-wrap gap-1">
        <button type="button" class="weapon-filter-chip"
          :class="rarityFilter === 'all' ? 'is-active' : ''"
          @click="rarityFilter = 'all'">
          Todas <span class="opacity-65 tabular-nums ml-0.5" x-text="($store.characters.active?.weapons || []).length"></span>
        </button>
        <template x-for="r in availableRarities" :key="r">
          <button type="button" class="weapon-filter-chip shrink-0 inline-flex items-center gap-1.5"
            :class="rarityFilter === r ? 'is-active' : ''"
            @click="rarityFilter = (rarityFilter === r ? 'all' : r)">
            <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius :style="'background-color: ' + getRarityChipColor(r)"></span>
            <span x-text="r"></span>
          </button>
        </template>
      </div>

      <!-- Filtro rápido: Equipadas -->
      <template x-if="equippedCount > 0">
        <button type="button"
          class="weapon-filter-chip inline-flex items-center gap-1.5 shrink-0"
          :style="equipFilter === 'equipped' ? { color: '#34d399', borderBottomColor: '#10b981' } : {}"
          @click="equipFilter = (equipFilter === 'equipped' ? 'all' : 'equipped')"
          title="Mostrar solo armas y artefactos equipados (principal o secundario)">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400" data-protect-circle data-protect-radius></span>
          <span>Equipadas <span class="opacity-65 tabular-nums ml-0.5" x-text="equippedCount"></span></span>
        </button>
      </template>
    </div>

    <!-- Nube de Tags -->
    <div x-show="allTags.length > 0"
      class="flex items-center flex-wrap gap-1.5 pt-2 border-t"
      style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
      <span class="text-[11px] font-medium mr-1 flex items-center gap-1" style="color: var(--wiki-text-muted);">
        <i data-lucide="tags" class="w-3 h-3" style="color: var(--wiki-accent);"></i> Tags:
      </span>
      <button type="button" class="skill-tag-filter" :class="tagFilter === null ? 'active' : ''"
        @click="tagFilter = null">
        Todos
      </button>
      <template x-for="tag in allTags" :key="tag">
        <button type="button" class="skill-tag-filter" :class="tagFilter === tag ? 'active' : ''"
          @click="tagFilter = (tagFilter === tag ? null : tag)">
          <span x-text="'#' + tag"></span>
        </button>
      </template>
    </div>
  </div>

  <!-- ════ ESTADO VACÍO: SIN ARMAS REGISTRADAS ════ -->
  <div x-show="!$store.characters.active?.weapons || $store.characters.active?.weapons.length === 0"
    class="flex flex-col items-center justify-center py-14 gap-3 form-card text-center">
    <i data-lucide="sword" class="w-10 h-10 opacity-30" style="color: var(--wiki-accent);"></i>
    <div class="space-y-1">
      <p class="text-base font-bold m-0" style="color: var(--wiki-text-main); font-family: var(--font-wiki-heading, inherit);">
        Sin armas ni artefactos registrados
      </p>
      <p class="text-xs m-0 opacity-75" style="color: var(--wiki-text-muted);">
        Usa el botón superior para añadir un arma, objeto o artefacto a este personaje.
      </p>
    </div>
  </div>

  <!-- ════ ESTADO: BÚSQUEDA SIN RESULTADOS ════ -->
  <div x-show="($store.characters.active?.weapons?.length > 0) && filteredWeapons.length === 0"
    class="form-card text-center py-10 space-y-2">
    <i data-lucide="search-x" class="w-8 h-8 mx-auto opacity-40" style="color: var(--wiki-text-muted);"></i>
    <p class="text-xs m-0" style="color: var(--wiki-text-muted);">No se encontraron armas o artefactos que coincidan con los filtros aplicados.</p>
    <button type="button" class="souls-btn !py-1 !px-3 text-xs mx-auto"
      @click="searchQuery = ''; rarityFilter = 'all'; equipFilter = 'all'; tagFilter = null">
      <i data-lucide="rotate-ccw" class="w-3 h-3"></i>
      <span>Restablecer filtros</span>
    </button>
  </div>

  <!-- ════ LISTA DE TARJETAS HORIZONTALES (FULL-WIDTH) ════ -->
  <div class="space-y-4" x-show="filteredWeapons.length > 0">
    <template x-for="weapon in filteredWeapons" :key="weapon.id">
      <div class="weapon-dossier-card group transition-all"
        :id="'weapon-card-' + weapon.id"
        :data-weapon-id="weapon.id"
        :class="[
          isWeaponCollapsed(weapon) ? 'is-collapsed' : 'is-expanded',
          draggedId === weapon.id ? 'is-dragging' : '',
          dragOverId === weapon.id ? 'is-drag-over' : '',
          highlightedWeaponId === weapon.id ? 'card-focus-flash' : ''
        ]"
        :style="'--weapon-accent-color: ' + $store.app.getWeaponRarityColor(weapon) + '; --weapon-border-color: ' + $store.app.hexToRgba($store.app.getWeaponRarityColor(weapon), 0.42) + '; --weapon-border-hover-color: ' + $store.app.hexToRgba($store.app.getWeaponRarityColor(weapon), 0.85) + '; --weapon-glow-color: ' + $store.app.hexToRgba($store.app.getWeaponRarityColor(weapon), 0.38) + '; --weapon-inset-glow: ' + $store.app.hexToRgba($store.app.getWeaponRarityColor(weapon), 0.06) + ';'">

        <!-- ════ CABECERA DE LA TARJETA (BARRA HORIZONTAL COMPACTA - ZONA EXCLUSIVA DE ARRASTRE) ════ -->
        <div class="weapon-card-header flex items-center justify-between gap-3 select-none cursor-pointer"
          draggable="false"
          @pointerdown="startWeaponPointerDrag($event, weapon)"
          @click="toggleWeapon(weapon.id)">

          <!-- Lado Izquierdo: Handle Drag + Miniatura + Título + Badges + Resumen Stats -->
          <div class="flex items-center gap-3 min-w-0 flex-1">
            <!-- Asa Drag y Drop -->
            <div class="weapon-drag-handle p-1 shrink-0 cursor-grab active:cursor-grabbing"
              title="Arrastrar para reordenar" @click.stop>
              <svg class="w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/>
                <circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>
              </svg>
            </div>

            <!-- Miniatura Thumbnail Adaptable con Glow de Rareza -->
            <div class="weapon-thumb-mini overflow-hidden border bg-transparent flex items-center justify-center shrink-0 shadow-md transition-transform hover:scale-105 relative"
              draggable="false"
              :class="{
                'is-vertical': weapon.imageOrientation === 'vertical',
                'is-tall': weapon.imageOrientation === 'tall',
                'is-square': weapon.imageOrientation === 'square'
              }"
              :style="'border-color: ' + $store.app.getWeaponRarityColor(weapon)"
              @click.stop="weapon.imageDataUrl ? $store.app.openLightbox(weapon.imageDataUrl) : null"
              :title="weapon.imageDataUrl ? 'Clic para ver en pantalla completa' : 'Sin imagen'">
              
              <div x-show="weapon.imageDataUrl" class="absolute inset-0 w-full h-full overflow-hidden">
                <img :src="weapon.imageDataUrl" class="thumb-blur-backdrop" alt="" />
                <img :src="weapon.imageDataUrl" alt="" class="relative z-10 w-full h-full object-center"
                  :style="weapon.imageTransform || ''"
                  :class="weapon.imageTransform ? '' : ((weapon.imageFit || 'cover') === 'contain' ? 'fit-contain' : 'fit-cover')" />
              </div>

              <div x-show="!weapon.imageDataUrl"
                class="flex items-center justify-center w-full h-full text-accent-gold/60 pointer-events-none">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/>
                  <line x1="13" x2="19" y1="19" y2="13"/>
                  <line x1="16" x2="20" y1="16" y2="20"/>
                  <line x1="19" x2="21" y1="21" y2="19"/>
                </svg>
              </div>
            </div>

            <!-- Textos y Badges del Header -->
            <div class="min-w-0 flex-1 space-y-0.5">
              <div class="flex items-center gap-2 flex-wrap">
                <h4 class="text-sm sm:text-base font-bold truncate m-0"
                  style="color: var(--wiki-text-main, #f1f5f9); font-family: var(--font-wiki-heading, inherit);"
                  x-text="weapon.name || 'Arma / Artefacto sin nombre'"></h4>

                <!-- Badge de Cantidad (solo si > 1) -->
                <template x-if="Number(weapon.quantity) > 1">
                  <span class="inline-flex items-center px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-white font-mono font-bold text-[11px] shrink-0"
                    :title="'Cantidad: ' + weapon.quantity"
                    x-text="'×' + weapon.quantity"></span>
                </template>

                <!-- Badge de Estado de Equipamiento -->
                <template x-if="weapon.equipState && getEquipStateLabel(weapon.equipState)">
                  <span class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border font-semibold shrink-0"
                    :class="{
                      'bg-emerald-500/15 border-emerald-500/40 text-emerald-300': weapon.equipState === 'equipped',
                      'bg-cyan-500/15 border-cyan-500/40 text-cyan-300': weapon.equipState === 'secondary',
                      'bg-slate-500/15 border-slate-500/40 text-slate-300': weapon.equipState === 'stored'
                    }">
                    <span class="w-1.5 h-1.5 rounded-full"
                      :class="{
                        'bg-emerald-400': weapon.equipState === 'equipped',
                        'bg-cyan-400': weapon.equipState === 'secondary',
                        'bg-slate-400': weapon.equipState === 'stored'
                      }"></span>
                    <span x-text="getEquipStateLabel(weapon.equipState)"></span>
                  </span>
                </template>

                <!-- Badge de Rareza con Color Dinámico -->
                <span class="weapon-rarity-badge shrink-0"
                  :style="'color: ' + $store.app.getWeaponRarityColor(weapon) + '; border-color: ' + $store.app.hexToRgba($store.app.getWeaponRarityColor(weapon), 0.6) + '; background-color: ' + $store.app.hexToRgba($store.app.getWeaponRarityColor(weapon), 0.15)">
                  <span class="w-1.5 h-1.5 rounded-full" :style="'background-color: ' + $store.app.getWeaponRarityColor(weapon)"></span>
                  <span x-text="weapon.rarity || 'Común'"></span>
                </span>

                <!-- Badge de Tipo de Arma -->
                <template x-if="weapon.weaponType && String(weapon.weaponType).trim()">
                  <span class="text-[11px] px-2 py-0.5 rounded border border-parchment-brown/40 text-ink-sage bg-parchment-brown/10 shrink-0 truncate max-w-[170px]"
                    x-text="weapon.weaponType"></span>
                </template>

                <!-- Badge de Habilidad Vinculada (salto directo a la tarjeta) -->
                <template x-if="weapon.linkedSkillId && getLinkedSkill(weapon)">
                  <button type="button"
                    @click.stop="$store.app.focusSkillById(weapon.linkedSkillId)"
                    class="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded border border-accent-gold/40 text-accent-gold bg-accent-gold/10 hover:bg-accent-gold/20 hover:border-accent-gold/70 font-medium shrink-0 truncate max-w-[190px] transition-all cursor-pointer"
                    :title="'Ir a la habilidad vinculada: ' + (getLinkedSkill(weapon)?.title || 'Habilidad')">
                    <svg class="w-3 h-3 text-accent-gold pointer-events-none shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                    </svg>
                    <span class="truncate" x-text="getLinkedSkill(weapon)?.title || 'Habilidad'"></span>
                  </button>
                </template>
              </div>

              <!-- Resumen compacto cuando está colapsada -->
              <div x-show="isWeaponCollapsed(weapon)" class="space-y-0.5">
                <p class="text-xs text-ink-slate truncate italic font-sans"
                  x-text="(weapon.damage ? 'Daño: ' + weapon.damage : '') + (weapon.damage && weapon.range ? ' • ' : '') + (weapon.range ? 'Alcance: ' + weapon.range : '') || weapon.lore || 'Sin estadísticas especificadas...'"></p>

                <!-- Chips de Tags en Header Colapsado -->
                <div x-show="Array.isArray(weapon.tags) && weapon.tags.length > 0"
                  class="flex items-center flex-wrap gap-1 pt-0.5">
                  <template x-for="t in (weapon.tags || [])" :key="t">
                    <span class="text-[10px] px-1.5 py-0.2 rounded bg-parchment-brown/20 text-ink-slate font-sans"
                      x-text="'#' + t"></span>
                  </template>
                </div>
              </div>
            </div>
          </div>

          <!-- Lado Derecho: Reordenar + Duplicar + Borrar + Chevron Colapsar -->
          <div class="flex items-center gap-1.5 shrink-0" @click.stop draggable="false">
            <!-- Flechas de Reordenamiento Rápido (usa índice real en active.weapons) -->
            <template x-if="($store.characters.active?.weapons?.length || 0) > 1">
              <div class="flex items-center gap-0.5 bg-black/40 border border-white/10 rounded p-0.5 no-print">
                <button type="button"
                  class="p-1 rounded text-ink-slate hover:text-accent-gold hover:bg-white/10 transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                  :disabled="getWeaponRealIndex(weapon.id) <= 0"
                  @click.stop="$store.characters.moveWeaponById(weapon.id, -1)"
                  title="Mover arriba">
                  <svg class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>
                  </svg>
                </button>
                <button type="button"
                  class="p-1 rounded text-ink-slate hover:text-accent-gold hover:bg-white/10 transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                  :disabled="getWeaponRealIndex(weapon.id) >= ($store.characters.active?.weapons?.length || 1) - 1"
                  @click.stop="$store.characters.moveWeaponById(weapon.id, 1)"
                  title="Mover abajo">
                  <svg class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>
                  </svg>
                </button>
              </div>
            </template>

            <!-- Botón Duplicar -->
            <button type="button"
              class="header-btn-ghost p-1.5 rounded hover:text-accent-gold transition-colors cursor-pointer"
              @click.stop="onDuplicateWeapon(weapon.id)" title="Duplicar arma / artefacto">
              <svg class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
              </svg>
            </button>

            <!-- Botón Eliminar con Confirmación Visible -->
            <div class="relative">
              <template x-if="confirmDeleteWeaponId !== weapon.id">
                <button type="button"
                  class="header-btn-ghost p-1.5 rounded text-ink-slate hover:text-accent-ruby hover:bg-accent-ruby/15 transition-colors cursor-pointer"
                  @click.stop="confirmDeleteWeaponId = weapon.id" title="Eliminar arma">
                  <svg class="w-3.5 h-3.5 text-accent-ruby pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18"/>
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                    <line x1="10" x2="10" y1="11" y2="17"/>
                    <line x1="14" x2="14" y1="11" y2="17"/>
                  </svg>
                </button>
              </template>

              <template x-if="confirmDeleteWeaponId === weapon.id">
                <div class="skill-delete-confirm" @click.stop>
                  <span class="font-bold">¿Borrar?</span>
                  <button type="button"
                    class="px-1.5 py-0.5 rounded bg-accent-ruby text-white font-semibold text-[11px] hover:bg-red-600 cursor-pointer"
                    @click.stop="$store.characters.removeWeapon(weapon.id); confirmDeleteWeaponId = null">
                    Sí
                  </button>
                  <button type="button"
                    class="px-1.5 py-0.5 rounded bg-white/10 text-parchment-cream text-[11px] hover:bg-white/20 cursor-pointer"
                    @click.stop="confirmDeleteWeaponId = null">
                    No
                  </button>
                </div>
              </template>
            </div>

            <!-- Chevron Colapsar / Expandir -->
            <button type="button"
              class="header-btn-ghost p-1.5 rounded text-ink-slate hover:text-parchment-cream cursor-pointer"
              @click.stop="toggleWeapon(weapon.id)"
              :title="isWeaponCollapsed(weapon) ? 'Expandir arma' : 'Colapsar arma'">
              <svg x-show="isWeaponCollapsed(weapon)" class="w-4 h-4 text-accent-gold pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m6 9 6 6 6-6"/>
              </svg>
              <svg x-show="!isWeaponCollapsed(weapon)" class="w-4 h-4 text-accent-gold pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m18 15-6-6-6 6"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- ════ CUERPO EXPANDIDO DE LA TARJETA (IDENTIDAD PRIMERO + 2 COLUMNAS SIN SOPA DE TARJETAS) ════ -->
        <div x-show="!isWeaponCollapsed(weapon)" x-collapse x-cloak class="mt-4 pt-4 border-t space-y-5"
          style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">

          <!-- Fila Superior (Ancho Completo): Identidad, Estado de Equipamiento y Cantidad -->
          <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <div class="md:col-span-5">
              <div class="flex items-center justify-between gap-1 mb-1.5 min-h-[1.35rem]">
                <label class="form-label !mb-0 flex items-center gap-1.5">
                  <i data-lucide="tag" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                  <span>Nombre del arma / artefacto</span>
                </label>
                <span class="text-[11px] font-mono opacity-65 shrink-0"
                  :class="(weapon.name || '').length > 60 ? 'text-rose-400 font-bold opacity-100' : ''"
                  style="color: var(--wiki-text-muted);"
                  x-text="\`\${(weapon.name || '').length}/60\`"></span>
              </div>
              <input type="text" class="form-input text-sm font-semibold" maxlength="60"
                x-model="weapon.name" @input="$store.characters.scheduleAutoSave()"
                placeholder="Nombre del arma u objeto..." />
            </div>

            <div class="md:col-span-3">
              <div class="flex items-center justify-between gap-1 mb-1.5 min-h-[1.35rem]">
                <label class="form-label !mb-0 flex items-center gap-1.5">
                  <i data-lucide="layers" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                  <span>Tipo / Categoría</span>
                </label>
              </div>
              <input type="text" class="form-input text-sm" x-model="weapon.weaponType"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="Ej. Espada, revólver..." />
            </div>

            <div class="md:col-span-2">
              <div class="flex items-center justify-between gap-1 mb-1.5 min-h-[1.35rem]">
                <label class="form-label !mb-0 flex items-center gap-1.5">
                  <i data-lucide="shield" class="w-3.5 h-3.5 text-emerald-400"></i>
                  <span>Estado</span>
                </label>
              </div>
              <select class="form-select text-xs py-2" x-model="weapon.equipState"
                @change="$store.characters.scheduleAutoSave()">
                <option value="">Sin definir</option>
                <option value="equipped">Equipada</option>
                <option value="secondary">Secundaria</option>
                <option value="stored">En inventario</option>
              </select>
            </div>

            <div class="md:col-span-2">
              <div class="flex items-center justify-between gap-1 mb-1.5 min-h-[1.35rem]">
                <label class="form-label !mb-0 flex items-center gap-1.5">
                  <i data-lucide="package" class="w-3.5 h-3.5 text-amber-300"></i>
                  <span>Cantidad</span>
                </label>
              </div>
              <input type="number" min="1" step="1" class="form-input text-sm font-mono text-center"
                :value="weapon.quantity ?? ''"
                @input="updateWeaponQuantity(weapon, $event.target.value)"
                placeholder="1" />
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

              <!-- COLUMNA IZQUIERDA (4 cols): Visual clicable, Rareza/Aura, Habilidad Vinculada y Tags -->
              <div class="lg:col-span-4 space-y-4">

                <!-- 1. Visor Multimedia clicable y arrastrable (sin botón blanco gigante) -->
                <div class="space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <label class="form-label !mb-0 flex items-center gap-1.5">
                      <i data-lucide="image" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                      <span>Demostración Visual</span>
                      <span class="normal-case opacity-60 text-[11px] font-normal"
                        x-text="weapon.imageOrientation === 'vertical' ? '(3:4)' : (weapon.imageOrientation === 'tall' ? '(9:16)' : (weapon.imageOrientation === 'square' ? '(1:1)' : '(16:9)'))"></span>
                    </label>
                    <span x-show="weapon.imageDataUrl"
                      class="text-[10.5px] font-mono cursor-pointer hover:underline inline-flex items-center gap-1"
                      style="color: var(--wiki-accent);"
                      @click="$store.app.openLightbox(weapon.imageDataUrl)">
                      <i data-lucide="maximize-2" class="w-3 h-3"></i>
                      <span>Ampliar</span>
                    </span>
                  </div>

                  <input :id="'weapon-upload-' + weapon.id" type="file" accept="image/*,image/webp,image/gif,.webp,.gif" class="hidden"
                    @change="$store.characters.uploadWeaponImage($event, weapon.id)" />

                  <div class="weapon-media-frame relative group overflow-hidden cursor-pointer transition-all duration-200"
                    :style="weapon.imageDataUrl ? ('border-color: ' + $store.app.getWeaponRarityColor(weapon)) : ''"
                    :class="{
                      'has-media': Boolean(weapon.imageDataUrl),
                      'is-vertical': weapon.imageOrientation === 'vertical',
                      'is-tall': weapon.imageOrientation === 'tall',
                      'is-square': weapon.imageOrientation === 'square',
                      'ring-2 ring-accent-gold shadow-lg shadow-accent-gold/20 scale-[1.01]': isDraggingWeaponImg === weapon.id
                    }"
                    @dragover.prevent="isDraggingWeaponImg = weapon.id"
                    @dragleave.prevent="if (isDraggingWeaponImg === weapon.id) isDraggingWeaponImg = null"
                    @drop.prevent="
                      isDraggingWeaponImg = null;
                      const f = $event.dataTransfer?.files?.[0];
                      if (f && (f.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(f.name || ''))) {
                        $store.app.openCropper(f, 'weapon', weapon.id);
                      } else {
                        $store.app.toast('Arrastra un archivo de imagen, WebP o GIF válido.', 'warning');
                      }
                    "
                    @click="weapon.imageDataUrl ? $store.app.openLightbox(weapon.imageDataUrl) : document.getElementById('weapon-upload-' + weapon.id)?.click()"
                    :title="weapon.imageDataUrl ? 'Clic para ampliar a pantalla completa' : 'Clic o arrastra una imagen o GIF aquí'">

                    <!-- Con Imagen Cargada (absolute inset-0 evita que los GIFs con position:absolute colapsen a 0px) -->
                    <div x-show="weapon.imageDataUrl" class="absolute inset-0 w-full h-full overflow-hidden">
                      <img :src="weapon.imageDataUrl" class="thumb-blur-backdrop" alt="" />
                      <img :src="weapon.imageDataUrl" alt="Imagen del arma"
                        class="relative z-10 w-full h-full object-center transition-transform duration-200"
                        :style="weapon.imageTransform || ''"
                        :class="weapon.imageTransform ? '' : ((weapon.imageFit || 'cover') === 'contain' ? 'fit-contain' : 'fit-cover')" />
                    </div>

                    <!-- Vacío: clicable y arrastrable directo -->
                    <div x-show="!weapon.imageDataUrl"
                      class="flex flex-col items-center justify-center w-full h-full p-4 text-center gap-1.5 select-none min-h-[132px]">
                      <i data-lucide="image-plus" class="w-6 h-6 opacity-60 group-hover:opacity-100 transition-opacity" style="color: var(--wiki-accent);"></i>
                      <span class="text-[11px] font-semibold" style="color: var(--wiki-text-main);">
                        Clic o arrastra una imagen / GIF
                      </span>
                      <span class="text-[10px] font-mono opacity-60" style="color: var(--wiki-text-muted);">
                        Horizontal o Vertical · PNG, JPG, WebP, GIF
                      </span>
                    </div>

                    <!-- Indicador DragOver -->
                    <div x-show="isDraggingWeaponImg === weapon.id"
                      class="absolute inset-0 bg-accent-gold/20 backdrop-blur-[2px] z-30 flex items-center justify-center border-2 border-dashed border-accent-gold">
                      <span class="px-3 py-1 rounded bg-black/90 text-accent-gold text-[10.5px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <i data-lucide="download" class="w-3.5 h-3.5 animate-bounce"></i>
                        <span>Soltar para recortar</span>
                      </span>
                    </div>
                  </div>

                  <!-- Barra limpia y ordenada de herramientas cuando hay imagen -->
                  <div x-show="weapon.imageDataUrl" class="space-y-1 pt-1 no-print">
                    <div class="grid grid-cols-3 gap-1">
                      <button type="button" class="wiki-flat-btn justify-center !px-1.5 !py-1 text-[11px]"
                        @click="$store.characters.toggleWeaponImageOrientation(weapon.id)"
                        :title="'Formato actual: ' + ((weapon.imageOrientation === 'vertical' || weapon.imageOrientation === 'tall') ? 'Vertical' : 'Horizontal') + '. Clic para alternar formato'">
                        <svg x-show="weapon.imageOrientation === 'vertical' || weapon.imageOrientation === 'tall'" class="w-3.5 h-3.5 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <rect width="18" height="12" x="3" y="6" rx="2"/>
                        </svg>
                        <svg x-show="!weapon.imageOrientation || weapon.imageOrientation === 'horizontal' || weapon.imageOrientation === 'square'" class="w-3.5 h-3.5 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <rect width="12" height="18" x="6" y="3" rx="2"/>
                        </svg>
                        <span class="truncate" x-text="(weapon.imageOrientation === 'vertical' || weapon.imageOrientation === 'tall') ? 'Vertical' : 'Horizontal'"></span>
                      </button>

                      <button type="button" class="wiki-flat-btn justify-center !px-1.5 !py-1 text-[11px]"
                        @click="$store.characters.reCropWeaponImage(weapon.id)"
                        title="Recortar, rotar o espejar imagen">
                        <i data-lucide="crop" class="w-3.5 h-3.5 shrink-0"></i>
                        <span class="truncate">Encuadrar</span>
                      </button>

                      <button type="button" class="wiki-flat-btn justify-center !px-1.5 !py-1 text-[11px]"
                        @click="$store.characters.toggleWeaponImageFit(weapon.id)"
                        :title="(weapon.imageFit || 'cover') === 'cover' ? 'Modo actual: Rellenar. Clic para Encajar' : 'Modo actual: Encajar. Clic para Rellenar'">
                        <span x-show="(weapon.imageFit || 'cover') === 'cover'" class="inline-flex items-center justify-center shrink-0">
                          <i data-lucide="minimize-2" class="w-3.5 h-3.5"></i>
                        </span>
                        <span x-show="(weapon.imageFit || 'cover') !== 'cover'" x-cloak class="inline-flex items-center justify-center shrink-0">
                          <i data-lucide="maximize-2" class="w-3.5 h-3.5"></i>
                        </span>
                        <span class="truncate" x-text="(weapon.imageFit || 'cover') === 'cover' ? 'Encajar' : 'Rellenar'"></span>
                      </button>
                    </div>

                    <div class="flex items-center justify-between gap-2 pt-1 border-t"
                      style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                      <label :for="'weapon-upload-' + weapon.id"
                        class="wiki-flat-btn !px-2 !py-1 text-[11px] cursor-pointer"
                        title="Subir otra imagen">
                        <i data-lucide="upload" class="w-3.5 h-3.5 shrink-0"></i>
                        <span>Cambiar imagen</span>
                      </label>

                      <button type="button"
                        class="wiki-flat-btn !px-2 !py-1 text-[11px] !text-rose-400 hover:!text-rose-200"
                        @click="$store.characters.removeWeaponImage(weapon.id)"
                        title="Eliminar imagen del arma">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5 shrink-0"></i>
                        <span>Quitar</span>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- 2. Rareza y Color de Aura (plano con divisor limpio, sin sub-tarjeta anidada) -->
                <div class="pt-3 border-t space-y-2.5" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                  <div class="flex items-center justify-between gap-2">
                    <label class="form-label !mb-0 flex items-center gap-1.5">
                      <i data-lucide="gem" class="w-3.5 h-3.5" :style="'color: ' + $store.app.getWeaponRarityColor(weapon)"></i>
                      <span>Rareza y aura</span>
                    </label>
                    <div class="flex items-center gap-1.5">
                      <button type="button" x-show="weapon.rarityColor"
                        @click="$store.characters.setWeaponRarityColor(weapon.id, '')"
                        class="text-[10px] text-rose-400 hover:underline cursor-pointer"
                        title="Restablecer al color automático de rareza">
                        Auto
                      </button>
                      <button type="button"
                        @click="openWeaponColorPicker(weapon.id)"
                        class="h-6 px-2 rounded border border-white/15 hover:border-white/40 bg-white/[0.04] flex items-center gap-1.5 cursor-pointer transition-colors"
                        :title="'Personalizar color de aura (' + $store.app.getWeaponRarityColor(weapon).toUpperCase() + ')'">
                        <span class="w-3 h-3 rounded-sm border border-white/40 shrink-0"
                          data-swatch
                          :style="'background-color: ' + $store.app.getWeaponRarityColor(weapon)"></span>
                        <span class="text-[10px] font-mono font-semibold uppercase" style="color: var(--wiki-text-main);"
                          x-text="weapon.rarityColor ? weapon.rarityColor.toUpperCase() : 'Auto'"></span>
                        <i data-lucide="pipette" class="w-2.5 h-2.5 opacity-70 shrink-0"></i>
                      </button>
                    </div>
                  </div>

                  <select class="form-select text-xs py-1.5"
                    :value="['Común', 'Poco Común', 'Rara', 'Épica', 'Legendaria', 'Mítica', 'Única / Artefacto'].includes(weapon.rarity) ? weapon.rarity : 'Personalizado'"
                    @change="
                      if ($event.target.value !== 'Personalizado') {
                        weapon.rarity = $event.target.value;
                      } else if (['Común', 'Poco Común', 'Rara', 'Épica', 'Legendaria', 'Mítica', 'Única / Artefacto'].includes(weapon.rarity)) {
                        weapon.rarity = '';
                      }
                      $store.characters.scheduleAutoSave();
                    ">
                    <option value="Común">Común</option>
                    <option value="Poco Común">Poco Común</option>
                    <option value="Rara">Rara</option>
                    <option value="Épica">Épica</option>
                    <option value="Legendaria">Legendaria</option>
                    <option value="Mítica">Mítica</option>
                    <option value="Única / Artefacto">Única / Artefacto</option>
                    <option value="Personalizado">Personalizado...</option>
                  </select>

                  <div x-show="!['Común', 'Poco Común', 'Rara', 'Épica', 'Legendaria', 'Mítica', 'Única / Artefacto'].includes(weapon.rarity)">
                    <input type="text" class="form-input text-xs py-1" x-model="weapon.rarity"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Define la rareza..." />
                  </div>
                </div>

                <!-- 3. Habilidad Vinculada (plana con divisor limpio) -->
                <div class="pt-3 border-t space-y-2" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="zap" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                    <span>Habilidad vinculada</span>
                  </label>
                  <select class="form-select text-xs py-1.5" x-model="weapon.linkedSkillId"
                    @change="$store.characters.scheduleAutoSave()">
                    <option value="">— Ninguna (Sin vincular) —</option>
                    <template x-for="sk in ($store.characters.active?.skills || [])" :key="sk.id">
                      <option :value="sk.id"
                        x-text="\`\${sk.title || 'Habilidad sin nombre'} (\${$store.app.getSkillTypeLabel(sk.type)})\`">
                      </option>
                    </template>
                  </select>

                  <template x-if="weapon.linkedSkillId && getLinkedSkill(weapon)">
                    <div class="pl-2.5 py-1.5 pr-2 border-l-2 flex items-center justify-between gap-2 text-xs"
                      style="border-color: var(--wiki-accent); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 8%, transparent);">
                      <div class="min-w-0 flex-1">
                        <span class="font-semibold truncate block" style="color: var(--wiki-accent);"
                          x-text="getLinkedSkill(weapon).title || 'Habilidad'"></span>
                        <span class="text-[10.5px] opacity-75 truncate block" style="color: var(--wiki-text-muted);"
                          x-text="getLinkedSkill(weapon).summary || getLinkedSkill(weapon).effect || 'Sin descripción'"></span>
                      </div>
                      <button type="button" @click="$store.app.focusSkillById(weapon.linkedSkillId)"
                        class="p-1 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
                        style="color: var(--wiki-accent);"
                        title="Saltar directamente a esta habilidad">
                        <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </template>
                </div>

                <!-- 4. Etiquetas / Tags -->
                <div class="pt-3 border-t space-y-1.5" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="tags" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                    <span>Etiquetas</span>
                    <span class="normal-case opacity-60 font-normal text-[11px]">(Enter)</span>
                  </label>
                  <div class="form-input flex items-center flex-wrap gap-1.5 p-2 min-h-[40px]">
                    <template x-for="(t, tIndex) in (weapon.tags ?? [])" :key="tIndex">
                      <span class="weapon-tag-chip">
                        <span x-text="'#' + t"></span>
                        <button type="button" class="weapon-tag-chip-remove"
                          @click="removeWeaponTag(weapon, tIndex)" title="Quitar tag">
                          <svg class="w-2.5 h-2.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M18 6 6 18"></path>
                            <path d="m6 6 12 12"></path>
                          </svg>
                        </button>
                      </span>
                    </template>
                    <input type="text" class="no-multiline weapon-tag-input text-xs" placeholder="Añadir etiqueta..."
                      @keydown.enter.prevent="addWeaponTag(weapon, $event)"
                      @blur="addWeaponTag(weapon, $event)" />
                  </div>
                </div>

              </div>

              <!-- COLUMNA DERECHA (8 cols): Combate integrado al tema, Pasivas y Lore -->
              <div class="lg:col-span-8 space-y-4">

                <!-- Parámetros de Combate (sin caja azul marino, 100% armonizado al tema) -->
                <div class="weapon-combat-module space-y-3">
                  <div class="weapon-damage-box">
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <div class="weapon-stat-tile-label !mb-0" style="color: var(--wiki-accent);">
                        <i data-lucide="swords" class="w-3.5 h-3.5"></i>
                        <span>Daño / Efecto principal</span>
                      </div>
                      <span class="text-[10px] font-mono opacity-55 hidden sm:inline" style="color: var(--wiki-text-muted);">
                        Shift+Enter para saltos de línea
                      </span>
                    </div>
                    <textarea class="weapon-damage-textarea" x-model="weapon.damage"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="Daño, tipo de ataque o efecto principal al golpear..."
                      rows="2"></textarea>
                  </div>

                  <!-- 3 Métricas en Fila Compacta -->
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div class="weapon-stat-tile">
                      <div class="weapon-stat-tile-label text-cyan-300">
                        <i data-lucide="target" class="w-3.5 h-3.5 text-cyan-400"></i>
                        <span>Alcance / Rango</span>
                      </div>
                      <input type="text" class="weapon-stat-tile-input" x-model="weapon.range"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Ej. Corto, 30 m..." />
                    </div>

                    <div class="weapon-stat-tile">
                      <div class="weapon-stat-tile-label text-sky-300">
                        <i data-lucide="refresh-cw" class="w-3.5 h-3.5 text-sky-400"></i>
                        <span>CD (Enfriamiento)</span>
                      </div>
                      <input type="text" class="weapon-stat-tile-input" x-model="weapon.cd"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Ej. Sin enfriamiento, 2 turnos..." />
                    </div>

                    <div class="weapon-stat-tile">
                      <div class="weapon-stat-tile-label text-purple-300">
                        <i data-lucide="clock" class="w-3.5 h-3.5 text-purple-400"></i>
                        <span>TD (Duración)</span>
                      </div>
                      <input type="text" class="weapon-stat-tile-input" x-model="weapon.td"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Ej. Instantáneo, 1 turno..." />
                    </div>
                  </div>
                </div>

                <!-- Propiedades Únicas y Pasivas -->
                <div class="space-y-1.5 pt-2.5 border-t-2 border-emerald-400/45">
                  <label class="form-label !mb-0 flex items-center gap-1.5 text-emerald-400">
                    <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
                    <span>Propiedades únicas y pasivas</span>
                  </label>
                  <textarea class="form-textarea text-xs" rows="2" x-model="weapon.properties"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Efectos pasivos, materiales o rasgos especiales..."></textarea>
                </div>

                <!-- Historia / Trasfondo del Artefacto -->
                <div class="pl-3 border-l-2 space-y-1.5" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent);">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="book-open" class="w-3.5 h-3.5" style="color: var(--wiki-accent);"></i>
                    <span>Descripción / Historia del arma o artefacto</span>
                  </label>
                  <textarea class="form-textarea text-xs min-h-[86px]" x-model="weapon.lore"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Aspecto, origen o historia de cómo consiguió este objeto..."></textarea>
                </div>

              </div>

            </div>

        </div>
      </div>
    </template>
  </div>

  <!-- ════ MODAL CYBER COLOR PICKER PARA COLOR DE AURA DEL ARMA ════ -->
  <div id="weapon-color-picker-modal"
    x-show="colorPickerWeaponId !== null"
    x-cloak
    @click.self="closeWeaponColorPicker()"
    @keydown.escape.window="if (colorPickerWeaponId !== null && !window._wimsfEyeDropperActive) closeWeaponColorPicker()"
    class="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm no-print"
    role="dialog" aria-modal="true" aria-label="Selector de color de aura de arma">
    <div
      data-protect-contrast="true"
      x-data="cyberColorPicker({
        label: 'Color de Aura',
        defaultColor: '#38bdf8',
        value: () => activeColorWeapon ? $store.app.getWeaponRarityColor(activeColorWeapon) : '#38bdf8',
        onSelect: (hex) => {
          if (colorPickerWeaponId) {
            $store.characters.setWeaponRarityColor(colorPickerWeaponId, hex);
          }
          closeWeaponColorPicker();
        },
        swatches: raritySwatches
      })"
      x-init="$watch('colorPickerWeaponId', (id) => {
        if (id) {
          open();
        } else {
          close();
        }
      })"
      @click.stop
      class="cyber-color-popover w-80 max-w-[94vw] p-4 rounded-2xl flex flex-col gap-3 bg-[#0b0e14]/98 backdrop-blur-xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.98)]">

      <!-- Encabezado -->
      <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-6 h-6 rounded-full border border-white/60 shadow-inner shrink-0"
            data-swatch data-protect-circle data-protect-radius
            :style="\`background-color: \${currentHex};\`"></span>
          <div class="min-w-0">
            <span class="text-xs font-semibold text-white tracking-wide font-sans block leading-tight">Color de Aura</span>
            <span class="text-[10px] font-mono text-slate-400 truncate block"
              x-text="activeColorWeapon?.name || 'Arma / Artefacto'"></span>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button"
            @click="if (colorPickerWeaponId) { $store.characters.setWeaponRarityColor(colorPickerWeaponId, ''); } closeWeaponColorPicker();"
            class="text-[11px] font-medium font-sans text-white/75 hover:text-white px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
            title="Restablecer al color automático según la rareza">Auto</button>
          <button type="button" @click="closeWeaponColorPicker()"
            class="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Cerrar (Esc)">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>
      </div>

      <!-- Cuadro 2D: Saturación y Brillo (SV Box) -->
      <div class="w-full h-32 rounded-lg relative overflow-hidden cursor-crosshair border border-white/20 select-none touch-none"
        :style="\`background-color: hsl(\${h}, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent);\`"
        @pointerdown="handleSvPointerDown($event)">
        <div class="absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.9),0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent"
          data-protect-circle data-protect-radius
          :style="\`left: \${s}%; top: \${100 - v}%;\`"></div>
      </div>

      <!-- Barra Horizontal: Hue (Tono 0 - 360°) -->
      <div class="flex flex-col gap-1">
        <div class="flex items-center justify-between text-[10px] text-white/50 font-mono">
          <span>Tono</span>
          <span x-text="\`\${h}°\`"></span>
        </div>
        <div class="w-full h-3.5 rounded-full relative cursor-pointer border border-black/70 select-none touch-none"
          style="background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%);"
          @pointerdown="handleHuePointerDown($event)">
          <div class="absolute top-1/2 -translate-y-1/2 w-4.5 h-4.5 rounded-full bg-white border border-black/80 shadow-[0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 pointer-events-none"
            data-protect-circle data-protect-radius
            :style="\`left: \${(h / 360) * 100}%;\`"></div>
        </div>
      </div>

      <!-- Fila de Inputs Multimodo (HEX / RGB / HSL) + Pipeta + Copiar -->
      <div class="flex items-center gap-1.5 p-1 rounded-xl bg-[#06080d] border border-white/15">
        <!-- Modo HEX -->
        <div x-show="mode === 'hex'" class="flex-1 flex items-center gap-1.5 px-2">
          <span class="text-[10px] font-mono font-bold text-amber-400 select-none">HEX</span>
          <input type="text" class="w-full px-1.5 py-0.5 rounded bg-transparent border-none text-xs font-mono font-bold text-white focus:outline-none text-center"
            maxlength="7"
            x-model="hexInput"
            @input="onHexInput($event)"
            @keydown.enter.prevent="applyColor()"
            spellcheck="false" />
        </div>

        <!-- Modo RGB -->
        <div x-show="mode === 'rgb'" class="flex-1 flex items-center justify-between gap-1 px-1">
          <div class="flex flex-col items-center flex-1">
            <input type="number" min="0" max="255" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
              x-model.number="rgbR" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
            <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">R</span>
          </div>
          <div class="flex flex-col items-center flex-1">
            <input type="number" min="0" max="255" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
              x-model.number="rgbG" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
            <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">G</span>
          </div>
          <div class="flex flex-col items-center flex-1">
            <input type="number" min="0" max="255" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
              x-model.number="rgbB" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
            <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">B</span>
          </div>
        </div>

        <!-- Modo HSL -->
        <div x-show="mode === 'hsl'" class="flex-1 flex items-center justify-between gap-1 px-1">
          <div class="flex flex-col items-center flex-1">
            <input type="number" min="0" max="360" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
              x-model.number="hslH" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
            <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">H°</span>
          </div>
          <div class="flex flex-col items-center flex-1">
            <input type="number" min="0" max="100" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
              x-model.number="hslS" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
            <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">S%</span>
          </div>
          <div class="flex flex-col items-center flex-1">
            <input type="number" min="0" max="100" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
              x-model.number="hslL" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
            <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">L%</span>
          </div>
        </div>

        <!-- Cuentagotas -->
        <button type="button" @click="pickWithEyeDropper()"
          class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-amber-300 transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
          title="Cuentagotas: Tomar color de la pantalla">
          <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
        </button>

        <!-- Copiar -->
        <button type="button" @click="copyColor()"
          class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
          title="Copiar código actual">
          <i data-lucide="copy" class="w-3.5 h-3.5"></i>
        </button>

        <!-- Cambiar modo -->
        <button type="button" @click="cycleMode()"
          class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
          title="Cambiar formato: HEX / RGB / HSL">
          <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
        </button>
      </div>

      <!-- Paleta de Colores Rápidos (Rarezas + Acentos) -->
      <div class="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-white/10">
        <template x-for="swatch in swatches" :key="swatch.color">
          <button type="button" data-swatch data-protect-circle data-protect-radius
            class="w-5 h-5 rounded-full border border-black/50 hover:scale-125 transition-transform cursor-pointer shadow-sm"
            :style="\`background-color: \${swatch.color};\`"
            :title="swatch.title"
            @click.prevent="setFromHex(swatch.color, true)"></button>
        </template>
      </div>

      <!-- Botón Aplicar Color -->
      <button type="button" @click="applyColor()"
        class="w-full py-2 px-3 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-500/60 text-amber-300 hover:text-white text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm mt-0.5">
        <i data-lucide="check" class="w-3.5 h-3.5 stroke-[2.5]"></i>
        <span>Aplicar Color</span>
      </button>
    </div>
  </div>

</div>
`;
}
