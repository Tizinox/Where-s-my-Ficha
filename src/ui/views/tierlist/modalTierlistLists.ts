/**
 * @file src/ui/views/tierlist/modalTierlistLists.ts
 * Modal de Mis Listas: centrado en cambiar y crear listas de forma directa y sin sobrecarga visual.
 */

export function renderModalTierlistLists(): string {
  return `<!-- Modal de Gestión de Múltiples Tier Lists -->
<div id="tierlist-lists-modal"
  x-data="{
    showCreateForm: false,
    openMenuListId: null,
    menuLeft: 0,
    menuTop: 0,
    get activeMenuList() {
      if (!this.openMenuListId) return null;
      return (this.$store.tierlist.lists || []).find(l => l.id === this.openMenuListId) || null;
    },
    positionListMenu(btnEl) {
      if (!btnEl) return;
      const r = btnEl.getBoundingClientRect();
      const menuEl = this.$refs.listActionsMenu;
      const gap = 6;
      const margin = 12;
      const menuW = (menuEl && menuEl.offsetWidth) || 208;
      const menuH = (menuEl && menuEl.offsetHeight) || 215;
      const left = Math.max(margin, Math.min(r.right - menuW, window.innerWidth - menuW - margin));
      const spaceBelow = window.innerHeight - r.bottom - margin;
      const spaceAbove = r.top - margin;
      const top = (spaceBelow >= menuH + gap || spaceBelow >= spaceAbove)
        ? Math.max(margin, Math.min(r.bottom + gap, window.innerHeight - menuH - margin))
        : Math.max(margin, r.top - menuH - gap);
      this.menuLeft = Math.round(left);
      this.menuTop = Math.round(top);
    },
    toggleListMenu(listId, btnEl) {
      if (this.openMenuListId === listId) {
        this.openMenuListId = null;
        return;
      }
      this.openMenuListId = listId;
      this.positionListMenu(btnEl);
      this.$nextTick(() => {
        this.positionListMenu(btnEl);
        this.$store.tierlist.refreshIcons?.();
      });
    },
    closeListMenu() {
      this.openMenuListId = null;
    }
  }"
  x-effect="if (!$store.tierlist.showListsModal) { showCreateForm = false; openMenuListId = null; }"
  class="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
  x-show="$store.tierlist.showListsModal" x-cloak
  @keydown.escape.window="if (!$store.tierlist.showIconPickerModal && !$store.app.showCropper) $store.tierlist.closeListsModal()"
  @resize.window="closeListMenu()"
  @click.self="if (openMenuListId) { closeListMenu(); } else { $store.tierlist.closeListsModal(); }"
  role="dialog" aria-modal="true" aria-labelledby="tierlist-lists-modal-title">

  <div
    data-protect-contrast="true"
    class="relative w-full max-w-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
    style="background-color: var(--bg-panel, #14161d); border-color: var(--border-custom, rgba(255,255,255,0.14)); color: var(--text-primary, #f1f5f9);">

    <!-- Cabecera limpia con acción principal directa (+ Nueva lista) -->
    <div class="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
      style="border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, #1c1f28);">
      <div class="flex items-center gap-2.5 min-w-0">
        <h3 id="tierlist-lists-modal-title"
          class="font-title text-lg font-bold uppercase tracking-wide truncate"
          style="color: var(--text-primary, #ffffff);">
          Mis Listas
        </h3>
        <span class="text-[11px] font-mono px-2 py-0.5 border shrink-0"
          style="border-color: var(--border-subtle, rgba(255,255,255,0.12)); color: var(--text-secondary, #94a3b8);"
          x-text="$store.tierlist.lists.length"></span>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button"
          @click="closeListMenu(); showCreateForm = !showCreateForm; if (showCreateForm) $nextTick(() => $refs.newListTitleInput?.focus())"
          class="wiki-flat-btn text-xs py-1.5 px-2.5 font-semibold cursor-pointer inline-flex items-center gap-1.5"
          :class="showCreateForm ? '' : 'is-primary'">
          <span class="text-sm font-bold leading-none" x-text="showCreateForm ? '×' : '+'"></span>
          <span x-text="showCreateForm ? 'Cancelar' : 'Nueva lista'"></span>
        </button>

        <button type="button" @click="$store.tierlist.closeListsModal()"
          class="wiki-flat-btn !p-1.5"
          title="Cerrar (Esc)" aria-label="Cerrar Mis Listas">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>
    </div>

    <!-- Formulario compacto bajo demanda para crear una nueva lista (sin x-collapse para evitar bloqueos de cierre en Alpine) -->
    <div x-show="showCreateForm" x-cloak
      class="px-5 py-4 border-b space-y-3 shrink-0"
      style="border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, #181b24);">

      <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div class="sm:col-span-5 space-y-1">
          <label class="block text-[11px] font-mono uppercase tracking-wider"
            style="color: var(--text-secondary, #94a3b8);">
            Nombre de la lista
          </label>
          <input type="text" x-ref="newListTitleInput"
            x-model="$store.tierlist.newListForm.title"
            @keydown.enter.prevent="$store.tierlist.createTierList(); showCreateForm = false"
            placeholder="Ej: Villanos, Arc 1, Fuerza..."
            class="souls-input no-multiline text-xs w-full !py-2" />
        </div>

        <div class="sm:col-span-3 space-y-1">
          <label class="block text-[11px] font-mono uppercase tracking-wider"
            style="color: var(--text-secondary, #94a3b8);">
            Plantilla
          </label>
          <select x-model="$store.tierlist.newListForm.templateId"
            class="souls-select text-xs w-full !py-2 cursor-pointer"
            title="Estructura inicial de rangos">
            <template x-for="tpl in $store.tierlist.tierTemplates" :key="tpl.id">
              <option :value="tpl.id" x-text="tpl.name"></option>
            </template>
          </select>
        </div>

        <div class="sm:col-span-2 space-y-1">
          <label class="block text-[11px] font-mono uppercase tracking-wider"
            style="color: var(--text-secondary, #94a3b8);">
            Ícono
          </label>
          <select x-model="$store.tierlist.newListForm.icon"
            class="souls-select text-xs w-full !py-2 cursor-pointer">
            <template x-for="ic in $store.tierlist.availableIcons" :key="ic.id">
              <option :value="ic.id" x-text="ic.label"></option>
            </template>
          </select>
        </div>

        <div class="sm:col-span-2">
          <button type="button"
            @click="$store.tierlist.createTierList(); showCreateForm = false"
            class="souls-btn souls-btn-primary text-xs w-full py-2 font-semibold justify-center cursor-pointer">
            Crear
          </button>
        </div>
      </div>

      <div class="flex items-center gap-5 text-xs flex-wrap pt-0.5" style="color: var(--text-secondary, #cbd5e1);">
        <label class="inline-flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" x-model="$store.tierlist.newListForm.includeRegistered"
            class="rounded bg-black/50 border-white/25 cursor-pointer" />
          <span>Incluir mis fichas</span>
        </label>

        <label class="inline-flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" x-model="$store.tierlist.newListForm.includeGuests"
            class="rounded bg-black/50 border-white/25 cursor-pointer" />
          <span>Incluir invitados</span>
        </label>
      </div>
    </div>

    <!-- Cuerpo Principal: Tus Listas primero, limpias y directas -->
    <div class="p-4 sm:p-5 space-y-2 overflow-y-auto flex-1 custom-scrollbar"
      @scroll.passive="closeListMenu()">
      <template x-for="list in $store.tierlist.lists" :key="list.id">
        <div
          class="group/item px-3.5 py-3 border transition-colors flex items-center justify-between gap-3 relative"
          :style="$store.tierlist.activeListId === list.id
            ? 'border-color: var(--wiki-accent, var(--accent)); background-color: var(--wiki-accent-dim, rgba(200,170,110,0.1));'
            : 'border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, rgba(255,255,255,0.02));'">

          <!-- Info de la lista (clic para activar) -->
          <div class="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
            @click="closeListMenu(); $store.tierlist.switchTierList(list.id)">

            <!-- Ícono / Miniatura (en modo edición permite cambiar la foto/ícono con 1 clic) -->
            <div class="w-10 h-10 flex items-center justify-center shrink-0 border overflow-hidden relative group/lthumb"
              @click="if ($store.tierlist.editingListId === list.id) { $event.stopPropagation(); $store.tierlist.openIconPickerForList(list.id); }"
              :title="$store.tierlist.editingListId === list.id ? 'Cambiar foto o ícono de esta Tier List' : ''"
              :style="$store.tierlist.activeListId === list.id || $store.tierlist.editingListId === list.id
                ? 'border-color: var(--wiki-accent, var(--accent)); color: var(--wiki-accent, var(--accent)); background-color: rgba(0,0,0,0.35);'
                : 'border-color: var(--border-subtle, rgba(255,255,255,0.12)); color: var(--text-secondary, #cbd5e1); background-color: rgba(0,0,0,0.35);'">
              <template x-if="list.customIconUrl">
                <div class="w-full h-full overflow-hidden flex items-center justify-center absolute inset-0">
                  <img :src="list.customIconUrl" class="w-full h-full pointer-events-none"
                    :style="$store.tierlist.getCustomIconStyle(list)" alt="" />
                </div>
              </template>
              <template x-if="!list.customIconUrl">
                <i :data-lucide="list.icon || 'trophy'" class="w-4 h-4"></i>
              </template>
              <template x-if="$store.tierlist.editingListId === list.id">
                <span class="absolute inset-0 bg-black/60 flex items-center justify-center text-white transition-opacity hover:bg-black/75 cursor-pointer">
                  <i data-lucide="camera" class="w-4 h-4"></i>
                </span>
              </template>
            </div>

            <!-- Título y resumen mínimo -->
            <div class="min-w-0 flex-1">
              <!-- Renombrado inline (plano, sin marcos ni cajas alrededor del input ni botones) -->
              <template x-if="$store.tierlist.editingListId === list.id">
                <div class="flex items-center gap-1" @click.stop>
                  <input type="text" x-model="$store.tierlist.editingListTitleInput"
                    @keydown.enter.prevent="$store.tierlist.saveRenameList(list.id)"
                    @keydown.escape.prevent="$store.tierlist.cancelRenameList()"
                    placeholder="Nombre de la lista..."
                    class="no-multiline bg-transparent border-0 border-b border-white/25 focus:border-[var(--wiki-accent)] focus:outline-none px-0 py-1 text-sm font-semibold w-full max-w-xs"
                    style="color: var(--text-primary, #ffffff);" />
                  <button type="button" @click.stop="$store.tierlist.openIconPickerForList(list.id)"
                    class="wiki-flat-btn !p-1.5" title="Cambiar foto o ícono de esta lista"
                    data-list-edit-photo="true">
                    <i data-lucide="camera" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" @click.stop="$store.tierlist.saveRenameList(list.id)"
                    class="wiki-flat-btn is-primary !p-1.5" title="Guardar nombre">
                    <i data-lucide="check" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" @click.stop="$store.tierlist.cancelRenameList()"
                    class="wiki-flat-btn !p-1.5" title="Cancelar">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </template>

              <!-- Vista normal -->
              <template x-if="$store.tierlist.editingListId !== list.id">
                <div class="space-y-0.5">
                  <div class="flex items-center gap-2 min-w-0">
                    <h4 class="font-title text-sm sm:text-base font-bold uppercase tracking-wide truncate"
                      style="color: var(--text-primary, #ffffff);"
                      x-text="list.title || 'Sin Título'"></h4>
                    <span x-show="$store.tierlist.activeListId === list.id"
                      class="px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase border shrink-0"
                      style="border-color: var(--wiki-accent, var(--accent)); color: var(--wiki-accent, var(--accent));">
                      Activa
                    </span>
                  </div>
                  <div class="flex items-center gap-2 text-[11px] font-mono flex-wrap"
                    style="color: var(--text-secondary, #94a3b8);">
                    <span x-text="\`\${(list.tiers || []).length} rangos\`"></span>
                    <span>·</span>
                    <span x-text="\`\${(list.tiers || []).reduce((acc, t) => acc + (t.characterIds || []).length, 0)} clasificados\`"></span>
                    <template x-if="list.templateCharacters && list.templateCharacters.length > 0">
                      <span x-text="\`· \${list.templateCharacters.length} plantilla\`"></span>
                    </template>
                  </div>
                </div>
              </template>
            </div>
          </div>

          <!-- Acciones compactas planas (sin marco): Editar nombre/foto + Menú (⋯) -->
          <div class="flex items-center gap-0.5 shrink-0" @click.stop>
            <button type="button"
              @click="closeListMenu(); $store.tierlist.startRenameList(list.id, list.title); $nextTick(() => $store.tierlist.refreshIcons?.())"
              class="wiki-flat-btn !p-1.5 opacity-75 hover:opacity-100"
              title="Editar nombre y foto">
              <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
            </button>

            <button type="button"
              @click.stop="toggleListMenu(list.id, $el)"
              class="wiki-flat-btn !p-1.5"
              :class="openMenuListId === list.id ? 'opacity-100 is-primary' : 'opacity-75 hover:opacity-100'"
              :aria-expanded="openMenuListId === list.id ? 'true' : 'false'"
              aria-haspopup="menu"
              title="Más opciones" aria-label="Más opciones de lista">
              <i data-lucide="more-horizontal" class="w-3.5 h-3.5"></i>
            </button>
          </div>

        </div>
      </template>
    </div>

    <!-- Pie discreto: Importaciones secundarias a la izquierda, Cerrar a la derecha -->
    <div class="px-5 py-3 border-t flex items-center justify-between gap-3 flex-wrap shrink-0"
      style="border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, #181b24);">
      <div class="flex items-center gap-2 flex-wrap">
        <button type="button"
          @click="$store.tierlist.closeListsModal(); $store.tierlist.openTierMakerModal()"
          class="souls-btn text-[11px] py-1.5 px-2.5 cursor-pointer inline-flex items-center gap-1.5"
          title="Importar plantilla desde URL de TierMaker o TierBuddy">
          <i data-lucide="globe" class="w-3.5 h-3.5"></i>
          <span>TierMaker / TierBuddy</span>
        </button>

        <label class="souls-btn text-[11px] py-1.5 px-2.5 cursor-pointer inline-flex items-center gap-1.5"
          title="Importar una Tier List guardada en archivo .json">
          <i data-lucide="upload" class="w-3.5 h-3.5"></i>
          <span>Importar JSON</span>
          <input type="file" accept=".json" class="hidden" @change="$store.tierlist.importTierListFromJson($event)" />
        </label>
      </div>

      <button type="button" @click="$store.tierlist.closeListsModal()"
        class="souls-btn text-xs py-1.5 px-3.5 cursor-pointer">
        Cerrar
      </button>
    </div>

  </div>

  <!-- Menú contextual flotante (fuera del contenedor con overflow/clip-path para evitar recortes) -->
  <menu
    x-ref="listActionsMenu"
    x-show="!!activeMenuList"
    x-cloak
    @click.outside="closeListMenu()"
    role="menu"
    data-protect-contrast="true"
    class="custom-dropdown-menu m-0 list-none w-52 p-1.5 border shadow-2xl space-y-0.5 text-xs"
    style="position: fixed; right: auto; bottom: auto; max-height: calc(100vh - 24px); background-color: var(--bg-panel, #12141b); border-color: var(--border-custom, rgba(255,255,255,0.18));"
    :style="{ left: menuLeft + 'px', top: menuTop + 'px' }">

    <button type="button" role="menuitem"
      @click="if (activeMenuList) $store.tierlist.toggleListIncludeRegistered(activeMenuList.id)"
      class="w-full text-left px-2.5 py-1.5 flex items-center justify-between gap-2 hover:bg-white/5 cursor-pointer"
      style="color: var(--text-primary, #f1f5f9);">
      <span>Mostrar mis fichas</span>
      <span class="text-[10px] font-mono font-bold shrink-0"
        :style="activeMenuList && activeMenuList.includeRegistered !== false ? 'color: var(--wiki-accent, var(--accent));' : 'color: var(--text-secondary);'"
        x-text="activeMenuList && activeMenuList.includeRegistered !== false ? 'SÍ' : 'NO'"></span>
    </button>

    <button type="button" role="menuitem"
      @click="if (activeMenuList) $store.tierlist.toggleListIncludeGuests(activeMenuList.id)"
      class="w-full text-left px-2.5 py-1.5 flex items-center justify-between gap-2 hover:bg-white/5 cursor-pointer"
      style="color: var(--text-primary, #f1f5f9);">
      <span>Mostrar invitados</span>
      <span class="text-[10px] font-mono font-bold shrink-0"
        :style="activeMenuList && activeMenuList.includeGuests !== false ? 'color: var(--wiki-accent, var(--accent));' : 'color: var(--text-secondary);'"
        x-text="activeMenuList && activeMenuList.includeGuests !== false ? 'SÍ' : 'NO'"></span>
    </button>

    <div class="my-1 border-t" style="border-color: var(--border-subtle, rgba(255,255,255,0.1));"></div>

    <button type="button" role="menuitem"
      @click="if (activeMenuList) { $store.tierlist.duplicateTierList(activeMenuList.id); closeListMenu(); }"
      class="w-full text-left px-2.5 py-1.5 flex items-center gap-2 hover:bg-white/5 cursor-pointer"
      style="color: var(--text-primary, #f1f5f9);">
      <i data-lucide="copy" class="w-3.5 h-3.5 opacity-75 shrink-0"></i>
      <span>Duplicar</span>
    </button>

    <button type="button" role="menuitem"
      @click="if (activeMenuList) { $store.tierlist.openExportJsonModal(activeMenuList.id); closeListMenu(); }"
      class="w-full text-left px-2.5 py-1.5 flex items-center gap-2 hover:bg-white/5 cursor-pointer"
      style="color: var(--text-primary, #f1f5f9);">
      <i data-lucide="download" class="w-3.5 h-3.5 opacity-75 shrink-0"></i>
      <span>Exportar JSON</span>
    </button>

    <div class="my-1 border-t" style="border-color: var(--border-subtle, rgba(255,255,255,0.1));"></div>

    <button type="button" role="menuitem"
      @click="if (activeMenuList) { $store.tierlist.deleteTierList(activeMenuList.id); closeListMenu(); }"
      :disabled="$store.tierlist.lists.length <= 1"
      class="w-full text-left px-2.5 py-1.5 flex items-center gap-2 text-rose-400 hover:bg-rose-500/10 cursor-pointer disabled:opacity-30 disabled:pointer-events-none">
      <i data-lucide="trash-2" class="w-3.5 h-3.5 shrink-0"></i>
      <span>Eliminar</span>
    </button>
  </menu>
</div>
`;
}
