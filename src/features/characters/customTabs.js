import { compressImageWithStats } from '@core/media/imageCompressor.js';
import { formatRichText } from '@core/rich-text/textFormatterEngine.js';
import { db } from '@core/db/dexie.ts';
import {
  dehydrateMediaBlobs,
  hydrateMediaBlobs,
  applyObjectUrlSwapsInPlace,
  rehydrateBlobsToDataUrls,
  containsMediaBlobRefs,
  isMediaGifUrl
} from '@core/db/mediaBlobStore.ts';
import { ls } from '@core/db/storage.ts';
import { mergeStoreDescriptors } from '@core/alpine/mergeStoreDescriptors.ts';
import { createCustomTabReuseAndPortabilityMethods } from './customTabs/reuseAndPortability.ts';
import { createCustomTabContainerMethods } from './customTabs/containers.ts';
import { createCustomTabBlocksAndMediaMethods } from './customTabs/blocksAndMedia.ts';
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
  return mergeStoreDescriptors({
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
      const isGif = this.customTabForm.customIconIsGif || isMediaGifUrl(dataUrl);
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
      const inStretchedCol = !isStudio && Boolean(el.closest?.('.is-col-stretch-textarea'));
      if (h >= 48) {
        const px = `${h}px`;
        // En columnas estiradas de Ficha B dejamos height libre para que flex: 1 0 auto iguale la base entre columnas,
        // respetando siempre el alto elegido como minHeight.
        el.style.height = inStretchedCol ? '' : px;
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
  },
    createCustomTabReuseAndPortabilityMethods(),
    createCustomTabContainerMethods(),
    createCustomTabBlocksAndMediaMethods()
  );
}
