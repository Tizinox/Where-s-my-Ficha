/**
 * @file src/features/tierlist/modules/visualExport.ts
 * Exportación visual de alta fidelidad (SnapDOM + pdf-lib) e importación/exportación JSON de Tier Lists.
 */

import { ls } from '@core/db/storage.ts';
import { rehydrateBlobsToDataUrls, isMediaGifUrl } from '@core/db/mediaBlobStore.ts';
import { DEFAULT_TIERS } from '../constants.js';
import type { TierListStoreContext } from './types.ts';

export function createTierlistVisualExportMethods(Alpine: any): Record<string, any> & ThisType<TierListStoreContext> {
  return {


    // ── Exportación Visual de Alta Fidelidad (SnapDOM + pdf-lib) ────
    get exportVisualAnimatedCount() {
      const tiers = this.tiers || [];
      let count = 0;
      const seen = new Set();
      tiers.forEach((t: any) => {
        (t.characterIds || []).forEach((id: any) => {
          if (!id || this.isOperatorItem(id) || seen.has(id)) return;
          seen.add(id);
          const ch = this.resolveCharacter(id);
          const src = ch?.basics?.useIconForPfp
            ? (ch?.basics?.iconDataUrl || ch?.basics?.avatarDataUrl || '')
            : (ch?.basics?.avatarDataUrl || ch?.basics?.iconDataUrl || '');
          if (isMediaGifUrl(src)) {
            count++;
          }
        });
      });
      return count;
    },


    openExportVisualModal() {
      this.openBoardQuickMenuCharId = null;
      this.exportVisualError = '';
      this.exportVisualIncludeCounter = this.showClassifiedCounter !== false;
      this.showExportVisualModal = true;
      this.refreshIcons();
      setTimeout(() => {
        if (this.showExportVisualModal) {
          this.refreshExportVisualPreview();
        }
      }, 40);
    },


    toggleShowClassifiedCounter(forceVal: any = null) {
      const next = forceVal === null ? !this.showClassifiedCounter : Boolean(forceVal);
      this.showClassifiedCounter = next;
      this.exportVisualIncludeCounter = next;
      try {
        ls.set('superficha_tierlist_show_classified_counter', String(next));
      } catch (e) { /* noop */ }
      if (this.showExportVisualModal) {
        this.refreshExportVisualPreview();
      }
    },


    closeExportVisualModal() {
      this.showExportVisualModal = false;
      this.exportVisualError = '';
      if (this.exportVisualPreviewUrl) {
        try { URL.revokeObjectURL(this.exportVisualPreviewUrl); } catch { }
        this.exportVisualPreviewUrl = '';
      }
      this.exportVisualMeta = '';
    },


    setExportVisualOption(key: any, value: any) {
      if (key === 'format') {
        this.exportVisualFormat = value;
        if (value === 'pdf' && this.exportVisualBackground === 'transparent') {
          this.exportVisualBackground = 'theme';
        }
      } else if (key === 'scale') {
        this.exportVisualScale = Number(value) || 2;
      } else if (key === 'background') {
        this.exportVisualBackground = value;
      } else if (key === 'includeHeader') {
        this.exportVisualIncludeHeader = Boolean(value);
      } else if (key === 'includeCounter') {
        this.exportVisualIncludeCounter = Boolean(value);
      } else if (key === 'hideEmptyTiers') {
        this.exportVisualHideEmpty = Boolean(value);
      }
      if (key !== 'scale') {
        this.refreshExportVisualPreview();
      } else if (this.exportVisualPreviewUrl) {
        this._updateExportVisualMetaEstimate();
      }
    },


    _updateExportVisualMetaEstimate() {
      const boardEl = typeof document !== 'undefined' ? document.getElementById('tierlist-render-board') : null;
      if (!boardEl) return;
      const rect = boardEl.getBoundingClientRect();
      const pad = this.exportVisualBackground === 'transparent' && this.exportVisualFormat !== 'pdf' ? 0 : 24;
      const scale = Number(this.exportVisualScale) || 2;
      const w = Math.round(((rect.width || 1100) + pad * 2) * scale);
      const h = Math.round(((rect.height || 600) + pad * 2) * scale);
      this.exportVisualMeta = `${w} × ${h} px (${scale}x)`;
    },


    async _captureTierlistBoardClean(options: any) {
      const boardEl = typeof document !== 'undefined' ? document.getElementById('tierlist-render-board') : null;
      if (!boardEl) {
        throw new Error('No se encontró el tablero visible de la Tier List.');
      }

      // Limpiar temporalmente la selección para evitar anillos/marcos de selección en la captura
      const prevSelected = Array.isArray(this.selectedCharacterIds) ? [...this.selectedCharacterIds] : [];
      const prevQuickMenu = this.openBoardQuickMenuCharId;
      if (prevSelected.length > 0) this.selectedCharacterIds = [];
      this.openBoardQuickMenuCharId = null;

      try {
        await new Promise((resolve: any) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const { renderTierlistVisual } = await import('../tierlistVisualExporter.ts');
        return await renderTierlistVisual(boardEl, options);
      } finally {
        if (prevSelected.length > 0) this.selectedCharacterIds = prevSelected;
        this.openBoardQuickMenuCharId = prevQuickMenu;
      }
    },


    async refreshExportVisualPreview() {
      if (this.exportVisualBusy) return;
      this.exportVisualBusy = true;
      this.exportVisualError = '';
      try {
        const previewBg = this.exportVisualFormat === 'pdf' && this.exportVisualBackground === 'transparent'
          ? 'theme'
          : this.exportVisualBackground;
        const result = await this._captureTierlistBoardClean({
          format: 'png',
          scale: 1,
          background: previewBg,
          includeHeader: this.exportVisualIncludeHeader,
          includeCounter: this.exportVisualIncludeCounter,
          hideEmptyTiers: this.exportVisualHideEmpty,
          title: this.title || 'Tier List',
        });

        if (this.exportVisualPreviewUrl) {
          try { URL.revokeObjectURL(this.exportVisualPreviewUrl); } catch { }
        }
        this.exportVisualPreviewUrl = URL.createObjectURL(result.blob);
        const targetScale = Number(this.exportVisualScale) || 2;
        this.exportVisualMeta = `${Math.round(result.width * targetScale)} × ${Math.round(result.height * targetScale)} px (${targetScale}x)`;
      } catch (err: any) {
        console.error('[tierlist] Error generando vista previa visual:', err);
        this.exportVisualError = err?.message || 'Error inesperado al capturar el tablero.';
      } finally {
        this.exportVisualBusy = false;
      }
    },


    async downloadTierlistVisual() {
      if (this.exportVisualBusy) return;
      this.exportVisualBusy = true;
      this.exportVisualError = '';
      try {
        const format = this.exportVisualFormat || 'png';
        const scale = Number(this.exportVisualScale) || 2;
        const result = await this._captureTierlistBoardClean({
          format,
          scale,
          background: this.exportVisualBackground,
          includeHeader: this.exportVisualIncludeHeader,
          includeCounter: this.exportVisualIncludeCounter,
          hideEmptyTiers: this.exportVisualHideEmpty,
          title: this.title || 'Tier List',
        });
        const { buildTierlistExportFilename, triggerBlobDownload } = await import('../tierlistVisualExporter.ts');
        const filename = buildTierlistExportFilename(this.title || 'tierlist', result.extension);
        triggerBlobDownload(result.blob, filename);

        const sizeKB = Math.max(1, Math.round(result.blob.size / 1024));
        const clampNote = result.clampedScale ? ` (escala ajustada a ${result.effectiveScale}x por límite del navegador)` : '';
        Alpine.store('app')?.toast?.(
          `Tier List exportada en ${result.extension.toUpperCase()} (${result.width}×${result.height} · ${sizeKB} KB)${clampNote}.`,
          'success',
        );
      } catch (err: any) {
        console.error('[tierlist] Error exportando imagen/PDF:', err);
        this.exportVisualError = err?.message || 'No se pudo completar la exportación.';
        Alpine.store('app')?.toast?.('Error al exportar la Tier List.', 'error');
      } finally {
        this.exportVisualBusy = false;
      }
    },


    async copyTierlistVisualToClipboard() {
      if (this.exportVisualBusy) return;
      this.exportVisualBusy = true;
      this.exportVisualError = '';
      try {
        const scale = Number(this.exportVisualScale) || 2;
        const result = await this._captureTierlistBoardClean({
          format: 'png',
          scale,
          background: this.exportVisualBackground,
          includeHeader: this.exportVisualIncludeHeader,
          includeCounter: this.exportVisualIncludeCounter,
          hideEmptyTiers: this.exportVisualHideEmpty,
          title: this.title || 'Tier List',
        });
        const { copyPngBlobToClipboard } = await import('../tierlistVisualExporter.ts');
        await copyPngBlobToClipboard(result.blob);
        Alpine.store('app')?.toast?.(
          `Imagen PNG copiada al portapapeles (${result.width}×${result.height}). ¡Lista para pegar!`,
          'success',
        );
      } catch (err: any) {
        console.error('[tierlist] Error copiando PNG al portapapeles:', err);
        Alpine.store('app')?.toast?.(
          err?.message || 'No se pudo copiar al portapapeles. Usa "Descargar PNG".',
          'warning',
        );
      } finally {
        this.exportVisualBusy = false;
      }
    },


    buildTierListExportPayload(listId: any = null, options: any = {}) {
      const target = this.lists.find((l: any) => l.id === (listId || this.activeListId)) || this.currentList;
      if (!target) return null;

      const mode = options?.mode === 'bank' ? 'bank' : 'current';
      const rawTarget = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
        ? window.Alpine.raw(target)
        : target;
      const cleanTarget = JSON.parse(JSON.stringify(rawTarget));

      // 1. Recopilar todos los IDs de personajes asociados a esta Tier List:
      // - Operativos en los rangos (tiers):
      const tierCharIds = (cleanTarget.tiers || [])
        .flatMap((t: any) => (t.characterIds || []))
        .filter((id: any) => id && !this.isOperatorItem(id));

      // - Operativos en el banco / reserva (poolCharacterIds):
      const poolCharIds = (Array.isArray(cleanTarget.poolCharacterIds) ? cleanTarget.poolCharacterIds : [])
        .filter((id: any) => id && !this.isOperatorItem(id));

      // - Operativos en la plantilla propia de la lista (templateCharacters):
      const templateCharIds = (cleanTarget.templateCharacters || [])
        .map((tc: any) => tc && tc.id)
        .filter(Boolean);

      // - Operativos con modificadores o insignias asignadas:
      const modifierCharIds = Object.keys(cleanTarget.characterModifiers || {});

      // - Operativos invitados manuales visibles en esta lista (exclusivos de esta lista + globales si includeGuests !== false):
      const guestCharIds = this.getManualGuestsForList(cleanTarget).map((g: any) => g.id);

      // - Fichas registradas visibles en esta lista si includeRegistered !== false:
      const registeredCharIds = cleanTarget.includeRegistered !== false
        ? (Alpine.store('characters')?.list || []).map((c: any) => c && c.id).filter(Boolean)
        : [];

      const allReferencedIds = [...new Set([
        ...tierCharIds,
        ...poolCharIds,
        ...templateCharIds,
        ...modifierCharIds,
        ...guestCharIds,
        ...registeredCharIds
      ])];

      // Si el usuario elige "Todos en la banca (Plantilla)", conservamos todos los nombres/colores
      // y ajustes de cada tier, vaciamos sus filas y movemos todos los personajes a poolCharacterIds.
      if (mode === 'bank') {
        cleanTarget.tiers = (cleanTarget.tiers || []).map((t: any) => ({
          ...t,
          characterIds: []
        }));
        cleanTarget.poolCharacterIds = [...allReferencedIds];
        cleanTarget.dividerLabels = {};
        cleanTarget.characterModifiers = {};
        cleanTarget.characterNotes = {};
      }

      // 2. Construir instantáneas (snapshots) completas y autocontenidas de todos los personajes:
      // Esto garantiza que si el JSON se transfiere e importa en otra PC (incluso sin fichas registradas),
      // la tier list se renderice 100% idéntica con todas sus imágenes, GIFs animados, marcos de Steam y estilos.
      const characterSnapshots: any[] = [];
      allReferencedIds.forEach((id: any) => {
        const char = this.resolveCharacter(id);
        if (!char) return;

        const rawChar = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
          ? window.Alpine.raw(char)
          : char;

        const isGuest = Boolean(rawChar.isGuest || (this.guestCharacters || []).some((g: any) => g.id === rawChar.id));
        const isTemplate = Boolean(rawChar.isTemplate || (cleanTarget.templateCharacters || []).some((tc: any) => tc.id === rawChar.id));

        characterSnapshots.push({
          id: rawChar.id,
          name: rawChar.name || rawChar.basics?.fullName || 'Sin Nombre',
          folderId: rawChar.folderId || null,
          isGuest,
          isTemplate,
          basics: {
            fullName: rawChar.basics?.fullName || rawChar.name || 'Sin Nombre',
            nickname: rawChar.basics?.nickname || '',
            avatarDataUrl: rawChar.basics?.avatarDataUrl || '',
            iconDataUrl: rawChar.basics?.iconDataUrl || '',
            bannerDataUrl: rawChar.basics?.bannerDataUrl || '',
            avatarTransform: rawChar.basics?.avatarTransform || '',
            iconTransform: rawChar.basics?.iconTransform || '',
            imageRatio: typeof rawChar.basics?.imageRatio === 'number' ? rawChar.basics.imageRatio : undefined,
            avatarShape: rawChar.basics?.avatarShape || 'rounded',
            avatarRadius: rawChar.basics?.avatarRadius !== undefined ? rawChar.basics.avatarRadius : 25,
            avatarAspect: rawChar.basics?.avatarAspect || 'square',
            useIconForPfp: Boolean(rawChar.basics?.useIconForPfp),
            avatarFrame: rawChar.basics?.avatarFrame ? JSON.parse(JSON.stringify(rawChar.basics.avatarFrame)) : null,
            steamIcon: rawChar.basics?.steamIcon ? JSON.parse(JSON.stringify(rawChar.basics.steamIcon)) : null,
            steamBadges: Array.isArray(rawChar.basics?.steamBadges) ? JSON.parse(JSON.stringify(rawChar.basics.steamBadges)) : []
          },
          visualSettings: rawChar.visualSettings ? JSON.parse(JSON.stringify(rawChar.visualSettings)) : null,
          style: rawChar.style ? JSON.parse(JSON.stringify(rawChar.style)) : null,
          powerScaling: {
            overallTier: rawChar.powerScaling?.overallTier || rawChar.powerScaling?.tier || '',
            tier: rawChar.powerScaling?.tier || rawChar.powerScaling?.overallTier || ''
          }
        });
      });

      // 3. Personajes invitados manuales relevantes para esta lista:
      const relevantGuests = (this.guestCharacters || [])
        .filter((g: any) => g && g.id && allReferencedIds.includes(g.id))
        .map((g: any) => ({
          ...JSON.parse(JSON.stringify(g)),
          scope: g.scopedListId ? 'list' : 'global'
        }));

      return {
        version: 'wimsf_tierlist_export_v2',
        exportMode: mode,
        exportedAt: new Date().toISOString(),
        list: cleanTarget,
        guestCharacters: relevantGuests,
        characterSnapshots
      };
    },


    async exportTierListAsJson(listId: any = null, options: any = {}) {
      const mode = options?.mode === 'bank' ? 'bank' : 'current';
      const payload = this.buildTierListExportPayload(listId, { mode });
      if (!payload) return;

      // Rehidratar Blobs / ObjectURLs a Data URLs autocontenidas para que el JSON sea 100 % portable
      await rehydrateBlobsToDataUrls(payload);

      const cleanTarget = payload.list;
      const safeFilename = (cleanTarget.title || 'tierlist')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/gi, '_')
        .slice(0, 40);

      const suffix = mode === 'bank' ? '_plantilla.json' : '_tierlist.json';
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeFilename || 'tierlist'}${suffix}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const modeText = mode === 'bank'
        ? 'como plantilla (todos en la banca)'
        : 'con su clasificación actual';
      Alpine.store('app')?.toast?.(`Tier List "${cleanTarget.title || 'Sin Título'}" exportada ${modeText}.`, 'success');
    },


    importTierListFromJson(event: any) {
      const file = event?.target?.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (e: any) => {
        try {
          const data = JSON.parse(e.target.result);
          if (!data || (!data.list && !Array.isArray(data.tiers))) {
            Alpine.store('app')?.toast?.('Archivo JSON no válido para Tier List.', 'error');
            return;
          }

          this.pushUndoSnapshot('Importar Tier List JSON');

          const importedList = data.list || {
            id: `list_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            title: data.title || file.name.replace(/\.json$/i, ''),
            subtitle: typeof data.subtitle === 'string' ? data.subtitle : '',
            icon: data.icon || 'trophy',
            customIconUrl: data.customIconUrl || null,
            customIconTransform: typeof data.customIconTransform === 'string' ? data.customIconTransform : '',
            iconFit: data.iconFit || 'contain',
            iconZoom: data.iconZoom || 100,
            iconX: data.iconX || 50,
            iconY: data.iconY || 50,
            tiers: data.tiers || JSON.parse(JSON.stringify(DEFAULT_TIERS)),
            characterModifiers: data.characterModifiers || {},
            dividerLabels: data.dividerLabels || {},
            characterNotes: data.characterNotes || {},
            poolCharacterIds: Array.isArray(data.poolCharacterIds) ? data.poolCharacterIds : [],
            includeRegistered: data.includeRegistered !== false,
            includeGuests: data.includeGuests !== false,
            templateCharacters: data.templateCharacters || [],
            createdAt: Date.now(),
            updatedAt: Date.now()
          };

          // Sanitizar y asegurar propiedades críticas de la lista importada
          if (!Array.isArray(importedList.tiers)) {
            importedList.tiers = JSON.parse(JSON.stringify(DEFAULT_TIERS));
          } else {
            importedList.tiers = this._sanitizeTiers(importedList.tiers);
          }
          if (!importedList.characterModifiers || typeof importedList.characterModifiers !== 'object') {
            importedList.characterModifiers = (data.characterModifiers && typeof data.characterModifiers === 'object') ? data.characterModifiers : {};
          }
          if (!importedList.dividerLabels || typeof importedList.dividerLabels !== 'object') {
            importedList.dividerLabels = (data.dividerLabels && typeof data.dividerLabels === 'object') ? data.dividerLabels : {};
          }
          if (!importedList.characterNotes || typeof importedList.characterNotes !== 'object') {
            importedList.characterNotes = (data.characterNotes && typeof data.characterNotes === 'object') ? data.characterNotes : {};
          }
          if (!Array.isArray(importedList.poolCharacterIds)) {
            importedList.poolCharacterIds = Array.isArray(data.poolCharacterIds) ? data.poolCharacterIds : [];
          }
          if (!Array.isArray(importedList.templateCharacters)) {
            importedList.templateCharacters = Array.isArray(data.templateCharacters) ? data.templateCharacters : [];
          }
          if (typeof importedList.subtitle !== 'string') {
            importedList.subtitle = typeof data.subtitle === 'string' ? data.subtitle : '';
          }

          // Si ya existe una lista con el mismo ID, generar nuevo ID y título
          if (this.lists.some((l: any) => l.id === importedList.id)) {
            importedList.id = `list_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
            importedList.title = `${importedList.title} (Importada)`;
          }

          // Restaurar personajes invitados manuales:
          // Por defecto quedan aislados en la Tier List importada salvo que vengan marcados explícitamente como globales.
          // Si el ID ya existía perteneciendo a otra lista, se clona con ID nuevo y se remapean sus referencias.
          if (Array.isArray(data.guestCharacters) && data.guestCharacters.length > 0) {
            const existingMap = new Map<any, any>((this.guestCharacters || []).map((g: any) => [g.id, g]));
            const idRemap = new Map<any, any>();
            const newGuests: any[] = [];

            data.guestCharacters.forEach((rawG: any, idx: any) => {
              if (!rawG || !rawG.id) return;
              const isExplicitGlobal = rawG.scope === 'global' && !rawG.scopedListId;
              const cloned = JSON.parse(JSON.stringify(rawG));
              delete cloned.scope;
              if (isExplicitGlobal) {
                delete cloned.scopedListId;
              } else {
                cloned.scopedListId = importedList.id;
              }

              const existing = existingMap.get(cloned.id);
              if (!existing) {
                newGuests.push(cloned);
                existingMap.set(cloned.id, cloned);
              } else if (!isExplicitGlobal && existing.scopedListId !== importedList.id) {
                const freshId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 6)}_${idx}`;
                idRemap.set(cloned.id, freshId);
                cloned.id = freshId;
                newGuests.push(cloned);
                existingMap.set(freshId, cloned);
              }
            });

            if (idRemap.size > 0) {
              importedList.tiers = (importedList.tiers || []).map((t: any) => ({
                ...t,
                characterIds: (t.characterIds || []).map((cid: any) => idRemap.get(cid) || cid)
              }));
              importedList.poolCharacterIds = (importedList.poolCharacterIds || []).map((cid: any) => idRemap.get(cid) || cid);
              const remappedMods: Record<string, any> = {};
              Object.entries(importedList.characterModifiers || {}).forEach(([cid, mods]: any) => {
                remappedMods[idRemap.get(cid) || cid] = mods;
              });
              importedList.characterModifiers = remappedMods;
            }

            if (newGuests.length > 0) {
              this.guestCharacters = [...(this.guestCharacters || []), ...newGuests];
            }
          }

          // RESTAURACIÓN DE INSTANTÁNEAS DE PERSONAJES (PORTABILIDAD 100% ENTRE PCS):
          // Si el JSON incluye characterSnapshots, revisamos si cada personaje está registrado en el roster
          // local ($store.characters.list) de esta PC. Si NO está presente, lo inyectamos automáticamente en
          // templateCharacters de la lista importada. De esta forma, resolveCharacter(id) lo resolverá de
          // inmediato con su imagen/GIF base64, marco de Steam, nombre y estilos originales.
          if (Array.isArray(data.characterSnapshots) && data.characterSnapshots.length > 0) {
            const charStore = Alpine.store('characters');
            const localCharIds = new Set((charStore?.list || []).map((c: any) => c.id));
            const guestIds = new Set((this.guestCharacters || []).map((g: any) => g.id));
            const templateIds = new Set(importedList.templateCharacters.map((t: any) => t.id));

            data.characterSnapshots.forEach((snap: any) => {
              if (!snap || !snap.id) return;
              if (!localCharIds.has(snap.id) && !guestIds.has(snap.id) && !templateIds.has(snap.id)) {
                importedList.templateCharacters.push({
                  ...snap,
                  isTemplate: true
                });
                templateIds.add(snap.id);
              }
            });
          }

          this.lists.push(importedList);
          this.activeListId = importedList.id;
          await this.saveState(true);
          this.refreshIcons();
          this.showListsModal = false;
          Alpine.store('app')?.toast?.(`Tier List "${importedList.title}" importada con éxito con todas sus imágenes.`, 'success');
        } catch (err) {
          console.error('[tierlist] Error al importar JSON:', err);
          Alpine.store('app')?.toast?.('Error al leer el archivo JSON de Tier List.', 'error');
        }
      };
      reader.readAsText(file);
      if (event.target) event.target.value = '';
    },


    toggleRatingToolbox() {
      this.showRatingToolbox = !this.showRatingToolbox;
      ls.set('superficha_tierlist_show_rating_toolbox', String(this.showRatingToolbox));
      this.saveState();
      this.refreshIcons();
    },
  };
}
