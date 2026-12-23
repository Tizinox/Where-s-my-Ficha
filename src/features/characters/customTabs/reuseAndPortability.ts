/**
 * @file src/features/characters/customTabs/reuseAndPortability.ts
 * Plantillas personales, clonado entre fichas y portabilidad (.section.json) de Secciones Personalizadas.
 */

import { db } from '@core/db/dexie.ts';
import {
  dehydrateMediaBlobs,
  hydrateMediaBlobs,
  applyObjectUrlSwapsInPlace,
  rehydrateBlobsToDataUrls,
  containsMediaBlobRefs
} from '@core/db/mediaBlobStore.ts';
import { ls } from '@core/db/storage.ts';
import {
  isStudioContainerType,
  flattenStudioFields
} from '../customStudioCatalog.ts';
import {
  inspectSectionAssetsAndLocks,
  buildPortableSectionPackage,
  parsePortableSectionPackage,
  sanitizePortableFilename,
  formatBytesLabel
} from '../customSectionPortability.ts';

const CUSTOM_SECTION_TEMPLATES_KEY = 'wimsf_custom_section_templates_v1';

export function createCustomTabReuseAndPortabilityMethods(): Record<string, any> & ThisType<Record<string, any>> {
  return {


    // ── REUTILIZACIÓN: GUARDAR PLANTILLAS PERSONALES Y CLONAR ENTRE FICHAS ──
    async loadCustomSectionTemplates() {
      try {
        let loaded = null;
        try {
          const metaEntry = await db.meta.get(CUSTOM_SECTION_TEMPLATES_KEY);
          if (Array.isArray(metaEntry?.value)) loaded = metaEntry.value;
        } catch { /* fallback to localStorage */ }
        if (!Array.isArray(loaded)) {
          const fromLs = ls.getJSON(CUSTOM_SECTION_TEMPLATES_KEY);
          if (Array.isArray(fromLs)) loaded = fromLs;
        }
        if (Array.isArray(loaded)) {
          await hydrateMediaBlobs(loaded);
        }
        this.customSectionTemplates = Array.isArray(loaded) ? loaded.filter((t: any) => t && t.id && Array.isArray(t.fields)) : [];
      } catch (e) {
        console.warn('[customTabs] Error cargando plantillas personales:', e);
        this.customSectionTemplates = [];
      }
      return this.customSectionTemplates;
    },


    async _persistCustomSectionTemplates() {
      const clean = JSON.parse(JSON.stringify(Array.isArray(this.customSectionTemplates) ? this.customSectionTemplates : []));
      const swaps = new Map();
      await dehydrateMediaBlobs(clean, { collectSwaps: swaps });
      try {
        await db.meta.put({ key: CUSTOM_SECTION_TEMPLATES_KEY, value: clean });
        if (swaps.size > 0) {
          applyObjectUrlSwapsInPlace(this.customSectionTemplates, swaps);
        }
      } catch { /* fallback silencioso si IndexedDB no está disponible */ }
      try {
        if (!containsMediaBlobRefs(clean)) {
          ls.setJSON(CUSTOM_SECTION_TEMPLATES_KEY, clean);
        } else {
          ls.remove(CUSTOM_SECTION_TEMPLATES_KEY);
        }
      } catch { /* ignorar si excede cuota localStorage */ }
    },


    _buildSectionReuseFields(tab: any, includeValues = false) {
      if (!tab) return [];
      const root = this.ensureStudioPageRoot(tab);
      const rawFields = Array.isArray(root?.fields) ? root.fields : [];
      return rawFields.filter(Boolean).map((f: any) => this._cloneStudioFieldDeep(f, false, !includeValues));
    },


    openSectionReuseModal(tabId: any = null, mode = 'clone') {
      const resolvedId = tabId || this.studioTabId || window.Alpine?.store('app')?.currentTab;
      const tab = this.getCustomTab(resolvedId);
      if (!tab) {
        window.Alpine?.store('app')?.toast?.('No se encontró la sección seleccionada.', 'warning');
        return;
      }
      this.ensureStudioPageRoot(tab);
      this.sectionReuseTabId = tab.id;
      this.sectionReuseMode = mode === 'template' ? 'template' : (mode === 'portable' ? 'portable' : 'clone');
      this.sectionReuseIncludeValues = false;
      this.sectionReuseLockLayout = Boolean(tab.lockLayout);
      this.sectionReuseTemplateName = tab.label || 'Mi Plantilla';
      this.sectionReuseTemplateDesc = tab.description || '';
      this.sectionReuseSearch = '';
      this.sectionReuseSelectedCharIds = [];
      this.sectionImportPreview = null;
      this.sectionImportError = '';
      this.sectionReuseModalOpen = true;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },


    closeSectionReuseModal() {
      this.sectionReuseModalOpen = false;
      this.sectionReuseSelectedCharIds = [];
      this.sectionReuseSearch = '';
      this.sectionImportPreview = null;
      this.sectionImportError = '';
    },


    getSectionReuseSourceTab() {
      if (!this.sectionReuseTabId) return null;
      return this.getCustomTab(this.sectionReuseTabId);
    },


    getSectionReuseBlockCount(tab: any = null) {
      const target = tab || this.getSectionReuseSourceTab();
      if (!target || !Array.isArray(target.blocks)) return 0;
      let count = 0;
      for (const blk of target.blocks) {
        if (Array.isArray(blk?.fields)) {
          count += flattenStudioFields(blk.fields).length;
        }
      }
      return count;
    },


    getCloneableTargetCharacters(query = '') {
      const list = Array.isArray(this.list) ? this.list : [];
      const activeId = this.active?.id || this.activeId;
      const q = String(query || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      return list
        .filter((c: any) => c && c.id && c.id !== activeId && c.sheetType !== 'unified')
        .filter((c: any) => {
          if (!q) return true;
          const hay = `${c.name || ''} ${c.basics?.fullName || ''} ${c.basics?.nickname || ''} ${c.basics?.role || ''}`
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
          return hay.includes(q);
        });
    },


    toggleSectionReuseTargetChar(charId: any) {
      if (!charId) return;
      if (!Array.isArray(this.sectionReuseSelectedCharIds)) {
        this.sectionReuseSelectedCharIds = [];
      }
      const idx = this.sectionReuseSelectedCharIds.indexOf(charId);
      if (idx === -1) {
        this.sectionReuseSelectedCharIds.push(charId);
      } else {
        this.sectionReuseSelectedCharIds.splice(idx, 1);
      }
    },


    selectAllCloneableCharacters() {
      const targets = this.getCloneableTargetCharacters(this.sectionReuseSearch);
      const allIds = targets.map((c: any) => c.id);
      const allSelected = allIds.length > 0 && allIds.every((id: any) => this.sectionReuseSelectedCharIds.includes(id));
      if (allSelected) {
        this.sectionReuseSelectedCharIds = this.sectionReuseSelectedCharIds.filter((id: any) => !allIds.includes(id));
      } else {
        const merged = new Set([...this.sectionReuseSelectedCharIds, ...allIds]);
        this.sectionReuseSelectedCharIds = Array.from(merged);
      }
    },


    async saveSectionAsTemplate(tabId: any = null, options: any = null) {
      const tab = this.getCustomTab(tabId || this.sectionReuseTabId);
      if (!tab) return null;

      const name = String(options?.name ?? this.sectionReuseTemplateName ?? tab.label ?? '').trim() || 'Mi Plantilla';
      const description = String(options?.description ?? this.sectionReuseTemplateDesc ?? tab.description ?? '').trim();
      const includeValues = Boolean(options?.includeValues ?? this.sectionReuseIncludeValues);
      const lockLayout = Boolean(options?.lockLayout ?? this.sectionReuseLockLayout ?? tab.lockLayout);
      const clonedFields = this._buildSectionReuseFields(tab, includeValues);
      const stats = inspectSectionAssetsAndLocks({
        customIconUrl: tab.customIconUrl || '',
        customIconIsGif: Boolean(tab.customIconIsGif),
        fields: clonedFields,
      });

      const tpl = {
        id: `tpl_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 6)}`,
        name,
        description,
        icon: tab.icon || 'layers',
        customIconUrl: tab.customIconUrl || '',
        customIconTransform: tab.customIconTransform || '',
        customIconIsGif: Boolean(tab.customIconIsGif),
        accentColor: typeof tab.accentColor === 'string' ? tab.accentColor : '',
        titleColor: typeof tab.titleColor === 'string' ? tab.titleColor : '',
        lockLayout,
        includeValues,
        blockCount: stats.blockCount,
        lockedBlockCount: stats.lockedBlockCount,
        embeddedAssetCount: stats.embeddedAssetCount,
        hasGifAssets: stats.hasGifAssets,
        fields: clonedFields,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      if (!Array.isArray(this.customSectionTemplates)) {
        this.customSectionTemplates = [];
      }
      this.customSectionTemplates.unshift(tpl);
      await this._persistCustomSectionTemplates();

      window.Alpine?.store('app')?.toast?.(`Plantilla "${name}" guardada (${stats.blockCount} bloques).`, 'success');
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return tpl;
    },


    // ── PORTABILIDAD: EXPORTAR / IMPORTAR SECCIÓN COMO ARCHIVO .JSON ──
    buildPortableSectionExport(tabId: any = null, options: any = null) {
      const tab = this.getCustomTab(tabId || this.sectionReuseTabId || this.studioTabId);
      if (!tab) return null;

      const includeValues = Boolean(options?.includeValues ?? this.sectionReuseIncludeValues);
      const lockLayout = Boolean(options?.lockLayout ?? this.sectionReuseLockLayout ?? tab.lockLayout);
      const clonedFields = this._buildSectionReuseFields(tab, includeValues);

      return buildPortableSectionPackage({
        label: String(options?.name ?? tab.label ?? '').trim() || 'Sección Personalizada',
        description: String(options?.description ?? tab.description ?? '').trim(),
        icon: tab.icon || 'layers',
        customIconUrl: tab.customIconUrl || '',
        customIconTransform: tab.customIconTransform || '',
        customIconIsGif: Boolean(tab.customIconIsGif),
        accentColor: typeof tab.accentColor === 'string' ? tab.accentColor : '',
        titleColor: typeof tab.titleColor === 'string' ? tab.titleColor : '',
        lockLayout,
        includeValues,
        fields: clonedFields,
      });
    },


    getPortableExportPreviewStats(tabId: any = null) {
      const pkg = this.buildPortableSectionExport(tabId);
      if (!pkg) return null;
      return {
        ...pkg.meta,
        sizeLabel: formatBytesLabel(pkg.meta.approximateSizeBytes),
        filename: sanitizePortableFilename(pkg.section.label),
      };
    },


    _triggerJsonFileDownload(filename: any, payload: any) {
      if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
      const jsonStr = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },


    async exportSectionAsPortableJson(tabId: any = null, options: any = null) {
      const pkg = this.buildPortableSectionExport(tabId, options);
      if (!pkg) {
        window.Alpine?.store('app')?.toast?.('No se encontró la sección para exportar.', 'warning');
        return null;
      }
      // Convertir Blobs / ObjectURLs a Data URLs autocontenidas para que funcione en cualquier PC
      await rehydrateBlobsToDataUrls(pkg);
      const filename = sanitizePortableFilename(pkg.section.label);
      this._triggerJsonFileDownload(filename, pkg);

      const parts = [`${pkg.meta.blockCount} bloques`];
      if (pkg.meta.lockedBlockCount > 0) parts.push(`${pkg.meta.lockedBlockCount} protegidos`);
      if (pkg.meta.embeddedAssetCount > 0) parts.push(`${pkg.meta.embeddedAssetCount} ${pkg.meta.embeddedAssetCount === 1 ? 'imagen/GIF' : 'imágenes/GIFs'}`);
      window.Alpine?.store('app')?.toast?.(`Sección exportada (${parts.join(' · ')}).`, 'success');
      return pkg;
    },


    async exportPersonalTemplateAsJson(tplId: any) {
      const tpl = (this.customSectionTemplates || []).find((t: any) => t && t.id === tplId);
      if (!tpl) return null;
      const clonedFields = Array.isArray(tpl.fields)
        ? tpl.fields.filter(Boolean).map((f: any) => this._cloneStudioFieldDeep(f, false, false))
        : [];
      const pkg = buildPortableSectionPackage({
        label: tpl.name || 'Plantilla',
        description: tpl.description || '',
        icon: tpl.icon || 'layers',
        customIconUrl: tpl.customIconUrl || '',
        customIconTransform: tpl.customIconTransform || '',
        customIconIsGif: Boolean(tpl.customIconIsGif),
        accentColor: typeof tpl.accentColor === 'string' ? tpl.accentColor : '',
        lockLayout: Boolean(tpl.lockLayout),
        includeValues: Boolean(tpl.includeValues),
        fields: clonedFields,
      });
      await rehydrateBlobsToDataUrls(pkg);
      const filename = sanitizePortableFilename(pkg.section.label);
      this._triggerJsonFileDownload(filename, pkg);
      window.Alpine?.store('app')?.toast?.(`Plantilla "${pkg.section.label}" exportada como archivo portable.`, 'success');
      return pkg;
    },


    loadPortableSectionJsonText(jsonText: any) {
      this.sectionImportError = '';
      this.sectionImportPreview = null;
      const parsed = parsePortableSectionPackage(jsonText);
      if (!parsed.ok) {
        this.sectionImportError = parsed.error;
        window.Alpine?.store('app')?.toast?.(parsed.error, 'error');
        return null;
      }
      this.sectionImportPreview = parsed;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return parsed;
    },


    async loadPortableSectionFile(event: any) {
      const file = event?.target?.files?.[0];
      if (!file) return null;
      try {
        const text = typeof file.text === 'function'
          ? await file.text()
          : await new Promise((resolve: any, reject: any) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.onerror = () => reject(reader.error || new Error('Error leyendo archivo'));
              reader.readAsText(file);
            });
        return this.loadPortableSectionJsonText(text);
      } catch {
        this.sectionImportError = 'No se pudo leer el archivo seleccionado.';
        window.Alpine?.store('app')?.toast?.(this.sectionImportError, 'error');
        return null;
      } finally {
        if (event?.target) event.target.value = '';
      }
    },


    clearPortableSectionImport() {
      this.sectionImportPreview = null;
      this.sectionImportError = '';
    },


    async confirmImportPortableSection(targetMode = 'sheet') {
      const parsed = this.sectionImportPreview;
      if (!parsed?.ok || !parsed.pkg?.section) {
        window.Alpine?.store('app')?.toast?.('Primero selecciona un archivo .json válido.', 'warning');
        return null;
      }

      const sec = parsed.pkg.section;
      const summary = parsed.summary;
      const hydratedFields = (sec.fields || [])
        .filter(Boolean)
        .map((f: any) => this._cloneStudioFieldDeep(f, false, false));

      let createdTab = null;
      let createdTemplate = null;

      if (targetMode === 'template' || targetMode === 'both') {
        const tplFields = hydratedFields.map((f: any) => this._cloneStudioFieldDeep(f, false, false));
        const stats = inspectSectionAssetsAndLocks({
          customIconUrl: sec.customIconUrl || '',
          customIconIsGif: Boolean(sec.customIconIsGif),
          fields: tplFields,
        });
        createdTemplate = {
          id: `tpl_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 6)}`,
          name: sec.label || 'Sección Importada',
          description: sec.description || '',
          icon: sec.icon || 'layers',
          customIconUrl: sec.customIconUrl || '',
          customIconTransform: sec.customIconTransform || '',
          customIconIsGif: Boolean(sec.customIconIsGif),
          accentColor: typeof sec.accentColor === 'string' ? sec.accentColor : '',
          titleColor: typeof sec.titleColor === 'string' ? sec.titleColor : '',
          lockLayout: Boolean(sec.lockLayout),
          includeValues: Boolean(summary.includeValues),
          blockCount: stats.blockCount,
          lockedBlockCount: stats.lockedBlockCount,
          embeddedAssetCount: stats.embeddedAssetCount,
          hasGifAssets: stats.hasGifAssets,
          fields: tplFields,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        if (!Array.isArray(this.customSectionTemplates)) this.customSectionTemplates = [];
        this.customSectionTemplates.unshift(createdTemplate);
        await this._persistCustomSectionTemplates();
      }

      if (targetMode === 'sheet' || targetMode === 'both') {
        if (!this.active) {
          window.Alpine?.store('app')?.toast?.('Selecciona o crea una ficha primero para importar esta sección.', 'warning');
          return { tab: null, template: createdTemplate };
        }
        if (this.active.isLocked) {
          window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición. Desbloquéala primero.', 'warning');
          return { tab: null, template: createdTemplate };
        }

        if (typeof this.pushUndoSnapshot === 'function') {
          this.pushUndoSnapshot(`Importar sección "${sec.label}"`);
        }

        const newId = `custom_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 6)}`;
        createdTab = {
          id: newId,
          label: sec.label || 'Sección Importada',
          icon: sec.icon || 'layers',
          customIconUrl: sec.customIconUrl || '',
          customIconTransform: sec.customIconTransform || '',
          customIconIsGif: Boolean(sec.customIconIsGif),
          description: sec.description || '',
          accentColor: typeof sec.accentColor === 'string' ? sec.accentColor : '',
          titleColor: typeof sec.titleColor === 'string' ? sec.titleColor : '',
          lockLayout: Boolean(sec.lockLayout),
          blocks: [
            {
              id: `blk_page_${crypto.randomUUID().slice(0, 8)}`,
              title: sec.label || 'Sección Importada',
              icon: sec.icon || 'layers',
              accentColor: typeof sec.accentColor === 'string' ? sec.accentColor : '',
              isCollapsed: false,
              isPageRoot: true,
              fields: hydratedFields,
            },
          ],
        };

        if (!Array.isArray(this.active.customTabs)) this.active.customTabs = [];
        this.active.customTabs.push(createdTab);
        if (!Array.isArray(this.active.activeTabs)) this.active.activeTabs = [];
        if (!this.active.activeTabs.includes(newId)) this.active.activeTabs.push(newId);

        const appStore = window.Alpine?.store('app');
        if (appStore) {
          if (!Array.isArray(appStore.activeTabs)) appStore.activeTabs = [];
          if (!appStore.activeTabs.includes(newId)) appStore.activeTabs.push(newId);
          appStore.tabsVersion++;
          appStore.setTab(newId);
        }
        this.scheduleAutoSave();
      }

      this.clearPortableSectionImport();
      this.closeSectionReuseModal();
      if (this.customTabModalOpen) this.closeCustomTabModal();
      if (this.studioOpen && createdTab) {
        this.studioOpen = false;
        this.studioPreviewMode = false;
        this.studioReadOnly = false;
        this.studioPreviewTab = null;
      }

      const msg = targetMode === 'template'
        ? `Plantilla "${sec.label}" importada a Mis Plantillas.`
        : targetMode === 'both'
          ? `Sección "${sec.label}" importada en tu ficha y guardada en Mis Plantillas.`
          : `Sección "${sec.label}" importada en tu ficha (${summary.blockCount} bloques).`;
      window.Alpine?.store('app')?.toast?.(msg, 'success');
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      return { tab: createdTab, template: createdTemplate };
    },


    async deleteCustomSectionTemplate(tplId: any) {
      if (!Array.isArray(this.customSectionTemplates)) return false;
      const idx = this.customSectionTemplates.findIndex((t: any) => t && t.id === tplId);
      if (idx === -1) return false;
      const [removed] = this.customSectionTemplates.splice(idx, 1);
      if (this.customTabForm?.template === `tpl:${tplId}`) {
        this.customTabForm.template = 'blank';
      }
      await this._persistCustomSectionTemplates();
      window.Alpine?.store('app')?.toast?.(`Plantilla "${removed?.name || 'Plantilla'}" eliminada.`, 'info');
      return true;
    },


    selectPersonalTemplateInForm(tplId: any) {
      const tpl = (this.customSectionTemplates || []).find((t: any) => t && t.id === tplId);
      if (!tpl) return;
      this.customTabForm.template = `tpl:${tpl.id}`;
      if (!this.customTabForm.label?.trim() || this.customTabForm._autoFilledFromTemplate) {
        this.customTabForm.label = tpl.name || '';
        this.customTabForm.description = tpl.description || '';
        this.customTabForm.icon = tpl.icon || 'layers';
        this.customTabForm.customIconUrl = tpl.customIconUrl || '';
        this.customTabForm.customIconTransform = tpl.customIconTransform || '';
        this.customTabForm.customIconIsGif = Boolean(tpl.customIconIsGif);
        this.customTabForm.accentColor = typeof tpl.accentColor === 'string' ? tpl.accentColor : '';
        this.customTabForm._autoFilledFromTemplate = true;
      }
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },


    _buildClonedCustomTabObject(sourceTab: any, includeValues = false, customLabel: any = null) {
      const newId = `custom_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 6)}`;
      const clonedFields = this._buildSectionReuseFields(sourceTab, includeValues);
      const label = (customLabel || sourceTab.label || 'Nueva Sección').trim();
      return {
        id: newId,
        label,
        icon: sourceTab.icon || 'layers',
        customIconUrl: sourceTab.customIconUrl || '',
        customIconTransform: sourceTab.customIconTransform || '',
        customIconIsGif: Boolean(sourceTab.customIconIsGif),
        description: sourceTab.description || '',
        accentColor: typeof sourceTab.accentColor === 'string' ? sourceTab.accentColor : '',
        titleColor: typeof sourceTab.titleColor === 'string' ? sourceTab.titleColor : '',
        lockLayout: Boolean(sourceTab.lockLayout),
        blocks: [
          {
            id: `blk_page_${crypto.randomUUID().slice(0, 8)}`,
            title: label,
            icon: sourceTab.icon || 'layers',
            accentColor: typeof sourceTab.accentColor === 'string' ? sourceTab.accentColor : '',
            isCollapsed: false,
            isPageRoot: true,
            fields: clonedFields,
          },
        ],
      };
    },


    duplicateSectionInActiveCharacter(tabId: any = null, includeValues: any = null) {
      if (!this.active) return null;
      if (this.active.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición. Desbloquéala primero.', 'warning');
        return null;
      }
      const sourceTab = this.getCustomTab(tabId || this.sectionReuseTabId);
      if (!sourceTab) return null;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(`Duplicar sección "${sourceTab.label}"`);
      }

      const useValues = includeValues === null ? Boolean(this.sectionReuseIncludeValues) : Boolean(includeValues);
      const clonedTab = this._buildClonedCustomTabObject(sourceTab, useValues, `${sourceTab.label || 'Sección'} (copia)`);
      if (this.studioOpen) {
        clonedTab.lockLayout = false;
      }

      if (!Array.isArray(this.active.customTabs)) this.active.customTabs = [];
      this.active.customTabs.push(clonedTab);
      if (!Array.isArray(this.active.activeTabs)) this.active.activeTabs = [];
      if (!this.active.activeTabs.includes(clonedTab.id)) {
        this.active.activeTabs.push(clonedTab.id);
      }

      const appStore = window.Alpine?.store('app');
      if (appStore) {
        if (!Array.isArray(appStore.activeTabs)) appStore.activeTabs = [];
        if (!appStore.activeTabs.includes(clonedTab.id)) appStore.activeTabs.push(clonedTab.id);
        appStore.tabsVersion++;
        appStore.setTab(clonedTab.id);
        appStore.toast(`Sección duplicada como "${clonedTab.label}".`, 'success');
      }

      if (this.studioOpen) {
        this.studioTabId = clonedTab.id;
      }
      this.closeSectionReuseModal();
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      return clonedTab;
    },


    async cloneSectionToCharacters(tabId: any = null, targetCharIds: any = null, includeValues: any = null) {
      const sourceTab = this.getCustomTab(tabId || this.sectionReuseTabId);
      if (!sourceTab) return 0;

      const ids = Array.isArray(targetCharIds) ? targetCharIds : (this.sectionReuseSelectedCharIds || []);
      if (ids.length === 0) {
        window.Alpine?.store('app')?.toast?.('Selecciona al menos una ficha de destino.', 'warning');
        return 0;
      }

      const useValues = includeValues === null ? Boolean(this.sectionReuseIncludeValues) : Boolean(includeValues);
      const list = Array.isArray(this.list) ? this.list : [];
      let clonedCount = 0;
      let lastCharName = '';

      for (const charId of ids) {
        const targetChar = list.find((c: any) => c && c.id === charId);
        if (!targetChar || targetChar.isLocked) continue;

        const clonedTab = this._buildClonedCustomTabObject(sourceTab, useValues, sourceTab.label);
        if (!Array.isArray(targetChar.customTabs)) targetChar.customTabs = [];
        targetChar.customTabs.push(clonedTab);

        if (!Array.isArray(targetChar.activeTabs)) targetChar.activeTabs = [];
        if (!targetChar.activeTabs.includes(clonedTab.id)) {
          targetChar.activeTabs.push(clonedTab.id);
        }
        targetChar.updatedAt = Date.now();

        if (typeof this._persist === 'function') {
          await this._persist(targetChar);
        } else {
          try {
            const plain = JSON.parse(JSON.stringify(targetChar));
            await dehydrateMediaBlobs(plain);
            await db.characters.put(plain);
          } catch { /* ignorar en entornos sin IndexedDB */ }
        }

        if (this.active && targetChar.id === this.active.id) {
          const appStore = window.Alpine?.store('app');
          if (appStore) {
            if (!Array.isArray(appStore.activeTabs)) appStore.activeTabs = [];
            if (!appStore.activeTabs.includes(clonedTab.id)) appStore.activeTabs.push(clonedTab.id);
            appStore.tabsVersion++;
          }
          this.scheduleAutoSave();
        }

        clonedCount++;
        lastCharName = targetChar.basics?.fullName || targetChar.name || 'Ficha';
      }

      if (clonedCount > 0) {
        this.closeSectionReuseModal();
        const msg = clonedCount === 1
          ? `Sección "${sourceTab.label}" clonada en "${lastCharName}".`
          : `Sección "${sourceTab.label}" clonada en ${clonedCount} fichas.`;
        window.Alpine?.store('app')?.toast?.(msg, 'success');
      }
      return clonedCount;
    },


    _canContainerAcceptBlock(containerType: any, blockType: any) {
      if (!blockType) return false;
      if (containerType === 'card' || containerType === 'tabs') {
        return blockType !== 'card' && blockType !== 'toggle' && blockType !== 'tabs';
      }
      if (containerType === 'collection') {
        return !isStudioContainerType(blockType) && blockType !== 'collection';
      }
      return !isStudioContainerType(blockType);
    },
  };
}
