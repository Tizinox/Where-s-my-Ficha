import { compressImageWithStats } from '@core/media/imageCompressor.js';
import { formatRichText } from '@core/rich-text/textFormatterEngine.js';
import {
  STUDIO_BLOCK_CATALOG,
  CORE_STUDIO_BLOCKS,
  FIELD_STUDIO_BLOCKS,
  LAYOUT_STUDIO_BLOCKS,
  MEDIA_STUDIO_BLOCKS,
  RPG_STUDIO_BLOCKS,
  STUDIO_WIDTH_OPTIONS,
  STUDIO_IMAGE_ASPECTS,
  filterStudioBlocks,
  createStudioField,
  sanitizeExternalUrl,
  parseVideoEmbedUrl,
  parseAudioEmbedInfo,
  parseLinkPreview,
  getStudioWidthOption,
  ratioToStudioWidth,
  getStudioImageAspectClass,
} from './customStudioCatalog.ts';

export function createCustomTabMethods() {
  return {
    // ── GESTIÓN DEL MODAL DE SECCIÓN GENERAL ───────────────────────
    customTabModalOpen: false,
    customTabEditingId: null,
    customTabForm: {
      label: '',
      icon: 'layers',
      customIconUrl: '',
      customIconTransform: '',
      customIconIsGif: false,
      description: '',
      accentColor: '',
      template: 'blank'
    },

    openCreateCustomTabModal(tabIdToEdit = null) {
      const char = this.active || window.Alpine?.store('characters')?.active;
      if (!char) {
        window.Alpine?.store('app')?.toast?.('Selecciona o crea un personaje primero.', 'warning');
        return;
      }
      if (!Array.isArray(char.customTabs)) {
        char.customTabs = [];
      }

      if (tabIdToEdit) {
        const existing = char.customTabs.find(t => t.id === tabIdToEdit);
        if (existing) {
          this.customTabEditingId = tabIdToEdit;
          this.customTabForm = {
            label: existing.label || '',
            icon: existing.icon || 'layers',
            customIconUrl: existing.customIconUrl || '',
            customIconTransform: existing.customIconTransform || '',
            customIconIsGif: Boolean(existing.customIconIsGif),
            description: existing.description || '',
            accentColor: typeof existing.accentColor === 'string' ? existing.accentColor : '',
            template: 'blank'
          };
          this.customTabModalOpen = true;
          setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
          return;
        }
      }

      // Modo creación nueva (por defecto hereda el color del Tema Global: '')
      this.customTabEditingId = null;
      this.customTabForm = {
        label: '',
        icon: 'layers',
        customIconUrl: '',
        customIconTransform: '',
        customIconIsGif: false,
        description: '',
        accentColor: '',
        template: 'blank'
      };
      this.customTabModalOpen = true;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },

    uploadCustomTabIcon(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast?.('Selecciona una imagen o GIF válido.', 'warning');
        event.target.value = '';
        return;
      }
      window.Alpine?.store('app')?.openCropper?.(file, 'custom_tab_icon', this.customTabEditingId || 'new');
      event.target.value = '';
    },

    async processCroppedCustomTabIcon(file) {
      try {
        const { dataUrl, compressedKB } = await compressImageWithStats(file, 160, 160);
        this.customTabForm.customIconUrl = dataUrl;
        this.customTabForm.customIconTransform = '';
        this.customTabForm.customIconIsGif = false;
        window.Alpine?.store('app')?.toast?.(`Ícono personalizado listo (${compressedKB}KB).`, 'success');
      } catch (e) {
        console.error('[customTabs] Error al procesar ícono personalizado:', e);
        window.Alpine?.store('app')?.toast?.('No se pudo procesar la imagen del ícono.', 'error');
      }
    },

    async processCroppedCustomTabIconGif(dataUrl, cssTransform) {
      this.customTabForm.customIconUrl = dataUrl;
      this.customTabForm.customIconTransform = cssTransform || '';
      this.customTabForm.customIconIsGif = true;
      window.Alpine?.store('app')?.toast?.('Ícono GIF personalizado configurado.', 'success');
    },

    reCropCustomTabIcon() {
      const dataUrl = this.customTabForm?.customIconUrl;
      if (!dataUrl) return;
      const isGif = this.customTabForm.customIconIsGif || dataUrl.startsWith('data:image/gif');
      fetch(dataUrl)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], isGif ? 'tab-icon.gif' : 'tab-icon.png', { type: isGif ? 'image/gif' : 'image/png' });
          window.Alpine?.store('app')?.openCropper?.(file, 'custom_tab_icon', this.customTabEditingId || 'new');
        })
        .catch(() => {
          window.Alpine?.store('app')?.toast?.('No se pudo re-encuadrar el ícono.', 'error');
        });
    },

    clearCustomTabIcon() {
      this.customTabForm.customIconUrl = '';
      this.customTabForm.customIconTransform = '';
      this.customTabForm.customIconIsGif = false;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },

    closeCustomTabModal() {
      this.customTabModalOpen = false;
      this.customTabEditingId = null;
    },

    saveCustomTabModal() {
      if (!this.active) return;
      if (!Array.isArray(this.active.customTabs)) {
        this.active.customTabs = [];
      }

      const form = this.customTabForm;
      const label = (form.label || '').trim() || 'Nueva Sección';
      const icon = form.icon || 'layers';
      const customIconUrl = typeof form.customIconUrl === 'string' ? form.customIconUrl.trim() : '';
      const customIconTransform = customIconUrl ? (form.customIconTransform || '') : '';
      const customIconIsGif = customIconUrl ? Boolean(form.customIconIsGif) : false;
      const description = (form.description || '').trim();
      const accentColor = typeof form.accentColor === 'string' ? form.accentColor.trim() : '';

      const appStore = window.Alpine?.store('app');

      if (this.customTabEditingId) {
        // Editar existente
        const target = this.active.customTabs.find(t => t.id === this.customTabEditingId);
        if (target) {
          target.label = label;
          target.icon = icon;
          target.customIconUrl = customIconUrl;
          target.customIconTransform = customIconTransform;
          target.customIconIsGif = customIconIsGif;
          target.description = description;
          target.accentColor = accentColor;
          this.scheduleAutoSave();
          if (appStore) {
            appStore.tabsVersion++;
            appStore.toast(`Sección "${label}" actualizada.`, 'success');
          }
        }
      } else {
        // Crear nueva sección
        const newId = `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const effectiveColor = accentColor || '#C8AA6E';
        let initialBlocks = [];

        // Plantilla inicial real y compatible con el motor modular de bloques (fields[])
        if (form.template === 'cards') {
          initialBlocks.push({
            id: `blk_${crypto.randomUUID().slice(0, 8)}`,
            title: 'Entrada Principal',
            icon: icon,
            accentColor: effectiveColor,
            isCollapsed: false,
            fields: [
              {
                id: `fld_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Título o Nombre',
                icon: 'tag',
                type: 'input',
                width: 'half',
                placeholder: 'Ej: Hechizo, reliquia, compañero...',
                color: effectiveColor,
                value: ''
              },
              {
                id: `fld_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Categoría / Estado',
                icon: 'tags',
                type: 'badge_select',
                width: 'half',
                placeholder: 'Activa, Pasiva, Especial',
                optionsText: 'Activa, Pasiva, Especial',
                color: effectiveColor,
                value: 'Activa'
              },
              {
                id: `fld_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Descripción y Efectos',
                icon: 'scroll-text',
                type: 'textarea',
                width: 'full',
                placeholder: 'Detalles, funcionamiento, historia o condiciones de uso...',
                color: effectiveColor,
                value: ''
              }
            ]
          });
        } else if (form.template === 'attributes') {
          initialBlocks.push({
            id: `blk_${crypto.randomUUID().slice(0, 8)}`,
            title: 'Atributos y Recursos',
            icon: 'gauge',
            accentColor: effectiveColor,
            isCollapsed: false,
            fields: [
              {
                id: `fld_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Recurso Principal',
                icon: 'heart',
                type: 'stat',
                width: 'third',
                current: 10,
                max: 20,
                unit: 'pts',
                color: '#10b981',
                placeholder: '',
                value: ''
              },
              {
                id: `fld_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Energía / Cargas',
                icon: 'zap',
                type: 'stat',
                width: 'third',
                current: 5,
                max: 10,
                unit: 'pts',
                color: '#a855f7',
                placeholder: '',
                value: ''
              },
              {
                id: `fld_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Progreso / Maestría',
                icon: 'shield',
                type: 'stat',
                width: 'third',
                current: 50,
                max: 100,
                unit: '%',
                color: effectiveColor,
                placeholder: '',
                value: ''
              }
            ]
          });
        } else if (form.template === 'mind') {
          initialBlocks.push({
            id: `blk_${crypto.randomUUID().slice(0, 8)}`,
            title: 'Perfil Psicológico y Arquetipo',
            icon: 'brain',
            accentColor: '#eab308',
            isCollapsed: false,
            fields: [
              {
                id: `fld_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Resumen de Personalidad y Temperamento',
                icon: 'smile',
                type: 'textarea',
                width: 'full',
                placeholder: 'Cómo se comporta en el día a día, trato con desconocidos, temperamento y presencia social...',
                color: '#eab308',
                value: ''
              },
              {
                id: `fld_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Virtudes / Rasgos Positivos',
                icon: 'check-circle',
                type: 'textarea',
                width: 'half',
                placeholder: 'Ej: Leal, perseverante, empático, disciplinado...',
                color: '#10b981',
                value: ''
              },
              {
                id: `fld_${crypto.randomUUID().slice(0, 8)}`,
                label: 'Defectos / Rasgos Negativos',
                icon: 'alert-circle',
                type: 'textarea',
                width: 'half',
                placeholder: 'Debilidades de carácter o errores frecuentes...',
                color: '#f43f5e',
                value: ''
              }
            ]
          });
        }

        const newTab = {
          id: newId,
          label,
          icon,
          customIconUrl,
          customIconTransform,
          customIconIsGif,
          description,
          accentColor,
          blocks: initialBlocks
        };

        this.active.customTabs.push(newTab);

        if (!Array.isArray(this.active.activeTabs)) {
          this.active.activeTabs = [];
        }
        if (!this.active.activeTabs.includes(newId)) {
          this.active.activeTabs.push(newId);
        }

        if (appStore) {
          if (!Array.isArray(appStore.activeTabs)) {
            appStore.activeTabs = [];
          }
          if (!appStore.activeTabs.includes(newId)) {
            appStore.activeTabs.push(newId);
          }
          appStore.tabsVersion++;
          appStore.setTab(newId);
          appStore.toast(`¡Sección "${label}" creada con éxito!`, 'success');
        }

        this.scheduleAutoSave();
      }

      this.closeCustomTabModal();
    },

    deleteCustomTab(tabId) {
      if (!this.active || !Array.isArray(this.active.customTabs)) return;
      const idx = this.active.customTabs.findIndex(t => t.id === tabId);
      if (idx === -1) return;

      const tabLabel = this.active.customTabs[idx].label || 'Sección';

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(`Eliminar sección "${tabLabel}"`);
      }

      this.active.customTabs.splice(idx, 1);

      if (Array.isArray(this.active.activeTabs)) {
        this.active.activeTabs = this.active.activeTabs.filter(id => id !== tabId);
      }

      const appStore = window.Alpine?.store('app');
      if (appStore) {
        if (Array.isArray(appStore.activeTabs)) {
          appStore.activeTabs = appStore.activeTabs.filter(id => id !== tabId);
        }
        appStore.tabsVersion++;
        if (appStore.currentTab === tabId) {
          appStore.setTab(appStore.activeTabs[0] || 'basics');
        }
        appStore.toast(`Sección "${tabLabel}" eliminada.`, 'info', {
          label: 'DESHACER (Ctrl+Z)',
          onClick: () => this.undo(),
          duration: 6000
        });
      }

      this.scheduleAutoSave();
    },

    getCustomTab(tabId) {
      if (!this.active || !Array.isArray(this.active.customTabs)) return null;
      return this.active.customTabs.find(t => t.id === tabId) || null;
    },

    // ── ESTUDIO DE SECCIÓN ESTILO TALLY (PÁGINA CONTINUA A PANTALLA COMPLETA) ──
    studioOpen: false,
    studioTabId: null,

    getStudioCatalog(query = '', includeRpg = false) {
      return filterStudioBlocks(query, includeRpg);
    },

    getStudioCoreBlocks() {
      return CORE_STUDIO_BLOCKS;
    },

    getStudioFieldBlocks() {
      return FIELD_STUDIO_BLOCKS;
    },

    getStudioLayoutBlocks() {
      return LAYOUT_STUDIO_BLOCKS;
    },

    getStudioMediaBlocks() {
      return MEDIA_STUDIO_BLOCKS;
    },

    getStudioRpgBlocks() {
      return RPG_STUDIO_BLOCKS;
    },

    getStudioAllBlocks() {
      return STUDIO_BLOCK_CATALOG;
    },

    sanitizeStudioUrl(raw) {
      return sanitizeExternalUrl(raw);
    },

    getStudioVideoEmbed(raw) {
      return parseVideoEmbedUrl(raw);
    },

    getStudioAudioEmbed(raw) {
      return parseAudioEmbedInfo(raw);
    },

    getStudioWidthOptions() {
      return STUDIO_WIDTH_OPTIONS;
    },

    getStudioWidthLabel(width) {
      return getStudioWidthOption(width).label;
    },

    ratioToStudioWidth(ratio) {
      return ratioToStudioWidth(ratio);
    },

    getStudioImageAspects() {
      return STUDIO_IMAGE_ASPECTS;
    },

    getStudioImageAspectClass(ratio) {
      return getStudioImageAspectClass(ratio);
    },

    setStudioImageAspect(field, ratio) {
      if (!field) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar proporción de imagen');
      }
      field.aspectRatio = ratio || '16/9';
      this.scheduleAutoSave();
    },

    getStudioLinkPreview(field) {
      if (!field) return parseLinkPreview('');
      return parseLinkPreview(field.value || '', field.linkMeta || null);
    },

    async enrichStudioLinkMeta(field) {
      if (!field || typeof fetch === 'undefined') return;
      const url = sanitizeExternalUrl(field.value || '');
      if (!url) {
        field.linkMeta = null;
        return;
      }
      if (field.linkMeta && field.linkMeta.url === url && field.linkMeta.title) return;
      if (field._enrichingUrl === url) return;
      field._enrichingUrl = url;
      try {
        const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!data || data.error) return;
        if (sanitizeExternalUrl(field.value || '') !== url) return;
        const meta = {
          url,
          title: typeof data.title === 'string' ? data.title.trim() : '',
          author: typeof data.author_name === 'string' ? data.author_name.trim() : '',
          thumbnail: typeof data.thumbnail_url === 'string' ? sanitizeExternalUrl(data.thumbnail_url) : '',
          provider: typeof data.provider_name === 'string' ? data.provider_name.trim() : '',
        };
        if (meta.title || meta.thumbnail || meta.author) {
          field.linkMeta = meta;
          if (!field.linkTitle && meta.title) {
            field.linkTitle = meta.title;
          }
          this.scheduleAutoSave();
        }
      } catch {
        // Silencioso si está offline o el dominio no soporta oEmbed
      } finally {
        if (field._enrichingUrl === url) delete field._enrichingUrl;
      }
    },

    bindStudioBentoItem(itemEl, innerEl) {
      if (!itemEl || !innerEl || typeof window === 'undefined') return;
      if (itemEl._bentoRo) {
        try { itemEl._bentoRo.disconnect(); } catch {}
        itemEl._bentoRo = null;
      }
      const update = () => {
        if (!itemEl.isConnected || !innerEl.isConnected) {
          if (itemEl._bentoRo) {
            try { itemEl._bentoRo.disconnect(); } catch {}
            itemEl._bentoRo = null;
          }
          return;
        }
        const h = innerEl.getBoundingClientRect().height || innerEl.offsetHeight || 0;
        if (h > 0) {
          const span = Math.max(1, Math.ceil(h / 8));
          itemEl.style.setProperty('--bento-row-span', String(span));
        }
      };
      update();
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => update());
        ro.observe(innerEl);
        itemEl._bentoRo = ro;
      }
    },

    formatStudioRichText(raw) {
      return formatRichText(raw || '');
    },

    ensureStudioPageRoot(tab) {
      if (!tab) return null;
      if (!Array.isArray(tab.blocks)) tab.blocks = [];

      // Si ya es una página continua moderna (1 bloque con fields[]), devolverlo directo
      if (tab.blocks.length === 1 && Array.isArray(tab.blocks[0]?.fields)) {
        tab.blocks[0].isPageRoot = true;
        return tab.blocks[0];
      }

      // Si está vacía, crear la raíz de página continua
      if (tab.blocks.length === 0) {
        const root = {
          id: `blk_page_${crypto.randomUUID().slice(0, 8)}`,
          title: tab.label || 'Página',
          icon: tab.icon || 'layers',
          accentColor: tab.accentColor || '',
          isCollapsed: false,
          isPageRoot: true,
          fields: [],
        };
        tab.blocks.push(root);
        return root;
      }

      // Consolidar bloques múltiples o legados en una sola página continua sin perder ningún dato
      const mergedFields = [];
      for (const blk of tab.blocks) {
        if (!blk) continue;
        const blkTitle = (blk.title || '').trim();
        if (blkTitle && tab.blocks.length > 1) {
          mergedFields.push({
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            type: 'heading',
            label: blkTitle,
            icon: 'heading',
            width: 'full',
            placeholder: 'Título del bloque...',
            color: blk.accentColor || tab.accentColor || '',
            value: '',
          });
        }
        if (Array.isArray(blk.fields)) {
          blk.fields.filter(Boolean).forEach((f) => mergedFields.push(f));
        } else if (blk.type === 'text') {
          mergedFields.push({
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            type: 'textarea',
            label: blkTitle || 'Notas',
            icon: 'file-text',
            width: 'full',
            placeholder: 'Escribe aquí...',
            color: blk.accentColor || tab.accentColor || '',
            value: blk.content || '',
          });
        } else if (blk.type === 'attributes' && Array.isArray(blk.items)) {
          blk.items.filter(Boolean).forEach((it) => {
            mergedFields.push({
              id: it.id || `fld_${crypto.randomUUID().slice(0, 8)}`,
              type: 'stat',
              label: it.label || 'Recurso',
              icon: 'gauge',
              width: 'third',
              current: it.current ?? 0,
              max: it.max ?? 100,
              unit: it.unit || 'pts',
              color: it.color || tab.accentColor || '',
              value: '',
            });
          });
        } else if (blk.type === 'cards' && Array.isArray(blk.items)) {
          blk.items.filter(Boolean).forEach((card) => {
            mergedFields.push({
              id: card.id || `fld_${crypto.randomUUID().slice(0, 8)}`,
              type: 'textarea',
              label: card.title || 'Entrada',
              icon: 'file-text',
              width: 'half',
              placeholder: 'Descripción...',
              color: card.tagColor || tab.accentColor || '',
              value: card.description || '',
            });
          });
        }
      }

      const unifiedRoot = {
        id: tab.blocks[0]?.id || `blk_page_${crypto.randomUUID().slice(0, 8)}`,
        title: tab.label || 'Página',
        icon: tab.icon || 'layers',
        accentColor: tab.accentColor || '',
        isCollapsed: false,
        isPageRoot: true,
        fields: mergedFields,
      };
      tab.blocks = [unifiedRoot];
      return unifiedRoot;
    },

    openSectionStudio(tabId) {
      const tab = this.getCustomTab(tabId);
      if (!tab) {
        window.Alpine?.store('app')?.toast?.('No se encontró la sección activa.', 'warning');
        return;
      }
      this.ensureStudioPageRoot(tab);
      this.studioTabId = tabId;
      this.studioOpen = true;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },

    closeSectionStudio() {
      if (!this.studioOpen) return;
      this.studioOpen = false;
      this.scheduleAutoSave();
      const appStore = window.Alpine?.store('app');
      if (appStore) appStore.tabsVersion++;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    getStudioTab() {
      if (!this.studioTabId) return null;
      return this.getCustomTab(this.studioTabId);
    },

    getStudioFields() {
      const tab = this.getStudioTab();
      if (!tab) return [];
      const root = this.ensureStudioPageRoot(tab);
      return Array.isArray(root?.fields) ? root.fields : [];
    },

    getStudioFieldCols(field) {
      if (!field) return 12;
      if (['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix'].includes(field.type)) {
        return 12;
      }
      return getStudioWidthOption(field.width).cols;
    },

    isStudioCatalogBlockFullWidth(blockId) {
      const def =
        STUDIO_BLOCK_CATALOG.find((b) => b.id === blockId) ||
        STUDIO_BLOCK_CATALOG.find((b) => b.type === blockId);
      if (!def) return true;
      return !def.supportsWidth || def.defaultWidth === 'full';
    },

    _startsBalancedRow(fields, startIdx) {
      if (!Array.isArray(fields) || startIdx < 0 || startIdx >= fields.length) return false;
      let sum = 0;
      let count = 0;
      for (let i = startIdx; i < fields.length; i++) {
        const f = fields[i];
        if (!f) break;
        const cols = this.getStudioFieldCols(f);
        if (cols >= 12) return false;
        sum += cols;
        count += 1;
        if (sum === 12) return count >= 2;
        if (sum > 12 || f.breakAfter) return false;
      }
      return false;
    },

    _applySmartRowBreak(fields, placedIdx) {
      if (!Array.isArray(fields) || placedIdx < 0 || placedIdx >= fields.length) return;
      const placed = fields[placedIdx];
      if (!placed) return;
      const placedCols = this.getStudioFieldCols(placed);
      if (placedCols >= 12) {
        placed.breakAfter = false;
        return;
      }

      const prev = placedIdx > 0 ? fields[placedIdx - 1] : null;
      const prevCols = prev ? this.getStudioFieldCols(prev) : 12;

      // Si el bloque anterior era una fila parcial aislada y ambos caben juntos, emparejarlos limpiamente
      if (prev && prevCols < 12 && prev.breakAfter && prevCols + placedCols <= 12) {
        prev.breakAfter = false;
      }

      const startsFreshRow = placedIdx === 0 || prevCols >= 12 || Boolean(prev?.breakAfter);
      if (startsFreshRow && this._startsBalancedRow(fields, placedIdx + 1)) {
        placed.breakAfter = true;
      } else if (placed.breakAfter && !this._startsBalancedRow(fields, placedIdx + 1)) {
        placed.breakAfter = false;
      }
    },

    pushStudioUndoSnapshot(label = 'Editar sección') {
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(label);
      }
    },

    insertStudioField(type = 'textarea', afterIndex = null) {
      const tab = this.getStudioTab();
      if (!tab) return null;
      const root = this.ensureStudioPageRoot(tab);
      if (!root) return null;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir bloque');
      }

      const field = createStudioField(type, tab.accentColor || '');
      let insertedIdx = root.fields.length;
      if (afterIndex === -1) {
        root.fields.splice(0, 0, field);
        insertedIdx = 0;
      } else if (afterIndex !== null && afterIndex >= 0 && afterIndex < root.fields.length) {
        root.fields.splice(afterIndex + 1, 0, field);
        insertedIdx = afterIndex + 1;
      } else {
        root.fields.push(field);
        insertedIdx = root.fields.length - 1;
      }
      this._applySmartRowBreak(root.fields, insertedIdx);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },

    insertStudioFreeText(text = '', afterIndex = null) {
      const tab = this.getStudioTab();
      if (!tab) return null;
      const root = this.ensureStudioPageRoot(tab);
      if (!root) return null;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir texto libre');
      }

      const field = createStudioField('text_block', tab.accentColor || '');
      field.value = String(text ?? '');
      if (afterIndex === -1) {
        root.fields.splice(0, 0, field);
      } else if (afterIndex !== null && afterIndex >= 0 && afterIndex < root.fields.length) {
        root.fields.splice(afterIndex + 1, 0, field);
      } else {
        root.fields.push(field);
      }
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },

    replaceStudioField(index, blockId = 'textarea') {
      const tab = this.getStudioTab();
      if (!tab) return null;
      const root = this.ensureStudioPageRoot(tab);
      if (!root || index < 0 || index >= root.fields.length) return this.insertStudioField(blockId, null);

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar tipo de bloque');
      }

      const field = createStudioField(blockId, tab.accentColor || '');
      root.fields.splice(index, 1, field);
      this._applySmartRowBreak(root.fields, index);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },

    removeStudioFieldSilent(index) {
      const fields = this.getStudioFields();
      if (index < 0 || index >= fields.length) return;
      fields.splice(index, 1);
      this.scheduleAutoSave();
    },

    moveStudioFieldRelative(fromIndex, targetIndex, position = 'after') {
      const fields = this.getStudioFields();
      if (fromIndex < 0 || fromIndex >= fields.length) return;
      if (targetIndex < 0 || targetIndex >= fields.length) return;

      const rawInsertIdx = position === 'before' ? targetIndex : targetIndex + 1;
      const destIdx = rawInsertIdx > fromIndex ? rawInsertIdx - 1 : rawInsertIdx;
      if (destIdx === fromIndex) return;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Mover bloque');
      }

      const [moved] = fields.splice(fromIndex, 1);
      moved.breakAfter = false;
      fields.splice(destIdx, 0, moved);
      this._applySmartRowBreak(fields, destIdx);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    duplicateStudioField(index) {
      const fields = this.getStudioFields();
      if (index < 0 || index >= fields.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Duplicar bloque');
      }
      const clone = JSON.parse(JSON.stringify(fields[index]));
      clone.id = `fld_${crypto.randomUUID().slice(0, 8)}`;
      clone.breakAfter = false;
      if (clone.label) clone.label = `${clone.label} (copia)`;
      if (Array.isArray(clone.items)) {
        clone.items = clone.items.map((it) => ({ ...it, id: `chk_${crypto.randomUUID().slice(0, 6)}` }));
      }
      if (clone.type === 'dropdown' && Array.isArray(clone.options)) {
        clone.options = clone.options.map((opt) =>
          typeof opt === 'string'
            ? { id: `opt_${crypto.randomUUID().slice(0, 6)}`, label: opt, description: '' }
            : { ...opt, id: `opt_${crypto.randomUUID().slice(0, 6)}` }
        );
      }
      fields.splice(index + 1, 0, clone);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },

    removeStudioField(index) {
      const fields = this.getStudioFields();
      if (index < 0 || index >= fields.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar bloque');
      }
      fields.splice(index, 1);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast?.('Bloque eliminado.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 5000,
      });
    },

    moveStudioField(fromIndex, toIndex) {
      const fields = this.getStudioFields();
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      if (fromIndex >= fields.length || toIndex >= fields.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Mover bloque');
      }
      const [moved] = fields.splice(fromIndex, 1);
      fields.splice(toIndex, 0, moved);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },

    setStudioFieldWidth(index, width, skipUndo = false) {
      const fields = this.getStudioFields();
      if (!fields[index]) return;
      if (!skipUndo && typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar proporción del bloque');
      }
      fields[index].width = width;
      if (width === 'full') fields[index].breakAfter = false;
      this.scheduleAutoSave();
    },

    toggleStudioFieldBreakAfter(index) {
      const fields = this.getStudioFields();
      if (!fields[index]) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar salto de fila');
      }
      fields[index].breakAfter = !fields[index].breakAfter;
      this.scheduleAutoSave();
    },

    // ── REWORK DE ETIQUETAS / SELECTOR (badge_select) ────────────────
    getFieldTagOptions(field) {
      if (!field) return [];
      if (Array.isArray(field.options) && field.options.length > 0) {
        return field.options
          .map((o) => (typeof o === 'string' ? o.trim() : String(o?.label || '').trim()))
          .filter(Boolean);
      }
      if (typeof field.optionsText === 'string' && field.optionsText.trim()) {
        return field.optionsText.split(',').map((s) => s.trim()).filter(Boolean);
      }
      return ['Opción 1', 'Opción 2'];
    },

    // ── DESPLEGABLE AVANZADO ESTILO POWER SCALING (dropdown) ─────────
    _syncDropdownOptionsText(field) {
      if (!field || !Array.isArray(field.options)) return;
      field.optionsText = field.options
        .map((o) => (typeof o === 'string' ? o.trim() : String(o?.label || '').trim()))
        .filter(Boolean)
        .join(', ');
    },

    _ensureDropdownRichOptions(field) {
      if (!field) return [];
      if (Array.isArray(field.options)) {
        let needsConvert = false;
        for (let i = 0; i < field.options.length; i++) {
          const item = field.options[i];
          if (!item || typeof item !== 'object' || !item.id || typeof item.label !== 'string' || typeof item.description !== 'string') {
            needsConvert = true;
            break;
          }
        }
        if (needsConvert) {
          field.options = field.options
            .filter((o) => o !== null && o !== undefined)
            .map((o) =>
              typeof o === 'string'
                ? { id: `opt_${crypto.randomUUID().slice(0, 6)}`, label: o, description: '' }
                : {
                    id: o.id || `opt_${crypto.randomUUID().slice(0, 6)}`,
                    label: String(o.label ?? ''),
                    description: String(o.description ?? ''),
                  }
            );
          this._syncDropdownOptionsText(field);
        }
        return field.options;
      }

      if (typeof field.optionsText === 'string' && field.optionsText.trim()) {
        field.options = field.optionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((label) => ({
            id: `opt_${crypto.randomUUID().slice(0, 6)}`,
            label,
            description: '',
          }));
      } else {
        field.options = [
          { id: `opt_${crypto.randomUUID().slice(0, 6)}`, label: 'Opción A', description: '' },
          { id: `opt_${crypto.randomUUID().slice(0, 6)}`, label: 'Opción B', description: '' },
        ];
      }
      this._syncDropdownOptionsText(field);
      return field.options;
    },

    getDropdownOptions(field) {
      if (!field) return [];
      if (Array.isArray(field.options)) {
        return field.options
          .filter((o) => o !== null && o !== undefined)
          .map((o, idx) =>
            typeof o === 'string'
              ? { id: `opt_str_${idx}`, label: o, description: '' }
              : {
                  id: o.id || `opt_obj_${idx}`,
                  label: String(o.label ?? ''),
                  description: String(o.description ?? ''),
                }
          );
      }
      if (typeof field.optionsText === 'string' && field.optionsText.trim()) {
        return field.optionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((label, idx) => ({ id: `opt_txt_${idx}`, label, description: '' }));
      }
      return [
        { id: 'opt_def_0', label: 'Opción A', description: '' },
        { id: 'opt_def_1', label: 'Opción B', description: '' },
      ];
    },

    filterDropdownOptions(field, query = '') {
      const opts = this.getDropdownOptions(field).filter((o) => o.label.trim().length > 0);
      const q = String(query || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (!q) return opts;
      return opts.filter((o) => {
        const hay = `${o.label} ${o.description}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return hay.includes(q);
      });
    },

    getSelectedDropdownOption(field) {
      if (!field) return null;
      const val = String(field.value || '').trim();
      if (!val) return null;
      return this.getDropdownOptions(field).find((o) => o.label.trim() === val) || null;
    },

    getSelectedDropdownDescription(field) {
      const found = this.getSelectedDropdownOption(field);
      return found?.description ? String(found.description).trim() : '';
    },

    selectDropdownOption(field, label) {
      if (!field) return;
      field.value = String(label || '');
      this.scheduleAutoSave();
    },

    addDropdownOption(field, rawLabel, rawDesc = '') {
      if (!field) return false;
      const label = String(rawLabel || '').trim();
      const description = String(rawDesc || '').trim();
      if (!label) return false;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir opción al desplegable');
      }
      const list = this._ensureDropdownRichOptions(field);
      const existing = list.find((o) => o.label.trim().toLowerCase() === label.toLowerCase());
      if (existing) {
        if (description) existing.description = description;
      } else {
        list.push({
          id: `opt_${crypto.randomUUID().slice(0, 6)}`,
          label,
          description,
        });
      }
      this._syncDropdownOptionsText(field);
      this.scheduleAutoSave();
      return true;
    },

    updateDropdownOption(field, index, prop, value) {
      if (!field) return;
      const list = this._ensureDropdownRichOptions(field);
      if (index < 0 || index >= list.length) return;
      const target = list[index];
      const nextVal = String(value ?? '');
      if (prop === 'label') {
        const prevLabel = target.label;
        target.label = nextVal;
        if (field.value === prevLabel) {
          field.value = nextVal;
        }
        this._syncDropdownOptionsText(field);
      } else if (prop === 'description') {
        target.description = nextVal;
      }
      this.scheduleAutoSave();
    },

    moveDropdownOption(field, fromIdx, toIdx) {
      if (!field) return;
      const list = this._ensureDropdownRichOptions(field);
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Reordenar opciones del desplegable');
      }
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      this._syncDropdownOptionsText(field);
      this.scheduleAutoSave();
    },

    removeDropdownOption(field, index) {
      if (!field) return;
      const list = this._ensureDropdownRichOptions(field);
      if (index < 0 || index >= list.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar opción del desplegable');
      }
      const [removed] = list.splice(index, 1);
      if (removed && field.value === removed.label) {
        field.value = '';
      }
      this._syncDropdownOptionsText(field);
      this.scheduleAutoSave();
    },

    toggleDropdownCustomNote(field) {
      if (!field) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar nota libre del desplegable');
      }
      field.allowCustomNote = !field.allowCustomNote;
      if (field.allowCustomNote && typeof field.customNote !== 'string') {
        field.customNote = '';
      }
      this.scheduleAutoSave();
    },

    getFieldSelectedTags(field) {
      if (!field) return [];
      if (field.multiSelect) {
        if (Array.isArray(field.selectedValues)) return field.selectedValues;
        if (typeof field.value === 'string' && field.value.trim()) {
          return field.value.split(',').map((s) => s.trim()).filter(Boolean);
        }
        return [];
      }
      return field.value ? [String(field.value)] : [];
    },

    isFieldTagSelected(field, option) {
      return this.getFieldSelectedTags(field).includes(option);
    },

    toggleFieldTagSelection(field, option) {
      if (!field || !option) return;
      if (field.multiSelect) {
        const current = [...this.getFieldSelectedTags(field)];
        const idx = current.indexOf(option);
        if (idx >= 0) current.splice(idx, 1);
        else current.push(option);
        field.selectedValues = current;
        field.value = current.join(', ');
      } else {
        const next = field.value === option ? '' : option;
        field.value = next;
        field.selectedValues = next ? [next] : [];
      }
      this.scheduleAutoSave();
    },

    addFieldTagOption(field, rawOption) {
      if (!field) return false;
      const clean = String(rawOption || '').trim();
      if (!clean) return false;
      const existing = this.getFieldTagOptions(field);
      if (!existing.includes(clean)) {
        const updated = [...existing, clean];
        field.options = updated;
        field.optionsText = updated.join(', ');
      }
      if (field.multiSelect) {
        const sel = this.getFieldSelectedTags(field);
        if (!sel.includes(clean)) {
          field.selectedValues = [...sel, clean];
          field.value = field.selectedValues.join(', ');
        }
      } else if (!field.value) {
        field.value = clean;
        field.selectedValues = [clean];
      }
      this.scheduleAutoSave();
      return true;
    },

    removeFieldTagOption(field, option) {
      if (!field) return;
      const updated = this.getFieldTagOptions(field).filter((o) => o !== option);
      field.options = updated;
      field.optionsText = updated.join(', ');
      if (field.multiSelect) {
        field.selectedValues = this.getFieldSelectedTags(field).filter((v) => v !== option);
        field.value = field.selectedValues.join(', ');
      } else if (field.value === option) {
        field.value = '';
        field.selectedValues = [];
      }
      this.scheduleAutoSave();
    },

    toggleFieldMultiSelect(field) {
      if (!field) return;
      field.multiSelect = !field.multiSelect;
      if (field.multiSelect) {
        field.selectedValues = field.value ? String(field.value).split(',').map((s) => s.trim()).filter(Boolean) : [];
      } else {
        const first = this.getFieldSelectedTags(field)[0] || '';
        field.value = first;
        field.selectedValues = first ? [first] : [];
      }
      this.scheduleAutoSave();
    },

    // ── NUEVO BLOQUE: LISTA / CHECKLIST ──────────────────────────────
    syncChecklistSummary(field) {
      if (!field) return;
      const items = Array.isArray(field.items) ? field.items : [];
      field.value = items
        .filter((it) => it && String(it.text || '').trim())
        .map((it) => `${it.done ? '[x]' : '[ ]'} ${String(it.text).trim()}`)
        .join('\n');
    },

    addChecklistItem(field, text = '') {
      if (!field) return null;
      if (!Array.isArray(field.items)) field.items = [];
      const item = {
        id: `chk_${crypto.randomUUID().slice(0, 6)}`,
        text: String(text || ''),
        done: false,
      };
      field.items.push(item);
      this.syncChecklistSummary(field);
      this.scheduleAutoSave();
      return item.id;
    },

    toggleChecklistItem(field, itemId) {
      if (!field || !Array.isArray(field.items)) return;
      const target = field.items.find((it) => it && it.id === itemId);
      if (!target) return;
      target.done = !target.done;
      this.syncChecklistSummary(field);
      this.scheduleAutoSave();
    },

    removeChecklistItem(field, itemId) {
      if (!field || !Array.isArray(field.items)) return;
      field.items = field.items.filter((it) => it && it.id !== itemId);
      this.syncChecklistSummary(field);
      this.scheduleAutoSave();
    },

    // ── BLOQUE RANKING / PRIORIDADES ─────────────────────────────────
    syncRankingSummary(field) {
      if (!field) return;
      const items = Array.isArray(field.items) ? field.items : [];
      field.value = items
        .filter((it) => it && String(it.text || '').trim())
        .map((it, idx) => `${idx + 1}. ${String(it.text).trim()}`)
        .join('\n');
    },

    addRankingItem(field, text = '') {
      if (!field) return;
      if (!Array.isArray(field.items)) field.items = [];
      field.items.push({ id: `rnk_${crypto.randomUUID().slice(0, 6)}`, text: String(text || '') });
      this.syncRankingSummary(field);
      this.scheduleAutoSave();
    },

    moveRankingItem(field, fromIdx, toIdx) {
      if (!field || !Array.isArray(field.items)) return;
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= field.items.length || toIdx >= field.items.length) return;
      const [moved] = field.items.splice(fromIdx, 1);
      field.items.splice(toIdx, 0, moved);
      this.syncRankingSummary(field);
      this.scheduleAutoSave();
    },

    removeRankingItem(field, itemId) {
      if (!field || !Array.isArray(field.items)) return;
      field.items = field.items.filter((it) => it && it.id !== itemId);
      this.syncRankingSummary(field);
      this.scheduleAutoSave();
    },

    // ── BLOQUE TABLA / MATRIZ ────────────────────────────────────────
    syncMatrixSummary(field) {
      if (!field) return;
      const rows = Array.isArray(field.rows) ? field.rows : [];
      const cols = Array.isArray(field.columns) ? field.columns : [];
      field.value = rows
        .map((r) => {
          const vals = (r.cells || []).map((c, idx) => (String(c || '').trim() ? `${cols[idx] || ''}: ${String(c).trim()}` : '')).filter(Boolean);
          return vals.length ? `${r.label || 'Fila'} (${vals.join(', ')})` : '';
        })
        .filter(Boolean)
        .join(' · ');
    },

    addMatrixRow(field) {
      if (!field) return;
      if (!Array.isArray(field.columns) || field.columns.length === 0) field.columns = ['Columna 1', 'Columna 2'];
      if (!Array.isArray(field.rows)) field.rows = [];
      field.rows.push({
        id: `row_${crypto.randomUUID().slice(0, 6)}`,
        label: `Fila ${field.rows.length + 1}`,
        cells: field.columns.map(() => ''),
      });
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },

    removeMatrixRow(field, rowIdx) {
      if (!field || !Array.isArray(field.rows) || field.rows.length <= 1) return;
      field.rows.splice(rowIdx, 1);
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },

    addMatrixCol(field) {
      if (!field) return;
      if (!Array.isArray(field.columns)) field.columns = [];
      if (field.columns.length >= 6) return;
      field.columns.push(`Col ${field.columns.length + 1}`);
      (field.rows || []).forEach((r) => {
        if (!Array.isArray(r.cells)) r.cells = [];
        r.cells.push('');
      });
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },

    removeMatrixCol(field, colIdx) {
      if (!field || !Array.isArray(field.columns) || field.columns.length <= 1) return;
      field.columns.splice(colIdx, 1);
      (field.rows || []).forEach((r) => {
        if (Array.isArray(r.cells)) r.cells.splice(colIdx, 1);
      });
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },

    // ── BLOQUE NÚMERO / ESCALA ───────────────────────────────────────
    stepNumberField(field, delta) {
      if (!field) return;
      const cur = Number(field.value) || 0;
      const step = Number(field.step) || 1;
      field.value = cur + delta * step;
      this.scheduleAutoSave();
    },

    getScaleSteps(field) {
      const min = Number.isFinite(Number(field?.min)) ? Number(field.min) : 1;
      const max = Number.isFinite(Number(field?.max)) ? Number(field.max) : 5;
      const safeMax = Math.min(min + 10, Math.max(min + 1, max));
      const out = [];
      for (let i = min; i <= safeMax; i++) out.push(i);
      return out;
    },

    // ── CAJA DE HERRAMIENTAS: DISEÑADOR DE SUB-SECCIÓN / BLOQUE ─────
    blockBuilderModalOpen: false,
    blockBuilderTabId: null,
    blockBuilderBlockIndex: null,
    blockBuilderForm: {
      title: '',
      icon: 'layers',
      accentColor: '#eab308',
      fields: []
    },

    openBlockBuilder(tabId, _blockIndex = null) {
      // Redirige al nuevo Estudio de Sección estilo Tally a pantalla completa
      this.openSectionStudio(tabId);
    },

    _openLegacyBlockBuilder(tabId, blockIndex = null) {
      const tab = this.getCustomTab(tabId);
      if (!tab) {
        window.Alpine?.store('app')?.toast?.('No se encontró la sección activa.', 'warning');
        return;
      }

      this.blockBuilderTabId = tabId;
      this.blockBuilderBlockIndex = blockIndex;

      if (blockIndex !== null && Array.isArray(tab.blocks) && tab.blocks[blockIndex]) {
        // Modo Edición de un bloque existente
        const existing = tab.blocks[blockIndex];
        let loadedFields = [];

        if (Array.isArray(existing.fields)) {
          // Copia profunda y sanitización de campos existentes
          loadedFields = existing.fields.filter(Boolean).map(f => ({
            id: f.id || `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: f.label || 'Campo',
            icon: f.icon || (f.type === 'stat' ? 'gauge' : f.type === 'input' ? 'tag' : f.type === 'image' ? 'image' : f.type === 'badge_select' ? 'tags' : f.type === 'time_cost' ? 'clock' : f.type === 'rarity' ? 'gem' : f.type === 'divider' ? 'minus' : f.type === 'spacer' ? 'space' : 'file-text'),
            type: f.type || 'textarea',
            width: f.width || 'full',
            placeholder: f.placeholder || '',
            color: f.color || existing.accentColor || tab.accentColor || '#eab308',
            value: f.value !== undefined ? f.value : (f.type === 'rarity' ? 'raro' : f.type === 'badge_select' ? 'Activa' : ''),
            current: f.current !== undefined ? f.current : 0,
            max: f.max !== undefined ? f.max : 100,
            unit: f.unit || 'pts',
            imageTransform: f.imageTransform || '',
            imageFit: f.imageFit || 'cover',
            imageIsGif: !!f.imageIsGif,
            aspectRatio: f.aspectRatio || '16/9',
            optionsText: f.optionsText || (Array.isArray(f.options) ? f.options.join(', ') : 'Activa, Pasiva'),
            td: f.td || '',
            cd: f.cd || '',
            cost: f.cost || ''
          }));
        } else if (existing.type === 'text') {
          // Normalizar bloque antiguo de texto libre
          loadedFields = [{
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Crónica / Notas',
            icon: 'scroll-text',
            type: 'textarea',
            width: 'full',
            placeholder: 'Escribe aquí...',
            color: existing.accentColor || tab.accentColor || '#00f0ff',
            value: existing.content || ''
          }];
        } else if (existing.type === 'attributes' && Array.isArray(existing.items)) {
          // Normalizar atributos antiguos
          loadedFields = existing.items.filter(Boolean).map(it => ({
            id: it.id || `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: it.label || 'Parámetro',
            icon: 'gauge',
            type: 'stat',
            width: 'third',
            placeholder: '',
            color: it.color || '#a855f7',
            current: it.current || 0,
            max: it.max || 100,
            unit: it.unit || 'pts',
            value: ''
          }));
        }

        this.blockBuilderForm = {
          title: existing.title || 'Sub-sección Modular',
          icon: existing.icon || 'layers',
          accentColor: existing.accentColor || tab.accentColor || '#eab308',
          fields: loadedFields
        };
      } else {
        // Modo Creación Nueva: Inicializar con plantilla balanceada
        this.blockBuilderForm = {
          title: 'Sub-sección Modular',
          icon: 'layers',
          accentColor: tab.accentColor || '#eab308',
          fields: [
            {
              id: `fld_${crypto.randomUUID().slice(0, 8)}`,
              label: 'Resumen Principal',
              icon: 'smile',
              type: 'textarea',
              width: 'full',
              placeholder: 'Detalles, descripción general o síntesis...',
              color: tab.accentColor || '#eab308',
              value: ''
            },
            {
              id: `fld_${crypto.randomUUID().slice(0, 8)}`,
              label: 'Aspectos Destacados',
              icon: 'check-circle',
              type: 'textarea',
              width: 'half',
              placeholder: 'Puntos fuertes o notas relevantes...',
              color: '#10b981',
              value: ''
            },
            {
              id: `fld_${crypto.randomUUID().slice(0, 8)}`,
              label: 'Consideraciones / Puntos Clave',
              icon: 'alert-circle',
              type: 'textarea',
              width: 'half',
              placeholder: 'Limitaciones, advertencias o detalles...',
              color: '#f43f5e',
              value: ''
            }
          ]
        };
      }

      this.blockBuilderModalOpen = true;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    closeBlockBuilder() {
      this.blockBuilderModalOpen = false;
      this.blockBuilderTabId = null;
      this.blockBuilderBlockIndex = null;
    },

    applyBlockTemplate(templateKey) {
      const color = this.blockBuilderForm.accentColor || '#eab308';

      if (templateKey === 'mind') {
        // Idéntico a Captura 1: Perfil Psicológico y Arquetipo
        this.blockBuilderForm.title = 'Perfil Psicológico y Arquetipo';
        this.blockBuilderForm.icon = 'brain';
        this.blockBuilderForm.accentColor = '#eab308';
        this.blockBuilderForm.fields = [
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Resumen de Personalidad y Temperamento',
            icon: 'smile',
            type: 'textarea',
            width: 'full',
            placeholder: 'Cómo se comporta en el día a día, trato con desconocidos, temperamento y presencia social...',
            color: '#eab308',
            value: ''
          },
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Virtudes / Rasgos Positivos',
            icon: 'check-circle',
            type: 'textarea',
            width: 'third',
            placeholder: 'Ej: Leal, perseverante, empático, disciplinado...',
            color: '#10b981',
            value: ''
          },
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Defectos / Rasgos Negativos',
            icon: 'alert-circle',
            type: 'textarea',
            width: 'half',
            placeholder: 'Debilidades de carácter o errores frecuentes...',
            color: '#f43f5e',
            value: ''
          }
        ];
      } else if (templateKey === 'sanity') {
        // Idéntico a Captura 2: Estabilidad Emocional, Sanidad y Vulnerabilidades
        this.blockBuilderForm.title = 'Estabilidad Emocional, Sanidad y Vulnerabilidades';
        this.blockBuilderForm.icon = 'shield-alert';
        this.blockBuilderForm.accentColor = '#f43f5e';
        this.blockBuilderForm.fields = [
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Estado de Sanidad / Estabilidad',
            icon: 'activity',
            type: 'input',
            width: 'half',
            placeholder: 'Ej: Estable',
            color: '#f43f5e',
            value: 'Estable'
          },
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Notas Clínicas / Síntomas',
            icon: 'file-text',
            type: 'textarea',
            width: 'half',
            placeholder: 'Ej: Insomnio severo, alucinaciones auditivas breves, paranoia nocturna...',
            color: '#f43f5e',
            value: ''
          },
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Fobias, Traumas y Puntos Débiles Emocionales',
            icon: 'shield-x',
            type: 'textarea',
            width: 'half',
            placeholder: 'Ej: Pirofobia tras el incendio de su hogar, terror a la claustrofobia...',
            color: '#fb923c',
            value: ''
          },
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Desencadenantes (Triggers)',
            icon: 'zap',
            type: 'textarea',
            width: 'half',
            placeholder: 'Estímulos o situaciones que rompen su autocontrol de inmediato...',
            color: '#f87171',
            value: ''
          },
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Anclaje de Cordura / Refugio Emocional',
            icon: 'anchor',
            type: 'textarea',
            width: 'full',
            placeholder: 'Pensamiento, recuerdo, vínculo o hábito que restaura su balance mental en crisis...',
            color: '#38bdf8',
            value: ''
          }
        ];
      } else if (templateKey === 'double') {
        // Doble Columna (50% / 50%)
        this.blockBuilderForm.title = 'Estructura Doble';
        this.blockBuilderForm.icon = 'split';
        this.blockBuilderForm.accentColor = '#00f0ff';
        this.blockBuilderForm.fields = [
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Columna Izquierda',
            icon: 'file-text',
            type: 'textarea',
            width: 'half',
            placeholder: 'Escribe aquí...',
            color: '#00f0ff',
            value: ''
          },
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Columna Derecha',
            icon: 'file-text',
            type: 'textarea',
            width: 'half',
            placeholder: 'Escribe aquí...',
            color: '#00f0ff',
            value: ''
          }
        ];
      } else if (templateKey === 'notes') {
        // Bitácora / Crónica única (100%)
        this.blockBuilderForm.title = 'Crónica y Bitácora';
        this.blockBuilderForm.icon = 'scroll-text';
        this.blockBuilderForm.accentColor = '#00f0ff';
        this.blockBuilderForm.fields = [
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Registro de Acontecimientos',
            icon: 'scroll-text',
            type: 'textarea',
            width: 'full',
            placeholder: 'Relato, antecedentes, acuerdos o información relevante...',
            color: '#00f0ff',
            value: ''
          }
        ];
      } else if (templateKey === 'stats') {
        // Parámetros y Medidores Numéricos
        this.blockBuilderForm.title = 'Parámetros y Recursos';
        this.blockBuilderForm.icon = 'gauge';
        this.blockBuilderForm.accentColor = '#a855f7';
        this.blockBuilderForm.fields = [
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Energía / Vitalidad',
            icon: 'heart',
            type: 'stat',
            width: 'third',
            current: 10,
            max: 20,
            unit: 'pts',
            color: '#10b981',
            placeholder: '',
            value: ''
          },
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Reserva Arcana',
            icon: 'zap',
            type: 'stat',
            width: 'third',
            current: 15,
            max: 30,
            unit: 'pts',
            color: '#a855f7',
            placeholder: '',
            value: ''
          },
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Límite de Resistencia',
            icon: 'shield',
            type: 'stat',
            width: 'third',
            current: 50,
            max: 100,
            unit: '%',
            color: '#00f0ff',
            placeholder: '',
            value: ''
          }
        ];
      } else if (templateKey === 'blank') {
        // Sub-sección en blanco
        this.blockBuilderForm.title = 'Nueva Sub-sección';
        this.blockBuilderForm.icon = 'layers';
        this.blockBuilderForm.fields = [
          {
            id: `fld_${crypto.randomUUID().slice(0, 8)}`,
            label: 'Campo de Información',
            icon: 'file-text',
            type: 'textarea',
            width: 'full',
            placeholder: 'Escribe aquí...',
            color: color,
            value: ''
          }
        ];
      }

      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    addBlockBuilderField(type = 'textarea', width = null, targetIndex = null, side = 'left') {
      const color = this.blockBuilderForm.accentColor || '#00f0ff';
      let label = 'Nuevo Campo';
      let icon = 'file-text';
      let placeholder = 'Escribe aquí...';
      let fieldWidth = width;

      if (type === 'stat') {
        label = 'Nuevo Parámetro';
        icon = 'gauge';
        placeholder = '';
        if (!fieldWidth) fieldWidth = 'third';
      } else if (type === 'input') {
        label = 'Nueva Entrada Corta';
        icon = 'tag';
        placeholder = 'Texto corto...';
        if (!fieldWidth) fieldWidth = 'half';
      } else if (type === 'image') {
        label = 'Imagen o GIF Demostrativo';
        icon = 'image';
        placeholder = '';
        if (!fieldWidth) fieldWidth = 'full';
      } else if (type === 'badge_select') {
        label = 'Tipo / Categoría';
        icon = 'tags';
        placeholder = 'Activa, Pasiva';
        if (!fieldWidth) fieldWidth = 'half';
      } else if (type === 'time_cost') {
        label = 'Tiempos y Recursos';
        icon = 'clock';
        placeholder = '';
        if (!fieldWidth) fieldWidth = 'full';
      } else if (type === 'rarity') {
        label = 'Calidad / Rareza';
        icon = 'gem';
        placeholder = '';
        if (!fieldWidth) fieldWidth = 'half';
      } else if (type === 'divider') {
        label = 'Separador';
        icon = 'minus';
        placeholder = 'Título opcional del separador...';
        if (!fieldWidth) fieldWidth = 'full';
      } else if (type === 'spacer') {
        label = 'Espacio de Separación';
        icon = 'space';
        placeholder = '';
        if (!fieldWidth) fieldWidth = 'half';
      } else {
        if (!fieldWidth) fieldWidth = 'full';
      }

      const newField = {
        id: `fld_${crypto.randomUUID().slice(0, 8)}`,
        label,
        icon,
        type,
        width: fieldWidth,
        placeholder,
        color,
        value: type === 'rarity' ? 'raro' : type === 'badge_select' ? 'Activa' : '',
        current: 10,
        max: 20,
        unit: 'pts',
        imageTransform: '',
        imageFit: 'cover',
        imageIsGif: false,
        aspectRatio: '16/9',
        optionsText: 'Activa, Pasiva',
        td: '',
        cd: '',
        cost: ''
      };

      if (!Array.isArray(this.blockBuilderForm.fields)) {
        this.blockBuilderForm.fields = [];
      }

      if (targetIndex !== null && targetIndex >= 0 && targetIndex <= this.blockBuilderForm.fields.length) {
        let insertPos = targetIndex;
        if (side === 'right') insertPos = targetIndex + 1;
        insertPos = Math.max(0, Math.min(this.blockBuilderForm.fields.length, insertPos));
        this.blockBuilderForm.fields.splice(insertPos, 0, newField);
      } else {
        this.blockBuilderForm.fields.push(newField);
      }
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    duplicateBlockBuilderField(index) {
      if (index >= 0 && index < this.blockBuilderForm.fields.length) {
        const source = this.blockBuilderForm.fields[index];
        const clone = JSON.parse(JSON.stringify(source));
        clone.id = `fld_${crypto.randomUUID().slice(0, 8)}`;
        clone.label = `${clone.label || 'Campo'} (Copia)`;
        this.blockBuilderForm.fields.splice(index + 1, 0, clone);
        setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      }
    },

    setBlockBuilderFieldWidth(index, width) {
      if (this.blockBuilderForm?.fields?.[index]) {
        this.blockBuilderForm.fields[index].width = width;
      }
    },

    removeBlockBuilderField(index) {
      if (index >= 0 && index < this.blockBuilderForm.fields.length) {
        this.blockBuilderForm.fields.splice(index, 1);
      }
    },

    moveBlockBuilderField(fromIndex, toIndex, side = null) {
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      const fields = this.blockBuilderForm?.fields;
      if (!Array.isArray(fields) || fromIndex >= fields.length || toIndex >= fields.length) return;

      const [moved] = fields.splice(fromIndex, 1);
      let targetIndex = toIndex;

      if (side === 'right') {
        targetIndex = fromIndex < toIndex ? toIndex : toIndex + 1;
      } else if (side === 'left') {
        targetIndex = fromIndex < toIndex ? toIndex - 1 : toIndex;
      }

      targetIndex = Math.max(0, Math.min(fields.length, targetIndex));
      fields.splice(targetIndex, 0, moved);
      setTimeout(() => {
        if (typeof window !== 'undefined') window.lucide?.createIcons?.();
      }, 60);
    },

    moveBlockBuilderFieldToEnd(fromIndex) {
      if (fromIndex < 0) return;
      const fields = this.blockBuilderForm?.fields;
      if (!Array.isArray(fields) || fromIndex >= fields.length) return;
      const [moved] = fields.splice(fromIndex, 1);
      fields.push(moved);
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    saveBlockBuilder() {
      const tab = this.getCustomTab(this.blockBuilderTabId);
      if (!tab) {
        window.Alpine?.store('app')?.toast?.('No se encontró la sección activa.', 'error');
        return;
      }
      if (!Array.isArray(tab.blocks)) tab.blocks = [];

      const form = this.blockBuilderForm;
      const title = (form.title || '').trim() || 'Sub-sección Modular';
      const icon = form.icon || 'layers';
      const accentColor = form.accentColor || tab.accentColor || '#eab308';
      const fields = Array.isArray(form.fields) ? JSON.parse(JSON.stringify(form.fields)) : [];

      if (this.blockBuilderBlockIndex !== null && tab.blocks[this.blockBuilderBlockIndex]) {
        // Actualizar bloque existente preservando valores si los campos mantienen ID
        const existingBlock = tab.blocks[this.blockBuilderBlockIndex];
        const oldFieldMap = new Map();
        if (Array.isArray(existingBlock.fields)) {
          existingBlock.fields.forEach(f => oldFieldMap.set(f.id, f));
        }

        // Transferir valores previos si existen
        fields.forEach(f => {
          if (oldFieldMap.has(f.id)) {
            const old = oldFieldMap.get(f.id);
            if (f.value === '' && old.value) f.value = old.value;
            if (old.current !== undefined) f.current = old.current;
            if (old.max !== undefined) f.max = old.max;
            if (old.unit) f.unit = old.unit;
            if (old.imageTransform !== undefined) f.imageTransform = old.imageTransform;
            if (old.imageFit !== undefined) f.imageFit = old.imageFit;
            if (old.imageIsGif !== undefined) f.imageIsGif = old.imageIsGif;
            if (old.td !== undefined) f.td = old.td;
            if (old.cd !== undefined) f.cd = old.cd;
            if (old.cost !== undefined) f.cost = old.cost;
          }
        });

        existingBlock.title = title;
        existingBlock.icon = icon;
        existingBlock.accentColor = accentColor;
        existingBlock.fields = fields;
        if (existingBlock.isCollapsed === undefined) existingBlock.isCollapsed = false;
        delete existingBlock.type; // Ahora es un bloque modular estándar con fields

        window.Alpine?.store('app')?.toast?.(`Sub-sección "${title}" actualizada.`, 'success');
      } else {
        // Añadir nuevo bloque modular
        const newBlock = {
          id: `blk_${crypto.randomUUID().slice(0, 8)}`,
          title: title,
          icon: icon,
          accentColor: accentColor,
          isCollapsed: false,
          fields: fields
        };
        tab.blocks.push(newBlock);
        window.Alpine?.store('app')?.toast?.(`Sub-sección "${title}" creada con éxito.`, 'success');
      }

      this.scheduleAutoSave();
      this.closeBlockBuilder();
      setTimeout(() => window.lucide?.createIcons?.(), 80);
    },

    // ── ACCIONES INTERACTIVAS DIRECTAS SOBRE CAMPOS EN LA PESTAÑA ───
    setCustomFieldWidth(tabId, blockIndex, fieldIndex, width) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (Array.isArray(blk.fields) && blk.fields[fieldIndex]) {
        blk.fields[fieldIndex].width = width;
        this.scheduleAutoSave();
      }
    },

    addQuickFieldToCustomBlock(tabId, blockIndex, type = 'textarea', width = 'full') {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (!Array.isArray(blk.fields)) blk.fields = [];

      const color = blk.accentColor || tab.accentColor || '#00f0ff';
      blk.fields.push({
        id: `fld_${crypto.randomUUID().slice(0, 8)}`,
        label: type === 'stat' ? 'Nuevo Parámetro' : type === 'input' ? 'Nueva Entrada' : 'Nuevo Campo de Texto',
        icon: type === 'stat' ? 'gauge' : type === 'input' ? 'tag' : 'file-text',
        type: type,
        width: width,
        placeholder: 'Escribe aquí...',
        color: color,
        value: '',
        current: 10,
        max: 20,
        unit: 'pts'
      });

      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    removeCustomFieldFromBlock(tabId, blockIndex, fieldIndex) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (Array.isArray(blk.fields) && fieldIndex >= 0 && fieldIndex < blk.fields.length) {
        blk.fields.splice(fieldIndex, 1);
        this.scheduleAutoSave();
      }
    },

    incrementCustomFieldStat(tabId, blockIndex, fieldIndex, delta) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (Array.isArray(blk.fields) && blk.fields[fieldIndex]) {
        const item = blk.fields[fieldIndex];
        const cur = Number(item.current) || 0;
        const max = item.max !== '' && item.max !== null && item.max !== undefined ? Number(item.max) : null;
        let next = cur + delta;
        if (max !== null) {
          next = Math.max(0, Math.min(next, max));
        } else {
          next = Math.max(0, next);
        }
        item.current = next;
        this.scheduleAutoSave();
      }
    },

    removeCustomTabBlock(tabId, blockIndex) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks)) return;
      if (blockIndex >= 0 && blockIndex < tab.blocks.length) {
        if (typeof this.pushUndoSnapshot === 'function') {
          this.pushUndoSnapshot('Eliminar bloque');
        }
        tab.blocks.splice(blockIndex, 1);
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast?.('Bloque eliminado.', 'info', {
          label: 'DESHACER (Ctrl+Z)',
          onClick: () => this.undo(),
          duration: 6000
        });
      }
    },

    moveCustomTabBlock(tabId, fromIndex, toIndex) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks)) return;
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      if (fromIndex >= tab.blocks.length || toIndex >= tab.blocks.length) return;

      const [moved] = tab.blocks.splice(fromIndex, 1);
      tab.blocks.splice(toIndex, 0, moved);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    toggleCustomBlockCollapse(tabId, blockIndex) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      tab.blocks[blockIndex].isCollapsed = !tab.blocks[blockIndex].isCollapsed;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    // ── GESTIÓN DE IMÁGENES / GIFS EN CAMPOS PERSONALIZADOS ────────
    _findCustomField(tabId, fieldId) {
      if (!this.active || !Array.isArray(this.active.customTabs)) return null;
      const tab = this.active.customTabs.find(t => t.id === tabId);
      if (!tab || !Array.isArray(tab.blocks)) return null;
      for (const block of tab.blocks) {
        if (!Array.isArray(block.fields)) continue;
        const field = block.fields.find(f => f.id === fieldId);
        if (field) return { tab, block, field };
      }
      return null;
    },

    uploadCustomFieldImage(event, tabId, fieldId) {
      const file = event.target.files?.[0];
      if (!file || !this.active) return;
      if (!file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast('Selecciona una imagen o GIF válido.', 'warning');
        event.target.value = '';
        return;
      }
      window.Alpine?.store('app')?.openCropper(file, 'custom_field', `${tabId}:${fieldId}`);
      event.target.value = '';
    },

    async processCroppedCustomField(file, targetRef) {
      if (!this.active) return;
      const [tabId, fieldId] = (targetRef || '').split(':');
      const found = this._findCustomField(tabId, fieldId);
      if (!found) return;

      try {
        const { dataUrl, compressedKB } = await compressImageWithStats(file, 1280, 720);
        found.field.value = dataUrl;
        found.field.imageTransform = '';
        found.field.imageIsGif = false;
        if (!found.field.imageFit) found.field.imageFit = 'cover';
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast(`Imagen actualizada y optimizada a ${compressedKB}KB (WebP)`, 'success');
      } catch (e) {
        console.error('Error al procesar imagen de campo personalizado:', e);
        window.Alpine?.store('app')?.toast('Error al procesar la imagen.', 'error');
      }
    },

    async processCroppedCustomFieldGif(dataUrl, cssTransform, targetRef) {
      if (!this.active) return;
      const [tabId, fieldId] = (targetRef || '').split(':');
      const found = this._findCustomField(tabId, fieldId);
      if (!found) return;

      found.field.value = dataUrl;
      found.field.imageTransform = cssTransform;
      found.field.imageIsGif = true;
      found.field.imageFit = 'cover';
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('GIF animado configurado con éxito.', 'success');
    },

    reCropCustomFieldImage(tabId, fieldId) {
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field.value) return;

      const dataUrl = found.field.value;
      const isGif = found.field.imageIsGif || dataUrl.startsWith('data:image/gif');

      fetch(dataUrl)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], isGif ? 'recrop.gif' : 'recrop.png', { type: isGif ? 'image/gif' : 'image/png' });
          window.Alpine?.store('app')?.openCropper(file, 'custom_field', `${tabId}:${fieldId}`);
        })
        .catch(err => {
          console.error('[customTabs] Error al re-encuadrar imagen:', err);
          window.Alpine?.store('app')?.toast('No se pudo re-encuadrar la imagen.', 'error');
        });
    },

    async flipCustomFieldImage(tabId, fieldId) {
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field.value) return;

      const field = found.field;
      const isGif = field.imageIsGif || field.value.startsWith('data:image/gif');
      if (isGif) {
        field.imageTransform = this._toggleCssFlipX(field.imageTransform || '');
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Efecto espejo aplicado al GIF.', 'success');
        return;
      }

      try {
        const flipped = await this._transformDataUrl(field.value, (img, canvas, ctx) => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, 0);
        });
        field.value = flipped;
        field.imageTransform = '';
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Efecto espejo aplicado.', 'success');
      } catch (err) {
        window.Alpine?.store('app')?.toast('No se pudo aplicar efecto espejo.', 'error');
      }
    },

    async rotateCustomFieldImage(tabId, fieldId) {
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field.value) return;

      const field = found.field;
      const isGif = field.imageIsGif || field.value.startsWith('data:image/gif');
      if (isGif) {
        field.imageTransform = this._rotateCssTransform(field.imageTransform || '', 90);
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Rotación aplicada al GIF.', 'success');
        return;
      }

      try {
        const rotated = await this._transformDataUrl(field.value, (img, canvas, ctx) => {
          canvas.width = img.height;
          canvas.height = img.width;
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((90 * Math.PI) / 180);
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
        });
        field.value = rotated;
        field.imageTransform = '';
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Imagen rotada 90° con éxito.', 'success');
      } catch (err) {
        window.Alpine?.store('app')?.toast('No se pudo rotar la imagen.', 'error');
      }
    },

    toggleCustomFieldImageFit(tabId, fieldId) {
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field) return;
      found.field.imageFit = (found.field.imageFit || 'cover') === 'cover' ? 'contain' : 'cover';
      this.scheduleAutoSave();
    },

    removeCustomFieldImage(tabId, fieldId) {
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field) return;
      found.field.value = '';
      found.field.imageTransform = '';
      found.field.imageIsGif = false;
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Imagen eliminada del campo.', 'info');
    },

    // ── RETROCOMPATIBILIDAD CON BLOQUES ANTIGUOS ─────────────────────
    addCardToCustomBlock(tabId, blockIndex) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (!Array.isArray(blk.items)) blk.items = [];

      blk.items.push({
        id: `card_${crypto.randomUUID().slice(0, 8)}`,
        title: 'Nueva Entrada',
        tag: '',
        tagColor: tab.accentColor || '#00f0ff',
        details: '',
        description: ''
      });
      this.scheduleAutoSave();
    },

    removeCardFromCustomBlock(tabId, blockIndex, cardIndex) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (Array.isArray(blk.items) && cardIndex >= 0 && cardIndex < blk.items.length) {
        blk.items.splice(cardIndex, 1);
        this.scheduleAutoSave();
      }
    },

    addAttributeToCustomBlock(tabId, blockIndex) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (!Array.isArray(blk.items)) blk.items = [];

      blk.items.push({
        id: `attr_${crypto.randomUUID().slice(0, 8)}`,
        label: 'Nuevo Parámetro',
        current: 10,
        max: 20,
        unit: 'pts',
        color: tab.accentColor || '#00f0ff'
      });
      this.scheduleAutoSave();
    },

    removeAttributeFromCustomBlock(tabId, blockIndex, attrIndex) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (Array.isArray(blk.items) && attrIndex >= 0 && attrIndex < blk.items.length) {
        blk.items.splice(attrIndex, 1);
        this.scheduleAutoSave();
      }
    },

    incrementCustomAttribute(tabId, blockIndex, attrIndex, delta) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (Array.isArray(blk.items) && blk.items[attrIndex]) {
        const item = blk.items[attrIndex];
        const cur = Number(item.current) || 0;
        const max = item.max !== '' && item.max !== null && item.max !== undefined ? Number(item.max) : null;
        let next = cur + delta;
        if (max !== null) {
          next = Math.max(0, Math.min(next, max));
        } else {
          next = Math.max(0, next);
        }
        item.current = next;
        this.scheduleAutoSave();
      }
    },

    addImageToCustomGallery(tabId, blockIndex, dataUrl, caption = '') {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (!Array.isArray(blk.items)) blk.items = [];

      blk.items.push({
        id: `img_${crypto.randomUUID().slice(0, 8)}`,
        dataUrl,
        caption: caption || ''
      });
      this.scheduleAutoSave();
    },

    removeImageFromCustomGallery(tabId, blockIndex, imgIndex) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (Array.isArray(blk.items) && imgIndex >= 0 && imgIndex < blk.items.length) {
        blk.items.splice(imgIndex, 1);
        this.scheduleAutoSave();
      }
    }
  };
}
