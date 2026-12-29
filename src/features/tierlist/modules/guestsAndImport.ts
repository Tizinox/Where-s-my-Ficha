/**
 * @file src/features/tierlist/modules/guestsAndImport.ts
 * Gestión unificada de operativos invitados (singular y en lote) e importador de plantillas TierMaker/web.
 */

import { compressImage, compressImageWithStats, readFileAsDataUrl } from '@core/media/imageCompressor.js';
import { fetchImageAsFileFromUrl } from '@core/media/mediaUrlEngine.js';
import { isMediaGifUrl, rehydrateBlobsToDataUrls } from '@core/db/mediaBlobStore.ts';
import { DEFAULT_TIERS } from '../constants.js';
import { fetchAndParseTierMakerTemplate } from '../importers/tierMakerImporter.js';
import { createEmptyCharacter } from '@features/characters/schema.js';
import type { TierListStoreContext } from './types.ts';

export function createTierlistGuestsAndImportMethods(Alpine: any): Record<string, any> & ThisType<TierListStoreContext> {
  return {


    // ── Gestión de Personajes sin Ficha (Invitados Temporales — Modo Singular / Lote Unificado) ─────
    openAddGuestModal() {
      this.editingGuestId = null;
      this.editingGuestIsTemplate = false;
      this.guestModalMode = 'single';
      this.guestForm = {
        name: '',
        role: '',
        pfpUrl: '',
        pfpPreview: '',
        avatarTransform: '',
        imageRatio: null,
        scope: 'list'
      };
      this._cleanupBatchPreviews();
      this.batchGuestsQueue = [];
      this.batchDefaultRole = '';
      this.batchNamePrefix = '';
      this.isProcessingBatch = false;
      this.batchProcessingProgress = 0;
      this.showBatchGuestsModal = false;
      this.showAddGuestModal = true;
      this.refreshIcons();
    },


    editGuestCharacter(guestId: any) {
      const guest = this.getGuestById(guestId);
      if (!guest) return;
      const isTemplate = Boolean(
        guest.isTemplate ||
        (this.currentTemplateCharacters || []).some((tc: any) => tc.id === guest.id)
      );
      this.editingGuestId = guestId;
      this.editingGuestIsTemplate = isTemplate;
      this.guestModalMode = 'single';
      this.guestForm = {
        name: guest.name || '',
        role: guest.role || guest.basics?.role || '',
        pfpUrl: guest.basics?.avatarDataUrl || '',
        pfpPreview: guest.basics?.avatarDataUrl || '',
        avatarTransform: guest.basics?.avatarTransform || '',
        imageRatio: guest.basics?.imageRatio || this.imageRatioCache?.[guest.id] || null,
        scope: guest.scopedListId ? 'list' : 'global'
      };
      this.showBatchGuestsModal = false;
      this.showAddGuestModal = true;
      this.refreshIcons();
    },


    closeAddGuestModal() {
      if (this.isProcessingBatch) return;
      this.showAddGuestModal = false;
      this.showBatchGuestsModal = false;
      this.editingGuestId = null;
      this.editingGuestIsTemplate = false;
      this.guestModalMode = 'single';
      this.isProcessingBatch = false;
      this.batchProcessingProgress = 0;
      this._cleanupBatchPreviews();
      this.batchGuestsQueue = [];
    },


    switchGuestModalToSingle() {
      if (this.isProcessingBatch) return;
      this._cleanupBatchPreviews();
      this.batchGuestsQueue = [];
      this.guestModalMode = 'single';
      this.refreshIcons();
    },


    addFilesToGuestBatch(fileList: any, { append = false }: any = {}) {
      if (!fileList || fileList.length === 0) return 0;
      const validFiles = Array.from(fileList).filter((file: any) => {
        return file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|bmp|svg|tiff?|jfif|ico)$/i.test(file.name);
      });

      if (validFiles.length === 0) {
        Alpine.store('app')?.toast?.('Ninguno de los archivos seleccionados es una imagen o GIF compatible.', 'warning');
        return 0;
      }

      const inheritedRole = (!append && this.guestModalMode === 'single' && this.guestForm?.role)
        ? this.guestForm.role.trim()
        : (this.batchDefaultRole || '').trim();

      if (!append) {
        this._cleanupBatchPreviews();
        this.batchGuestsQueue = [];
        this.batchDefaultRole = inheritedRole;
        this.batchNamePrefix = '';
        if (!this.showAddGuestModal) {
          this.guestForm.scope = 'list';
        }
      }

      const baseIndex = append ? this.batchGuestsQueue.length : 0;
      const items = validFiles.map((file: any, idx: any) => {
        const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');
        let autoName = this.extractCharacterNameFromFileName(file.name);
        if (!autoName || autoName.trim().length === 0) {
          autoName = `Invitado ${baseIndex + idx + 1}`;
        }
        return {
          id: `batch_item_${Date.now()}_${Math.random().toString(36).substr(2, 6)}_${baseIndex + idx}`,
          file: file,
          name: autoName,
          role: inheritedRole || '',
          previewUrl: URL.createObjectURL(file),
          isGif: isGif,
          sizeKB: Math.round(file.size / 1024)
        };
      });

      this.batchGuestsQueue = append ? [...this.batchGuestsQueue, ...items] : items;
      this.editingGuestId = null;
      this.editingGuestIsTemplate = false;
      this.guestModalMode = 'batch';
      this.isProcessingBatch = false;
      this.batchProcessingProgress = 0;
      this.showBatchGuestsModal = false;
      this.showAddGuestModal = true;
      this.refreshIcons();
      return items.length;
    },


    clearGuestImage() {
      this.guestForm.pfpPreview = '';
      this.guestForm.pfpUrl = '';
      this.guestForm.avatarTransform = '';
      this.guestForm.imageRatio = null;
      this.refreshIcons();
    },


    extractCharacterNameFromFileName(filename: any) {
      if (!filename || typeof filename !== 'string') return '';
      try {
        let clean = filename.trim().split('?')[0].split('#')[0];
        try {
          clean = decodeURIComponent(clean);
        } catch (_) {}
        clean = clean.split(/[/\\]/).pop() || '';
        clean = clean.replace(/\.(png|jpe?g|webp|gif|avif|bmp|svg|tiff?|jfif|ico)$/i, '');
        clean = clean.replace(/_+/g, ' ');
        clean = clean.replace(/\s+/g, ' ').trim();
        return clean;
      } catch (e) {
        return '';
      }
    },


    async handleGuestImageUpload(event: any) {
      const rawFiles = event.target?.files;
      if (!rawFiles || rawFiles.length === 0) return;

      const validFiles = Array.from(rawFiles).filter((file: any) =>
        file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|bmp|svg|tiff?|jfif|ico)$/i.test(file.name)
      );

      if (validFiles.length === 0) {
        Alpine.store('app')?.toast?.('Selecciona al menos un archivo de imagen o GIF válido.', 'warning');
        if (event.target) event.target.value = '';
        return;
      }

      // Si se seleccionan 2+ archivos (o ya estamos en modo lote) y no se está editando un invitado puntual -> modo lote automático
      if (!this.editingGuestId && (validFiles.length > 1 || this.guestModalMode === 'batch')) {
        const wasSingle = this.guestModalMode !== 'batch';
        const added = this.addFilesToGuestBatch(validFiles, { append: !wasSingle });
        if (added > 0 && wasSingle) {
          Alpine.store('app')?.toast?.(`${added} imágenes seleccionadas: cambiando automáticamente a modo lote.`, 'info');
        }
        if (event.target) event.target.value = '';
        return;
      }

      const file: any = validFiles[0];
      // Auto-completar nombre si el campo está vacío
      if (!this.guestForm.name || !this.guestForm.name.trim()) {
        const autoName = this.extractCharacterNameFromFileName(file.name);
        if (autoName) {
          this.guestForm.name = autoName;
        }
      }

      try {
        window.Alpine?.store('app')?.openCropper(file, 'tierlist_guest');
      } catch (err) {
        console.error(err);
        Alpine.store('app')?.toast?.('Error al abrir la herramienta de encuadre.', 'error');
      }
      if (event.target) event.target.value = '';
    },


    async handleGuestImageFileDrop(event: any) {
      const rawFiles = event.dataTransfer?.files;
      if (!rawFiles || rawFiles.length === 0) return;

      const validFiles = Array.from(rawFiles).filter((file: any) =>
        file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|bmp|svg|tiff?|jfif|ico)$/i.test(file.name)
      );

      if (validFiles.length === 0) {
        Alpine.store('app')?.toast?.('Arrastra archivos de imagen o GIF válidos.', 'warning');
        return;
      }

      // Si se arrastran 2+ archivos (o ya estamos en modo lote) y no se está editando -> modo lote automático
      if (!this.editingGuestId && (validFiles.length > 1 || this.guestModalMode === 'batch')) {
        const wasSingle = this.guestModalMode !== 'batch';
        const added = this.addFilesToGuestBatch(validFiles, { append: !wasSingle });
        if (added > 0 && wasSingle) {
          Alpine.store('app')?.toast?.(`${added} imágenes detectadas: cambiando automáticamente a modo lote.`, 'info');
        }
        return;
      }

      const file: any = validFiles[0];
      // Auto-completar nombre si el campo está vacío
      if (!this.guestForm.name || !this.guestForm.name.trim()) {
        const autoName = this.extractCharacterNameFromFileName(file.name);
        if (autoName) {
          this.guestForm.name = autoName;
        }
      }

      try {
        window.Alpine?.store('app')?.openCropper(file, 'tierlist_guest');
      } catch (err) {
        console.error(err);
        Alpine.store('app')?.toast?.('Error al abrir la herramienta de encuadre.', 'error');
      }
    },


    async openCropperForCurrentGuestImage() {
      const raw = this.guestForm.pfpPreview || this.guestForm.pfpUrl;
      if (!raw) return;
      try {
        let file;
        if (raw.startsWith('data:')) {
          const res = await fetch(raw);
          const blob = await res.blob();
          const isGif = blob.type === 'image/gif' || isMediaGifUrl(raw);
          file = new File([blob], isGif ? 'guest_avatar.gif' : 'guest_avatar.png', {
            type: blob.type || (isGif ? 'image/gif' : 'image/png')
          });
        } else {
          Alpine.store('app')?.toast?.('Cargando imagen para encuadrar...', 'info');
          file = await fetchImageAsFileFromUrl(raw);
        }
        window.Alpine?.store('app')?.openCropper(file, 'tierlist_guest');
      } catch (err) {
        console.error('Error al abrir encuadre:', err);
        Alpine.store('app')?.toast?.('No se pudo abrir la herramienta de recorte.', 'error');
      }
    },


    _syncListAspectRatioToCrop(cropRatio: any) {
      if (!cropRatio || !Number.isFinite(cropRatio) || cropRatio <= 0) return false;
      const current = this.tokenAspectRatio;
      if (current === 'auto') return false;
      const ratioMap: Record<string, number> = { square: 1, landscape: 4 / 3, portrait: 3 / 4, wide: 16 / 9 };
      const expected = ratioMap[current] || 1;
      if (Math.abs(cropRatio - expected) > 0.12) {
        this.setTokenAspectRatio('auto');
        return true;
      }
      return false;
    },


    async processCroppedGuest(file: any, cropRatio: any = null) {
      try {
        const { dataUrl, compressedKB } = await compressImageWithStats(file);
        this.guestForm.pfpPreview = dataUrl;
        this.guestForm.pfpUrl = dataUrl;
        this.guestForm.avatarTransform = '';
        this.guestForm.imageRatio = (cropRatio && Number.isFinite(cropRatio) && cropRatio > 0) ? cropRatio : null;
        const switchedToAuto = this._syncListAspectRatioToCrop(this.guestForm.imageRatio);
        Alpine.store('app')?.toast?.(
          switchedToAuto
            ? `Recorte aplicado (${compressedKB}KB WebP). Proporción de la lista ajustada a Auto para respetarlo.`
            : `Operativo encuadrado y optimizado (${compressedKB}KB WebP).`,
          'success'
        );
        this.refreshIcons();
      } catch (err) {
        console.error(err);
        Alpine.store('app')?.toast?.('Error al procesar el recorte de imagen.', 'error');
      }
    },


    async processCroppedGuestGif(dataUrl: any, cssTransform: any, cropRatio: any = null) {
      this.guestForm.pfpPreview = dataUrl;
      this.guestForm.pfpUrl = dataUrl;
      this.guestForm.avatarTransform = cssTransform;
      this.guestForm.imageRatio = (cropRatio && Number.isFinite(cropRatio) && cropRatio > 0) ? cropRatio : null;
      const switchedToAuto = this._syncListAspectRatioToCrop(this.guestForm.imageRatio);
      Alpine.store('app')?.toast?.(
        switchedToAuto
          ? 'GIF animado encuadrado. Proporción de la lista ajustada a Auto para respetar tu recorte.'
          : 'GIF animado encuadrado con rotación y escala personalizada.',
        'success'
      );
      this.refreshIcons();
    },


    createGuestCharacter() {
      try {
        const name = (this.guestForm.name || '').trim();
        if (!name) {
          Alpine.store('app')?.toast?.('Por favor ingresa un nombre para el personaje.', 'warning');
          return;
        }
        const role = (this.guestForm.role || '').trim();
        const pfp = this.guestForm.pfpPreview || (this.guestForm.pfpUrl || '').trim();
        const transform = this.guestForm.avatarTransform || '';
        const imageRatio = (this.guestForm.imageRatio && Number.isFinite(Number(this.guestForm.imageRatio)) && Number(this.guestForm.imageRatio) > 0)
          ? Number(this.guestForm.imageRatio)
          : null;
        const scope = this.guestForm.scope === 'global' ? 'global' : 'list';
        const targetScopedListId = scope === 'list' ? (this.currentList?.id || this.activeListId || null) : null;

        if (this.editingGuestId) {
          const guest = this.getGuestById(this.editingGuestId);
          if (guest) {
            guest.name = name;
            guest.role = role;
            if (!guest.basics) guest.basics = {};
            guest.basics.role = role;
            guest.basics.avatarDataUrl = pfp;
            guest.basics.avatarTransform = transform;
            if (imageRatio) {
              guest.basics.imageRatio = imageRatio;
            } else {
              delete guest.basics.imageRatio;
            }
            if (!this.editingGuestIsTemplate && !guest.isTemplate) {
              if (targetScopedListId) {
                guest.scopedListId = targetScopedListId;
              } else {
                delete guest.scopedListId;
                if (this.currentList && this.currentList.includeGuests === false) {
                  this.currentList.includeGuests = true;
                }
              }
            }
            this.guestCharacters = [...this.guestCharacters];
            if (this.currentList && Array.isArray(this.currentList.templateCharacters)) {
              this.currentList.templateCharacters = [...this.currentList.templateCharacters];
            }
            this.saveState(true);
            this.showAddGuestModal = false;
            this.editingGuestId = null;
            this.editingGuestIsTemplate = false;
            Alpine.store('app')?.toast?.(`Operativo "${name}" actualizado exitosamente.`, 'success');
            this.refreshIcons();
            return;
          }
          this.editingGuestId = null;
          this.editingGuestIsTemplate = false;
        }

        const guest = {
          id: `guest_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
          name,
          role,
          isGuest: true,
          isTemplate: false,
          ...(targetScopedListId ? { scopedListId: targetScopedListId } : {}),
          basics: {
            fullName: name,
            role,
            avatarDataUrl: pfp,
            avatarTransform: transform,
            ...(imageRatio ? { imageRatio } : {}),
            avatarShape: 'rounded',
            useIconForPfp: false
          }
        };

        if (scope === 'global' && this.currentList && this.currentList.includeGuests === false) {
          this.currentList.includeGuests = true;
        }

        this.guestCharacters = [...(this.guestCharacters || []), guest];
        this.saveState(true);
        this.showAddGuestModal = false;
        this.editingGuestId = null;
        this.editingGuestIsTemplate = false;
        this.poolTab = 'all';
        this.searchQuery = '';
        Alpine.store('app')?.toast?.(
          scope === 'list'
            ? `Operativo "${name}" añadido solo a esta Tier List.`
            : `Operativo "${name}" añadido a todas las Tier Lists.`,
          'success'
        );
        this.refreshIcons();
      } catch (err) {
        console.error('[tierlist] Error al crear operativo sin ficha:', err);
        Alpine.store('app')?.toast?.('Error al crear el operativo. Revisa la consola.', 'error');
      }
    },


    /**
     * Promover un operativo invitado o de plantilla a Ficha Oficial en la base de datos principal.
     * Reemplaza de forma transparente su ID en todos los tiers conservando su posición y modificadores.
     */
    async promoteGuestToOfficial(guestId: any) {
      if (!guestId) return null;
      try {
        const guest = this.getGuestById(guestId) || this.resolveCharacter(guestId);
        if (!guest) {
          Alpine.store('app')?.toast?.('No se encontró el operativo invitado a convertir.', 'warning');
          return null;
        }

        const charactersStore = Alpine.store('characters');
        if (!charactersStore) {
          Alpine.store('app')?.toast?.('Error: Almacén de personajes no disponible.', 'error');
          return null;
        }

        const guestName = (guest.name || 'Nuevo Personaje').trim();
        const avatarUrl = guest.basics?.avatarDataUrl || guest.basics?.iconDataUrl || guest.avatarUrl || guest.pfpUrl || '';
        const avatarTransform = guest.basics?.avatarTransform || guest.avatarTransform || '';
        const guestRole = (guest.role || guest.basics?.role || '').trim();

        // 1. Crear la nueva ficha oficial usando createEmptyCharacter
        const newCharId = crypto.randomUUID();
        const newChar: any = createEmptyCharacter({
          name: guestName,
          basics: {
            fullName: guestName,
            role: guestRole,
            avatarDataUrl: avatarUrl,
            avatarTransform: avatarTransform
          }
        });
        newChar.id = newCharId;
        newChar.name = guestName;
        if (!newChar.basics) newChar.basics = {};
        newChar.basics.fullName = guestName;
        newChar.basics.role = guestRole;
        newChar.basics.avatarDataUrl = avatarUrl;
        newChar.basics.avatarTransform = avatarTransform;
        newChar.updatedAt = Date.now();
        newChar.createdAt = Date.now();

        // 2. Persistir en el almacén de fichas oficiales
        charactersStore.list.push(newChar);
        if (typeof charactersStore._persist === 'function') {
          await charactersStore._persist(newChar);
        } else if (typeof charactersStore.saveToStorage === 'function') {
          await charactersStore.saveToStorage();
        }

        // 3. Sustituir guestId por newCharId en todos los tiers del tablero (manteniendo posición exacta)
        (this.tiers || []).forEach((tier: any) => {
          if (Array.isArray(tier.characterIds)) {
            tier.characterIds = tier.characterIds.map((id: any) => id === guestId ? newCharId : id);
          }
        });

        // 4. Sustituir en listas archivadas si existen
        (this.lists || []).forEach((l: any) => {
          (l.tiers || []).forEach((tier: any) => {
            if (Array.isArray(tier.characterIds)) {
              tier.characterIds = tier.characterIds.map((id: any) => id === guestId ? newCharId : id);
            }
          });
          if (Array.isArray(l.poolCharacterIds)) {
            l.poolCharacterIds = l.poolCharacterIds.map((id: any) => id === guestId ? newCharId : id);
          }
        });

        // 5. Sustituir en modificadores/insignias activas
        if (this.characterModifiers && this.characterModifiers[guestId]) {
          this.characterModifiers[newCharId] = [...this.characterModifiers[guestId]];
          delete this.characterModifiers[guestId];
        }

        // 6. Sustituir en multiselección activa
        if (Array.isArray(this.selectedCharacterIds)) {
          this.selectedCharacterIds = this.selectedCharacterIds.map((id: any) => id === guestId ? newCharId : id);
        }

        // 7. Sustituir en poolCharacterIds si estaba en banca
        if (Array.isArray(this.poolCharacterIds)) {
          this.poolCharacterIds = this.poolCharacterIds.map((id: any) => id === guestId ? newCharId : id);
        }

        // 8. Remover de invitados manuales y de plantillas
        this.guestCharacters = (this.guestCharacters || []).filter((c: any) => c.id !== guestId);
        if (this.currentList && Array.isArray(this.currentList.templateCharacters)) {
          this.currentList.templateCharacters = this.currentList.templateCharacters.filter((c: any) => c.id !== guestId);
        }

        // 9. Guardar estado reactivo de la tier list
        await this.saveState(true);

        if (this.showAddGuestModal) {
          this.closeAddGuestModal();
        }
        if (this.boardQuickMenuCharId === guestId) {
          this.boardQuickMenuCharId = null;
        }

        Alpine.store('app')?.toast?.(`¡"${guestName}" convertido en Ficha Oficial con éxito! Ahora vive en tu base de datos principal.`, 'success');
        this.refreshIcons();
        return newChar;
      } catch (err) {
        console.error('[tierlist] Error al promover invitado a oficial:', err);
        Alpine.store('app')?.toast?.('Error al convertir el invitado en ficha oficial.', 'error');
        return null;
      }
    },


    /**
     * Exporta todos los personajes invitados manuales actuales en un archivo JSON (.guestpack.json).
     */
    async exportGuestsPack() {
      try {
        const listGuests = this.currentManualGuestCharacters;
        const guests = listGuests.length > 0
          ? listGuests
          : (Array.isArray(this.guestCharacters) ? this.guestCharacters : []);
        if (guests.length === 0) {
          Alpine.store('app')?.toast?.('No tienes personajes invitados manuales en este momento para exportar.', 'warning');
          return;
        }

        const packData = {
          app: "Where's my Ficha?",
          schema: 'superficha_guest_pack',
          version: 1,
          exportedAt: new Date().toISOString(),
          listTitle: this.currentList?.title || 'Tier List',
          guestCount: guests.length,
          guests: guests.map((g: any) => ({
            id: g.id,
            name: g.name,
            role: g.role || g.basics?.role || '',
            scope: g.scopedListId ? 'list' : 'global',
            basics: {
              fullName: g.name,
              role: g.role || g.basics?.role || '',
              avatarDataUrl: g.basics?.avatarDataUrl || '',
              avatarTransform: g.basics?.avatarTransform || '',
              avatarShape: g.basics?.avatarShape || 'rounded'
            }
          }))
        };

        await rehydrateBlobsToDataUrls(packData);
        const jsonString = JSON.stringify(packData, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const safeTitle = (this.currentList?.title || 'tierlist')
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '_')
          .replace(/_+/g, '_');
        const fileName = `${safeTitle}-pack-invitados-${new Date().toISOString().slice(0, 10)}.guestpack.json`;

        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        Alpine.store('app')?.toast?.(`¡Pack de ${guests.length} invitados exportado correctamente!`, 'success');
      } catch (err) {
        console.error('[tierlist] Error al exportar pack de invitados:', err);
        Alpine.store('app')?.toast?.('Error al exportar el pack de invitados.', 'error');
      }
    },


    /**
     * Importa un paquete de invitados desde un archivo JSON (.guestpack.json).
     * Carga el paquete en el modal de lote para elegir alcance (Solo esta Tier List / Todas las Tier Lists)
     * y revisar nombres o etiquetas antes de añadirlos al banco.
     */
    async importGuestsPack(file: any) {
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);

        let incomingGuests = [];
        if (Array.isArray(data)) {
          incomingGuests = data;
        } else if (Array.isArray(data.guests)) {
          incomingGuests = data.guests;
        } else if (Array.isArray(data.guestCharacters)) {
          incomingGuests = data.guestCharacters;
        } else {
          throw new Error('Formato de archivo no reconocido como paquete de invitados.');
        }

        if (incomingGuests.length === 0) {
          Alpine.store('app')?.toast?.('El paquete no contiene ningún operativo invitado.', 'warning');
          return;
        }

        const baseTimestamp = Date.now();
        this._cleanupBatchPreviews();
        this.batchDefaultRole = '';
        this.batchNamePrefix = '';
        this.batchGuestsQueue = incomingGuests.map((g: any, idx: any) => {
          const name = (g.name || g.basics?.fullName || `Invitado ${idx + 1}`).trim();
          const role = (g.role || g.basics?.role || '').trim();
          const avatar = g.basics?.avatarDataUrl || g.avatarUrl || g.pfpUrl || '';
          const transform = g.basics?.avatarTransform || g.avatarTransform || '';
          const imageRatio = (g.basics?.imageRatio && Number.isFinite(Number(g.basics.imageRatio)) && Number(g.basics.imageRatio) > 0)
            ? Number(g.basics.imageRatio)
            : null;
          return {
            id: `pack_item_${baseTimestamp}_${Math.random().toString(36).substr(2, 6)}_${idx}`,
            isPackItem: true,
            file: null,
            name,
            role,
            previewUrl: avatar,
            avatarDataUrl: avatar,
            avatarTransform: transform,
            avatarShape: g.basics?.avatarShape || 'rounded',
            imageRatio,
            isGif: isMediaGifUrl(avatar),
            sizeKB: avatar ? Math.max(1, Math.round((avatar.length * 0.75) / 1024)) : 0
          };
        });

        this.editingGuestId = null;
        this.editingGuestIsTemplate = false;
        this.guestForm.scope = 'list';
        this.guestModalMode = 'batch';
        this.isProcessingBatch = false;
        this.batchProcessingProgress = 0;
        this.showBatchGuestsModal = false;
        this.showAddGuestModal = true;
        this.refreshIcons();
      } catch (err: any) {
        console.error('[tierlist] Error al importar paquete de invitados:', err);
        Alpine.store('app')?.toast?.(`Error al importar: ${err?.message || 'archivo inválido'}`, 'error');
      }
    },


    triggerGuestPackImport() {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,.guestpack.json';
      input.onchange = (e: any) => {
        const file = e.target.files?.[0];
        if (file) {
          this.importGuestsPack(file);
        }
      };
      input.click();
    },


    removeGuestCharacter(guestId: any) {
      if (!guestId) return;
      this.tiers.forEach((t: any) => {
        t.characterIds = (t.characterIds || []).filter((id: any) => id !== guestId);
      });
      this.guestCharacters = (this.guestCharacters || []).filter((c: any) => c.id !== guestId);
      this.poolCharacterIds = (this.poolCharacterIds || []).filter((id: any) => id !== guestId);
      if (this.currentList && Array.isArray(this.currentList.poolCharacterIds)) {
        this.currentList.poolCharacterIds = this.currentList.poolCharacterIds.filter((id: any) => id !== guestId);
      }
      if (this.currentList && Array.isArray(this.currentList.templateCharacters)) {
        this.currentList.templateCharacters = this.currentList.templateCharacters.filter((c: any) => c.id !== guestId);
      }
      this.lists.forEach((l: any) => {
        if (Array.isArray(l.templateCharacters)) {
          l.templateCharacters = l.templateCharacters.filter((c: any) => c.id !== guestId);
        }
      });
      this.saveState();
      Alpine.store('app')?.toast?.('Operativo eliminado.', 'info');
    },


    // ── Importador de TierMaker (tiermaker.com) ──────────────────────
    openTierMakerModal() {
      this.tierMakerUrlInput = '';
      this.tierMakerIsAnalyzing = false;
      this.tierMakerPreview = null;
      this.tierMakerError = null;
      this.tierMakerOptions = {
        useCustomTiers: true,
        importTemplateGuests: true,
        includeRegistered: true,
        includeGuests: false
      };
      this.showTierMakerModal = true;
      this.refreshIcons();
      setTimeout(() => this.refreshIcons(), 60);
    },


    closeTierMakerModal() {
      this.showTierMakerModal = false;
      this.tierMakerIsAnalyzing = false;
      this.tierMakerPreview = null;
      this.tierMakerError = null;
    },


    getEffectivePreviewTiers() {
      if (!this.tierMakerPreview) return [];
      const p = this.tierMakerPreview;
      const shouldUseCustom = this.tierMakerOptions?.useCustomTiers !== false && p.hasCustomTiers && Array.isArray(p.customTiers) && p.customTiers.length >= 2;
      return shouldUseCustom ? p.customTiers : (p.defaultTiers || DEFAULT_TIERS);
    },


    async pasteFromClipboardToTierMaker() {
      try {
        if (navigator.clipboard?.readText) {
          const text = await navigator.clipboard.readText();
          if (text && text.trim()) {
            this.tierMakerUrlInput = text.trim();
            if (this.tierMakerUrlInput.includes('tiermaker.com') || this.tierMakerUrlInput.includes('tierbuddy.com') || this.tierMakerUrlInput.includes('tiermakerpro.com')) {
              this.analyzeTierMakerUrl();
            }
          }
        } else {
          Alpine.store('app')?.toast?.('Tu navegador no permite acceso directo al portapapeles. Pega el enlace manualmente.', 'warning');
        }
      } catch (err) {
        Alpine.store('app')?.toast?.('No se pudo leer el portapapeles. Pega el enlace con Ctrl + V.', 'info');
      }
    },


    async analyzeTierMakerUrl() {
      const url = (this.tierMakerUrlInput || '').trim();
      if (!url) {
        this.tierMakerError = 'Por favor ingresa o pega un enlace de TierMaker, TierBuddy o TierMaker Pro.';
        return;
      }
      this.tierMakerIsAnalyzing = true;
      this.tierMakerError = null;
      this.tierMakerPreview = null;

      try {
        const result: any = await fetchAndParseTierMakerTemplate(url);
        if (result && result.success) {
          this.tierMakerPreview = result;
          const platform = result.source === 'tierbuddy' 
            ? 'TierBuddy' 
            : (result.source === 'tiermakerpro' ? 'TierMaker Pro' : 'TierMaker');
          const tierNote = result.hasCustomTiers ? ` con ${result.customTiers.length} rangos personalizados` : '';
          Alpine.store('app')?.toast?.(`¡Plantilla de ${platform} analizada${tierNote}! Se detectaron ${result.totalCount} operativos.`, 'success');
        } else {
          this.tierMakerError = 'No se pudieron extraer datos de la plantilla.';
        }
      } catch (err: any) {
        console.error('[tierlist] Error al analizar plantilla web:', err);
        this.tierMakerError = err?.message || 'Error al conectar con la plantilla. Verifica el enlace.';
      } finally {
        this.tierMakerIsAnalyzing = false;
        this.refreshIcons();
      }
    },


    confirmImportTierMaker() {
      if (!this.tierMakerPreview || !Array.isArray(this.tierMakerPreview.items)) return;

      const preview = this.tierMakerPreview;
      const isTierBuddy = preview.source === 'tierbuddy' || (this.tierMakerUrlInput || '').includes('tierbuddy.com');
      const isTierMakerPro = preview.source === 'tiermakerpro' || (this.tierMakerUrlInput || '').includes('tiermakerpro.com');
      const prefix = isTierBuddy ? 'tb' : (isTierMakerPro ? 'tmp' : 'tm');
      const listId = `list_${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      const title = (preview.title || 'Tier List').trim() || 'Tier List Importada';
      const shouldImportGuests = this.tierMakerOptions?.importTemplateGuests !== false;
      const shouldIncludeRegistered = this.tierMakerOptions?.includeRegistered !== false;
      const shouldIncludeGuests = this.tierMakerOptions?.includeGuests === true;
      const shouldUseCustomTiers = this.tierMakerOptions?.useCustomTiers !== false && preview.hasCustomTiers && Array.isArray(preview.customTiers) && preview.customTiers.length >= 2;
      const sourceTiers = shouldUseCustomTiers ? preview.customTiers : (preview.defaultTiers || DEFAULT_TIERS);

      // 1. Crear rangos a partir de la opción del usuario (originales de la plantilla o canónicos estándar)
      const tiers = (sourceTiers && sourceTiers.length > 0)
        ? sourceTiers.map((t: any, idx: any) => ({
            id: `tier_${listId}_${idx}`,
            label: (t.label || `RANGO ${idx + 1}`).trim(),
            color: t.color || '#3b82f6',
            colorType: t.colorType || 'solid',
            solidColor: t.solidColor || t.color || '#3b82f6',
            color1: t.color1 || t.color || '#3b82f6',
            color2: t.color2 || '#00c9a7',
            gradientDir: 'to bottom',
            characterIds: []
          }))
        : JSON.parse(JSON.stringify(DEFAULT_TIERS));

      // 2. Crear nueva Tier List con sus banderas de alcance
      const newList = {
        id: listId,
        title,
        icon: 'trophy',
        customIconUrl: null,
        iconFit: 'contain',
        iconZoom: 100,
        iconX: 50,
        iconY: 50,
        tokenAspectRatio: 'auto',
        tokenImageFit: 'cover',
        tiers,
        characterModifiers: {},
        dividerLabels: {},
        includeRegistered: shouldIncludeRegistered,
        includeGuests: shouldIncludeGuests,
        templateCharacters: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // 3. Si se marcó importar personajes de la plantilla, agregarlos aislados en la lista
      let countAdded = 0;
      if (shouldImportGuests) {
        const newGuests = preview.items.map((item: any, idx: any) => ({
          id: item.id || `guest_${prefix}_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 5)}`,
          name: item.name || `Operativo #${idx + 1}`,
          listId: listId,
          isGuest: true,
          isTemplate: true,
          basics: {
            avatarDataUrl: item.avatarDataUrl,
            avatarTransform: '',
            avatarShape: 'rounded',
            useIconForPfp: false
          }
        }));
        newList.templateCharacters = newGuests;
        countAdded = newGuests.length;
      } else {
        newList.templateCharacters = [];
      }

      // 4. Agregar a listas y cambiar a la nueva lista
      this.lists.push(newList);
      this.activeListId = listId;
      this.poolTab = 'all';
      this.searchQuery = '';
      this.saveState(true);
      this.closeTierMakerModal();

      if (countAdded > 0) {
        Alpine.store('app')?.toast?.(`¡Tier List "${title}" creada con éxito! ${countAdded} operativos listos en el banco.`, 'success');
      } else {
        Alpine.store('app')?.toast?.(`¡Tier List "${title}" creada con sus rangos vacíos (sin personajes importados).`, 'success');
      }
      this.refreshIcons();
    },


    addTier(label = 'NUEVO', color = '#3b82f6') {
      const newId = `tier_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
      this.tiers.push({
        id: newId,
        label: label.toUpperCase(),
        color,
        colorType: color.includes('gradient') ? 'gradient' : 'solid',
        color1: color,
        color2: '#00c9a7',
        gradientDir: 'to bottom',
        collapsed: false,
        characterIds: []
      });
      this.saveState();
      Alpine.store('app')?.toast?.(`Nivel "${label}" añadido a la Tier List.`, 'success');
      this.refreshIcons();
    },


    handleBatchFilesDropOnPool(fileList: any) {
      this.addFilesToGuestBatch(fileList, { append: false });
    },


    /**
     * Permite pegar imágenes o capturas directamente con Ctrl+V dentro de Tier List.
     * Si hay un rango fijado como destino activo, clasifica allí al instante; si no, lo añade al banco.
     */
    async handleGlobalPaste(event: any) {
      if (Alpine.store('app')?.activeView !== 'tierlist') return;
      const activeEl = typeof document !== 'undefined' ? document.activeElement as HTMLElement | null : null;
      if (activeEl && (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName) || activeEl.isContentEditable)) {
        return;
      }
      if (
        this.showAddGuestModal ||
        this.showBatchGuestsModal ||
        this.showTierMakerModal ||
        this.showIconPickerModal ||
        this.showListsModal ||
        this.colorPickerTierId
      ) {
        return;
      }

      const dt = event?.clipboardData;
      if (!dt) return;

      const imageFiles: File[] = [];
      if (dt.items && dt.items.length > 0) {
        for (const item of Array.from(dt.items) as DataTransferItem[]) {
          if (item.kind === 'file' && item.type && item.type.startsWith('image/')) {
            const f = item.getAsFile();
            if (f) imageFiles.push(f);
          }
        }
      }
      if (imageFiles.length === 0 && dt.files && dt.files.length > 0) {
        for (const f of Array.from(dt.files) as File[]) {
          if (f.type && f.type.startsWith('image/')) imageFiles.push(f);
        }
      }
      if (imageFiles.length === 0) return;

      event.preventDefault();

      if (this.currentList && this.currentList.includeGuests === false) {
        this.currentList.includeGuests = true;
      }

      const createdIds: string[] = [];
      const baseIndex = (this.guestCharacters || []).length;

      for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i];
        try {
          const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name || '');
          let dataUrl = '';
          if (isGif) {
            dataUrl = await readFileAsDataUrl(file);
          } else {
            const compressed = await compressImageWithStats(file);
            dataUrl = compressed.dataUrl;
          }
          if (!dataUrl) continue;

          const rawName = (file.name && !/^image\.(png|jpe?g|webp|gif)$/i.test(file.name))
            ? this.extractCharacterNameFromFileName(file.name)
            : '';
          const charName = rawName || `Captura #${baseIndex + i + 1}`;
          const guestId = `guest_paste_${Date.now()}_${Math.random().toString(36).substr(2, 5)}_${i}`;
          const newGuest = {
            id: guestId,
            isGuest: true,
            isTemplate: false,
            scopedListId: this.activeListId || null,
            name: charName,
            role: '',
            basics: {
              fullName: charName,
              role: '',
              avatarDataUrl: dataUrl,
              iconDataUrl: dataUrl,
              avatarTransform: '',
              avatarShape: 'square',
              useIconForPfp: false,
              imageRatio: null,
            },
            visualSettings: {
              accentColor: Alpine.store('settings')?.accentColor || '#C8AA6E',
            },
            createdAt: Date.now(),
          };

          if (!Array.isArray(this.guestCharacters)) this.guestCharacters = [];
          this.guestCharacters.push(newGuest);
          createdIds.push(guestId);
        } catch (err) {
          console.warn('[tierlist] Error pegando imagen desde portapapeles:', err);
        }
      }

      if (createdIds.length === 0) return;

      const pinnedTier = this.activeTargetTierId
        ? (this.tiers || []).find((t: any) => t.id === this.activeTargetTierId)
        : null;

      if (pinnedTier) {
        this.pushUndoSnapshot('Pegar imagen en rango');
        if (!Array.isArray(pinnedTier.characterIds)) pinnedTier.characterIds = [];
        createdIds.forEach((id) => pinnedTier.characterIds.push(id));
        this._markRecentlyAssigned?.(createdIds);
        this.saveState();
        Alpine.store('app')?.toast?.(
          createdIds.length === 1
            ? `Imagen pegada directamente en Rango ${pinnedTier.label}.`
            : `${createdIds.length} imágenes pegadas en Rango ${pinnedTier.label}.`,
          'success'
        );
      } else {
        this.saveState();
        this.selectedCharacterIds = [createdIds[createdIds.length - 1]];
        this.lastSelectedCharId = createdIds[createdIds.length - 1];
        this.lastSelectedContext = 'pool';
        Alpine.store('app')?.toast?.(
          createdIds.length === 1
            ? 'Imagen pegada en el banco de operativos.'
            : `${createdIds.length} imágenes pegadas en el banco de operativos.`,
          'success'
        );
      }
      this.refreshIcons();
    },


    /**
     * Aplica un rol o etiqueta común a todos los operativos en la cola de importación en lote.
     */
    applyBatchRoleToAll(customRole: any) {
      const role = (customRole !== undefined ? customRole : this.batchDefaultRole || '').trim();
      if (!this.batchGuestsQueue || this.batchGuestsQueue.length === 0) return;
      this.batchGuestsQueue.forEach((item: any) => {
        item.role = role;
      });
      Alpine.store('app')?.toast?.(`Rol "${role || 'ninguno'}" asignado a los ${this.batchGuestsQueue.length} operativos.`, 'info');
    },


    /**
     * Añade un prefijo a los nombres de todos los operativos en la cola de importación en lote.
     */
    applyBatchPrefixToAll(customPrefix: any) {
      const prefix = (customPrefix !== undefined ? customPrefix : this.batchNamePrefix || '').trim();
      if (!prefix || !this.batchGuestsQueue || this.batchGuestsQueue.length === 0) return;
      this.batchGuestsQueue.forEach((item: any) => {
        if (!item.name.startsWith(prefix)) {
          item.name = `${prefix}${item.name}`;
        }
      });
      Alpine.store('app')?.toast?.(`Prefijo "${prefix}" añadido a los nombres del lote.`, 'info');
    },


    handleBatchFileInputChange(event: any) {
      const files = event.target?.files;
      if (files && files.length > 0) {
        this.handleBatchFilesDropOnPool(files);
      }
      if (event.target) event.target.value = '';
    },


    removeBatchGuestItem(itemId: any) {
      const found = this.batchGuestsQueue.find((i: any) => i.id === itemId);
      if (found && found.previewUrl && String(found.previewUrl).startsWith('blob:')) {
        try { URL.revokeObjectURL(found.previewUrl); } catch (_) {}
      }
      this.batchGuestsQueue = this.batchGuestsQueue.filter((i: any) => i.id !== itemId);
      if (this.batchGuestsQueue.length === 0) {
        if (this.showAddGuestModal) {
          this.guestModalMode = 'single';
          this.refreshIcons();
        } else {
          this.closeBatchGuestsModal();
        }
      }
    },


    _cleanupBatchPreviews() {
      if (Array.isArray(this.batchGuestsQueue)) {
        this.batchGuestsQueue.forEach((item: any) => {
          if (item.previewUrl && String(item.previewUrl).startsWith('blob:')) {
            try { URL.revokeObjectURL(item.previewUrl); } catch (_) {}
          }
        });
      }
    },


    closeBatchGuestsModal() {
      this.closeAddGuestModal();
    },


    async confirmBatchGuestsImport() {
      if (!this.batchGuestsQueue || this.batchGuestsQueue.length === 0) {
        this.closeBatchGuestsModal();
        return;
      }

      this.isProcessingBatch = true;
      this.batchProcessingProgress = 0;
      const total = this.batchGuestsQueue.length;
      this.batchProcessingProcessed = 0;
      this.batchProcessingTotal = total;
      const scope = this.guestForm?.scope === 'global' ? 'global' : 'list';
      const targetScopedListId = scope === 'list' ? (this.currentList?.id || this.activeListId || null) : null;

      // Para lotes masivos (ej. 100–500 imágenes), escalamos a 384px (sobrado incluso para 3x Retina en tokens de 112px)
      // y procesamos en micro-lotes concurrentes de 6 cediendo el hilo entre tandas para mantener 60 FPS fluidos.
      const compressOpts = total > 40
        ? { maxSize: 384, quality: 0.82 }
        : { maxSize: 512, quality: 0.86 };
      const CONCURRENCY = 6;
      const results = new Array(total);
      let completed = 0;

      const processItem = async (item: any, i: any) => {
        try {
          let dataUrl = '';
          if (item.isPackItem) {
            dataUrl = item.avatarDataUrl || item.previewUrl || '';
          } else if (item.isGif) {
            dataUrl = await readFileAsDataUrl(item.file);
          } else {
            try {
              dataUrl = await compressImage(item.file, compressOpts);
            } catch (_) {
              dataUrl = await readFileAsDataUrl(item.file);
            }
          }

          const guestName = (item.name || '').trim() || this.extractCharacterNameFromFileName(item.file?.name) || `Invitado ${i + 1}`;
          const itemRole = (item.role || this.batchDefaultRole || '').trim();
          results[i] = {
            id: `guest_${Date.now()}_${Math.random().toString(36).substr(2, 6)}_${i}`,
            name: guestName,
            role: itemRole,
            isGuest: true,
            isTemplate: false,
            ...(targetScopedListId ? { scopedListId: targetScopedListId } : {}),
            basics: {
              fullName: guestName,
              role: itemRole,
              avatarDataUrl: dataUrl,
              avatarTransform: item.avatarTransform || '',
              ...(item.imageRatio ? { imageRatio: item.imageRatio } : {}),
              avatarShape: item.avatarShape || 'rounded',
              useIconForPfp: false
            }
          };
        } catch (err) {
          console.warn('[tierlist] Error al procesar imagen para lote:', item.file?.name || item.name, err);
          results[i] = null;
        }
        completed++;
      };

      for (let start = 0; start < total; start += CONCURRENCY) {
        const sliceEnd = Math.min(total, start + CONCURRENCY);
        const batchPromises = [];
        for (let i = start; i < sliceEnd; i++) {
          batchPromises.push(processItem(this.batchGuestsQueue[i], i));
        }
        await Promise.all(batchPromises);
        this.batchProcessingProcessed = completed;
        this.batchProcessingProgress = Math.round((completed / total) * 100);
        // Ceder el hilo al navegador entre micro-lotes para mantener fluido el spinner Satellite Ring
        if (sliceEnd < total) {
          await new Promise((resolve: any) => setTimeout(resolve, 0));
        }
      }

      const newGuests = results.filter(Boolean);

      if (newGuests.length > 0) {
        if (scope === 'global' && this.currentList && this.currentList.includeGuests === false) {
          this.currentList.includeGuests = true;
        }
        this.guestCharacters = [...(this.guestCharacters || []), ...newGuests];
        await this.saveState(true);
        Alpine.store('app')?.toast?.(
          scope === 'list'
            ? `¡Se añadieron ${newGuests.length} operativos solo a esta Tier List!`
            : `¡Se añadieron ${newGuests.length} operativos invitados a todas las Tier Lists!`,
          'success'
        );
      }

      this.isProcessingBatch = false;
      this.batchProcessingProcessed = 0;
      this.batchProcessingTotal = 0;
      this.closeAddGuestModal();
      this.poolTab = 'all';
      this.searchQuery = '';
      this.refreshIcons();
    },
  };
}
