/**
 * src/core/ui/bootScreen.js
 * Pantalla de carga única inspirada en OriginKit hero-13:
 * - Túnel 3D en perspectiva WebGL nativo (#131313 + retratos reales del usuario desde IndexedDB)
 * - Título limpio "Where is my Ficha" con animación FocusReveal carácter por carácter
 * - Permanece activa hasta que la aplicación y la base de datos terminan de cargar por completo
 */

import { db } from '@core/db/dexie.ts';
import { GalleryTunnelController } from './galleryTunnel.ts';

export const LOADING_TITLE = 'Where is my Ficha';

const MIN_REVEAL_MS = 700;
const POST_READY_WINDOW_LOAD_CAP_MS = 850;
const HARD_SAFETY_TIMEOUT_MS = 6500;
const PREVIEW_DURATION_MS = 2800;
const FADE_OUT_MS = 320;
const MAX_TUNNEL_PORTRAITS = 12;

export function renderFocusRevealTitle(container, text = LOADING_TITLE, forceRebuild = false) {
  if (!container) return;
  if (!forceRebuild && container.querySelector('.focus-char')) {
    container.setAttribute('aria-label', text);
    return;
  }

  container.setAttribute('aria-label', text);
  container.textContent = '';

  const tokens = text.split(/(\s+)/);
  let charIndex = 0;

  for (const token of tokens) {
    if (!token) continue;
    const isWhitespace = /^\s+$/.test(token);
    const wordSpan = document.createElement('span');
    wordSpan.setAttribute('aria-hidden', 'true');
    if (!isWhitespace) {
      wordSpan.className = 'focus-word';
    }

    for (const ch of token) {
      const charSpan = document.createElement('span');
      charSpan.className = 'focus-char';
      charSpan.style.setProperty('--char-index', String(charIndex));
      charSpan.textContent = ch === ' ' ? '\u00A0' : ch;
      wordSpan.appendChild(charSpan);
      charIndex += 1;
    }

    container.appendChild(wordSpan);
  }
}

function shouldShowLoadingScreen() {
  try {
    if (window.sessionStorage?.getItem('wimsf_skip_boot_once') === '1') {
      window.sessionStorage.removeItem('wimsf_skip_boot_once');
      return false;
    }
  } catch {
    // sessionStorage puede no estar disponible
  }
  try {
    const storeVal = window.Alpine?.store?.('settings')?.showLoadingScreen;
    if (typeof storeVal === 'boolean') return storeVal;
  } catch {
    // Store aún no inicializado en arranque temprano
  }
  try {
    const raw = localStorage.getItem('superficha_global_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.showLoadingScreen === 'boolean') {
        return parsed.showLoadingScreen;
      }
    }
  } catch {
    // Fallback al valor por defecto
  }
  return true;
}

function shouldUseRegisteredCharacters() {
  try {
    const storeVal = window.Alpine?.store?.('settings')?.loadingScreenUseCharacters;
    if (typeof storeVal === 'boolean') return storeVal;
  } catch {
    // Store aún no inicializado en arranque temprano
  }
  try {
    const raw = localStorage.getItem('superficha_global_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.loadingScreenUseCharacters === 'boolean') {
        return parsed.loadingScreenUseCharacters;
      }
    }
  } catch {
    // Fallback al valor por defecto
  }
  return true;
}

async function fetchUserPortraitUrls() {
  try {
    // Reutilizar personajes ya hidratados en memoria si existen (evita una doble lectura completa de IndexedDB en el arranque)
    const storeList = window.Alpine?.store?.('characters')?.list;
    const chars = Array.isArray(storeList) && storeList.length > 0
      ? storeList
      : (db?.characters?.toArray ? await db.characters.toArray() : []);
    if (!Array.isArray(chars) || chars.length === 0) return [];

    const seen = new Set();
    const urls = [];

    for (const char of chars) {
      const candidates = [
        char?.basics?.avatarDataUrl,
        char?.basics?.iconDataUrl,
        char?.basics?.bannerDataUrl,
      ];
      for (const candidate of candidates) {
        if (typeof candidate !== 'string') continue;
        const trimmed = candidate.trim();
        if (!trimmed || seen.has(trimmed)) continue;
        if (!/^(data:image\/|https?:\/\/|\/|blob:)/i.test(trimmed)) continue;
        seen.add(trimmed);
        urls.push(trimmed);
        break;
      }
      if (urls.length >= MAX_TUNNEL_PORTRAITS) break;
    }

    return urls;
  } catch {
    return [];
  }
}

export class BootScreen {
  constructor() {
    this.screenEl = null;
    this.canvasEl = null;
    this.titleEl = null;
    this.tunnel = null;
    this.isDone = false;
    this.isPreview = false;
    this.appReady = false;
    this.startedAt = 0;
    this._minTimer = null;
    this._windowLoadCapTimer = null;
    this._safetyTimer = null;
    this._previewTimer = null;
    this._fadeTimer = null;
    this._windowLoadHandler = null;
    this._previewKeyHandler = null;
    this._sessionId = 0;
  }

  init(options = {}) {
    const isPreview = Boolean(options?.preview);
    this._clearTimersAndListeners();
    this._destroyTunnel();

    this._sessionId += 1;
    const sessionId = this._sessionId;

    this.screenEl = document.getElementById('app-loading-screen');
    this.canvasEl = document.getElementById('app-loading-tunnel-canvas');
    this.titleEl = document.getElementById('app-loading-title');

    if (!this.screenEl) {
      this.isDone = true;
      return;
    }

    // Si el usuario desactivó la pantalla de carga al abrir, omitirla al instante (salvo en vista previa manual)
    if (!isPreview && !shouldShowLoadingScreen()) {
      this.screenEl.style.transition = 'none';
      this.screenEl.style.display = 'none';
      this.screenEl.style.opacity = '0';
      this.screenEl.style.pointerEvents = 'none';
      this.isDone = true;
      return;
    }

    this.isDone = false;
    this.isPreview = isPreview;
    this.appReady = isPreview;
    this.startedAt = Date.now();

    // Asegurar estado visible inmediato
    this.screenEl.style.transition = 'none';
    this.screenEl.style.display = 'flex';
    this.screenEl.style.opacity = '1';
    this.screenEl.style.pointerEvents = 'auto';

    // Animación FocusReveal limpia para "Where is my Ficha"
    renderFocusRevealTitle(this.titleEl, LOADING_TITLE, isPreview);

    const useCharacters = shouldUseRegisteredCharacters();

    // Iniciar túnel 3D WebGL (degrada silenciosamente a fondo #131313 si no hay WebGL)
    if (this.canvasEl) {
      try {
        const controller = new GalleryTunnelController(this.canvasEl);
        if (controller.start([], { solidOnly: !useCharacters })) {
          this.tunnel = controller;
        }
      } catch {
        this.tunnel = null;
      }
    }

    // Cargar retratos reales de fichas del usuario solo si la opción está activada
    if (useCharacters) {
      fetchUserPortraitUrls().then((urls) => {
        if (this._sessionId !== sessionId || this.isDone || !this.tunnel) return;
        if (urls.length > 0) {
          this.tunnel.setImages(urls);
        }
      });
    }

    if (isPreview) {
      this._previewKeyHandler = (e) => {
        if (e.key === 'Escape' || e.code === 'Escape') {
          e.preventDefault();
          this.dismiss(true);
        }
      };
      window.addEventListener('keydown', this._previewKeyHandler);

      this._previewTimer = setTimeout(() => {
        if (this._sessionId === sessionId) this.dismiss(false);
      }, PREVIEW_DURATION_MS);
      return;
    }

    // Carga real: esperar a que la app + DB + página estén listas y FocusReveal haya concluido
    if (document.readyState !== 'complete') {
      this._windowLoadHandler = () => {
        if (this._sessionId === sessionId) this._checkReadyToDismiss();
      };
      window.addEventListener('load', this._windowLoadHandler, { once: true });
    }

    this._minTimer = setTimeout(() => {
      if (this._sessionId === sessionId) this._checkReadyToDismiss();
    }, MIN_REVEAL_MS);

    this._safetyTimer = setTimeout(() => {
      if (this._sessionId === sessionId) this.dismiss(false);
    }, HARD_SAFETY_TIMEOUT_MS);
  }

  markAppReady() {
    if (this.isDone || this.isPreview) return;
    this.appReady = true;

    const sessionId = this._sessionId;
    if (document.readyState !== 'complete' && !this._windowLoadCapTimer) {
      // Si el usuario está offline y un recurso externo (ej. Google Fonts) retrasa window.load,
      // no bloquear indefinidamente una vez que la app y Dexie ya terminaron de cargar.
      this._windowLoadCapTimer = setTimeout(() => {
        if (this._sessionId === sessionId && !this.isDone) {
          this._checkReadyToDismiss(true);
        }
      }, POST_READY_WINDOW_LOAD_CAP_MS);
    }

    this._checkReadyToDismiss(false);
  }

  preview() {
    this.init({ preview: true });
  }

  _checkReadyToDismiss(ignoreWindowLoad = false) {
    if (this.isDone || this.isPreview || !this.appReady) return;
    if (!ignoreWindowLoad && document.readyState !== 'complete') return;

    const elapsed = Date.now() - this.startedAt;
    if (elapsed < MIN_REVEAL_MS) {
      if (this._minTimer) clearTimeout(this._minTimer);
      const sessionId = this._sessionId;
      this._minTimer = setTimeout(() => {
        if (this._sessionId === sessionId) this._checkReadyToDismiss(ignoreWindowLoad);
      }, MIN_REVEAL_MS - elapsed);
      return;
    }

    this.dismiss(false);
  }

  dismiss(immediate = false) {
    if (this.isDone) return;
    this.isDone = true;
    this._clearTimersAndListeners();

    const screen = this.screenEl;
    if (!screen) {
      this._destroyTunnel();
      return;
    }

    const fadeDuration = immediate ? 200 : FADE_OUT_MS;
    const sessionId = this._sessionId;
    screen.style.pointerEvents = 'none';
    screen.style.transition = `opacity ${fadeDuration}ms cubic-bezier(0.215, 0.61, 0.355, 1)`;
    screen.style.opacity = '0';

    this._fadeTimer = setTimeout(() => {
      if (this._sessionId !== sessionId) return;
      screen.style.display = 'none';
      this._destroyTunnel();
    }, fadeDuration);
  }

  _clearTimersAndListeners() {
    if (this._minTimer) {
      clearTimeout(this._minTimer);
      this._minTimer = null;
    }
    if (this._windowLoadCapTimer) {
      clearTimeout(this._windowLoadCapTimer);
      this._windowLoadCapTimer = null;
    }
    if (this._safetyTimer) {
      clearTimeout(this._safetyTimer);
      this._safetyTimer = null;
    }
    if (this._previewTimer) {
      clearTimeout(this._previewTimer);
      this._previewTimer = null;
    }
    if (this._fadeTimer) {
      clearTimeout(this._fadeTimer);
      this._fadeTimer = null;
    }
    if (this._windowLoadHandler) {
      window.removeEventListener('load', this._windowLoadHandler);
      this._windowLoadHandler = null;
    }
    if (this._previewKeyHandler) {
      window.removeEventListener('keydown', this._previewKeyHandler);
      this._previewKeyHandler = null;
    }
  }

  _destroyTunnel() {
    if (this.tunnel) {
      try {
        this.tunnel.destroy();
      } catch {
        // Ignorar errores al liberar contexto WebGL
      }
      this.tunnel = null;
    }
  }
}

export const bootScreen = new BootScreen();
if (typeof window !== 'undefined') {
  window.bootScreen = bootScreen;
}
