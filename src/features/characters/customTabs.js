import { compressImageWithStats } from '@core/media/imageCompressor.js';
import { formatRichText } from '@core/rich-text/textFormatterEngine.js';
import { db } from '@core/db/dexie.ts';
import { ls } from '@core/db/storage.ts';
import {
  STUDIO_BLOCK_CATALOG,
  CORE_STUDIO_BLOCKS,
  FIELD_STUDIO_BLOCKS,
  LAYOUT_STUDIO_BLOCKS,
  MEDIA_STUDIO_BLOCKS,
  RPG_STUDIO_BLOCKS,
  STUDIO_WIDTH_OPTIONS,
  STUDIO_IMAGE_ASPECTS,
  STUDIO_CARD_ACCENTS,
  STUDIO_CARD_ICONS,
  filterStudioBlocks,
  createStudioField,
  createStudioColumnPane,
  createStudioTabPane,
  getEqualColumnWidths,
  normalizeColumnWidths,
  snapColumnWidthPair,
  isStudioContainerType,
  flattenStudioFields,
  sanitizeExternalUrl,
  parseVideoEmbedUrl,
  parseAudioEmbedInfo,
  parseLinkPreview,
  getStudioWidthOption,
  ratioToStudioWidth,
  getStudioImageAspectClass,
} from './customStudioCatalog.ts';
import {
  SYSTEM_TAB_BLUEPRINTS,
  getSystemTabBlueprint,
  createSystemBlueprintPreviewTab,
} from './systemTabBlueprints.ts';
import {
  isStudioFieldProtected,
  inspectSectionAssetsAndLocks,
  buildPortableSectionPackage,
  parsePortableSectionPackage,
  sanitizePortableFilename,
  formatBytesLabel,
} from './customSectionPortability.ts';

const CUSTOM_SECTION_TEMPLATES_KEY = 'wimsf_custom_section_templates_v1';

export function createCustomTabMethods() {
  return {
    // ── PLANTILLAS PERSONALES Y CLONADO ENTRE FICHAS ───────────────
    customSectionTemplates: [],
    studioReadOnly: false,
    studioPreviewMode: false,
    studioPreviewTab: null,
    sectionReuseModalOpen: false,
    sectionReuseTabId: null,
    sectionReuseMode: 'clone',
    sectionReuseIncludeValues: false,
    sectionReuseLockLayout: false,
    sectionReuseTemplateName: '',
    sectionReuseTemplateDesc: '',
    sectionReuseSearch: '',
    sectionReuseSelectedCharIds: [],
    sectionImportPreview: null,
    sectionImportError: '',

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
        } else if (typeof form.template === 'string' && form.template.startsWith('sys:')) {
          const bpId = form.template.slice(4);
          const bp = getSystemTabBlueprint(bpId);
          if (bp) {
            initialBlocks.push({
              id: `blk_page_${crypto.randomUUID().slice(0, 8)}`,
              title: label,
              icon,
              accentColor,
              isCollapsed: false,
              isPageRoot: true,
              fields: bp.buildFields(),
            });
          }
        } else if (typeof form.template === 'string' && form.template.startsWith('tpl:')) {
          const tplId = form.template.slice(4);
          const tpl = (this.customSectionTemplates || []).find((t) => t && t.id === tplId);
          if (tpl && Array.isArray(tpl.fields)) {
            const clonedFields = tpl.fields
              .filter(Boolean)
              .map((f) => this._cloneStudioFieldDeep(f, false, false));
            initialBlocks.push({
              id: `blk_page_${crypto.randomUUID().slice(0, 8)}`,
              title: label,
              icon,
              accentColor,
              isCollapsed: false,
              isPageRoot: true,
              fields: clonedFields,
            });
          }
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

        const tplMatch = typeof form.template === 'string' && form.template.startsWith('tpl:')
          ? (this.customSectionTemplates || []).find((t) => t && t.id === form.template.slice(4))
          : null;

        const newTab = {
          id: newId,
          label,
          icon,
          customIconUrl,
          customIconTransform,
          customIconIsGif,
          description,
          accentColor,
          lockLayout: Boolean(tplMatch?.lockLayout),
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
      if (this.active.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición. Desbloquéala primero.', 'warning');
        return;
      }
      const idx = this.active.customTabs.findIndex(t => t.id === tabId);
      if (idx === -1) return;
      if (this.active.customTabs[idx]?.lockLayout) {
        window.Alpine?.store('app')?.toast?.('Esta sección tiene el diseño protegido. Desbloquéalo antes de eliminarla.', 'warning');
        return;
      }

      const tabLabel = this.active.customTabs[idx].label || 'Sección';

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(`Eliminar sección "${tabLabel}"`);
      }

      this.active.customTabs.splice(idx, 1);

      if (this.studioTabId === tabId) {
        this.studioOpen = false;
        this.studioTabId = null;
        this.studioPreviewMode = false;
      }
      if (this.sectionReuseTabId === tabId) {
        this.closeSectionReuseModal();
      }
      if (this.customTabEditingId === tabId) {
        this.closeCustomTabModal();
      }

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

    getStudioCatalog(query = '', includeRpg = false, excludeContainers = false) {
      const list = filterStudioBlocks(query, includeRpg);
      return excludeContainers ? list.filter((b) => !isStudioContainerType(b.type)) : list;
    },

    getStudioCoreBlocks(excludeContainers = false) {
      return excludeContainers ? CORE_STUDIO_BLOCKS.filter((b) => !isStudioContainerType(b.type)) : CORE_STUDIO_BLOCKS;
    },

    getStudioFieldBlocks() {
      return FIELD_STUDIO_BLOCKS;
    },

    getStudioLayoutBlocks(excludeContainers = false, allowColumns = false) {
      if (!excludeContainers) return LAYOUT_STUDIO_BLOCKS;
      return LAYOUT_STUDIO_BLOCKS.filter((b) => !isStudioContainerType(b.type) || (allowColumns && b.type === 'columns'));
    },

    getStudioCardAccents() {
      return STUDIO_CARD_ACCENTS;
    },

    isStudioContainer(fieldOrType) {
      const t = typeof fieldOrType === 'string' ? fieldOrType : fieldOrType?.type;
      return isStudioContainerType(t);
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

    setStudioTextareaHeight(field, px) {
      if (!field) return 0;
      const num = Math.round(Number(px) || 0);
      const next = num <= 0 ? 0 : Math.max(48, Math.min(1200, num));
      if ((Number(field.customHeight) || 0) === next) return next;
      field.customHeight = next;
      this.scheduleAutoSave();
      return next;
    },

    applyStudioTextareaHeight(el, field, isStudio = false) {
      if (!el || !field) return;
      const h = Math.round(Number(field.customHeight) || 0);
      if (h >= 48) {
        const px = `${h}px`;
        el.style.height = px;
        // En el Estudio no fijamos minHeight para que el usuario pueda volver a encoger el cuadro libremente;
        // en Ficha B sí fijamos minHeight para que el editor enriquecido respete la altura diseñada y pueda crecer si escribe más.
        el.style.minHeight = isStudio ? '' : px;
        el.dataset.studioAppliedHeight = String(h);
        if (el._richEditor) {
          el._richEditor.style.minHeight = px;
          if (el._richEditor.dataset) el._richEditor.dataset.customHeight = 'true';
        }
      } else if (el.dataset?.studioAppliedHeight) {
        el.style.minHeight = '';
        el.style.height = '';
        delete el.dataset.studioAppliedHeight;
        if (el._richEditor) {
          el._richEditor.style.minHeight = '';
          if (el._richEditor.dataset) delete el._richEditor.dataset.customHeight;
        }
      }
    },

    bindStudioTextareaResize(el, field, isStudio = false) {
      if (!el || !field || typeof window === 'undefined') return;
      this.applyStudioTextareaHeight(el, field, isStudio);
      if (!isStudio) {
        // Si textFormatterEngine actualiza este textarea a editor enriquecido tras el montaje, re-aplicar minHeight
        setTimeout(() => {
          if (el.isConnected) this.applyStudioTextareaHeight(el, field, false);
        }, 80);
        return;
      }
      if (el._studioTextareaRo) {
        try { el._studioTextareaRo.disconnect(); } catch {}
        el._studioTextareaRo = null;
      }
      let saveTimer = null;
      const syncFromInline = () => {
        if (!el.isConnected) {
          if (el._studioTextareaRo) {
            try { el._studioTextareaRo.disconnect(); } catch {}
            el._studioTextareaRo = null;
          }
          return;
        }
        const rawInline = el.style?.height || '';
        if (!rawInline.endsWith('px')) return;
        const inlinePx = Math.round(parseFloat(rawInline));
        if (!Number.isFinite(inlinePx) || inlinePx < 48) return;
        const clamped = Math.max(48, Math.min(1200, inlinePx));
        if (Math.abs(clamped - (Number(field.customHeight) || 0)) < 2) return;
        field.customHeight = clamped;
        el.dataset.studioAppliedHeight = String(clamped);
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          this.scheduleAutoSave();
        }, 120);
      };
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => syncFromInline());
        ro.observe(el);
        el._studioTextareaRo = ro;
      }
      if (!el._studioTextareaUpBound) {
        el._studioTextareaUpBound = true;
        el.addEventListener('pointerup', syncFromInline);
        el.addEventListener('mouseup', syncFromInline);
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
      if (this.active?.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición. Desbloquéala primero desde el candado superior.', 'warning');
        return false;
      }
      const tab = this.getCustomTab(tabId);
      if (!tab) {
        window.Alpine?.store('app')?.toast?.('No se encontró la sección activa.', 'warning');
        return false;
      }
      if (tab.lockLayout) {
        window.Alpine?.store('app')?.toast?.('El diseño de esta sección está protegido. Pulsa «Desbloquear diseño» para editarlo.', 'warning');
        return false;
      }
      this.ensureStudioPageRoot(tab);
      this.studioReadOnly = false;
      this.studioPreviewMode = false;
      this.studioPreviewTab = null;
      this.studioTabId = tabId;
      this.studioOpen = true;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return true;
    },

    toggleStudioPreviewMode(forceState = null) {
      if (!this.studioOpen) return;
      const next = forceState === null ? !this.studioPreviewMode : Boolean(forceState);
      if (!next && !this.studioReadOnly && this.getStudioTab()?.lockLayout) {
        window.Alpine?.store('app')?.toast?.('Esta sección tiene el diseño protegido. Desbloquéalo arriba para seguir editando.', 'warning');
        return;
      }
      this.studioPreviewMode = next;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },

    isStudioFieldLocked(field) {
      return isStudioFieldProtected(field);
    },

    toggleStudioFieldLocked(field) {
      if (!field || typeof field !== 'object') return false;
      const next = !isStudioFieldProtected(field);
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(next ? 'Proteger bloque contra edición' : 'Desbloquear bloque');
      }
      field.locked = next;
      if (field.type === 'link' || field.type === 'audio' || field.type === 'video') {
        field.lockMediaUrl = next;
      }
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return next;
    },

    toggleSectionLayoutLock(tab) {
      if (!tab || typeof tab !== 'object') return false;
      if (this.active?.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición. Desbloquéala primero.', 'warning');
        return false;
      }
      const next = !tab.lockLayout;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(next ? 'Proteger diseño de sección' : 'Desbloquear diseño de sección');
      }
      tab.lockLayout = next;
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast?.(
        next ? `Diseño de "${tab.label || 'Sección'}" protegido contra edición.` : `Diseño de "${tab.label || 'Sección'}" desbloqueado.`,
        next ? 'info' : 'success'
      );
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return next;
    },

    getSectionProtectionStats(tab = null) {
      const target = tab || this.getStudioTab() || this.getSectionReuseSourceTab();
      return inspectSectionAssetsAndLocks(target);
    },

    getSystemTabBlueprints() {
      return SYSTEM_TAB_BLUEPRINTS;
    },

    openSystemBlueprintPreview(blueprintId) {
      const previewTab = createSystemBlueprintPreviewTab(blueprintId);
      if (!previewTab) {
        window.Alpine?.store('app')?.toast?.('No se encontró esa categoría del sistema.', 'warning');
        return false;
      }
      this.customTabModalOpen = false;
      const appStore = window.Alpine?.store('app');
      if (appStore) appStore.showAddTabMenu = false;
      this.studioReadOnly = true;
      this.studioPreviewMode = false;
      this.studioPreviewTab = previewTab;
      this.studioTabId = previewTab.id;
      this.studioOpen = true;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return true;
    },

    copySystemBlueprintToSheet(blueprintId, openInStudio = true) {
      if (!this.active) {
        window.Alpine?.store('app')?.toast?.('Selecciona o crea un personaje primero.', 'warning');
        return null;
      }
      if (this.active.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición. Desbloquéala primero.', 'warning');
        return null;
      }
      const bp = getSystemTabBlueprint(blueprintId);
      if (!bp) return null;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(`Copiar plantilla "${bp.label}"`);
      }

      const newId = `custom_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 6)}`;
      const newTab = {
        id: newId,
        label: `${bp.label} (copia)`,
        icon: bp.icon,
        customIconUrl: '',
        customIconTransform: '',
        customIconIsGif: false,
        description: bp.description,
        accentColor: bp.accentColor || '',
        blocks: [
          {
            id: `blk_page_${crypto.randomUUID().slice(0, 8)}`,
            title: `${bp.label} (copia)`,
            icon: bp.icon,
            accentColor: bp.accentColor || '',
            isCollapsed: false,
            isPageRoot: true,
            fields: bp.buildFields(),
          },
        ],
      };

      if (!Array.isArray(this.active.customTabs)) this.active.customTabs = [];
      this.active.customTabs.push(newTab);
      if (!Array.isArray(this.active.activeTabs)) this.active.activeTabs = [];
      if (!this.active.activeTabs.includes(newId)) this.active.activeTabs.push(newId);

      const appStore = window.Alpine?.store('app');
      if (appStore) {
        if (!Array.isArray(appStore.activeTabs)) appStore.activeTabs = [];
        if (!appStore.activeTabs.includes(newId)) appStore.activeTabs.push(newId);
        appStore.tabsVersion++;
        appStore.setTab(newId);
        appStore.toast(`Copia editable de "${bp.label}" creada.`, 'success');
      }

      this.scheduleAutoSave();
      if (openInStudio) {
        this.studioReadOnly = false;
        this.studioPreviewTab = null;
        this.studioTabId = newId;
        this.studioOpen = true;
      } else {
        this.studioReadOnly = false;
        this.studioPreviewTab = null;
        this.studioOpen = false;
      }
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      return newTab;
    },

    selectSystemBlueprintInForm(blueprintId) {
      const bp = getSystemTabBlueprint(blueprintId);
      if (!bp) return;
      this.customTabForm.template = `sys:${bp.id}`;
      if (!this.customTabForm.label?.trim() || this.customTabForm._autoFilledFromTemplate) {
        this.customTabForm.label = bp.label;
        this.customTabForm.description = bp.description;
        this.customTabForm.icon = bp.icon;
        this.customTabForm.customIconUrl = '';
        this.customTabForm.customIconTransform = '';
        this.customTabForm.customIconIsGif = false;
        this.customTabForm.accentColor = bp.accentColor || '';
        this.customTabForm._autoFilledFromTemplate = true;
      }
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },

    closeSectionStudio() {
      if (!this.studioOpen) return;
      const wasReadOnly = Boolean(this.studioReadOnly);
      this.studioOpen = false;
      this.studioReadOnly = false;
      this.studioPreviewMode = false;
      this.studioPreviewTab = null;
      if (!wasReadOnly) {
        this.scheduleAutoSave();
        const appStore = window.Alpine?.store('app');
        if (appStore) appStore.tabsVersion++;
      }
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    getStudioTab() {
      if (this.studioReadOnly && this.studioPreviewTab) return this.studioPreviewTab;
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
      if (['heading', 'text_block', 'callout', 'divider', 'spacer', 'matrix', 'columns', 'collection'].includes(field.type)) {
        return 12;
      }
      return getStudioWidthOption(field.width).cols;
    },

    snapStudioColumnPair(leftWidth, pairSum, colCount) {
      return snapColumnWidthPair(leftWidth, pairSum, colCount);
    },

    _cloneStudioFieldDeep(sourceField, addCopySuffix = false, clearValues = false) {
      const clone = JSON.parse(JSON.stringify(sourceField));
      clone.id = `fld_${crypto.randomUUID().slice(0, 8)}`;
      clone.breakAfter = false;
      if (addCopySuffix && clone.label) clone.label = `${clone.label} (copia)`;
      const isProtected = isStudioFieldProtected(clone);
      if (isProtected) {
        clone.locked = true;
        if (clone.type === 'link' || clone.type === 'audio' || clone.type === 'video') {
          clone.lockMediaUrl = true;
        }
      }
      const shouldClear = Boolean(clearValues && !isProtected);
      if (Array.isArray(clone.items)) {
        clone.items = clone.items.map((it) => {
          const prefix = clone.type === 'collection' ? 'colit_' : clone.type === 'gallery' ? 'gal_' : 'chk_';
          const nextItem = { ...it, id: `${prefix}${crypto.randomUUID().slice(0, 6)}` };
          if (shouldClear && clone.type === 'checklist') nextItem.done = false;
          return nextItem;
        });
      }
      if (clone.type === 'color_palette' && Array.isArray(clone.swatches)) {
        clone.swatches = clone.swatches.map((sw) => ({ ...sw, id: `sw_${crypto.randomUUID().slice(0, 6)}` }));
      }
      if (clone.type === 'dropdown' && Array.isArray(clone.options)) {
        clone.options = clone.options.map((opt) =>
          typeof opt === 'string'
            ? { id: `opt_${crypto.randomUUID().slice(0, 6)}`, label: opt, description: '' }
            : { ...opt, id: `opt_${crypto.randomUUID().slice(0, 6)}` }
        );
      }
      if (clone.type === 'matrix' && Array.isArray(clone.rows)) {
        clone.rows = clone.rows.map((row) => ({
          ...row,
          id: `row_${crypto.randomUUID().slice(0, 6)}`,
          cells: shouldClear && Array.isArray(row.cells)
            ? row.cells.map(() => '')
            : (Array.isArray(row.cells) ? [...row.cells] : []),
        }));
      }
      if (clone.type === 'columns' && Array.isArray(clone.columns)) {
        clone.columns = clone.columns.map((pane) => ({
          id: `col_${crypto.randomUUID().slice(0, 6)}`,
          width: pane?.width || 50,
          fields: Array.isArray(pane?.fields)
            ? pane.fields.filter(Boolean).map((child) => this._cloneStudioFieldDeep(child, false, clearValues))
            : [],
        }));
      }
      if (clone.type === 'tabs' && Array.isArray(clone.tabs)) {
        const prevActiveId = clone.activeTabId;
        let nextActiveId = '';
        clone.tabs = clone.tabs.map((pane, idx) => {
          const newPaneId = `tpane_${crypto.randomUUID().slice(0, 6)}`;
          if (pane?.id && pane.id === prevActiveId) nextActiveId = newPaneId;
          return {
            id: newPaneId,
            label: pane?.label || `Fase ${idx + 1}`,
            fields: Array.isArray(pane?.fields)
              ? pane.fields.filter(Boolean).map((child) => this._cloneStudioFieldDeep(child, false, clearValues))
              : [],
          };
        });
        clone.activeTabId = nextActiveId || clone.tabs[0]?.id || '';
      }
      if ((clone.type === 'toggle' || clone.type === 'card') && Array.isArray(clone.fields)) {
        clone.fields = clone.fields.filter(Boolean).map((child) => this._cloneStudioFieldDeep(child, false, clearValues));
      }
      if (clone.type === 'collection') {
        if (Array.isArray(clone.templateFields)) {
          clone.templateFields = clone.templateFields
            .filter(Boolean)
            .map((tf) => this._cloneStudioFieldDeep(tf, false, clearValues));
        }
        if (Array.isArray(clone.items) && !shouldClear) {
          clone.items = clone.items.map((it) => {
            if (!it) return it;
            const clonedIt = { ...it, id: `colit_${crypto.randomUUID().slice(0, 6)}` };
            if (Array.isArray(it.fields)) {
              clonedIt.fields = it.fields.filter(Boolean).map((cf) => this._cloneStudioFieldDeep(cf, false, false));
            }
            return clonedIt;
          });
        }
      }

      if (shouldClear) {
        if (Array.isArray(clone.links)) clone.links = [];
        switch (clone.type) {
          case 'input':
          case 'textarea':
          case 'text_block':
          case 'callout':
          case 'accent_bar':
          case 'rarity':
          case 'date':
          case 'audio':
          case 'video':
            clone.value = '';
            break;
          case 'link':
            clone.value = '';
            clone.linkMeta = null;
            break;
          case 'image':
            clone.value = '';
            clone.imageTransform = '';
            clone.imageIsGif = false;
            break;
          case 'dropdown':
            clone.value = '';
            clone.customNote = '';
            break;
          case 'badge_select':
            clone.selectedValues = [];
            clone.value = '';
            break;
          case 'checklist':
            clone.value = '';
            break;
          case 'stat':
            clone.current = 0;
            clone.value = '';
            break;
          case 'number':
            clone.value = '';
            break;
          case 'scale': {
            const minV = Number(clone.min) || 1;
            const maxV = Number(clone.max) || 5;
            clone.value = Math.round((minV + maxV) / 2);
            break;
          }
          case 'rating':
            clone.value = 0;
            break;
          case 'matrix':
            clone.value = '';
            break;
          case 'time_cost':
            clone.td = '';
            clone.cd = '';
            clone.cost = '';
            break;
          case 'collection':
            clone.items = [];
            clone.value = '';
            break;
          case 'gallery':
            clone.items = [];
            clone.value = '';
            break;
          case 'char_link':
            clone.links = [];
            clone.value = '';
            break;
          default:
            break;
        }
      }

      return clone;
    },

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
        this.customSectionTemplates = Array.isArray(loaded) ? loaded.filter((t) => t && t.id && Array.isArray(t.fields)) : [];
      } catch (e) {
        console.warn('[customTabs] Error cargando plantillas personales:', e);
        this.customSectionTemplates = [];
      }
      return this.customSectionTemplates;
    },

    async _persistCustomSectionTemplates() {
      const clean = JSON.parse(JSON.stringify(Array.isArray(this.customSectionTemplates) ? this.customSectionTemplates : []));
      try {
        await db.meta.put({ key: CUSTOM_SECTION_TEMPLATES_KEY, value: clean });
      } catch { /* fallback silencioso si IndexedDB no está disponible */ }
      try {
        ls.setJSON(CUSTOM_SECTION_TEMPLATES_KEY, clean);
      } catch { /* ignorar si excede cuota localStorage */ }
    },

    _buildSectionReuseFields(tab, includeValues = false) {
      if (!tab) return [];
      const root = this.ensureStudioPageRoot(tab);
      const rawFields = Array.isArray(root?.fields) ? root.fields : [];
      return rawFields.filter(Boolean).map((f) => this._cloneStudioFieldDeep(f, false, !includeValues));
    },

    openSectionReuseModal(tabId = null, mode = 'clone') {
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

    getSectionReuseBlockCount(tab = null) {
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
        .filter((c) => c && c.id && c.id !== activeId && c.sheetType !== 'unified')
        .filter((c) => {
          if (!q) return true;
          const hay = `${c.name || ''} ${c.basics?.fullName || ''} ${c.basics?.nickname || ''} ${c.basics?.role || ''}`
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
          return hay.includes(q);
        });
    },

    toggleSectionReuseTargetChar(charId) {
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
      const allIds = targets.map((c) => c.id);
      const allSelected = allIds.length > 0 && allIds.every((id) => this.sectionReuseSelectedCharIds.includes(id));
      if (allSelected) {
        this.sectionReuseSelectedCharIds = this.sectionReuseSelectedCharIds.filter((id) => !allIds.includes(id));
      } else {
        const merged = new Set([...this.sectionReuseSelectedCharIds, ...allIds]);
        this.sectionReuseSelectedCharIds = Array.from(merged);
      }
    },

    async saveSectionAsTemplate(tabId = null, options = null) {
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
    buildPortableSectionExport(tabId = null, options = null) {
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

    getPortableExportPreviewStats(tabId = null) {
      const pkg = this.buildPortableSectionExport(tabId);
      if (!pkg) return null;
      return {
        ...pkg.meta,
        sizeLabel: formatBytesLabel(pkg.meta.approximateSizeBytes),
        filename: sanitizePortableFilename(pkg.section.label),
      };
    },

    _triggerJsonFileDownload(filename, payload) {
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

    exportSectionAsPortableJson(tabId = null, options = null) {
      const pkg = this.buildPortableSectionExport(tabId, options);
      if (!pkg) {
        window.Alpine?.store('app')?.toast?.('No se encontró la sección para exportar.', 'warning');
        return null;
      }
      const filename = sanitizePortableFilename(pkg.section.label);
      this._triggerJsonFileDownload(filename, pkg);

      const parts = [`${pkg.meta.blockCount} bloques`];
      if (pkg.meta.lockedBlockCount > 0) parts.push(`${pkg.meta.lockedBlockCount} protegidos`);
      if (pkg.meta.embeddedAssetCount > 0) parts.push(`${pkg.meta.embeddedAssetCount} ${pkg.meta.embeddedAssetCount === 1 ? 'imagen/GIF' : 'imágenes/GIFs'}`);
      window.Alpine?.store('app')?.toast?.(`Sección exportada (${parts.join(' · ')}).`, 'success');
      return pkg;
    },

    exportPersonalTemplateAsJson(tplId) {
      const tpl = (this.customSectionTemplates || []).find((t) => t && t.id === tplId);
      if (!tpl) return null;
      const clonedFields = Array.isArray(tpl.fields)
        ? tpl.fields.filter(Boolean).map((f) => this._cloneStudioFieldDeep(f, false, false))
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
      const filename = sanitizePortableFilename(pkg.section.label);
      this._triggerJsonFileDownload(filename, pkg);
      window.Alpine?.store('app')?.toast?.(`Plantilla "${pkg.section.label}" exportada como archivo portable.`, 'success');
      return pkg;
    },

    loadPortableSectionJsonText(jsonText) {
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

    async loadPortableSectionFile(event) {
      const file = event?.target?.files?.[0];
      if (!file) return null;
      try {
        const text = typeof file.text === 'function'
          ? await file.text()
          : await new Promise((resolve, reject) => {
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
        .map((f) => this._cloneStudioFieldDeep(f, false, false));

      let createdTab = null;
      let createdTemplate = null;

      if (targetMode === 'template' || targetMode === 'both') {
        const tplFields = hydratedFields.map((f) => this._cloneStudioFieldDeep(f, false, false));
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

    async deleteCustomSectionTemplate(tplId) {
      if (!Array.isArray(this.customSectionTemplates)) return false;
      const idx = this.customSectionTemplates.findIndex((t) => t && t.id === tplId);
      if (idx === -1) return false;
      const [removed] = this.customSectionTemplates.splice(idx, 1);
      if (this.customTabForm?.template === `tpl:${tplId}`) {
        this.customTabForm.template = 'blank';
      }
      await this._persistCustomSectionTemplates();
      window.Alpine?.store('app')?.toast?.(`Plantilla "${removed?.name || 'Plantilla'}" eliminada.`, 'info');
      return true;
    },

    selectPersonalTemplateInForm(tplId) {
      const tpl = (this.customSectionTemplates || []).find((t) => t && t.id === tplId);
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

    _buildClonedCustomTabObject(sourceTab, includeValues = false, customLabel = null) {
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

    duplicateSectionInActiveCharacter(tabId = null, includeValues = null) {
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

    async cloneSectionToCharacters(tabId = null, targetCharIds = null, includeValues = null) {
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
        const targetChar = list.find((c) => c && c.id === charId);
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
            await db.characters.put(JSON.parse(JSON.stringify(targetChar)));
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

    _canContainerAcceptBlock(containerType, blockType) {
      if (!blockType) return false;
      if (containerType === 'card' || containerType === 'tabs') {
        return blockType !== 'card' && blockType !== 'toggle' && blockType !== 'tabs';
      }
      if (containerType === 'collection') {
        return !isStudioContainerType(blockType) && blockType !== 'collection';
      }
      return !isStudioContainerType(blockType);
    },

    _findContainerRecursive(list, containerId) {
      if (!Array.isArray(list)) return null;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item) continue;
        if (item.id === containerId && (isStudioContainerType(item.type) || item.type === 'collection')) {
          return { parentList: list, idx: i, container: item };
        }
        if ((item.type === 'card' || item.type === 'toggle') && Array.isArray(item.fields)) {
          const found = this._findContainerRecursive(item.fields, containerId);
          if (found) return found;
        }
        if (item.type === 'columns' && Array.isArray(item.columns)) {
          for (const pane of item.columns) {
            if (Array.isArray(pane?.fields)) {
              const found = this._findContainerRecursive(pane.fields, containerId);
              if (found) return found;
            }
          }
        }
        if (item.type === 'tabs' && Array.isArray(item.tabs)) {
          for (const pane of item.tabs) {
            if (Array.isArray(pane?.fields)) {
              const found = this._findContainerRecursive(pane.fields, containerId);
              if (found) return found;
            }
          }
        }
      }
      return null;
    },

    _resolveStudioContainerList(containerId, colIdx = null) {
      const rootFields = this.getStudioFields();
      const found = this._findContainerRecursive(rootFields, containerId);
      if (!found) return null;
      const { parentList, idx, container } = found;
      if (container.type === 'columns') {
        if (!Array.isArray(container.columns)) {
          container.columns = [createStudioColumnPane(50, []), createStudioColumnPane(50, [])];
        }
        const pane = container.columns[colIdx];
        if (!pane) return null;
        if (!Array.isArray(pane.fields)) pane.fields = [];
        return { fields: rootFields, parentList, idx, container, list: pane.fields, isColumns: true, isTabs: false };
      }
      if (container.type === 'tabs') {
        this.ensureStudioTabsPanes(container);
        const paneIdx = (typeof colIdx === 'number' && colIdx >= 0 && colIdx < container.tabs.length)
          ? colIdx
          : this.getStudioTabsActiveIndex(container);
        const pane = container.tabs[paneIdx];
        if (!pane) return null;
        if (!Array.isArray(pane.fields)) pane.fields = [];
        return { fields: rootFields, parentList, idx, container, list: pane.fields, isColumns: false, isTabs: true, paneIdx };
      }
      if (container.type === 'collection') {
        this.ensureCollectionTemplateFields(container);
        return { fields: rootFields, parentList, idx, container, list: container.templateFields, isColumns: false, isTabs: false, isCollectionTemplate: true };
      }
      if (!Array.isArray(container.fields)) container.fields = [];
      return { fields: rootFields, parentList, idx, container, list: container.fields, isColumns: false, isTabs: false };
    },

    _findStudioColumnsBlock(colBlockId) {
      const rootFields = this.getStudioFields();
      const found = this._findContainerRecursive(rootFields, colBlockId);
      if (!found || found.container.type !== 'columns') return null;
      const colBlock = found.container;
      if (!Array.isArray(colBlock.columns)) {
        colBlock.columns = [createStudioColumnPane(50, []), createStudioColumnPane(50, [])];
      }
      return { fields: found.parentList, idx: found.idx, colBlock };
    },

    _cleanupEmptyColumnAfterDragOut(fields, colBlockId, emptiedColIdx) {
      const found = this._findContainerRecursive(fields, colBlockId);
      if (!found || found.container.type !== 'columns') return { unwrapped: false };
      const parentList = found.parentList;
      const colBlockIdx = found.idx;
      const colBlock = found.container;
      if (!Array.isArray(colBlock.columns) || !colBlock.columns[emptiedColIdx]) return { unwrapped: false };
      if (Array.isArray(colBlock.columns[emptiedColIdx].fields) && colBlock.columns[emptiedColIdx].fields.length > 0) {
        return { unwrapped: false };
      }

      colBlock.columns.splice(emptiedColIdx, 1);

      if (colBlock.columns.length === 0) {
        parentList.splice(colBlockIdx, 1);
        return { unwrapped: true };
      }

      if (colBlock.columns.length === 1) {
        const remaining = (colBlock.columns[0].fields || []).filter(Boolean).map((f) => {
          f.breakAfter = false;
          if (!f.width) f.width = 'full';
          return f;
        });
        parentList.splice(colBlockIdx, 1, ...remaining);
        return { unwrapped: true };
      }

      const nextWidths = normalizeColumnWidths(colBlock.columns.map((c) => c.width));
      colBlock.columns.forEach((c, i) => {
        c.width = nextWidths[i];
      });
      return { unwrapped: false };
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
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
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
      const clone = this._cloneStudioFieldDeep(fields[index], true);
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

    // ── COLUMNAS REALES (CONTENEDOR MULTI-COLUMNA + DRAG-TO-SIDE + DIVISOR) ──
    wrapStudioFieldsInColumns(targetIdx, source, side = 'right') {
      const tab = this.getStudioTab();
      if (!tab || !source) return null;
      const root = this.ensureStudioPageRoot(tab);
      if (!root || !Array.isArray(root.fields)) return null;
      const fields = root.fields;
      if (targetIdx < 0 || targetIdx >= fields.length) return null;

      const targetField = fields[targetIdx];
      if (!targetField) return null;

      // Impedir anidar contenedores dentro de columnas o superar el máximo de 3 columnas
      if (source.kind === 'catalog' && isStudioContainerType(source.blockId)) return null;
      if (source.kind === 'root') {
        if (source.index === targetIdx || source.index < 0 || source.index >= fields.length) return null;
        if (isStudioContainerType(fields[source.index]?.type)) return null;
      }
      if (source.kind === 'column') {
        const srcPreview = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        if (!srcPreview || source.fieldIdx < 0 || source.fieldIdx >= srcPreview.list.length) return null;
        if (isStudioContainerType(srcPreview.list[source.fieldIdx]?.type)) return null;
      }
      if (targetField.type === 'toggle' || targetField.type === 'card' || targetField.type === 'tabs') return null;
      if (targetField.type === 'columns') {
        const colCount = Array.isArray(targetField.columns) ? targetField.columns.length : 0;
        if (colCount >= 3) return null;
        if (source.kind === 'column' && source.colBlockId === targetField.id) {
          const srcPane = targetField.columns[source.colIdx];
          if (!srcPane || (srcPane.fields || []).length <= 1) return null;
        }
      }

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(targetField.type === 'columns' ? 'Añadir columna' : 'Crear columnas');
      }

      const targetId = targetField.id;
      let incoming = null;

      if (source.kind === 'catalog') {
        incoming = createStudioField(source.blockId, tab.accentColor || '');
      } else if (source.kind === 'root') {
        [incoming] = fields.splice(source.index, 1);
      } else if (source.kind === 'column') {
        const srcResolved = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        if (!srcResolved || source.fieldIdx < 0 || source.fieldIdx >= srcResolved.list.length) {
          return null;
        }
        [incoming] = srcResolved.list.splice(source.fieldIdx, 1);
        if (srcResolved.isColumns && source.colBlockId !== targetId) {
          this._cleanupEmptyColumnAfterDragOut(fields, source.colBlockId, source.colIdx);
        }
      }

      if (!incoming) return null;
      incoming.breakAfter = false;

      const resolvedIdx = fields.findIndex((f) => f && f.id === targetId);
      if (resolvedIdx === -1) return null;
      const resolvedTarget = fields[resolvedIdx];

      if (resolvedTarget.type === 'columns') {
        if (!Array.isArray(resolvedTarget.columns)) {
          resolvedTarget.columns = [createStudioColumnPane(50, []), createStudioColumnPane(50, [])];
        }
        const newPane = createStudioColumnPane(33, [incoming]);
        if (side === 'left') {
          resolvedTarget.columns.unshift(newPane);
        } else {
          resolvedTarget.columns.push(newPane);
        }
        const eqWidths = getEqualColumnWidths(resolvedTarget.columns.length);
        resolvedTarget.columns.forEach((p, i) => {
          p.width = eqWidths[i];
        });
      } else {
        resolvedTarget.breakAfter = false;
        const colBlock = createStudioField('columns', tab.accentColor || '');
        colBlock.columns[0].fields = side === 'left' ? [incoming] : [resolvedTarget];
        colBlock.columns[1].fields = side === 'left' ? [resolvedTarget] : [incoming];
        fields.splice(resolvedIdx, 1, colBlock);
      }

      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      return incoming.id;
    },

    insertStudioColumnField(colBlockId, colIdx, blockId = 'textarea', afterFieldIdx = null) {
      const tab = this.getStudioTab();
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!tab || !resolved) return null;
      if (!this._canContainerAcceptBlock(resolved.container.type, blockId)) return null;

      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(resolved.isColumns ? 'Añadir bloque en columna' : 'Añadir bloque en contenedor');
      }

      if (resolved.container.type === 'toggle' && resolved.container.collapsed) {
        resolved.container.collapsed = false;
      }

      const field = createStudioField(blockId, tab.accentColor || '');
      field.breakAfter = false;
      if (afterFieldIdx === -1) {
        resolved.list.splice(0, 0, field);
      } else if (afterFieldIdx !== null && afterFieldIdx >= 0 && afterFieldIdx < resolved.list.length) {
        resolved.list.splice(afterFieldIdx + 1, 0, field);
      } else {
        resolved.list.push(field);
      }
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },

    setStudioContainerChildWidth(colBlockId, colIdx, fieldIdx, width) {
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!resolved || !resolved.list[fieldIdx]) return;
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar proporción del bloque');
      }
      resolved.list[fieldIdx].width = width;
      this.scheduleAutoSave();
    },

    replaceStudioColumnField(colBlockId, colIdx, fieldIdx, blockId = 'textarea') {
      const tab = this.getStudioTab();
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!tab || !resolved) return null;
      if (!this._canContainerAcceptBlock(resolved.container.type, blockId)) return null;
      if (fieldIdx < 0 || fieldIdx >= resolved.list.length) {
        return this.insertStudioColumnField(colBlockId, colIdx, blockId, null);
      }

      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar tipo de bloque');
      }

      const field = createStudioField(blockId, tab.accentColor || '');
      field.breakAfter = false;
      resolved.list.splice(fieldIdx, 1, field);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },

    duplicateStudioColumnField(colBlockId, colIdx, fieldIdx) {
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!resolved || fieldIdx < 0 || fieldIdx >= resolved.list.length) return;

      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Duplicar bloque');
      }

      const clone = this._cloneStudioFieldDeep(resolved.list[fieldIdx], true);
      resolved.list.splice(fieldIdx + 1, 0, clone);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },

    removeStudioColumnField(colBlockId, colIdx, fieldIdx, silent = false) {
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!resolved || fieldIdx < 0 || fieldIdx >= resolved.list.length) return;

      if (!silent) {
        if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
        if (typeof this.pushUndoSnapshot === 'function') {
          this.pushUndoSnapshot('Eliminar bloque');
        }
      }

      resolved.list.splice(fieldIdx, 1);
      this.scheduleAutoSave();
      if (!silent) {
        window.Alpine?.store('app')?.toast?.('Bloque eliminado.', 'info', {
          label: 'DESHACER (Ctrl+Z)',
          onClick: () => this.undo(),
          duration: 5000,
        });
      }
    },

    moveStudioBlockToColumn(source, targetColBlockId, targetColIdx, targetFieldIdx = null, pos = 'end') {
      const tab = this.getStudioTab();
      if (!tab || !source) return null;
      const targetResolved = this._resolveStudioContainerList(targetColBlockId, targetColIdx);
      if (!targetResolved) return null;

      if (source.kind === 'catalog' && !this._canContainerAcceptBlock(targetResolved.container.type, source.blockId)) return null;
      if (source.kind === 'root') {
        if (source.index < 0 || source.index >= targetResolved.fields.length) return null;
        const srcRootField = targetResolved.fields[source.index];
        if (!srcRootField || srcRootField.id === targetResolved.container.id) return null;
        if (!this._canContainerAcceptBlock(targetResolved.container.type, srcRootField.type)) return null;
      }
      if (source.kind === 'column') {
        const srcCheck = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        const srcChild = srcCheck?.list?.[source.fieldIdx];
        if (!srcChild || srcChild.id === targetResolved.container.id) return null;
        if (!this._canContainerAcceptBlock(targetResolved.container.type, srcChild.type)) return null;
      }

      const normTargetCol = targetResolved.isTabs
        ? targetResolved.paneIdx
        : (targetResolved.isColumns ? targetColIdx : null);
      const normSrcCol = source.kind === 'column' ? (source.colIdx ?? null) : null;

      // Reordenado dentro del mismo contenedor/columna
      if (source.kind === 'column' && source.colBlockId === targetColBlockId && normSrcCol === normTargetCol) {
        const list = targetResolved.list;
        if (source.fieldIdx < 0 || source.fieldIdx >= list.length) return null;
        const rawInsert = targetFieldIdx === null || pos === 'end'
          ? list.length
          : (pos === 'before' ? targetFieldIdx : targetFieldIdx + 1);
        const destIdx = rawInsert > source.fieldIdx ? rawInsert - 1 : rawInsert;
        if (destIdx === source.fieldIdx) return list[source.fieldIdx]?.id || null;

        if (typeof this.pushUndoSnapshot === 'function') {
          this.pushUndoSnapshot('Mover bloque');
        }
        const [moved] = list.splice(source.fieldIdx, 1);
        list.splice(destIdx, 0, moved);
        this.scheduleAutoSave();
        setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
        return moved?.id || null;
      }

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(source.kind === 'catalog' ? 'Añadir bloque en contenedor' : 'Mover bloque');
      }

      const targetListWasEmpty = targetResolved.list.length === 0;
      const sameColBlock = source.kind === 'column' && source.colBlockId === targetColBlockId && targetResolved.isColumns;
      let movingField = null;
      let srcWasColumns = false;

      if (source.kind === 'catalog') {
        movingField = createStudioField(source.blockId, tab.accentColor || '');
      } else if (source.kind === 'root') {
        [movingField] = targetResolved.fields.splice(source.index, 1);
      } else if (source.kind === 'column') {
        const srcResolved = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        if (!srcResolved || source.fieldIdx < 0 || source.fieldIdx >= srcResolved.list.length) {
          return null;
        }
        srcWasColumns = srcResolved.isColumns;
        [movingField] = srcResolved.list.splice(source.fieldIdx, 1);
      }

      if (!movingField) return null;
      movingField.breakAfter = false;

      if (targetResolved.container.type === 'toggle' && targetResolved.container.collapsed) {
        targetResolved.container.collapsed = false;
      }
      if (targetResolved.isTabs && targetResolved.container.tabs?.[targetResolved.paneIdx]) {
        targetResolved.container.activeTabId = targetResolved.container.tabs[targetResolved.paneIdx].id;
      }

      if (targetFieldIdx === null || pos === 'end' || targetFieldIdx < 0 || targetFieldIdx >= targetResolved.list.length) {
        targetResolved.list.push(movingField);
      } else {
        const insertAt = pos === 'before' ? targetFieldIdx : targetFieldIdx + 1;
        targetResolved.list.splice(insertAt, 0, movingField);
      }

      // Al sacar el último bloque de una columna, disolver la columna vacía salvo si se movió a una columna vacía hermana
      if (source.kind === 'column' && srcWasColumns) {
        const shouldCleanup = !(sameColBlock && targetListWasEmpty);
        if (shouldCleanup) {
          this._cleanupEmptyColumnAfterDragOut(targetResolved.fields, source.colBlockId, source.colIdx);
        }
      }

      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      return movingField.id;
    },

    moveStudioColumnBlockToRoot(colBlockId, colIdx, fieldIdx, targetRootIdx = null, pos = 'after') {
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!resolved || fieldIdx < 0 || fieldIdx >= resolved.list.length) return null;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Mover bloque');
      }

      const fields = resolved.fields;
      const targetId = targetRootIdx !== null && targetRootIdx >= 0 && targetRootIdx < fields.length
        ? fields[targetRootIdx]?.id
        : null;
      const wasTargetingOwnColumns = resolved.isColumns && targetId === colBlockId;
      const ownColumnsIdxBefore = resolved.idx;

      const [moved] = resolved.list.splice(fieldIdx, 1);
      moved.breakAfter = false;

      // Limpiar la columna de origen si quedó vacía tras arrastrar fuera su último bloque
      if (resolved.isColumns) {
        this._cleanupEmptyColumnAfterDragOut(fields, colBlockId, colIdx);
      }

      let insertIdx = fields.length;
      if (targetId) {
        const resolvedIdx = fields.findIndex((f) => f && f.id === targetId);
        if (resolvedIdx !== -1) {
          insertIdx = pos === 'before' ? resolvedIdx : resolvedIdx + 1;
        } else if (wasTargetingOwnColumns) {
          insertIdx = pos === 'before'
            ? Math.min(ownColumnsIdxBefore, fields.length)
            : Math.min(ownColumnsIdxBefore + 1, fields.length);
        }
      }

      fields.splice(insertIdx, 0, moved);
      this._applySmartRowBreak(fields, insertIdx);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      return moved.id;
    },

    addColumnToColumnsBlock(colBlockId) {
      const found = this._findStudioColumnsBlock(colBlockId);
      if (!found || found.colBlock.columns.length >= 3) return false;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir columna');
      }

      found.colBlock.columns.push(createStudioColumnPane(33, []));
      const eq = getEqualColumnWidths(found.colBlock.columns.length);
      found.colBlock.columns.forEach((p, i) => {
        p.width = eq[i];
      });
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return true;
    },

    removeColumnFromColumnsBlock(colBlockId, colIdx) {
      const found = this._findStudioColumnsBlock(colBlockId);
      if (!found) return false;
      const cols = found.colBlock.columns;
      if (colIdx < 0 || colIdx >= cols.length) return false;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Quitar columna');
      }

      const [removed] = cols.splice(colIdx, 1);
      const rescued = Array.isArray(removed?.fields) ? removed.fields.filter(Boolean) : [];
      if (rescued.length > 0 && cols.length > 0) {
        const neighborIdx = Math.min(colIdx, cols.length - 1);
        if (!Array.isArray(cols[neighborIdx].fields)) cols[neighborIdx].fields = [];
        cols[neighborIdx].fields.push(...rescued);
      }

      if (cols.length <= 1) {
        const promoted = cols[0] && Array.isArray(cols[0].fields) ? cols[0].fields.filter(Boolean) : [];
        promoted.forEach((f) => {
          f.breakAfter = false;
        });
        found.fields.splice(found.idx, 1, ...promoted);
      } else {
        const nextWidths = normalizeColumnWidths(cols.map((c) => c.width));
        cols.forEach((c, i) => {
          c.width = nextWidths[i];
        });
      }

      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return true;
    },

    setColumnsBlockWidths(colBlockId, widths, skipUndo = false) {
      const found = this._findStudioColumnsBlock(colBlockId);
      if (!found || !Array.isArray(widths) || widths.length !== found.colBlock.columns.length) return;

      if (!skipUndo && typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Ajustar ancho de columnas');
      }

      const normalized = normalizeColumnWidths(widths);
      found.colBlock.columns.forEach((c, i) => {
        c.width = normalized[i];
      });
      this.scheduleAutoSave();
    },

    resetColumnsBlockWidths(colBlockId) {
      const found = this._findStudioColumnsBlock(colBlockId);
      if (!found) return;
      this.setColumnsBlockWidths(colBlockId, getEqualColumnWidths(found.colBlock.columns.length), false);
    },

    unwrapStudioContainer(containerId) {
      const rootFields = this.getStudioFields();
      const found = this._findContainerRecursive(rootFields, containerId);
      if (!found || !isStudioContainerType(found.container?.type)) return;
      const { parentList: fields, idx, container } = found;

      if (typeof this.pushUndoSnapshot === 'function') {
        const msg = container.type === 'columns'
          ? 'Desagrupar columnas'
          : container.type === 'toggle'
            ? 'Desagrupar acordeón'
            : container.type === 'tabs'
              ? 'Desagrupar pestañas'
              : 'Desagrupar tarjeta';
        this.pushUndoSnapshot(msg);
      }

      const flattened = [];
      if (container.type === 'columns' && Array.isArray(container.columns)) {
        for (const pane of container.columns) {
          if (pane && Array.isArray(pane.fields)) {
            for (const child of pane.fields) {
              if (!child) continue;
              child.breakAfter = false;
              flattened.push(child);
            }
          }
        }
      } else if (container.type === 'tabs' && Array.isArray(container.tabs)) {
        for (const pane of container.tabs) {
          if (pane && Array.isArray(pane.fields)) {
            for (const child of pane.fields) {
              if (!child) continue;
              child.breakAfter = false;
              flattened.push(child);
            }
          }
        }
      } else if (Array.isArray(container.fields)) {
        for (const child of container.fields) {
          if (!child) continue;
          child.breakAfter = false;
          flattened.push(child);
        }
      }

      fields.splice(idx, 1, ...flattened);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },

    unwrapColumnsBlock(colBlockId) {
      return this.unwrapStudioContainer(colBlockId);
    },

    toggleStudioAccordion(field) {
      if (!field || field.type !== 'toggle') return;
      field.collapsed = !field.collapsed;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },

    setStudioCardColor(field, color = '') {
      if (!field || field.type !== 'card') return;
      const next = String(color || '');
      if ((field.cardColor || '') === next) return;
      const now = Date.now();
      const isBurst = this._lastCardColorUndoId === field.id && (now - (this._lastCardColorUndoTs || 0)) < 800;
      if (!isBurst && typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar color de tarjeta');
      }
      this._lastCardColorUndoId = field.id;
      this._lastCardColorUndoTs = now;
      field.cardColor = next;
      this.scheduleAutoSave();
    },

    // ── CONTENEDOR DE SUB-PESTAÑAS / FASES INTERNAS (TABS) ──────────
    ensureStudioTabsPanes(field) {
      if (!field || field.type !== 'tabs') return [];
      if (!Array.isArray(field.tabs) || field.tabs.length === 0) {
        const first = createStudioTabPane('Base', []);
        const second = createStudioTabPane('Fase 2', []);
        field.tabs = [first, second];
        field.activeTabId = first.id;
      }
      for (let i = 0; i < field.tabs.length; i++) {
        const pane = field.tabs[i];
        if (!pane || typeof pane !== 'object') {
          field.tabs[i] = createStudioTabPane(`Fase ${i + 1}`, []);
        } else {
          if (!pane.id) pane.id = `tpane_${crypto.randomUUID().slice(0, 6)}`;
          if (!Array.isArray(pane.fields)) pane.fields = [];
        }
      }
      if (!field.activeTabId || !field.tabs.some((p) => p && p.id === field.activeTabId)) {
        field.activeTabId = field.tabs[0].id;
      }
      return field.tabs;
    },

    getStudioTabsActiveIndex(field) {
      const panes = this.ensureStudioTabsPanes(field);
      if (panes.length === 0) return 0;
      const idx = panes.findIndex((p) => p && p.id === field.activeTabId);
      return idx >= 0 ? idx : 0;
    },

    getStudioTabsActivePane(field) {
      const panes = this.ensureStudioTabsPanes(field);
      if (panes.length === 0) return null;
      return panes[this.getStudioTabsActiveIndex(field)] || panes[0];
    },

    selectStudioTabPane(field, paneId) {
      const panes = this.ensureStudioTabsPanes(field);
      if (!panes.some((p) => p && p.id === paneId)) return;
      if (field.activeTabId === paneId) return;
      field.activeTabId = paneId;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },

    addStudioTabPane(field, label = '') {
      const panes = this.ensureStudioTabsPanes(field);
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir sub-pestaña');
      }
      const nextLabel = String(label || '').trim() || `Fase ${panes.length + 1}`;
      const newPane = createStudioTabPane(nextLabel, []);
      panes.push(newPane);
      field.activeTabId = newPane.id;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return newPane.id;
    },

    duplicateStudioTabPane(field, paneIdx) {
      const panes = this.ensureStudioTabsPanes(field);
      if (paneIdx < 0 || paneIdx >= panes.length) return null;
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Duplicar sub-pestaña');
      }
      const src = panes[paneIdx];
      const clonedFields = Array.isArray(src.fields)
        ? src.fields.filter(Boolean).map((child) => this._cloneStudioFieldDeep(child, false, false))
        : [];
      const newPane = createStudioTabPane(`${src.label || 'Fase'} (copia)`, clonedFields);
      panes.splice(paneIdx + 1, 0, newPane);
      field.activeTabId = newPane.id;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return newPane.id;
    },

    moveStudioTabPane(field, paneIdx, delta = 0) {
      const panes = this.ensureStudioTabsPanes(field);
      const targetIdx = paneIdx + delta;
      if (paneIdx < 0 || paneIdx >= panes.length || targetIdx < 0 || targetIdx >= panes.length || paneIdx === targetIdx) {
        return false;
      }
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Reordenar sub-pestañas');
      }
      const [moved] = panes.splice(paneIdx, 1);
      panes.splice(targetIdx, 0, moved);
      this.scheduleAutoSave();
      return true;
    },

    removeStudioTabPane(field, paneIdx) {
      const panes = this.ensureStudioTabsPanes(field);
      if (panes.length <= 1 || paneIdx < 0 || paneIdx >= panes.length) return false;
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar sub-pestaña');
      }
      const [removed] = panes.splice(paneIdx, 1);
      if (field.activeTabId === removed?.id) {
        const nextIdx = Math.min(paneIdx, panes.length - 1);
        field.activeTabId = panes[nextIdx]?.id || panes[0]?.id || '';
      }
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast?.('Pestaña eliminada.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 5000,
      });
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return true;
    },

    setStudioTabsStyle(field, style = 'underline') {
      if (!field || field.type !== 'tabs') return;
      const next = style === 'pills' ? 'pills' : 'underline';
      if ((field.tabsStyle || 'underline') === next) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar estilo de pestañas');
      }
      field.tabsStyle = next;
      this.scheduleAutoSave();
    },

    setStudioTabsColor(field, color = '') {
      if (!field || field.type !== 'tabs') return;
      const next = String(color || '');
      if ((field.tabsColor || '') === next) return;
      const now = Date.now();
      const isBurst = this._lastTabsColorUndoId === field.id && (now - (this._lastTabsColorUndoTs || 0)) < 800;
      if (!isBurst && typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar color de pestañas');
      }
      this._lastTabsColorUndoId = field.id;
      this._lastTabsColorUndoTs = now;
      field.tabsColor = next;
      this.scheduleAutoSave();
    },

    setStudioTabsIcon(field, iconId = 'folder-kanban') {
      if (!field || field.type !== 'tabs') return;
      this.pushStudioUndoSnapshot('Cambiar ícono de pestañas');
      field.tabsIcon = String(iconId || 'folder-kanban');
      field.tabsCustomIconUrl = '';
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },

    async uploadStudioTabsIcon(event, field) {
      const file = event?.target?.files?.[0];
      if (!file || !field || field.type !== 'tabs') return;
      if (!file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast?.('Selecciona una imagen o GIF válido.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      try {
        this.pushStudioUndoSnapshot('Cambiar ícono propio de pestañas');
        if (file.type === 'image/gif') {
          const dataUrl = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ''));
            r.onerror = reject;
            r.readAsDataURL(file);
          });
          field.tabsCustomIconUrl = dataUrl;
        } else {
          const { dataUrl } = await compressImageWithStats(file, 160, 160);
          field.tabsCustomIconUrl = dataUrl;
        }
        this.scheduleAutoSave();
      } catch (e) {
        console.error('[customTabs] Error cargando ícono de pestañas:', e);
        window.Alpine?.store('app')?.toast?.('No se pudo cargar el ícono.', 'error');
      } finally {
        if (event?.target) event.target.value = '';
      }
    },

    clearStudioTabsCustomIcon(field) {
      if (!field || field.type !== 'tabs') return;
      this.pushStudioUndoSnapshot('Quitar ícono propio de pestañas');
      field.tabsCustomIconUrl = '';
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },

    getStudioCardIcons() {
      return STUDIO_CARD_ICONS;
    },

    setStudioCardIcon(field, iconId = 'box') {
      if (!field || field.type !== 'card') return;
      this.pushStudioUndoSnapshot('Cambiar ícono de tarjeta');
      field.cardIcon = String(iconId || 'box');
      field.cardCustomIconUrl = '';
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },

    async uploadStudioCardIcon(event, field) {
      const file = event?.target?.files?.[0];
      if (!file || !field || field.type !== 'card') return;
      if (!file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast?.('Selecciona una imagen o GIF válido.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      try {
        this.pushStudioUndoSnapshot('Cambiar ícono propio de tarjeta');
        if (file.type === 'image/gif') {
          const dataUrl = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ''));
            r.onerror = reject;
            r.readAsDataURL(file);
          });
          field.cardCustomIconUrl = dataUrl;
        } else {
          const { dataUrl } = await compressImageWithStats(file, 160, 160);
          field.cardCustomIconUrl = dataUrl;
        }
        this.scheduleAutoSave();
      } catch (e) {
        console.error('[customTabs] Error cargando ícono de tarjeta:', e);
        window.Alpine?.store('app')?.toast?.('No se pudo cargar el ícono.', 'error');
      } finally {
        if (event?.target) event.target.value = '';
      }
    },

    clearStudioCardCustomIcon(field) {
      if (!field || field.type !== 'card') return;
      this.pushStudioUndoSnapshot('Quitar ícono propio');
      field.cardCustomIconUrl = '';
      if (!field.cardIcon) field.cardIcon = 'box';
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },

    setStudioCardStyle(field, style = 'framed') {
      if (!field || field.type !== 'card') return;
      this.pushStudioUndoSnapshot('Cambiar estilo de tarjeta');
      field.cardStyle = ['framed', 'transparent', 'section'].includes(style) ? style : 'framed';
      this.scheduleAutoSave();
    },

    setStudioCardBarSide(field, side = 'left') {
      if (!field || field.type !== 'card') return;
      this.pushStudioUndoSnapshot('Cambiar barra de acento de tarjeta');
      field.cardBarSide = ['left', 'top', 'none'].includes(side) ? side : 'left';
      this.scheduleAutoSave();
    },

    // ── BARRAS DE ACENTO Y SEPARADORES DE COLOR ──────────────────────
    setStudioBarColor(field, color = '') {
      if (!field) return;
      const next = String(color || '');
      if ((field.barColor || '') === next) return;
      const now = Date.now();
      const isBurst = this._lastBarColorUndoId === field.id && (now - (this._lastBarColorUndoTs || 0)) < 800;
      if (!isBurst) {
        this.pushStudioUndoSnapshot('Cambiar color de barra');
      }
      this._lastBarColorUndoId = field.id;
      this._lastBarColorUndoTs = now;
      field.barColor = next;
      this.scheduleAutoSave();
    },

    setStudioBarThickness(field, px = 2) {
      if (!field) return;
      this.pushStudioUndoSnapshot('Cambiar grosor de barra');
      field.barThickness = Math.max(1, Math.min(8, Number(px) || 2));
      this.scheduleAutoSave();
    },

    setStudioBarStyle(field, style = 'solid') {
      if (!field) return;
      this.pushStudioUndoSnapshot('Cambiar estilo de barra');
      field.barStyle = ['solid', 'gradient', 'dashed'].includes(style) ? style : 'solid';
      this.scheduleAutoSave();
    },

    toggleStudioBarOrientation(field) {
      if (!field) return;
      this.pushStudioUndoSnapshot('Cambiar orientación de barra');
      field.barOrientation = (field.barOrientation || 'horizontal') === 'horizontal' ? 'vertical' : 'horizontal';
      this.scheduleAutoSave();
    },

    // ── VÍNCULOS @FICHA COMPOSABLES SOBRE BLOQUES DE TEXTO ───────────
    supportsCharLinksAttachment(field) {
      return Boolean(field && ['input', 'textarea', 'callout'].includes(field.type));
    },

    enableFieldCharLinks(field, enabled = true) {
      if (!this.supportsCharLinksAttachment(field)) return false;
      this.pushStudioUndoSnapshot(enabled ? 'Activar vínculos @ficha' : 'Desactivar vínculos @ficha');
      field.enableCharLinks = Boolean(enabled);
      if (!Array.isArray(field.links)) field.links = [];
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return true;
    },

    attachCharLinkToField(targetField, source = null) {
      if (!this.supportsCharLinksAttachment(targetField)) return false;
      this.pushStudioUndoSnapshot('Añadir vínculos @ficha al bloque');
      targetField.enableCharLinks = true;
      if (!Array.isArray(targetField.links)) targetField.links = [];

      // Si se arrastró un bloque char_link existente desde el lienzo, fusionar sus vínculos y quitar el bloque origen
      if (source && source.kind === 'root') {
        const fields = this.getStudioFields();
        const src = fields[source.index];
        if (src && src.type === 'char_link' && src.id !== targetField.id) {
          if (Array.isArray(src.links)) {
            for (const l of src.links) {
              if (l && l.charId && !targetField.links.some((ex) => ex.charId === l.charId)) {
                targetField.links.push({ ...l });
              }
            }
          }
          fields.splice(source.index, 1);
        }
      } else if (source && source.kind === 'column') {
        const srcRes = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        const src = srcRes?.list?.[source.fieldIdx];
        if (src && src.type === 'char_link' && src.id !== targetField.id) {
          if (Array.isArray(src.links)) {
            for (const l of src.links) {
              if (l && l.charId && !targetField.links.some((ex) => ex.charId === l.charId)) {
                targetField.links.push({ ...l });
              }
            }
          }
          srcRes.list.splice(source.fieldIdx, 1);
          if (srcRes.isColumns) {
            this._cleanupEmptyColumnAfterDragOut(srcRes.fields, source.colBlockId, source.colIdx);
          }
        }
      }

      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast?.('Vínculos @ficha activados en este bloque.', 'success', 2200);
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return true;
    },

    insertCharMentionInFieldText(field, charId, replaceTrailingQuery = false) {
      if (!field || !charId) return false;
      const target = this.resolveStudioLinkedChar(charId);
      if (!target) return false;
      const displayName = target.basics?.fullName || target.name || 'Personaje';
      if (!Array.isArray(field.links)) field.links = [];
      if (!field.links.some((l) => l && l.charId === charId)) {
        field.links.push({
          id: `clnk_${crypto.randomUUID().slice(0, 6)}`,
          charId,
          fallbackName: displayName,
          note: '',
        });
      }
      if (replaceTrailingQuery) {
        const cur = String(field.value || '');
        if (/(^|\s)@[^\s@]*$/.test(cur)) {
          field.value = cur.replace(/(^|\s)@[^\s@]*$/, `$1@${displayName} `);
        } else {
          field.value = cur ? `${cur} @${displayName}` : `@${displayName}`;
        }
        // Sincronizar también si el foco sigue dentro de un .rich-text-editor (evita que blur borre la mención)
        if (typeof document !== 'undefined' && document.activeElement?.classList?.contains('rich-text-editor')) {
          const activeRich = document.activeElement;
          const compTa = activeRich._companionTextarea;
          if (compTa) {
            compTa.value = field.value;
            activeRich.innerHTML = formatRichText(field.value);
            activeRich.classList.toggle('is-empty', !field.value.trim());
            try {
              const r = document.createRange();
              r.selectNodeContents(activeRich);
              r.collapse(false);
              const sel = window.getSelection();
              sel?.removeAllRanges();
              sel?.addRange(r);
            } catch { /* ignorar */ }
          }
        }
      }
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return true;
    },

    toggleStudioCardHeader(field) {
      if (!field || field.type !== 'card') return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Alternar cabecera de tarjeta');
      }
      field.showHeader = field.showHeader === false;
      this.scheduleAutoSave();
    },

    toggleStudioCardProgress(field) {
      if (!field || field.type !== 'card') return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Alternar contador de progreso');
      }
      field.showProgress = !field.showProgress;
      this.scheduleAutoSave();
    },

    getStudioCardProgress(cardField) {
      if (!cardField || !Array.isArray(cardField.fields)) return { filled: 0, total: 0, percent: 0 };
      const isVal = (v) => v !== null && v !== undefined && String(v).trim() !== '';
      let total = 0;
      let filled = 0;
      for (const f of flattenStudioFields(cardField.fields)) {
        if (!f || ['divider', 'spacer', 'heading'].includes(f.type) || (f.type === 'accent_bar' && (f.barOrientation || 'horizontal') !== 'vertical')) continue;
        total++;
        if (f.type === 'stat') {
          if (Number(f.current) > 0) filled++;
        } else if (f.type === 'number' || f.type === 'scale' || f.type === 'rating') {
          if (f.value !== '' && f.value !== null && f.value !== undefined && Number(f.value) !== 0) filled++;
        } else if (f.type === 'time_cost') {
          if (isVal(f.td) || isVal(f.cd) || isVal(f.cost)) filled++;
        } else if (f.type === 'checklist' || f.type === 'ranking') {
          if ((f.items || []).some((it) => isVal(it?.text))) filled++;
        } else if (f.type === 'collection' || f.type === 'gallery') {
          if ((f.items || []).length > 0) filled++;
        } else if (f.type === 'color_palette') {
          if ((f.swatches || []).length > 0) filled++;
        } else if (f.type === 'char_link') {
          if ((f.links || []).length > 0) filled++;
        } else if (isVal(f.value) || (Array.isArray(f.links) && f.links.length > 0)) {
          filled++;
        }
      }
      const percent = total > 0 ? Math.round((filled / total) * 100) : 0;
      return { filled, total, percent };
    },

    // Agrupa los bloques raíz de Ficha B para que cada Tarjeta de grupo (card)
    // se renderice como una .form-card independiente con separación real de fondo (igual a las secciones del sistema).
    getSheetRenderGroups(block) {
      const list = Array.isArray(block?.fields) ? block.fields.filter(Boolean) : [];
      if (list.length === 0) return [];
      const groups = [];
      let looseBuf = [];
      let cardsBuf = [];

      const flushLoose = () => {
        if (looseBuf.length > 0) {
          groups.push({ id: `grp_loose_${looseBuf[0].id || groups.length}`, kind: 'loose', fields: looseBuf });
          looseBuf = [];
        }
      };
      const flushCards = () => {
        if (cardsBuf.length > 0) {
          groups.push({ id: `grp_cards_${cardsBuf[0].id || groups.length}`, kind: 'cards', fields: cardsBuf });
          cardsBuf = [];
        }
      };

      for (const f of list) {
        if (f.type === 'card' || f.type === 'tabs') {
          flushLoose();
          cardsBuf.push(f);
        } else if (
          f.type === 'columns' &&
          Array.isArray(f.columns) &&
          f.columns.some(col => Array.isArray(col?.fields) && col.fields.some(cf => cf?.type === 'card'))
        ) {
          flushLoose();
          flushCards();
          groups.push({ id: `grp_colcards_${f.id || groups.length}`, kind: 'columns_cards', field: f });
        } else {
          flushCards();
          looseBuf.push(f);
        }
      }
      flushLoose();
      flushCards();
      return groups;
    },

    // ── COLORES SEMÁNTICOS POR OPCIÓN EN ETIQUETAS (badge_select) ────
    getFieldTagColor(field, option) {
      if (!field || !option || !field.optionColors || typeof field.optionColors !== 'object') return '';
      return String(field.optionColors[option] || '');
    },

    cycleFieldTagColor(field, option) {
      if (!field || !option) return;
      const palette = ['', '#10b981', '#38bdf8', '#f59e0b', '#f97316', '#f43f5e', '#a855f7'];
      if (!field.optionColors || typeof field.optionColors !== 'object') field.optionColors = {};
      const cur = String(field.optionColors[option] || '');
      const idx = palette.indexOf(cur);
      const next = palette[(idx + 1) % palette.length];
      if (next) field.optionColors[option] = next;
      else delete field.optionColors[option];
      this.scheduleAutoSave();
    },

    // ── ESCALA DISCRETA (1-5) VS EJE CONTINUO (0-100%) ───────────────
    toggleScaleMode(field) {
      if (!field || field.type !== 'scale') return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar modo de escala');
      }
      if ((field.mode || 'discrete') === 'continuous') {
        field.mode = 'discrete';
        field.min = 1;
        field.max = 5;
        field.value = Math.max(1, Math.min(5, Math.round((Number(field.value) || 50) / 25) + 1));
      } else {
        field.mode = 'continuous';
        field.min = 0;
        field.max = 100;
        const cur = Number(field.value) || 3;
        field.value = cur <= 5 ? Math.round(((cur - 1) / 4) * 100) : Math.max(0, Math.min(100, cur));
      }
      this.scheduleAutoSave();
    },

    // ── BLOQUE: PALETA CROMÁTICA (color_palette) ─────────────────────
    syncColorPaletteSummary(field) {
      if (!field) return;
      const list = Array.isArray(field.swatches) ? field.swatches : [];
      field.value = list
        .map((s) => `${(s.label || 'Color').trim()} (${(s.hex || '#C8AA6E').toUpperCase()})`)
        .join(', ');
    },

    addColorSwatch(field, label = '', hex = '#C8AA6E') {
      if (!field) return null;
      if (!Array.isArray(field.swatches)) field.swatches = [];
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir color a paleta');
      }
      const defaults = ['#C8AA6E', '#38bdf8', '#10b981', '#a855f7', '#f43f5e', '#f59e0b'];
      const chosenHex = hex || defaults[field.swatches.length % defaults.length];
      const sw = {
        id: `sw_${crypto.randomUUID().slice(0, 6)}`,
        label: String(label || '').trim() || `Tono ${field.swatches.length + 1}`,
        hex: chosenHex,
      };
      field.swatches.push(sw);
      this.syncColorPaletteSummary(field);
      this.scheduleAutoSave();
      return sw.id;
    },

    removeColorSwatch(field, swatchId) {
      if (!field || !Array.isArray(field.swatches)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Quitar color de paleta');
      }
      field.swatches = field.swatches.filter((s) => s && s.id !== swatchId);
      this.syncColorPaletteSummary(field);
      this.scheduleAutoSave();
    },

    copyStudioColorHex(hex) {
      const clean = String(hex || '').trim().toUpperCase();
      if (!clean) return;
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(clean).catch(() => {});
      }
      window.Alpine?.store('app')?.toast?.(`Color ${clean} copiado.`, 'info', 1800);
    },

    // ── BLOQUE: VÍNCULO A FICHA DEL ARCHIVO (char_link) ──────────────
    resolveStudioLinkedChar(charId) {
      if (!charId) return null;
      const list = Array.isArray(this.list) ? this.list : [];
      return list.find((c) => c && c.id === charId) || null;
    },

    getStudioCharLinkCandidates(field, query = '') {
      const list = Array.isArray(this.list) ? this.list : [];
      const activeId = this.active?.id || this.activeId;
      const linkedIds = new Set((Array.isArray(field?.links) ? field.links : []).map((l) => l.charId));
      const q = String(query || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      return list
        .filter((c) => c && c.id && c.id !== activeId && !linkedIds.has(c.id))
        .filter((c) => {
          if (!q) return true;
          const hay = `${c.name || ''} ${c.basics?.fullName || ''} ${c.basics?.nickname || ''} ${c.basics?.role || ''}`
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
          return hay.includes(q);
        })
        .slice(0, 14);
    },

    syncCharLinksSummary(field) {
      if (!field) return;
      const links = Array.isArray(field.links) ? field.links : [];
      field.value = links
        .map((l) => {
          const ch = this.resolveStudioLinkedChar(l.charId);
          const name = ch?.basics?.fullName || ch?.name || l.fallbackName || 'Personaje';
          return l.note ? `${name} (${l.note})` : name;
        })
        .join(', ');
    },

    addStudioCharLink(field, charId, note = '') {
      if (!field || !charId) return false;
      if (!Array.isArray(field.links)) field.links = [];
      if (field.links.some((l) => l.charId === charId)) return false;
      const ch = this.resolveStudioLinkedChar(charId);
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Vincular ficha');
      }
      field.links.push({
        id: `lnk_${crypto.randomUUID().slice(0, 6)}`,
        charId,
        fallbackName: ch?.basics?.fullName || ch?.name || 'Personaje',
        note: String(note || '').trim(),
      });
      this.syncCharLinksSummary(field);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return true;
    },

    removeStudioCharLink(field, charId) {
      if (!field || !Array.isArray(field.links)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Desvincular ficha');
      }
      field.links = field.links.filter((l) => l && l.charId !== charId);
      this.syncCharLinksSummary(field);
      this.scheduleAutoSave();
    },

    openStudioLinkedChar(charId) {
      if (!charId || !this.resolveStudioLinkedChar(charId)) return;
      if (this.studioOpen) this.closeSectionStudio();
      if (typeof this.openCharacterSheet === 'function') {
        this.openCharacterSheet(charId);
      }
    },

    // ── BLOQUE: COLECCIÓN / TARJETAS REPETIBLES MODULARES (collection) ──
    ensureCollectionTemplateFields(field) {
      if (!field) return [];
      if (Array.isArray(field.templateFields)) return field.templateFields;
      // Migración automática limpia desde colecciones antiguas basadas en schema
      const schema = field.schema || { showImage: true, showTag: true, showSubtitle: true, showDescription: true, showTimeCost: false, showCounter: false };
      const ph = field.itemPlaceholders || {};
      const built = [];
      if (schema.showTag) {
        const opts = Array.isArray(field.tagPresets) && field.tagPresets.length ? [...field.tagPresets] : ['Activa', 'Pasiva', 'Especial'];
        built.push({
          ...createStudioField('badge_select'),
          label: 'Tipo / Etiqueta',
          width: schema.showSubtitle ? 'half' : 'full',
          options: opts,
          optionsText: opts.join(', '),
          selectedValues: [],
          value: '',
        });
      }
      if (schema.showSubtitle) {
        built.push({
          ...createStudioField('input'),
          label: 'Subtítulo / Detalle',
          width: schema.showTag ? 'half' : 'full',
          placeholder: ph.subtitle || 'Clasificación o subtipo...',
        });
      }
      if (schema.showImage) {
        built.push({
          ...createStudioField('image'),
          label: 'Imagen / GIF',
          width: 'third',
          aspectRatio: '16/9',
        });
      }
      if (schema.showDescription !== false) {
        built.push({
          ...createStudioField('textarea'),
          label: 'Descripción y efectos',
          width: schema.showImage ? 'two-thirds' : 'full',
          placeholder: ph.description || 'Descripción, efectos o detalles...',
        });
      }
      if (schema.showTimeCost) {
        built.push({
          ...createStudioField('time_cost'),
          label: 'Tiempos y recurso',
          width: 'full',
          tdPlaceholder: ph.td || 'Ej: 1 turno',
          cdPlaceholder: ph.cd || 'Ej: 3 turnos',
          costPlaceholder: ph.cost || 'Ej: 15 PM',
        });
      }
      if (schema.showCounter) {
        built.push({
          ...createStudioField('number'),
          label: 'Cantidad',
          width: 'quarter',
          placeholder: '1',
        });
      }
      field.templateFields = built;
      return field.templateFields;
    },

    addCollectionTemplateField(field, blockId = 'input', afterIdx = null) {
      if (!field || !this._canContainerAcceptBlock('collection', blockId)) return null;
      this.ensureCollectionTemplateFields(field);
      this.pushStudioUndoSnapshot('Añadir campo al molde de tarjeta');
      const tab = this.getStudioTab();
      const newChild = createStudioField(blockId, field.cardColor || tab?.accentColor || '');
      newChild.breakAfter = false;
      if (afterIdx !== null && afterIdx >= 0 && afterIdx < field.templateFields.length) {
        field.templateFields.splice(afterIdx + 1, 0, newChild);
      } else {
        field.templateFields.push(newChild);
      }
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return newChild.id;
    },

    duplicateCollectionTemplateField(field, idx) {
      if (!field || !Array.isArray(field.templateFields) || idx < 0 || idx >= field.templateFields.length) return;
      this.pushStudioUndoSnapshot('Duplicar campo de tarjeta');
      const clone = this._cloneStudioFieldDeep(field.templateFields[idx], true, true);
      field.templateFields.splice(idx + 1, 0, clone);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },

    removeCollectionTemplateField(field, idx) {
      if (!field || !Array.isArray(field.templateFields) || idx < 0 || idx >= field.templateFields.length) return;
      this.pushStudioUndoSnapshot('Eliminar campo de tarjeta');
      field.templateFields.splice(idx, 1);
      this.scheduleAutoSave();
    },

    moveCollectionTemplateField(field, idx, delta) {
      if (!field || !Array.isArray(field.templateFields)) return;
      const toIdx = idx + delta;
      if (idx < 0 || toIdx < 0 || toIdx >= field.templateFields.length) return;
      this.pushStudioUndoSnapshot('Reordenar campo de tarjeta');
      const [moved] = field.templateFields.splice(idx, 1);
      field.templateFields.splice(toIdx, 0, moved);
      this.scheduleAutoSave();
    },

    setCollectionTemplateFieldWidth(field, idx, width) {
      if (!field || !Array.isArray(field.templateFields) || !field.templateFields[idx]) return;
      this.pushStudioUndoSnapshot('Cambiar proporción en tarjeta');
      field.templateFields[idx].width = width;
      this.scheduleAutoSave();
    },

    setCollectionCardColor(field, color = '') {
      if (!field || field.type !== 'collection') return;
      const next = String(color || '');
      if ((field.cardColor || '') === next) return;
      const now = Date.now();
      const isBurst = this._lastColColorUndoId === field.id && (now - (this._lastColColorUndoTs || 0)) < 800;
      if (!isBurst) this.pushStudioUndoSnapshot('Cambiar color de colección');
      this._lastColColorUndoId = field.id;
      this._lastColColorUndoTs = now;
      field.cardColor = next;
      this.scheduleAutoSave();
    },

    setCollectionItemColor(item, color = '') {
      if (!item) return;
      item.color = String(color || '');
      this.scheduleAutoSave();
    },

    getCollectionItemThumb(item) {
      if (!item) return '';
      if (Array.isArray(item.fields)) {
        const imgField = item.fields.find((f) => f && f.type === 'image' && typeof f.value === 'string' && f.value.trim());
        if (imgField) return imgField.value.trim();
      }
      return typeof item.image === 'string' ? item.image.trim() : '';
    },

    getCollectionItemSummary(item) {
      if (!item) return '';
      if (Array.isArray(item.fields)) {
        const txt = item.fields.find((f) => f && (f.type === 'textarea' || f.type === 'input') && typeof f.value === 'string' && f.value.trim());
        if (txt) return txt.value.trim();
      }
      return String(item.description || item.subtitle || '').trim();
    },

    getCollectionItemBadges(item) {
      if (!item) return [];
      const out = [];
      const rarityColors = {
        comun: { label: 'Común', color: '#94a3b8' },
        poco_comun: { label: 'Poco común', color: '#10b981' },
        raro: { label: 'Raro', color: '#3b82f6' },
        epico: { label: 'Épico', color: '#a855f7' },
        legendario: { label: 'Legendario', color: '#f59e0b' },
        mitico: { label: 'Mítico', color: '#f43f5e' },
      };
      if (Array.isArray(item.fields)) {
        for (const f of item.fields) {
          if (!f) continue;
          if (f.type === 'badge_select') {
            const tags = this.getFieldSelectedTags(f);
            for (const t of tags.slice(0, 3)) {
              out.push({ label: t, color: this.getFieldTagColor(f, t) || '' });
            }
          } else if (f.type === 'dropdown' && String(f.value || '').trim()) {
            out.push({ label: String(f.value).trim(), color: '' });
          } else if (f.type === 'rarity' && f.value && rarityColors[f.value]) {
            out.push(rarityColors[f.value]);
          } else if (f.type === 'time_cost') {
            if (String(f.cost || '').trim()) out.push({ label: `Coste: ${f.cost}`, color: '#f59e0b' });
            if (String(f.cd || '').trim()) out.push({ label: `CD: ${f.cd}`, color: '#38bdf8' });
            if (String(f.td || '').trim()) out.push({ label: `TD: ${f.td}`, color: '#a855f7' });
          } else if (f.type === 'number' && f.value !== '' && f.value !== null && f.value !== undefined && Number(f.value) > 1) {
            out.push({ label: f.unit ? `${f.value} ${f.unit}` : `×${f.value}`, color: '' });
          }
          if (out.length >= 6) break;
        }
      } else if (String(item.tag || '').trim()) {
        out.push({ label: String(item.tag).trim(), color: item.color || '' });
      }
      return out.slice(0, 6);
    },

    _collectItemFilterTokens(item) {
      const tokens = [];
      if (!item) return tokens;
      if (Array.isArray(item.fields)) {
        const rarityMap = { comun: 'Común', poco_comun: 'Poco común', raro: 'Raro', epico: 'Épico', legendario: 'Legendario', mitico: 'Mítico' };
        for (const f of item.fields) {
          if (!f) continue;
          if (f.type === 'badge_select') {
            for (const t of this.getFieldSelectedTags(f)) {
              if (t && !tokens.includes(t)) tokens.push(t);
            }
          } else if (f.type === 'dropdown' && String(f.value || '').trim()) {
            const v = String(f.value).trim();
            if (!tokens.includes(v)) tokens.push(v);
          } else if (f.type === 'rarity' && rarityMap[f.value]) {
            const v = rarityMap[f.value];
            if (!tokens.includes(v)) tokens.push(v);
          }
        }
      }
      const legacyTag = String(item.tag || '').trim();
      if (legacyTag && !tokens.includes(legacyTag)) tokens.push(legacyTag);
      return tokens;
    },

    syncCollectionSummary(field) {
      if (!field) return;
      const items = Array.isArray(field.items) ? field.items : [];
      field.value = items
        .map((it) => {
          if (!it) return '';
          if (Array.isArray(it.fields)) {
            const parts = it.fields
              .map((cf) => {
                if (!cf || ['divider', 'spacer', 'accent_bar', 'image', 'gallery'].includes(cf.type)) return '';
                if (cf.type === 'time_cost') {
                  const tc = [cf.td ? `TD ${cf.td}` : '', cf.cd ? `CD ${cf.cd}` : '', cf.cost ? `Coste ${cf.cost}` : ''].filter(Boolean).join(' / ');
                  return tc;
                }
                const v = String(cf.value ?? '').trim();
                return v ? (cf.label ? `${cf.label}: ${v}` : v) : '';
              })
              .filter(Boolean);
            const title = String(it.title || '').trim() || 'Entrada';
            return parts.length ? `${title} — ${parts.join(' · ')}` : title;
          }
          const head = [it.title || 'Entrada', it.tag ? `[${it.tag}]` : ''].filter(Boolean).join(' ');
          return it.description ? `${head}: ${it.description}` : head;
        })
        .filter(Boolean)
        .join('\n');
    },

    getCollectionTagFilters(field) {
      const items = Array.isArray(field?.items) ? field.items : [];
      const map = new Map();
      for (const it of items) {
        const tokens = this._collectItemFilterTokens(it);
        for (const tag of tokens) {
          map.set(tag, (map.get(tag) || 0) + 1);
        }
      }
      return Array.from(map.entries()).map(([tag, count]) => ({ tag, count }));
    },

    getFilteredCollectionItems(field, query = '', tagFilter = 'all') {
      const items = Array.isArray(field?.items) ? field.items : [];
      const q = String(query || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return items.filter((it) => {
        if (!it) return false;
        if (tagFilter && tagFilter !== 'all') {
          const tokens = this._collectItemFilterTokens(it);
          if (!tokens.includes(tagFilter)) return false;
        }
        if (!q) return true;
        const fieldTexts = Array.isArray(it.fields)
          ? it.fields.map((cf) => `${cf?.label || ''} ${cf?.value || ''} ${cf?.td || ''} ${cf?.cd || ''} ${cf?.cost || ''}`).join(' ')
          : '';
        const hay = `${it.title || ''} ${it.subtitle || ''} ${it.tag || ''} ${it.description || ''} ${fieldTexts}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return hay.includes(q);
      });
    },

    addCollectionItem(field, presetTag = '') {
      if (!field) return null;
      if (!Array.isArray(field.items)) field.items = [];
      this.ensureCollectionTemplateFields(field);
      this.pushStudioUndoSnapshot(`Añadir ${field.itemNoun || 'entrada'}`);
      const clonedFields = (field.templateFields || []).map((tf) => this._cloneStudioFieldDeep(tf, false, true));
      if (presetTag) {
        const firstTagField = clonedFields.find((cf) => cf && cf.type === 'badge_select');
        if (firstTagField) {
          firstTagField.value = presetTag;
          firstTagField.selectedValues = [presetTag];
        }
      }
      const item = {
        id: `colit_${crypto.randomUUID().slice(0, 6)}`,
        title: '',
        subtitle: '',
        tag: presetTag || '',
        color: field.cardColor || '',
        image: '',
        imageTransform: '',
        imageIsGif: false,
        description: '',
        td: '',
        cd: '',
        cost: '',
        counter: 1,
        collapsed: false,
        fields: clonedFields,
      };
      field.items.push(item);
      this.syncCollectionSummary(field);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return item.id;
    },

    duplicateCollectionItem(field, itemId) {
      if (!field || !Array.isArray(field.items)) return null;
      const idx = field.items.findIndex((it) => it && it.id === itemId);
      if (idx === -1) return null;
      this.pushStudioUndoSnapshot('Duplicar entrada');
      const src = field.items[idx];
      const clone = JSON.parse(JSON.stringify(src));
      clone.id = `colit_${crypto.randomUUID().slice(0, 6)}`;
      clone.title = clone.title ? `${clone.title} (copia)` : 'Copia';
      clone.collapsed = false;
      if (Array.isArray(src.fields)) {
        clone.fields = src.fields.filter(Boolean).map((cf) => this._cloneStudioFieldDeep(cf, false, false));
      }
      field.items.splice(idx + 1, 0, clone);
      this.syncCollectionSummary(field);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return clone.id;
    },

    removeCollectionItem(field, itemId) {
      if (!field || !Array.isArray(field.items)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar entrada');
      }
      field.items = field.items.filter((it) => it && it.id !== itemId);
      this.syncCollectionSummary(field);
      this.scheduleAutoSave();
    },

    moveCollectionItem(field, itemId, delta) {
      if (!field || !Array.isArray(field.items)) return;
      const fromIdx = field.items.findIndex((it) => it && it.id === itemId);
      const toIdx = fromIdx + delta;
      if (fromIdx === -1 || toIdx < 0 || toIdx >= field.items.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Reordenar colección');
      }
      const [moved] = field.items.splice(fromIdx, 1);
      field.items.splice(toIdx, 0, moved);
      this.syncCollectionSummary(field);
      this.scheduleAutoSave();
    },

    toggleCollectionItemCollapsed(field, itemId) {
      const it = (field?.items || []).find((x) => x && x.id === itemId);
      if (!it) return;
      it.collapsed = !it.collapsed;
      this.scheduleAutoSave();
    },

    setAllCollectionItemsCollapsed(field, collapsed) {
      if (!field || !Array.isArray(field.items)) return;
      field.items.forEach((it) => {
        if (it) it.collapsed = Boolean(collapsed);
      });
      this.scheduleAutoSave();
    },

    toggleCollectionSchemaFlag(field, key) {
      if (!field) return;
      if (!field.schema || typeof field.schema !== 'object') {
        field.schema = { showImage: true, showTag: true, showSubtitle: true, showDescription: true, showTimeCost: false, showCounter: false };
      }
      field.schema[key] = !field.schema[key];
      this.scheduleAutoSave();
    },

    getCollectionPlaceholder(field, key, fallback = '') {
      const val = field?.itemPlaceholders?.[key];
      return typeof val === 'string' && val.trim() ? val : fallback;
    },

    setCollectionPlaceholder(field, key, value) {
      if (!field || !key) return;
      if (!field.itemPlaceholders || typeof field.itemPlaceholders !== 'object') {
        field.itemPlaceholders = { title: '', tag: '', subtitle: '', description: '', td: '', cd: '', cost: '' };
      }
      field.itemPlaceholders[key] = String(value ?? '');
      this.scheduleAutoSave();
    },

    async uploadCollectionItemImage(event, field, item) {
      const file = event?.target?.files?.[0] || event?.dataTransfer?.files?.[0];
      if (!file || !item) return;
      if (!file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast?.('Selecciona una imagen o GIF válido.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      try {
        if (file.type === 'image/gif') {
          const dataUrl = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ''));
            r.onerror = reject;
            r.readAsDataURL(file);
          });
          item.image = dataUrl;
          item.imageIsGif = true;
        } else {
          const { dataUrl } = await compressImageWithStats(file, 960, 640);
          item.image = dataUrl;
          item.imageIsGif = false;
        }
        item.imageTransform = '';
        this.syncCollectionSummary(field);
        this.scheduleAutoSave();
      } catch (e) {
        console.error('[customTabs] Error cargando imagen de colección:', e);
        window.Alpine?.store('app')?.toast?.('No se pudo cargar la imagen.', 'error');
      } finally {
        if (event?.target) event.target.value = '';
      }
    },

    removeCollectionItemImage(field, item) {
      if (!item) return;
      item.image = '';
      item.imageTransform = '';
      item.imageIsGif = false;
      this.syncCollectionSummary(field);
      this.scheduleAutoSave();
    },

    // ── BLOQUE: GALERÍA MULTI-IMAGEN (gallery) ───────────────────────
    syncGallerySummary(field) {
      if (!field) return;
      const items = Array.isArray(field.items) ? field.items : [];
      field.value = items.length > 0 ? `${items.length} imagen(es)` : '';
    },

    async addStudioGalleryFiles(event, field) {
      if (this.active?.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      if (isStudioFieldProtected(field) && (!this.studioOpen || this.studioPreviewMode)) {
        window.Alpine?.store('app')?.toast?.('Esta galería está protegida contra edición.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      const rawFiles = event?.target?.files || event?.dataTransfer?.files;
      if (!rawFiles || !rawFiles.length || !field) return;
      if (!Array.isArray(field.items)) field.items = [];
      const files = Array.from(rawFiles).filter((f) => f && f.type && f.type.startsWith('image/'));
      if (files.length === 0) {
        window.Alpine?.store('app')?.toast?.('Selecciona imágenes o GIFs válidos.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir imágenes a galería');
      }
      let added = 0;
      for (const file of files) {
        try {
          let dataUrl = '';
          let isGif = false;
          if (file.type === 'image/gif') {
            dataUrl = await new Promise((resolve, reject) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result || ''));
              r.onerror = reject;
              r.readAsDataURL(file);
            });
            isGif = true;
          } else {
            const res = await compressImageWithStats(file, 1280, 960);
            dataUrl = res.dataUrl;
          }
          if (dataUrl) {
            field.items.push({
              id: `gal_${crypto.randomUUID().slice(0, 6)}`,
              dataUrl,
              isGif,
              caption: '',
            });
            added++;
          }
        } catch (e) {
          console.error('[customTabs] Error procesando imagen de galería:', e);
        }
      }
      if (added > 0) {
        this.syncGallerySummary(field);
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast?.(
          added === 1 ? 'Imagen añadida a la galería.' : `${added} imágenes añadidas a la galería.`,
          'success'
        );
      }
      if (event?.target) event.target.value = '';
    },

    removeStudioGalleryItem(field, itemId) {
      if (!field || !Array.isArray(field.items)) return;
      if (this.active?.isLocked || (isStudioFieldProtected(field) && (!this.studioOpen || this.studioPreviewMode))) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Quitar imagen de galería');
      }
      field.items = field.items.filter((it) => it && it.id !== itemId);
      this.syncGallerySummary(field);
      this.scheduleAutoSave();
    },

    moveStudioGalleryItem(field, itemId, delta) {
      if (!field || !Array.isArray(field.items)) return;
      if (this.active?.isLocked || (isStudioFieldProtected(field) && (!this.studioOpen || this.studioPreviewMode))) return;
      const fromIdx = field.items.findIndex((it) => it && it.id === itemId);
      const toIdx = fromIdx + delta;
      if (fromIdx === -1 || toIdx < 0 || toIdx >= field.items.length) return;
      const [moved] = field.items.splice(fromIdx, 1);
      field.items.splice(toIdx, 0, moved);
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

    getMatrixCellPlaceholder(row, colIdx) {
      if (!row || !Array.isArray(row.placeholders)) return '';
      return String(row.placeholders[colIdx] || '');
    },

    setMatrixCellPlaceholder(row, colIdx, value) {
      if (!row || colIdx < 0) return;
      if (!Array.isArray(row.placeholders)) row.placeholders = [];
      row.placeholders[colIdx] = String(value ?? '');
      this.scheduleAutoSave();
    },

    addMatrixRow(field) {
      if (!field) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir fila a matriz');
      if (!Array.isArray(field.columns) || field.columns.length === 0) field.columns = ['Columna 1', 'Columna 2'];
      if (!Array.isArray(field.rows)) field.rows = [];
      field.rows.push({
        id: `row_${crypto.randomUUID().slice(0, 6)}`,
        label: `Fila ${field.rows.length + 1}`,
        cells: field.columns.map(() => ''),
        placeholders: field.columns.map(() => ''),
      });
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },

    removeMatrixRow(field, rowIdx) {
      if (!field || !Array.isArray(field.rows) || field.rows.length <= 1) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar fila de matriz');
      field.rows.splice(rowIdx, 1);
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },

    addMatrixCol(field) {
      if (!field) return;
      if (!Array.isArray(field.columns)) field.columns = [];
      if (field.columns.length >= 6) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir columna a matriz');
      field.columns.push(`Col ${field.columns.length + 1}`);
      (field.rows || []).forEach((r) => {
        if (!Array.isArray(r.cells)) r.cells = [];
        if (!Array.isArray(r.placeholders)) r.placeholders = [];
        r.cells.push('');
        r.placeholders.push('');
      });
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },

    removeMatrixCol(field, colIdx) {
      if (!field || !Array.isArray(field.columns) || field.columns.length <= 1) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar columna de matriz');
      field.columns.splice(colIdx, 1);
      (field.rows || []).forEach((r) => {
        if (Array.isArray(r.cells)) r.cells.splice(colIdx, 1);
        if (Array.isArray(r.placeholders)) r.placeholders.splice(colIdx, 1);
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
      const searchList = (list) => {
        if (!Array.isArray(list)) return null;
        for (const f of list) {
          if (!f) continue;
          if (f.id === fieldId) return f;
          if (f.type === 'columns' && Array.isArray(f.columns)) {
            for (const pane of f.columns) {
              const hit = searchList(pane?.fields);
              if (hit) return hit;
            }
          }
          if ((f.type === 'toggle' || f.type === 'card') && Array.isArray(f.fields)) {
            const hit = searchList(f.fields);
            if (hit) return hit;
          }
          if (f.type === 'tabs' && Array.isArray(f.tabs)) {
            for (const pane of f.tabs) {
              const hit = searchList(pane?.fields);
              if (hit) return hit;
            }
          }
          if (f.type === 'collection') {
            const tplHit = searchList(f.templateFields);
            if (tplHit) return tplHit;
            if (Array.isArray(f.items)) {
              for (const it of f.items) {
                const itHit = searchList(it?.fields);
                if (itHit) return itHit;
              }
            }
          }
        }
        return null;
      };
      for (const block of tab.blocks) {
        const hit = searchList(block.fields);
        if (hit) return { tab, block, field: hit };
      }
      return null;
    },

    uploadCustomFieldImage(event, tabId, fieldId) {
      if (this.active?.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      const found = this._findCustomField(tabId, fieldId);
      if (found && isStudioFieldProtected(found.field) && (!this.studioOpen || this.studioPreviewMode)) {
        window.Alpine?.store('app')?.toast?.('Esta imagen está protegida contra edición.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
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
      if (this.active?.isLocked) return;
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field) return;
      if (isStudioFieldProtected(found.field) && (!this.studioOpen || this.studioPreviewMode)) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Ajuste de imagen');
      found.field.imageFit = (found.field.imageFit || 'cover') === 'cover' ? 'contain' : 'cover';
      this.scheduleAutoSave();
    },

    removeCustomFieldImage(tabId, fieldId) {
      if (this.active?.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        return;
      }
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field) return;
      if (isStudioFieldProtected(found.field) && (!this.studioOpen || this.studioPreviewMode)) {
        window.Alpine?.store('app')?.toast?.('Esta imagen está protegida contra edición.', 'warning');
        return;
      }
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar imagen de bloque');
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
