/**
 * app/export.js
 * Submódulo unificado de exportación (PDF editorial, Imagen PNG y respaldo JSON).
 */

import { exportCharacterJSON } from '@features/export/exportEngine.js';
import { rehydrateBlobsToDataUrls } from '@core/db/mediaBlobStore.ts';
import { formatRichText } from '@core/rich-text/textFormatterEngine.js';
import { ls } from '@core/db/storage.ts';

let _unifiedVisualExporterPromise = null;
function loadUnifiedVisualExporter() {
  if (!_unifiedVisualExporterPromise) {
    _unifiedVisualExporterPromise = import('@features/export/unifiedSheetVisualExporter.ts');
  }
  return _unifiedVisualExporterPromise;
}

let _imageExporterPromise = null;
function loadImageExporter() {
  if (!_imageExporterPromise) {
    _imageExporterPromise = import('@features/export/imageExporter.ts');
  }
  return _imageExporterPromise;
}

let _pdfExporterPromise = null;
function loadPdfExporter() {
  if (!_pdfExporterPromise) {
    _pdfExporterPromise = import('@features/export/pdfExporter.ts');
  }
  return _pdfExporterPromise;
}

let _classicVisualExporterPromise = null;
function loadClassicVisualExporter() {
  if (!_classicVisualExporterPromise) {
    _classicVisualExporterPromise = import('@features/export/classicSheetVisualExporter.ts');
  }
  return _classicVisualExporterPromise;
}

let _classicExportModelPromise = null;
function loadClassicExportModel() {
  if (!_classicExportModelPromise) {
    _classicExportModelPromise = import('@features/export/classicSheetExportModel.ts');
  }
  return _classicExportModelPromise;
}

export function createExportMethods() {
  return {
    // ── Modal unificado de Exportación (PDF + Imagen PNG/WebP + JSON) ──
    showExportModal: false,
    exportModalTab: 'image', // 'pdf' | 'image' | 'json'
    exportTargetCharId: null,
    exportImagePreset: 'complete', // 'complete' | 'compact'
    exportImageTheme: 'theme', // 'theme' | 'dark' | 'light'
    exportImageBackground: 'sheet', // 'sheet' | 'solid' | 'transparent'
    exportImageFormat: 'png', // 'png' | 'webp'
    exportImageScale: 2, // 1 | 2 | 3
    exportImagePreviewUrl: '',
    exportImageLoading: false,
    exportImageError: '',
    exportImageMeta: { width: 0, height: 0, sizeKb: 0 },
    _exportPreviewSeq: 0,

    // ── Estado de Exportación PDF Editorial (SnapDOM + pdf-lib en Ficha A) ──
    exportPdfTheme: 'theme', // 'theme' | 'light' | 'dark'
    exportPdfBackground: 'sheet', // 'sheet' | 'solid'
    exportPdfIncludeImages: true,
    exportPdfPreviews: [],
    exportPdfPageCount: 0,
    exportPdfLoading: false,
    exportPdfError: '',
    _exportPdfSeq: 0,

    // ── Estado de Estudio de Exportación Visual de Ficha B (Dossier ZIP / PDF / PNG) ──
    classicExportSections: [],
    classicExportSelectedIds: [],
    classicExportActiveSectionId: '',
    classicExportFormat: 'zip-png', // 'zip-png' | 'zip-webp' | 'pdf' | 'png-single'
    classicExportOrientation: 'portrait', // 'portrait' | 'landscape'
    classicExportTheme: 'theme', // 'theme' | 'dark' | 'light'
    classicExportBackground: 'sheet', // 'sheet' | 'solid' | 'transparent'
    classicExportScale: 2, // 1 | 2 | 3
    classicExportIncludeImages: true,
    classicExportShowPageNumbers: true,
    classicExportPreviewHtml: '',
    classicExportStageWidth: 820,
    classicExportRunning: false,
    classicExportProgress: { phase: 'preparing', current: 0, total: 0, sectionLabel: '' },
    classicExportError: '',
    _classicExportAbort: null,

    get exportTargetChar() {
      return this.resolveExportTargetChar();
    },

    resolveExportTargetChar() {
      const charStore = window.Alpine?.store('characters');
      if (!charStore) return null;
      if (this.exportTargetCharId) {
        if (charStore.active?.id === this.exportTargetCharId) {
          return charStore.active;
        }
        const match = Array.isArray(charStore.list)
          ? charStore.list.find(c => c.id === this.exportTargetCharId)
          : null;
        if (match) return match;
      }
      return charStore.active || null;
    },

    openExportModal(charId = null, initialTab = null) {
      const charStore = window.Alpine?.store('characters');
      const targetId = charId || charStore?.active?.id || null;
      if (!targetId && !charStore?.active) {
        this.toast?.('No hay ningún personaje seleccionado para exportar.', 'warning');
        return;
      }

      this.exportTargetCharId = targetId;
      const targetChar = this.resolveExportTargetChar();
      const isClassicSheet = targetChar?.sheetType === 'classic';
      if (isClassicSheet) {
        this.exportModalTab = initialTab === 'json' ? 'json' : 'classic-dossier';
      } else {
        const autoTab = 'image';
        this.exportModalTab = ['pdf', 'image', 'json'].includes(initialTab) ? initialTab : autoTab;
      }

      this.exportImageError = '';
      this.exportPdfError = '';
      this.classicExportError = '';
      this.revokeExportImagePreview();
      this.revokeExportPdfPreviews();
      this.exportPdfPageCount = 0;

      const savedImgPrefs = ls?.getJSON?.('superficha_image_export_prefs');
      if (savedImgPrefs && typeof savedImgPrefs === 'object') {
        if (savedImgPrefs.preset === 'complete' || savedImgPrefs.preset === 'compact') {
          this.exportImagePreset = savedImgPrefs.preset;
        }
        if (savedImgPrefs.theme === 'theme' || savedImgPrefs.theme === 'dark' || savedImgPrefs.theme === 'light') {
          this.exportImageTheme = savedImgPrefs.theme;
        }
        if (savedImgPrefs.background === 'sheet' || savedImgPrefs.background === 'solid' || savedImgPrefs.background === 'transparent') {
          this.exportImageBackground = savedImgPrefs.background;
        }
        if (savedImgPrefs.format === 'png' || savedImgPrefs.format === 'webp') {
          this.exportImageFormat = savedImgPrefs.format;
        }
        if ([1, 2, 3].includes(Number(savedImgPrefs.scale))) {
          this.exportImageScale = Number(savedImgPrefs.scale);
        }
      }

      const savedPdfPrefs = ls?.getJSON?.('superficha_pdf_export_prefs');
      if (savedPdfPrefs && typeof savedPdfPrefs === 'object') {
        if (savedPdfPrefs.theme === 'theme' || savedPdfPrefs.theme === 'light' || savedPdfPrefs.theme === 'dark') {
          this.exportPdfTheme = savedPdfPrefs.theme;
        }
        if (savedPdfPrefs.background === 'sheet' || savedPdfPrefs.background === 'solid') {
          this.exportPdfBackground = savedPdfPrefs.background;
        }
        if (typeof savedPdfPrefs.includeImages === 'boolean') {
          this.exportPdfIncludeImages = savedPdfPrefs.includeImages;
        }
      }

      const savedClassicPrefs = ls?.getJSON?.('superficha_classic_export_prefs');
      if (savedClassicPrefs && typeof savedClassicPrefs === 'object') {
        if (['zip-png', 'zip-webp', 'pdf', 'png-single'].includes(savedClassicPrefs.format)) {
          this.classicExportFormat = savedClassicPrefs.format;
        }
        if (savedClassicPrefs.orientation === 'portrait' || savedClassicPrefs.orientation === 'landscape') {
          this.classicExportOrientation = savedClassicPrefs.orientation;
        }
        if (['theme', 'dark', 'light'].includes(savedClassicPrefs.theme)) {
          this.classicExportTheme = savedClassicPrefs.theme;
        }
        if (['sheet', 'solid', 'transparent'].includes(savedClassicPrefs.background)) {
          this.classicExportBackground = savedClassicPrefs.background;
        }
        if ([1, 2, 3].includes(Number(savedClassicPrefs.scale))) {
          this.classicExportScale = Number(savedClassicPrefs.scale);
        }
        if (typeof savedClassicPrefs.includeImages === 'boolean') {
          this.classicExportIncludeImages = savedClassicPrefs.includeImages;
        }
        if (typeof savedClassicPrefs.showPageNumbers === 'boolean') {
          this.classicExportShowPageNumbers = savedClassicPrefs.showPageNumbers;
        }
      }

      this.showExportModal = true;

      if (this.exportModalTab === 'classic-dossier') {
        void this.initClassicExportStudio();
      } else if (this.exportModalTab === 'pdf') {
        void this.refreshExportPdfPreview();
      } else if (this.exportModalTab === 'image') {
        void this.refreshExportImagePreview();
      }
    },

    closeExportModal() {
      this.cancelClassicExport();
      this.showExportModal = false;
      this._exportPreviewSeq++;
      this._exportPdfSeq++;
      this.exportImageLoading = false;
      this.exportPdfLoading = false;
      this.revokeExportPdfPreviews();
      this.revokeExportImagePreview();
    },

    revokeExportPdfPreviews() {
      if (Array.isArray(this.exportPdfPreviews) && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        this.exportPdfPreviews.forEach((url) => {
          if (typeof url === 'string' && url.startsWith('blob:')) {
            try { URL.revokeObjectURL(url); } catch { /* ignore */ }
          }
        });
      }
      this.exportPdfPreviews = [];
    },

    revokeExportImagePreview() {
      if (this.exportImagePreviewUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try {
          URL.revokeObjectURL(this.exportImagePreviewUrl);
        } catch {
          // ignore
        }
      }
      this.exportImagePreviewUrl = '';
    },

    getExportImageOptions() {
      const theme = ['theme', 'dark', 'light'].includes(this.exportImageTheme) ? this.exportImageTheme : 'theme';
      const background = ['sheet', 'solid', 'transparent'].includes(this.exportImageBackground)
        ? this.exportImageBackground
        : 'sheet';
      return {
        preset: this.exportImagePreset === 'compact' ? 'compact' : 'complete',
        theme,
        background,
        format: this.exportImageFormat === 'webp' ? 'webp' : 'png',
        scale: [1, 2, 3].includes(Number(this.exportImageScale)) ? Number(this.exportImageScale) : 2,
        hideTierBadge: false,
      };
    },

    saveExportImagePreferences() {
      ls?.setJSON?.('superficha_image_export_prefs', {
        preset: this.exportImagePreset,
        theme: this.exportImageTheme,
        background: this.exportImageBackground,
        format: this.exportImageFormat,
        scale: this.exportImageScale,
      });
    },

    getExportPdfOptions() {
      const theme = ['theme', 'light', 'dark'].includes(this.exportPdfTheme) ? this.exportPdfTheme : 'theme';
      const background = this.exportPdfBackground === 'solid' ? 'solid' : 'sheet';
      return {
        theme,
        background,
        includeImages: Boolean(this.exportPdfIncludeImages),
      };
    },

    saveExportPdfPreferences() {
      const prefs = {
        theme: this.exportPdfTheme,
        includeImages: this.exportPdfIncludeImages,
      };
      if (this.exportPdfBackground === 'solid') {
        prefs.background = 'solid';
      }
      ls?.setJSON?.('superficha_pdf_export_prefs', prefs);
    },

    setExportModalTab(tab) {
      if (!['pdf', 'image', 'json', 'classic-dossier'].includes(tab)) return;
      const isClassic = this.resolveExportTargetChar()?.sheetType === 'classic';
      if (isClassic && !['classic-dossier', 'json'].includes(tab)) {
        this.exportModalTab = 'classic-dossier';
        void this.initClassicExportStudio();
        return;
      }
      if (!isClassic && tab === 'classic-dossier') {
        this.exportModalTab = 'image';
        return;
      }
      this.exportModalTab = tab;
      if (tab === 'classic-dossier') {
        void this.initClassicExportStudio();
      } else if (tab === 'pdf' && this.exportPdfPreviews.length === 0 && !this.exportPdfLoading) {
        void this.refreshExportPdfPreview();
      } else if (tab === 'image' && !this.exportImagePreviewUrl && !this.exportImageLoading) {
        void this.refreshExportImagePreview();
      }
    },

    // ── Acciones del Estudio Visual de Ficha B ──────────────────────
    async initClassicExportStudio() {
      const targetChar = this.resolveExportTargetChar();
      if (!targetChar) return;
      this.classicExportError = '';
      try {
        const model = await loadClassicExportModel();
        const inventory = model.buildClassicExportInventory(targetChar);
        this.classicExportSections = inventory;
        const defaults = inventory.filter((s) => s.defaultSelected).map((s) => s.id);
        this.classicExportSelectedIds = defaults.length > 0 ? defaults : inventory.slice(0, 1).map((s) => s.id);
        this.classicExportActiveSectionId = this.classicExportSelectedIds[0] || inventory[0]?.id || '';
        await this.refreshClassicExportPreview();
      } catch (err) {
        console.error('[export] Error inicializando Estudio Ficha B:', err);
        this.classicExportError = 'No se pudo cargar el inventario de secciones.';
      }
    },

    isClassicSectionSelected(sectionId) {
      return Array.isArray(this.classicExportSelectedIds) && this.classicExportSelectedIds.includes(sectionId);
    },

    toggleClassicExportSection(sectionId) {
      if (!sectionId) return;
      const current = Array.isArray(this.classicExportSelectedIds) ? [...this.classicExportSelectedIds] : [];
      const idx = current.indexOf(sectionId);
      if (idx >= 0) {
        current.splice(idx, 1);
      } else {
        current.push(sectionId);
        this.classicExportActiveSectionId = sectionId;
      }
      this.classicExportSelectedIds = current;
      if (!current.includes(this.classicExportActiveSectionId) && current.length > 0) {
        this.classicExportActiveSectionId = current[0];
      }
      void this.refreshClassicExportPreview();
    },

    selectClassicExportSections(mode = 'filled') {
      const all = Array.isArray(this.classicExportSections) ? this.classicExportSections : [];
      if (mode === 'all') {
        this.classicExportSelectedIds = all.map((s) => s.id);
      } else if (mode === 'none') {
        this.classicExportSelectedIds = [];
      } else {
        const filled = all.filter((s) => s.defaultSelected).map((s) => s.id);
        this.classicExportSelectedIds = filled.length > 0 ? filled : all.slice(0, 1).map((s) => s.id);
      }
      if (this.classicExportSelectedIds.length > 0 && !this.classicExportSelectedIds.includes(this.classicExportActiveSectionId)) {
        this.classicExportActiveSectionId = this.classicExportSelectedIds[0];
      }
      void this.refreshClassicExportPreview();
    },

    setClassicExportPreviewSection(sectionId) {
      if (!sectionId) return;
      this.classicExportActiveSectionId = sectionId;
      void this.refreshClassicExportPreview();
    },

    getClassicExportOrderedSelected() {
      const selectedSet = new Set(this.classicExportSelectedIds || []);
      return (this.classicExportSections || []).filter((s) => selectedSet.has(s.id));
    },

    stepClassicExportPreview(delta) {
      const list = this.getClassicExportOrderedSelected();
      const pool = list.length > 0 ? list : (this.classicExportSections || []);
      if (pool.length === 0) return;
      const curIdx = Math.max(0, pool.findIndex((s) => s.id === this.classicExportActiveSectionId));
      const nextIdx = (curIdx + delta + pool.length) % pool.length;
      this.classicExportActiveSectionId = pool[nextIdx].id;
      void this.refreshClassicExportPreview();
    },

    setClassicExportOption(key, value) {
      if (key === 'format') this.classicExportFormat = value;
      else if (key === 'orientation') this.classicExportOrientation = value === 'landscape' ? 'landscape' : 'portrait';
      else if (key === 'theme') this.classicExportTheme = value;
      else if (key === 'background') this.classicExportBackground = value;
      else if (key === 'scale') this.classicExportScale = Number(value) || 2;
      else if (key === 'includeImages') this.classicExportIncludeImages = Boolean(value);
      else if (key === 'showPageNumbers') this.classicExportShowPageNumbers = Boolean(value);
      ls?.setJSON?.('superficha_classic_export_prefs', {
        format: this.classicExportFormat,
        orientation: this.classicExportOrientation,
        theme: this.classicExportTheme,
        background: this.classicExportBackground,
        scale: this.classicExportScale,
        includeImages: this.classicExportIncludeImages,
        showPageNumbers: this.classicExportShowPageNumbers,
      });
      void this.refreshClassicExportPreview();
    },

    async refreshClassicExportPreview() {
      const targetChar = this.resolveExportTargetChar();
      if (!targetChar) return;
      const all = this.classicExportSections || [];
      const selected = this.getClassicExportOrderedSelected();
      const active =
        all.find((s) => s.id === this.classicExportActiveSectionId) ||
        selected[0] ||
        all[0];
      if (!active) {
        this.classicExportPreviewHtml = '';
        return;
      }
      const pageList = selected.length > 0 ? selected : all;
      const pageIdx = Math.max(0, pageList.findIndex((s) => s.id === active.id));
      try {
        const exporter = await loadClassicVisualExporter();
        const { html, width } = exporter.buildClassicSectionStageHtml(targetChar, active, pageIdx, Math.max(1, pageList.length), {
          orientation: this.classicExportOrientation,
          theme: this.classicExportTheme,
          background: this.classicExportBackground,
          includeImages: this.classicExportIncludeImages,
          showPageNumbers: this.classicExportShowPageNumbers,
        });
        this.classicExportStageWidth = width || 820;
        this.classicExportPreviewHtml = html;
      } catch (err) {
        console.error('[export] Error generando vista previa Ficha B:', err);
      }
    },

    cancelClassicExport() {
      if (this._classicExportAbort) {
        try {
          this._classicExportAbort.abort();
        } catch {
          // ignore
        }
        this._classicExportAbort = null;
      }
      this.classicExportRunning = false;
    },

    async runClassicExportDownload() {
      if (this.classicExportRunning) return;
      const targetChar = this.resolveExportTargetChar();
      if (!targetChar) return;

      const selectedIds =
        this.classicExportFormat === 'png-single'
          ? [this.classicExportActiveSectionId || this.classicExportSelectedIds?.[0]].filter(Boolean)
          : [...(this.classicExportSelectedIds || [])];

      if (selectedIds.length === 0) {
        this.toast?.('Selecciona al menos una sección para exportar.', 'warning');
        return;
      }

      this.classicExportRunning = true;
      this.classicExportError = '';
      this.classicExportProgress = { phase: 'preparing', current: 0, total: selectedIds.length, sectionLabel: '' };
      const controller = new AbortController();
      this._classicExportAbort = controller;

      try {
        const exporter = await loadClassicVisualExporter();
        const result = await exporter.exportClassicSheetVisual(targetChar, {
          sectionIds: selectedIds,
          format: this.classicExportFormat,
          orientation: this.classicExportOrientation,
          theme: this.classicExportTheme,
          background: this.classicExportBackground,
          scale: this.classicExportScale,
          includeImages: this.classicExportIncludeImages,
          showPageNumbers: this.classicExportShowPageNumbers,
          signal: controller.signal,
          onProgress: (p) => {
            this.classicExportProgress = { ...p };
          },
        });
        exporter.triggerBlobDownload(result.blob, result.filename);
        this.toast?.(
          result.format === 'png-single'
            ? `Lámina exportada (${result.filename}).`
            : `Dossier exportado: ${result.pageCount} ${result.pageCount === 1 ? 'sección' : 'secciones'} (${result.filename}).`,
          'success'
        );
      } catch (err) {
        if (controller.signal.aborted) {
          this.toast?.('Exportación cancelada.', 'info');
        } else {
          console.error('[export] Error exportando Ficha B:', err);
          this.classicExportError = err?.message || 'Error al exportar la Ficha B.';
          this.toast?.(this.classicExportError, 'error');
        }
      } finally {
        this._classicExportAbort = null;
        this.classicExportRunning = false;
      }
    },

    setExportPdfTheme(theme) {
      const next = ['theme', 'light', 'dark'].includes(theme) ? theme : 'theme';
      if (this.exportPdfTheme === next && this.exportPdfPreviews.length > 0) return;
      this.exportPdfTheme = next;
      this.saveExportPdfPreferences();
      if (this.showExportModal && this.exportModalTab === 'pdf') {
        void this.refreshExportPdfPreview();
      }
    },

    setExportPdfBackground(bg) {
      const next = bg === 'solid' ? 'solid' : 'sheet';
      if (this.exportPdfBackground === next && this.exportPdfPreviews.length > 0) return;
      this.exportPdfBackground = next;
      this.saveExportPdfPreferences();
      if (this.showExportModal && this.exportModalTab === 'pdf') {
        void this.refreshExportPdfPreview();
      }
    },

    toggleExportPdfImages() {
      this.exportPdfIncludeImages = !this.exportPdfIncludeImages;
      this.saveExportPdfPreferences();
      if (this.showExportModal && this.exportModalTab === 'pdf') {
        void this.refreshExportPdfPreview();
      }
    },

    async refreshExportPdfPreview() {
      const char = this.resolveExportTargetChar();
      if (!char) {
        this.revokeExportPdfPreviews();
        this.exportPdfPageCount = 0;
        this.exportPdfError = 'No hay ninguna ficha seleccionada.';
        return;
      }

      const seq = ++this._exportPdfSeq;
      this.exportPdfLoading = true;
      this.exportPdfError = '';

      try {
        if (char.sheetType !== 'classic') {
          const { renderUnifiedSheetVisual } = await loadUnifiedVisualExporter();
          const opts = this.getExportPdfOptions();
          const result = await renderUnifiedSheetVisual(char, {
            preset: 'complete',
            theme: opts.theme,
            background: opts.background,
            format: 'png',
            scale: 1,
            includeImages: opts.includeImages,
          });
          if (seq !== this._exportPdfSeq || !this.showExportModal) return;

          this.revokeExportPdfPreviews();
          const previewUrl =
            typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
              ? URL.createObjectURL(result.blob)
              : '';
          this.exportPdfPreviews = previewUrl ? [previewUrl] : [];
          this.exportPdfPageCount = 1;
          return;
        }

        const { renderClassicPdfPages } = await loadPdfExporter();
        const result = await renderClassicPdfPages(char, this.getExportPdfOptions());
        if (seq !== this._exportPdfSeq || !this.showExportModal) return;

        this.revokeExportPdfPreviews();
        this.exportPdfPreviews = result.previews;
        this.exportPdfPageCount = result.pageCount;
      } catch (err) {
        if (seq !== this._exportPdfSeq) return;
        console.error('[Export] PDF preview failed:', err);
        this.exportPdfError = 'No se pudo generar la vista previa del PDF en este navegador.';
      } finally {
        if (seq === this._exportPdfSeq) {
          this.exportPdfLoading = false;
        }
      }
    },

    async downloadExportPdf() {
      const char = this.resolveExportTargetChar();
      if (!char) {
        this.toast?.('No hay ningún personaje para exportar.', 'warning');
        return;
      }
      try {
        if (char.sheetType !== 'classic') {
          const { renderUnifiedSheetVisual, buildUnifiedExportFilename, triggerBlobDownload } =
            await loadUnifiedVisualExporter();
          const opts = this.getExportPdfOptions();
          const result = await renderUnifiedSheetVisual(char, {
            preset: 'complete',
            theme: opts.theme,
            background: opts.background,
            format: 'pdf',
            scale: 2,
            includeImages: opts.includeImages,
          });
          const filename = buildUnifiedExportFilename(char, 'pdf');
          triggerBlobDownload(result.blob, filename);
          const sizeKB = Math.max(1, Math.round(result.blob.size / 1024));
          this.toast?.(`PDF descargado (${result.width}×${result.height} · ${sizeKB} KB): ${filename}`, 'success');
          return;
        }

        const { downloadClassicCharacterPdf } = await loadPdfExporter();
        const { filename, pageCount } = await downloadClassicCharacterPdf(char, this.getExportPdfOptions());
        this.toast?.(`PDF descargado (${pageCount} pág.): ${filename}`, 'success');
      } catch (err) {
        console.error('[Export] PDF download failed:', err);
        this.toast?.('No se pudo generar el archivo PDF.', 'error');
      }
    },

    setExportImagePreset(preset) {
      const next = preset === 'compact' ? 'compact' : 'complete';
      if (this.exportImagePreset === next && this.exportImagePreviewUrl) return;
      this.exportImagePreset = next;
      this.saveExportImagePreferences();
      if (this.showExportModal && this.exportModalTab === 'image') {
        void this.refreshExportImagePreview();
      }
    },

    setExportImageTheme(theme) {
      const next = ['theme', 'dark', 'light'].includes(theme) ? theme : 'theme';
      if (this.exportImageTheme === next && this.exportImagePreviewUrl) return;
      this.exportImageTheme = next;
      this.saveExportImagePreferences();
      if (this.showExportModal && this.exportModalTab === 'image') {
        void this.refreshExportImagePreview();
      }
    },

    setExportImageBackground(background) {
      const next = ['sheet', 'solid', 'transparent'].includes(background) ? background : 'sheet';
      if (this.exportImageBackground === next && this.exportImagePreviewUrl) return;
      this.exportImageBackground = next;
      this.saveExportImagePreferences();
      if (this.showExportModal && this.exportModalTab === 'image') {
        void this.refreshExportImagePreview();
      }
    },

    setExportImageFormat(format) {
      const next = format === 'webp' ? 'webp' : 'png';
      this.exportImageFormat = next;
      this.saveExportImagePreferences();
    },

    setExportImageScale(scale) {
      const next = [1, 2, 3].includes(Number(scale)) ? Number(scale) : 2;
      this.exportImageScale = next;
      this.saveExportImagePreferences();
      if (this.exportImageMeta && this.exportImageMeta.baseWidth) {
        this.exportImageMeta = {
          ...this.exportImageMeta,
          width: Math.round(this.exportImageMeta.baseWidth * next),
          height: Math.round(this.exportImageMeta.baseHeight * next),
        };
      }
    },

    async refreshExportImagePreview() {
      const char = this.resolveExportTargetChar();
      if (!char) {
        this.revokeExportImagePreview();
        this.exportImageError = 'No hay ninguna ficha seleccionada.';
        return;
      }

      const seq = ++this._exportPreviewSeq;
      this.exportImageLoading = true;
      this.exportImageError = '';

      try {
        if (char.sheetType !== 'classic') {
          const { renderUnifiedSheetVisual } = await loadUnifiedVisualExporter();
          const opts = this.getExportImageOptions();
          const result = await renderUnifiedSheetVisual(char, {
            preset: opts.preset,
            theme: opts.theme,
            background: opts.background,
            format: 'png',
            scale: 1,
            hideTierBadge: opts.hideTierBadge,
          });
          if (seq !== this._exportPreviewSeq || !this.showExportModal) return;

          this.revokeExportImagePreview();
          if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            this.exportImagePreviewUrl = URL.createObjectURL(result.blob);
          }
          const targetScale = Number(opts.scale) || 2;
          this.exportImageMeta = {
            baseWidth: result.width,
            baseHeight: result.height,
            width: Math.round(result.width * targetScale),
            height: Math.round(result.height * targetScale),
            sizeKb: Math.max(1, Math.round(result.blob.size / 1024)),
          };
          return;
        }

        const { exportCharacterImageBlob } = await loadImageExporter();
        const result = await exportCharacterImageBlob(char, this.getExportImageOptions());
        if (seq !== this._exportPreviewSeq || !this.showExportModal) return;

        this.revokeExportImagePreview();
        if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          this.exportImagePreviewUrl = URL.createObjectURL(result.blob);
        }
        this.exportImageMeta = {
          width: result.width,
          height: result.height,
          sizeKb: Math.max(1, Math.round(result.blob.size / 1024)),
        };
      } catch (err) {
        if (seq !== this._exportPreviewSeq) return;
        console.error('[Export] Image preview failed:', err);
        this.exportImageError = 'No se pudo generar la vista previa de imagen en este navegador.';
      } finally {
        if (seq === this._exportPreviewSeq) {
          this.exportImageLoading = false;
        }
      }
    },

    async downloadExportImage() {
      const char = this.resolveExportTargetChar();
      if (!char) {
        this.toast?.('No hay ningún personaje para exportar.', 'warning');
        return;
      }
      try {
        if (char.sheetType !== 'classic') {
          const { renderUnifiedSheetVisual, buildUnifiedExportFilename, triggerBlobDownload } =
            await loadUnifiedVisualExporter();
          const opts = this.getExportImageOptions();
          const result = await renderUnifiedSheetVisual(char, {
            preset: opts.preset,
            theme: opts.theme,
            background: opts.background,
            format: opts.format,
            scale: opts.scale,
            hideTierBadge: opts.hideTierBadge,
          });
          const filename = buildUnifiedExportFilename(char, result.extension);
          triggerBlobDownload(result.blob, filename);
          const sizeKB = Math.max(1, Math.round(result.blob.size / 1024));
          this.toast?.(`Imagen ${result.extension.toUpperCase()} descargada (${result.width}×${result.height} · ${sizeKB} KB): ${filename}`, 'success');
          return;
        }

        const { downloadCharacterImage } = await loadImageExporter();
        const { filename } = await downloadCharacterImage(char, this.getExportImageOptions());
        this.toast?.(`Imagen descargada: ${filename}`, 'success');
      } catch (err) {
        console.error('[Export] Image download failed:', err);
        this.toast?.('No se pudo descargar la imagen.', 'error');
      }
    },

    async copyExportImage() {
      const char = this.resolveExportTargetChar();
      if (!char) {
        this.toast?.('No hay ningún personaje para copiar.', 'warning');
        return;
      }
      try {
        if (char.sheetType !== 'classic') {
          const { renderUnifiedSheetVisual, copyPngBlobToClipboard } = await loadUnifiedVisualExporter();
          const opts = this.getExportImageOptions();
          const result = await renderUnifiedSheetVisual(char, {
            preset: opts.preset,
            theme: opts.theme,
            background: opts.background,
            format: 'png',
            scale: opts.scale,
            hideTierBadge: opts.hideTierBadge,
          });
          await copyPngBlobToClipboard(result.blob);
          this.toast?.(`Imagen PNG copiada al portapapeles (${result.width}×${result.height}).`, 'success');
          return;
        }

        const { copyCharacterImageToClipboard } = await loadImageExporter();
        const copied = await copyCharacterImageToClipboard(char, this.getExportImageOptions());
        if (copied) {
          this.toast?.('Imagen PNG copiada al portapapeles.', 'success');
        } else {
          this.toast?.('Tu navegador no permite copiar imágenes directo; usa «Descargar PNG».', 'warning');
        }
      } catch (err) {
        console.error('[Export] Copy image failed:', err);
        this.toast?.('No se pudo copiar la imagen; usa «Descargar PNG».', 'warning');
      }
    },

    async exportTargetJSON() {
      const char = this.resolveExportTargetChar();
      const charStore = window.Alpine?.store('characters');
      if (!char) {
        this.toast?.('No hay ningún personaje para exportar.', 'warning');
        return;
      }
      if (charStore?.exportJSONForChar) {
        await charStore.exportJSONForChar(char.id);
        return;
      }
      await exportCharacterJSON(char);
      this.toast?.(`Ficha "${char.name || 'Personaje'}" exportada en JSON.`, 'success');
    },

    async copyTargetJSON() {
      const char = this.resolveExportTargetChar();
      const charStore = window.Alpine?.store('characters');
      if (!char) {
        this.toast?.('No hay ningún personaje para copiar.', 'warning');
        return;
      }
      if (charStore?.active?.id === char.id && typeof charStore.copyActiveJSONToClipboard === 'function') {
        await charStore.copyActiveJSONToClipboard();
        return;
      }
      try {
        const raw = window.Alpine?.raw ? window.Alpine.raw(char) : char;
        const copy = JSON.parse(JSON.stringify(raw));
        await rehydrateBlobsToDataUrls(copy);
        await navigator.clipboard.writeText(JSON.stringify(copy, null, 2));
        this.toast?.(`JSON de "${char.name || 'Personaje'}" copiado al portapapeles.`, 'success');
      } catch {
        this.toast?.('No se pudo copiar el JSON al portapapeles.', 'error');
      }
    },

    formatRichText(text) {
      return formatRichText(text);
    },
  };
}
