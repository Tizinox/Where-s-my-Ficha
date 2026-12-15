import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const { mockMetaMap } = vi.hoisted(() => ({
  mockMetaMap: new Map<string, unknown>(),
}));

vi.mock('@core/db/dexie.ts', () => ({
  db: {
    meta: {
      get: vi.fn(async (key: string) => {
        const val = mockMetaMap.get(key);
        return val !== undefined ? { key, value: val } : undefined;
      }),
      put: vi.fn(async (entry: { key: string; value: unknown }) => {
        mockMetaMap.set(entry.key, entry.value);
      }),
      delete: vi.fn(async (key: string) => {
        mockMetaMap.delete(key);
      }),
      clear: vi.fn(async () => {
        mockMetaMap.clear();
      }),
      toArray: vi.fn(async () => Array.from(mockMetaMap.entries()).map(([key, value]) => ({ key, value }))),
    },
    characters: {
      toArray: vi.fn(async () => []),
      count: vi.fn(async () => 0),
      clear: vi.fn(async () => {}),
      put: vi.fn(async () => {}),
    },
  },
}));

import {
  buildThemeTokens,
  registerSettingsStore,
  DEFAULT_SETTINGS,
  THEME_KITS,
} from '@features/settings/settings.store.js';
import {
  normalizeFontFamilyName,
  getFontSourceKind,
  buildGoogleFontStylesheetUrl,
  loadGoogleFontFamilies,
} from '@features/settings/fontLoader.js';
import { registerCharactersStore } from '@features/characters/characters.store.js';
import { parseAndValidateJSON } from '@features/export/exportEngine.js';
import { ls } from '@core/db/storage.ts';
import { renderHeader } from '@ui/layout/header.ts';
import { renderDynamicBg } from '@ui/layout/dynamicBg.ts';
import { renderDashboardView } from '@ui/views/dashboard.ts';
import { renderTierlistView } from '@ui/views/tierlist/index.ts';
import { renderSettingsView } from '@ui/views/settings/index.ts';
import { renderModalThemeDesigner } from '@ui/modals/modalThemeDesigner.ts';
import { renderModalTierlistAppearance } from '@ui/modals/modalTierlistAppearance.ts';
import { renderModalTierlistGuest } from '@ui/views/tierlist/modalTierlistGuest.ts';
import { renderModalJsonPreview } from '@ui/modals/modalJsonPreview.ts';

function createAlpineHarness() {
  const stores: Record<string, any> = {
    app: {
      toast: vi.fn(),
      activeView: 'dashboard',
    },
    characters: {
      active: null,
      list: [],
    },
  };

  const AlpineMock = {
    raw: (v: unknown) => v,
    effect: (fn: () => void) => {
      fn();
    },
    store: (name: string, def?: any) => {
      if (def !== undefined) {
        stores[name] = def;
      }
      return stores[name];
    },
  };

  return { AlpineMock, stores };
}

describe('Configuration & Settings Regression Fixes', () => {
  beforeEach(() => {
    localStorage.clear();
    mockMetaMap.clear();
    document.body.innerHTML = '<div id="app"></div>';
    document.body.className = '';
    document.documentElement.removeAttribute('style');
    document.documentElement.removeAttribute('data-density');
    document.documentElement.removeAttribute('data-corner-style');
    document.documentElement.removeAttribute('data-show-placeholders');
  });

  it('computes complete theme CSS tokens including wiki headings, weights, glow state, and light surface contrast', () => {
    const sober = buildThemeTokens({ ...DEFAULT_SETTINGS });
    expect(sober.isLight).toBe(false);
    expect(sober.vars['--accent-glow']).toBe('transparent');
    expect(sober.vars['--font-wiki-heading']).toContain('Source Serif 4');

    const customized = buildThemeTokens({
      ...DEFAULT_SETTINGS,
      accentColor: '#00F0FF',
      secondaryColor: '#FF007F',
      tertiaryColor: '#10B981',
      surfaceColor: '#F7F5F0',
      borderWidth: 3,
      disableGlowEffects: false,
      glowMode: 'custom',
      glowColor: '#FF8800',
      fontDisplay: 'Orbitron',
      fontInput: 'Fira Code',
      fontHud: 'Rajdhani',
      fontTierlist: 'Teko',
      fontWeightDisplay: '800',
      fontWeightInput: '600',
      fontWeightHud: '700',
      fontWeightTierlist: '900',
    });

    expect(customized.isLight).toBe(true);
    expect(customized.vars['--accent']).toBe('#00F0FF');
    expect(customized.vars['--accent-secondary']).toBe('#FF007F');
    expect(customized.vars['--accent-tertiary']).toBe('#10B981');
    expect(customized.vars['--border-width']).toBe('3px');
    expect(customized.vars['--accent-glow']).not.toBe('transparent');
    expect(customized.vars['--accent-glow']).toContain('255, 136, 0');
    expect(customized.vars['--font-wiki-heading']).toContain('Orbitron');
    expect(customized.vars['--font-wiki-serif']).toContain('Source Serif 4');
    expect(customized.vars['--font-input']).toContain('Fira Code');
    expect(customized.vars['--font-hud']).toContain('Rajdhani');
    expect(customized.vars['--font-tierlist']).toContain('Teko');
    expect(customized.vars['--font-weight-display']).toBe('800');
    expect(customized.vars['--font-weight-body']).toBe('400');
    expect(customized.vars['--font-weight-input']).toBe('600');
    expect(customized.vars['--font-weight-hud']).toBe('700');
    expect(customized.vars['--font-weight-tierlist']).toBe('900');
  });

  it('toggleDisableGlowEffects immediately re-applies tokens and toggles body class', () => {
    const { AlpineMock, stores } = createAlpineHarness();
    registerSettingsStore(AlpineMock);
    const settings = stores.settings;
    settings.applySettings();

    expect(document.body.classList.contains('no-glow-effects')).toBe(true);
    expect(document.documentElement.style.getPropertyValue('--accent-glow')).toBe('transparent');

    settings.toggleDisableGlowEffects();

    expect(settings.disableGlowEffects).toBe(false);
    expect(document.body.classList.contains('no-glow-effects')).toBe(false);
    expect(document.documentElement.style.getPropertyValue('--accent-glow')).toContain('rgba(');
  });

  it('individual color and font resets immediately persist changes to localStorage', () => {
    const { AlpineMock, stores } = createAlpineHarness();
    registerSettingsStore(AlpineMock);
    const settings = stores.settings;

    settings.accentColor = '#123456';
    settings.secondaryColor = '#654321';
    settings.fontDisplay = 'Orbitron';
    settings.fontInput = 'Fira Code';

    settings.resetColor();
    expect(ls.getJSON<any>('superficha_global_settings')?.accentColor).toBe(DEFAULT_SETTINGS.accentColor);

    settings.resetSecondaryColor();
    expect(ls.getJSON<any>('superficha_global_settings')?.secondaryColor).toBe(DEFAULT_SETTINGS.secondaryColor);

    settings.resetFontDisplay();
    expect(ls.getJSON<any>('superficha_global_settings')?.fontDisplay).toBe(DEFAULT_SETTINGS.fontDisplay);

    settings.resetFontInput();
    expect(ls.getJSON<any>('superficha_global_settings')?.fontInput).toBe(DEFAULT_SETTINGS.fontInput);
  });

  it('resetToDefault restores previously missed flags including cornerStyle, glow, kbd, badges, and placeholders', async () => {
    const { AlpineMock, stores } = createAlpineHarness();
    registerSettingsStore(AlpineMock);
    const settings = stores.settings;

    settings.cornerStyle = 'chamfer';
    settings.disableGlowEffects = false;
    settings.hideAnimatedFrames = true;
    settings.hideKeyboardBadges = false;
    settings.disableSettingsInteractiveGrid = true;
    settings.hidePowerScalingTierBadge = true;
    settings.showPlaceholders = false;

    await settings.resetToDefault();

    expect(settings.cornerStyle).toBe(DEFAULT_SETTINGS.cornerStyle);
    expect(settings.disableGlowEffects).toBe(DEFAULT_SETTINGS.disableGlowEffects);
    expect(settings.hideAnimatedFrames).toBe(false);
    expect(settings.hideKeyboardBadges).toBe(DEFAULT_SETTINGS.hideKeyboardBadges);
    expect(settings.disableSettingsInteractiveGrid).toBe(false);
    expect(settings.hidePowerScalingTierBadge).toBe(false);
    expect(settings.showPlaceholders).toBe(true);
    expect(ls.getJSON<boolean>('superficha_show_placeholders')).toBe(true);
    expect(document.documentElement.getAttribute('data-show-placeholders')).toBe('true');
  });

  it('applyThemeKit enables visual glows for expressive kits and isKitActive detects secondary/font/corner divergence', () => {
    const { AlpineMock, stores } = createAlpineHarness();
    registerSettingsStore(AlpineMock);
    const settings = stores.settings;

    const cyberKit = THEME_KITS.find((k: any) => k.id === 'cyberpunk')!;
    const classicKit = THEME_KITS.find((k: any) => k.id === 'classic-rpg')!;

    settings.applyThemeKit(cyberKit);
    expect(settings.disableGlowEffects).toBe(false);
    expect(settings.disableCustomColors).toBe(false);
    expect(settings.isKitActive(cyberKit)).toBe(true);

    // Diverging on secondary color, font, or corner style invalidates active kit match
    settings.secondaryColor = '#000001';
    expect(settings.isKitActive(cyberKit)).toBe(false);

    settings.applyThemeKit(classicKit);
    expect(settings.disableGlowEffects).toBe(true);
    expect(settings.disableCustomColors).toBe(true);
    expect(settings.isKitActive(classicKit)).toBe(true);
  });

  it('handleHeavyAssetAction reset_bg persists empty background using dedicated background storage keys', async () => {
    const { AlpineMock, stores } = createAlpineHarness();
    registerSettingsStore(AlpineMock);
    const settings = stores.settings;

    settings.dashboardBgMode = 'custom';
    settings.dashboardBgUrl = 'https://example.com/bg.png';
    settings.saveDashboardBgSettings(true);

    settings.handleHeavyAssetAction({ actionType: 'reset_bg', targetId: 'dashboard' });
    await Promise.resolve();
    expect(settings.dashboardBgMode).toBe('pattern');
    expect(settings.dashboardBgUrl).toBe('');
    expect(ls.getJSON<any>('superficha_dashboard_bg_settings')?.dashboardBgUrl).toBe('');
    expect(ls.getJSON<any>('superficha_dashboard_bg_settings')?.dashboardBgMode).toBe('pattern');

    settings.tierlistBgMode = 'custom';
    settings.tierlistBgUrl = 'https://example.com/tl.png';
    settings.saveTierlistBgSettings(true);

    settings.handleHeavyAssetAction({ actionType: 'reset_bg', targetId: 'tierlist' });
    await Promise.resolve();
    expect(settings.tierlistBgMode).toBe('pattern');
    expect(settings.tierlistBgUrl).toBe('');
    expect(ls.getJSON<any>('superficha_tierlist_bg_settings')?.tierlistBgUrl).toBe('');
    expect(ls.getJSON<any>('superficha_tierlist_bg_settings')?.tierlistBgMode).toBe('pattern');
  });

  it('renders wired UI controls for header completeness, recent sheet button, dashboard tier badge, sync bg, and settings interactive grid', () => {
    const headerHtml = renderHeader();
    expect(headerHtml).toContain('id="header-completeness-bar"');
    expect(headerHtml).toContain('!$store.settings.hideCompletenessBar');
    expect(headerHtml).toContain('id="btn-recent-sheet"');
    expect(headerHtml).toContain('!$store.settings.hideRecentSheetButton');

    const dashboardHtml = renderDashboardView();
    expect(dashboardHtml).toContain('!$store.settings.hidePowerScalingTierBadge');
    expect(dashboardHtml).toContain("dashboardBgMode !== 'pattern'");

    const dynamicBgHtml = renderDynamicBg();
    expect(dynamicBgHtml).toContain('z-0 pointer-events-none');
    expect(dynamicBgHtml).not.toContain("'-z-10'");
    expect(dynamicBgHtml).toContain("$store.settings.dashboardBgMode === 'custom'");
    expect(dynamicBgHtml).toContain("$store.settings.dashboardBgMode === 'dynamic'");

    const tierlistHtml = renderTierlistView();
    expect(tierlistHtml).toContain("$store.settings.tierlistBgMode === 'sync'");
    expect(tierlistHtml).not.toContain('bg-[#07090d]');

    const settingsHtml = renderSettingsView();
    expect(settingsHtml).toContain('id="settings-interactive-grid-container"');
    expect(settingsHtml).toContain('id="settings-interactive-grid-canvas"');
    expect(settingsHtml).toContain('disableSettingsInteractiveGrid');
  });

  it('CSS stylesheets scope glow neutralization, fix hotkeys modal exemption, and cover density/custom-colors/icons', () => {
    const wikiCss = readFileSync(resolve(process.cwd(), 'src/ui/styles/wiki-souls.css'), 'utf8');
    const componentsCss = readFileSync(resolve(process.cwd(), 'src/ui/styles/components.css'), 'utf8');

    expect(wikiCss).toContain('body.no-glow-effects:not(.sheet-mode-classic) *');
    expect(wikiCss).toContain('body:not(.no-glow-effects):not(.sheet-mode-classic)');
    expect(wikiCss).toContain('[data-density="compact"]');
    expect(wikiCss).toContain('[data-density="comfortable"]');
    expect(wikiCss).toContain('body.disable-custom-colors :is(.wiki-shell, #main-dashboard-view, #unified-character-sheet, #modals-root)');
    expect(wikiCss).toContain('body.hide-icons-h1');
    expect(wikiCss).toContain('body.hide-icons-labels');

    expect(componentsCss).toContain('#tactical-hotkeys-modal kbd');
    expect(componentsCss).not.toContain('#modal-hotkeys kbd');
    expect(componentsCss).toContain('.wiki-settings-kbd');
    expect(componentsCss).toContain('.steam-foil-badge');
    expect(componentsCss).toContain('body.no-glow-effects .modal-box');

    expect(wikiCss).toContain('#main-dashboard-view');
    expect(wikiCss).not.toContain('#dashboard-view ');
    expect(wikiCss).toContain('#main-tierlist-view');
    expect(wikiCss).toContain('#modals-root .modal-box');
    expect(wikiCss).toContain('#tactical-floating-text-toolbar');
    expect(wikiCss).toContain('--border-width');
    expect(wikiCss).toContain('[role="switch"]');
    expect(wikiCss).toContain('[data-avatar-container]');
    expect(wikiCss).toContain('.tier-token-avatar-box');
    expect(wikiCss).toContain('.steam-avatar-frame-overlay');
    expect(wikiCss).toContain('.tf-color-swatch');
    expect(wikiCss).toContain('.sanity-dot');
    expect(wikiCss).toContain('.animate-spin');
    expect(wikiCss).toContain('.cropper-point');
    expect(wikiCss).toContain('[data-protect-circle]');

    const variablesCss = readFileSync(resolve(process.cwd(), 'src/ui/styles/variables.css'), 'utf8');
    expect(variablesCss).toContain('[data-protect-contrast]');

    const tailwindConfig = readFileSync(resolve(process.cwd(), 'tailwind.config.js'), 'utf8');
    expect(tailwindConfig).toContain("'wiki-serif'");
    expect(tailwindConfig).toContain("'wiki-heading'");
  });

  it('defaults cornerStyle to rounded, resets cleanly, and uses 12px tierlist border radius fallback', () => {
    const { AlpineMock } = createAlpineHarness();
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);

    const settings = AlpineMock.store('settings');
    settings.cornerStyle = 'chamfer';
    settings.resetCornerStyle();
    expect(settings.cornerStyle).toBe('rounded');
    expect(settings.getTierlistBorderRadius()).toBe(12);

    const tierlistStoreSrc = readFileSync(resolve(process.cwd(), 'src/features/tierlist/tierlist.store.js'), 'utf8');
    expect(tierlistStoreSrc).toContain('settings.tierlistBorderRadiusRegistered !== undefined ? settings.tierlistBorderRadiusRegistered : 12');
    expect(tierlistStoreSrc).not.toContain('borderRadius : 25');
  });

  it('validates themeDesigner round-trip, WCAG contrast calculation, glowMode preservation, and expanded isKitActive checks', () => {
    const { AlpineMock } = createAlpineHarness();
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);

    const settings = AlpineMock.store('settings');
    expect(settings.designerForm.cornerStyle).toBe('rounded');

    settings.designerForm.color = '#FFFFFF';
    settings.designerForm.surfaceColor = '#0A0D14';
    const highContrast = settings.getDesignerContrastInfo();
    expect(highContrast.ratio).toBeGreaterThan(15);
    expect(highContrast.ok).toBe(true);

    settings.designerForm.color = '#111111';
    settings.designerForm.surfaceColor = '#0A0D14';
    const lowContrast = settings.getDesignerContrastInfo();
    expect(lowContrast.ratio).toBeLessThan(2);
    expect(lowContrast.ok).toBe(false);

    const customKit = settings._parseKitFromObject({
      name: 'Precision Tactical Kit',
      color: '#00F0FF',
      secondaryColor: '#FF0077',
      tertiaryColor: '#D4AF37',
      glowColor: '#00F0FF',
      glowMode: 'match-primary',
      surfaceColor: '#0A0D14',
      borderColor: '#222A36',
      borderWidth: 3,
      fontDisplay: 'Orbitron',
      fontHud: 'Chakra Petch',
      fontInput: 'JetBrains Mono',
      fontTierlist: 'Barlow Condensed',
      fontWeightDisplay: '800',
      fontWeightHud: '600',
      fontWeightInput: '500',
      fontWeightTierlist: '900',
      cornerStyle: 'sharp',
      density: 'compact',
      disableGlowEffects: true,
      disableCustomColors: false,
    });

    expect(customKit.borderWidth).toBe(3);
    expect(customKit.glowMode).toBe('match-primary');
    expect(customKit.fontWeightDisplay).toBe('800');
    expect(customKit.disableGlowEffects).toBe(true);

    settings.openDesigner(customKit);
    expect(settings.designerForm.borderWidth).toBe(3);
    expect(settings.designerForm.glowMode).toBe('match-primary');
    expect(settings.designerForm.fontWeightTierlist).toBe('900');
    expect(settings.designerForm.disableGlowEffects).toBe(true);

    settings.applyThemeKit(customKit);
    expect(settings.glowMode).toBe('match-primary');
    expect(settings.isKitActive(customKit)).toBe(true);

    settings.borderWidth = 4;
    expect(settings.isKitActive(customKit)).toBe(false);
    settings.applyThemeKit(customKit);
    settings.disableGlowEffects = false;
    expect(settings.isKitActive(customKit)).toBe(false);
  });

  it('measures custom emoji data URIs stored on em.url inside storage breakdown telemetry', async () => {
    const { AlpineMock, stores } = createAlpineHarness();
    const fakeDataUrl = 'data:image/png;base64,' + 'A'.repeat(256);
    stores.customEmojis = {
      list: [{ id: 'em1', name: 'crest', url: fakeDataUrl }],
    };
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);

    const settings = AlpineMock.store('settings');
    await settings.scanStorageBreakdown();
    expect(settings.storageBreakdown.emojisBytes).toBe(fakeDataUrl.length);
  });

  it('exposes complete settings controls, tierlist UI fixes, and rich-text/grid protections', () => {
    const designerHtml = renderModalThemeDesigner();
    expect(designerHtml).not.toContain('type="color"');
    expect(designerHtml).toContain('cyberColorPicker(');
    expect(designerHtml).toContain('openAtAnchor($el');
    expect(designerHtml).toContain('toggleDesignerLivePreview()');
    expect(designerHtml).toContain('getDesignerPreviewTokens()');
    expect(designerHtml).toContain('designerForm.borderWidth');
    expect(designerHtml).toContain('designerForm.glowMode');
    expect(designerHtml).toContain('designerForm.fontWeightDisplay');
    expect(designerHtml).toContain('designerForm.disableGlowEffects');
    expect(designerHtml).toContain('designerForm.disableCustomColors');
    expect(designerHtml).toContain('getDesignerContrastInfo()');
    expect(designerHtml).toContain('data-protect-contrast="true"');
    expect(designerHtml).toContain('data-protect-circle data-protect-radius');

    const settingsHtml = renderSettingsView();
    expect(settingsHtml).toContain('previewLoadingScreen');
    expect(settingsHtml).not.toContain('toggleBootSound()');
    expect(settingsHtml).not.toContain('Terminal Retro BIOS');
    expect(settingsHtml).not.toContain('Cubo 3D limpio');
    expect(settingsHtml).toContain('x-model.number="$store.settings.dashboardBgOpacity"');
    expect(settingsHtml).toContain('x-model.number="$store.settings.tierlistBgOpacity"');
    expect(settingsHtml).toContain('x-model.number="$store.settings.dashboardBgBlur"');
    expect(settingsHtml).toContain('x-model.number="$store.settings.tierlistBgBlur"');
    expect(settingsHtml).toContain('data-protect-circle data-protect-radius');

    expect(settingsHtml).toContain('Comportamiento de Tier List');
    expect(settingsHtml).toContain('Visibilidad y Etiquetas');
    expect(settingsHtml).not.toContain('Tamaño de las imágenes');
    expect(settingsHtml).not.toContain('Redondeo de esquinas de fichas');

    const guestModalHtml = renderModalTierlistGuest();
    expect(guestModalHtml).toContain('Configuración ➔ Tier List y Sistema');
    expect(guestModalHtml).not.toContain('Configuración ➔ Datos y Exportación');

    const tierlistHtml = renderTierlistView();
    expect(tierlistHtml).toContain('<kbd class="kbd-badge');
    expect(tierlistHtml).toContain('data-protect-contrast="true"');
    expect(tierlistHtml).toContain('data-open-tierlist-appearance-studio="true"');

    const appearanceStudioHtml = renderModalTierlistAppearance();
    expect(appearanceStudioHtml).toContain('data-tierlist-appearance-studio="true"');
    expect(appearanceStudioHtml).toContain('role="switch"');
    expect(appearanceStudioHtml).toContain('setTierlistBorderRadius(activeRadiusCategory');
    expect(appearanceStudioHtml).toContain('toggleTierlistBorderRadiusSync()');
    expect(appearanceStudioHtml).toContain('Vista previa en vivo');
    expect(settingsHtml).toContain('data-settings-open-tierlist-studio="true"');

    const formatterSrc = readFileSync(resolve(process.cwd(), 'src/core/rich-text/textFormatterEngine.js'), 'utf8');
    expect(formatterSrc).toContain('data-protect-contrast');
    expect(formatterSrc).toContain('--border-width');
    expect(formatterSrc).toContain('data-protect-circle');

    const gridSrc = readFileSync(resolve(process.cwd(), 'src/core/ui/interactiveGridHero.js'), 'utf8');
    expect(gridSrc).toContain('isLightSurface');
    expect(gridSrc).toContain('disableGlowEffects');
    expect(gridSrc).toContain('cornerStyle');
  });

  it('disables the Tier List rating toolbox by default and toggles cleanly via settings', async () => {
    const { AlpineMock, stores } = createAlpineHarness();
    let cleared = 0;
    stores.tierlist = {
      clearSelectedTool() {
        cleared += 1;
      },
    };
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);

    const settings = AlpineMock.store('settings');
    expect(settings.enableTierlistToolbox).toBe(false);

    settings.toggleEnableTierlistToolbox();
    expect(settings.enableTierlistToolbox).toBe(true);
    expect(cleared).toBe(0);

    settings.toggleEnableTierlistToolbox();
    expect(settings.enableTierlistToolbox).toBe(false);
    expect(cleared).toBe(1);

    settings.enableTierlistToolbox = true;
    await settings.resetToDefault();
    expect(settings.enableTierlistToolbox).toBe(false);

    const settingsHtml = renderSettingsView();
    expect(settingsHtml).toContain('toggleEnableTierlistToolbox()');

    const tierlistHtml = renderTierlistView();
    expect(tierlistHtml).toContain('$store.settings.enableTierlistToolbox');
    expect(tierlistHtml).toContain('openTierlistAppearanceStudio()');
    const studioHtml = renderModalTierlistAppearance();
    expect(studioHtml).toContain('Fichas y espaciado');
    expect(studioHtml).toContain('Tablero y filas');
  });

  it('harmonizes main header CSS tokens with primary accent and supports Theme Designer live HUD preview & revert', () => {
    const warmDark = buildThemeTokens({ ...DEFAULT_SETTINGS, accentColor: '#C8AA6E', surfaceColor: '#1e1f26' });
    const cyanDark = buildThemeTokens({ ...DEFAULT_SETTINGS, accentColor: '#00F0FF', surfaceColor: '#1e1f26' });
    const lightPaper = buildThemeTokens({ ...DEFAULT_SETTINGS, accentColor: '#2563EB', surfaceColor: '#F7F5F0' });

    // Changing primary accent dynamically shifts header background, gradient, and border
    expect(warmDark.vars['--wiki-bg-header']).not.toBe(cyanDark.vars['--wiki-bg-header']);
    expect(cyanDark.vars['--wiki-bg-header-gradient']).toContain('0, 240, 255');
    expect(cyanDark.vars['--wiki-header-border']).toContain('0, 240, 255');
    expect(cyanDark.vars['--wiki-header-text']).toBe('#eef0f6');

    // Light surface adapts header to light tinted background with dark ink text
    expect(lightPaper.isLight).toBe(true);
    expect(lightPaper.vars['--wiki-bg-header']).not.toBe('#1f222a');
    expect(lightPaper.vars['--wiki-header-text']).toBe('#181b22');

    // Live preview inside Theme Designer updates DOM immediately and closeDesigner restores saved theme
    const { AlpineMock } = createAlpineHarness();
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);
    const settings = AlpineMock.store('settings');
    settings.applySettings();

    const savedHeaderBg = document.documentElement.style.getPropertyValue('--wiki-bg-header');
    const savedAccent = document.documentElement.style.getPropertyValue('--wiki-accent');

    settings.openDesigner();
    settings.setDesignerColorChannel('color', '#FF003C');
    expect(document.documentElement.style.getPropertyValue('--wiki-accent')).toBe('#FF003C');
    expect(document.documentElement.style.getPropertyValue('--wiki-bg-header')).not.toBe(savedHeaderBg);

    settings.closeDesigner();
    expect(document.documentElement.style.getPropertyValue('--wiki-accent')).toBe(savedAccent);
    expect(document.documentElement.style.getPropertyValue('--wiki-bg-header')).toBe(savedHeaderBg);
  });

  it('fixes Favicon Engine mode bleed, stale player URLs, direct /give priority, tab link refresh, and renders refined UI', () => {
    const { AlpineMock } = createAlpineHarness();
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);
    const settings = AlpineMock.store('settings');

    // Seed initial <link> tags like index.html
    document.head.innerHTML = '<link rel="icon" type="image/png" href="/favicon.png"><link rel="shortcut icon" type="image/x-icon" href="/favicon.ico">';

    // Mode isolation: checkFaviconUser in custom_heads mode must NEVER overwrite status with Steve
    settings.faviconEngineMode = 'custom_heads';
    settings.faviconStatusMessage = '';
    settings.checkFaviconUser();
    expect(settings.faviconStatusMessage).not.toContain('Steve');

    // Direct /give or hash pasted in search must take priority over an already selected head
    settings.selectCustomHead({ n: 'Ender Chest', h: 'b544a770e894a1fab11e2a2bac15fe3d96946fa52396b531978eb37ac64b8a90' });
    const customHash = '92a86755effd2506d681bf23cd38fff93ce2861ab6ca24886d91e646374c735f';
    settings.customHeadSearch = `http://textures.minecraft.net/texture/${customHash}`;
    settings.applyCustomHeadFavicon();
    expect(settings.activeFavicon).toContain(customHash);
    expect(settings.activeFavicon).not.toContain('b544a770e894');

    // injectFaviconLink recreates fresh <link> nodes with matching image/png type
    const iconLink = document.head.querySelector("link[rel='icon']") as HTMLLinkElement;
    const shortcutLink = document.head.querySelector("link[rel='shortcut icon']") as HTMLLinkElement;
    expect(iconLink?.href).toContain(customHash);
    expect(shortcutLink?.type).toBe('image/png');

    // Switching to players mode and applying a nick immediately must NOT reuse stale resolvedFaviconUrl
    settings.setFaviconEngineMode('players');
    settings.resolvedFaviconUrl = 'https://mc-heads.net/head/STALE_HASH/128';
    settings.applyMinecraftFavicon('Technoblade');
    expect(settings.activeFavicon).toBe('https://mc-heads.net/head/Technoblade/128');
    expect(settings.activeFaviconName).toBe('Technoblade');

    // 2D player render style switches to /avatar/ endpoint
    settings.setFaviconPlayerRenderStyle('2d');
    settings.applyMinecraftFavicon('Notch');
    expect(settings.activeFavicon).toBe('https://mc-heads.net/avatar/Notch/128');
    expect(settings.activeFaviconName).toBe('Notch (2D)');

    // Recent favicons history tracks applied icons cleanly
    expect(settings.recentFavicons.length).toBeGreaterThanOrEqual(2);
    expect(settings.recentFavicons[0].name).toBe('Notch (2D)');

    // Refined Settings Extras UI checks
    const settingsHtml = renderSettingsView();
    expect(settingsHtml).toContain('getFaviconPreviewUrl()');
    expect(settingsHtml).toContain('pickRandomCustomHead()');
    expect(settingsHtml).toContain('loadMoreCustomHeads()');
    expect(settingsHtml).toContain('handleFaviconFileUpload($event)');
    expect(settingsHtml).toContain('recropUploadedFavicon()');
    expect(settingsHtml).toContain("setFaviconEngineMode('upload')");
    expect(settingsHtml).toContain("setFaviconPlayerRenderStyle('2d')");
    expect(settingsHtml).not.toContain('data-lucide="unlock"');
    expect(settingsHtml).not.toContain('data-lucide="shuffle"');
    expect(settingsHtml).not.toContain('$store.settings.headCategories');

    // Uploading a custom favicon opens the system Cropper (zoom/rotate/flip/1:1)
    const openCropperSpy = vi.fn();
    AlpineMock.store('app').openCropper = openCropperSpy;
    const mockFile = new File(['pngdata'], 'mi-emblema.png', { type: 'image/png' });
    settings.handleFaviconFileUpload({ target: { files: [mockFile], value: 'fake' } });
    expect(openCropperSpy).toHaveBeenCalledWith(mockFile, 'favicon');
    expect(settings.pendingFaviconUploadName).toBe('mi-emblema');

    // Header has no top white/accent stripe
    const headerHtml = renderHeader();
    expect(headerHtml).not.toContain('border-top: 2px solid');
  });

  it('factoryResetApp wipes saved Tier Lists (storage + memory) and restores default Favicon', async () => {
    const { AlpineMock, stores } = createAlpineHarness();
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);
    registerCharactersStore(AlpineMock as any);

    stores.tierlist = {
      lists: [
        { id: 'tl_1', title: 'Mi Lista Personalizada', tiers: [] },
        { id: 'tl_2', title: 'Otra Lista', tiers: [] },
      ],
      activeListId: 'tl_2',
      guestCharacters: [{ id: 'g1', name: 'Invitado' }],
      selectedTokenIds: ['g1'],
      historyPast: [{}],
      historyFuture: [{}],
      searchQuery: 'foo',
      customTools: [{ id: 't1' }],
      customStamps: [{ id: 's1' }],
      selectedToolId: 't1',
      showListsModal: true,
    };

    const settings = stores.settings;
    settings.unlockFaviconEasterEgg();
    settings.applyMinecraftFavicon('Technoblade');
    localStorage.setItem('wimsf_tierlist_state_v1', JSON.stringify({ lists: stores.tierlist.lists }));
    mockMetaMap.set('wimsf_tierlist_state_v1', { lists: stores.tierlist.lists });

    await stores.characters.factoryResetApp();

    // Tier Lists wiped from localStorage, IndexedDB meta, and memory
    expect(localStorage.getItem('wimsf_tierlist_state_v1')).toBeNull();
    expect(mockMetaMap.has('wimsf_tierlist_state_v1')).toBe(false);
    expect(stores.tierlist.lists).toHaveLength(1);
    expect(stores.tierlist.lists[0].id).toBe('tl_default');
    expect(stores.tierlist.guestCharacters).toEqual([]);
    expect(stores.tierlist.activeListId).toBe('tl_default');

    // Favicon reset in storage, store, and DOM <head>
    expect(localStorage.getItem('sys_active_favicon')).toBeNull();
    expect(localStorage.getItem('sys_active_favicon_name')).toBeNull();
    expect(localStorage.getItem('sys_recent_favicons')).toBeNull();
    expect(localStorage.getItem('sys_easteregg_favicon')).toBeNull();
    expect(settings.activeFavicon).toBe('');
    expect(settings.activeFaviconName).toBe('');
    expect(settings.recentFavicons).toEqual([]);
    expect(settings.faviconEasterEggUnlocked).toBe(false);
    const iconLink = document.head.querySelector("link[rel='icon']") as HTMLLinkElement;
    expect(iconLink?.getAttribute('href')).toBe('/favicon.png');
  });

  it('renders Créditos y Feedback sub-tab with creators, community thanks, Tally link, guidelines, and libraries', () => {
    const { AlpineMock } = createAlpineHarness();
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);

    const settings = AlpineMock.store('settings');
    settings.setSubTab('credits');
    expect(settings.activeSubTab).toBe('credits');

    const html = renderSettingsView();
    expect(html).toContain('Créditos y Feedback');
    expect(html).toContain('Tizinox');
    expect(html).toContain('/assets/credits/tizinox.png');
    expect(html).toContain('Creador del proyecto');
    expect(html).toContain('Antigravity');
    expect(html).toContain('/assets/credits/antigravity.png');
    expect(html).toContain('Co-creador y programador principal');
    expect(html).toContain('Usar fichas registradas');
    expect(html).toContain('toggleLoadingScreenUseCharacters()');
    expect(html).toContain('https://tally.so/r/EqXaNl');
    expect(html).toContain('Tiempos de respuesta');
    expect(html).toContain('Evaluación de propuestas');
    expect(html).toContain('https://alpinejs.dev');
    expect(html).toContain('https://minecraft-heads.com');

    expect(settings.loadingScreenUseCharacters).toBe(true);
    settings.toggleLoadingScreenUseCharacters();
    expect(settings.loadingScreenUseCharacters).toBe(false);
    expect(ls.getJSON<any>('superficha_global_settings')?.loadingScreenUseCharacters).toBe(false);
  });

  it('normalizes system font aliases (Comic sans -> Comic Sans MS), isolates Google Font links, and promotes Temas y Kits over clean Interfaz', () => {
    // 1. Normalization & source classification
    expect(normalizeFontFamilyName('Comic sans')).toBe('Comic Sans MS');
    expect(getFontSourceKind('Comic sans')).toBe('system');
    expect(normalizeFontFamilyName('comic neue')).toBe('Comic Neue');
    expect(getFontSourceKind('comic neue')).toBe('google');
    expect(normalizeFontFamilyName('press start 2p')).toBe('Press Start 2P');
    expect(buildGoogleFontStylesheetUrl('Comic Neue')).toBe(
      'https://fonts.googleapis.com/css?family=Comic+Neue:300,400,500,600,700,800,900&display=swap',
    );

    // 2. buildThemeTokens resolves system aliases cleanly
    const { vars } = buildThemeTokens({ ...DEFAULT_SETTINGS, fontDisplay: 'Comic sans' });
    expect(vars['--font-display']).toContain('"Comic Sans MS"');

    // 3. loadGoogleFontFamilies injects isolated <link> per Google font and skips system fonts
    document.head.querySelectorAll('link[id^="wimsf-gfont-"]').forEach((el) => el.remove());
    loadGoogleFontFamilies(['Comic sans', 'Bebas Neue', 'Press Start 2P']);
    expect(document.getElementById('wimsf-gfont-comic-sans-ms')).toBeNull();
    expect(document.getElementById('wimsf-gfont-bebas-neue')?.getAttribute('href')).toContain('family=Bebas+Neue:');
    expect(document.getElementById('wimsf-gfont-press-start-2p')?.getAttribute('href')).toContain('family=Press+Start+2P:');

    // 4. Settings default subTab is 'presets' (Temas y Kits), with clean Interfaz & active theme designer launcher
    const { AlpineMock } = createAlpineHarness();
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);
    const settings = AlpineMock.store('settings');
    expect(settings.activeSubTab).toBe('presets');

    settings.openActiveThemeInDesigner();
    expect(settings.showDesignerModal).toBe(true);
    expect(settings.designerForm.color).toBeTruthy();

    const html = renderSettingsView();
    expect(html).toContain('Personalizar tema actual');
    expect(html).toContain('>Interfaz<');
    expect(html).not.toContain('Personalización avanzada');
    expect(html).not.toContain('Colores por zona');
    expect(html).not.toContain('Tipografía por zona y grosor');
  });

  it('supports full v3 backup/restore (settings, theme kits, favicon, emojis, tierlists), clear primary backup hierarchy, and 2-step replace confirmation', async () => {
    const { AlpineMock, stores } = createAlpineHarness();
    (window as any).Alpine = AlpineMock;
    registerSettingsStore(AlpineMock as any);
    registerCharactersStore(AlpineMock as any);

    const applyParsedSpy = vi.fn();
    stores.tierlist = {
      lists: [{ id: 'tl_custom', title: 'Mi Top 2026', tiers: [] }],
      activeListId: 'tl_custom',
      guestCharacters: [],
      customTools: [],
      customStamps: [],
      _applyParsedState: applyParsedSpy,
      refreshIcons: vi.fn(),
    };
    stores.customEmojis = {
      list: [{ id: 'em_1', name: 'fuego', url: 'data:image/png;base64,AAA' }],
    };

    stores.settings.customThemeKits = [{ id: 'kit_1', name: 'Mi Kit Dorado', color: '#D4AF37', isCustom: true }];
    stores.settings.activeFavicon = 'data:image/png;base64,FAV';
    stores.settings.activeFaviconName = 'Espada';

    // 1. Collect full backup bundle
    const bundle = await stores.characters.collectFullBackupBundle();
    expect(bundle.customThemeKits).toHaveLength(1);
    expect(bundle.customEmojis).toHaveLength(1);
    expect(bundle.favicon?.activeFaviconName).toBe('Espada');
    expect(bundle.tierlistState?.lists?.[0]?.id).toBe('tl_custom');

    // 2. Validate parsing of v3 full backup JSON
    const parsed: any = parseAndValidateJSON(
      JSON.stringify({
        type: 'superficha_roster_backup',
        version: 3,
        characters: [{ id: 'c1', name: 'Rikimaru' }],
        folders: [{ id: 'f1', name: 'Paradiso' }],
        appSettings: { accentColor: '#FF5500' },
        customThemeKits: bundle.customThemeKits,
        favicon: bundle.favicon,
        tierlistState: bundle.tierlistState,
        customEmojis: bundle.customEmojis,
      }),
    );
    expect(parsed.isRosterBackup).toBe(true);
    expect(parsed.hasAppBundle).toBe(true);
    expect(parsed.appBundle.customThemeKits).toHaveLength(1);
    expect(parsed.appBundle.tierlistState.lists[0].title).toBe('Mi Top 2026');

    // 3. Restore bundle updates stores and IndexedDB cleanly
    stores.settings.customThemeKits = [];
    stores.customEmojis.list = [];
    await stores.characters.restoreFullBackupBundle(parsed.appBundle, 'replace');
    expect(stores.settings.customThemeKits).toHaveLength(1);
    expect(stores.customEmojis.list).toHaveLength(1);
    expect(applyParsedSpy).toHaveBeenCalledTimes(1);

    // 4. UI hierarchy & safe 2-step replace confirmation
    const settingsHtml = renderSettingsView();
    expect(settingsHtml).toContain('getLastBackupLabel()');
    expect(settingsHtml).toContain('Solo ficha activa');
    expect(settingsHtml).toContain('Arrastra tu archivo .json aquí');

    const previewHtml = renderModalJsonPreview();
    expect(previewHtml).toContain('jsonPreview.hasAppBundle');
    expect(previewHtml).toContain('jsonPreview.confirmingReplace');
    expect(previewHtml).toContain('Sí, reemplazar');

    // 5. Banner scrim opacity control in Interfaz
    stores.settings.setBannerScrimOpacity(0);
    expect(stores.settings.bannerScrimOpacity).toBe(0);
    expect(document.documentElement.style.getPropertyValue('--banner-scrim-opacity')).toBe('0');
    stores.settings.setBannerScrimOpacity(50);
    expect(document.documentElement.style.getPropertyValue('--banner-scrim-opacity')).toBe('0.5');
    expect(settingsHtml).toContain('Degradado oscuro en tarjetas panorámicas');

    // 6. Steam avatar frames only render on perfect 1:1 square avatars (radius 0)
    const frame = { id: 'f1', name: 'Neon', url: 'https://example.com/frame.png' };
    expect(
      stores.characters.canRenderSteamAvatarFrame({
        basics: { avatarFrame: frame, useIconForPfp: true, avatarShape: 'square', avatarRadius: 0 },
      }),
    ).toBe(true);
    expect(
      stores.characters.canRenderSteamAvatarFrame({
        basics: { avatarFrame: frame, avatarDataUrl: 'data:image/png;base64,X', useIconForPfp: false, avatarRadius: 0 },
      }),
    ).toBe(false);
    expect(
      stores.characters.canRenderSteamAvatarFrame({
        basics: { avatarFrame: frame, useIconForPfp: true, avatarRadius: 25 },
      }),
    ).toBe(false);
    expect(
      stores.characters.canRenderTierlistSteamFrame(
        { basics: { avatarFrame: frame, useIconForPfp: true, avatarRadius: 0 } },
        '4:3',
      ),
    ).toBe(false);
  });

  it('replaces legacy BIOS and 3D cube loaders with unified hero-13 Where is my Ficha loading screen', async () => {
    const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    expect(indexHtml).toContain('id="app-loading-screen"');
    expect(indexHtml).toContain('id="app-loading-tunnel-canvas"');
    expect(indexHtml).toContain('aria-label="Where is my Ficha"');
    expect(indexHtml).toContain('Instrument+Serif');
    expect(indexHtml).not.toContain('bios-boot-screen');
    expect(indexHtml).not.toContain('generic-loading-screen');
    expect(indexHtml).not.toContain('bios-mascot.png');
    expect(indexHtml).not.toContain('boot-mode-bios');

    document.body.innerHTML = `
      <div id="app-loading-screen">
        <canvas id="app-loading-tunnel-canvas"></canvas>
        <h1 id="app-loading-title"></h1>
      </div>
    `;

    vi.useFakeTimers();
    try {
      const { BootScreen, LOADING_TITLE } = await import('@core/ui/bootScreen.js');
      const loader = new BootScreen();
      loader.init();

      const titleEl = document.getElementById('app-loading-title')!;
      expect(titleEl.getAttribute('aria-label')).toBe(LOADING_TITLE);
      expect(titleEl.querySelectorAll('.focus-char').length).toBe(LOADING_TITLE.length);
      expect(loader.isDone).toBe(false);

      // Stays open until appReady is signaled and minimum FocusReveal duration completes
      vi.advanceTimersByTime(1500);
      expect(loader.isDone).toBe(false);

      loader.markAppReady();
      vi.advanceTimersByTime(600);
      expect(loader.isDone).toBe(true);
      expect(document.getElementById('app-loading-screen')!.style.display).toBe('none');
    } finally {
      vi.useRealTimers();
    }
  });

  it('replaces Settings interactive grid with OriginKit mauve-lattice engine that respects theme palette and pointer lens', async () => {
    const { MauveLatticeEngine } = await import('@core/ui/interactiveGridHero.js');
    const engine = new MauveLatticeEngine();

    // Without theme colors configured, falls back to base preset defaults
    (window as any).Alpine = {
      store: () => ({
        isLightSurface: false,
        disableCustomColors: true,
        disableGlowEffects: true,
        cornerStyle: 'rounded',
      }),
    };
    const basePal = engine._resolvePalette();
    expect(basePal.bg[0]).toBeCloseTo(0.03, 2);
    expect(basePal.accent[0]).toBeCloseTo(0.91, 2);
    expect(basePal.roundK).toBe(1.0);

    // Active user theme ALWAYS adapts lattice colors even when disableCustomColors is true
    (window as any).Alpine = {
      store: () => ({
        isLightSurface: false,
        disableCustomColors: true,
        disableGlowEffects: true,
        surfaceColor: '#1E1F1A',
        accentColor: '#8BA446',
        secondaryColor: '#5B6B32',
        tertiaryColor: '#A3B18A',
        cornerStyle: 'rounded',
      }),
    };
    const themePal = engine._resolvePalette();
    expect(themePal.accent[1]).toBeGreaterThan(themePal.accent[2]);
    expect(themePal.warm[1]).toBeGreaterThan(themePal.warm[2]);

    // Custom Theme Kit adapts lattice colors and corner style
    (window as any).Alpine = {
      store: () => ({
        isLightSurface: false,
        disableCustomColors: false,
        disableGlowEffects: false,
        surfaceColor: '#0A0D14',
        accentColor: '#00F0FF',
        secondaryColor: '#FF0077',
        tertiaryColor: '#D4AF37',
        cornerStyle: 'sharp',
      }),
    };
    const customPal = engine._resolvePalette();
    expect(customPal.accent[0]).toBeCloseTo(0, 2);
    expect(customPal.accent[2]).toBeCloseTo(1, 2);
    expect(customPal.roundK).toBeLessThan(0.5);

    // Pointer lens coordinates normalize with inverted WebGL Y
    engine.metrics = { width: 1000, height: 500, dpr: 1 };
    engine.handlePointerMove({ clientX: 250, clientY: 125 } as MouseEvent);
    expect(engine.tx).toBeCloseTo(0.25, 3);
    expect(engine.ty).toBeCloseTo(0.75, 3);
    expect(engine.over).toBe(1);
    engine.handlePointerDown({ clientX: 250, clientY: 125 } as MouseEvent);
    expect(engine.down).toBe(1);
    engine.handlePointerUp();
    expect(engine.down).toBe(0);
    engine.handlePointerLeave();
    expect(engine.over).toBe(0);
  });
});
