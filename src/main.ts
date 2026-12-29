/**
 * main.ts — Punto de entrada principal
 * Registra stores, arranca Alpine.js e inicializa Lucide Icons y subsistemas.
 */

import Alpine from 'alpinejs';
import collapse from '@alpinejs/collapse';
import { appIcons, createIcons, initIconObserver } from '@core/icons/icons.js';
import { initAnimateIconObserver } from '@core/icons/animatedIcons.ts';
import { ls } from '@core/db/storage.ts';
import { globalTextFormatter } from '@core/rich-text/textFormatterEngine.js';
import { multilineInputEngine } from '@core/rich-text/multilineInputEngine.js';
import { emojiAutocompleteEngine } from '@core/rich-text/emojiAutocompleteEngine.js';

import { registerAppStore } from '@app/app.store.js';
import { registerCharactersStore } from '@features/characters/characters.store.js';
import { registerSettingsStore } from '@features/settings/settings.store.js';
import { registerDevConsoleStore } from '@features/dev-console/devConsole.store.js';
import { registerSteamFramesStore } from '@features/steam/steamFrames.store.js';
import { registerSteamAvatarsStore } from '@features/steam/steamAvatars.store.js';
import { registerSteamBadgesStore } from '@features/steam/steamBadges.store.js';
import { registerTierListStore } from '@features/tierlist/tierlist.store.js';
import { registerCustomEmojisStore } from '@features/emojis/customEmojis.store.js';
import { registerSteamEmojisStore } from '@features/steam/steamEmojis.store.js';
import { bootScreen } from '@core/ui/bootScreen.js';
import { settingsInteractiveGrid } from '@core/ui/interactiveGridHero.js';
import { settingsMagneticRail } from '@core/ui/magneticTabs.js';
import { registerBgPanController } from '@core/media/bgPanController.js';
import { registerCyberColorPicker } from '@core/ui/cyberColorPicker.js';
import { registerAnimatedBgDirective } from '@core/ui/animatedBgEngine';
import { registerSmoothDragEngine } from '@core/ui/smoothDragEngine.ts';
import { initI18n } from '@core/i18n/index.ts';
import { registerI18nStore } from '@core/i18n/store.ts';
import { mountAppUi } from '@ui/mountAppUi';

import '@ui/styles/main.css';
import '@ui/styles/wiki-souls.css';
import '@ui/styles/motion.css';

// ── 0. Funciones de arranque temprano (Boot Sequence) ─────────────────────────
function bootstrapFactoryReset(): void {
  const FACTORY_RESET_KEY = 'superficha_factory_clean_reset_v3';
  if (ls.get(FACTORY_RESET_KEY) !== 'done') {
    // Nunca borrar IndexedDB automáticamente si falta la clave en localStorage
    // (evita pérdida total de fichas cuando se limpia localStorage o cambia de perfil).
    ls.set(FACTORY_RESET_KEY, 'done');
  }
}

function bootstrapEarlyFavicon(): void {
  try {
    const savedFavicon = ls.get('sys_active_favicon');
    if (savedFavicon) {
      const link = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
      if (link) link.href = savedFavicon;
      const shortcut = document.querySelector<HTMLLinkElement>("link[rel='shortcut icon']");
      if (shortcut) shortcut.href = savedFavicon;
    }
  } catch (e) {
    console.warn('[main] Error inyectando favicon activo inicial:', e);
  }
}

function bootstrapEarlyPlaceholders(): void {
  try {
    const MIGRATION_KEY = 'superficha_placeholders_default_v2';
    if (ls.get(MIGRATION_KEY) !== 'done') {
      ls.setJSON('superficha_show_placeholders', true);
      const savedGlobal = ls.getJSON<Record<string, unknown>>('superficha_global_settings');
      if (savedGlobal && typeof savedGlobal === 'object') {
        savedGlobal.showPlaceholders = true;
        ls.setJSON('superficha_global_settings', savedGlobal);
      }
      ls.set(MIGRATION_KEY, 'done');
    }
    const saved = ls.getJSON<boolean>('superficha_show_placeholders');
    const show = saved !== null ? saved : true;
    const val = show ? 'true' : 'false';
    if (typeof document !== 'undefined') {
      if (document.documentElement) document.documentElement.setAttribute('data-show-placeholders', val);
      if (document.body) document.body.setAttribute('data-show-placeholders', val);
    }
  } catch (e) {
    console.warn('[main] Error configurando placeholders tempranos:', e);
  }
}

// Iniciar pantalla de carga única (OriginKit hero-13 · Túnel 3D + FocusReveal)
bootScreen.init();
window.previewLoadingScreen = () => bootScreen.preview();

// Ejecutar inicialización temprana antes del render de Alpine
bootstrapFactoryReset();
bootstrapEarlyFavicon();
bootstrapEarlyPlaceholders();

// ── 1. Configurar Alpine y utilidades globales ────────────────────────────────
Alpine.plugin(collapse);
window.lucideIcons = appIcons;
window.lucide = {
  icons: appIcons,
  createIcons,
};
window.globalTextFormatter = globalTextFormatter;

// ── 2. Registrar stores reactivos y arrancar Alpine tras cargar el idioma activo ──
async function bootstrapApp(): Promise<void> {
  await initI18n();

  registerI18nStore(Alpine);
  registerAppStore(Alpine);
  registerCharactersStore(Alpine);
  registerSettingsStore(Alpine);
  registerDevConsoleStore(Alpine);
  registerSteamFramesStore(Alpine);
  registerSteamAvatarsStore(Alpine);
  registerSteamBadgesStore(Alpine);
  registerTierListStore(Alpine);
  registerCustomEmojisStore(Alpine);
  registerSteamEmojisStore(Alpine);
  registerBgPanController(Alpine);
  registerCyberColorPicker(Alpine);
  registerAnimatedBgDirective(Alpine);

  // ── 3. Montar UI modular y arrancar Alpine ──────────────────────────────────
  window.Alpine = Alpine;
  window.settingsInteractiveGrid = settingsInteractiveGrid;
  window.settingsMagneticRail = settingsMagneticRail;
  registerSmoothDragEngine();
  mountAppUi(Alpine);
  Alpine.start();

  // ── 4. Inicializar motores auxiliares ───────────────────────────────────────
  Alpine.store('app')?.initHotkeys?.();
  Alpine.store('app')?.initSidebar?.();
  // Pre-calentamiento inteligente de Tier List: inmediato si se abrió directamente en Tier List,
  // o diferido en segundo plano (requestIdleCallback) para no bloquear el arranque del Panel Principal
  // y aun así tener los datos calientes en RAM antes de que el usuario haga clic.
  if (Alpine.store('app')?.activeView === 'tierlist') {
    Alpine.store('tierlist')?.init?.();
  } else if (typeof window !== 'undefined') {
    const scheduleIdle =
      typeof window.requestIdleCallback === 'function'
        ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 1400 })
        : (cb: () => void) => window.setTimeout(cb, 350);
    scheduleIdle(() => {
      Alpine.store('tierlist')?.init?.();
    });
  }
  globalTextFormatter.init();
  multilineInputEngine.init();
  emojiAutocompleteEngine.init();

  // Inicializar fondo dinámico interactivo para la vista de ajustes
  (window as unknown as Record<string, unknown>).settingsInteractiveGrid = settingsInteractiveGrid;
  settingsInteractiveGrid.init();

  Alpine.effect(() => {
    const isSettingsActive = Alpine.store('app')?.activeView === 'settings';
    const isGridDisabled = Alpine.store('settings')?.disableSettingsInteractiveGrid;
    if (isSettingsActive && !isGridDisabled) {
      settingsInteractiveGrid.updateMetrics();
      settingsInteractiveGrid.wakeUp();

      setTimeout(() => {
        settingsMagneticRail.init();
        const currentSubTab = Alpine.store('settings')?.activeSubTab || 'identity';
        settingsMagneticRail.setActive(currentSubTab, false);
      }, 50);
    } else {
      settingsInteractiveGrid.sleep();
    }
  });

  Alpine.effect(() => {
    const currentSubTab = Alpine.store('settings')?.activeSubTab;
    if (Alpine.store('app')?.activeView === 'settings' && currentSubTab) {
      settingsMagneticRail.setActive(currentSubTab, true);
    }
  });

  Alpine.effect(() => {
    const s = Alpine.store('settings');
    const _deps = [
      s?.rgbChannels,
      s?.accentColor,
      s?.secondaryColor,
      s?.tertiaryColor,
      s?.surfaceColor,
      s?.disableCustomColors,
      s?.disableGlowEffects,
      s?.cornerStyle,
    ];
    void _deps;
    if (Alpine.store('app')?.activeView === 'settings' && !s?.disableSettingsInteractiveGrid) {
      settingsInteractiveGrid.draw();
    }
  });

  // ── 5. Lucide Icons y Animaciones SVG nativas ───────────────────────────────
  initIconObserver();
  initAnimateIconObserver();

  // Notificar a la pantalla de carga cuando el store principal y Dexie terminen de hidratar
  let bootReadyNotified = false;
  Alpine.effect(() => {
    const charsLoading = Alpine.store('characters')?.loading;
    if (!bootReadyNotified && charsLoading === false) {
      bootReadyNotified = true;
      bootScreen.markAppReady();
    }
  });
}

void bootstrapApp();

// ── 6. Salvaguarda de Persistencia ────────────────────────────────────────────
const saveAllPendingNow = (): void => {
  try {
    window.globalTextFormatter?.syncAllEditorsToTextareas?.();
  } catch {}
  const charStore = window.Alpine?.store?.('characters');
  if (charStore) {
    charStore.saveIfPendingSync?.();
    charStore.saveIfPending?.();
  }
  const tierStore = window.Alpine?.store?.('tierlist');
  if (tierStore) {
    tierStore.saveState?.(true);
  }
  const settingsStore = window.Alpine?.store?.('settings');
  if (settingsStore) {
    settingsStore.saveGlobalSettings?.();
    settingsStore.saveDashboardBgSettings?.(true);
    settingsStore.saveTierlistBgSettings?.(true);
  }
  try {
    window.Alpine?.store?.('app')?.saveNavigationState?.();
  } catch {}
};

window.addEventListener('beforeunload', saveAllPendingNow);
(window as unknown as Record<string, unknown>).__wimsfSaveAllPendingNow = saveAllPendingNow;
window.addEventListener('pagehide', saveAllPendingNow);
window.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    saveAllPendingNow();
  }
});

window.addEventListener(
  'dragover',
  (e) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
    }
  },
  false
);

window.addEventListener(
  'drop',
  (e) => {
    const target = e.target as Element | null;
    if (e.dataTransfer?.types?.includes('Files')) {
      if (!target?.closest?.('.tierlist-cyber-panel') && !target?.closest?.('[data-allow-file-drop]')) {
        e.preventDefault();
      }
    }
  },
  false
);

