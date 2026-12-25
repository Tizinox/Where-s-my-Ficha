/**
 * @file src/ui/controllers/uiControllers.ts
 * Controladores reactivos reutilizables de Alpine.js extraídos de las vistas.
 */

export interface AlpineRegistry {
  data: (name: string, callback: (...args: any[]) => Record<string, any>) => void;
  store: (name: string) => any;
}

export type SheetVisualVariant = 'unified' | 'classic';

/**
 * Registra todos los controladores UI compartidos en Alpine antes de Alpine.start().
 */
export function registerUiControllers(Alpine: AlpineRegistry): void {
  Alpine.data('sheetVisualMedia', (variant: SheetVisualVariant = 'unified') => ({
    visualTab: 'avatar' as 'avatar' | 'banner' | 'icon',
    isDragging: false,
    newSkillName: '',
    newWeaponName: '',
    newQuoteText: '',

    // ── Estado de Modo Edición & Drag-and-Drop en 3 columnas (Ficha A) ──
    addBoxMenuOpen: false,
    addBoxTargetCol: 2 as 0 | 1 | 2,
    addBoxMenuStyle: '',
    addBoxMenuAnchorEl: null as HTMLElement | null,
    hiddenDrawerOpen: false,

    openAddBoxMenu(triggerEl: HTMLElement | null, targetCol: 0 | 1 | 2 | null = null) {
      if (this.addBoxMenuOpen && triggerEl && this.addBoxMenuAnchorEl === triggerEl && (targetCol === null || this.addBoxTargetCol === targetCol)) {
        this.closeAddBoxMenu();
        return;
      }
      if (targetCol === 0 || targetCol === 1 || targetCol === 2) {
        this.addBoxTargetCol = targetCol;
      }
      this.addBoxMenuAnchorEl = triggerEl || null;
      if (typeof window !== 'undefined' && triggerEl?.getBoundingClientRect) {
        const rect = triggerEl.getBoundingClientRect();
        const menuW = 288;
        const menuH = 340;
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 800;
        const preferredLeft = rect.right - menuW;
        const left = Math.max(12, Math.min(vw - menuW - 12, preferredLeft < 12 ? rect.left : preferredLeft));
        const openUp = rect.bottom + menuH > vh - 12 && rect.top > menuH + 12;
        const top = openUp
          ? Math.max(12, rect.top - menuH - 6)
          : Math.max(12, Math.min(vh - menuH - 12, rect.bottom + 6));
        this.addBoxMenuStyle = `position: fixed; z-index: 999960; left: ${Math.round(left)}px; top: ${Math.round(top)}px;`;
      } else {
        this.addBoxMenuStyle = 'position: fixed; z-index: 999960; left: 16px; top: 80px;';
      }
      this.addBoxMenuOpen = true;
    },

    closeAddBoxMenu() {
      this.addBoxMenuOpen = false;
      this.addBoxMenuAnchorEl = null;
    },
    dragArmedBoxId: null as string | null,
    draggedBoxId: null as string | null,
    dropTargetCol: null as number | null,
    dropTargetBoxId: null as string | null,
    dropTargetPos: null as 'before' | 'after' | null,

    startUnifiedBoxPointerDrag(boxId: string, boxTitle: string, event: PointerEvent) {
      const charStore = Alpine.store('characters');
      if (!charStore?.unifiedEditMode) return;
      const engine = (window as any).SmoothDrag;
      if (!engine || !event) return;

      const sourceEl = (event.currentTarget as HTMLElement | null)?.closest?.('[data-unified-box-id]') as HTMLElement | null;
      let prevCol: number | null = null;
      let prevIdx: number | null = null;
      let prevPos: 'before' | 'after' | null = null;

      engine.beginPointerDrag({
        event,
        threshold: 5,
        sourceEl,
        ghost: {
          label: boxTitle || 'Caja de ficha',
          badge: 'Ficha A',
        },
        onStart: () => {
          this.draggedBoxId = boxId;
        },
        onMove: ({ clientX, clientY }: { clientX: number; clientY: number }) => {
          const sheetEl = document.getElementById('unified-character-sheet');
          if (!sheetEl) return { indicator: null, result: null };
          const colEls = Array.from(sheetEl.querySelectorAll('[data-unified-col]')) as HTMLElement[];

          let targetColEl: HTMLElement | null = null;
          let targetColIdx: 0 | 1 | 2 | null = null;
          let bestColDist = Infinity;

          for (const colEl of colEls) {
            const cr = colEl.getBoundingClientRect();
            if (cr.width <= 0 || cr.height <= 0) continue;
            const dx = clientX < cr.left ? cr.left - clientX : (clientX > cr.right ? clientX - cr.right : 0);
            const dy = clientY < cr.top ? cr.top - clientY : (clientY > cr.bottom ? clientY - cr.bottom : 0);
            const dist = dx * 2 + dy * 0.4;
            if (dx <= 48 && dy <= 80 && dist < bestColDist) {
              bestColDist = dist;
              targetColEl = colEl;
              targetColIdx = Number(colEl.getAttribute('data-unified-col')) as 0 | 1 | 2;
            }
          }

          if (!targetColEl || targetColIdx === null) {
            return { indicator: null, result: null };
          }

          const boxEls = Array.from(targetColEl.querySelectorAll(':scope > [data-unified-box-id]')) as HTMLElement[];
          if (boxEls.length === 0) {
            const cr = targetColEl.getBoundingClientRect();
            return {
              indicator: {
                mode: 'outline',
                x: cr.left,
                y: cr.top,
                width: cr.width,
                height: Math.max(120, cr.height),
                label: `↓ Soltar en Columna ${targetColIdx + 1}`,
              },
              result: { colIdx: targetColIdx, targetBoxId: null, pos: 'after' as const },
            };
          }

          const draggedIdxInCol = boxEls.findIndex(el => el.getAttribute('data-unified-box-id') === boxId);
          if (prevCol !== targetColIdx) {
            prevCol = targetColIdx;
            prevIdx = null;
            prevPos = null;
          }

          const match = engine.resolveLinearDrop(boxEls, clientX, clientY, {
            axis: 'vertical',
            hysteresisPx: 8,
            prevIndex: prevIdx,
            prevPos,
            draggedIndex: draggedIdxInCol >= 0 ? draggedIdxInCol : null,
            gapOffset: 6,
          });

          if (!match) {
            return { indicator: null, result: null };
          }

          prevIdx = match.index;
          prevPos = match.pos;
          const targetBoxId = match.el.getAttribute('data-unified-box-id');
          return {
            indicator: {
              mode: 'horizontal',
              x: match.lineX,
              y: match.lineY,
              width: match.lineWidth,
              height: 3,
            },
            result: { colIdx: targetColIdx, targetBoxId, pos: match.pos },
          };
        },
        onDrop: (res: { colIdx: 0 | 1 | 2; targetBoxId: string | null; pos: 'before' | 'after' } | undefined) => {
          this.resetUnifiedDrag();
          if (!res) return;
          const sheetEl = document.getElementById('unified-character-sheet');
          const colBoxes = charStore?.getUnifiedColumnBoxes?.(res.colIdx, true) || [];
          let insertIdx: number | null = null;
          if (res.targetBoxId) {
            const targetIdx = colBoxes.findIndex((b: any) => b.id === res.targetBoxId);
            if (targetIdx !== -1) {
              insertIdx = res.pos === 'before' ? targetIdx : targetIdx + 1;
            }
          }
          engine.runWithFlip(
            sheetEl,
            '[data-unified-box-id]',
            () => {
              charStore?.moveUnifiedBoxTo?.(boxId, res.colIdx, insertIdx);
            },
            'data-unified-box-id',
            240
          );
        },
        onCancel: () => {
          this.resetUnifiedDrag();
        },
      });
    },

    moveUnifiedBoxAnimated(fn: () => void) {
      const engine = (window as any).SmoothDrag;
      const sheetEl = document.getElementById('unified-character-sheet');
      if (engine && sheetEl) {
        engine.runWithFlip(sheetEl, '[data-unified-box-id]', fn, 'data-unified-box-id', 230);
      } else {
        fn();
      }
    },

    startUnifiedBoxDrag(boxId: string, event: DragEvent) {
      if (this.dragArmedBoxId !== boxId) {
        event.preventDefault();
        return;
      }
      this.draggedBoxId = boxId;
      this.dropTargetCol = null;
      this.dropTargetBoxId = null;
      this.dropTargetPos = null;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', boxId);
      }
    },

    handleUnifiedBoxDragOver(colIdx: number, boxId: string, el: HTMLElement, event: DragEvent) {
      if (!this.draggedBoxId) return;
      if (this.draggedBoxId === boxId) {
        this.dropTargetCol = null;
        this.dropTargetBoxId = null;
        this.dropTargetPos = null;
        return;
      }
      const rect = el.getBoundingClientRect();
      const relY = (event.clientY - rect.top) / Math.max(1, rect.height);
      this.dropTargetCol = colIdx;
      this.dropTargetBoxId = boxId;
      this.dropTargetPos = relY < 0.5 ? 'before' : 'after';
    },

    handleUnifiedColDragOver(colIdx: number) {
      if (!this.draggedBoxId) return;
      this.dropTargetCol = colIdx;
      this.dropTargetBoxId = null;
      this.dropTargetPos = 'after';
    },

    handleUnifiedDrop(colIdx: 0 | 1 | 2) {
      const boxId = this.draggedBoxId;
      if (!boxId) {
        this.resetUnifiedDrag();
        return;
      }
      const charStore = Alpine.store('characters');
      const colBoxes = charStore?.getUnifiedColumnBoxes?.(colIdx, true) || [];
      let insertIdx: number | null = null;
      if (this.dropTargetBoxId && this.dropTargetCol === colIdx) {
        const targetIdx = colBoxes.findIndex((b: any) => b.id === this.dropTargetBoxId);
        if (targetIdx !== -1) {
          insertIdx = this.dropTargetPos === 'before' ? targetIdx : targetIdx + 1;
        }
      }
      charStore?.moveUnifiedBoxTo?.(boxId, colIdx, insertIdx);
      this.resetUnifiedDrag();
    },

    resetUnifiedDrag() {
      this.dragArmedBoxId = null;
      this.draggedBoxId = null;
      this.dropTargetCol = null;
      this.dropTargetBoxId = null;
      this.dropTargetPos = null;
    },

    get activeData() {
      const charStore = Alpine.store('characters');
      const b = charStore.active?.basics || {};
      const isClassic = variant === 'classic';

      if (this.visualTab === 'banner') {
        return {
          type: 'banner',
          shortLabel: 'Báner',
          title: 'Báner Panorámico',
          dataUrl: b.bannerDataUrl,
          transform: b.bannerTransform,
          modeClass: 'banner-mode',
          aspectLabel: '16:5 Panorámico',
          recommended: isClassic ? '1920 × 600 px · Horizontal' : '1920 × 600 px · Panorámico 16:5',
          emptyLabel: 'Sin Báner',
          desc: 'Fondo cinematográfico para la tarjeta de presentación en la lista de personajes.',
        };
      }

      if (this.visualTab === 'icon') {
        return {
          type: 'icon',
          shortLabel: 'Ícono',
          title: 'Ícono de Perfil',
          dataUrl: b.iconDataUrl,
          transform: b.iconTransform,
          modeClass: 'icon-mode',
          aspectLabel: '1:1 Cuadrado',
          recommended: isClassic ? '512 × 512 px · Cuadrado' : '512 × 512 px · Cuadrado 1:1',
          emptyLabel: 'Sin Ícono',
          desc: 'Miniatura para badges de lista, chat y navegación.',
        };
      }

      return {
        type: 'avatar',
        shortLabel: 'Imagen',
        title: isClassic ? 'Avatar Principal' : 'Imagen del Personaje',
        dataUrl: b.avatarDataUrl,
        transform: b.avatarTransform,
        modeClass: 'avatar-mode',
        aspectLabel: '3:4 Retrato',
        recommended: isClassic ? '768 × 1024 px · Vertical 3:4' : '768 × 1024 px · Retrato 3:4',
        emptyLabel: 'Sin Ilustración',
        desc: 'Ilustración del personaje en formato vertical para ficha de perfil.',
      };
    },

    handleDrop(e: DragEvent) {
      this.isDragging = false;
      const appStore = Alpine.store('app');
      const charStore = Alpine.store('characters');
      if (charStore?.active?.isLocked) {
        appStore.toast('Ficha protegida contra edición. Desbloquéala para cambiar imágenes.', 'warning');
        return;
      }
      const file = e.dataTransfer?.files?.[0];
      if (file && file.type.startsWith('image/')) {
        appStore.openCropper(file, this.visualTab, charStore.activeId);
      } else {
        appStore.toast(
          variant === 'classic'
            ? 'Por favor arrastra un archivo de imagen válido.'
            : 'Arrastra un archivo de imagen válido.',
          'warning',
        );
      }
    },

    addQuickSkill() {
      const charStore = Alpine.store('characters');
      if (!charStore?.active) return;
      if (charStore.active.isLocked) {
        Alpine.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        return;
      }
      const title = String(this.newSkillName || '').trim();
      if (!Array.isArray(charStore.active.skills)) charStore.active.skills = [];
      charStore.active.skills.push({
        id: 'sk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        type: 'active',
        title,
        summary: '',
        effect: '',
        td: '',
        cd: '',
        cost: '',
        condicion: '',
        tier: '',
        range: '',
        elementType: '',
        drawback: '',
        tags: [],
        imageDataUrl: '',
        imageIsGif: false,
        imageFit: 'contain',
        imageTransform: '',
      });
      this.newSkillName = '';
      charStore.scheduleAutoSave?.();
      charStore.updateOverallCompletion?.();
    },

    removeSkill(idx: number) {
      const charStore = Alpine.store('characters');
      if (!charStore?.active || !Array.isArray(charStore.active.skills)) return;
      if (charStore.active.isLocked) {
        Alpine.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        return;
      }
      charStore.active.skills.splice(idx, 1);
      charStore.scheduleAutoSave?.();
      charStore.updateOverallCompletion?.();
    },

    addQuickWeapon() {
      const charStore = Alpine.store('characters');
      if (!charStore?.active) return;
      if (charStore.active.isLocked) {
        Alpine.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        return;
      }
      const name = String(this.newWeaponName || '').trim();
      if (!Array.isArray(charStore.active.weapons)) charStore.active.weapons = [];
      charStore.active.weapons.push({
        id: 'wp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name,
        weaponType: 'Principal',
        rarity: 'Común',
        rarityColor: '',
        tags: [],
        damage: '',
        range: '',
        cd: '',
        td: '',
        linkedSkillId: '',
        properties: '',
        lore: '',
        imageDataUrl: '',
        imageIsGif: false,
        imageFit: 'contain',
        imageTransform: '',
        imageOrientation: 'horizontal',
      });
      this.newWeaponName = '';
      charStore.scheduleAutoSave?.();
      charStore.updateOverallCompletion?.();
    },

    removeWeapon(idx: number) {
      const charStore = Alpine.store('characters');
      if (!charStore?.active || !Array.isArray(charStore.active.weapons)) return;
      if (charStore.active.isLocked) {
        Alpine.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        return;
      }
      charStore.active.weapons.splice(idx, 1);
      charStore.scheduleAutoSave?.();
      charStore.updateOverallCompletion?.();
    },

    addQuickQuote() {
      const charStore = Alpine.store('characters');
      if (!charStore?.active) return;
      if (charStore.active.isLocked) {
        Alpine.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        return;
      }
      const quote = String(this.newQuoteText || '').trim();
      if (typeof charStore.addQuote === 'function') {
        charStore.addQuote(quote, true);
      } else {
        if (!charStore.active.basics) charStore.active.basics = {};
        if (!Array.isArray(charStore.active.basics.quotes)) charStore.active.basics.quotes = [];
        charStore.active.basics.quotes.push(quote);
        charStore.scheduleAutoSave?.();
      }
      this.newQuoteText = '';
    },
  }));
}

