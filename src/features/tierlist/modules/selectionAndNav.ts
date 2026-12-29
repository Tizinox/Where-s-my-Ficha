/**
 * @file src/features/tierlist/modules/selectionAndNav.ts
 * Colapso de rangos, asignación/reordenación, selección múltiple, navegación 2D WASD/Flechas y estilos dinámicos.
 */

import { ls } from '@core/db/storage.ts';
import { DEFAULT_TIERS, TIER_TEMPLATES, buildTiersFromTemplate } from '../constants.js';
import { pointerDragRuntime } from './dragAndPointer.ts';
import type { TierListStoreContext } from './types.ts';

function normalizeTierSearchText(val: any): string {
  return String(val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function createTierlistSelectionAndNavMethods(Alpine: any): Record<string, any> & ThisType<TierListStoreContext> {
  return {


    // ── Colapso y Plegado de Rangos (Achicar / Expandir) ─────────────
    isTierCollapsed(tierId: any) {
      const tier = (this.tiers || []).find((t: any) => t.id === tierId);
      return Boolean(tier?.collapsed);
    },


    toggleTierCollapse(tierId: any) {
      const tier = (this.tiers || []).find((t: any) => t.id === tierId);
      if (!tier) return;
      tier.collapsed = !tier.collapsed;
      this.saveState();
      this.refreshIcons();
    },


    setTierCollapse(tierId: any, collapsed: any) {
      const tier = (this.tiers || []).find((t: any) => t.id === tierId);
      if (!tier) return;
      tier.collapsed = Boolean(collapsed);
      this.saveState();
      this.refreshIcons();
    },


    get areAllTiersCollapsed() {
      if (!this.tiers || this.tiers.length === 0) return false;
      return this.tiers.every((t: any) => Boolean(t.collapsed));
    },


    collapseAllTiers(collapsed = true) {
      if (!this.tiers) return;
      this.tiers.forEach((t: any) => {
        t.collapsed = Boolean(collapsed);
      });
      this.saveState();
      this.refreshIcons();
    },


    toggleCollapseAllTiers() {
      const target = !this.areAllTiersCollapsed;
      this.collapseAllTiers(target);
    },


    getCharacterAvatar(char: any) {
      if (!char) return null;
      if (char.basics?.useIconForPfp) {
        return char.basics?.iconDataUrl || char.basics?.avatarDataUrl || null;
      }
      return char.basics?.avatarDataUrl || char.basics?.iconDataUrl || null;
    },


    removeTier(tierId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      const count = tier?.characterIds?.length || 0;
      this.tiers = this.tiers.filter((t: any) => t.id !== tierId);
      this.saveState();
      if (count > 0) {
        Alpine.store('app')?.toast?.(`Nivel eliminado. ${count} personaje(s) regresaron al banco disponible.`, 'info');
      }
      this.refreshIcons();
    },


    moveTier(tierId: any, direction: any) {
      this.pushUndoSnapshot('Mover rango');
      const idx = this.tiers.findIndex((t: any) => t.id === tierId);
      if (idx === -1) return;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= this.tiers.length) return;
      const [item] = this.tiers.splice(idx, 1);
      this.tiers.splice(targetIdx, 0, item);
      this.saveState();
      this.refreshIcons();
    },


    reorderTierById(sourceTierId: any, targetTierId: any, side: 'before' | 'after' = 'before') {
      if (!sourceTierId || !targetTierId || sourceTierId === targetTierId) return false;
      const fromIdx = this.tiers.findIndex((t: any) => t.id === sourceTierId);
      const rawToIdx = this.tiers.findIndex((t: any) => t.id === targetTierId);
      if (fromIdx === -1 || rawToIdx === -1) return false;

      let insertIdx = side === 'after' ? rawToIdx + 1 : rawToIdx;
      if (fromIdx < insertIdx) insertIdx -= 1;
      if (insertIdx === fromIdx) return false;

      this.pushUndoSnapshot('Reordenar rangos');
      const [moved] = this.tiers.splice(fromIdx, 1);
      this.tiers.splice(insertIdx, 0, moved);
      this.saveState();
      this.refreshIcons();
      return true;
    },


    insertTierRelative(tierId: any, position: 'above' | 'below' = 'below') {
      const idx = this.tiers.findIndex((t: any) => t.id === tierId);
      if (idx === -1) return null;
      this.pushUndoSnapshot(position === 'above' ? 'Insertar rango arriba' : 'Insertar rango abajo');
      const refTier = this.tiers[idx];
      const baseColor = refTier?.solidColor || (refTier?.color && !String(refTier.color).includes('gradient') ? refTier.color : '#3b82f6');
      const newTier = {
        id: `tier_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        label: 'NUEVO',
        color: baseColor,
        colorType: 'solid',
        solidColor: baseColor,
        color1: baseColor,
        color2: '#00c9a7',
        gradientDir: 'to bottom',
        collapsed: false,
        characterIds: []
      };
      const insertAt = position === 'above' ? idx : idx + 1;
      this.tiers.splice(insertAt, 0, newTier);
      this.saveState();
      Alpine.store('app')?.toast?.(
        position === 'above' ? `Nuevo rango insertado arriba de ${refTier?.label || 'este nivel'}.` : `Nuevo rango insertado debajo de ${refTier?.label || 'este nivel'}.`,
        'success'
      );
      this.refreshIcons();
      return newTier;
    },


    duplicateTier(tierId: any) {
      const idx = this.tiers.findIndex((t: any) => t.id === tierId);
      if (idx === -1) return null;
      const src = this.tiers[idx];
      this.pushUndoSnapshot(`Duplicar rango ${src?.label || ''}`);
      const copy = {
        ...JSON.parse(JSON.stringify(src)),
        id: `tier_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        label: `${(src?.label || 'RANGO').trim()} 2`,
        collapsed: false,
        characterIds: []
      };
      this.tiers.splice(idx + 1, 0, copy);
      this.saveState();
      Alpine.store('app')?.toast?.(`Rango "${src?.label || 'Rango'}" duplicado.`, 'success');
      this.refreshIcons();
      return copy;
    },


    applyTierTemplate(templateId: string) {
      const tpl = TIER_TEMPLATES.find((t: any) => t.id === templateId);
      if (!tpl) return;
      this.pushUndoSnapshot(`Plantilla ${tpl.name}`);
      this.tiers = buildTiersFromTemplate(templateId);
      this.activeTargetTierId = null;
      this.saveState();
      Alpine.store('app')?.toast?.(`Plantilla «${tpl.name}» aplicada (${tpl.summary}).`, 'success');
      this.refreshIcons();
    },


    confirmApplyTierTemplate(templateId: string) {
      const tpl = TIER_TEMPLATES.find((t: any) => t.id === templateId);
      if (!tpl) return;
      const rankedCount = this.assignedCount || 0;
      if (rankedCount === 0) {
        this.applyTierTemplate(templateId);
        return;
      }
      this.openConfirm({
        title: `¿Aplicar plantilla ${tpl.name}?`,
        message: `Los rangos actuales se cambiarán a: ${tpl.summary}.`,
        submessage: `${rankedCount} operativo(s) clasificados volverán al banco (puedes deshacer con Ctrl+Z).`,
        confirmText: 'Aplicar plantilla',
        confirmType: 'warning',
        icon: 'layers',
        onConfirm: () => {
          this.applyTierTemplate(templateId);
        }
      });
    },


    // ── Notas breves opcionales por operativo (por lista) ────────────
    getCharacterNote(charId: any): string {
      if (!charId || !this.currentList?.characterNotes) return '';
      return String(this.currentList.characterNotes[charId] || '');
    },


    setCharacterNote(charId: any, rawNote: any) {
      if (!charId || !this.currentList) return;
      if (!this.currentList.characterNotes || typeof this.currentList.characterNotes !== 'object') {
        this.currentList.characterNotes = {};
      }
      const cleaned = String(rawNote || '').replace(/[\r\n]+/g, ' ').slice(0, 120);
      const trimmed = cleaned.trim();
      if (trimmed) {
        this.currentList.characterNotes[charId] = cleaned;
      } else {
        delete this.currentList.characterNotes[charId];
      }
      this.currentList.characterNotes = { ...this.currentList.characterNotes };
      this.saveState();
    },


    // ── Búsqueda sincronizada sobre el Tablero ───────────────────────
    isBoardSearchActive(): boolean {
      return normalizeTierSearchText(this.searchQuery).length > 0;
    },


    doesCharacterMatchSearch(char: any): boolean {
      const q = normalizeTierSearchText(this.searchQuery);
      if (!q) return true;
      if (!char) return false;
      const haystack = [
        char.name,
        char.role,
        char.basics?.fullName,
        char.basics?.nickname,
        char.basics?.role,
        this.getCharacterNote(char.id)
      ].map(normalizeTierSearchText).join(' ');
      return haystack.includes(q);
    },


    get boardSearchMatchCount(): number {
      if (!this.isBoardSearchActive()) return 0;
      let count = 0;
      for (const tier of (this.tiers || [])) {
        const chars = this.getTierCharacters(tier.id) || [];
        for (const c of chars) {
          if (this.doesCharacterMatchSearch(c)) count++;
        }
      }
      return count;
    },


    jumpToFirstBoardSearchMatch() {
      if (!this.isBoardSearchActive() || typeof document === 'undefined') return;
      for (const tier of (this.tiers || [])) {
        const chars = this.getTierCharacters(tier.id) || [];
        const match = chars.find((c: any) => this.doesCharacterMatchSearch(c));
        if (match) {
          if (tier.collapsed) {
            tier.collapsed = false;
            this.saveState();
          }
          setTimeout(() => {
            const safeId = String(match.id).replace(/"/g, '\\"');
            const el = document.querySelector(`#tierlist-render-board [data-board-char-id="${safeId}"]`);
            el?.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          }, 40);
          return;
        }
      }
    },


    // ── Micro-animación de aterrizaje al clasificar tokens ───────────
    _markRecentlyAssigned(charIds: string[]) {
      if (!Array.isArray(charIds) || charIds.length === 0) return;
      const next = { ...(this.recentlyAssignedCharIds || {}) };
      const now = Date.now();
      charIds.forEach((id) => {
        if (id) next[id] = now;
      });
      this.recentlyAssignedCharIds = next;
      setTimeout(() => {
        const curr = { ...(this.recentlyAssignedCharIds || {}) };
        let changed = false;
        charIds.forEach((id) => {
          if (curr[id] === now) {
            delete curr[id];
            changed = true;
          }
        });
        if (changed) this.recentlyAssignedCharIds = curr;
      }, 360);
    },


    isRecentlyAssigned(charId: any): boolean {
      return Boolean(charId && this.recentlyAssignedCharIds && this.recentlyAssignedCharIds[charId]);
    },


    openTierEditor(tierId: any) {
      this.colorPickerTierId = tierId;
      this.refreshIcons();
    },


    closeTierEditor() {
      this.colorPickerTierId = null;
    },


    get activeEditingTier() {
      return this.tiers.find((t: any) => t.id === this.colorPickerTierId) || null;
    },


    updateTierLabel(tierId: any, newLabel: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (tier && typeof newLabel === 'string') {
        tier.label = newLabel.toUpperCase();
        this.saveState();
      }
    },


    setTierColor(tierId: any, color: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (tier) {
        tier.colorType = 'solid';
        tier.solidColor = color;
        tier.color = color;
        this.saveState();
      }
    },


    setTierGradient(tierId: any, fromColor: any, toColor: any, dir = 'to bottom') {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (tier) {
        tier.colorType = 'gradient';
        tier.color1 = fromColor;
        tier.color2 = toColor;
        tier.gradientDir = dir;
        tier.color = `linear-gradient(${dir}, ${fromColor}, ${toColor})`;
        this.saveState();
      }
    },


    setTierColorType(tierId: any, type: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier) return;
      tier.colorType = type;
      if (type === 'solid') {
        const solid = tier.solidColor || (tier.color && !tier.color.includes('gradient') ? tier.color : (tier.color1 && !tier.color1.includes('gradient') ? tier.color1 : '#ef4444'));
        tier.solidColor = solid;
        tier.color = solid;
      } else {
        const c1 = tier.color1 || tier.solidColor || (tier.color && !tier.color.includes('gradient') ? tier.color : '#0b4f6c');
        const c2 = tier.color2 || '#00c9a7';
        const dir = tier.gradientDir || 'to bottom';
        tier.color1 = c1;
        tier.color2 = c2;
        tier.gradientDir = dir;
        tier.color = `linear-gradient(${dir}, ${c1}, ${c2})`;
      }
      this.saveState();
    },


    updateTierGradientColor(tierId: any, index: any, newColor: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier) return;
      if (index === 1) tier.color1 = newColor;
      if (index === 2) tier.color2 = newColor;
      tier.colorType = 'gradient';
      const c1 = tier.color1 || '#0b4f6c';
      const c2 = tier.color2 || '#00c9a7';
      const dir = tier.gradientDir || 'to bottom';
      tier.color = `linear-gradient(${dir}, ${c1}, ${c2})`;
      this.saveState();
    },


    setTierGradientDir(tierId: any, dir: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier) return;
      tier.gradientDir = dir;
      tier.colorType = 'gradient';
      const c1 = tier.color1 || '#0b4f6c';
      const c2 = tier.color2 || '#00c9a7';
      tier.color = `linear-gradient(${dir}, ${c1}, ${c2})`;
      this.saveState();
    },


    clearTier(tierId: any) {
      this.pushUndoSnapshot('Vaciar rango');
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (tier) {
        const count = tier.characterIds.length;
        (tier.characterIds || []).forEach((cid: any) => {
          if (!this.isOperatorItem(cid) && this.characterModifiers && this.characterModifiers[cid]) {
            delete this.characterModifiers[cid];
          }
        });
        tier.characterIds = [];
        this.saveState();
        if (count > 0) {
          Alpine.store('app')?.toast?.(`Fila despejada (${count} devueltos al banco).`, 'info');
        }
      }
    },


    resetAllToPool() {
      this.pushUndoSnapshot('Devolver todos al banco');
      let count = 0;
      this.tiers.forEach((t: any) => {
        count += t.characterIds.length;
        t.characterIds = [];
      });
      if (this.currentList) {
        this.currentList.characterModifiers = {};
      }
      this.saveState();
      Alpine.store('app')?.toast?.(`Tier List reiniciada: ${count} personajes devueltos al banco.`, 'info');
    },


    resetToDefaults() {
      this.tiers = JSON.parse(JSON.stringify(DEFAULT_TIERS));
      this.title = 'Tier List de Operativos';
      this.rowOpacity = 40;
      this.itemGap = 10;
      this.saveState();
      Alpine.store('app')?.toast?.('Rangos restablecidos a los valores por defecto (S, A, B, C, D, E).', 'success');
    },


    // ── Asignación y Reordenación de Personajes ──────────────────────
    toggleBoardQuickMenu(charId: any) {
      if (this.boardQuickMenuCharId === charId) {
        this.boardQuickMenuCharId = null;
      } else {
        this.boardQuickMenuCharId = charId;
      }
    },


    closeBoardQuickMenu() {
      this.boardQuickMenuCharId = null;
    },


    isBoardQuickMenuOpen(charId: any) {
      return this.boardQuickMenuCharId === charId;
    },


    isQuickMenuInTier(tierId: any) {
      if (!this.boardQuickMenuCharId) return false;
      const tier = (this.tiers || []).find((t: any) => t.id === tierId);
      return Boolean(tier && (tier.characterIds || []).includes(this.boardQuickMenuCharId));
    },


    assignCharacter(charId: any, targetTierId: any, targetIndex: any = null) {
      this.boardQuickMenuCharId = null;
      this.pushUndoSnapshot('Asignar personaje');
      if (!charId || !targetTierId) return;

      // Remover de todos los tiers existentes
      this.tiers.forEach((t: any) => {
        t.characterIds = (t.characterIds || []).filter((id: any) => id !== charId);
      });

      // Insertar en el tier destino
      const targetTier = this.tiers.find((t: any) => t.id === targetTierId);
      if (targetTier) {
        if (!Array.isArray(targetTier.characterIds)) targetTier.characterIds = [];
        if (targetIndex !== null && targetIndex >= 0 && targetIndex <= targetTier.characterIds.length) {
          targetTier.characterIds.splice(targetIndex, 0, charId);
        } else {
          targetTier.characterIds.push(charId);
        }
        this._markRecentlyAssigned([charId]);
        this.saveState();
      }

      // Si el personaje asignado provenía del banco, avanzar la selección al siguiente disponible
      if (this.lastSelectedCharId === charId && this.lastSelectedContext === 'pool') {
        const nextPool = this.unassignedCharacters || [];
        if (nextPool.length > 0) {
          const nextIdx = Math.min(nextPool.length - 1, Math.max(0, this._lastPoolNavIndex || 0));
          if (nextPool[nextIdx]) {
            this.lastSelectedCharId = nextPool[nextIdx].id;
            this.selectedCharacterIds = [nextPool[nextIdx].id];
            this.scrollPoolItemIntoView(nextPool[nextIdx].id);
          }
        } else {
          this.lastSelectedCharId = null;
          this.selectedCharacterIds = [];
        }
        this.refreshIcons();
      }
    },


    unassignCharacter(charId: any) {
      this.boardQuickMenuCharId = null;
      if (!charId) return;
      const isOp = this.isOperatorItem(charId);
      this.pushUndoSnapshot(isOp ? 'Eliminar operador de fila' : 'Devolver al banco');
      this.tiers.forEach((t: any) => {
        t.characterIds = (t.characterIds || []).filter((id: any) => id !== charId);
      });
      if (this.characterModifiers && this.characterModifiers[charId]) {
        delete this.characterModifiers[charId];
      }
      if (this.hoveredCharId === charId) {
        this.hoveredCharId = null;
      }
      if (this.lastSelectedCharId === charId) {
        this.lastSelectedCharId = null;
      }
      if (!isOp && Array.isArray(this.poolCharacterIds) && !this.poolCharacterIds.includes(charId)) {
        this.poolCharacterIds.push(charId);
        if (this.currentList) {
          this.currentList.poolCharacterIds = [...this.poolCharacterIds];
        }
      }
      this.saveState();
      this.refreshIcons();
      if (isOp) {
        Alpine.store('app')?.toast?.('Operador eliminado de la fila.', 'info');
      }
    },


    // ── Selección Múltiple de Operativos (Shift: individual · Ctrl: rango) ─────
    isCharacterSelected(charId: any) {
      if (!charId) return false;
      return this.selectedCharacterIds.includes(charId);
    },


    toggleSelectCharacter(charId: any) {
      if (!charId) return;
      const idx = this.selectedCharacterIds.indexOf(charId);
      if (idx !== -1) {
        this.selectedCharacterIds.splice(idx, 1);
      } else {
        this.selectedCharacterIds.push(charId);
      }
      this.refreshIcons();
    },


    selectSingleCharacter(charId: any, context: any = null) {
      if (!charId) return;
      // Si es el único seleccionado actualmente, un nuevo clic normal lo deselecciona
      if (this.selectedCharacterIds.length === 1 && this.selectedCharacterIds[0] === charId) {
        this.clearSelectedCharacters();
        return;
      }
      const ctx = context || this.detectContextForCharacter(charId);
      this.selectedCharacterIds = [charId];
      this.lastSelectedCharId = charId;
      this.lastSelectedContext = ctx;
      if (ctx === 'pool') {
        const pool = this.visibleUnassignedCharacters || [];
        const idx = pool.findIndex((c: any) => c.id === charId);
        if (idx !== -1) this._lastPoolNavIndex = idx;
      }
      this.refreshIcons();
    },


    selectCharacter(charId: any) {
      if (!charId) return;
      if (!this.selectedCharacterIds.includes(charId)) {
        this.selectedCharacterIds.push(charId);
        this.refreshIcons();
      }
    },


    deselectCharacter(charId: any) {
      if (!charId) return;
      const idx = this.selectedCharacterIds.indexOf(charId);
      if (idx !== -1) {
        this.selectedCharacterIds.splice(idx, 1);
        this.refreshIcons();
      }
    },


    clearSelectedCharacters() {
      this.selectedCharacterIds = [];
      this.lastSelectedCharId = null;
      this.lastSelectedContext = null;
      this.refreshIcons();
    },


    selectAllUnassigned() {
      const unassigned = this.unassignedCharacters || [];
      const ids = unassigned.map((c: any) => c.id).filter(Boolean);
      this.selectedCharacterIds = Array.from(new Set([...this.selectedCharacterIds, ...ids]));
      this.refreshIcons();
    },


    selectAllInTier(tierId: any) {
      const tier = this.tiers.find((t: any) => t.id === tierId);
      if (!tier || !Array.isArray(tier.characterIds)) return;
      const allItemIds = tier.characterIds;
      this.selectedCharacterIds = Array.from(new Set([...this.selectedCharacterIds, ...allItemIds]));
      this.refreshIcons();
    },


    detectContextForCharacter(charId: any) {
      if (!charId) return null;
      if (this.unassignedCharacters && this.unassignedCharacters.some((c: any) => c.id === charId)) {
        return 'pool';
      }
      for (const t of this.tiers) {
        if (Array.isArray(t.characterIds) && t.characterIds.includes(charId)) {
          return 'tier:' + t.id;
        }
      }
      return null;
    },


    getCharacterIdListForContext(context: any, charId: any = null) {
      const ctx = context || (charId ? this.detectContextForCharacter(charId) : null);
      if (ctx === 'pool') {
        return (this.unassignedCharacters || []).map((c: any) => c.id).filter(Boolean);
      }
      if (ctx && ctx.startsWith('tier:')) {
        const tierId = ctx.replace('tier:', '');
        const tier = this.tiers.find((t: any) => t.id === tierId);
        return tier?.characterIds || [];
      }
      return [];
    },


    getOrderedSelection(itemIds: any) {
      if (!Array.isArray(itemIds) || itemIds.length <= 1) return itemIds || [];

      // 1. Si todos los items pertenecen al mismo tier, ordenarlos por su posición visual en ese tier
      for (const tier of this.tiers) {
        const tierIds = tier.characterIds || [];
        if (itemIds.every((id: any) => tierIds.includes(id))) {
          return [...itemIds].sort((a: any, b: any) => tierIds.indexOf(a) - tierIds.indexOf(b));
        }
      }

      // 2. Si todos los items pertenecen al banco (pool), ordenarlos según su orden en el banco
      const pool = this.unassignedCharacters || [];
      const poolIds = pool.map((c: any) => c.id);
      if (itemIds.every((id: any) => poolIds.includes(id))) {
        return [...itemIds].sort((a: any, b: any) => poolIds.indexOf(a) - poolIds.indexOf(b));
      }

      // 3. Si provienen de tiers distintos o mixtos, seguir el orden natural del tablero (tiers de arriba a abajo, luego banco)
      const boardOrder: any[] = [];
      this.tiers.forEach((t: any) => {
        (t.characterIds || []).forEach((id: any) => boardOrder.push(id));
      });
      poolIds.forEach((id: any) => boardOrder.push(id));

      const idSet = new Set(itemIds);
      const ordered = boardOrder.filter((id: any) => idSet.has(id));

      // Respaldo para cualquier ID que no estuviera en la lista global (ej. operadores nuevos)
      if (ordered.length < itemIds.length) {
        const orderedSet = new Set(ordered);
        itemIds.forEach((id: any) => {
          if (!orderedSet.has(id)) ordered.push(id);
        });
      }

      return ordered;
    },


    selectRange(charId: any, context: any = null) {
      if (!charId) return;
      const ctx = context || this.detectContextForCharacter(charId);
      const list = this.getCharacterIdListForContext(ctx, charId);

      if (!list || list.length === 0) {
        this.toggleSelectCharacter(charId);
        this.lastSelectedCharId = charId;
        this.lastSelectedContext = ctx;
        return;
      }

      const targetIdx = list.indexOf(charId);
      if (targetIdx === -1) {
        this.toggleSelectCharacter(charId);
        this.lastSelectedCharId = charId;
        this.lastSelectedContext = ctx;
        return;
      }

      const anchorId = this.lastSelectedCharId;
      const isSameContext = Boolean(anchorId && this.lastSelectedContext === ctx);
      const anchorIdx = isSameContext ? list.indexOf(anchorId) : -1;

      if (anchorIdx === -1) {
        // Primer elemento seleccionado o ancla previa inexistente/en otro contexto
        this.selectCharacter(charId);
        this.lastSelectedCharId = charId;
        this.lastSelectedContext = ctx;
      } else {
        // Seleccionar todo el rango entre el primer elemento (ancla) y este último elemento
        const start = Math.min(anchorIdx, targetIdx);
        const end = Math.max(anchorIdx, targetIdx);
        const slice = list.slice(start, end + 1);

        slice.forEach((id: any) => {
          if (!this.selectedCharacterIds.includes(id)) {
            this.selectedCharacterIds.push(id);
          }
        });

        this.lastSelectedCharId = charId;
        this.lastSelectedContext = ctx;
        this.refreshIcons();
      }
    },


    handleTokenClick(event: any, charId: any, onNormalClick: any = null, context: any = null) {
      if (Date.now() < pointerDragRuntime.suppressClickUntil) {
        event?.preventDefault?.();
        event?.stopPropagation?.();
        return true;
      }
      const ctx = context || this.detectContextForCharacter(charId);

      // 0. Modo Destino Rápido Activo (Click-to-Send continuo a un tier fijado desde la banca)
      if (this.activeTargetTierId && ctx === 'pool') {
        event?.preventDefault?.();
        event?.stopPropagation?.();
        if (this.selectedCharacterIds.length > 0 && this.isCharacterSelected(charId)) {
          this.assignSelectedCharacters(this.activeTargetTierId);
        } else {
          this.assignCharacter(charId, this.activeTargetTierId);
        }
        return true;
      }

      // 1. Shift + Click: Selección por Rango (del último seleccionado hasta el actual)
      if (event && event.shiftKey) {
        event.preventDefault();
        event.stopPropagation();
        this.selectRange(charId, ctx);
        this.lastSelectedCharId = charId;
        this.lastSelectedContext = ctx;
        return true;
      }

      // 2. Ctrl / Cmd + Click: Selección Individual / Toggle (suma o resta individualmente)
      if (event && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        event.stopPropagation();
        this.toggleSelectCharacter(charId);
        this.lastSelectedCharId = charId;
        this.lastSelectedContext = ctx;
        return true;
      }

      // 3. Si el modo multiselección manual está activo explícitamente, el clic suma o resta elementos
      if (this.isMultiSelectMode) {
        event?.preventDefault?.();
        event?.stopPropagation?.();
        this.toggleSelectCharacter(charId);
        this.lastSelectedCharId = charId;
        this.lastSelectedContext = ctx;
        return true;
      }

      // 4. Clic normal: selección única (reemplaza la selección anterior; Ctrl+Clic suma/resta, Shift+Clic selecciona rango)
      if (typeof onNormalClick === 'function') {
        onNormalClick();
        if (this.isCharacterSelected(charId)) {
          this.lastSelectedCharId = charId;
          this.lastSelectedContext = ctx;
          if (ctx === 'pool') {
            const pool = this.visibleUnassignedCharacters || [];
            const idx = pool.findIndex((c: any) => c.id === charId);
            if (idx !== -1) this._lastPoolNavIndex = idx;
          }
        }
      } else {
        this.selectSingleCharacter(charId, ctx);
      }
      return false;
    },


    // ── Navegación Espacial 2D con WASD / Flechas en el Banco ─────────
    navigatePoolSelection(direction: any, isShift = false, isAlt = false) {
      const pool = this.visibleUnassignedCharacters || [];
      if (!pool.length) return;

      const currentId = this.lastSelectedCharId;
      let currentIndex = -1;
      if (currentId) {
        currentIndex = pool.findIndex((c: any) => c.id === currentId);
      }

      // Si el elemento previo ya no está en el banco (ej: fue asignado), usar el último índice recordado
      if (currentIndex === -1 && typeof this._lastPoolNavIndex === 'number') {
        currentIndex = Math.min(pool.length - 1, Math.max(0, this._lastPoolNavIndex));
      }

      // Si aún no hay nada seleccionado, seleccionar el primero y enfocar
      if (currentIndex === -1) {
        const first = pool[0];
        this._lastPoolNavIndex = 0;
        this.selectPoolToken(first.id, true);
        return;
      }

      let targetIndex = currentIndex;

      // Intentar navegación espacial precisa mediante el DOM
      const elements = Array.from(document.querySelectorAll('.tier-pool-item-wrapper[data-pool-char-id]'));
      const currentEl = document.getElementById('tier-pool-item-' + currentId) || elements[currentIndex];

      if (elements.length > 0 && currentEl && elements.length === pool.length) {
        const currentRect = currentEl.getBoundingClientRect();
        const currentCenterX = currentRect.left + currentRect.width / 2;

        if (direction === 'left') {
          targetIndex = Math.max(0, currentIndex - 1);
        } else if (direction === 'right') {
          targetIndex = Math.min(pool.length - 1, currentIndex + 1);
        } else if (direction === 'up') {
          // Buscar elementos en la fila superior más cercana
          const aboveElements = elements
            .map((el: any, idx: any) => ({ el, idx, rect: el.getBoundingClientRect() }))
            .filter((item: any) => item.rect.top < currentRect.top - 8);

          if (aboveElements.length > 0) {
            const maxTop = Math.max(...aboveElements.map((item: any) => item.rect.top));
            const rowElements = aboveElements.filter((item: any) => Math.abs(item.rect.top - maxTop) < 12);
            rowElements.sort((a: any, b: any) => {
              const distA = Math.abs((a.rect.left + a.rect.width / 2) - currentCenterX);
              const distB = Math.abs((b.rect.left + b.rect.width / 2) - currentCenterX);
              return distA - distB;
            });
            targetIndex = rowElements[0].idx;
          }
        } else if (direction === 'down') {
          // Buscar elementos en la fila inferior más cercana
          const belowElements = elements
            .map((el: any, idx: any) => ({ el, idx, rect: el.getBoundingClientRect() }))
            .filter((item: any) => item.rect.top > currentRect.top + 8);

          if (belowElements.length > 0) {
            const minTop = Math.min(...belowElements.map((item: any) => item.rect.top));
            const rowElements = belowElements.filter((item: any) => Math.abs(item.rect.top - minTop) < 12);
            rowElements.sort((a: any, b: any) => {
              const distA = Math.abs((a.rect.left + a.rect.width / 2) - currentCenterX);
              const distB = Math.abs((b.rect.left + b.rect.width / 2) - currentCenterX);
              return distA - distB;
            });
            targetIndex = rowElements[0].idx;
          }
        }
      } else {
        // Fallback geométrico estimando columnas
        const container = document.querySelector('.tier-dropzone-grid');
        const containerW = container ? container.clientWidth : 800;
        const dims = this.getTokenDimensions();
        const tokenW = (dims.width || dims.height) + (this.itemGap ?? 10);
        const cols = Math.max(1, Math.floor(containerW / tokenW));

        if (direction === 'left') targetIndex = Math.max(0, currentIndex - 1);
        else if (direction === 'right') targetIndex = Math.min(pool.length - 1, currentIndex + 1);
        else if (direction === 'up') targetIndex = Math.max(0, currentIndex - cols);
        else if (direction === 'down') targetIndex = Math.min(pool.length - 1, currentIndex + cols);
      }

      this._lastPoolNavIndex = targetIndex;
      const targetChar = pool[targetIndex];
      if (!targetChar) return;

      // Si se mantiene Alt: reordenar / reposicionar en el banco
      if (isAlt && targetIndex !== currentIndex && currentId) {
        this.reorderOrInsertPoolItem(
          currentId,
          targetChar.id,
          targetIndex,
          (direction === 'left' || direction === 'up') ? 'left' : 'right'
        );
        this.scrollPoolItemIntoView(currentId);
        return;
      }

      // Si se mantiene Shift: selección continua por rango
      if (isShift) {
        this.selectRange(targetChar.id, 'pool');
        this.lastSelectedCharId = targetChar.id;
        this.lastSelectedContext = 'pool';
        this.scrollPoolItemIntoView(targetChar.id);
        this.refreshIcons();
        return;
      }

      // Selección individual estándar con WASD
      this.selectPoolToken(targetChar.id, true);
    },


    selectPoolToken(charId: any, scroll = true) {
      if (!charId) return;
      this.lastSelectedCharId = charId;
      this.lastSelectedContext = 'pool';
      this.selectedCharacterIds = [charId];
      const pool = this.visibleUnassignedCharacters || [];
      const idx = pool.findIndex((c: any) => c.id === charId);
      if (idx !== -1) this._lastPoolNavIndex = idx;

      if (scroll) {
        this.scrollPoolItemIntoView(charId);
      }
      this.refreshIcons();
    },


    scrollPoolItemIntoView(charId: any) {
      if (!charId) return;
      requestAnimationFrame(() => {
        const el = document.getElementById('tier-pool-item-' + charId);
        if (el) {
          el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        }
      });
    },


    // ── Estilos Dinámicos de Selección acordes a la Configuración del Usuario ─
    getMultiselectAccentColor() {
      return Alpine.store('settings')?.accentColor || '#00f0ff';
    },


    getMultiselectRgbChannels() {
      return Alpine.store('settings')?.rgbChannels || '0, 240, 255';
    },


    getMultiselectBarStyle() {
      if (!this.selectedCount || this.selectedCount <= 0) {
        return 'display: none !important;';
      }
      const settings = Alpine.store('settings');
      const isLight = Boolean(settings?.isLightSurface);
      const rgb = settings?.rgbChannels || '200, 170, 110';
      const bg = isLight
        ? 'color-mix(in srgb, var(--wiki-bg-canvas, #f4f1ea) 96%, transparent)'
        : 'color-mix(in srgb, var(--wiki-bg-elevated, #14161e) 96%, transparent)';
      const shadow = isLight
        ? '0 14px 36px rgba(15, 23, 42, 0.16), 0 0 0 1px rgba(15, 23, 42, 0.08)'
        : `0 18px 44px rgba(0, 0, 0, 0.72), 0 0 24px rgba(${rgb}, 0.22)`;
      return `background-color: ${bg}; border-color: rgba(${rgb}, 0.45); box-shadow: ${shadow}; color: var(--wiki-text-main);`;
    },


    getMultiselectLaserStyle() {
      const settings = Alpine.store('settings');
      const accent = settings?.accentColor || '#00f0ff';
      return `background: linear-gradient(90deg, transparent, ${accent}, transparent);`;
    },


    getMultiselectIconBoxStyle() {
      const settings = Alpine.store('settings');
      const accent = settings?.accentColor || '#00f0ff';
      const rgb = settings?.rgbChannels || '0, 240, 255';
      return `background-color: rgba(${rgb}, 0.18); border-color: rgba(${rgb}, 0.45); color: ${accent}; box-shadow: 0 0 12px rgba(${rgb}, 0.4);`;
    },


    getMultiselectBadgeStyle() {
      const settings = Alpine.store('settings');
      const accent = settings?.accentColor || '#00f0ff';
      const rgb = settings?.rgbChannels || '0, 240, 255';
      return `background-color: ${accent}; color: #000000; box-shadow: 0 0 14px rgba(${rgb}, 0.85);`;
    },


    getTokenSelectionBoxStyle(charId: any) {
      if (!this.isCharacterSelected(charId)) return '';
      const settings = Alpine.store('settings');
      const accent = settings?.accentColor || '#00f0ff';
      const rgb = settings?.rgbChannels || '0, 240, 255';
      return `outline: 2.5px solid ${accent} !important; outline-offset: 2.5px !important; box-shadow: 0 0 22px rgba(${rgb}, 0.9) !important;`;
    },


    assignSelectedCharacters(targetTierId: any) {
      if (!this.selectedCharacterIds.length || !targetTierId) return;
      this.assignMultipleCharacters([...this.selectedCharacterIds], targetTierId);
    },


    unassignSelectedCharacters() {
      if (!this.selectedCharacterIds.length) return;
      this.unassignMultipleCharacters([...this.selectedCharacterIds]);
    },


    assignMultipleCharacters(charIds: any, targetTierId: any) {
      this.pushUndoSnapshot(`Asignar ${charIds.length} operativos`);
      if (!Array.isArray(charIds) || charIds.length === 0 || !targetTierId) return;
      const targetTier = this.tiers.find((t: any) => t.id === targetTierId);
      if (!targetTier) return;
      if (!Array.isArray(targetTier.characterIds)) targetTier.characterIds = [];

      const orderedIds = this.getOrderedSelection(charIds);
      const idsSet = new Set(orderedIds);

      // Remover de todos los tiers existentes
      this.tiers.forEach((t: any) => {
        t.characterIds = (t.characterIds || []).filter((id: any) => !idsSet.has(id));
      });

      // Insertar al final del tier destino preservando orden visual
      orderedIds.forEach((id: any) => {
        if (!targetTier.characterIds.includes(id)) {
          targetTier.characterIds.push(id);
        }
      });

      const count = charIds.length;
      const label = targetTier.label || 'el rango';
      this._markRecentlyAssigned(orderedIds);
      this.clearSelectedCharacters();
      this.saveState();
      Alpine.store('app')?.toast?.(`${count} operativos asignados a Rango ${label}.`, 'success');
      this.refreshIcons();
    },


    unassignMultipleCharacters(charIds: any) {
      if (!Array.isArray(charIds) || charIds.length === 0) return;
      this.pushUndoSnapshot(`Devolver/eliminar ${charIds.length} elementos`);
      const idsSet = new Set(charIds);

      // Remover de todos los tiers
      this.tiers.forEach((t: any) => {
        t.characterIds = (t.characterIds || []).filter((id: any) => !idsSet.has(id));
      });

      // Limpiar modificadores si los hubiese
      charIds.forEach((id: any) => {
        if (this.characterModifiers && this.characterModifiers[id]) {
          delete this.characterModifiers[id];
        }
        if (this.currentList?.dividerLabels && this.currentList.dividerLabels[id]) {
          delete this.currentList.dividerLabels[id];
        }
      });

      const count = charIds.length;
      const opCount = charIds.filter((id: any) => this.isOperatorItem(id)).length;
      const charCount = count - opCount;

      if (Array.isArray(this.poolCharacterIds)) {
        charIds.forEach((id: any) => {
          if (!this.isOperatorItem(id) && !this.poolCharacterIds.includes(id)) {
            this.poolCharacterIds.push(id);
          }
        });
        if (this.currentList) {
          this.currentList.poolCharacterIds = [...this.poolCharacterIds];
        }
      }

      this.clearSelectedCharacters();
      this.saveState();
      this.refreshIcons();

      if (opCount > 0 && charCount > 0) {
        Alpine.store('app')?.toast?.(`${charCount} operativos devueltos al banco y ${opCount} operadores eliminados.`, 'info');
      } else if (opCount > 0) {
        Alpine.store('app')?.toast?.(opCount === 1 ? 'Operador eliminado de la fila.' : `${opCount} operadores eliminados de la fila.`, 'info');
      } else {
        Alpine.store('app')?.toast?.(`${count} operativos devueltos al Banco de reserva.`, 'info');
      }
    },


    confirmDeleteSelectedCharacters() {
      const allIds = Array.from(this.selectedCharacterIds || []);
      const count = allIds.length;
      if (count === 0) return;

      const operatorIds = allIds.filter((id: any) => this.isOperatorItem(id));
      const charIds = allIds.filter((id: any) => !this.isOperatorItem(id));
      const selected = charIds.map((id: any) => this.resolveCharacter(id)).filter(Boolean);

      const guests = selected.filter((c: any) => c.isGuest && !c.isTemplate);
      const templates = selected.filter((c: any) => c.isTemplate);
      const registered = selected.filter((c: any) => !c.isGuest && !c.isTemplate);
      const plural = (n: any, sing: any, plur: any) => (n === 1 ? `1 ${sing}` : `${n} ${plur}`);
      const joinList = (arr: any) => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} y ${arr[arr.length - 1]}`;

      let title = count === 1 ? '¿Eliminar elemento?' : `¿Eliminar ${count} elementos?`;
      let message = '';
      let submessage = 'Puedes deshacer esta acción con Ctrl+Z.';
      let confirmText = 'Eliminar';

      if (charIds.length === 0) {
        // Solo hay operadores / separadores seleccionados
        title = operatorIds.length === 1 ? '¿Eliminar operador?' : `¿Eliminar ${operatorIds.length} operadores?`;
        message = operatorIds.length === 1
          ? 'Se quitará este operador o separador del tablero.'
          : `Se quitarán los ${operatorIds.length} operadores seleccionados del tablero.`;
        submessage = 'Puedes deshacer esta acción con Ctrl+Z.';
        this.openConfirm({
          title,
          message,
          submessage,
          confirmText,
          confirmType: 'danger',
          icon: 'trash-2',
          onConfirm: () => {
            this.deleteSelectedCharacters();
          }
        });
        return;
      }

      if (registered.length === 0) {
        // Todos son permanentes (invitados, de plantilla y/o operadores)
        if (count === 1 && selected.length === 1) {
          const singleName = (selected[0]?.name || '').trim();
          title = singleName ? `¿Eliminar «${singleName}»?` : '¿Eliminar elemento?';
          message = 'Se eliminará permanentemente de los rangos y del banco de reserva.';
          submessage = 'Puedes deshacer esta acción con Ctrl+Z.';
        } else {
          const parts = [];
          if (templates.length > 0) parts.push(plural(templates.length, 'elemento de plantilla', 'elementos de plantilla'));
          if (guests.length > 0) parts.push(plural(guests.length, 'invitado', 'invitados'));
          if (operatorIds.length > 0) parts.push(plural(operatorIds.length, 'operador', 'operadores'));

          if (parts.length === 1 && guests.length === count) {
            message = `¿Deseas eliminar permanentemente los ${guests.length} invitados seleccionados?`;
            submessage = 'Se quitarán de los rangos y del banco de reserva. Puedes deshacerlo con Ctrl+Z.';
          } else if (parts.length === 1 && templates.length === count) {
            message = `¿Deseas eliminar permanentemente los ${templates.length} elementos de plantilla seleccionados?`;
            submessage = 'Se quitarán de los rangos y del banco de reserva. Puedes deshacerlo con Ctrl+Z.';
          } else {
            message = `¿Deseas eliminar permanentemente los ${count} elementos seleccionados?`;
            submessage = `Incluye ${joinList(parts)}. Se quitarán de los rangos y del banco de reserva.`;
          }
        }
      } else if (guests.length === 0 && templates.length === 0) {
        if (operatorIds.length > 0) {
          message = `¿Deseas quitar ${plural(operatorIds.length, 'operador', 'operadores')} y retirar ${plural(registered.length, 'ficha registrada', 'fichas registradas')} del tablero?`;
          submessage = 'Los operadores se eliminarán y tus fichas registradas volverán al banco de reserva.';
        } else if (registered.length === 1) {
          const singleName = (registered[0]?.name || '').trim();
          title = '¿Retirar del tablero?';
          confirmText = 'Retirar';
          message = singleName
            ? `«${singleName}» volverá al banco de reserva.`
            : 'Este personaje volverá al banco de reserva.';
          submessage = 'Su ficha de personaje se mantendrá intacta.';
        } else {
          title = `¿Retirar ${registered.length} elementos del tablero?`;
          confirmText = 'Retirar';
          message = `Los ${registered.length} personajes registrados volverán al banco de reserva.`;
          submessage = 'Sus fichas de personaje se mantendrán intactas.';
        }
      } else {
        const permParts = [];
        if (templates.length > 0) permParts.push(plural(templates.length, 'de plantilla', 'de plantilla'));
        if (guests.length > 0) permParts.push(plural(guests.length, 'invitado', 'invitados'));
        if (operatorIds.length > 0) permParts.push(plural(operatorIds.length, 'operador', 'operadores'));
        message = `¿Deseas procesar los ${count} elementos seleccionados?`;
        submessage = `Se eliminarán ${joinList(permParts)} y ${plural(registered.length, 'ficha registrada volverá', 'fichas registradas volverán')} al banco.`;
      }

      this.openConfirm({
        title,
        message,
        submessage,
        confirmText,
        confirmType: 'danger',
        icon: 'trash-2',
        onConfirm: () => {
          this.deleteSelectedCharacters();
        }
      });
    },


    deleteSelectedCharacters() {
      const ids = Array.from(this.selectedCharacterIds || []);
      if (ids.length === 0) return;

      this.pushUndoSnapshot(`Eliminar ${ids.length} elementos`);

      const idsSet = new Set(ids);

      // 1. Remover de todos los tiers
      this.tiers.forEach((t: any) => {
        t.characterIds = (t.characterIds || []).filter((id: any) => !idsSet.has(id));
      });

      // 2. Limpiar modificadores si los hubiese
      ids.forEach((id: any) => {
        if (this.characterModifiers && this.characterModifiers[id]) {
          delete this.characterModifiers[id];
        }
        if (this.currentList?.dividerLabels && this.currentList.dividerLabels[id]) {
          delete this.currentList.dividerLabels[id];
        }
      });

      // 3. Eliminar de invitados manuales (guestCharacters)
      const prevGuestsLen = (this.guestCharacters || []).length;
      this.guestCharacters = (this.guestCharacters || []).filter((c: any) => !idsSet.has(c.id));
      const deletedGuests = prevGuestsLen - (this.guestCharacters || []).length;

      // 4. Eliminar de personajes de plantilla (currentList.templateCharacters y listas)
      let deletedTemplates = 0;
      if (this.currentList && Array.isArray(this.currentList.templateCharacters)) {
        const prevTplLen = this.currentList.templateCharacters.length;
        this.currentList.templateCharacters = this.currentList.templateCharacters.filter((c: any) => !idsSet.has(c.id));
        deletedTemplates = prevTplLen - this.currentList.templateCharacters.length;
      }
      this.lists.forEach((l: any) => {
        if (Array.isArray(l.templateCharacters)) {
          l.templateCharacters = l.templateCharacters.filter((c: any) => !idsSet.has(c.id));
        }
      });

      const totalDeletedPermanent = deletedGuests + deletedTemplates;
      const count = ids.length;
      const opCount = ids.filter((id: any) => this.isOperatorItem(id)).length;
      const charCount = count - opCount;

      this.clearSelectedCharacters();
      this.saveState();
      this.refreshIcons();

      if (opCount > 0 && charCount === 0) {
        Alpine.store('app')?.toast?.(opCount === 1 ? 'Operador eliminado del tablero.' : `${opCount} operadores eliminados del tablero.`, 'info');
      } else if (opCount > 0 && charCount > 0) {
        const opLbl = opCount === 1 ? '1 operador eliminado' : `${opCount} operadores eliminados`;
        const chLbl = charCount === 1 ? '1 personaje procesado' : `${charCount} personajes procesados`;
        Alpine.store('app')?.toast?.(`${opLbl} y ${chLbl}.`, 'info');
      } else if (totalDeletedPermanent > 0) {
        if (count === 1) {
          Alpine.store('app')?.toast?.('Elemento eliminado permanentemente.', 'info');
        } else if (totalDeletedPermanent === count) {
          Alpine.store('app')?.toast?.(`${count} elementos eliminados permanentemente.`, 'info');
        } else {
          Alpine.store('app')?.toast?.(`${totalDeletedPermanent} eliminados y ${count - totalDeletedPermanent} devueltos al banco.`, 'info');
        }
      } else {
        Alpine.store('app')?.toast?.(count === 1 ? 'Personaje devuelto al banco de reserva.' : `${count} personajes devueltos al banco de reserva.`, 'info');
      }
    },
  };
}
