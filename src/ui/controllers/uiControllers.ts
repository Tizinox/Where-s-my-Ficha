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
    hiddenDrawerOpen: false,
    dragArmedBoxId: null as string | null,
    draggedBoxId: null as string | null,
    dropTargetCol: null as number | null,
    dropTargetBoxId: null as string | null,
    dropTargetPos: null as 'before' | 'after' | null,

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

