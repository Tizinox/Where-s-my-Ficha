/**
 * store/settings/faviconEngine.js
 * Motor de Favicon Isométrico 3D / 2D / Imagen Local (Easter Egg de Minecraft Heads y Skins).
 */

import {
  searchMinecraftHeads,
  resolveMinecraftHeadInput,
  getHeadRenderUrl,
  getRandomMinecraftHead,
  loadCoreHeads,
  loadExtendedHeadsDatabase,
  isExtendedHeadsLoaded,
  HEAD_CATEGORIES,
  POPULAR_HEAD_PRESETS
} from './minecraftHeadsDb.js';
import { ls } from '@core/db/storage.ts';

const RECENT_FAVICONS_KEY = 'sys_recent_favicons';
const MAX_RECENT_FAVICONS = 8;
const MAX_RECENT_DATAURL_CHARS = 95 * 1024;
const PAGE_SIZE = 24;

function sanitizeUploadedFaviconName(filename) {
  const raw = String(filename || '').replace(/\.[^.]+$/, '').trim();
  if (!raw) return 'Icono propio';
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (
    /^(sin\s*titulo|untitled|image|img|photo|captura|screenshot|descarga|download|background[-_\s]*rem|bg[-_\s]*rem|pasted)/i.test(normalized) ||
    /^[0-9a-f_-]{12,}$/i.test(normalized)
  ) {
    return 'Icono propio';
  }
  return raw.slice(0, 32);
}

function inferFaviconMimeType(url) {
  if (!url || typeof url !== 'string') return 'image/png';
  if (url.startsWith('data:image/svg+xml') || /\.svg(\?|$)/i.test(url)) return 'image/svg+xml';
  if (url.startsWith('data:image/webp') || /\.webp(\?|$)/i.test(url)) return 'image/webp';
  if (url.startsWith('data:image/gif') || /\.gif(\?|$)/i.test(url)) return 'image/gif';
  if (url.startsWith('data:image/jpeg') || /\.(jpe?g)(\?|$)/i.test(url)) return 'image/jpeg';
  if (/\.ico(\?|$)/i.test(url)) return 'image/x-icon';
  return 'image/png';
}

export function createFaviconEngineMethods() {
  return {
    faviconEasterEggUnlocked: false,
    faviconEngineMode: 'custom_heads', // 'custom_heads' | 'players' | 'upload'
    faviconPlayerRenderStyle: ls.get('sys_favicon_player_style') || '3d', // '3d' | '2d'
    activeFavicon: ls.get('sys_active_favicon') || '',
    activeFaviconName: ls.get('sys_active_favicon_name') || '',
    minecraftFaviconInput: ls.get('sys_favicon_player_input') || 'Steve',
    customHeadSearch: '',
    customHeadCategory: 'all',
    customHeadLimit: PAGE_SIZE,
    customHeadResults: [],
    customHeadHasMore: false,
    isLoadingHeads: false,
    selectedCustomHead: null,
    headCategories: HEAD_CATEGORIES,
    popularHeadPresets: POPULAR_HEAD_PRESETS,
    recentFavicons: [],
    pendingFaviconUploadName: '',
    uploadedFaviconRawUrl: '',
    faviconStatus: 'idle', // 'idle' | 'checking' | 'valid' | 'error'
    faviconStatusMessage: '',
    resolvedFaviconUrl: '',
    _resolvedForKey: '',
    _faviconCheckTimer: null,
    _faviconCheckSeq: 0,
    _customHeadSearchTimer: null,
    _customHeadSearchSeq: 0,

    initFaviconEngine() {
      if (ls.get('sys_easteregg_favicon') === 'true') {
        this.faviconEasterEggUnlocked = true;
      }
      const savedMode = ls.get('sys_favicon_mode');
      if (savedMode === 'custom_heads' || savedMode === 'players' || savedMode === 'upload') {
        this.faviconEngineMode = savedMode;
      }
      const savedStyle = ls.get('sys_favicon_player_style');
      if (savedStyle === '3d' || savedStyle === '2d') {
        this.faviconPlayerRenderStyle = savedStyle;
      }
      const savedRecent = ls.getJSON(RECENT_FAVICONS_KEY);
      if (Array.isArray(savedRecent)) {
        this.recentFavicons = savedRecent.filter(r => r && r.url && r.name).slice(0, MAX_RECENT_FAVICONS);
      }

      const savedFavicon = ls.get('sys_active_favicon');
      const savedName = ls.get('sys_active_favicon_name');
      if (savedFavicon) {
        this.activeFavicon = savedFavicon;
        this.activeFaviconName = savedName || '';
        this.resolvedFaviconUrl = savedFavicon;
        this.injectFaviconLink(savedFavicon);
      }

      // Cargar solo el modo activo para evitar condiciones de carrera entre pestañas
      if (this.faviconEngineMode === 'custom_heads') {
        this.searchCustomHeads('', this.customHeadCategory);
      } else if (this.faviconEngineMode === 'players') {
        this.checkFaviconUser();
      }
    },

    unlockFaviconEasterEgg() {
      this.faviconEasterEggUnlocked = true;
      ls.set('sys_easteregg_favicon', 'true');
      if (this.faviconEngineMode === 'custom_heads') {
        this.searchCustomHeads(this.customHeadSearch, this.customHeadCategory);
      } else if (this.faviconEngineMode === 'players') {
        this.checkFaviconUser();
      }
      window.Alpine?.store('app')?.toast('Easter Egg desbloqueado: Motor de Favicon 3D habilitado en Configuración.', 'success', 5000);
    },

    setFaviconEngineMode(mode) {
      if (!['custom_heads', 'players', 'upload'].includes(mode)) return;
      this.faviconEngineMode = mode;
      ls.set('sys_favicon_mode', mode);

      // Cancelar verificaciones en vuelo del modo anterior
      if (this._faviconCheckTimer) {
        clearTimeout(this._faviconCheckTimer);
        this._faviconCheckTimer = null;
      }
      this._faviconCheckSeq++;
      this.faviconStatus = 'idle';
      this.faviconStatusMessage = '';

      if (mode === 'custom_heads') {
        this.searchCustomHeads(this.customHeadSearch, this.customHeadCategory);
      } else if (mode === 'players') {
        this.checkFaviconUser();
      }
    },

    setFaviconPlayerRenderStyle(style) {
      const next = style === '2d' ? '2d' : '3d';
      if (this.faviconPlayerRenderStyle === next) return;
      this.faviconPlayerRenderStyle = next;
      ls.set('sys_favicon_player_style', next);
      this._resolvedForKey = '';
      if (this.faviconEngineMode === 'players') {
        this.checkFaviconUser();
      }
    },

    getFaviconPreviewUrl() {
      if (this.faviconEngineMode === 'custom_heads') {
        if (this.selectedCustomHead?.h) {
          return getHeadRenderUrl(this.selectedCustomHead.h, 128, '3d');
        }
        if (this.resolvedFaviconUrl) return this.resolvedFaviconUrl;
      } else if (this.faviconEngineMode === 'players') {
        if (this.resolvedFaviconUrl) return this.resolvedFaviconUrl;
        const nick = (this.minecraftFaviconInput || '').trim();
        if (nick) return this.getCalculatedFaviconUrl(nick);
      }
      return this.activeFavicon || '/favicon.png';
    },

    getFaviconPreviewName() {
      if (this.faviconEngineMode === 'custom_heads') {
        if (this.selectedCustomHead?.n) return this.selectedCustomHead.n;
        const q = (this.customHeadSearch || '').trim();
        if (q) {
          const direct = resolveMinecraftHeadInput(q);
          if (direct?.name) return direct.name;
        }
      } else if (this.faviconEngineMode === 'players') {
        const nick = (this.minecraftFaviconInput || '').trim();
        if (nick) return `${nick} (${this.faviconPlayerRenderStyle.toUpperCase()})`;
      }
      return this.activeFavicon ? (this.activeFaviconName || 'Personalizado') : 'Predeterminado';
    },

    _recordRecentFavicon(name, url, mode = this.faviconEngineMode) {
      if (!url || url === '/favicon.png') return;
      // Evitar saturar localStorage si es un GIF muy grande
      if (url.startsWith('data:') && url.length > MAX_RECENT_DATAURL_CHARS) return;
      const cleanName = String(name || 'Icono propio').trim();
      const filtered = (this.recentFavicons || []).filter(item => item.url !== url);
      this.recentFavicons = [{ name: cleanName, url, mode }, ...filtered].slice(0, MAX_RECENT_FAVICONS);
      ls.setJSON(RECENT_FAVICONS_KEY, this.recentFavicons);
    },

    removeRecentFavicon(url) {
      if (!url) return;
      this.recentFavicons = (this.recentFavicons || []).filter(item => item.url !== url);
      ls.setJSON(RECENT_FAVICONS_KEY, this.recentFavicons);
    },

    clearRecentFavicons() {
      this.recentFavicons = [];
      ls.remove(RECENT_FAVICONS_KEY);
      window.Alpine?.store('app')?.toast('Historial de iconos recientes limpiado.', 'info');
    },

    setFaviconCategory(catId) {
      const next = catId || 'all';
      this.searchCustomHeads(this.customHeadSearch, next, true);
    },

    _commitFavicon(url, name, toastMsg = null) {
      if (!url) return;
      this.activeFavicon = url;
      this.activeFaviconName = name || 'Personalizado';
      this.resolvedFaviconUrl = url;
      this.injectFaviconLink(url);
      ls.set('sys_active_favicon', url);
      ls.set('sys_active_favicon_name', this.activeFaviconName);
      this._recordRecentFavicon(this.activeFaviconName, url);
      if (toastMsg) {
        window.Alpine?.store('app')?.toast(toastMsg, 'success');
      }
    },

    applyRecentFavicon(entry) {
      if (!entry || !entry.url) return;
      this._commitFavicon(entry.url, entry.name, `Favicon "${entry.name}" aplicado a la pestaña.`);
      this.faviconStatus = 'valid';
      this.faviconStatusMessage = `✓ "${entry.name}" activo`;
    },

    searchCustomHeads(term, category, resetLimit = true) {
      if (term !== undefined) this.customHeadSearch = term;
      if (category !== undefined) this.customHeadCategory = category;
      if (resetLimit) this.customHeadLimit = PAGE_SIZE;

      if (this._customHeadSearchTimer) {
        clearTimeout(this._customHeadSearchTimer);
      }

      const seq = ++this._customHeadSearchSeq;

      this._customHeadSearchTimer = setTimeout(async () => {
        if (seq !== this._customHeadSearchSeq) return;
        const query = (this.customHeadSearch || '').trim();
        const cat = this.customHeadCategory || 'all';
        const limit = this.customHeadLimit || PAGE_SIZE;

        // Cargar catálogo base bajo demanda
        await loadCoreHeads().catch(() => {});
        if (seq !== this._customHeadSearchSeq) return;

        // Si el usuario busca (≥ 2 letras) y el catálogo extendido aún no está en memoria, cargarlo
        if (query.length >= 2 && !isExtendedHeadsLoaded()) {
          this.isLoadingHeads = true;
          // Mostrar resultados rápidos del catálogo base mientras carga el extendido
          const quickResults = searchMinecraftHeads(query, cat, limit + 1);
          this.customHeadHasMore = quickResults.length > limit;
          this.customHeadResults = quickResults.slice(0, limit);
          await loadExtendedHeadsDatabase().catch(() => {});
          this.isLoadingHeads = false;
          if (seq !== this._customHeadSearchSeq) return;
        }

        const directResolution = query ? resolveMinecraftHeadInput(query) : null;
        if (directResolution && (directResolution.type === 'hash' || directResolution.type === 'url')) {
          this.selectedCustomHead = null;
          this.faviconStatus = 'valid';
          this.resolvedFaviconUrl = directResolution.url;
          this.faviconStatusMessage = `✓ ${directResolution.name} detectado (pulsa Aplicar)`;
        } else if (directResolution && directResolution.type === 'item') {
          this.selectedCustomHead = {
            n: directResolution.name,
            h: directResolution.hash,
            c: directResolution.category,
            t: directResolution.tags
          };
          this.faviconStatus = 'valid';
          this.resolvedFaviconUrl = directResolution.url;
          this.faviconStatusMessage = `✓ "${directResolution.name}" encontrado`;
        } else if (!query) {
          if (this.faviconEngineMode === 'custom_heads' && !this.selectedCustomHead) {
            this.faviconStatus = 'idle';
            this.faviconStatusMessage = '';
          }
        }

        const fetched = searchMinecraftHeads(query, cat, limit + 1);
        this.customHeadHasMore = fetched.length > limit;
        this.customHeadResults = fetched.slice(0, limit);

        if (query.length >= 2 && !directResolution) {
          if (this.customHeadResults.length > 0) {
            const first = this.customHeadResults[0];
            this.selectedCustomHead = first;
            this.resolvedFaviconUrl = getHeadRenderUrl(first.h);
            this.faviconStatus = 'valid';
            this.faviconStatusMessage = `✓ "${first.n}" listo (${this.customHeadResults.length}${this.customHeadHasMore ? '+' : ''} resultados)`;
          } else {
            this.selectedCustomHead = null;
            this.faviconStatus = 'error';
            this.faviconStatusMessage = `No se encontraron cabezas para "${query}"`;
          }
        }
      }, 120);
    },

    loadMoreCustomHeads() {
      this.customHeadLimit = (this.customHeadLimit || PAGE_SIZE) + PAGE_SIZE;
      this.searchCustomHeads(this.customHeadSearch, this.customHeadCategory, false);
    },

    async pickRandomCustomHead() {
      await loadCoreHeads().catch(() => {});
      const randomItem = getRandomMinecraftHead(this.customHeadCategory);
      if (!randomItem) return;
      this.selectCustomHead(randomItem);
      this.applyCustomHeadFavicon(randomItem);
    },

    selectCustomHead(headItem) {
      if (!headItem) return;
      this.selectedCustomHead = headItem;
      const headName = headItem.n || headItem.name || 'Cabeza Personalizada';
      const headHash = headItem.h || headItem.hash;
      const url = getHeadRenderUrl(headHash);

      this.resolvedFaviconUrl = url;
      this.faviconStatus = 'valid';
      this.faviconStatusMessage = `✓ "${headName}" seleccionada (doble clic o Aplicar)`;
    },

    applyCustomHeadFavicon(headItem) {
      // 1. Si el usuario hizo clic/doble clic en un ítem específico, aplicarlo directamente
      if (headItem) {
        this.selectCustomHead(headItem);
        const headName = headItem.n || headItem.name || 'Cabeza Personalizada';
        const headHash = headItem.h || headItem.hash;
        const url = getHeadRenderUrl(headHash);
        this._commitFavicon(url, headName, `Favicon de "${headName}" aplicado a la pestaña.`);
        this.faviconStatus = 'valid';
        this.faviconStatusMessage = `✓ "${headName}" aplicado`;
        return;
      }

      // 2. Si el usuario pegó una URL, comando /give o hash directo en el buscador, priorizarlo
      const rawQuery = (this.customHeadSearch || '').trim();
      if (rawQuery) {
        const direct = resolveMinecraftHeadInput(rawQuery);
        if (direct && (direct.type === 'hash' || direct.type === 'url')) {
          this._commitFavicon(direct.url, direct.name, `Favicon "${direct.name}" aplicado a la pestaña.`);
          this.faviconStatus = 'valid';
          this.faviconStatusMessage = `✓ "${direct.name}" aplicado`;
          return;
        }
      }

      // 3. Caso normal: aplicar la cabeza seleccionada o el primer resultado de búsqueda
      const item = this.selectedCustomHead || (this.customHeadResults && this.customHeadResults[0]);
      if (!item) {
        window.Alpine?.store('app')?.toast('Selecciona una cabeza, pega un /give o escribe un nombre.', 'warning');
        return;
      }

      this.selectCustomHead(item);
      const headName = item.n || item.name || 'Cabeza Personalizada';
      const headHash = item.h || item.hash;
      const url = getHeadRenderUrl(headHash);
      this._commitFavicon(url, headName, `Favicon de "${headName}" aplicado a la pestaña.`);
      this.faviconStatus = 'valid';
      this.faviconStatusMessage = `✓ "${headName}" aplicado`;
    },

    getCalculatedFaviconUrl(input, renderStyle = this.faviconPlayerRenderStyle) {
      if (!input || !input.trim()) return '/favicon.png';
      const clean = input.trim();
      if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('data:')) {
        return clean;
      }
      return getHeadRenderUrl(clean, 128, renderStyle);
    },

    getMinotarFallbackUrl(input, renderStyle = this.faviconPlayerRenderStyle) {
      if (!input || !input.trim()) return '/favicon.png';
      const clean = input.trim();
      if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('data:')) {
        return clean;
      }
      const endpoint = renderStyle === '2d' ? 'helm' : 'cube';
      return `https://minotar.net/${endpoint}/${encodeURIComponent(clean)}/128.png`;
    },

    checkFaviconUser() {
      if (this._faviconCheckTimer) {
        clearTimeout(this._faviconCheckTimer);
        this._faviconCheckTimer = null;
      }

      // Nunca contaminar el estado de Objetos / Cabezas o Subir Imagen con cheques de Jugadores
      if (this.faviconEngineMode !== 'players') {
        return;
      }

      const input = (this.minecraftFaviconInput || '').trim();
      const style = this.faviconPlayerRenderStyle || '3d';
      const checkKey = `${input}|${style}`;
      const seq = ++this._faviconCheckSeq;

      if (!input) {
        this.faviconStatus = 'idle';
        this.faviconStatusMessage = 'Ingresa un nick de Minecraft (ej: Steve, Notch)';
        this.resolvedFaviconUrl = '/favicon.png';
        this._resolvedForKey = '';
        return;
      }

      this.faviconStatus = 'checking';
      this.faviconStatusMessage = `Comprobando skin ${style.toUpperCase()} de "${input}"...`;

      this._faviconCheckTimer = setTimeout(() => {
        if (seq !== this._faviconCheckSeq || this.faviconEngineMode !== 'players') return;

        const primaryUrl = this.getCalculatedFaviconUrl(input, style);

        if (typeof Image === 'undefined' || (!primaryUrl.startsWith('http://') && !primaryUrl.startsWith('https://'))) {
          this.faviconStatus = 'valid';
          this.resolvedFaviconUrl = primaryUrl;
          this._resolvedForKey = checkKey;
          this.faviconStatusMessage = `✓ Skin ${style.toUpperCase()} de "${input}" lista`;
          return;
        }

        const testImg = new Image();
        testImg.crossOrigin = 'anonymous';

        testImg.onload = () => {
          if (seq !== this._faviconCheckSeq || this.faviconEngineMode !== 'players') return;
          this.faviconStatus = 'valid';
          this.resolvedFaviconUrl = primaryUrl;
          this._resolvedForKey = checkKey;
          this.faviconStatusMessage = `✓ Skin ${style.toUpperCase()} de "${input}" verificada`;
        };

        testImg.onerror = () => {
          if (seq !== this._faviconCheckSeq || this.faviconEngineMode !== 'players') return;
          const fallbackUrl = this.getMinotarFallbackUrl(input, style);
          const fallbackImg = new Image();
          fallbackImg.crossOrigin = 'anonymous';

          fallbackImg.onload = () => {
            if (seq !== this._faviconCheckSeq || this.faviconEngineMode !== 'players') return;
            this.faviconStatus = 'valid';
            this.resolvedFaviconUrl = fallbackUrl;
            this._resolvedForKey = checkKey;
            this.faviconStatusMessage = `✓ Skin ${style.toUpperCase()} de "${input}" verificada (Minotar)`;
          };

          fallbackImg.onerror = () => {
            if (seq !== this._faviconCheckSeq || this.faviconEngineMode !== 'players') return;
            this.faviconStatus = 'error';
            this.resolvedFaviconUrl = '/favicon.png';
            this._resolvedForKey = '';
            this.faviconStatusMessage = `No se encontró la skin de "${input}". Verifica el nick.`;
          };

          fallbackImg.src = fallbackUrl;
        };

        testImg.src = primaryUrl;
      }, 250);
    },

    applyMinecraftFavicon(customInput) {
      if (this.faviconEngineMode === 'custom_heads') {
        this.applyCustomHeadFavicon();
        return;
      }

      if (typeof customInput === 'string' && customInput.trim()) {
        this.minecraftFaviconInput = customInput.trim();
      }
      const target = (this.minecraftFaviconInput || '').trim() || 'Steve';
      const style = this.faviconPlayerRenderStyle || '3d';
      const expectedKey = `${target}|${style}`;
      ls.set('sys_favicon_player_input', target);

      // Usar resolvedFaviconUrl SOLO si corresponde exactamente al nick y estilo actuales
      const url = (this._resolvedForKey === expectedKey && this.resolvedFaviconUrl)
        ? this.resolvedFaviconUrl
        : this.getCalculatedFaviconUrl(target, style);

      const label = style === '2d' ? `${target} (2D)` : target;
      this._commitFavicon(url, label, `Favicon ${style.toUpperCase()} de "${target}" aplicado a la pestaña.`);
      this._resolvedForKey = expectedKey;
      this.faviconStatus = 'valid';
      this.faviconStatusMessage = `✓ Skin ${style.toUpperCase()} de "${target}" aplicada`;
    },

    handleFaviconFile(file) {
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast('Selecciona o arrastra una imagen válida (PNG, JPG, WebP, GIF o SVG).', 'warning');
        return;
      }

      const baseName = sanitizeUploadedFaviconName(file.name);
      this.pendingFaviconUploadName = baseName;

      // Guardar copia del archivo original en memoria para poder reencuadrar luego sin volver a subir
      const rawReader = new FileReader();
      rawReader.onload = (ev) => {
        if (ev.target?.result) {
          this.uploadedFaviconRawUrl = String(ev.target.result);
        }
      };
      rawReader.readAsDataURL(file);

      const appStore = window.Alpine?.store('app');
      if (typeof appStore?.openCropper === 'function') {
        appStore.openCropper(file, 'favicon');
      } else {
        this.processCroppedFavicon(file);
      }
    },

    handleFaviconFileUpload(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      this.handleFaviconFile(file);
      if (event.target) event.target.value = '';
    },

    handleFaviconDrop(event) {
      const file = event?.dataTransfer?.files?.[0];
      if (!file) return;
      this.handleFaviconFile(file);
    },

    handleFaviconPaste(event) {
      const items = event?.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            this.handleFaviconFile(file);
          }
          return;
        }
      }
    },

    recropUploadedFavicon() {
      const source = this.uploadedFaviconRawUrl || this.activeFavicon;
      if (!source || source === '/favicon.png') {
        window.Alpine?.store('app')?.toast('Primero sube o selecciona una imagen para ajustar.', 'warning');
        return;
      }
      const appStore = window.Alpine?.store('app');
      if (typeof appStore?.openCropper === 'function') {
        appStore.openCropper(source, 'favicon');
      }
    },

    async processCroppedFavicon(file) {
      if (!file) return;
      const baseName = this.pendingFaviconUploadName || this.activeFaviconName || 'Icono propio';

      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const rawDataUrl = String(ev.target?.result || '');
          if (!rawDataUrl) {
            resolve();
            return;
          }

          if (typeof document === 'undefined' || typeof Image === 'undefined') {
            this._commitFavicon(rawDataUrl, baseName, `Icono "${baseName}" aplicado a la pestaña.`);
            this.faviconStatus = 'valid';
            this.faviconStatusMessage = `✓ Imagen "${baseName}" aplicada`;
            resolve();
            return;
          }

          // Redimensionar el recorte del Cropper a un PNG cuadrado nítido de 64×64
          const img = new Image();
          img.onload = () => {
            try {
              const size = 64;
              const canvas = document.createElement('canvas');
              canvas.width = size;
              canvas.height = size;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.clearRect(0, 0, size, size);
                const scale = Math.min(size / img.width, size / img.height);
                const w = img.width * scale;
                const h = img.height * scale;
                ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
                const optimized = canvas.toDataURL('image/png');
                this._commitFavicon(optimized, baseName, `Icono "${baseName}" ajustado y aplicado.`);
                this.faviconStatus = 'valid';
                this.faviconStatusMessage = `✓ Imagen "${baseName}" recortada (64×64) y aplicada`;
                resolve();
                return;
              }
            } catch {
              // fallback al dataURL recortado si canvas falla
            }
            this._commitFavicon(rawDataUrl, baseName, `Icono "${baseName}" aplicado a la pestaña.`);
            this.faviconStatus = 'valid';
            this.faviconStatusMessage = `✓ Imagen "${baseName}" aplicada`;
            resolve();
          };
          img.onerror = () => {
            this._commitFavicon(rawDataUrl, baseName, `Icono "${baseName}" aplicado a la pestaña.`);
            resolve();
          };
          img.src = rawDataUrl;
        };
        reader.onerror = () => {
          window.Alpine?.store('app')?.toast('No se pudo leer la imagen recortada.', 'error');
          resolve();
        };
        reader.readAsDataURL(file);
      });
    },

    async processCroppedFaviconGif(rawDataUrl, _cssTransform = '') {
      if (!rawDataUrl) return;
      const baseName = this.pendingFaviconUploadName || this.activeFaviconName || 'GIF propio';
      this.uploadedFaviconRawUrl = rawDataUrl;

      // Si el GIF pesa menos de 180 KB lo conservamos animado; si pesa más, usamos un frame 64×64 liviano
      if (rawDataUrl.length < 180 * 1024) {
        this._commitFavicon(rawDataUrl, baseName, `Favicon GIF "${baseName}" aplicado a la pestaña.`);
        this.faviconStatus = 'valid';
        this.faviconStatusMessage = `✓ GIF "${baseName}" aplicado`;
        return;
      }

      try {
        const res = await fetch(rawDataUrl);
        const blob = await res.blob();
        const file = new File([blob], `${baseName}.png`, { type: 'image/png' });
        await this.processCroppedFavicon(file);
      } catch {
        this._commitFavicon(rawDataUrl, baseName, `Favicon "${baseName}" aplicado a la pestaña.`);
      }
    },

    injectFaviconLink(url) {
      if (typeof document === 'undefined' || !document.head) return;
      const targetUrl = url || '/favicon.png';
      const mimeType = inferFaviconMimeType(targetUrl);

      // Eliminar links previos y recrearlos fuerza al navegador (Chrome/Edge/Firefox) a refrescar el icono al instante
      const existingLinks = document.head.querySelectorAll("link[rel='icon'], link[rel='shortcut icon']");
      existingLinks.forEach((node) => node.remove());

      const iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      iconLink.type = mimeType;
      iconLink.href = targetUrl;
      document.head.appendChild(iconLink);

      const shortcutLink = document.createElement('link');
      shortcutLink.rel = 'shortcut icon';
      shortcutLink.type = mimeType;
      shortcutLink.href = targetUrl;
      document.head.appendChild(shortcutLink);
    },

    resetFavicon() {
      if (this._faviconCheckTimer) {
        clearTimeout(this._faviconCheckTimer);
        this._faviconCheckTimer = null;
      }
      this._faviconCheckSeq++;
      this.injectFaviconLink('/favicon.png');
      this.activeFavicon = '';
      this.activeFaviconName = '';
      this.minecraftFaviconInput = 'Steve';
      this.selectedCustomHead = null;
      this.customHeadSearch = '';
      this.customHeadCategory = 'all';
      this.customHeadLimit = PAGE_SIZE;
      this.resolvedFaviconUrl = '/favicon.png';
      this._resolvedForKey = '';
      this.faviconStatus = 'idle';
      this.faviconStatusMessage = '';
      ls.remove('sys_active_favicon');
      ls.remove('sys_active_favicon_name');
      if (this.faviconEngineMode === 'custom_heads') {
        this.searchCustomHeads('', 'all');
      }
      window.Alpine?.store('app')?.toast('Favicon predeterminado restaurado.', 'info');
    }
  };
}
