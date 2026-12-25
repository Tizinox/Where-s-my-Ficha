/**
 * store/characters/folders.js
 * Gestión de carpetas organizadoras, agrupación de personajes y operaciones Drag y Drop.
 */

import { db } from '@core/db/dexie.ts';
import { compressImage } from '@core/media/imageCompressor.js';
import { ls } from '@core/db/storage.ts';
import { escapeHtml, sanitizeHexColor } from '@core/security/sanitize.ts';

export function createFolderMethods() {
  return {
    folders: [],
    activeFolderId: ls.get('superficha_active_folder_id', 'all') || 'all', // 'all' | 'unassigned' | folderId
    folderModalOpen: false,
    folderModalMode: 'create', // 'create' | 'edit'
    folderForm: {
      id: null,
      name: '',
      icon: 'folder',
      customLogo: null,
      customLogoTransform: '',
      logoTransform: { zoom: 100, x: 50, y: 50 },
      color: '#00F0FF'
    },
    folderIconsCatalog: [
      'folder', 'sword', 'shield', 'skull', 'crown', 'zap', 'flame',
      'users', 'heart', 'sparkles', 'crosshair', 'book-open', 'bot',
      'ghost', 'target', 'gem', 'star', 'tag', 'box', 'archive'
    ],
    folderColorsCatalog: [
      '#00F0FF', '#F59E0B', '#EF4444', '#A855F7', '#10B981',
      '#EC4899', '#3B82F6', '#8B5CF6', '#F97316', '#64748B'
    ],

    // Estado Drag and Drop (Fichas, Apilado entre Fichas y Reorden de Carpetas)
    draggingCharId: null,
    dragOverCharId: null,
    dragOverFolderId: null,
    draggingFolderId: null,
    dragOverFolderOrderId: null,
    recentlyUpdatedFolderId: null,
    _folderPulseTimer: null,
    pendingStackCharIds: [],
    showFolderDeck: ls.get('superficha_show_folder_deck', 'false') === 'true',

    // Estado Confirmación de Eliminación de Carpeta (Modal dedicado sin confirm nativo)
    deleteFolderTarget: null,

    toggleFolderDeck() {
      this.showFolderDeck = !this.showFolderDeck;
      ls.set('superficha_show_folder_deck', this.showFolderDeck ? 'true' : 'false');
    },

    getFolderById(folderId) {
      if (!folderId) return null;
      return (this.folders || []).find(f => f.id === folderId) || null;
    },

    isDraggingAssignedChar() {
      if (!this.draggingCharId) return false;
      const c = (this.list || []).find(ch => ch.id === this.draggingCharId);
      return Boolean(c && c.folderId && this.getFolderById(c.folderId));
    },

    getCharCardThumbUrl(char) {
      if (!char) return '';
      const pfp = char.basics?.useIconForPfp
        ? (char.basics?.iconDataUrl || char.basics?.avatarDataUrl)
        : (char.basics?.avatarDataUrl || char.basics?.iconDataUrl);
      return pfp || char.basics?.bannerDataUrl || char.visualSettings?.backgroundUrl || '';
    },

    getFolderPreviewChars(folderId, limit = 3) {
      if (!folderId) return [];
      const inFolder = (this.list || []).filter(c => c.folderId === folderId);
      const sorted = [...inFolder].sort((a, b) => {
        const aHas = this.getCharCardThumbUrl(a) ? 1 : 0;
        const bHas = this.getCharCardThumbUrl(b) ? 1 : 0;
        if (aHas !== bHas) return bHas - aHas;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
      return sorted.slice(0, limit);
    },

    getPendingStackChars() {
      if (!Array.isArray(this.pendingStackCharIds) || this.pendingStackCharIds.length === 0) return [];
      return this.pendingStackCharIds
        .map(id => (this.list || []).find(c => c.id === id))
        .filter(Boolean);
    },

    pulseFolderBadge(folderId) {
      if (!folderId) return;
      this.recentlyUpdatedFolderId = folderId;
      if (this._folderPulseTimer) clearTimeout(this._folderPulseTimer);
      this._folderPulseTimer = setTimeout(() => {
        if (this.recentlyUpdatedFolderId === folderId) {
          this.recentlyUpdatedFolderId = null;
        }
      }, 950);
    },

    confirmDeleteFolder(folder) {
      if (!folder) return;
      this.deleteFolderTarget = folder;
      window.Alpine?.nextTick(() => window.lucide?.createIcons?.());
    },

    cancelDeleteFolder() {
      this.deleteFolderTarget = null;
    },

    async executeDeleteFolder() {
      if (!this.deleteFolderTarget) return;
      const folderId = this.deleteFolderTarget.id;
      this.deleteFolderTarget = null;
      await this.deleteFolder(folderId);
    },

    renderFolderIconSvg(iconName, className = 'w-4 h-4', color = 'currentColor', strokeWidth = 1.25) {
      const name = String(iconName || 'folder').trim();
      const pascal = name.replace(/(^\w|-\w)/g, t => t.replace(/-/g, '').toUpperCase());
      const safeColor = color === 'currentColor' ? 'currentColor' : sanitizeHexColor(color, 'currentColor');
      const safeClass = escapeHtml(className);
      const safeStrokeWidth = Number.isFinite(Number(strokeWidth)) ? Number(strokeWidth) : 1.25;
      const iconLib = window.lucideIcons || {};
      const iconNode = iconLib[pascal] || iconLib['Folder'];
      if (!iconNode || !Array.isArray(iconNode)) {
        return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${safeColor}" stroke-width="${safeStrokeWidth}" stroke-linecap="round" stroke-linejoin="round" class="${safeClass}"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>`;
      }
      const children = iconNode.map(([tag, attrs]) => {
        const safeTag = escapeHtml(tag);
        const attrStr = Object.entries(attrs).map(([k, v]) => `${escapeHtml(k)}="${escapeHtml(v)}"`).join(' ');
        return `<${safeTag} ${attrStr}></${safeTag}>`;
      }).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${safeColor}" stroke-width="${safeStrokeWidth}" stroke-linecap="round" stroke-linejoin="round" class="${safeClass}">${children}</svg>`;
    },

    getFolderLogoStyle(item) {
      if (!item) return '';
      if (item.customLogoTransform) {
        return item.customLogoTransform;
      }
      const t = item.logoTransform || { zoom: 100, x: 50, y: 50 };
      const zoom = (typeof t.zoom === 'number' ? t.zoom : 100) / 100;
      const x = typeof t.x === 'number' ? t.x : 50;
      const y = typeof t.y === 'number' ? t.y : 50;
      return `object-fit: cover; object-position: ${x}% ${y}%; transform: scale(${zoom}); transform-origin: ${x}% ${y}%;`;
    },

    resetFolderLogoTransform() {
      this.folderForm.customLogoTransform = '';
      this.folderForm.logoTransform = { zoom: 100, x: 50, y: 50 };
    },

    adjustFolderLogoZoom(delta) {
      const current = this.folderForm.logoTransform?.zoom || 100;
      const next = Math.max(50, Math.min(300, current + delta));
      this.folderForm.logoTransform.zoom = next;
    },

    openFolderLogoCropper() {
      if (!this.folderForm.customLogo) {
        window.Alpine?.store('app')?.toast('Primero debes subir un logo o GIF.', 'info');
        return;
      }
      window.Alpine?.store('app')?.openCropper(this.folderForm.customLogo, 'folder_icon');
    },

    async processCroppedFolderLogo(file) {
      try {
        let dataUrl;
        try {
          dataUrl = await compressImage(file, { maxWidth: 350, maxHeight: 350, quality: 0.9 });
        } catch {
          dataUrl = await new Promise((resolve) => {
            const r = new FileReader();
            r.onload = (e) => resolve(e.target.result);
            r.readAsDataURL(file);
          });
        }
        this.folderForm.customLogo = dataUrl;
        this.folderForm.customLogoTransform = '';
        this.folderForm.logoTransform = { zoom: 100, x: 50, y: 50 };
        window.Alpine?.store('app')?.toast('Logo de carpeta recortado y encuadrado ✓', 'success');
        setTimeout(() => {
          const el = document.getElementById('folder-name-input');
          if (el && !this.folderForm.name?.trim()) el.focus();
        }, 150);
      } catch (err) {
        console.error(err);
        window.Alpine?.store('app')?.toast('Error al procesar el logo.', 'error');
      }
    },

    async processCroppedFolderLogoGif(dataUrl, cssTransform) {
      this.folderForm.customLogo = dataUrl;
      this.folderForm.customLogoTransform = cssTransform;
      this.folderForm.logoTransform = { zoom: 100, x: 50, y: 50 };
      window.Alpine?.store('app')?.toast('Logo GIF de carpeta guardado con encuadre visual ✓', 'success');
      setTimeout(() => {
        const el = document.getElementById('folder-name-input');
        if (el && !this.folderForm.name?.trim()) el.focus();
      }, 150);
    },

    async saveFolders() {
      try {
        const raw = window.Alpine?.raw ? window.Alpine.raw(this.folders) : this.folders;
        const serialized = JSON.parse(JSON.stringify(raw));
        await db.meta.put({ key: 'folders', value: serialized });
        ls.setJSON('superficha_folders', serialized);
      } catch (e) {
        console.error('[characters] Error guardando carpetas:', e);
      }
    },

    openCreateFolderModal(preassignCharIds = []) {
      this.folderModalMode = 'create';
      const defaultColor = window.Alpine?.store('settings')?.accentColor || '#00F0FF';
      this.pendingStackCharIds = Array.isArray(preassignCharIds)
        ? [...new Set(preassignCharIds.filter(Boolean))]
        : [];
      this.folderForm = {
        id: null,
        name: '',
        icon: 'folder',
        customLogo: null,
        customLogoTransform: '',
        logoTransform: { zoom: 100, x: 50, y: 50 },
        color: defaultColor
      };
      this.folderModalOpen = true;
      setTimeout(() => {
        const el = document.getElementById('folder-name-input');
        if (el) el.focus();
      }, 80);
    },

    openCreateFolderForChars(charIds) {
      this.openCreateFolderModal(Array.isArray(charIds) ? charIds : [charIds]);
    },

    openEditFolderModal(folder) {
      if (!folder) return;
      this.folderModalMode = 'edit';
      this.pendingStackCharIds = [];
      this.folderForm = {
        id: folder.id,
        name: folder.name || '',
        icon: folder.icon || 'folder',
        customLogo: folder.customLogo || null,
        customLogoTransform: folder.customLogoTransform || '',
        logoTransform: folder.logoTransform ? JSON.parse(JSON.stringify(folder.logoTransform)) : { zoom: 100, x: 50, y: 50 },
        color: folder.color || '#00F0FF'
      };
      this.folderModalOpen = true;
    },

    closeFolderModal() {
      this.folderModalOpen = false;
      this.pendingStackCharIds = [];
    },

    uploadFolderLogo(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast('Por favor selecciona un archivo de imagen o GIF válido.', 'warning');
        return;
      }
      window.Alpine?.store('app')?.openCropper(file, 'folder_icon');
      if (event.target) event.target.value = '';
    },

    removeFolderLogo() {
      this.folderForm.customLogo = null;
      this.folderForm.customLogoTransform = '';
      this.folderForm.logoTransform = { zoom: 100, x: 50, y: 50 };
    },

    async saveFolderForm() {
      const name = String(this.folderForm.name || '').trim();
      if (!name) {
        window.Alpine?.store('app')?.toast('Por favor escribe un nombre para la carpeta.', 'warning');
        return;
      }

      if (this.folderModalMode === 'create') {
        const defaultColor = window.Alpine?.store('settings')?.accentColor || '#00F0FF';
        const newFolder = {
          id: crypto.randomUUID(),
          name,
          icon: this.folderForm.icon || 'folder',
          customLogo: this.folderForm.customLogo || null,
          customLogoTransform: this.folderForm.customLogoTransform || '',
          logoTransform: this.folderForm.logoTransform ? JSON.parse(JSON.stringify(this.folderForm.logoTransform)) : { zoom: 100, x: 50, y: 50 },
          color: this.folderForm.color || defaultColor,
          createdAt: Date.now(),
          order: this.folders.length
        };
        this.folders.push(newFolder);
        await this.saveFolders();

        // Si se creó apilando fichas entre sí o desde una ficha, asignarlas automáticamente
        const toAssign = Array.isArray(this.pendingStackCharIds) ? [...this.pendingStackCharIds] : [];
        this.pendingStackCharIds = [];
        let assignedCount = 0;
        for (const charId of toAssign) {
          const char = (this.list || []).find(c => c.id === charId);
          if (char) {
            char.folderId = newFolder.id;
            char.updatedAt = Date.now();
            await this._persist(char);
            assignedCount++;
          }
        }
        if (assignedCount > 0 && this.selectedIds?.length) {
          this.clearSelection?.();
        }

        this.activeFolderId = newFolder.id;
        ls.set('superficha_active_folder_id', newFolder.id);
        this.pulseFolderBadge(newFolder.id);
        const toastMsg = assignedCount > 0
          ? `Carpeta «${name}» creada con ${assignedCount} ${assignedCount === 1 ? 'ficha' : 'fichas'} ✓`
          : `Carpeta «${name}» creada ✓`;
        window.Alpine?.store('app')?.toast(toastMsg, 'success');
      } else {
        const folder = this.folders.find(f => f.id === this.folderForm.id);
        if (folder) {
          folder.name = name;
          folder.icon = this.folderForm.icon || 'folder';
          folder.customLogo = this.folderForm.customLogo || null;
          folder.customLogoTransform = this.folderForm.customLogoTransform || '';
          folder.logoTransform = this.folderForm.logoTransform ? JSON.parse(JSON.stringify(this.folderForm.logoTransform)) : { zoom: 100, x: 50, y: 50 };
          folder.color = this.folderForm.color || '#00F0FF';
          await this.saveFolders();
          window.Alpine?.store('app')?.toast(`Carpeta «${name}» actualizada ✓`, 'success');
        }
      }

      this.folderModalOpen = false;
      this.currentPage = 1;
    },

    async deleteFolder(folderId) {
      const folder = this.folders.find(f => f.id === folderId);
      const folderName = folder?.name || 'Carpeta';

      // Desvincular fichas de esta carpeta y persistir
      let count = 0;
      for (const char of this.list) {
        if (char.folderId === folderId) {
          char.folderId = null;
          char.updatedAt = Date.now();
          await this._persist(char);
          count++;
        }
      }

      this.folders = this.folders.filter(f => f.id !== folderId);
      await this.saveFolders();

      if (this.activeFolderId === folderId) {
        this.activeFolderId = 'all';
        ls.set('superficha_active_folder_id', 'all');
      }

      const msg = count > 0 
        ? `Carpeta «${folderName}» eliminada. ${count} ficha(s) devuelta(s) a Sin Carpeta.`
        : `Carpeta «${folderName}» eliminada.`;
      window.Alpine?.store('app')?.toast(msg, 'info');
    },

    setActiveFolder(folderId) {
      this.activeFolderId = folderId || 'all';
      ls.set('superficha_active_folder_id', this.activeFolderId);
      if (typeof this.setFilterFavorite === 'function') {
        this.setFilterFavorite(false);
      } else {
        this.filterFavorite = false;
        ls.set('superficha_filter_favorite', 'false');
      }
      this.currentPage = 1;
    },

    getFolderCharCount(folderId) {
      return (this.list || []).filter(c => c.folderId === folderId).length;
    },

    getFolderName(folderId) {
      if (!folderId) return 'Sin Carpeta';
      const f = (this.folders || []).find(fold => fold.id === folderId);
      return f ? f.name : 'Sin Carpeta';
    },

    // ── Drag y Drop Handlers (Fichas, Apilado entre Fichas y Reorden de Carpetas) ──
    startCharPointerDrag(e, char) {
      if (!e || !char) return;
      if (e.target?.closest?.('button, a, input, select, textarea, [role="menu"], [data-no-drag]')) return;
      const engine = window.SmoothDrag;
      if (!engine) return;

      const charId = char.id;
      const isMulti = this.selectedIds && this.selectedIds.includes(charId) && this.selectedIds.length > 1;
      const sourceEl = e.currentTarget || null;

      engine.beginPointerDrag({
        event: e,
        threshold: 8,
        sourceEl,
        ghost: {
          label: isMulti ? `${this.selectedIds.length} fichas seleccionadas` : ((char.name || '').trim() || 'Ficha sin nombre'),
          badge: isMulti ? 'Lote' : 'Ficha',
          accent: this.getCharAccentColor?.(char),
        },
        onStart: () => {
          this.draggingFolderId = null;
          this.dragOverFolderOrderId = null;
          this.draggingCharId = charId;
        },
        onMove: ({ clientX, clientY }) => {
          // 1. Comprobar carpetas destino (pestañas y tarjetas de colección)
          const folderTargets = Array.from(document.querySelectorAll('[data-folder-drop-id]'));
          for (const el of folderTargets) {
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
              const targetFolderId = el.getAttribute('data-folder-drop-id');
              if (!targetFolderId) continue;
              this.dragOverFolderId = targetFolderId;
              this.dragOverCharId = null;
              const folderObj = targetFolderId === 'unassigned' ? null : this.getFolderById(targetFolderId);
              const label = targetFolderId === 'unassigned'
                ? 'Sacar de carpeta'
                : `Añadir a «${folderObj?.name || 'Carpeta'}»`;
              return {
                indicator: {
                  mode: 'outline',
                  x: r.left - 2,
                  y: r.top - 2,
                  width: r.width + 4,
                  height: r.height + 4,
                  accent: folderObj?.color || undefined,
                  label,
                },
                result: { kind: 'folder', folderId: targetFolderId },
              };
            }
          }

          // 2. Comprobar otra ficha para agrupar/apilar en carpeta
          const charTargets = Array.from(document.querySelectorAll('[data-char-drop-id]'));
          for (const el of charTargets) {
            const targetCharId = el.getAttribute('data-char-drop-id');
            if (!targetCharId || targetCharId === charId) continue;
            if (isMulti && this.selectedIds.includes(targetCharId)) continue;
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
              const targetChar = (this.list || []).find(c => c.id === targetCharId);
              this.dragOverFolderId = null;
              this.dragOverCharId = targetCharId;
              return {
                indicator: {
                  mode: 'outline',
                  x: r.left - 2,
                  y: r.top - 2,
                  width: r.width + 4,
                  height: r.height + 4,
                  label: this.getCharStackDropLabel(targetChar),
                },
                result: { kind: 'char', targetCharId },
              };
            }
          }

          this.dragOverFolderId = null;
          this.dragOverCharId = null;
          return { indicator: null, result: null };
        },
        onDrop: async (res) => {
          if (res?.kind === 'folder' && res.folderId) {
            await this.handleDropOnFolder(null, res.folderId);
          } else if (res?.kind === 'char' && res.targetCharId) {
            await this.handleDropOnChar(null, res.targetCharId);
          } else {
            this.endCharDrag();
          }
        },
        onCancel: () => {
          this.endCharDrag();
        },
      });
    },

    startFolderPointerDrag(e, folder) {
      if (!e || !folder?.id) return;
      if (e.target?.closest?.('button:not(.is-folder-tab), a, input, [data-no-drag]')) return;
      const engine = window.SmoothDrag;
      if (!engine) return;

      const folderId = folder.id;
      const sourceEl = e.currentTarget || null;
      const isDeckCard = Boolean(sourceEl?.classList?.contains('folder-deck-card'));
      const containerSelector = isDeckCard ? '.folder-deck-grid' : '.fandom-subnav-tabs';
      const itemSelector = isDeckCard ? '.folder-deck-card[data-folder-drop-id]' : '.fandom-subnav-tab[data-folder-reorder-id]';

      engine.beginPointerDrag({
        event: e,
        threshold: 8,
        sourceEl,
        ghost: {
          label: folder.name || 'Carpeta',
          badge: 'Carpeta',
          accent: folder.color || undefined,
        },
        onStart: () => {
          this.draggingCharId = null;
          this.dragOverCharId = null;
          this.draggingFolderId = folderId;
        },
        onMove: ({ clientX, clientY }) => {
          const container = sourceEl?.closest?.(containerSelector) || document.querySelector(containerSelector);
          if (!container) return { indicator: null, result: null };
          const items = Array.from(container.querySelectorAll(itemSelector));
          if (items.length < 2) return { indicator: null, result: null };

          let bestEl = null;
          let bestRect = null;
          let bestDist = Infinity;
          for (const el of items) {
            const id = el.getAttribute('data-folder-reorder-id') || el.getAttribute('data-folder-drop-id');
            if (!id || id === 'unassigned' || id === 'all' || id === folderId) continue;
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            const dx = clientX < r.left ? r.left - clientX : (clientX > r.right ? clientX - r.right : 0);
            const dy = clientY < r.top ? r.top - clientY : (clientY > r.bottom ? clientY - r.bottom : 0);
            const dist = Math.hypot(dx, dy);
            if (dist < 42 && dist < bestDist) {
              bestDist = dist;
              bestEl = el;
              bestRect = r;
            }
          }

          if (!bestEl || !bestRect) {
            this.dragOverFolderOrderId = null;
            return { indicator: null, result: null };
          }

          const targetId = bestEl.getAttribute('data-folder-reorder-id') || bestEl.getAttribute('data-folder-drop-id');
          this.dragOverFolderOrderId = targetId;
          const isLeft = clientX < (bestRect.left + bestRect.width / 2);

          return {
            indicator: {
              mode: 'vertical',
              x: isLeft ? (bestRect.left - 3) : (bestRect.right + 1),
              y: bestRect.top + 2,
              width: 3,
              height: Math.max(18, bestRect.height - 4),
              accent: folder.color || undefined,
            },
            result: { targetId, container },
          };
        },
        onDrop: async (res) => {
          const targetId = res?.targetId;
          this.endFolderDrag();
          if (targetId && targetId !== folderId) {
            const attrName = isDeckCard ? 'data-folder-drop-id' : 'data-folder-reorder-id';
            engine.runWithFlip(
              res.container || document,
              itemSelector,
              () => {
                void this.reorderFoldersById(folderId, targetId);
              },
              attrName,
              220
            );
          }
        },
        onCancel: () => {
          this.endFolderDrag();
        },
      });
    },

    startCharDrag(e, charId) {
      this.draggingFolderId = null;
      this.dragOverFolderOrderId = null;
      this.draggingCharId = charId;
      const isMulti = this.selectedIds && this.selectedIds.includes(charId) && this.selectedIds.length > 1;
      if (e?.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', charId);
        if (isMulti) {
          e.dataTransfer.setData('application/characters-multiselect', JSON.stringify(this.selectedIds));
        }
      }
    },

    endCharDrag() {
      this.draggingCharId = null;
      this.dragOverCharId = null;
      this.dragOverFolderId = null;
    },

    getCharStackDropLabel(targetChar) {
      if (!targetChar) return 'Agrupar en carpeta';
      const targetFolder = targetChar.folderId ? this.getFolderById(targetChar.folderId) : null;
      if (targetFolder) {
        return `Añadir a «${targetFolder.name}»`;
      }
      return 'Crear carpeta juntas';
    },

    handleDragOverChar(e, targetCharId) {
      if (this.draggingFolderId || !this.draggingCharId || this.draggingCharId === targetCharId) return;
      if (e) {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      }
      this.dragOverCharId = targetCharId;
    },

    handleDragLeaveChar(e, targetCharId) {
      if (e?.currentTarget && e?.relatedTarget && e.currentTarget.contains(e.relatedTarget)) {
        return;
      }
      if (this.dragOverCharId === targetCharId) {
        this.dragOverCharId = null;
      }
    },

    async handleDropOnChar(e, targetCharId) {
      if (this.draggingFolderId) return;
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      const rawData = e?.dataTransfer?.getData('text/plain') || '';
      const charId = (rawData && !rawData.startsWith('folder:')) ? rawData : this.draggingCharId;
      const multiData = e?.dataTransfer?.getData('application/characters-multiselect');

      this.dragOverCharId = null;
      this.dragOverFolderId = null;
      this.draggingCharId = null;

      let idsToMove = [];
      if (multiData) {
        try {
          idsToMove = JSON.parse(multiData);
        } catch (_) {}
      }
      if (!idsToMove.length && charId) {
        if (this.selectedIds && this.selectedIds.includes(charId) && this.selectedIds.length > 1) {
          idsToMove = [...this.selectedIds];
        } else {
          idsToMove = [charId];
        }
      }
      idsToMove = idsToMove.filter(id => id && id !== targetCharId);
      if (!idsToMove.length) return;

      const targetChar = (this.list || []).find(c => c.id === targetCharId);
      if (!targetChar) return;

      const targetFolder = targetChar.folderId ? this.getFolderById(targetChar.folderId) : null;
      if (targetFolder) {
        if (idsToMove.length === 1) {
          await this.moveCharacterToFolder(idsToMove[0], targetFolder.id);
        } else {
          await this.moveMultipleCharactersToFolder(idsToMove, targetFolder.id);
        }
      } else {
        // Ninguna carpeta en destino: abrir modal de Nueva Carpeta agrupando ambas fichas juntas
        const groupIds = [...new Set([...idsToMove, targetCharId])];
        this.openCreateFolderModal(groupIds);
      }
    },

    startFolderDrag(e, folderId) {
      if (!folderId) return;
      this.draggingCharId = null;
      this.dragOverCharId = null;
      this.draggingFolderId = folderId;
      if (e?.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('application/wimsf-folder-id', folderId);
        e.dataTransfer.setData('text/plain', 'folder:' + folderId);
      }
    },

    endFolderDrag() {
      this.draggingFolderId = null;
      this.dragOverFolderOrderId = null;
    },

    async reorderFoldersById(sourceId, targetId) {
      if (!sourceId || !targetId || sourceId === targetId) return false;
      const list = this.folders || [];
      const fromIdx = list.findIndex(f => f.id === sourceId);
      const toIdx = list.findIndex(f => f.id === targetId);
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return false;

      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      list.forEach((f, idx) => { f.order = idx; });
      await this.saveFolders();
      return true;
    },

    handleDragOverFolder(e, folderId) {
      if (this.draggingFolderId) {
        if (folderId === 'unassigned' || folderId === 'all' || folderId === this.draggingFolderId) return;
        if (e) {
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        }
        this.dragOverFolderOrderId = folderId;
        return;
      }
      if (e) {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      }
      this.dragOverFolderId = folderId;
    },

    handleDragLeaveFolder(e, folderId) {
      if (e?.currentTarget && e?.relatedTarget && e.currentTarget.contains(e.relatedTarget)) {
        return;
      }
      if (this.dragOverFolderId === folderId) {
        this.dragOverFolderId = null;
      }
      if (this.dragOverFolderOrderId === folderId) {
        this.dragOverFolderOrderId = null;
      }
    },

    async handleDropOnFolder(e, targetFolderId) {
      if (e) e.preventDefault();
      const draggedFolderId = e?.dataTransfer?.getData('application/wimsf-folder-id') || this.draggingFolderId;
      if (draggedFolderId) {
        this.dragOverFolderOrderId = null;
        this.draggingFolderId = null;
        if (targetFolderId && targetFolderId !== 'all' && targetFolderId !== 'unassigned' && draggedFolderId !== targetFolderId) {
          await this.reorderFoldersById(draggedFolderId, targetFolderId);
        }
        return;
      }

      const rawData = e?.dataTransfer?.getData('text/plain') || '';
      const charId = (rawData && !rawData.startsWith('folder:')) ? rawData : this.draggingCharId;
      const multiData = e?.dataTransfer?.getData('application/characters-multiselect');
      this.dragOverFolderId = null;
      this.dragOverCharId = null;
      this.draggingCharId = null;

      let idsToMove = [];
      if (multiData) {
        try {
          idsToMove = JSON.parse(multiData);
        } catch (_) {}
      }
      if (!idsToMove.length && charId) {
        if (this.selectedIds && this.selectedIds.includes(charId) && this.selectedIds.length > 1) {
          idsToMove = [...this.selectedIds];
        } else {
          idsToMove = [charId];
        }
      }

      if (!idsToMove.length) return;
      if (idsToMove.length === 1) {
        await this.moveCharacterToFolder(idsToMove[0], targetFolderId);
        if (this.selectedIds && this.selectedIds.includes(idsToMove[0])) {
          this.deselectCharacter(idsToMove[0]);
        }
      } else {
        await this.moveMultipleCharactersToFolder(idsToMove, targetFolderId);
      }
    },

    async moveCharacterToFolder(charId, targetFolderId) {
      const char = this.list.find(c => c.id === charId);
      if (!char) return;

      const normalizedTarget = (targetFolderId === 'all' || targetFolderId === 'unassigned') ? null : targetFolderId;
      if (char.folderId === normalizedTarget) return;

      char.folderId = normalizedTarget;
      char.updatedAt = Date.now();
      await this._persist(char);

      let destName = 'Sin Carpeta';
      if (normalizedTarget) {
        const f = this.folders.find(fold => fold.id === normalizedTarget);
        if (f) destName = f.name;
      }
      this.pulseFolderBadge(normalizedTarget || 'unassigned');
      window.Alpine?.store('app')?.toast(`"${char.name || 'Personaje'}" movido a «${destName}» ✓`, 'success');
    },

    async moveMultipleCharactersToFolder(charIds, targetFolderId) {
      if (!Array.isArray(charIds) || charIds.length === 0) return;
      const normalizedTarget = (targetFolderId === 'all' || targetFolderId === 'unassigned') ? null : targetFolderId;
      let destName = 'Sin Carpeta';
      if (normalizedTarget) {
        const f = (this.folders || []).find(fold => fold.id === normalizedTarget);
        if (f) destName = f.name;
      }

      let movedCount = 0;
      for (const id of charIds) {
        const char = (this.list || []).find(c => c.id === id);
        if (char && char.folderId !== normalizedTarget) {
          char.folderId = normalizedTarget;
          char.updatedAt = Date.now();
          await this._persist(char);
          movedCount++;
        }
      }

      this.clearSelection();

      if (movedCount > 0) {
        this.pulseFolderBadge(normalizedTarget || 'unassigned');
        window.Alpine?.store('app')?.toast(`${movedCount} ${movedCount === 1 ? 'ficha movida' : 'fichas movidas'} a «${destName}» ✓`, 'success');
      }
    },

    async moveSelectedToFolder(targetFolderId) {
      if (!this.selectedCount) return;
      await this.moveMultipleCharactersToFolder(this.selectedIds, targetFolderId);
    }
  };
}
