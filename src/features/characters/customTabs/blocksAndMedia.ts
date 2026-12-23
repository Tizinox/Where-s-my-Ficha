/**
 * @file src/features/characters/customTabs/blocksAndMedia.ts
 * Bloques especializados del Estudio (paletas, vínculos a fichas, colecciones, galerías,
 * desplegables, listas, rankings, tablas, escalas) y gestión de imágenes/GIFs en campos personalizados.
 */

import { compressImageWithStats } from '@core/media/imageCompressor.js';
import { isMediaGifUrl } from '@core/db/mediaBlobStore.ts';
import {
  createStudioField,
  isStudioContainerType,
  flattenStudioFields,
  sanitizeExternalUrl,
  parseVideoEmbedUrl,
  parseAudioEmbedInfo,
  parseLinkPreview
} from '../customStudioCatalog.ts';
import { isStudioFieldProtected } from '../customSectionPortability.ts';
import { defineStoreMixin } from '@core/alpine/mergeStoreDescriptors.ts';

const customTabMixin = defineStoreMixin<Record<string, any>>();

export function createCustomTabBlocksAndMediaMethods() {
  return customTabMixin({


    // ── BLOQUE: PALETA CROMÁTICA (color_palette) ─────────────────────
    syncColorPaletteSummary(field: any) {
      if (!field) return;
      const list = Array.isArray(field.swatches) ? field.swatches : [];
      field.value = list
        .map((s: any) => `${(s.label || 'Color').trim()} (${(s.hex || '#C8AA6E').toUpperCase()})`)
        .join(', ');
    },


    addColorSwatch(field: any, label = '', hex = '#C8AA6E') {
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


    removeColorSwatch(field: any, swatchId: any) {
      if (!field || !Array.isArray(field.swatches)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Quitar color de paleta');
      }
      field.swatches = field.swatches.filter((s: any) => s && s.id !== swatchId);
      this.syncColorPaletteSummary(field);
      this.scheduleAutoSave();
    },


    copyStudioColorHex(hex: any) {
      const clean = String(hex || '').trim().toUpperCase();
      if (!clean) return;
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(clean).catch(() => {});
      }
      window.Alpine?.store('app')?.toast?.(`Color ${clean} copiado.`, 'info', 1800);
    },


    // ── BLOQUE: VÍNCULO A FICHA DEL ARCHIVO (char_link) ──────────────
    resolveStudioLinkedChar(charId: any) {
      if (!charId) return null;
      const list = Array.isArray(this.list) ? this.list : [];
      return list.find((c: any) => c && c.id === charId) || null;
    },


    getStudioCharLinkCandidates(field: any, query = '') {
      const list = Array.isArray(this.list) ? this.list : [];
      const activeId = this.active?.id || this.activeId;
      const linkedIds = new Set((Array.isArray(field?.links) ? field.links : []).map((l: any) => l.charId));
      const q = String(query || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      return list
        .filter((c: any) => c && c.id && c.id !== activeId && !linkedIds.has(c.id))
        .filter((c: any) => {
          if (!q) return true;
          const hay = `${c.name || ''} ${c.basics?.fullName || ''} ${c.basics?.nickname || ''} ${c.basics?.role || ''}`
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
          return hay.includes(q);
        })
        .slice(0, 14);
    },


    syncCharLinksSummary(field: any) {
      if (!field) return;
      const links = Array.isArray(field.links) ? field.links : [];
      field.value = links
        .map((l: any) => {
          const ch = this.resolveStudioLinkedChar(l.charId);
          const name = ch?.basics?.fullName || ch?.name || l.fallbackName || 'Personaje';
          return l.note ? `${name} (${l.note})` : name;
        })
        .join(', ');
    },


    addStudioCharLink(field: any, charId: any, note = '') {
      if (!field || !charId) return false;
      if (!Array.isArray(field.links)) field.links = [];
      if (field.links.some((l: any) => l.charId === charId)) return false;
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


    removeStudioCharLink(field: any, charId: any) {
      if (!field || !Array.isArray(field.links)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Desvincular ficha');
      }
      field.links = field.links.filter((l: any) => l && l.charId !== charId);
      this.syncCharLinksSummary(field);
      this.scheduleAutoSave();
    },


    openStudioLinkedChar(charId: any) {
      if (!charId || !this.resolveStudioLinkedChar(charId)) return;
      if (this.studioOpen) this.closeSectionStudio();
      if (typeof this.openCharacterSheet === 'function') {
        this.openCharacterSheet(charId);
      }
    },


    // ── BLOQUE: COLECCIÓN / TARJETAS REPETIBLES MODULARES (collection) ──
    ensureCollectionTemplateFields(field: any) {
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


    addCollectionTemplateField(field: any, blockId = 'input', afterIdx: any = null) {
      if (!field || !this._canContainerAcceptBlock('collection', blockId)) return null;
      this.ensureCollectionTemplateFields(field);
      this.pushStudioUndoSnapshot('Añadir campo al molde de tarjeta');
      const tab = this.getStudioTab();
      const newChild = createStudioField(blockId as any, field.cardColor || tab?.accentColor || '');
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


    duplicateCollectionTemplateField(field: any, idx: any) {
      if (!field || !Array.isArray(field.templateFields) || idx < 0 || idx >= field.templateFields.length) return;
      this.pushStudioUndoSnapshot('Duplicar campo de tarjeta');
      const clone = this._cloneStudioFieldDeep(field.templateFields[idx], true, true);
      field.templateFields.splice(idx + 1, 0, clone);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },


    removeCollectionTemplateField(field: any, idx: any) {
      if (!field || !Array.isArray(field.templateFields) || idx < 0 || idx >= field.templateFields.length) return;
      this.pushStudioUndoSnapshot('Eliminar campo de tarjeta');
      field.templateFields.splice(idx, 1);
      this.scheduleAutoSave();
    },


    moveCollectionTemplateField(field: any, idx: any, delta: any) {
      if (!field || !Array.isArray(field.templateFields)) return;
      const toIdx = idx + delta;
      if (idx < 0 || toIdx < 0 || toIdx >= field.templateFields.length) return;
      this.pushStudioUndoSnapshot('Reordenar campo de tarjeta');
      const [moved] = field.templateFields.splice(idx, 1);
      field.templateFields.splice(toIdx, 0, moved);
      this.scheduleAutoSave();
    },


    setCollectionTemplateFieldWidth(field: any, idx: any, width: any) {
      if (!field || !Array.isArray(field.templateFields) || !field.templateFields[idx]) return;
      this.pushStudioUndoSnapshot('Cambiar proporción en tarjeta');
      field.templateFields[idx].width = width;
      this.scheduleAutoSave();
    },


    setCollectionCardColor(field: any, color = '') {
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


    setCollectionItemColor(item: any, color = '') {
      if (!item) return;
      item.color = String(color || '');
      this.scheduleAutoSave();
    },


    getCollectionItemThumb(item: any) {
      if (!item) return '';
      if (Array.isArray(item.fields)) {
        const imgField = item.fields.find((f: any) => f && f.type === 'image' && typeof f.value === 'string' && f.value.trim());
        if (imgField) return imgField.value.trim();
      }
      return typeof item.image === 'string' ? item.image.trim() : '';
    },


    getCollectionItemSummary(item: any) {
      if (!item) return '';
      if (Array.isArray(item.fields)) {
        const txt = item.fields.find((f: any) => f && (f.type === 'textarea' || f.type === 'input') && typeof f.value === 'string' && f.value.trim());
        if (txt) return txt.value.trim();
      }
      return String(item.description || item.subtitle || '').trim();
    },


    getCollectionItemBadges(item: any) {
      if (!item) return [];
      const out = [];
      const rarityColors: Record<string, { label: string; color: string }> = {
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


    _collectItemFilterTokens(item: any) {
      const tokens: string[] = [];
      if (!item) return tokens;
      if (Array.isArray(item.fields)) {
        const rarityMap: Record<string, string> = { comun: 'Común', poco_comun: 'Poco común', raro: 'Raro', epico: 'Épico', legendario: 'Legendario', mitico: 'Mítico' };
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


    syncCollectionSummary(field: any) {
      if (!field) return;
      const items = Array.isArray(field.items) ? field.items : [];
      field.value = items
        .map((it: any) => {
          if (!it) return '';
          if (Array.isArray(it.fields)) {
            const parts = it.fields
              .map((cf: any) => {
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


    getCollectionTagFilters(field: any) {
      const items = Array.isArray(field?.items) ? field.items : [];
      const map = new Map();
      for (const it of items) {
        const tokens = this._collectItemFilterTokens(it);
        for (const tag of tokens) {
          map.set(tag, (map.get(tag) || 0) + 1);
        }
      }
      return Array.from(map.entries()).map(([tag, count]: any) => ({ tag, count }));
    },


    getFilteredCollectionItems(field: any, query = '', tagFilter = 'all') {
      const items = Array.isArray(field?.items) ? field.items : [];
      const q = String(query || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return items.filter((it: any) => {
        if (!it) return false;
        if (tagFilter && tagFilter !== 'all') {
          const tokens = this._collectItemFilterTokens(it);
          if (!tokens.includes(tagFilter)) return false;
        }
        if (!q) return true;
        const fieldTexts = Array.isArray(it.fields)
          ? it.fields.map((cf: any) => `${cf?.label || ''} ${cf?.value || ''} ${cf?.td || ''} ${cf?.cd || ''} ${cf?.cost || ''}`).join(' ')
          : '';
        const hay = `${it.title || ''} ${it.subtitle || ''} ${it.tag || ''} ${it.description || ''} ${fieldTexts}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return hay.includes(q);
      });
    },


    addCollectionItem(field: any, presetTag = '') {
      if (!field) return null;
      if (!Array.isArray(field.items)) field.items = [];
      this.ensureCollectionTemplateFields(field);
      this.pushStudioUndoSnapshot(`Añadir ${field.itemNoun || 'entrada'}`);
      const clonedFields = (field.templateFields || []).map((tf: any) => this._cloneStudioFieldDeep(tf, false, true));
      if (presetTag) {
        const firstTagField = clonedFields.find((cf: any) => cf && cf.type === 'badge_select');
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


    duplicateCollectionItem(field: any, itemId: any) {
      if (!field || !Array.isArray(field.items)) return null;
      const idx = field.items.findIndex((it: any) => it && it.id === itemId);
      if (idx === -1) return null;
      this.pushStudioUndoSnapshot('Duplicar entrada');
      const src = field.items[idx];
      const clone = JSON.parse(JSON.stringify(src));
      clone.id = `colit_${crypto.randomUUID().slice(0, 6)}`;
      clone.title = clone.title ? `${clone.title} (copia)` : 'Copia';
      clone.collapsed = false;
      if (Array.isArray(src.fields)) {
        clone.fields = src.fields.filter(Boolean).map((cf: any) => this._cloneStudioFieldDeep(cf, false, false));
      }
      field.items.splice(idx + 1, 0, clone);
      this.syncCollectionSummary(field);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return clone.id;
    },


    removeCollectionItem(field: any, itemId: any) {
      if (!field || !Array.isArray(field.items)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar entrada');
      }
      field.items = field.items.filter((it: any) => it && it.id !== itemId);
      this.syncCollectionSummary(field);
      this.scheduleAutoSave();
    },


    moveCollectionItem(field: any, itemId: any, delta: any) {
      if (!field || !Array.isArray(field.items)) return;
      const fromIdx = field.items.findIndex((it: any) => it && it.id === itemId);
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


    toggleCollectionItemCollapsed(field: any, itemId: any) {
      const it = (field?.items || []).find((x: any) => x && x.id === itemId);
      if (!it) return;
      it.collapsed = !it.collapsed;
      this.scheduleAutoSave();
    },


    setAllCollectionItemsCollapsed(field: any, collapsed: any) {
      if (!field || !Array.isArray(field.items)) return;
      field.items.forEach((it: any) => {
        if (it) it.collapsed = Boolean(collapsed);
      });
      this.scheduleAutoSave();
    },


    toggleCollectionSchemaFlag(field: any, key: any) {
      if (!field) return;
      if (!field.schema || typeof field.schema !== 'object') {
        field.schema = { showImage: true, showTag: true, showSubtitle: true, showDescription: true, showTimeCost: false, showCounter: false };
      }
      field.schema[key] = !field.schema[key];
      this.scheduleAutoSave();
    },


    getCollectionPlaceholder(field: any, key: any, fallback = '') {
      const val = field?.itemPlaceholders?.[key];
      return typeof val === 'string' && val.trim() ? val : fallback;
    },


    setCollectionPlaceholder(field: any, key: any, value: any) {
      if (!field || !key) return;
      if (!field.itemPlaceholders || typeof field.itemPlaceholders !== 'object') {
        field.itemPlaceholders = { title: '', tag: '', subtitle: '', description: '', td: '', cd: '', cost: '' };
      }
      field.itemPlaceholders[key] = String(value ?? '');
      this.scheduleAutoSave();
    },


    async uploadCollectionItemImage(event: any, field: any, item: any) {
      const file = event?.target?.files?.[0] || event?.dataTransfer?.files?.[0];
      if (!file || !item) return;
      if (!file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast?.('Selecciona una imagen o GIF válido.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      try {
        if (file.type === 'image/gif') {
          const dataUrl = await new Promise((resolve: any, reject: any) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ''));
            r.onerror = reject;
            r.readAsDataURL(file);
          });
          item.image = dataUrl;
          item.imageIsGif = true;
        } else {
          const { dataUrl } = await (compressImageWithStats as any)(file, 960, 640);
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


    removeCollectionItemImage(field: any, item: any) {
      if (!item) return;
      item.image = '';
      item.imageTransform = '';
      item.imageIsGif = false;
      this.syncCollectionSummary(field);
      this.scheduleAutoSave();
    },


    // ── BLOQUE: GALERÍA MULTI-IMAGEN (gallery) ───────────────────────
    syncGallerySummary(field: any) {
      if (!field) return;
      const items = Array.isArray(field.items) ? field.items : [];
      field.value = items.length > 0 ? `${items.length} imagen(es)` : '';
    },


    async addStudioGalleryFiles(event: any, field: any) {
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
      const files = Array.from(rawFiles).filter((f: any) => f && f.type && f.type.startsWith('image/'));
      if (files.length === 0) {
        window.Alpine?.store('app')?.toast?.('Selecciona imágenes o GIFs válidos.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir imágenes a galería');
      }
      let added = 0;
      for (const file of files as any[]) {
        try {
          let dataUrl = '';
          let isGif = false;
          if (file.type === 'image/gif') {
            dataUrl = await new Promise((resolve: any, reject: any) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result || ''));
              r.onerror = reject;
              r.readAsDataURL(file);
            });
            isGif = true;
          } else {
            const res = await (compressImageWithStats as any)(file, 1280, 960);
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


    removeStudioGalleryItem(field: any, itemId: any) {
      if (!field || !Array.isArray(field.items)) return;
      if (this.active?.isLocked || (isStudioFieldProtected(field) && (!this.studioOpen || this.studioPreviewMode))) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Quitar imagen de galería');
      }
      field.items = field.items.filter((it: any) => it && it.id !== itemId);
      this.syncGallerySummary(field);
      this.scheduleAutoSave();
    },


    moveStudioGalleryItem(field: any, itemId: any, delta: any) {
      if (!field || !Array.isArray(field.items)) return;
      if (this.active?.isLocked || (isStudioFieldProtected(field) && (!this.studioOpen || this.studioPreviewMode))) return;
      const fromIdx = field.items.findIndex((it: any) => it && it.id === itemId);
      const toIdx = fromIdx + delta;
      if (fromIdx === -1 || toIdx < 0 || toIdx >= field.items.length) return;
      const [moved] = field.items.splice(fromIdx, 1);
      field.items.splice(toIdx, 0, moved);
      this.scheduleAutoSave();
    },


    // ── REWORK DE ETIQUETAS / SELECTOR (badge_select) ────────────────
    getFieldTagOptions(field: any) {
      if (!field) return [];
      if (Array.isArray(field.options) && field.options.length > 0) {
        return field.options
          .map((o: any) => (typeof o === 'string' ? o.trim() : String(o?.label || '').trim()))
          .filter(Boolean);
      }
      if (typeof field.optionsText === 'string' && field.optionsText.trim()) {
        return field.optionsText.split(',').map((s: any) => s.trim()).filter(Boolean);
      }
      return ['Opción 1', 'Opción 2'];
    },


    // ── DESPLEGABLE AVANZADO ESTILO POWER SCALING (dropdown) ─────────
    _syncDropdownOptionsText(field: any) {
      if (!field || !Array.isArray(field.options)) return;
      field.optionsText = field.options
        .map((o: any) => (typeof o === 'string' ? o.trim() : String(o?.label || '').trim()))
        .filter(Boolean)
        .join(', ');
    },


    _ensureDropdownRichOptions(field: any) {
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
            .filter((o: any) => o !== null && o !== undefined)
            .map((o: any) =>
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
          .map((s: any) => s.trim())
          .filter(Boolean)
          .map((label: any) => ({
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


    getDropdownOptions(field: any) {
      if (!field) return [];
      if (Array.isArray(field.options)) {
        return field.options
          .filter((o: any) => o !== null && o !== undefined)
          .map((o: any, idx: any) =>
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
          .map((s: any) => s.trim())
          .filter(Boolean)
          .map((label: any, idx: any) => ({ id: `opt_txt_${idx}`, label, description: '' }));
      }
      return [
        { id: 'opt_def_0', label: 'Opción A', description: '' },
        { id: 'opt_def_1', label: 'Opción B', description: '' },
      ];
    },


    filterDropdownOptions(field: any, query = '') {
      const opts = this.getDropdownOptions(field).filter((o: any) => o.label.trim().length > 0);
      const q = String(query || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (!q) return opts;
      return opts.filter((o: any) => {
        const hay = `${o.label} ${o.description}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return hay.includes(q);
      });
    },


    getSelectedDropdownOption(field: any) {
      if (!field) return null;
      const val = String(field.value || '').trim();
      if (!val) return null;
      return this.getDropdownOptions(field).find((o: any) => o.label.trim() === val) || null;
    },


    getSelectedDropdownDescription(field: any) {
      const found = this.getSelectedDropdownOption(field);
      return found?.description ? String(found.description).trim() : '';
    },


    selectDropdownOption(field: any, label: any) {
      if (!field) return;
      field.value = String(label || '');
      this.scheduleAutoSave();
    },


    addDropdownOption(field: any, rawLabel: any, rawDesc = '') {
      if (!field) return false;
      const label = String(rawLabel || '').trim();
      const description = String(rawDesc || '').trim();
      if (!label) return false;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir opción al desplegable');
      }
      const list = this._ensureDropdownRichOptions(field);
      const existing = list.find((o: any) => o.label.trim().toLowerCase() === label.toLowerCase());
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


    updateDropdownOption(field: any, index: any, prop: any, value: any) {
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


    moveDropdownOption(field: any, fromIdx: any, toIdx: any) {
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


    removeDropdownOption(field: any, index: any) {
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


    toggleDropdownCustomNote(field: any) {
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


    getFieldSelectedTags(field: any) {
      if (!field) return [];
      if (field.multiSelect) {
        if (Array.isArray(field.selectedValues)) return field.selectedValues;
        if (typeof field.value === 'string' && field.value.trim()) {
          return field.value.split(',').map((s: any) => s.trim()).filter(Boolean);
        }
        return [];
      }
      return field.value ? [String(field.value)] : [];
    },


    isFieldTagSelected(field: any, option: any) {
      return this.getFieldSelectedTags(field).includes(option);
    },


    toggleFieldTagSelection(field: any, option: any) {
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


    addFieldTagOption(field: any, rawOption: any) {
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


    removeFieldTagOption(field: any, option: any) {
      if (!field) return;
      const updated = this.getFieldTagOptions(field).filter((o: any) => o !== option);
      field.options = updated;
      field.optionsText = updated.join(', ');
      if (field.multiSelect) {
        field.selectedValues = this.getFieldSelectedTags(field).filter((v: any) => v !== option);
        field.value = field.selectedValues.join(', ');
      } else if (field.value === option) {
        field.value = '';
        field.selectedValues = [];
      }
      this.scheduleAutoSave();
    },


    toggleFieldMultiSelect(field: any) {
      if (!field) return;
      field.multiSelect = !field.multiSelect;
      if (field.multiSelect) {
        field.selectedValues = field.value ? String(field.value).split(',').map((s: any) => s.trim()).filter(Boolean) : [];
      } else {
        const first = this.getFieldSelectedTags(field)[0] || '';
        field.value = first;
        field.selectedValues = first ? [first] : [];
      }
      this.scheduleAutoSave();
    },


    // ── NUEVO BLOQUE: LISTA / CHECKLIST ──────────────────────────────
    syncChecklistSummary(field: any) {
      if (!field) return;
      const items = Array.isArray(field.items) ? field.items : [];
      field.value = items
        .filter((it: any) => it && String(it.text || '').trim())
        .map((it: any) => `${it.done ? '[x]' : '[ ]'} ${String(it.text).trim()}`)
        .join('\n');
    },


    addChecklistItem(field: any, text = '') {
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


    toggleChecklistItem(field: any, itemId: any) {
      if (!field || !Array.isArray(field.items)) return;
      const target = field.items.find((it: any) => it && it.id === itemId);
      if (!target) return;
      target.done = !target.done;
      this.syncChecklistSummary(field);
      this.scheduleAutoSave();
    },


    removeChecklistItem(field: any, itemId: any) {
      if (!field || !Array.isArray(field.items)) return;
      field.items = field.items.filter((it: any) => it && it.id !== itemId);
      this.syncChecklistSummary(field);
      this.scheduleAutoSave();
    },


    // ── BLOQUE RANKING / PRIORIDADES ─────────────────────────────────
    syncRankingSummary(field: any) {
      if (!field) return;
      const items = Array.isArray(field.items) ? field.items : [];
      field.value = items
        .filter((it: any) => it && String(it.text || '').trim())
        .map((it: any, idx: any) => `${idx + 1}. ${String(it.text).trim()}`)
        .join('\n');
    },


    addRankingItem(field: any, text = '') {
      if (!field) return;
      if (!Array.isArray(field.items)) field.items = [];
      field.items.push({ id: `rnk_${crypto.randomUUID().slice(0, 6)}`, text: String(text || '') });
      this.syncRankingSummary(field);
      this.scheduleAutoSave();
    },


    moveRankingItem(field: any, fromIdx: any, toIdx: any) {
      if (!field || !Array.isArray(field.items)) return;
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= field.items.length || toIdx >= field.items.length) return;
      const [moved] = field.items.splice(fromIdx, 1);
      field.items.splice(toIdx, 0, moved);
      this.syncRankingSummary(field);
      this.scheduleAutoSave();
    },


    removeRankingItem(field: any, itemId: any) {
      if (!field || !Array.isArray(field.items)) return;
      field.items = field.items.filter((it: any) => it && it.id !== itemId);
      this.syncRankingSummary(field);
      this.scheduleAutoSave();
    },


    // ── BLOQUE TABLA / MATRIZ ────────────────────────────────────────
    syncMatrixSummary(field: any) {
      if (!field) return;
      const rows = Array.isArray(field.rows) ? field.rows : [];
      const cols = Array.isArray(field.columns) ? field.columns : [];
      field.value = rows
        .map((r: any) => {
          const vals = (r.cells || []).map((c: any, idx: any) => (String(c || '').trim() ? `${cols[idx] || ''}: ${String(c).trim()}` : '')).filter(Boolean);
          return vals.length ? `${r.label || 'Fila'} (${vals.join(', ')})` : '';
        })
        .filter(Boolean)
        .join(' · ');
    },


    getMatrixCellPlaceholder(row: any, colIdx: any) {
      if (!row || !Array.isArray(row.placeholders)) return '';
      return String(row.placeholders[colIdx] || '');
    },


    setMatrixCellPlaceholder(row: any, colIdx: any, value: any) {
      if (!row || colIdx < 0) return;
      if (!Array.isArray(row.placeholders)) row.placeholders = [];
      row.placeholders[colIdx] = String(value ?? '');
      this.scheduleAutoSave();
    },


    addMatrixRow(field: any) {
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


    removeMatrixRow(field: any, rowIdx: any) {
      if (!field || !Array.isArray(field.rows) || field.rows.length <= 1) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar fila de matriz');
      field.rows.splice(rowIdx, 1);
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },


    addMatrixCol(field: any) {
      if (!field) return;
      if (!Array.isArray(field.columns)) field.columns = [];
      if (field.columns.length >= 6) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir columna a matriz');
      field.columns.push(`Col ${field.columns.length + 1}`);
      (field.rows || []).forEach((r: any) => {
        if (!Array.isArray(r.cells)) r.cells = [];
        if (!Array.isArray(r.placeholders)) r.placeholders = [];
        r.cells.push('');
        r.placeholders.push('');
      });
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },


    removeMatrixCol(field: any, colIdx: any) {
      if (!field || !Array.isArray(field.columns) || field.columns.length <= 1) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar columna de matriz');
      field.columns.splice(colIdx, 1);
      (field.rows || []).forEach((r: any) => {
        if (Array.isArray(r.cells)) r.cells.splice(colIdx, 1);
        if (Array.isArray(r.placeholders)) r.placeholders.splice(colIdx, 1);
      });
      this.syncMatrixSummary(field);
      this.scheduleAutoSave();
    },


    // ── BLOQUE NÚMERO / ESCALA ───────────────────────────────────────
    stepNumberField(field: any, delta: any) {
      if (!field) return;
      const cur = Number(field.value) || 0;
      const step = Number(field.step) || 1;
      field.value = cur + delta * step;
      this.scheduleAutoSave();
    },


    getScaleSteps(field: any) {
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


    openBlockBuilder(tabId: any, _blockIndex: any = null) {
      // Redirige al nuevo Estudio de Sección estilo Tally a pantalla completa
      this.openSectionStudio(tabId);
    },


    _openLegacyBlockBuilder(tabId: any, blockIndex: any = null) {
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
          loadedFields = existing.fields.filter(Boolean).map((f: any) => ({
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
          loadedFields = existing.items.filter(Boolean).map((it: any) => ({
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


    applyBlockTemplate(templateKey: any) {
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


    addBlockBuilderField(type = 'textarea', width: any = null, targetIndex: any = null, side = 'left') {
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


    duplicateBlockBuilderField(index: any) {
      if (index >= 0 && index < this.blockBuilderForm.fields.length) {
        const source = this.blockBuilderForm.fields[index];
        const clone = JSON.parse(JSON.stringify(source));
        clone.id = `fld_${crypto.randomUUID().slice(0, 8)}`;
        clone.label = `${clone.label || 'Campo'} (Copia)`;
        this.blockBuilderForm.fields.splice(index + 1, 0, clone);
        setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      }
    },


    setBlockBuilderFieldWidth(index: any, width: any) {
      if (this.blockBuilderForm?.fields?.[index]) {
        this.blockBuilderForm.fields[index].width = width;
      }
    },


    removeBlockBuilderField(index: any) {
      if (index >= 0 && index < this.blockBuilderForm.fields.length) {
        this.blockBuilderForm.fields.splice(index, 1);
      }
    },


    moveBlockBuilderField(fromIndex: any, toIndex: any, side: any = null) {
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


    moveBlockBuilderFieldToEnd(fromIndex: any) {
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
          existingBlock.fields.forEach((f: any) => oldFieldMap.set(f.id, f));
        }

        // Transferir valores previos si existen
        fields.forEach((f: any) => {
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
    setCustomFieldWidth(tabId: any, blockIndex: any, fieldIndex: any, width: any) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (Array.isArray(blk.fields) && blk.fields[fieldIndex]) {
        blk.fields[fieldIndex].width = width;
        this.scheduleAutoSave();
      }
    },


    addQuickFieldToCustomBlock(tabId: any, blockIndex: any, type = 'textarea', width = 'full') {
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


    removeCustomFieldFromBlock(tabId: any, blockIndex: any, fieldIndex: any) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      const blk = tab.blocks[blockIndex];
      if (Array.isArray(blk.fields) && fieldIndex >= 0 && fieldIndex < blk.fields.length) {
        blk.fields.splice(fieldIndex, 1);
        this.scheduleAutoSave();
      }
    },


    incrementCustomFieldStat(tabId: any, blockIndex: any, fieldIndex: any, delta: any) {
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


    removeCustomTabBlock(tabId: any, blockIndex: any) {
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


    moveCustomTabBlock(tabId: any, fromIndex: any, toIndex: any) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks)) return;
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      if (fromIndex >= tab.blocks.length || toIndex >= tab.blocks.length) return;

      const [moved] = tab.blocks.splice(fromIndex, 1);
      tab.blocks.splice(toIndex, 0, moved);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },


    toggleCustomBlockCollapse(tabId: any, blockIndex: any) {
      const tab = this.getCustomTab(tabId);
      if (!tab || !Array.isArray(tab.blocks) || !tab.blocks[blockIndex]) return;
      tab.blocks[blockIndex].isCollapsed = !tab.blocks[blockIndex].isCollapsed;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },


    // ── GESTIÓN DE IMÁGENES / GIFS EN CAMPOS PERSONALIZADOS ────────
    _findCustomField(tabId: any, fieldId: any) {
      if (!this.active || !Array.isArray(this.active.customTabs)) return null;
      const tab = this.active.customTabs.find((t: any) => t.id === tabId);
      if (!tab || !Array.isArray(tab.blocks)) return null;
      const searchList = (list: any): any => {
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


    uploadCustomFieldImage(event: any, tabId: any, fieldId: any) {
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


    async processCroppedCustomField(file: any, targetRef: any) {
      if (!this.active) return;
      const [tabId, fieldId] = (targetRef || '').split(':');
      const found = this._findCustomField(tabId, fieldId);
      if (!found) return;

      try {
        const { dataUrl, compressedKB } = await (compressImageWithStats as any)(file, 1280, 720);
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


    async processCroppedCustomFieldGif(dataUrl: any, cssTransform: any, targetRef: any) {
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


    reCropCustomFieldImage(tabId: any, fieldId: any) {
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field.value) return;

      const dataUrl = found.field.value;
      const isGif = found.field.imageIsGif || isMediaGifUrl(dataUrl);

      fetch(dataUrl)
        .then((res: any) => res.blob())
        .then((blob: any) => {
          const file = new File([blob], isGif ? 'recrop.gif' : 'recrop.png', { type: isGif ? 'image/gif' : 'image/png' });
          window.Alpine?.store('app')?.openCropper(file, 'custom_field', `${tabId}:${fieldId}`);
        })
        .catch((err: any) => {
          console.error('[customTabs] Error al re-encuadrar imagen:', err);
          window.Alpine?.store('app')?.toast('No se pudo re-encuadrar la imagen.', 'error');
        });
    },


    async flipCustomFieldImage(tabId: any, fieldId: any) {
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field.value) return;

      const field = found.field;
      const isGif = field.imageIsGif || isMediaGifUrl(field.value);
      if (isGif) {
        field.imageTransform = this._toggleCssFlipX(field.imageTransform || '');
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Efecto espejo aplicado al GIF.', 'success');
        return;
      }

      try {
        const flipped = await this._transformDataUrl(field.value, (img: any, canvas: any, ctx: any) => {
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


    async rotateCustomFieldImage(tabId: any, fieldId: any) {
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field.value) return;

      const field = found.field;
      const isGif = field.imageIsGif || isMediaGifUrl(field.value);
      if (isGif) {
        field.imageTransform = this._rotateCssTransform(field.imageTransform || '', 90);
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Rotación aplicada al GIF.', 'success');
        return;
      }

      try {
        const rotated = await this._transformDataUrl(field.value, (img: any, canvas: any, ctx: any) => {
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


    toggleCustomFieldImageFit(tabId: any, fieldId: any) {
      if (this.active?.isLocked) return;
      const found = this._findCustomField(tabId, fieldId);
      if (!found || !found.field) return;
      if (isStudioFieldProtected(found.field) && (!this.studioOpen || this.studioPreviewMode)) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Ajuste de imagen');
      found.field.imageFit = (found.field.imageFit || 'cover') === 'cover' ? 'contain' : 'cover';
      this.scheduleAutoSave();
    },


    removeCustomFieldImage(tabId: any, fieldId: any) {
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
  });
}
