/**
 * @file src/features/tierlist/modules/dragAndPointer.ts
 * Motor de Drag & Drop nativo HTML5 y arrastre por Pointer Events (60fps + rueda de ratón + auto-scroll).
 */

import type { DragScrollRuntime, PointerDragRuntime, TierListStoreContext } from './types.ts';

// Estado no reactivo para el motor de auto-scroll y arrastre por puntero (cero overhead de Proxy de Alpine a 60fps)
export const dragScrollRuntime: DragScrollRuntime = {
  rafId: null,
  pointerY: null,
  lastTs: 0,
  remainder: 0,
  container: null,
  isEdgeScrolling: false,
  lastItemDragOverTs: 0
};

export const pointerDragRuntime: PointerDragRuntime = {
  active: false,
  started: false,
  dragKind: 'item',
  charId: null,
  toolId: null,
  source: null,
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0,
  offsetX: 34,
  offsetY: 34,
  ghostEl: null,
  hoveredLaneEl: null,
  suppressClickUntil: 0,
  wheelHoverRaf: null,
  boundMove: null,
  boundUp: null,
  boundWheel: null,
  boundKeyDown: null
};

export function createTierlistDragAndPointerMethods(Alpine: any): Record<string, any> & ThisType<TierListStoreContext> {
  return {


    // ── Drag and Drop Nativo HTML5 Fluido y Preciso ─────────────────
    startDrag(event: any, charId: any, source: any) {
      this.draggingCharId = charId;
      this.dragSource = source; // { type: 'pool' } | { type: 'tier', tierId: string, index: number }
      this.dragOverTarget = null;
      if (typeof document !== 'undefined') {
        document.body.classList.add('is-tier-dragging');
      }
      try {
        event.dataTransfer.setData('text/plain', charId);
        event.dataTransfer.effectAllowed = 'move';
        if (this.isCharacterSelected(charId) && this.selectedCharacterIds.length > 1) {
          event.dataTransfer.setData('application/tier-multiselect', JSON.stringify(this.selectedCharacterIds));

          // Capsule ghost follower con badge +N al arrastrar en bloque
          try {
            const count = this.selectedCharacterIds.length;
            const accent = Alpine.store('settings')?.accentColor || '#00f0ff';
            const ghostEl = document.createElement('div');
            ghostEl.style.position = 'fixed';
            ghostEl.style.top = '-9999px';
            ghostEl.style.left = '-9999px';
            ghostEl.style.padding = '6px 14px';
            ghostEl.style.borderRadius = '12px';
            ghostEl.style.background = '#0a0d14';
            ghostEl.style.border = `2px solid ${accent}`;
            ghostEl.style.color = '#ffffff';
            ghostEl.style.fontFamily = 'monospace';
            ghostEl.style.fontSize = '12px';
            ghostEl.style.fontWeight = 'bold';
            ghostEl.style.boxShadow = `0 10px 25px rgba(0,0,0,0.8), 0 0 15px ${accent}66`;
            ghostEl.style.display = 'flex';
            ghostEl.style.alignItems = 'center';
            ghostEl.style.gap = '8px';
            ghostEl.style.zIndex = '999999';
            ghostEl.innerHTML = `<span style="background:${accent};color:#000;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:900;">+${count}</span> <span>Moviendo en grupo</span>`;
            document.body.appendChild(ghostEl);
            event.dataTransfer.setDragImage(ghostEl, 20, 20);
            setTimeout(() => { if (ghostEl.parentNode) document.body.removeChild(ghostEl); }, 0);
          } catch (e) {}
        }
      } catch (e) {}
      this._startDragAutoScroll();
    },


    endDrag() {
      this._stopDragAutoScroll();
      this._cleanupPointerDrag();
      this.draggingCharId = null;
      this.dragSource = null;
      this.dragOverTarget = null;
      this.draggingToolId = null;
      this._poolDragTargetCount = 0;
      this.isExternalFileDragOverPool = false;
      if (typeof document !== 'undefined') {
        document.body.classList.remove('is-tier-dragging');
      }
    },


    // ── Arrastre por Puntero (Pointer Events) con Rueda del Mouse a Velocidad Completa ────
    beginPointerDrag(event: any, charId: any, source: any) {
      if (!event || !charId) return;
      if (event.button !== 0) return;
      if (event.target?.closest?.('button, input, select, textarea, a, [data-no-drag]')) return;

      this._cleanupPointerDrag();
      pointerDragRuntime.active = true;
      pointerDragRuntime.started = false;
      pointerDragRuntime.dragKind = 'item';
      pointerDragRuntime.charId = charId;
      pointerDragRuntime.toolId = null;
      pointerDragRuntime.source = source || { type: 'pool' };
      pointerDragRuntime.startX = event.clientX;
      pointerDragRuntime.startY = event.clientY;
      pointerDragRuntime.lastX = event.clientX;
      pointerDragRuntime.lastY = event.clientY;

      pointerDragRuntime.boundMove = (e: any) => this._handlePointerDragMove(e);
      pointerDragRuntime.boundUp = (e: any) => this._handlePointerDragUp(e);
      pointerDragRuntime.boundWheel = (e: any) => this._handlePointerDragWheel(e);
      pointerDragRuntime.boundKeyDown = (e: any) => {
        if (e.key === 'Escape') {
          pointerDragRuntime.suppressClickUntil = Date.now() + 250;
          this.endDrag();
        }
      };

      if (typeof window !== 'undefined') {
        window.addEventListener('pointermove', pointerDragRuntime.boundMove, { capture: true });
        window.addEventListener('pointerup', pointerDragRuntime.boundUp, { capture: true });
        window.addEventListener('pointercancel', pointerDragRuntime.boundUp, { capture: true });
        window.addEventListener('wheel', pointerDragRuntime.boundWheel, { passive: false, capture: true });
        window.addEventListener('keydown', pointerDragRuntime.boundKeyDown, { capture: true });
      }
    },


    // ── Arrastre unificado por Pointer Events desde la caja de Herramientas (60fps + rueda del mouse) ────
    beginToolPointerDrag(event: any, toolId: any) {
      if (!event || !toolId) return;
      if (event.button !== 0) return;
      if (event.target?.closest?.('[data-no-tool-drag]')) return;

      this._cleanupPointerDrag();
      pointerDragRuntime.active = true;
      pointerDragRuntime.started = false;
      pointerDragRuntime.dragKind = 'tool';
      pointerDragRuntime.charId = null;
      pointerDragRuntime.toolId = toolId;
      pointerDragRuntime.source = { type: 'tool', toolId };
      pointerDragRuntime.startX = event.clientX;
      pointerDragRuntime.startY = event.clientY;
      pointerDragRuntime.lastX = event.clientX;
      pointerDragRuntime.lastY = event.clientY;

      pointerDragRuntime.boundMove = (e: any) => this._handlePointerDragMove(e);
      pointerDragRuntime.boundUp = (e: any) => this._handlePointerDragUp(e);
      pointerDragRuntime.boundWheel = (e: any) => this._handlePointerDragWheel(e);
      pointerDragRuntime.boundKeyDown = (e: any) => {
        if (e.key === 'Escape') {
          pointerDragRuntime.suppressClickUntil = Date.now() + 250;
          this.endDrag();
        }
      };

      if (typeof window !== 'undefined') {
        window.addEventListener('pointermove', pointerDragRuntime.boundMove, { capture: true });
        window.addEventListener('pointerup', pointerDragRuntime.boundUp, { capture: true });
        window.addEventListener('pointercancel', pointerDragRuntime.boundUp, { capture: true });
        window.addEventListener('wheel', pointerDragRuntime.boundWheel, { passive: false, capture: true });
        window.addEventListener('keydown', pointerDragRuntime.boundKeyDown, { capture: true });
      }
    },


    _activatePointerDrag(clientX: any, clientY: any) {
      if (pointerDragRuntime.started) return;
      pointerDragRuntime.started = true;
      if (pointerDragRuntime.dragKind === 'tool') {
        const toolId = pointerDragRuntime.toolId;
        this.draggingToolId = toolId;
        this.draggingCharId = null;
        this.dragSource = { type: 'tool', toolId };
        this.dragOverTarget = null;
        dragScrollRuntime.pointerY = clientY;
        if (typeof window !== 'undefined') {
          try { window.getSelection?.()?.removeAllRanges?.(); } catch (_) {}
        }
        if (typeof document !== 'undefined') {
          document.body.classList.add('is-tier-dragging');
          this._createToolPointerDragGhost(toolId, clientX, clientY);
        }
        this._startDragAutoScroll();
        return;
      }

      const charId = pointerDragRuntime.charId;
      this.draggingCharId = charId;
      this.dragSource = pointerDragRuntime.source;
      this.dragOverTarget = null;
      dragScrollRuntime.pointerY = clientY;

      if (typeof window !== 'undefined') {
        try { window.getSelection?.()?.removeAllRanges?.(); } catch (_) {}
      }
      if (typeof document !== 'undefined') {
        document.body.classList.add('is-tier-dragging');
        this._createPointerDragGhost(charId, clientX, clientY);
      }
      this._startDragAutoScroll();
    },


    _createToolPointerDragGhost(toolId: any, clientX: any, clientY: any) {
      if (typeof document === 'undefined') return;
      if (pointerDragRuntime.ghostEl && pointerDragRuntime.ghostEl.parentNode) {
        pointerDragRuntime.ghostEl.parentNode.removeChild(pointerDragRuntime.ghostEl);
      }
      const tool = this.getRatingTool(toolId);
      const accent = tool?.color || Alpine.store('settings')?.accentColor || '#C8AA6E';
      const ghost = document.createElement('div');
      ghost.id = 'tierlist-pointer-drag-ghost';
      ghost.style.position = 'fixed';
      ghost.style.top = '0';
      ghost.style.left = '0';
      ghost.style.zIndex = '999999';
      ghost.style.pointerEvents = 'none';
      ghost.style.willChange = 'transform';
      ghost.style.padding = '5px 11px';
      ghost.style.borderRadius = '10px';
      ghost.style.background = 'rgba(14, 16, 22, 0.94)';
      ghost.style.border = `1.5px solid ${accent}`;
      ghost.style.color = accent;
      ghost.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
      ghost.style.fontSize = '15px';
      ghost.style.fontWeight = '900';
      ghost.style.boxShadow = `0 10px 24px rgba(0,0,0,0.75), 0 0 14px ${accent}33`;
      ghost.style.display = 'inline-flex';
      ghost.style.alignItems = 'center';
      ghost.style.gap = '6px';

      const symSpan = document.createElement('span');
      symSpan.textContent = tool?.symbol || '?';
      ghost.appendChild(symSpan);

      if (tool?.type === 'badge') {
        const tag = document.createElement('span');
        tag.textContent = 'insignia';
        tag.style.fontSize = '9.5px';
        tag.style.fontWeight = '600';
        tag.style.opacity = '0.75';
        tag.style.color = '#e2e8f0';
        ghost.appendChild(tag);
      }

      pointerDragRuntime.offsetX = 22;
      pointerDragRuntime.offsetY = 18;
      ghost.style.transform = `translate3d(${Math.round(clientX - pointerDragRuntime.offsetX)}px, ${Math.round(clientY - pointerDragRuntime.offsetY)}px, 0)`;
      document.body.appendChild(ghost);
      pointerDragRuntime.ghostEl = ghost;
    },


    _createPointerDragGhost(charId: any, clientX: any, clientY: any) {
      if (typeof document === 'undefined') return;
      if (pointerDragRuntime.ghostEl && pointerDragRuntime.ghostEl.parentNode) {
        pointerDragRuntime.ghostEl.parentNode.removeChild(pointerDragRuntime.ghostEl);
      }

      const accent = Alpine.store('settings')?.accentColor || '#00f0ff';
      const ghost = document.createElement('div');
      ghost.id = 'tierlist-pointer-drag-ghost';
      ghost.style.position = 'fixed';
      ghost.style.top = '0';
      ghost.style.left = '0';
      ghost.style.zIndex = '999999';
      ghost.style.pointerEvents = 'none';
      ghost.style.willChange = 'transform';

      const isMulti = this.isCharacterSelected(charId) && this.selectedCharacterIds.length > 1;
      if (isMulti) {
        const count = this.selectedCharacterIds.length;
        ghost.style.padding = '7px 14px';
        ghost.style.borderRadius = '12px';
        ghost.style.background = 'rgba(10, 13, 20, 0.96)';
        ghost.style.border = `2px solid ${accent}`;
        ghost.style.color = '#ffffff';
        ghost.style.fontFamily = 'monospace';
        ghost.style.fontSize = '12px';
        ghost.style.fontWeight = 'bold';
        ghost.style.boxShadow = `0 12px 30px rgba(0,0,0,0.85), 0 0 18px ${accent}55`;
        ghost.style.display = 'flex';
        ghost.style.alignItems = 'center';
        ghost.style.gap = '8px';
        ghost.innerHTML = `<span style="background:${accent};color:#000;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:900;">+${count}</span><span>Moviendo grupo</span>`;
        pointerDragRuntime.offsetX = 24;
        pointerDragRuntime.offsetY = 20;
      } else if (this.isOperatorItem(charId)) {
        const op = this.getOperatorInfo(charId);
        const color = op?.color || accent;
        ghost.style.padding = '6px 12px';
        ghost.style.borderRadius = '10px';
        ghost.style.background = 'rgba(10, 13, 20, 0.95)';
        ghost.style.border = `2px solid ${color}`;
        ghost.style.color = color;
        ghost.style.fontFamily = 'monospace';
        ghost.style.fontSize = '16px';
        ghost.style.fontWeight = '900';
        ghost.style.boxShadow = '0 10px 24px rgba(0,0,0,0.85)';
        ghost.textContent = op?.symbol || '•';
        pointerDragRuntime.offsetX = 20;
        pointerDragRuntime.offsetY = 18;
      } else {
        const char = this.resolveCharacter(charId);
        const imgUrl = char?.basics?.useIconForPfp
          ? (char.basics?.iconDataUrl || char.basics?.avatarDataUrl)
          : (char?.basics?.avatarDataUrl || char?.basics?.iconDataUrl);
        const size = Math.min(82, Math.max(58, Math.round((this.tokenSize || 72) * 0.92)));
        const dims = this.getTokenDimensions(size, char);
        const w = dims.isAuto ? size : dims.width;
        const h = dims.height;

        ghost.style.width = `${w}px`;
        ghost.style.height = `${h}px`;
        ghost.style.borderRadius = '12px';
        ghost.style.overflow = 'hidden';
        ghost.style.background = '#090c12';
        ghost.style.border = `2px solid ${accent}`;
        ghost.style.boxShadow = `0 14px 32px rgba(0,0,0,0.85), 0 0 18px ${accent}55`;
        ghost.style.display = 'flex';
        ghost.style.alignItems = 'center';
        ghost.style.justifyContent = 'center';
        ghost.style.opacity = '0.94';

        if (imgUrl) {
          const img = document.createElement('img');
          img.src = imgUrl;
          img.alt = '';
          img.style.width = '100%';
          img.style.height = '100%';
          img.style.objectFit = this.tokenImageFit === 'contain' ? 'contain' : 'cover';
          img.style.pointerEvents = 'none';
          ghost.appendChild(img);
        } else {
          const span = document.createElement('span');
          span.textContent = (char?.name || '?').charAt(0).toUpperCase();
          span.style.color = '#ffffff';
          span.style.fontWeight = '900';
          span.style.fontSize = '22px';
          ghost.appendChild(span);
        }
        pointerDragRuntime.offsetX = Math.round(w / 2);
        pointerDragRuntime.offsetY = Math.round(h / 2);
      }

      ghost.style.transform = `translate3d(${Math.round(clientX - pointerDragRuntime.offsetX)}px, ${Math.round(clientY - pointerDragRuntime.offsetY)}px, 0)`;
      document.body.appendChild(ghost);
      pointerDragRuntime.ghostEl = ghost;
    },


    _handlePointerDragMove(e: any) {
      if (!pointerDragRuntime.active) return;
      pointerDragRuntime.lastX = e.clientX;
      pointerDragRuntime.lastY = e.clientY;

      if (!pointerDragRuntime.started) {
        const dx = e.clientX - pointerDragRuntime.startX;
        const dy = e.clientY - pointerDragRuntime.startY;
        if (Math.hypot(dx, dy) < 6) return;
        this._activatePointerDrag(e.clientX, e.clientY);
      }

      dragScrollRuntime.pointerY = e.clientY;
      if (pointerDragRuntime.ghostEl) {
        pointerDragRuntime.ghostEl.style.transform =
          `translate3d(${Math.round(e.clientX - pointerDragRuntime.offsetX)}px, ${Math.round(e.clientY - pointerDragRuntime.offsetY)}px, 0)`;
      }

      if (dragScrollRuntime.isEdgeScrolling) return;
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (now - dragScrollRuntime.lastItemDragOverTs < 28) return;
      dragScrollRuntime.lastItemDragOverTs = now;
      this._updatePointerDragHover(e.clientX, e.clientY);
    },


    _handlePointerDragWheel(e: any) {
      if (!pointerDragRuntime.active) return;
      // Si el usuario mantiene apretado el clic sobre un ícono y gira la ruedita, arrancamos el arrastre al instante
      if (!pointerDragRuntime.started) {
        this._activatePointerDrag(pointerDragRuntime.lastX, pointerDragRuntime.lastY);
      }

      e.preventDefault();
      let deltaY = e.deltaY || 0;
      if (e.deltaMode === 1) {
        deltaY *= 36;
      } else if (e.deltaMode === 2) {
        deltaY *= (typeof window !== 'undefined' ? (window.innerHeight || 800) : 800) * 0.85;
      }
      if (deltaY === 0) return;

      const mainContainer = dragScrollRuntime.container || this._getDragScrollContainer();
      dragScrollRuntime.container = mainContainer;
      let scrolled = false;
      if (mainContainer) {
        const prev = mainContainer.scrollTop;
        mainContainer.scrollTop += deltaY;
        scrolled = mainContainer.scrollTop !== prev;
      }
      if (!scrolled && typeof window !== 'undefined' && typeof window.scrollBy === 'function') {
        const prevY = window.scrollY;
        window.scrollBy(0, deltaY);
        scrolled = window.scrollY !== prevY;
      }
      if (!scrolled && typeof document !== 'undefined') {
        const poolGrid = document.getElementById('tierlist-pool-scroll-grid');
        if (poolGrid && poolGrid.scrollHeight > poolGrid.clientHeight + 2) {
          poolGrid.scrollTop += deltaY;
        }
      }

      if (this.dragOverTarget !== null) {
        this.dragOverTarget = null;
      }
      if (pointerDragRuntime.wheelHoverRaf === null && typeof requestAnimationFrame !== 'undefined') {
        pointerDragRuntime.wheelHoverRaf = requestAnimationFrame(() => {
          pointerDragRuntime.wheelHoverRaf = null;
          if (pointerDragRuntime.started) {
            this._updatePointerDragHover(pointerDragRuntime.lastX, pointerDragRuntime.lastY);
          }
        });
      }
    },


    _setPointerHoveredLane(laneEl: any) {
      if (pointerDragRuntime.hoveredLaneEl === laneEl) return;
      if (pointerDragRuntime.hoveredLaneEl) {
        pointerDragRuntime.hoveredLaneEl.classList.remove('tier-drag-hover');
      }
      pointerDragRuntime.hoveredLaneEl = laneEl || null;
      if (laneEl) {
        laneEl.classList.add('tier-drag-hover');
      }
    },


    _updatePointerDragHover(clientX: any, clientY: any) {
      if (typeof document === 'undefined' || typeof document.elementFromPoint !== 'function') return;
      const el = document.elementFromPoint(clientX, clientY);
      if (!el) {
        this._setPointerHoveredLane(null);
        if (this.dragOverTarget !== null) this.dragOverTarget = null;
        return;
      }

      if (pointerDragRuntime.dragKind === 'tool') {
        const toolId = pointerDragRuntime.toolId;
        const tool = this.getRatingTool(toolId);
        const rowItem = el.closest?.('.tier-row-item-wrapper') as HTMLElement | null;
        if (rowItem && rowItem.dataset?.tierId) {
          const tierId = rowItem.dataset.tierId;
          const index = Number(rowItem.dataset.tierItemIdx);
          const lane = rowItem.closest?.('.tierlist-row-lane') as HTMLElement | null;
          this._setPointerHoveredLane(lane);

          const tier = this.tiers.find((t: any) => t.id === tierId);
          const rawItem = tier?.characterIds?.[index];
          const isChar = rawItem && !this.isOperatorItem(rawItem);
          const rect = rowItem.getBoundingClientRect();
          const ratioX = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;

          if (isChar && (tool?.type === 'badge' || (tool?.type === 'both' && ratioX >= 0.22 && ratioX <= 0.78))) {
            const prev = this.dragOverTarget;
            if (!prev || prev.type !== 'badge' || prev.charId !== rawItem) {
              this.dragOverTarget = { type: 'badge', tierId, index, charId: rawItem, color: tool?.color || '#C8AA6E' };
            }
            return;
          }

          if (isChar && (toolId === 'ctx_combo' || toolId === 'ctx_cond')) {
            const prev = this.dragOverTarget;
            if (!prev || prev.type !== 'badge' || prev.charId !== rawItem) {
              this.dragOverTarget = { type: 'badge', tierId, index, charId: rawItem, color: tool?.color || '#38bdf8' };
            }
            return;
          }

          if (tool?.type === 'badge') {
            if (this.dragOverTarget !== null) this.dragOverTarget = null;
            return;
          }

          const isDivider = typeof rawItem === 'string' && (rawItem.startsWith('op:op_hr:') || rawItem.startsWith('op:op_divider_horizontal:'));
          const side = isDivider
            ? ((clientY - rect.top) > (rect.height / 2) ? 'bottom' : 'top')
            : (ratioX > 0.5 ? 'right' : 'left');

          const prev = this.dragOverTarget;
          if (!prev || prev.type !== undefined || prev.tierId !== tierId || prev.index !== index || prev.side !== side) {
            this.dragOverTarget = { tierId, index, side };
          }
          return;
        }

        const lane = el.closest?.('.tierlist-row-lane') as HTMLElement | null;
        if (lane && lane.dataset?.tierId && tool?.type !== 'badge') {
          this._setPointerHoveredLane(lane);
          if (this.dragOverTarget !== null) this.dragOverTarget = null;
          return;
        }

        this._setPointerHoveredLane(null);
        if (this.dragOverTarget !== null) this.dragOverTarget = null;
        return;
      }

      const charId = pointerDragRuntime.charId;
      const isMulti = this.selectedCharacterIds?.length > 1 && this.selectedCharacterIds.includes(charId);

      // 1. Sobre un ítem dentro de un tier
      const rowItem = el.closest?.('.tier-row-item-wrapper') as HTMLElement | null;
      if (rowItem && rowItem.dataset?.tierId) {
        const tierId = rowItem.dataset.tierId;
        const index = Number(rowItem.dataset.tierItemIdx);
        const lane = rowItem.closest?.('.tierlist-row-lane') as HTMLElement | null;
        this._setPointerHoveredLane(lane);

        const tier = this.tiers.find((t: any) => t.id === tierId);
        const rawItem = tier?.characterIds?.[index];
        if (rawItem === charId || (isMulti && this.selectedCharacterIds.includes(rawItem))) {
          if (this.dragOverTarget !== null) this.dragOverTarget = null;
          return;
        }

        const rect = rowItem.getBoundingClientRect();
        const isDivider = typeof rawItem === 'string' && (rawItem.startsWith('op:op_hr:') || rawItem.startsWith('op:op_divider_horizontal:'));
        const side = isDivider
          ? ((clientY - rect.top) > (rect.height / 2) ? 'bottom' : 'top')
          : ((clientX - rect.left) > (rect.width / 2) ? 'right' : 'left');

        const prev = this.dragOverTarget;
        if (!prev || prev.type !== undefined || prev.tierId !== tierId || prev.index !== index || prev.side !== side) {
          this.dragOverTarget = { tierId, index, side };
        }
        return;
      }

      // 2. Sobre el área vacía de una fila de tier
      const lane = el.closest?.('.tierlist-row-lane') as HTMLElement | null;
      if (lane && lane.dataset?.tierId) {
        this._setPointerHoveredLane(lane);
        if (this.dragOverTarget !== null) this.dragOverTarget = null;
        return;
      }

      this._setPointerHoveredLane(null);

      // 3. Sobre un ítem del banco de reserva
      const poolItem = el.closest?.('.tier-pool-item-wrapper') as HTMLElement | null;
      if (poolItem && poolItem.dataset?.poolCharId && !this.isOperatorItem(charId)) {
        const targetCharId = poolItem.dataset.poolCharId;
        const index = Number(poolItem.dataset.poolIdx);
        if (targetCharId === charId || (isMulti && this.selectedCharacterIds.includes(targetCharId))) {
          if (this.dragOverTarget !== null) this.dragOverTarget = null;
          return;
        }
        const rect = poolItem.getBoundingClientRect();
        const side = (clientX - rect.left) > (rect.width / 2) ? 'right' : 'left';
        const prev = this.dragOverTarget;
        if (!prev || prev.type !== 'pool' || prev.charId !== targetCharId || prev.side !== side) {
          this.dragOverTarget = { type: 'pool', charId: targetCharId, index, side };
        }
        return;
      }

      if (this.dragOverTarget !== null) {
        this.dragOverTarget = null;
      }
    },


    _handlePointerDragUp(e: any) {
      if (!pointerDragRuntime.active) return;
      const wasStarted = pointerDragRuntime.started;
      const charId = pointerDragRuntime.charId;
      const clientX = typeof e?.clientX === 'number' ? e.clientX : pointerDragRuntime.lastX;
      const clientY = typeof e?.clientY === 'number' ? e.clientY : pointerDragRuntime.lastY;

      if (!wasStarted) {
        this._cleanupPointerDrag();
        return;
      }

      pointerDragRuntime.suppressClickUntil = Date.now() + 260;

      // Resolver soltado de herramienta arrastrada con Pointer Events
      if (pointerDragRuntime.dragKind === 'tool') {
        const toolId = pointerDragRuntime.toolId;
        const tool = this.getRatingTool(toolId);
        if (toolId && e?.type !== 'pointercancel' && typeof document !== 'undefined' && typeof document.elementFromPoint === 'function') {
          const el = document.elementFromPoint(clientX, clientY);
          if (el) {
            const rowItem = el.closest?.('.tier-row-item-wrapper') as HTMLElement | null;
            const lane = el.closest?.('.tierlist-row-lane') as HTMLElement | null;

            if (rowItem && rowItem.dataset?.tierId) {
              const tierId = rowItem.dataset.tierId;
              const index = Number(rowItem.dataset.tierItemIdx);
              const tier = this.tiers.find((t: any) => t.id === tierId);
              const rawItem = tier?.characterIds?.[index];
              const isChar = rawItem && !this.isOperatorItem(rawItem);
              const rect = rowItem.getBoundingClientRect();
              const ratioX = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;

              if (isChar && (tool?.type === 'badge' || (tool?.type === 'both' && ratioX >= 0.22 && ratioX <= 0.78))) {
                this.toggleCharacterModifier(rawItem, toolId, true);
                this.recordRecentTool?.(toolId);
              } else if (isChar && (toolId === 'ctx_combo' || toolId === 'ctx_cond')) {
                const openId = toolId === 'ctx_combo' ? 'ctx_bracket_open' : 'ctx_paren_open';
                const closeId = toolId === 'ctx_combo' ? 'ctx_bracket_close' : 'ctx_paren_close';
                this.pushUndoSnapshot('Englobar elemento');
                const ts = Date.now();
                const r1 = Math.random().toString(36).slice(2, 6);
                const r2 = Math.random().toString(36).slice(2, 6);
                tier.characterIds.splice(index + 1, 0, `op:${closeId}:${ts}_${r2}`);
                tier.characterIds.splice(index, 0, `op:${openId}:${ts}_${r1}`);
                this.saveState();
                this.recordRecentTool?.(toolId);
                this.refreshIcons();
              } else if (tool?.type !== 'badge') {
                const effectiveId = toolId === 'ctx_combo'
                  ? 'ctx_bracket_open'
                  : (toolId === 'ctx_cond' ? 'ctx_paren_open' : toolId);
                const isDivider = typeof rawItem === 'string' && (rawItem.startsWith('op:op_hr:') || rawItem.startsWith('op:op_divider_horizontal:'));
                const side = isDivider
                  ? ((clientY - rect.top) > (rect.height / 2) ? 'bottom' : 'top')
                  : (ratioX > 0.5 ? 'right' : 'left');
                const insertIdx = (side === 'right' || side === 'bottom') ? index + 1 : index;
                this.insertOperatorInTier(tierId, effectiveId, insertIdx, true);
                this.recordRecentTool?.(toolId);
              }
            } else if (lane && lane.dataset?.tierId && tool?.type !== 'badge') {
              const effectiveId = toolId === 'ctx_combo'
                ? 'ctx_bracket_open'
                : (toolId === 'ctx_cond' ? 'ctx_paren_open' : toolId);
              this.insertOperatorInTier(lane.dataset.tierId, effectiveId, null, true);
              this.recordRecentTool?.(toolId);
            }
          }
        }
        this.endDrag();
        return;
      }

      // Resolver destino exacto debajo del cursor antes de limpiar el estado
      if (e?.type !== 'pointercancel' && typeof document !== 'undefined' && typeof document.elementFromPoint === 'function') {
        const el = document.elementFromPoint(clientX, clientY);
        if (el) {
          const rowItem = el.closest?.('.tier-row-item-wrapper') as HTMLElement | null;
          const lane = el.closest?.('.tierlist-row-lane') as HTMLElement | null;
          const poolItem = el.closest?.('.tier-pool-item-wrapper') as HTMLElement | null;
          const poolPanel = el.closest?.('#tierlist-pool-panel') as HTMLElement | null;

          if (rowItem && rowItem.dataset?.tierId) {
            const tierId = rowItem.dataset.tierId;
            const index = Number(rowItem.dataset.tierItemIdx);
            const tier = this.tiers.find((t: any) => t.id === tierId);
            const rawItem = tier?.characterIds?.[index];
            const rect = rowItem.getBoundingClientRect();
            const isDivider = typeof rawItem === 'string' && (rawItem.startsWith('op:op_hr:') || rawItem.startsWith('op:op_divider_horizontal:'));
            const side = isDivider
              ? ((clientY - rect.top) > (rect.height / 2) ? 'bottom' : 'top')
              : ((clientX - rect.left) > (rect.width / 2) ? 'right' : 'left');
            this.reorderOrInsertItem(charId, tierId, index, side);
          } else if (lane && lane.dataset?.tierId) {
            const tierId = lane.dataset.tierId;
            const tier = this.tiers.find((t: any) => t.id === tierId);
            const count = tier?.characterIds?.length || 0;
            this.reorderOrInsertItem(charId, tierId, count, 'right');
          } else if (poolItem && poolItem.dataset?.poolCharId) {
            if (this.isOperatorItem(charId)) {
              this.tiers.forEach((t: any) => {
                t.characterIds = (t.characterIds || []).filter((id: any) => id !== charId);
              });
              this.saveState();
            } else {
              const targetCharId = poolItem.dataset.poolCharId;
              const index = Number(poolItem.dataset.poolIdx);
              if (targetCharId !== charId) {
                const rect = poolItem.getBoundingClientRect();
                const side = (clientX - rect.left) > (rect.width / 2) ? 'right' : 'left';
                this.reorderOrInsertPoolItem(charId, targetCharId, index, side);
              }
            }
          } else if (poolPanel) {
            if (this.isOperatorItem(charId)) {
              this.tiers.forEach((t: any) => {
                t.characterIds = (t.characterIds || []).filter((id: any) => id !== charId);
              });
              this.saveState();
            } else if (this.selectedCharacterIds.length > 1 && this.selectedCharacterIds.includes(charId)) {
              this.unassignMultipleCharacters([...this.selectedCharacterIds]);
            } else {
              this.unassignCharacter(charId);
            }
          }
        }
      }

      this.endDrag();
    },


    _cleanupPointerDrag() {
      if (typeof window !== 'undefined') {
        if (pointerDragRuntime.boundMove) window.removeEventListener('pointermove', pointerDragRuntime.boundMove, { capture: true });
        if (pointerDragRuntime.boundUp) {
          window.removeEventListener('pointerup', pointerDragRuntime.boundUp, { capture: true });
          window.removeEventListener('pointercancel', pointerDragRuntime.boundUp, { capture: true });
        }
        if (pointerDragRuntime.boundWheel) window.removeEventListener('wheel', pointerDragRuntime.boundWheel, { capture: true });
        if (pointerDragRuntime.boundKeyDown) window.removeEventListener('keydown', pointerDragRuntime.boundKeyDown, { capture: true });
      }
      if (pointerDragRuntime.wheelHoverRaf !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(pointerDragRuntime.wheelHoverRaf);
      }
      if (pointerDragRuntime.ghostEl && pointerDragRuntime.ghostEl.parentNode) {
        pointerDragRuntime.ghostEl.parentNode.removeChild(pointerDragRuntime.ghostEl);
      }
      if (pointerDragRuntime.hoveredLaneEl) {
        pointerDragRuntime.hoveredLaneEl.classList.remove('tier-drag-hover');
      }
      pointerDragRuntime.active = false;
      pointerDragRuntime.started = false;
      pointerDragRuntime.dragKind = 'item';
      pointerDragRuntime.charId = null;
      pointerDragRuntime.toolId = null;
      pointerDragRuntime.source = null;
      pointerDragRuntime.ghostEl = null;
      pointerDragRuntime.hoveredLaneEl = null;
      pointerDragRuntime.wheelHoverRaf = null;
      pointerDragRuntime.boundMove = null;
      pointerDragRuntime.boundUp = null;
      pointerDragRuntime.boundWheel = null;
      pointerDragRuntime.boundKeyDown = null;
    },


    _getDragScrollContainer() {
      if (typeof document === 'undefined') return null;
      const mainEl = document.getElementById('main-tierlist-view');
      if (mainEl && mainEl.scrollHeight > mainEl.clientHeight + 2) {
        const style = typeof window !== 'undefined' && window.getComputedStyle
          ? window.getComputedStyle(mainEl)
          : null;
        if (!style || style.overflowY === 'auto' || style.overflowY === 'scroll') {
          return mainEl;
        }
      }
      return null;
    },


    _computeDragAutoScrollVelocity(clientY: any, viewportHeight: any) {
      if (clientY === null || clientY === undefined || !viewportHeight) return 0;
      const edgeZone = Math.min(132, Math.max(92, Math.round(viewportHeight * 0.15)));
      const maxSpeedPxPerSec = 1650;
      const minSpeedPxPerSec = 240;

      if (clientY < edgeZone) {
        const ratio = Math.max(0, Math.min(1, (edgeZone - clientY) / edgeZone));
        return -(minSpeedPxPerSec + (maxSpeedPxPerSec - minSpeedPxPerSec) * ratio * ratio);
      }
      if (clientY > viewportHeight - edgeZone) {
        const ratio = Math.max(0, Math.min(1, (clientY - (viewportHeight - edgeZone)) / edgeZone));
        return minSpeedPxPerSec + (maxSpeedPxPerSec - minSpeedPxPerSec) * ratio * ratio;
      }
      return 0;
    },


    _startDragAutoScroll() {
      if (typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined') return;
      this._stopDragAutoScroll();
      dragScrollRuntime.container = this._getDragScrollContainer();
      dragScrollRuntime.lastTs = (typeof performance !== 'undefined' && performance.now)
        ? performance.now()
        : Date.now();
      dragScrollRuntime.remainder = 0;
      dragScrollRuntime.isEdgeScrolling = false;

      const step = (now: any) => {
        if (!this.isDragging && !this.draggingToolId) {
          this._stopDragAutoScroll();
          return;
        }

        const ts = typeof now === 'number' ? now : Date.now();
        const dt = Math.min(0.05, Math.max(0.004, (ts - (dragScrollRuntime.lastTs || ts)) / 1000));
        dragScrollRuntime.lastTs = ts;

        const pointerY = dragScrollRuntime.pointerY;
        if (pointerY !== null) {
          const vh = window.innerHeight || 800;
          const velocity = this._computeDragAutoScrollVelocity(pointerY, vh);
          if (velocity !== 0) {
            if (!dragScrollRuntime.isEdgeScrolling) {
              dragScrollRuntime.isEdgeScrolling = true;
              if (this.dragOverTarget !== null) {
                this.dragOverTarget = null;
              }
            }
            const exactDelta = velocity * dt + dragScrollRuntime.remainder;
            const delta = exactDelta > 0 ? Math.floor(exactDelta) : Math.ceil(exactDelta);
            dragScrollRuntime.remainder = exactDelta - delta;
            if (delta !== 0) {
              const container = dragScrollRuntime.container;
              let scrolled = false;
              if (container) {
                const prev = container.scrollTop;
                container.scrollTop += delta;
                scrolled = container.scrollTop !== prev;
              }
              if (!scrolled && typeof window.scrollBy === 'function') {
                window.scrollBy(0, delta);
              }
            }
          } else {
            dragScrollRuntime.isEdgeScrolling = false;
            dragScrollRuntime.remainder = 0;
          }
        }

        dragScrollRuntime.rafId = requestAnimationFrame(step);
      };

      dragScrollRuntime.rafId = requestAnimationFrame(step);
    },


    _stopDragAutoScroll() {
      if (dragScrollRuntime.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(dragScrollRuntime.rafId);
      }
      dragScrollRuntime.rafId = null;
      dragScrollRuntime.pointerY = null;
      dragScrollRuntime.lastTs = 0;
      dragScrollRuntime.remainder = 0;
      dragScrollRuntime.container = null;
      dragScrollRuntime.isEdgeScrolling = false;
    },


    isItemDimmedOnDrag(charId: any) {
      if (!this.isDragging) return false;
      if (this.draggingCharId === charId) return true;
      if (this.selectedCharacterIds?.length > 1 &&
          this.selectedCharacterIds.includes(this.draggingCharId) &&
          this.selectedCharacterIds.includes(charId)) {
        return true;
      }
      return false;
    },


    handleItemDragOver(event: any, tierId: any, index: any) {
      event.preventDefault();
      event.stopPropagation();
      // Si estamos arrastrando una herramienta de calificación sobre un personaje, no mostrar línea de reordenación
      if (this.draggingToolId) {
        if (this.dragOverTarget !== null) this.dragOverTarget = null;
        return;
      }
      // Mientras el usuario está haciendo auto-scroll en los bordes, omitir reflows y actualizaciones reactivas
      if (dragScrollRuntime.isEdgeScrolling) {
        return;
      }
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (now - dragScrollRuntime.lastItemDragOverTs < 28) {
        return;
      }
      dragScrollRuntime.lastItemDragOverTs = now;

      const rect = event.currentTarget.getBoundingClientRect();
      const tier = this.tiers.find((t: any) => t.id === tierId);
      const rawItem = tier?.characterIds?.[index];

      // Si estamos arrastrando una selección múltiple y el cursor pasa sobre uno de los elementos seleccionados,
      // no mostrar la línea de reubicación dentro de la propia selección
      if (this.selectedCharacterIds?.length > 1 && this.selectedCharacterIds.includes(this.draggingCharId) && this.selectedCharacterIds.includes(rawItem)) {
        this.dragOverTarget = null;
        return;
      }

      const isDivider = typeof rawItem === 'string' && (rawItem.startsWith('op:op_hr:') || rawItem.startsWith('op:op_divider_horizontal:'));

      if (isDivider) {
        const mouseY = event.clientY - rect.top;
        const targetSide = mouseY > (rect.height / 2) ? 'bottom' : 'top';
        const prev = this.dragOverTarget;
        if (prev && prev.tierId === tierId && prev.index === index && prev.side === targetSide) {
          return;
        }
        this.dragOverTarget = {
          tierId,
          index,
          side: targetSide
        };
        return;
      }

      const mouseX = event.clientX - rect.left;
      const targetSide = mouseX > (rect.width / 2) ? 'right' : 'left';
      const prev = this.dragOverTarget;
      if (prev && prev.tierId === tierId && prev.index === index && prev.side === targetSide) {
        return;
      }
      this.dragOverTarget = {
        tierId,
        index,
        side: targetSide
      };
    },


    handleItemDragLeave(event: any) {
      if (event.currentTarget && event.relatedTarget && event.currentTarget.contains(event.relatedTarget)) {
        return;
      }
      this.dragOverTarget = null;
    },


    handleTierDropzoneDragOver(event: any, tierId: any) {
      event.preventDefault();
      if (event.target === event.currentTarget) {
        this.dragOverTarget = null;
      }
    },


    reorderOrInsertItem(itemId: any, targetTierId: any, targetIndex: any, insertSide = 'left') {
      if (!itemId || !targetTierId) return;
      const targetTier = this.tiers.find((t: any) => t.id === targetTierId);
      if (!targetTier) return;
      if (!Array.isArray(targetTier.characterIds)) targetTier.characterIds = [];

      // Determinar si movemos un único elemento o un bloque de selección múltiple
      let itemsToMove = [itemId];
      if (this.selectedCharacterIds?.length > 1 && this.selectedCharacterIds.includes(itemId)) {
        itemsToMove = this.getOrderedSelection(this.selectedCharacterIds);
      }

      this.pushUndoSnapshot(itemsToMove.length > 1 
        ? `Mover ${itemsToMove.length} elementos en tablero` 
        : 'Mover elemento en tablero');

      const moveSet = new Set(itemsToMove);

      // Elemento de referencia antes de alterar los arreglos
      const targetItemId = targetTier.characterIds[targetIndex];

      // Si el destino es uno de los propios elementos seleccionados que estamos moviendo dentro del mismo tier, no hacer nada
      if (targetItemId && moveSet.has(targetItemId)) {
        return;
      }

      // Remover todos los elementos a mover de todos los tiers
      this.tiers.forEach((t: any) => {
        t.characterIds = (t.characterIds || []).filter((id: any) => !moveSet.has(id));
      });

      // Si alguno venía del banco con orden personalizado, limpiarlo del banco
      if (Array.isArray(this.poolCharacterIds) && this.poolCharacterIds.length > 0) {
        this.poolCharacterIds = this.poolCharacterIds.filter((id: any) => !moveSet.has(id));
        if (this.currentList) {
          this.currentList.poolCharacterIds = [...this.poolCharacterIds];
        }
      }

      // Calcular la posición exacta de inserción
      let insertAt;
      if (targetItemId && targetTier.characterIds.includes(targetItemId)) {
        const newTargetIndex = targetTier.characterIds.indexOf(targetItemId);
        insertAt = (insertSide === 'right' || insertSide === 'bottom') ? newTargetIndex + 1 : newTargetIndex;
      } else if (typeof targetIndex === 'number' && targetIndex >= 0) {
        let desired = targetIndex;
        if (insertSide === 'right' || insertSide === 'bottom') desired += 1;
        insertAt = Math.max(0, Math.min(targetTier.characterIds.length, desired));
      } else {
        insertAt = targetTier.characterIds.length;
      }

      const safeIndex = Math.max(0, Math.min(targetTier.characterIds.length, insertAt));
      targetTier.characterIds.splice(safeIndex, 0, ...itemsToMove);

      // Una vez soltados y posicionados con éxito, deseleccionar para que queden asentados limpiamente
      this.clearSelectedCharacters();

      this.saveState();
      this.refreshIcons();
    },


    handleItemDrop(event: any, tierId: any, index: any) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      const targetSide = this.dragOverTarget?.side || 'left';
      this.dragOverTarget = null;

      // Debounce anti-rebote de eventos de soltado (evita duplicar inserciones en el mismo tick)
      const now = Date.now();
      if (this._lastTierDropTime && (now - this._lastTierDropTime < 150)) {
        return;
      }
      this._lastTierDropTime = now;

      // 1. Si se soltó una herramienta de calificación desde la caja de herramientas
      const toolId = event.dataTransfer?.getData('application/tier-tool') || this.draggingToolId;
      if (toolId) {
        const tier = this.tiers.find((t: any) => t.id === tierId);
        const targetItemId = tier?.characterIds?.[index];
        const tool = this.getRatingTool(toolId);
        if (targetItemId && !this.isOperatorItem(targetItemId) && (tool?.type === 'badge' || tool?.type === 'both')) {
          this.addCharacterModifier(targetItemId, toolId, true);
          this.recordRecentTool?.(toolId);
        } else if (tool?.type !== 'badge') {
          const insertIdx = (targetSide === 'right' || targetSide === 'bottom') ? index + 1 : index;
          this.insertOperatorInTier(tierId, toolId, insertIdx, true);
          this.recordRecentTool?.(toolId);
        }
        this.endDrag();
        return;
      }

      // 2. Si se soltó un personaje u operador para mover o reordenar
      const raw = event.dataTransfer?.getData('text/plain') || this.draggingCharId;
      if (!raw) {
        this.endDrag();
        return;
      }

      if (raw.startsWith('tool:')) {
        const tid = raw.replace('tool:', '');
        const insertIdx = (targetSide === 'right' || targetSide === 'bottom') ? index + 1 : index;
        this.insertOperatorInTier(tierId, tid, insertIdx);
        this.endDrag();
        return;
      }

      this.reorderOrInsertItem(raw, tierId, index, targetSide);
      this.endDrag();
    },


    handleDropOnTier(event: any, tierId: any, targetIndex: any = null) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      this.dragOverTarget = null;

      // Debounce anti-rebote de eventos de soltado (evita duplicar inserciones en el mismo tick)
      const now = Date.now();
      if (this._lastTierDropTime && (now - this._lastTierDropTime < 150)) {
        return;
      }
      this._lastTierDropTime = now;

      // 1. Si se soltó una herramienta
      const toolId = event?.dataTransfer?.getData('application/tier-tool') || this.draggingToolId;
      if (toolId) {
        const tool = this.getRatingTool(toolId);
        if (tool?.type !== 'badge') {
          this.insertOperatorInTier(tierId, toolId, targetIndex, true);
          this.recordRecentTool?.(toolId);
        }
        this.endDrag();
        return;
      }

      const raw = event?.dataTransfer?.getData('text/plain') || this.draggingCharId;
      if (!raw) {
        this.endDrag();
        return;
      }

      if (raw.startsWith('tool:')) {
        this.insertOperatorInTier(tierId, raw.replace('tool:', ''), targetIndex);
        this.endDrag();
        return;
      }

      // Si se soltó en el fondo vacío del tier, añadir al final respetando orden y multiselección
      const tier = this.tiers.find((t: any) => t.id === tierId);
      const count = tier?.characterIds?.length || 0;
      this.reorderOrInsertItem(raw, tierId, count, 'right');
      this.endDrag();
    },


    handleDropOnCharacter(event: any, charId: any) {
      event.preventDefault();
      event.stopPropagation();
      const toolId = event.dataTransfer?.getData('application/tier-tool') || this.draggingToolId;
      if (toolId) {
        this.addCharacterModifier(charId, toolId);
        this.endDrag();
        return;
      }
      const raw = event.dataTransfer?.getData('text/plain') || this.draggingCharId;
      if (raw && raw.startsWith('tool:')) {
        this.addCharacterModifier(charId, raw.replace('tool:', ''));
        this.endDrag();
        return;
      }

      for (const t of this.tiers) {
        const idx = (t.characterIds || []).indexOf(charId);
        if (idx !== -1) {
          const side = this.dragOverTarget?.side || 'left';
          this.reorderOrInsertItem(raw, t.id, idx, side);
          break;
        }
      }
      this.endDrag();
    },


    handleDragEnterPool(event: any) {
      if (this.isDragging || this.draggingToolId) return;
      const types = Array.from(event.dataTransfer?.types || []);
      if (types.includes('Files')) {
        event.preventDefault();
        this._poolDragTargetCount = (this._poolDragTargetCount || 0) + 1;
        this.isExternalFileDragOverPool = true;
      }
    },


    handleDragOverPool(event: any) {
      if (this.isDragging || this.draggingToolId) {
        event.preventDefault();
        return;
      }
      const types = Array.from(event.dataTransfer?.types || []);
      if (types.includes('Files')) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        this.isExternalFileDragOverPool = true;
      } else {
        event.preventDefault();
      }
    },


    handlePoolGridDragOver(event: any) {
      if (event.dataTransfer?.types?.includes('Files')) {
        this.handleDragOverPool(event);
        return;
      }
      event.preventDefault();
      if (event.target === event.currentTarget) {
        if (this.dragOverTarget?.type === 'pool') {
          this.dragOverTarget = null;
        }
      }
    },


    handlePoolItemDragOver(event: any, charId: any, index: any) {
      if (event.dataTransfer?.types?.includes('Files')) return;
      if (this.draggingToolId) return;
      if (this.draggingCharId === charId) {
        if (this.dragOverTarget !== null) this.dragOverTarget = null;
        return;
      }
      if (this.selectedCharacterIds?.length > 1 && this.selectedCharacterIds.includes(this.draggingCharId) && this.selectedCharacterIds.includes(charId)) {
        if (this.dragOverTarget !== null) this.dragOverTarget = null;
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      // Mientras el usuario hace auto-scroll rápido en el borde, no recalcular rects ni saturar Alpine
      if (dragScrollRuntime.isEdgeScrolling) {
        return;
      }
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (now - dragScrollRuntime.lastItemDragOverTs < 28) {
        return;
      }
      dragScrollRuntime.lastItemDragOverTs = now;

      const rect = event.currentTarget.getBoundingClientRect();
      const mouseX = event.clientX - rect.left;
      const targetSide = mouseX > (rect.width / 2) ? 'right' : 'left';
      const prev = this.dragOverTarget;
      if (prev && prev.type === 'pool' && prev.charId === charId && prev.side === targetSide) {
        return;
      }
      this.dragOverTarget = {
        type: 'pool',
        charId,
        index,
        side: targetSide
      };
    },


    handlePoolItemDragLeave(event: any) {
      if (event.currentTarget && event.relatedTarget && event.currentTarget.contains(event.relatedTarget)) {
        return;
      }
      if (this.dragOverTarget?.type === 'pool') {
        this.dragOverTarget = null;
      }
    },


    reorderOrInsertPoolItem(rawId: any, targetCharId: any, targetIndex: any, insertSide = 'left') {
      if (!rawId || !targetCharId) return;

      let itemsToMove = [rawId];
      if (this.selectedCharacterIds?.length > 1 && this.selectedCharacterIds.includes(rawId)) {
        itemsToMove = this.getOrderedSelection(this.selectedCharacterIds);
      }

      this.pushUndoSnapshot(itemsToMove.length > 1 
        ? `Reordenar ${itemsToMove.length} operativos en banco` 
        : 'Reordenar operativo en banco');

      const currentPool = this.unassignedCharacters || [];
      let allIds: any[] = [];

      if (Array.isArray(this.poolCharacterIds) && this.poolCharacterIds.length > 0) {
        allIds = [...this.poolCharacterIds];
        currentPool.forEach((c: any) => {
          if (!allIds.includes(c.id)) allIds.push(c.id);
        });
      } else {
        allIds = currentPool.map((c: any) => c.id);
      }

      itemsToMove.forEach((id: any) => {
        if (!allIds.includes(id)) allIds.push(id);
      });

      // Remover de tiers si alguno viene de un tier
      const moveSet = new Set(itemsToMove);
      this.tiers.forEach((t: any) => {
        t.characterIds = (t.characterIds || []).filter((id: any) => !moveSet.has(id));
      });
      itemsToMove.forEach((id: any) => {
        if (this.characterModifiers && this.characterModifiers[id]) {
          delete this.characterModifiers[id];
        }
      });

      // Remover los items a mover de allIds para calcular el destino exacto
      allIds = allIds.filter((id: any) => !moveSet.has(id));

      let targetIdx = allIds.indexOf(targetCharId);
      if (targetIdx === -1) {
        targetIdx = allIds.length;
      }

      const insertAt = insertSide === 'right' ? targetIdx + 1 : targetIdx;
      const safeIndex = Math.max(0, Math.min(allIds.length, insertAt));

      allIds.splice(safeIndex, 0, ...itemsToMove);

      this.poolCharacterIds = allIds;
      if (this.currentList) {
        this.currentList.poolCharacterIds = [...allIds];
      }
      this.poolSortOrder = 'default';
      this.clearSelectedCharacters();

      this.saveState();
      this.refreshIcons();
    },


    handlePoolClick(event: any) {
      if (Date.now() < pointerDragRuntime.suppressClickUntil) return;
      if (this.selectedCharacterIds && this.selectedCharacterIds.length > 0) {
        this.clearSelectedCharacters();
      }
    },


    handlePoolItemDrop(event: any, charId: any, index: any) {
      event.preventDefault();
      event.stopPropagation();
      const targetSide = this.dragOverTarget?.side || 'left';
      this.dragOverTarget = null;

      // 1. Archivos externos soltados
      const droppedFiles = event.dataTransfer?.files;
      if (droppedFiles && droppedFiles.length > 0) {
        this.handleBatchFilesDropOnPool(droppedFiles);
        this.endDrag();
        return;
      }

      const raw = event.dataTransfer?.getData('text/plain') || this.draggingCharId;
      if (!raw) {
        this.endDrag();
        return;
      }

      // Si es un operador de fila o herramienta, se descarta del banco
      if (raw.startsWith('op:') || raw.startsWith('tool:')) {
        if (raw.startsWith('op:')) {
          this.tiers.forEach((t: any) => {
            t.characterIds = (t.characterIds || []).filter((id: any) => id !== raw);
          });
          this.saveState();
        }
        this.endDrag();
        return;
      }

      // Si se soltó sobre sí mismo
      if (raw === charId) {
        this.endDrag();
        return;
      }

      this.reorderOrInsertPoolItem(raw, charId, index, targetSide);
      this.endDrag();
    },


    handleDragLeavePool(event: any) {
      const types = Array.from(event.dataTransfer?.types || []);
      if (types.includes('Files') || this.isExternalFileDragOverPool) {
        event.preventDefault();
        if (!event.relatedTarget || !event.currentTarget?.contains(event.relatedTarget)) {
          this._poolDragTargetCount = 0;
          this.isExternalFileDragOverPool = false;
          return;
        }
        this._poolDragTargetCount = Math.max(0, (this._poolDragTargetCount || 0) - 1);
        if (this._poolDragTargetCount === 0) {
          this.isExternalFileDragOverPool = false;
        }
      }
    },


    handleDropOnPool(event: any) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      this._poolDragTargetCount = 0;
      this.isExternalFileDragOverPool = false;

      // 1. Caso: Se soltaron archivos externos desde el explorador del sistema (Windows/Mac/Linux)
      const droppedFiles = event.dataTransfer?.files;
      if (droppedFiles && droppedFiles.length > 0) {
        this.handleBatchFilesDropOnPool(droppedFiles);
        this.endDrag();
        return;
      }

      // 2. Caso: Se soltó un elemento interno del tablero
      const raw = event.dataTransfer?.getData('text/plain') || this.draggingCharId;
      if (!raw) {
        this.endDrag();
        return;
      }
      // Si se soltó un operador de fila en el banco, simplemente se remueve
      if (raw.startsWith('op:')) {
        this.tiers.forEach((t: any) => {
          t.characterIds = (t.characterIds || []).filter((id: any) => id !== raw);
        });
        this.saveState();
        this.endDrag();
        return;
      }
      if (raw.startsWith('tool:')) {
        this.endDrag();
        return;
      }

      // Si se soltó un grupo de selección múltiple hacia el banco
      if (this.selectedCharacterIds.length > 1 && this.selectedCharacterIds.includes(raw)) {
        this.unassignMultipleCharacters([...this.selectedCharacterIds]);
        this.endDrag();
        return;
      }

      this.unassignCharacter(raw);
      this.endDrag();
    },


    /**
     * Arrastrar un rango verticalmente desde el asa del monumento para reordenar filas en 1 paso.
     */
    beginTierRowDrag(event: any, tierId: any) {
      if (!event || !tierId || (event.pointerType === 'mouse' && event.button !== 0)) return;
      event.preventDefault();
      event.stopPropagation();

      const startY = event.clientY;
      let started = false;
      let overId: string | null = null;
      let overSide: 'before' | 'after' = 'before';

      const onMove = (ev: PointerEvent) => {
        if (!started) {
          if (Math.abs(ev.clientY - startY) < 6) return;
          started = true;
          this.tierRowDragId = tierId;
          document.body.classList.add('is-tier-dragging');
        }

        const lanes = Array.from(document.querySelectorAll('#tierlist-render-board .tierlist-row-lane[data-tier-id]')) as HTMLElement[];
        let matchedId: string | null = null;
        let matchedSide: 'before' | 'after' = 'before';

        for (const lane of lanes) {
          const rect = lane.getBoundingClientRect();
          if (ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
            matchedId = lane.dataset.tierId || null;
            matchedSide = ev.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
            break;
          }
        }

        if (!matchedId && lanes.length > 0) {
          const firstRect = lanes[0].getBoundingClientRect();
          const lastRect = lanes[lanes.length - 1].getBoundingClientRect();
          if (ev.clientY < firstRect.top) {
            matchedId = lanes[0].dataset.tierId || null;
            matchedSide = 'before';
          } else if (ev.clientY > lastRect.bottom) {
            matchedId = lanes[lanes.length - 1].dataset.tierId || null;
            matchedSide = 'after';
          }
        }

        overId = matchedId;
        overSide = matchedSide;
        this.tierRowDragOverId = matchedId && matchedId !== tierId ? matchedId : null;
        this.tierRowDragSide = matchedSide;
      };

      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        document.body.classList.remove('is-tier-dragging');
        this.tierRowDragId = null;
        this.tierRowDragOverId = null;
        this.tierRowDragSide = 'before';
      };

      const onUp = () => {
        const src = tierId;
        const dst = overId;
        const side = overSide;
        const didStart = started;
        cleanup();
        if (didStart && dst && dst !== src) {
          this.reorderTierById(src, dst, side);
        }
      };

      const onCancel = () => cleanup();

      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    },
  };
}
