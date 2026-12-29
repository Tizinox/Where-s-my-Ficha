/**
 * store/settings.js
 * Alpine.store('settings') — Sistema de Tematización Global Unificada.
 * Controla colores, 4 jerarquías tipográficas independientes (Google Fonts),
 * densidad de interfaz, kits temáticos y fondos de forma universal para toda la aplicación.
 *
 * Módulos desacoplados:
 * - constants.js: Ajustes por defecto, swatches de colores y kits de temas predefinidos.
 * - faviconEngine.js: Motor de favicon isométrico 3D (Easter Egg de Minecraft).
 * - themeDesigner.js: Diseñador de kits de temas, importación/exportación JSON.
 */

import { checkHudContrast } from '@core/ui/contrast.ts';
import { ANIMATED_BG_PRESETS, isAnimatedBgUrl } from '@core/ui/animatedBgEngine';
import { db } from '@core/db/dexie.ts';
import {
  dehydrateMediaBlobs,
  hydrateMediaBlobs,
  containsMediaBlobRefs,
  isMediaVideoUrl,
  storeFileAsBlob
} from '@core/db/mediaBlobStore.ts';
import { ls } from '@core/db/storage.ts';
import { compressImageWithStats, isAnimatedImageFile, readFileAsDataUrl } from '@core/media/imageCompressor.js';
import {
  DEFAULT_SETTINGS,
  POPULAR_ACCENT_SWATCHES,
  POPULAR_SECONDARY_SWATCHES,
  POPULAR_TERTIARY_SWATCHES,
  POPULAR_SURFACE_SWATCHES,
  POPULAR_BORDER_SWATCHES,
  THEME_KITS
} from './constants.js';
import { createFaviconEngineMethods } from './faviconEngine.js';
import { createThemeDesignerMethods } from './themeDesigner.js';
import { computeClampedHeroOffset } from './headerLayoutMath.ts';
import { createStorageHealthMethods } from './storageHealth.js';
import {
  normalizeFontFamilyName,
  getFontSourceKind,
  loadGoogleFontFamilies,
  getCachedGoogleFontState,
  setRegisteredLocalFonts,
} from './fontLoader.js';
import {
  MAX_FONT_FILE_BYTES,
  parseCustomFontFileMetadata,
  sanitizeCustomFontFamilyName,
  formatFontFileSize,
  readFontFileAsDataUrl,
  syncCustomFontsStyleTag,
  readCachedCustomFontNamesFromLs,
  loadCustomFontsFromDb,
  saveCustomFontsToDb,
} from './customFontsEngine.ts';

// Re-exportar constantes para retrocompatibilidad total con cualquier importador externo
export {
  DEFAULT_SETTINGS,
  POPULAR_ACCENT_SWATCHES,
  POPULAR_SECONDARY_SWATCHES,
  POPULAR_TERTIARY_SWATCHES,
  POPULAR_SURFACE_SWATCHES,
  POPULAR_BORDER_SWATCHES,
  THEME_KITS
};

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function shiftRgbCss(rgb, dr, dg, db) {
  return `rgb(${clampByte(rgb.r + dr)}, ${clampByte(rgb.g + dg)}, ${clampByte(rgb.b + db)})`;
}

function mixRgb(base, tint, weight) {
  const w = Math.max(0, Math.min(1, weight));
  return {
    r: clampByte(base.r * (1 - w) + tint.r * w),
    g: clampByte(base.g * (1 - w) + tint.g * w),
    b: clampByte(base.b * (1 - w) + tint.b * w),
  };
}

function getRelativeLuminance(rgb) {
  if (!rgb) return 0;
  const norm = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * norm(rgb.r) + 0.7152 * norm(rgb.g) + 0.0722 * norm(rgb.b);
}

function parseHexRgb(hex) {
  if (!hex || typeof hex !== 'string') return null;
  let cleanHex = hex.trim().replace(/^#/, '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map(c => c + c).join('');
  }
  if (cleanHex.length !== 6) return null;
  const num = parseInt(cleanHex, 16);
  if (isNaN(num)) return null;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

/**
 * Calcula todos los tokens CSS globales y --wiki-* de forma única
 * para garantizar coherencia entre applySettings() y scopedThemeStyle.
 */
export function buildThemeTokens(state) {
  const accent = state.accentColor || DEFAULT_SETTINGS.accentColor;
  const rgb = parseHexRgb(accent) || { r: 200, g: 170, b: 110 };
  const secondary = state.secondaryColor || DEFAULT_SETTINGS.secondaryColor;
  const secRgb = parseHexRgb(secondary) || { r: 139, g: 115, b: 85 };
  const tertiary = state.tertiaryColor || DEFAULT_SETTINGS.tertiaryColor;
  const tertRgb = parseHexRgb(tertiary) || { r: 148, g: 163, b: 184 };
  const surface = state.surfaceColor || DEFAULT_SETTINGS.surfaceColor;
  const surfRgb = parseHexRgb(surface) || { r: 30, g: 31, b: 38 };
  const border = state.borderColor || DEFAULT_SETTINGS.borderColor;
  const bordRgb = parseHexRgb(border) || { r: 61, g: 65, b: 84 };

  const isLight = getRelativeLuminance(surfRgb) > 0.42;
  const accentText = getRelativeLuminance(rgb) > 0.42 ? '#0B0F19' : '#FFFFFF';
  const disableGlow = !!state.disableGlowEffects;

  let glowRgba = disableGlow ? 'transparent' : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.35)`;
  if (!disableGlow && state.glowMode === 'custom' && state.glowColor) {
    const glowRgb = parseHexRgb(state.glowColor) || rgb;
    glowRgba = `rgba(${glowRgb.r}, ${glowRgb.g}, ${glowRgb.b}, 0.45)`;
  }
  const secGlow = disableGlow ? 'transparent' : `rgba(${secRgb.r}, ${secRgb.g}, ${secRgb.b}, 0.35)`;
  const tertGlow = disableGlow ? 'transparent' : `rgba(${tertRgb.r}, ${tertRgb.g}, ${tertRgb.b}, 0.35)`;
  const glowLg = disableGlow ? 'transparent' : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.12)`;

  const cleanDisp = normalizeFontFamilyName(state.fontDisplay || DEFAULT_SETTINGS.fontDisplay || 'Barlow Condensed') || 'Barlow Condensed';
  const cleanInput = normalizeFontFamilyName(state.fontInput || DEFAULT_SETTINGS.fontInput || 'Inter Tight') || 'Inter Tight';
  const cleanHud = normalizeFontFamilyName(state.fontHud || DEFAULT_SETTINGS.fontHud || 'Inter Tight') || 'Inter Tight';
  const cleanTier = normalizeFontFamilyName(state.fontTierlist || DEFAULT_SETTINGS.fontTierlist || 'Barlow Condensed') || 'Barlow Condensed';

  const defaultDisp = normalizeFontFamilyName(DEFAULT_SETTINGS.fontDisplay || 'Barlow Condensed') || 'Barlow Condensed';

  const fDisp = `"${cleanDisp}", "Barlow Condensed", sans-serif`;
  const fBody = '"Inter Tight", sans-serif';
  const fInput = `"${cleanInput}", "Inter Tight", sans-serif`;
  const fHud = `"${cleanHud}", "Inter Tight", sans-serif`;
  const fTier = `"${cleanTier}", "Barlow Condensed", sans-serif`;
  const fWikiHeading = cleanDisp !== defaultDisp ? fDisp : '"Source Serif 4", Georgia, serif';
  const fWikiSerif = '"Source Serif 4", Georgia, serif';

  const isDefaultAccent = accent.trim().toUpperCase() === DEFAULT_SETTINGS.accentColor.toUpperCase();
  const isDefaultBorder = border.trim().toUpperCase() === DEFAULT_SETTINGS.borderColor.toUpperCase();

  const wikiAccent = (isLight && isDefaultAccent) ? '#8c5d17' : accent;
  const wikiAccentRgb = parseHexRgb(wikiAccent) || rgb;
  const wikiAccentDim = `rgba(${wikiAccentRgb.r}, ${wikiAccentRgb.g}, ${wikiAccentRgb.b}, ${isLight ? 0.12 : 0.14})`;
  const wikiLink = isDefaultAccent ? (isLight ? '#1d4ed8' : '#6ba6ff') : accent;

  const wikiBgOuter = isLight ? shiftRgbCss(surfRgb, -20, -19, -15) : surface;
  const wikiBgCanvas = isLight ? surface : shiftRgbCss(surfRgb, 10, 11, 16);
  const wikiBgElevated = isLight ? shiftRgbCss(surfRgb, -11, -10, -7) : shiftRgbCss(surfRgb, 19, 20, 28);
  const wikiBgInfobox = isLight ? shiftRgbCss(surfRgb, -7, -6, -4) : shiftRgbCss(surfRgb, 14, 16, 23);

  // Header dinámico: se armoniza con el color de superficie y el color principal (primario)
  const headerDarkBase = {
    r: clampByte(surfRgb.r - 6),
    g: clampByte(surfRgb.g - 6),
    b: clampByte(surfRgb.b - 6),
  };
  const headerBaseRgb = isLight
    ? mixRgb(surfRgb, wikiAccentRgb, 0.11)
    : mixRgb(headerDarkBase, wikiAccentRgb, 0.15);
  const headerIsLight = getRelativeLuminance(headerBaseRgb) > 0.42;
  const wikiBgHeader = `rgb(${headerBaseRgb.r}, ${headerBaseRgb.g}, ${headerBaseRgb.b})`;
  const wikiBgHeaderGradient = `linear-gradient(90deg, rgba(${wikiAccentRgb.r}, ${wikiAccentRgb.g}, ${wikiAccentRgb.b}, ${headerIsLight ? 0.14 : 0.18}) 0%, rgba(${secRgb.r}, ${secRgb.g}, ${secRgb.b}, ${headerIsLight ? 0.06 : 0.08}) 55%, transparent 100%)`;
  const wikiHeaderBorder = `rgba(${wikiAccentRgb.r}, ${wikiAccentRgb.g}, ${wikiAccentRgb.b}, ${headerIsLight ? 0.34 : 0.40})`;
  const wikiHeaderText = headerIsLight ? '#181b22' : '#eef0f6';
  const wikiHeaderMuted = headerIsLight ? '#525a6a' : '#a4aab9';
  const wikiHeaderDivider = headerIsLight ? 'rgba(24, 27, 34, 0.14)' : 'rgba(255, 255, 255, 0.12)';

  const wikiBorder = (isLight && isDefaultBorder) ? '#d0d4dd' : border;
  const wikiBorderStrong = (isLight && isDefaultBorder)
    ? '#9ca3af'
    : (isLight ? shiftRgbCss(bordRgb, -30, -28, -24) : shiftRgbCss(bordRgb, 19, 20, 26));

  const vars = {
    '--accent-primary': accent,
    '--accent-primary-rgb': `${rgb.r}, ${rgb.g}, ${rgb.b}`,
    '--accent': accent,
    '--accent-gold': accent,
    '--accent-text': accentText,
    '--accent-secondary': secondary,
    '--accent-secondary-rgb': `${secRgb.r}, ${secRgb.g}, ${secRgb.b}`,
    '--accent-tertiary': tertiary,
    '--accent-tertiary-rgb': `${tertRgb.r}, ${tertRgb.g}, ${tertRgb.b}`,
    '--accent-dim': `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.18)`,
    '--accent-secondary-dim': `rgba(${secRgb.r}, ${secRgb.g}, ${secRgb.b}, 0.18)`,
    '--accent-tertiary-dim': `rgba(${tertRgb.r}, ${tertRgb.g}, ${tertRgb.b}, 0.18)`,
    '--accent-glow': glowRgba,
    '--accent-secondary-glow': secGlow,
    '--accent-tertiary-glow': tertGlow,
    '--accent-glow-lg': glowLg,
    '--border-accent': `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.30)`,
    '--border-secondary': `rgba(${secRgb.r}, ${secRgb.g}, ${secRgb.b}, 0.35)`,
    '--border-tertiary': `rgba(${tertRgb.r}, ${tertRgb.g}, ${tertRgb.b}, 0.35)`,
    '--border-strong': `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.55)`,
    '--bg-panel-custom': surface,
    '--bg-panel-rgb': `${surfRgb.r}, ${surfRgb.g}, ${surfRgb.b}`,
    '--bg-panel': isLight
      ? `rgba(${surfRgb.r}, ${surfRgb.g}, ${surfRgb.b}, 0.97)`
      : `rgba(${surfRgb.r}, ${surfRgb.g}, ${surfRgb.b}, 0.95)`,
    '--bg-panel-2': isLight
      ? `rgba(${clampByte(surfRgb.r - 8)}, ${clampByte(surfRgb.g - 7)}, ${clampByte(surfRgb.b - 5)}, 0.98)`
      : `rgba(${clampByte(surfRgb.r + 7)}, ${clampByte(surfRgb.g + 8)}, ${clampByte(surfRgb.b + 11)}, 0.96)`,
    '--bg-panel-3': isLight
      ? `rgba(${clampByte(surfRgb.r - 14)}, ${clampByte(surfRgb.g - 13)}, ${clampByte(surfRgb.b - 10)}, 0.98)`
      : `rgba(${clampByte(surfRgb.r + 14)}, ${clampByte(surfRgb.g + 16)}, ${clampByte(surfRgb.b + 22)}, 0.98)`,
    '--bg-base': surface,
    '--border-custom': border,
    '--border-custom-rgb': `${bordRgb.r}, ${bordRgb.g}, ${bordRgb.b}`,
    '--border-subtle': `rgba(${bordRgb.r}, ${bordRgb.g}, ${bordRgb.b}, 0.45)`,
    '--border-subtle-rgb': `${bordRgb.r}, ${bordRgb.g}, ${bordRgb.b}`,
    '--border-panel': border,
    '--border-width': `${state.borderWidth || 1}px`,
    '--text-primary': isLight ? '#0B0F19' : '#F1F5F9',
    '--text-secondary': isLight ? 'rgba(11, 15, 25, 0.78)' : 'rgba(226, 232, 240, 0.78)',
    '--text-muted': isLight ? 'rgba(11, 15, 25, 0.52)' : 'rgba(148, 163, 184, 0.62)',
    '--gradient-accent': `linear-gradient(135deg, ${accent} 0%, ${secondary} 100%)`,
    '--gradient-accent-h': `linear-gradient(90deg, ${accent} 0%, ${secondary} 100%)`,
    '--gradient-accent-tri': `linear-gradient(90deg, ${accent} 0%, ${secondary} 50%, ${tertiary} 100%)`,
    '--wiki-bg-outer': wikiBgOuter,
    '--wiki-bg-canvas': wikiBgCanvas,
    '--wiki-bg-elevated': wikiBgElevated,
    '--wiki-bg-infobox': wikiBgInfobox,
    '--wiki-bg-header': wikiBgHeader,
    '--wiki-bg-header-gradient': wikiBgHeaderGradient,
    '--wiki-header-border': wikiHeaderBorder,
    '--wiki-header-text': wikiHeaderText,
    '--wiki-header-muted': wikiHeaderMuted,
    '--wiki-header-divider': wikiHeaderDivider,
    '--wiki-border': wikiBorder,
    '--wiki-border-strong': wikiBorderStrong,
    '--wiki-accent': wikiAccent,
    '--wiki-accent-dim': wikiAccentDim,
    '--wiki-link': wikiLink,
    '--wiki-text-main': isLight ? '#1e2229' : '#f0f1f5',
    '--wiki-text-muted': isLight ? '#545b69' : '#a0a4b8',
    '--wiki-text-dim': isLight ? '#798294' : '#717589',
    '--font-display': fDisp,
    '--font-wiki-heading': fWikiHeading,
    '--font-wiki-serif': fWikiSerif,
    '--font-body': fBody,
    '--font-sans': fBody,
    '--font-input': fInput,
    '--font-mono': fInput,
    '--font-hud': fHud,
    '--font-tierlist': fTier,
    '--font-weight-display': state.fontWeightDisplay || '600',
    '--font-weight-body': '400',
    '--font-weight-input': state.fontWeightInput || '400',
    '--font-weight-hud': state.fontWeightHud || '500',
    '--font-weight-tierlist': state.fontWeightTierlist || '700'
  };

  return { vars, isLight };
}

export function registerSettingsStore(Alpine) {
  // Migración única al nuevo diseño sobrio y legible (v3)
  let _pendingSoberDbReset = false;
  if (!ls.getJSON('superficha_ui_v3_sober')) {
    ls.remove('superficha_global_settings');
    ls.remove('superficha_show_placeholders');
    ls.setJSON('superficha_ui_v3_sober', true);
    _pendingSoberDbReset = true;
  }

  // Carga sincrónica de caché desde localStorage para disponibilidad instantánea al montar
  const cached = ls.getJSON('superficha_global_settings') || {};

  Alpine.store('settings', {
    // Swatches Rápidos
    popularAccentSwatches: POPULAR_ACCENT_SWATCHES,
    popularSecondarySwatches: POPULAR_SECONDARY_SWATCHES,
    popularTertiarySwatches: POPULAR_TERTIARY_SWATCHES,
    popularSurfaceSwatches: POPULAR_SURFACE_SWATCHES,
    popularBorderSwatches: POPULAR_BORDER_SWATCHES,

    // Estado visual global del sistema (6 Canales Cromáticos)
    accentColor: cached.accentColor || DEFAULT_SETTINGS.accentColor,
    secondaryColor: cached.secondaryColor || DEFAULT_SETTINGS.secondaryColor,
    tertiaryColor: cached.tertiaryColor || DEFAULT_SETTINGS.tertiaryColor,
    glowColor: cached.glowColor || DEFAULT_SETTINGS.glowColor,
    glowMode: cached.glowMode || DEFAULT_SETTINGS.glowMode,
    surfaceColor: cached.surfaceColor || DEFAULT_SETTINGS.surfaceColor,
    borderColor: cached.borderColor || DEFAULT_SETTINGS.borderColor,
    borderWidth: cached.borderWidth ? parseInt(cached.borderWidth, 10) : (DEFAULT_SETTINGS.borderWidth || 1),

    fontDisplay: cached.fontDisplay || DEFAULT_SETTINGS.fontDisplay,
    fontInput: cached.fontInput || DEFAULT_SETTINGS.fontInput,
    fontHud: cached.fontHud || DEFAULT_SETTINGS.fontHud,
    fontTierlist: cached.fontTierlist || DEFAULT_SETTINGS.fontTierlist,

    fontWeightDisplay: cached.fontWeightDisplay || DEFAULT_SETTINGS.fontWeightDisplay,
    fontWeightInput: cached.fontWeightInput || DEFAULT_SETTINGS.fontWeightInput,
    fontWeightHud: cached.fontWeightHud || DEFAULT_SETTINGS.fontWeightHud,
    fontWeightTierlist: cached.fontWeightTierlist || DEFAULT_SETTINGS.fontWeightTierlist,

    density: cached.density || DEFAULT_SETTINGS.density,
    cornerStyle: cached.cornerStyle || DEFAULT_SETTINGS.cornerStyle || 'rounded',
    kitId: cached.kitId !== undefined ? cached.kitId : DEFAULT_SETTINGS.kitId,

    // Visibilidad de Íconos en Interfaz
    hideAllIcons: cached.hideAllIcons !== undefined ? cached.hideAllIcons : DEFAULT_SETTINGS.hideAllIcons,
    hideIconsH1: cached.hideIconsH1 !== undefined ? cached.hideIconsH1 : DEFAULT_SETTINGS.hideIconsH1,
    hideIconsH2: cached.hideIconsH2 !== undefined ? cached.hideIconsH2 : DEFAULT_SETTINGS.hideIconsH2,
    hideIconsH3: cached.hideIconsH3 !== undefined ? cached.hideIconsH3 : DEFAULT_SETTINGS.hideIconsH3,
    hideIconsLabels: cached.hideIconsLabels !== undefined ? cached.hideIconsLabels : DEFAULT_SETTINGS.hideIconsLabels,

    // Neutralización Cromática / Modo Monocromático de Textos y Encabezados
    disableCustomColors: cached.disableCustomColors !== undefined ? cached.disableCustomColors : DEFAULT_SETTINGS.disableCustomColors,
    disableGlowEffects: cached.disableGlowEffects !== undefined ? cached.disableGlowEffects : (DEFAULT_SETTINGS.disableGlowEffects || false),
    hideAnimatedFrames: cached.hideAnimatedFrames !== undefined ? cached.hideAnimatedFrames : (DEFAULT_SETTINGS.hideAnimatedFrames || false),
    hideKeyboardBadges: cached.hideKeyboardBadges !== undefined ? cached.hideKeyboardBadges : (DEFAULT_SETTINGS.hideKeyboardBadges || false),
    disableSettingsInteractiveGrid: cached.disableSettingsInteractiveGrid !== undefined ? cached.disableSettingsInteractiveGrid : (DEFAULT_SETTINGS.disableSettingsInteractiveGrid || false),
    showLoadingScreen: cached.showLoadingScreen !== undefined ? Boolean(cached.showLoadingScreen) : Boolean(DEFAULT_SETTINGS.showLoadingScreen ?? true),
    loadingScreenUseCharacters: cached.loadingScreenUseCharacters !== undefined ? Boolean(cached.loadingScreenUseCharacters) : Boolean(DEFAULT_SETTINGS.loadingScreenUseCharacters ?? true),
    bannerScrimOpacity: cached.bannerScrimOpacity !== undefined ? Math.max(0, Math.min(100, Number(cached.bannerScrimOpacity))) : (DEFAULT_SETTINGS.bannerScrimOpacity ?? 100),
    hidePowerScalingTierBadge: cached.hidePowerScalingTierBadge !== undefined ? cached.hidePowerScalingTierBadge : (DEFAULT_SETTINGS.hidePowerScalingTierBadge || false),

    // Barra de Completitud en Header
    hideCompletenessBar: cached.hideCompletenessBar !== undefined ? cached.hideCompletenessBar : (DEFAULT_SETTINGS.hideCompletenessBar || false),

    // Botón Abrir Ficha Reciente en Header al estar en Dashboard / Tier List
    hideRecentSheetButton: cached.hideRecentSheetButton !== undefined ? cached.hideRecentSheetButton : (DEFAULT_SETTINGS.hideRecentSheetButton || false),
    hideTabFieldCounters: cached.hideTabFieldCounters !== undefined ? cached.hideTabFieldCounters : (DEFAULT_SETTINGS.hideTabFieldCounters || false),
    hideQuickChips: cached.hideQuickChips !== undefined ? cached.hideQuickChips : (DEFAULT_SETTINGS.hideQuickChips || false),

    // Opciones de Tier List y Memoria de Invitados
    persistGuestCharacters: cached.persistGuestCharacters !== undefined ? cached.persistGuestCharacters : (DEFAULT_SETTINGS.persistGuestCharacters !== undefined ? DEFAULT_SETTINGS.persistGuestCharacters : true),
    hideGuestBadge: cached.hideGuestBadge !== undefined ? cached.hideGuestBadge : (DEFAULT_SETTINGS.hideGuestBadge || false),
    hideTemplateBadge: cached.hideTemplateBadge !== undefined ? cached.hideTemplateBadge : (DEFAULT_SETTINGS.hideTemplateBadge || false),
    tierlistShowFrameTemplate: cached.tierlistShowFrameTemplate !== undefined ? cached.tierlistShowFrameTemplate : (DEFAULT_SETTINGS.tierlistShowFrameTemplate !== undefined ? DEFAULT_SETTINGS.tierlistShowFrameTemplate : true),
    tierlistShowFrameRegistered: cached.tierlistShowFrameRegistered !== undefined ? cached.tierlistShowFrameRegistered : (DEFAULT_SETTINGS.tierlistShowFrameRegistered !== undefined ? DEFAULT_SETTINGS.tierlistShowFrameRegistered : true),
    tierlistShowFrameGuest: cached.tierlistShowFrameGuest !== undefined ? cached.tierlistShowFrameGuest : (DEFAULT_SETTINGS.tierlistShowFrameGuest !== undefined ? DEFAULT_SETTINGS.tierlistShowFrameGuest : true),
    tierlistBorderRadiusTemplate: cached.tierlistBorderRadiusTemplate !== undefined ? cached.tierlistBorderRadiusTemplate : (DEFAULT_SETTINGS.tierlistBorderRadiusTemplate !== undefined ? DEFAULT_SETTINGS.tierlistBorderRadiusTemplate : 12),
    tierlistBorderRadiusRegistered: cached.tierlistBorderRadiusRegistered !== undefined ? cached.tierlistBorderRadiusRegistered : (DEFAULT_SETTINGS.tierlistBorderRadiusRegistered !== undefined ? DEFAULT_SETTINGS.tierlistBorderRadiusRegistered : 12),
    tierlistBorderRadiusGuest: cached.tierlistBorderRadiusGuest !== undefined ? cached.tierlistBorderRadiusGuest : (DEFAULT_SETTINGS.tierlistBorderRadiusGuest !== undefined ? DEFAULT_SETTINGS.tierlistBorderRadiusGuest : 12),
    tierlistBorderRadiusSync: cached.tierlistBorderRadiusSync !== undefined ? cached.tierlistBorderRadiusSync : (DEFAULT_SETTINGS.tierlistBorderRadiusSync || false),
    hideTierCharacterCount: cached.hideTierCharacterCount !== undefined ? cached.hideTierCharacterCount : (DEFAULT_SETTINGS.hideTierCharacterCount || false),
    hideTierlistRowGuides: cached.hideTierlistRowGuides !== undefined ? cached.hideTierlistRowGuides : (DEFAULT_SETTINGS.hideTierlistRowGuides || false),
    enableTierlistToolbox: cached.enableTierlistToolbox !== undefined ? !!cached.enableTierlistToolbox : Boolean(DEFAULT_SETTINGS.enableTierlistToolbox),
    tierlistMemoryExpanded: cached.tierlistMemoryExpanded !== undefined ? cached.tierlistMemoryExpanded : (DEFAULT_SETTINGS.tierlistMemoryExpanded !== undefined ? DEFAULT_SETTINGS.tierlistMemoryExpanded : false),
    faviconEngineExpanded: cached.faviconEngineExpanded !== undefined ? cached.faviconEngineExpanded : (DEFAULT_SETTINGS.faviconEngineExpanded || false),
    dataCenterExpanded: cached.dataCenterExpanded !== undefined ? cached.dataCenterExpanded : (DEFAULT_SETTINGS.dataCenterExpanded !== undefined ? DEFAULT_SETTINGS.dataCenterExpanded : true),
    folderExportExpanded: cached.folderExportExpanded !== undefined ? cached.folderExportExpanded : (DEFAULT_SETTINGS.folderExportExpanded !== undefined ? DEFAULT_SETTINGS.folderExportExpanded : true),
    iconHierarchyExpanded: cached.iconHierarchyExpanded !== undefined ? cached.iconHierarchyExpanded : (DEFAULT_SETTINGS.iconHierarchyExpanded || false),

    // Historial de Fuentes Personalizadas Escritas
    recentCustomFonts: [],

    // Estado de Placeholders
    showPlaceholders: DEFAULT_SETTINGS.showPlaceholders,
    _placeholderObserver: null,

    // Estado de validación y carga de fuentes
    fontStatus: 'idle', // 'idle' | 'loading' | 'success' | 'error'
    fontStatusMessage: '',
    _fontDebounceTimer: null,
    _lastLoadedFontsKey: '',

    // Kits temáticos
    themeKits: THEME_KITS,

    // Sub-pestaña activa en la pantalla de configuraciones ('presets' es el eje visual principal)
    activeSubTab: 'presets', // 'presets' | 'identity' | 'environment' | 'emojis' | 'data' | 'extras' | 'credits'
    visitedSubTabs: ['presets'],
    activeEnvSurface: 'dashboard', // 'dashboard' | 'tierlist' | 'character'
    unlockedAnimatedBgs: ls.get('superficha_secret_animated_bgs') === '1',
    unlockedVideoBg: ls.get('superficha_secret_video_bg') === '1',
    _videoDragAttempts: 0,
    animatedBgPresets: ANIMATED_BG_PRESETS,
    envBgPresets: [
      {
        key: 'nebula',
        name: 'Nebula',
        url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop',
        thumb: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=70&w=360&auto=format&fit=crop',
        fallbackBg: 'radial-gradient(circle at 30% 30%, #3b2d6b, #0d1021)',
        blur: 0,
        scrim: 60,
        zoom: 110,
        posX: 50,
        posY: 50
      },
      {
        key: 'cyberpunk',
        name: 'Cyber',
        url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1920&auto=format&fit=crop',
        thumb: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=70&w=360&auto=format&fit=crop',
        fallbackBg: 'linear-gradient(135deg, #1b1138, #0d3b4c)',
        blur: 2,
        scrim: 65,
        zoom: 105,
        posX: 50,
        posY: 40
      },
      {
        key: 'blueprint',
        name: 'Blueprint',
        url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=1920&auto=format&fit=crop',
        thumb: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=70&w=360&auto=format&fit=crop',
        fallbackBg: 'linear-gradient(135deg, #0b2239, #10375c)',
        blur: 0,
        scrim: 70,
        zoom: 100,
        posX: 50,
        posY: 50
      },
      {
        key: 'voidDark',
        name: 'Void',
        url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1920&auto=format&fit=crop',
        thumb: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=70&w=360&auto=format&fit=crop',
        fallbackBg: 'radial-gradient(circle at 60% 40%, #1c2433, #07090e)',
        blur: 3,
        scrim: 75,
        zoom: 115,
        posX: 50,
        posY: 50
      }
    ],

    isSubTabVisited(subTab) {
      if (!Array.isArray(this.visitedSubTabs)) this.visitedSubTabs = ['presets'];
      if (subTab === this.activeSubTab && !this.visitedSubTabs.includes(subTab)) {
        this.visitedSubTabs.push(subTab);
      }
      return this.visitedSubTabs.includes(subTab);
    },
    fontLoadVersion: 0,

    // Estado de Fondo del Panel Principal (Dashboard)
    dashboardBgMode: 'pattern', // 'pattern' | 'custom' | 'dynamic'
    dashboardBgUrl: '',
    dashboardBgBlur: 0,
    dashboardBgOpacity: 60,
    dashboardBgZoom: 100, // 50 a 250 (%)
    dashboardBgPosX: 50,  // 0 a 100 (%)
    dashboardBgPosY: 50,  // 0 a 100 (%)

    // Estado de Fondo del Creador de Tier List
    tierlistBgMode: 'pattern', // 'pattern' | 'custom'
    tierlistBgUrl: '',
    tierlistBgBlur: 0,
    tierlistBgOpacity: 60,
    tierlistBgZoom: 100, // 50 a 250 (%)
    tierlistBgPosX: 50,  // 0 a 100 (%)
    tierlistBgPosY: 50,  // 0 a 100 (%)

    // ── Submódulos Desacoplados ─────────────────────────────────
    ...createFaviconEngineMethods(),
    ...createThemeDesignerMethods(),
    ...createStorageHealthMethods(),

    // ── EASTER EGGS / SECRETOS DE CONSOLA ──────────────────────────
    steamEasterEggUnlocked: false,
    customFontsEasterEggUnlocked: false,
    showCustomFontsModal: false,
    customFontsSearchQuery: '',
    customFontsFilter: 'all',
    customFontsPreviewText: '',
    customFontsPreviewSize: 20,
    customLocalFonts: [],
    customFontsUploading: false,
    customFontsDragActive: false,
    customFontsError: '',

    isCustomLocalFontUsedInSlot(fontName, slot) {
      const target = String(fontName || '').trim().toLowerCase();
      if (!target) return false;
      const eq = (val) => String(val || '').trim().toLowerCase() === target;
      if (slot === 'display') return eq(this.fontDisplay);
      if (slot === 'hud') return eq(this.fontHud);
      if (slot === 'input') return eq(this.fontInput);
      if (slot === 'tierlist') return eq(this.fontTierlist);
      if (slot === 'all') {
        return eq(this.fontDisplay) && eq(this.fontHud) && eq(this.fontInput) && eq(this.fontTierlist);
      }
      return false;
    },

    isCustomLocalFontUsed(fontName) {
      const target = String(fontName || '').trim().toLowerCase();
      if (!target) return false;
      const eq = (val) => String(val || '').trim().toLowerCase() === target;
      return eq(this.fontDisplay) || eq(this.fontHud) || eq(this.fontInput) || eq(this.fontTierlist);
    },

    isLocalFontAssignedToSlot(slot) {
      const val = slot === 'display' ? this.fontDisplay
        : slot === 'hud' ? this.fontHud
        : slot === 'input' ? this.fontInput
        : slot === 'tierlist' ? this.fontTierlist : '';
      const norm = String(val || '').trim().toLowerCase();
      if (!norm) return false;
      return (this.customLocalFonts || []).some((f) => String(f?.name || '').trim().toLowerCase() === norm);
    },

    isAnyCustomLocalFontActive() {
      return (this.customLocalFonts || []).some((f) => this.isCustomLocalFontUsed(f?.name));
    },

    get customLocalFontsActiveCount() {
      const list = Array.isArray(this.customLocalFonts) ? this.customLocalFonts : [];
      return list.filter((f) => this.isCustomLocalFontUsed(f?.name)).length;
    },

    get customLocalFontsFavoriteCount() {
      const list = Array.isArray(this.customLocalFonts) ? this.customLocalFonts : [];
      return list.filter((f) => Boolean(f?.favorite)).length;
    },

    get filteredCustomLocalFonts() {
      const list = Array.isArray(this.customLocalFonts) ? this.customLocalFonts : [];
      const q = String(this.customFontsSearchQuery || '').trim().toLowerCase();
      const filterMode = this.customFontsFilter || 'all';
      const filtered = list.filter((f) => {
        if (filterMode === 'active' && !this.isCustomLocalFontUsed(f?.name)) return false;
        if (filterMode === 'favorites' && !f?.favorite) return false;
        if (!q) return true;
        return String(f?.name || '').toLowerCase().includes(q)
          || String(f?.fileName || '').toLowerCase().includes(q)
          || String(f?.ext || '').toLowerCase().includes(q);
      });
      return [...filtered].sort((a, b) => Number(Boolean(b?.favorite)) - Number(Boolean(a?.favorite)));
    },

    openCustomFontsModal() {
      this.customFontsError = '';
      this.customFontsSearchQuery = '';
      this.customFontsFilter = 'all';
      this.showCustomFontsModal = true;
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },

    closeCustomFontsModal() {
      this.showCustomFontsModal = false;
      this.customFontsDragActive = false;
    },

    unlockSteamEasterEgg() {
      this.steamEasterEggUnlocked = true;
      ls.set('sys_easteregg_steam', 'true');
      const appStore = window.Alpine?.store('app');
      if (appStore) {
        appStore.tabsVersion = (appStore.tabsVersion || 0) + 1;
        appStore.toast?.('Sección de Steam desbloqueada en Añadir pestaña.', 'success', 5000);
      }
    },

    unlockCustomFontsEasterEgg() {
      this.customFontsEasterEggUnlocked = true;
      ls.set('sys_easteregg_fonts', 'true');
      const appStore = window.Alpine?.store('app');
      if (appStore) {
        appStore.toast?.('¡Fuentes locales desbloqueadas en Temas y Kits!', 'success', 5000);
      }
      this.loadCustomLocalFonts();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },

    async loadCustomLocalFonts() {
      try {
        const loaded = await loadCustomFontsFromDb();
        this.customLocalFonts = loaded;
        setRegisteredLocalFonts(loaded.map((f) => f.name));
        syncCustomFontsStyleTag(loaded);
        this.fontLoadVersion = (this.fontLoadVersion || 0) + 1;
        this._lastLoadedFontsKey = '';
        this.applySettings();
      } catch (e) {
        console.warn('[settings] No se pudieron cargar las fuentes locales:', e);
      }
    },

    formatCustomFontSize(bytes) {
      return formatFontFileSize(bytes);
    },

    async uploadCustomFontFiles(inputOrEvent) {
      const filesRaw = inputOrEvent?.dataTransfer?.files
        || inputOrEvent?.target?.files
        || inputOrEvent;
      const files = Array.from(filesRaw || []).filter(Boolean);
      if (inputOrEvent?.target && typeof inputOrEvent.target.value === 'string') {
        inputOrEvent.target.value = '';
      }
      if (files.length === 0) return [];

      this.customFontsUploading = true;
      this.customFontsError = '';
      const added = [];
      const errors = [];

      try {
        const current = Array.isArray(this.customLocalFonts) ? [...this.customLocalFonts] : [];
        const existingNames = current.map((f) => f.name);

        for (const file of files) {
          const { spec, suggestedName } = parseCustomFontFileMetadata(file.name);
          if (!spec) {
            errors.push(`«${file.name}»: formato no compatible (usa .woff2, .woff, .ttf, .otf, .svg o .eot).`);
            continue;
          }
          if (file.size > MAX_FONT_FILE_BYTES) {
            errors.push(`«${file.name}»: supera el límite de ${formatFontFileSize(MAX_FONT_FILE_BYTES)}.`);
            continue;
          }

          try {
            const dataUrl = await readFontFileAsDataUrl(file, spec.mimeType);
            const uniqueName = sanitizeCustomFontFamilyName(suggestedName, existingNames);
            existingNames.push(uniqueName);

            const fontRec = {
              id: `cfont_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              name: uniqueName,
              fileName: file.name,
              ext: spec.ext,
              cssFormat: spec.cssFormat,
              mimeType: spec.mimeType,
              dataUrl,
              sizeBytes: file.size || 0,
              createdAt: Date.now(),
            };
            current.unshift(fontRec);
            added.push(fontRec);
          } catch (readErr) {
            errors.push(`«${file.name}»: ${readErr?.message || 'no se pudo leer.'}`);
          }
        }

        if (added.length > 0) {
          this.customLocalFonts = current;
          setRegisteredLocalFonts(current.map((f) => f.name));
          syncCustomFontsStyleTag(current);
          await saveCustomFontsToDb(current);
          this.fontLoadVersion = (this.fontLoadVersion || 0) + 1;
          this._lastLoadedFontsKey = '';
          this.applySettings();

          const msg = added.length === 1
            ? `Fuente «${added[0].name}» subida y lista para usar.`
            : `${added.length} fuentes locales subidas y listas para usar.`;
          window.Alpine?.store('app')?.toast?.(msg, 'success');
        }

        if (errors.length > 0) {
          this.customFontsError = errors[0];
          if (added.length === 0) {
            window.Alpine?.store('app')?.toast?.(errors[0], 'warning');
          }
        }

        setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
        return added;
      } finally {
        this.customFontsUploading = false;
        this.customFontsDragActive = false;
      }
    },

    async renameCustomLocalFont(fontId, nextRawName) {
      const idx = (this.customLocalFonts || []).findIndex((f) => f.id === fontId);
      if (idx === -1) return false;
      const oldFont = this.customLocalFonts[idx];
      const otherNames = this.customLocalFonts.filter((f) => f.id !== fontId).map((f) => f.name);
      const nextName = sanitizeCustomFontFamilyName(nextRawName, otherNames);
      if (!nextName || nextName === oldFont.name) return false;

      const oldName = oldFont.name;
      const updated = this.customLocalFonts.map((f) => (f.id === fontId ? { ...f, name: nextName } : f));
      this.customLocalFonts = updated;

      // Actualizar referencias activas si la fuente renombrada estaba en uso
      const matchOld = (val) => String(val || '').trim().toLowerCase() === oldName.toLowerCase();
      if (matchOld(this.fontDisplay)) this.fontDisplay = nextName;
      if (matchOld(this.fontHud)) this.fontHud = nextName;
      if (matchOld(this.fontInput)) this.fontInput = nextName;
      if (matchOld(this.fontTierlist)) this.fontTierlist = nextName;
      if (this.designerForm) {
        if (matchOld(this.designerForm.fontDisplay)) this.designerForm.fontDisplay = nextName;
        if (matchOld(this.designerForm.fontHud)) this.designerForm.fontHud = nextName;
        if (matchOld(this.designerForm.fontInput)) this.designerForm.fontInput = nextName;
        if (matchOld(this.designerForm.fontTierlist)) this.designerForm.fontTierlist = nextName;
      }

      setRegisteredLocalFonts(updated.map((f) => f.name));
      syncCustomFontsStyleTag(updated);
      await saveCustomFontsToDb(updated);
      this.fontLoadVersion = (this.fontLoadVersion || 0) + 1;
      this._lastLoadedFontsKey = '';
      this.applySettings();
      this.saveGlobalSettingsDebounced();
      return true;
    },

    async deleteCustomLocalFont(fontId) {
      const target = (this.customLocalFonts || []).find((f) => f.id === fontId);
      if (!target) return false;
      const nextList = this.customLocalFonts.filter((f) => f.id !== fontId);
      this.customLocalFonts = nextList;

      const matchDel = (val) => String(val || '').trim().toLowerCase() === target.name.toLowerCase();
      if (matchDel(this.fontDisplay)) this.fontDisplay = DEFAULT_SETTINGS.fontDisplay;
      if (matchDel(this.fontHud)) this.fontHud = DEFAULT_SETTINGS.fontHud;
      if (matchDel(this.fontInput)) this.fontInput = DEFAULT_SETTINGS.fontInput;
      if (matchDel(this.fontTierlist)) this.fontTierlist = DEFAULT_SETTINGS.fontTierlist;

      setRegisteredLocalFonts(nextList.map((f) => f.name));
      syncCustomFontsStyleTag(nextList);
      await saveCustomFontsToDb(nextList);
      this.fontLoadVersion = (this.fontLoadVersion || 0) + 1;
      this._lastLoadedFontsKey = '';
      this.applySettings();
      this.saveGlobalSettingsDebounced();
      window.Alpine?.store('app')?.toast?.(`Fuente «${target.name}» eliminada.`, 'info');
      return true;
    },

    applyCustomLocalFont(fontName, target = 'all') {
      const clean = normalizeFontFamilyName(fontName);
      if (!clean) return;
      if (target === 'display') {
        this.fontDisplay = clean;
      } else if (target === 'hud') {
        this.fontHud = clean;
      } else if (target === 'input') {
        this.fontInput = clean;
      } else if (target === 'tierlist') {
        this.fontTierlist = clean;
      } else {
        this.fontDisplay = clean;
        this.fontHud = clean;
        this.fontInput = clean;
        this.fontTierlist = clean;
      }
      this._lastLoadedFontsKey = '';
      this.applySettings();
      this.saveGlobalSettingsDebounced();
      const targetLabels = {
        display: 'Títulos',
        hud: 'HUD / Botones',
        input: 'Campos',
        tierlist: 'Tier List',
        all: 'toda la interfaz',
      };
      window.Alpine?.store('app')?.toast?.(
        `Fuente «${clean}» aplicada a ${targetLabels[target] || 'toda la interfaz'}.`,
        'success',
      );
    },

    async toggleCustomLocalFontFavorite(fontId) {
      const idx = (this.customLocalFonts || []).findIndex((f) => f.id === fontId);
      if (idx === -1) return false;
      const updated = this.customLocalFonts.map((f) => (f.id === fontId ? { ...f, favorite: !f.favorite } : f));
      this.customLocalFonts = updated;
      await saveCustomFontsToDb(updated);
      return Boolean(updated[idx].favorite);
    },

    resetCustomLocalFontSlot(target = 'all') {
      if (target === 'display') {
        this.fontDisplay = DEFAULT_SETTINGS.fontDisplay;
      } else if (target === 'hud') {
        this.fontHud = DEFAULT_SETTINGS.fontHud;
      } else if (target === 'input') {
        this.fontInput = DEFAULT_SETTINGS.fontInput;
      } else if (target === 'tierlist') {
        this.fontTierlist = DEFAULT_SETTINGS.fontTierlist;
      } else {
        if (this.isLocalFontAssignedToSlot('display')) this.fontDisplay = DEFAULT_SETTINGS.fontDisplay;
        if (this.isLocalFontAssignedToSlot('hud')) this.fontHud = DEFAULT_SETTINGS.fontHud;
        if (this.isLocalFontAssignedToSlot('input')) this.fontInput = DEFAULT_SETTINGS.fontInput;
        if (this.isLocalFontAssignedToSlot('tierlist')) this.fontTierlist = DEFAULT_SETTINGS.fontTierlist;
      }
      this._lastLoadedFontsKey = '';
      this.applySettings();
      this.saveGlobalSettingsDebounced();
      const slotLabels = {
        display: 'Títulos',
        hud: 'HUD',
        input: 'Campos',
        tierlist: 'Tier List',
        all: 'todas las tipografías locales',
      };
      window.Alpine?.store('app')?.toast?.(
        `Restablecido: ${slotLabels[target] || 'tipografías locales'}.`,
        'info',
      );
    },

    toggleCustomLocalFont(fontName, target = 'all') {
      const clean = normalizeFontFamilyName(fontName);
      if (!clean) return;
      if (this.isCustomLocalFontUsedInSlot(clean, target)) {
        this.resetCustomLocalFontSlot(target);
      } else {
        this.applyCustomLocalFont(clean, target);
      }
    },

    init() {
      setRegisteredLocalFonts(readCachedCustomFontNamesFromLs());
      this.loadGlobalSettings();
      this.loadCustomThemeKits();
      this.loadDashboardBgSettings();
      this.loadDashboardHeaderMedia();
      this.loadTierlistBgSettings();
      this.loadRecentCustomFonts();
      this.initFaviconEngine();
      this.steamEasterEggUnlocked = ls.get('sys_easteregg_steam') === 'true';
      this.customFontsEasterEggUnlocked = ls.get('sys_easteregg_fonts') === 'true';
      this.loadCustomLocalFonts();
      this.refreshStorageTelemetry();

      const savedPlaceholders = ls.getJSON('superficha_show_placeholders');
      if (savedPlaceholders !== null) {
        this.showPlaceholders = savedPlaceholders;
      }

      let _isInitialEffectRun = true;
      Alpine.effect(() => {
        const _color = this.accentColor;
        const _secColor = this.secondaryColor;
        const _tertColor = this.tertiaryColor;
        const _glowColor = this.glowColor;
        const _glowMode = this.glowMode;
        const _surfColor = this.surfaceColor;
        const _bordColor = this.borderColor;
        const _bordWidth = this.borderWidth;
        const _fDisp = this.fontDisplay;
        const _fInput = this.fontInput;
        const _fHud = this.fontHud;
        const _fTier = this.fontTierlist;
        const _fwDisp = this.fontWeightDisplay;
        const _fwInput = this.fontWeightInput;
        const _fwHud = this.fontWeightHud;
        const _fwTier = this.fontWeightTierlist;
        const _density = this.density;
        const _cornerStyle = this.cornerStyle;
        const _disableGlow = this.disableGlowEffects;
        const _disableCustomColors = this.disableCustomColors;
        const _hideAllIcons = this.hideAllIcons;
        const _hideIconsH1 = this.hideIconsH1;
        const _hideIconsH2 = this.hideIconsH2;
        const _hideIconsH3 = this.hideIconsH3;
        const _hideIconsLabels = this.hideIconsLabels;
        const _hideAnimatedFrames = this.hideAnimatedFrames;
        const _hideKeyboardBadges = this.hideKeyboardBadges;
        const _hideQuickChips = this.hideQuickChips;

        this.applySettings();
        if (!_isInitialEffectRun) {
          this.saveGlobalSettingsDebounced();
        }
      });
      _isInitialEffectRun = false;

      this.applySettings();
      this.applyPlaceholderSettings();
    },

    // ── Gestión del Historial de Fuentes Personalizadas ──────────
    recordCustomFont(fontName) {
      if (!fontName || typeof fontName !== 'string') return;
      const clean = fontName.trim();
      if (!clean || clean.length < 2) return;
      const standardPresets = [
        'barlow condensed', 'orbitron', 'teko', 'bebas neue', 'cinzel',
        'inter tight', 'inter', 'roboto', 'open sans', 'eb garamond',
        'jetbrains mono', 'fira code', 'share tech mono', 'source code pro',
        'chakra petch', 'rajdhani', 'titillium web', 'exo 2',
        'sans-serif', 'monospace', 'serif', 'system-ui'
      ];
      if (standardPresets.includes(clean.toLowerCase())) return;

      let recents = (this.recentCustomFonts || []).filter(f => f.toLowerCase() !== clean.toLowerCase());
      recents.unshift(clean);
      if (recents.length > 6) recents = recents.slice(0, 6);
      this.recentCustomFonts = recents;
      this.saveRecentCustomFonts();
    },

    removeRecentCustomFont(fontName) {
      this.recentCustomFonts = (this.recentCustomFonts || []).filter(f => f.toLowerCase() !== (fontName || '').toLowerCase());
      this.saveRecentCustomFonts();
      Alpine.store('app').toast(`Fuente "${fontName}" eliminada del historial.`, 'info');
    },

    clearRecentCustomFonts() {
      this.recentCustomFonts = [];
      this.saveRecentCustomFonts();
      Alpine.store('app').toast('Historial de fuentes personalizadas vaciado.', 'info');
    },

    saveRecentCustomFonts() {
      ls.setJSON('superficha_recent_custom_fonts', this.recentCustomFonts);
    },

    loadRecentCustomFonts() {
      const parsed = ls.getJSON('superficha_recent_custom_fonts');
      if (Array.isArray(parsed)) {
        this.recentCustomFonts = parsed.filter(Boolean);
      }
    },

    // ── Getters de Tematización y WCAG ───────────────────────────
    get contrastInfo() {
      return checkHudContrast(this.accentColor);
    },

    get rgbChannels() {
      const rgb = this.hexToRgb(this.accentColor || DEFAULT_SETTINGS.accentColor);
      return rgb ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : '0, 240, 255';
    },

    get secondaryRgbChannels() {
      const rgb = this.hexToRgb(this.secondaryColor || DEFAULT_SETTINGS.secondaryColor);
      return rgb ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : '255, 0, 119';
    },

    get tertiaryRgbChannels() {
      const rgb = this.hexToRgb(this.tertiaryColor || DEFAULT_SETTINGS.tertiaryColor);
      return rgb ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : '212, 175, 55';
    },

    get surfaceRgbChannels() {
      const rgb = this.hexToRgb(this.surfaceColor || DEFAULT_SETTINGS.surfaceColor);
      return rgb ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : '10, 13, 20';
    },

    get borderRgbChannels() {
      const rgb = this.hexToRgb(this.borderColor || DEFAULT_SETTINGS.borderColor);
      return rgb ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : '34, 42, 54';
    },

    get activeGlowColor() {
      if (this.disableGlowEffects) {
        return '#00000000';
      }
      if (this.glowMode === 'custom' && this.glowColor) {
        return this.glowColor;
      }
      return this.accentColor || DEFAULT_SETTINGS.accentColor;
    },

    get isLightSurface() {
      const surface = this.surfaceColor || DEFAULT_SETTINGS.surfaceColor;
      const rgb = this.hexToRgb(surface);
      if (!rgb) return false;
      return getRelativeLuminance(rgb) > 0.42; // Detecta blanco puro (#FFF) y tonalidades claras como #BBB7AD (lum ~0.47)
    },

    get scopedThemeStyle() {
      const { vars } = buildThemeTokens(this);
      return Object.entries(vars).map(([key, val]) => `${key}:${val};`).join('');
    },

    get filteredThemeKits() {
      let kits = [];
      if (this.kitCategoryFilter === 'system') {
        kits = [...(this.themeKits || [])];
      } else if (this.kitCategoryFilter === 'custom') {
        kits = [...(this.customThemeKits || [])];
      } else {
        kits = [...(this.themeKits || []), ...(this.customThemeKits || [])];
      }

      if (!this.kitSearchQuery?.trim()) {
        return kits;
      }

      const q = this.kitSearchQuery.toLowerCase().trim();
      return kits.filter(k => {
        const name = (k.name || '').toLowerCase();
        const fontDisp = (k.fontDisplay || '').toLowerCase();
        const fontInput = (k.fontInput || '').toLowerCase();
        const fontHud = (k.fontHud || '').toLowerCase();
        const fontTier = (k.fontTierlist || '').toLowerCase();
        return name.includes(q) || fontDisp.includes(q) || fontInput.includes(q) || fontHud.includes(q) || fontTier.includes(q);
      });
    },

    // ── Carga y Persistencia Global ──────────────────────────────
    _applySettingsObject(saved) {
      if (!saved || typeof saved !== 'object') return;
      if (saved.accentColor) this.accentColor = saved.accentColor;
      if (saved.secondaryColor) this.secondaryColor = saved.secondaryColor;
      if (saved.tertiaryColor) this.tertiaryColor = saved.tertiaryColor;
      if (saved.glowColor) this.glowColor = saved.glowColor;
      if (saved.glowMode) this.glowMode = saved.glowMode;
      if (saved.surfaceColor) this.surfaceColor = saved.surfaceColor;
      if (saved.borderColor) this.borderColor = saved.borderColor;
      if (saved.borderWidth) this.borderWidth = parseInt(saved.borderWidth, 10) || 1;

      if (saved.fontDisplay) this.fontDisplay = saved.fontDisplay;
      if (saved.fontInput) this.fontInput = saved.fontInput;
      if (saved.fontHud) this.fontHud = saved.fontHud;
      if (saved.fontTierlist) this.fontTierlist = saved.fontTierlist;

      if (saved.fontWeightDisplay) this.fontWeightDisplay = saved.fontWeightDisplay;
      if (saved.fontWeightInput) this.fontWeightInput = saved.fontWeightInput;
      if (saved.fontWeightHud) this.fontWeightHud = saved.fontWeightHud;
      if (saved.fontWeightTierlist) this.fontWeightTierlist = saved.fontWeightTierlist;

      if (saved.density) this.density = saved.density;
      if (saved.wikiTitle !== undefined) this.wikiTitle = typeof saved.wikiTitle === 'string' ? saved.wikiTitle : '';
      if (saved.wikiSubtitle !== undefined) this.wikiSubtitle = typeof saved.wikiSubtitle === 'string' ? saved.wikiSubtitle : '';
      if (saved.wikiHideEmblem !== undefined) this.wikiHideEmblem = Boolean(saved.wikiHideEmblem);
      if (saved.wikiHideTitle !== undefined) this.wikiHideTitle = Boolean(saved.wikiHideTitle);
      if (['left', 'center', 'right'].includes(saved.wikiHeroAlignX)) this.wikiHeroAlignX = saved.wikiHeroAlignX;
      if (['top', 'center', 'bottom'].includes(saved.wikiHeroAlignY)) this.wikiHeroAlignY = saved.wikiHeroAlignY;
      if (saved.wikiHeroStack !== undefined) this.wikiHeroStack = Boolean(saved.wikiHeroStack);
      if (saved.wikiHeroOffsetX !== undefined && Number.isFinite(Number(saved.wikiHeroOffsetX))) {
        this.wikiHeroOffsetX = Math.max(-600, Math.min(600, Math.round(Number(saved.wikiHeroOffsetX))));
      }
      if (saved.wikiHeroOffsetY !== undefined && Number.isFinite(Number(saved.wikiHeroOffsetY))) {
        this.wikiHeroOffsetY = Math.max(-240, Math.min(240, Math.round(Number(saved.wikiHeroOffsetY))));
      }
      if (saved.wikiHeroHeight !== undefined && Number.isFinite(Number(saved.wikiHeroHeight))) {
        this.wikiHeroHeight = Math.max(104, Math.min(360, Math.round(Number(saved.wikiHeroHeight))));
      }
      if (saved.wikiEmblemSize !== undefined && Number.isFinite(Number(saved.wikiEmblemSize))) {
        this.wikiEmblemSize = Math.max(28, Math.min(180, Math.round(Number(saved.wikiEmblemSize))));
      }
      if (saved.wikiTitleScale !== undefined && Number.isFinite(Number(saved.wikiTitleScale))) {
        this.wikiTitleScale = Math.max(70, Math.min(180, Math.round(Number(saved.wikiTitleScale))));
      }
      if (saved.wikiShowLiveQuote !== undefined) this.wikiShowLiveQuote = Boolean(saved.wikiShowLiveQuote);
      if (saved.wikiHeaderCollapsed !== undefined) this.wikiHeaderCollapsed = Boolean(saved.wikiHeaderCollapsed);
      if (saved.wikiCoverPosY !== undefined && Number.isFinite(Number(saved.wikiCoverPosY))) {
        this.wikiCoverPosY = Math.max(0, Math.min(100, Math.round(Number(saved.wikiCoverPosY))));
      }
      if (saved.wikiCoverOpacity !== undefined && Number.isFinite(Number(saved.wikiCoverOpacity))) {
        this.wikiCoverOpacity = Math.max(20, Math.min(100, Math.round(Number(saved.wikiCoverOpacity))));
      }
      if (saved.wikiShowAccentBar !== undefined) this.wikiShowAccentBar = Boolean(saved.wikiShowAccentBar);
      if (saved.cornerStyle !== undefined) this.cornerStyle = saved.cornerStyle;
      if (saved.kitId !== undefined) this.kitId = saved.kitId;

      if (saved.hideAllIcons !== undefined) this.hideAllIcons = saved.hideAllIcons;
      if (saved.hideIconsH1 !== undefined) this.hideIconsH1 = saved.hideIconsH1;
      if (saved.hideIconsH2 !== undefined) this.hideIconsH2 = saved.hideIconsH2;
      if (saved.hideIconsH3 !== undefined) this.hideIconsH3 = saved.hideIconsH3;
      if (saved.hideIconsLabels !== undefined) this.hideIconsLabels = saved.hideIconsLabels;
      if (saved.hideCompletenessBar !== undefined) this.hideCompletenessBar = saved.hideCompletenessBar;
      if (saved.hideRecentSheetButton !== undefined) this.hideRecentSheetButton = saved.hideRecentSheetButton;
      if (saved.hideTabFieldCounters !== undefined) this.hideTabFieldCounters = saved.hideTabFieldCounters;
      if (saved.hideQuickChips !== undefined) this.hideQuickChips = saved.hideQuickChips;
      if (saved.disableCustomColors !== undefined) this.disableCustomColors = saved.disableCustomColors;
      if (saved.disableGlowEffects !== undefined) this.disableGlowEffects = saved.disableGlowEffects;
      if (saved.hideAnimatedFrames !== undefined) this.hideAnimatedFrames = saved.hideAnimatedFrames;
      if (saved.hideKeyboardBadges !== undefined) this.hideKeyboardBadges = saved.hideKeyboardBadges;
      if (saved.disableSettingsInteractiveGrid !== undefined) this.disableSettingsInteractiveGrid = saved.disableSettingsInteractiveGrid;
      if (saved.showLoadingScreen !== undefined) this.showLoadingScreen = Boolean(saved.showLoadingScreen);
      if (saved.loadingScreenUseCharacters !== undefined) this.loadingScreenUseCharacters = Boolean(saved.loadingScreenUseCharacters);
      if (saved.bannerScrimOpacity !== undefined && Number.isFinite(Number(saved.bannerScrimOpacity))) {
        this.bannerScrimOpacity = Math.max(0, Math.min(100, Math.round(Number(saved.bannerScrimOpacity))));
      }
      if (saved.hidePowerScalingTierBadge !== undefined) this.hidePowerScalingTierBadge = saved.hidePowerScalingTierBadge;
      if (saved.persistGuestCharacters !== undefined) this.persistGuestCharacters = saved.persistGuestCharacters;
      if (saved.hideGuestBadge !== undefined) this.hideGuestBadge = saved.hideGuestBadge;
      if (saved.hideTemplateBadge !== undefined) this.hideTemplateBadge = saved.hideTemplateBadge;
      if (saved.tierlistShowFrameTemplate !== undefined) this.tierlistShowFrameTemplate = saved.tierlistShowFrameTemplate;
      if (saved.tierlistShowFrameRegistered !== undefined) this.tierlistShowFrameRegistered = saved.tierlistShowFrameRegistered;
      if (saved.tierlistShowFrameGuest !== undefined) this.tierlistShowFrameGuest = saved.tierlistShowFrameGuest;
      if (saved.tierlistBorderRadiusTemplate !== undefined) this.tierlistBorderRadiusTemplate = saved.tierlistBorderRadiusTemplate;
      if (saved.tierlistBorderRadiusRegistered !== undefined) this.tierlistBorderRadiusRegistered = saved.tierlistBorderRadiusRegistered;
      if (saved.tierlistBorderRadiusGuest !== undefined) this.tierlistBorderRadiusGuest = saved.tierlistBorderRadiusGuest;
      if (saved.tierlistBorderRadiusSync !== undefined) this.tierlistBorderRadiusSync = saved.tierlistBorderRadiusSync;
      if (saved.hideTierCharacterCount !== undefined) this.hideTierCharacterCount = saved.hideTierCharacterCount;
      if (saved.hideTierlistRowGuides !== undefined) this.hideTierlistRowGuides = !!saved.hideTierlistRowGuides;
      if (saved.enableTierlistToolbox !== undefined) this.enableTierlistToolbox = !!saved.enableTierlistToolbox;
      if (saved.tierlistMemoryExpanded !== undefined) this.tierlistMemoryExpanded = saved.tierlistMemoryExpanded;
      if (saved.faviconEngineExpanded !== undefined) this.faviconEngineExpanded = saved.faviconEngineExpanded;
      if (saved.dataCenterExpanded !== undefined) this.dataCenterExpanded = saved.dataCenterExpanded;
      if (saved.folderExportExpanded !== undefined) this.folderExportExpanded = saved.folderExportExpanded;
      if (saved.iconHierarchyExpanded !== undefined) this.iconHierarchyExpanded = saved.iconHierarchyExpanded;
      if (saved.showPlaceholders !== undefined) this.showPlaceholders = !!saved.showPlaceholders;
    },

    async loadGlobalSettings() {
      try {
        if (_pendingSoberDbReset) {
          _pendingSoberDbReset = false;
          try { await db.meta.delete('global_settings'); } catch { }
          this.showPlaceholders = DEFAULT_SETTINGS.showPlaceholders;
          this.applyPlaceholderSettings();
        }

        const savedLs = ls.getJSON('superficha_global_settings') || {};
        this._applySettingsObject(savedLs);

        try {
          const metaSaved = await db.meta.get('global_settings');
          if (metaSaved?.value && typeof metaSaved.value === 'object') {
            const merged = Object.assign({}, metaSaved.value, savedLs);
            this._applySettingsObject(merged);
            const serializedMerged = JSON.parse(JSON.stringify(merged));
            await db.meta.put({ key: 'global_settings', value: serializedMerged });
          } else if (Object.keys(savedLs).length > 0) {
            const serializedSavedLs = JSON.parse(JSON.stringify(savedLs));
            await db.meta.put({ key: 'global_settings', value: serializedSavedLs });
          }
        } catch { }
        this.applySettings();
      } catch (e) {
        console.warn('[settings] Error al cargar configuraciones globales:', e);
      }
    },

    _saveTimer: null,
    saveGlobalSettingsDebounced() {
      if (this._saveTimer) clearTimeout(this._saveTimer);
      this._saveTimer = setTimeout(() => {
        this.saveGlobalSettings();
      }, 300);
    },

    async saveGlobalSettings() {
      try {
        const toSave = {
          wikiTitle: typeof this.wikiTitle === 'string' ? this.wikiTitle : '',
          wikiSubtitle: typeof this.wikiSubtitle === 'string' ? this.wikiSubtitle : '',
          wikiHideEmblem: Boolean(this.wikiHideEmblem),
          wikiHideTitle: Boolean(this.wikiHideTitle),
          wikiHeroAlignX: ['left', 'center', 'right'].includes(this.wikiHeroAlignX) ? this.wikiHeroAlignX : 'left',
          wikiHeroAlignY: ['top', 'center', 'bottom'].includes(this.wikiHeroAlignY) ? this.wikiHeroAlignY : 'bottom',
          wikiHeroStack: Boolean(this.wikiHeroStack),
          wikiHeroOffsetX: Number.isFinite(Number(this.wikiHeroOffsetX)) ? Number(this.wikiHeroOffsetX) : 0,
          wikiHeroOffsetY: Number.isFinite(Number(this.wikiHeroOffsetY)) ? Number(this.wikiHeroOffsetY) : 0,
          wikiHeroHeight: Number.isFinite(Number(this.wikiHeroHeight)) ? Number(this.wikiHeroHeight) : 136,
          wikiEmblemSize: Number.isFinite(Number(this.wikiEmblemSize)) ? Number(this.wikiEmblemSize) : 44,
          wikiTitleScale: Number.isFinite(Number(this.wikiTitleScale)) ? Number(this.wikiTitleScale) : 100,
          wikiShowLiveQuote: Boolean(this.wikiShowLiveQuote),
          wikiHeaderCollapsed: Boolean(this.wikiHeaderCollapsed),
          wikiCoverPosY: Number.isFinite(Number(this.wikiCoverPosY)) ? Number(this.wikiCoverPosY) : 50,
          wikiCoverOpacity: Number.isFinite(Number(this.wikiCoverOpacity)) ? Number(this.wikiCoverOpacity) : 65,
          wikiShowAccentBar: Boolean(this.wikiShowAccentBar),
          accentColor: this.accentColor,
          secondaryColor: this.secondaryColor,
          tertiaryColor: this.tertiaryColor,
          glowColor: this.glowColor,
          glowMode: this.glowMode,
          surfaceColor: this.surfaceColor,
          borderColor: this.borderColor,
          borderWidth: this.borderWidth,
          fontDisplay: this.fontDisplay,
          fontInput: this.fontInput,
          fontHud: this.fontHud,
          fontTierlist: this.fontTierlist,
          fontWeightDisplay: this.fontWeightDisplay,
          fontWeightInput: this.fontWeightInput,
          fontWeightHud: this.fontWeightHud,
          fontWeightTierlist: this.fontWeightTierlist,
          density: this.density,
          cornerStyle: this.cornerStyle,
          kitId: this.kitId,
          hideAllIcons: this.hideAllIcons,
          hideIconsH1: this.hideIconsH1,
          hideIconsH2: this.hideIconsH2,
          hideIconsH3: this.hideIconsH3,
          hideIconsLabels: this.hideIconsLabels,
          hideCompletenessBar: this.hideCompletenessBar,
          hideRecentSheetButton: this.hideRecentSheetButton,
          hideTabFieldCounters: this.hideTabFieldCounters,
          hideQuickChips: this.hideQuickChips,
          disableCustomColors: this.disableCustomColors,
          disableGlowEffects: this.disableGlowEffects,
          hideAnimatedFrames: this.hideAnimatedFrames,
          hideKeyboardBadges: this.hideKeyboardBadges,
          disableSettingsInteractiveGrid: this.disableSettingsInteractiveGrid,
          showLoadingScreen: Boolean(this.showLoadingScreen),
          loadingScreenUseCharacters: Boolean(this.loadingScreenUseCharacters),
          bannerScrimOpacity: this.bannerScrimOpacity,
          hidePowerScalingTierBadge: this.hidePowerScalingTierBadge,
          persistGuestCharacters: this.persistGuestCharacters,
          hideGuestBadge: this.hideGuestBadge,
          hideTemplateBadge: this.hideTemplateBadge,
          tierlistShowFrameTemplate: this.tierlistShowFrameTemplate,
          tierlistShowFrameRegistered: this.tierlistShowFrameRegistered,
          tierlistShowFrameGuest: this.tierlistShowFrameGuest,
          tierlistBorderRadiusTemplate: this.tierlistBorderRadiusTemplate,
          tierlistBorderRadiusRegistered: this.tierlistBorderRadiusRegistered,
          tierlistBorderRadiusGuest: this.tierlistBorderRadiusGuest,
          tierlistBorderRadiusSync: this.tierlistBorderRadiusSync,
          hideTierCharacterCount: this.hideTierCharacterCount,
          hideTierlistRowGuides: !!this.hideTierlistRowGuides,
          enableTierlistToolbox: !!this.enableTierlistToolbox,
          tierlistMemoryExpanded: this.tierlistMemoryExpanded,
          faviconEngineExpanded: this.faviconEngineExpanded,
          dataCenterExpanded: this.dataCenterExpanded,
          folderExportExpanded: this.folderExportExpanded,
          iconHierarchyExpanded: this.iconHierarchyExpanded,
          showPlaceholders: !!this.showPlaceholders,
        };
        const raw = window.Alpine?.raw ? window.Alpine.raw(toSave) : toSave;
        const serialized = JSON.parse(JSON.stringify(raw));
        ls.setJSON('superficha_global_settings', serialized);
        ls.setJSON('superficha_show_placeholders', !!this.showPlaceholders);
        await db.meta.put({ key: 'global_settings', value: serialized });
      } catch (e) {
        console.warn('[settings] Error al guardar configuraciones globales:', e);
      }
    },



    // ── Personalización de la Cabecera del Panel Principal ───────────────
    wikiCoverUrl: '',
    wikiCoverSourceUrl: '',
    wikiCoverCropStyle: '',
    wikiEmblemUrl: '',
    wikiEmblemCropStyle: '',
    wikiHeroCenteredX: false,
    wikiHeroCenteredY: false,

    setWikiTitle(val) {
      const clean = typeof val === 'string' ? val.replace(/[\r\n]+/g, ' ').trim().slice(0, 60) : '';
      this.wikiTitle = clean;
      this.saveGlobalSettings();
    },

    setWikiSubtitle(val) {
      const clean = typeof val === 'string' ? val.replace(/[\r\n]+/g, ' ').trim().slice(0, 140) : '';
      this.wikiSubtitle = clean;
      this.saveGlobalSettings();
    },

    toggleWikiHideEmblem() {
      this.wikiHideEmblem = !this.wikiHideEmblem;
      this.saveGlobalSettings();
    },

    toggleWikiHideTitle() {
      this.wikiHideTitle = !this.wikiHideTitle;
      this.saveGlobalSettings();
    },

    toggleWikiHeroStack() {
      this.wikiHeroStack = !this.wikiHeroStack;
      this.saveGlobalSettings();
    },

    setWikiHeroAnchor(alignX, alignY) {
      if (['left', 'center', 'right'].includes(alignX)) this.wikiHeroAlignX = alignX;
      if (['top', 'center', 'bottom'].includes(alignY)) this.wikiHeroAlignY = alignY;
      this.wikiHeroOffsetX = 0;
      this.wikiHeroOffsetY = 0;
      this.wikiHeroCenteredX = this.wikiHeroAlignX === 'center';
      this.wikiHeroCenteredY = this.wikiHeroAlignY === 'center';
      this.saveGlobalSettings();
    },

    setWikiHeroOffset(x, y, persist = false, bounds = null) {
      if (bounds && bounds.stageWidth > 0 && bounds.stageHeight > 0) {
        const res = computeClampedHeroOffset({
          alignX: this.wikiHeroAlignX || 'left',
          alignY: this.wikiHeroAlignY || 'bottom',
          offsetX: x,
          offsetY: y,
          stageWidth: bounds.stageWidth,
          stageHeight: bounds.stageHeight,
          brandWidth: bounds.brandWidth || 0,
          brandHeight: bounds.brandHeight || 0,
          snapThreshold: bounds.snapThreshold ?? 6,
        });
        this.wikiHeroOffsetX = res.offsetX;
        this.wikiHeroOffsetY = res.offsetY;
        this.wikiHeroCenteredX = res.isCenteredX;
        this.wikiHeroCenteredY = res.isCenteredY;
        if (persist) this.saveGlobalSettings();
        return res;
      }

      const nx = Math.max(-600, Math.min(600, Math.round(Number(x) || 0)));
      const ny = Math.max(-240, Math.min(240, Math.round(Number(y) || 0)));
      // Imán suave de ±6px al pasar por el eje exacto del anclaje
      this.wikiHeroOffsetX = Math.abs(nx) <= 6 ? 0 : nx;
      this.wikiHeroOffsetY = Math.abs(ny) <= 6 ? 0 : ny;
      this.wikiHeroCenteredX = this.wikiHeroAlignX === 'center' && this.wikiHeroOffsetX === 0;
      this.wikiHeroCenteredY = this.wikiHeroAlignY === 'center' && this.wikiHeroOffsetY === 0;
      if (persist) this.saveGlobalSettings();
      return null;
    },

    clampWikiHeroOffsetToBounds(stageWidth, stageHeight, brandWidth, brandHeight, persist = false) {
      if (!(stageWidth > 0 && stageHeight > 0)) return null;
      const prevX = Number(this.wikiHeroOffsetX || 0);
      const prevY = Number(this.wikiHeroOffsetY || 0);
      const res = computeClampedHeroOffset({
        alignX: this.wikiHeroAlignX || 'left',
        alignY: this.wikiHeroAlignY || 'bottom',
        offsetX: prevX,
        offsetY: prevY,
        stageWidth,
        stageHeight,
        brandWidth: brandWidth || 0,
        brandHeight: brandHeight || 0,
        snapThreshold: 0,
      });
      const changed = res.offsetX !== prevX || res.offsetY !== prevY;
      this.wikiHeroOffsetX = res.offsetX;
      this.wikiHeroOffsetY = res.offsetY;
      this.wikiHeroCenteredX = res.isCenteredX;
      this.wikiHeroCenteredY = res.isCenteredY;
      if (persist && changed) this.saveGlobalSettings();
      return res;
    },

    getWikiHeroBrandStyle() {
      const ax = this.wikiHeroAlignX || 'left';
      const ay = this.wikiHeroAlignY || 'bottom';
      const ox = Number(this.wikiHeroOffsetX || 0);
      const oy = Number(this.wikiHeroOffsetY || 0);

      const leftVal = ax === 'center' ? '50%' : (ax === 'right' ? 'calc(100% - 22px)' : '22px');
      const topVal = ay === 'center' ? '50%' : (ay === 'bottom' ? 'calc(100% - 18px)' : '18px');
      const txBase = ax === 'center' ? '-50%' : (ax === 'right' ? '-100%' : '0%');
      const tyBase = ay === 'center' ? '-50%' : (ay === 'bottom' ? '-100%' : '0%');

      return {
        left: leftVal,
        top: topVal,
        transform: `translate(calc(${txBase} + ${ox}px), calc(${tyBase} + ${oy}px))`,
      };
    },

    setWikiHeroHeight(val, persist = false) {
      const n = Number(val);
      this.wikiHeroHeight = Number.isFinite(n) ? Math.max(104, Math.min(360, Math.round(n))) : 136;
      if (persist) this.saveGlobalSettings();
    },

    setWikiEmblemSize(val, persist = false) {
      const n = Number(val);
      this.wikiEmblemSize = Number.isFinite(n) ? Math.max(28, Math.min(180, Math.round(n))) : 44;
      if (persist) this.saveGlobalSettings();
    },

    setWikiTitleScale(val, persist = false) {
      const n = Number(val);
      this.wikiTitleScale = Number.isFinite(n) ? Math.max(70, Math.min(180, Math.round(n))) : 100;
      if (persist) this.saveGlobalSettings();
    },

    resetWikiHeroLayout() {
      this.wikiHeroAlignX = 'left';
      this.wikiHeroAlignY = 'bottom';
      this.wikiHeroStack = false;
      this.wikiHeroOffsetX = 0;
      this.wikiHeroOffsetY = 0;
      this.wikiHeroHeight = 136;
      this.wikiEmblemSize = 44;
      this.wikiTitleScale = 100;
      this.wikiHideTitle = false;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.('Posición y escala de la cabecera restablecidas.', 'info');
    },

    isWikiHeroCustomLayout() {
      return (
        (this.wikiHeroAlignX && this.wikiHeroAlignX !== 'left') ||
        (this.wikiHeroAlignY && this.wikiHeroAlignY !== 'bottom') ||
        Boolean(this.wikiHeroStack) ||
        Number(this.wikiHeroOffsetX || 0) !== 0 ||
        Number(this.wikiHeroOffsetY || 0) !== 0 ||
        Number(this.wikiHeroHeight || 136) !== 136 ||
        Number(this.wikiEmblemSize || 44) !== 44 ||
        Number(this.wikiTitleScale || 100) !== 100 ||
        Boolean(this.wikiHideTitle)
      );
    },

    toggleWikiShowLiveQuote() {
      this.wikiShowLiveQuote = !this.wikiShowLiveQuote;
      this.saveGlobalSettings();
    },

    toggleWikiHeaderCollapsed() {
      this.wikiHeaderCollapsed = !this.wikiHeaderCollapsed;
      this.saveGlobalSettings();
      setTimeout(() => window.lucide?.createIcons?.(), 40);
    },

    toggleWikiShowAccentBar() {
      this.wikiShowAccentBar = !this.wikiShowAccentBar;
      this.saveGlobalSettings();
    },

    setWikiCoverPosY(val) {
      const n = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      this.wikiCoverPosY = n;
      this.saveGlobalSettingsDebounced();
    },

    setWikiCoverOpacity(val) {
      const n = Math.max(10, Math.min(100, Math.round(Number(val) || 65)));
      this.wikiCoverOpacity = n;
      this.saveGlobalSettingsDebounced();
    },

    async loadDashboardHeaderMedia() {
      try {
        if (db && db.meta) {
          const entry = await db.meta.get('superficha_dashboard_header_media');
          if (entry && entry.value && typeof entry.value === 'object') {
            const hydrated = JSON.parse(JSON.stringify(entry.value));
            await hydrateMediaBlobs(hydrated);
            if (typeof hydrated.wikiCoverUrl === 'string') this.wikiCoverUrl = hydrated.wikiCoverUrl;
            if (typeof hydrated.wikiCoverSourceUrl === 'string') this.wikiCoverSourceUrl = hydrated.wikiCoverSourceUrl;
            if (typeof hydrated.wikiCoverCropStyle === 'string') this.wikiCoverCropStyle = hydrated.wikiCoverCropStyle;
            if (typeof hydrated.wikiEmblemUrl === 'string') this.wikiEmblemUrl = hydrated.wikiEmblemUrl;
            if (typeof hydrated.wikiEmblemCropStyle === 'string') this.wikiEmblemCropStyle = hydrated.wikiEmblemCropStyle;
          }
        }
      } catch (e) {
        console.warn('[settings] Error cargando portada/emblema de cabecera:', e);
      }
    },

    async _saveDashboardHeaderMedia() {
      const toSave = {
        wikiCoverUrl: typeof this.wikiCoverUrl === 'string' ? this.wikiCoverUrl : '',
        wikiCoverSourceUrl: typeof this.wikiCoverSourceUrl === 'string' ? this.wikiCoverSourceUrl : '',
        wikiCoverCropStyle: typeof this.wikiCoverCropStyle === 'string' ? this.wikiCoverCropStyle : '',
        wikiEmblemUrl: typeof this.wikiEmblemUrl === 'string' ? this.wikiEmblemUrl : '',
        wikiEmblemCropStyle: typeof this.wikiEmblemCropStyle === 'string' ? this.wikiEmblemCropStyle : '',
      };
      try {
        if (db && db.meta) {
          const dehydrated = JSON.parse(JSON.stringify(toSave));
          const swaps = new Map();
          await dehydrateMediaBlobs(dehydrated, { collectSwaps: swaps });
          await db.meta.put({
            key: 'superficha_dashboard_header_media',
            value: dehydrated,
            updatedAt: Date.now()
          });
          if (swaps.size > 0) {
            if (this.wikiCoverUrl && swaps.has(this.wikiCoverUrl)) {
              this.wikiCoverUrl = swaps.get(this.wikiCoverUrl);
            }
            if (this.wikiCoverSourceUrl && swaps.has(this.wikiCoverSourceUrl)) {
              this.wikiCoverSourceUrl = swaps.get(this.wikiCoverSourceUrl);
            }
            if (this.wikiEmblemUrl && swaps.has(this.wikiEmblemUrl)) {
              this.wikiEmblemUrl = swaps.get(this.wikiEmblemUrl);
            }
          }
        }
      } catch (e) {
        console.warn('[settings] Error guardando portada/emblema de cabecera:', e);
      }
    },

    openCropperForWikiCover() {
      const src = this.wikiCoverSourceUrl || this.wikiCoverUrl;
      if (!src) return;
      Alpine.store('app')?.openCropper?.(src, 'wiki_cover', null, { isFreshUpload: false });
    },

    openCropperForWikiEmblem() {
      const src = this.wikiEmblemUrl || this.activeFavicon;
      if (!src) return;
      Alpine.store('app')?.openCropper?.(src, 'wiki_emblem');
    },

    async uploadWikiCoverImage(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        Alpine.store('app')?.toast?.('Selecciona un archivo de imagen o GIF válido.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      const appStore = Alpine.store('app');
      if (typeof appStore?.openCropper === 'function') {
        appStore.openCropper(file, 'wiki_cover', null, { isFreshUpload: true });
        if (event?.target) event.target.value = '';
        return;
      }
      try {
        const animated = await isAnimatedImageFile(file);
        if (animated) {
          this.wikiCoverUrl = await readFileAsDataUrl(file);
          this.wikiCoverSourceUrl = '';
          this.wikiCoverCropStyle = '';
        } else {
          await this.processCroppedWikiCover(file);
          return;
        }
        await this._saveDashboardHeaderMedia();
        Alpine.store('app')?.toast?.('Portada de cabecera actualizada ✓', 'success');
      } catch (err) {
        console.error('[settings] Error subiendo portada de cabecera:', err);
        Alpine.store('app')?.toast?.('No se pudo procesar la portada.', 'error');
      } finally {
        if (event?.target) event.target.value = '';
      }
    },

    async processCroppedWikiCover(file, sourceDataUrl = null) {
      try {
        const { dataUrl } = await compressImageWithStats(file, 1920, 720);
        this.wikiCoverUrl = dataUrl;
        if (typeof sourceDataUrl === 'string' && sourceDataUrl.startsWith('data:image/')) {
          this.wikiCoverSourceUrl = sourceDataUrl;
        }
        this.wikiCoverCropStyle = '';
        await this._saveDashboardHeaderMedia();
        Alpine.store('app')?.toast?.('Portada de cabecera aplicada ✓', 'success');
      } catch (err) {
        console.error('[settings] Error procesando portada de cabecera:', err);
        Alpine.store('app')?.toast?.('No se pudo procesar la portada.', 'error');
      }
    },

    async processCroppedWikiCoverGif(dataUrl, cssTransform) {
      this.wikiCoverUrl = dataUrl;
      this.wikiCoverSourceUrl = '';
      this.wikiCoverCropStyle = cssTransform || '';
      await this._saveDashboardHeaderMedia();
      Alpine.store('app')?.toast?.('Portada GIF encuadrada y aplicada ✓', 'success');
    },

    async removeWikiCoverImage() {
      this.wikiCoverUrl = '';
      this.wikiCoverSourceUrl = '';
      this.wikiCoverCropStyle = '';
      await this._saveDashboardHeaderMedia();
      Alpine.store('app')?.toast?.('Portada de cabecera eliminada.', 'info');
    },

    async uploadWikiEmblemImage(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        Alpine.store('app')?.toast?.('Selecciona una imagen o GIF válido para el emblema.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      const appStore = Alpine.store('app');
      if (typeof appStore?.openCropper === 'function') {
        appStore.openCropper(file, 'wiki_emblem');
        if (event?.target) event.target.value = '';
        return;
      }
      try {
        const animated = await isAnimatedImageFile(file);
        if (animated) {
          this.wikiEmblemUrl = await readFileAsDataUrl(file);
          this.wikiEmblemCropStyle = '';
        } else {
          await this.processCroppedWikiEmblem(file);
          return;
        }
        this.wikiHideEmblem = false;
        await this._saveDashboardHeaderMedia();
        this.saveGlobalSettings();
        Alpine.store('app')?.toast?.('Emblema del panel actualizado ✓', 'success');
      } catch (err) {
        console.error('[settings] Error subiendo emblema de cabecera:', err);
        Alpine.store('app')?.toast?.('No se pudo procesar el emblema.', 'error');
      } finally {
        if (event?.target) event.target.value = '';
      }
    },

    async processCroppedWikiEmblem(file) {
      try {
        const { dataUrl } = await compressImageWithStats(file, 256, 256);
        this.wikiEmblemUrl = dataUrl;
        this.wikiEmblemCropStyle = '';
        this.wikiHideEmblem = false;
        await this._saveDashboardHeaderMedia();
        this.saveGlobalSettings();
        Alpine.store('app')?.toast?.('Emblema de cabecera aplicado ✓', 'success');
      } catch (err) {
        console.error('[settings] Error procesando emblema de cabecera:', err);
        Alpine.store('app')?.toast?.('No se pudo procesar el emblema.', 'error');
      }
    },

    async processCroppedWikiEmblemGif(dataUrl, cssTransform) {
      this.wikiEmblemUrl = dataUrl;
      this.wikiEmblemCropStyle = cssTransform || '';
      this.wikiHideEmblem = false;
      await this._saveDashboardHeaderMedia();
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.('Emblema GIF encuadrado y aplicado ✓', 'success');
    },

    async removeWikiEmblemImage() {
      this.wikiEmblemUrl = '';
      this.wikiEmblemCropStyle = '';
      await this._saveDashboardHeaderMedia();
      Alpine.store('app')?.toast?.('Emblema restablecido al favicon del programa.', 'info');
    },

    syncFromCharacter(char) {},
    syncToCharacter() {},

    // ── Control de Vista de Configuraciones (Pantalla Completa) ─────────
    setEnvSurface(surface) {
      if (['dashboard', 'tierlist', 'character'].includes(surface)) {
        this.activeEnvSurface = surface;
      }
    },

    openModal(subTab = null, envSurface = null) {
      if (subTab && ['identity', 'presets', 'environment', 'emojis', 'data', 'extras', 'system', 'credits'].includes(subTab)) {
        this.activeSubTab = subTab;
        if (!Array.isArray(this.visitedSubTabs)) this.visitedSubTabs = [];
        if (!this.visitedSubTabs.includes(subTab)) this.visitedSubTabs.push(subTab);
      }
      if (envSurface && ['dashboard', 'tierlist', 'character'].includes(envSurface)) {
        this.activeEnvSurface = envSurface;
      }
      this.preloadAllKitFonts();
      Alpine.store('app')?.openSettingsView?.(subTab);
      setTimeout(() => {
        if (typeof window !== 'undefined' && window.lucide?.createIcons) {
          window.lucide.createIcons();
        }
      }, 60);
    },

    setSubTab(subTab) {
      if (['identity', 'presets', 'environment', 'emojis', 'data', 'extras', 'system', 'credits'].includes(subTab)) {
        this.activeSubTab = subTab;
        if (!Array.isArray(this.visitedSubTabs)) this.visitedSubTabs = [];
        if (!this.visitedSubTabs.includes(subTab)) this.visitedSubTabs.push(subTab);
        Alpine.store('app')?.scheduleSaveNavigationState?.();
        setTimeout(() => {
          if (typeof window !== 'undefined' && window.lucide?.createIcons) {
            window.lucide.createIcons();
          }
        }, 50);
      }
    },

    closeModal() {
      if (Alpine.store('app')?.activeView !== 'settings') return;
      try {
        this.saveGlobalSettings();
      } catch (e) {
        console.warn('[settings] Error saving settings on close:', e);
      }
      Alpine.store('app')?.closeSettingsView?.();
    },

    applyAndCloseModal() {
      try {
        this.saveGlobalSettings();
        this.applySettings();
      } catch (e) {
        console.warn('[settings] Error applying settings on close:', e);
      }
      Alpine.store('app')?.closeSettingsView?.();
      Alpine.store('app')?.toast?.('Configuración visual global aplicada.', 'success');
    },

    forceCloseAllModals() {
      this.showDesignerModal = false;
      this.showExportKitModal = false;
      this.showImportKitModal = false;
    },

    saveAsGlobalDefault() {
      this.saveGlobalSettings();
      Alpine.store('app').toast('Configuración global guardada.', 'success');
    },

    // ── Restablecimiento a Valores por Defecto ───────────────────
    async resetToDefault() {
      this.accentColor = DEFAULT_SETTINGS.accentColor;
      this.secondaryColor = DEFAULT_SETTINGS.secondaryColor;
      this.tertiaryColor = DEFAULT_SETTINGS.tertiaryColor;
      this.glowColor = DEFAULT_SETTINGS.glowColor;
      this.glowMode = DEFAULT_SETTINGS.glowMode;
      this.surfaceColor = DEFAULT_SETTINGS.surfaceColor;
      this.borderColor = DEFAULT_SETTINGS.borderColor;
      this.borderWidth = DEFAULT_SETTINGS.borderWidth || 1;

      this.fontDisplay = DEFAULT_SETTINGS.fontDisplay;
      this.fontInput = DEFAULT_SETTINGS.fontInput;
      this.fontHud = DEFAULT_SETTINGS.fontHud;
      this.fontTierlist = DEFAULT_SETTINGS.fontTierlist;

      this.fontWeightDisplay = DEFAULT_SETTINGS.fontWeightDisplay;
      this.fontWeightInput = DEFAULT_SETTINGS.fontWeightInput;
      this.fontWeightHud = DEFAULT_SETTINGS.fontWeightHud;
      this.fontWeightTierlist = DEFAULT_SETTINGS.fontWeightTierlist;

      this.density = DEFAULT_SETTINGS.density;
      this.cornerStyle = DEFAULT_SETTINGS.cornerStyle || 'rounded';
      this.kitId = DEFAULT_SETTINGS.kitId || 'classic-rpg';

      this.hideAllIcons = DEFAULT_SETTINGS.hideAllIcons;
      this.hideIconsH1 = DEFAULT_SETTINGS.hideIconsH1;
      this.hideIconsH2 = DEFAULT_SETTINGS.hideIconsH2;
      this.hideIconsH3 = DEFAULT_SETTINGS.hideIconsH3;
      this.hideIconsLabels = DEFAULT_SETTINGS.hideIconsLabels;
      this.hideCompletenessBar = DEFAULT_SETTINGS.hideCompletenessBar;
      this.hideRecentSheetButton = DEFAULT_SETTINGS.hideRecentSheetButton;
      this.hideTabFieldCounters = DEFAULT_SETTINGS.hideTabFieldCounters;
      this.hideQuickChips = DEFAULT_SETTINGS.hideQuickChips || false;
      this.disableCustomColors = DEFAULT_SETTINGS.disableCustomColors;
      this.disableGlowEffects = DEFAULT_SETTINGS.disableGlowEffects ?? true;
      this.hideAnimatedFrames = DEFAULT_SETTINGS.hideAnimatedFrames || false;
      this.hideKeyboardBadges = DEFAULT_SETTINGS.hideKeyboardBadges ?? true;
      this.disableSettingsInteractiveGrid = DEFAULT_SETTINGS.disableSettingsInteractiveGrid || false;
      this.showLoadingScreen = Boolean(DEFAULT_SETTINGS.showLoadingScreen ?? true);
      this.loadingScreenUseCharacters = Boolean(DEFAULT_SETTINGS.loadingScreenUseCharacters ?? true);
      this.bannerScrimOpacity = DEFAULT_SETTINGS.bannerScrimOpacity ?? 100;
      this.hidePowerScalingTierBadge = DEFAULT_SETTINGS.hidePowerScalingTierBadge || false;
      this.persistGuestCharacters = DEFAULT_SETTINGS.persistGuestCharacters;
      this.hideGuestBadge = DEFAULT_SETTINGS.hideGuestBadge;
      this.hideTemplateBadge = DEFAULT_SETTINGS.hideTemplateBadge;
      this.tierlistShowFrameTemplate = DEFAULT_SETTINGS.tierlistShowFrameTemplate;
      this.tierlistShowFrameRegistered = DEFAULT_SETTINGS.tierlistShowFrameRegistered;
      this.tierlistShowFrameGuest = DEFAULT_SETTINGS.tierlistShowFrameGuest;
      this.tierlistBorderRadiusTemplate = DEFAULT_SETTINGS.tierlistBorderRadiusTemplate;
      this.tierlistBorderRadiusRegistered = DEFAULT_SETTINGS.tierlistBorderRadiusRegistered;
      this.tierlistBorderRadiusGuest = DEFAULT_SETTINGS.tierlistBorderRadiusGuest;
      this.tierlistBorderRadiusSync = DEFAULT_SETTINGS.tierlistBorderRadiusSync;
      this.hideTierCharacterCount = DEFAULT_SETTINGS.hideTierCharacterCount;
      this.hideTierlistRowGuides = Boolean(DEFAULT_SETTINGS.hideTierlistRowGuides);
      this.enableTierlistToolbox = Boolean(DEFAULT_SETTINGS.enableTierlistToolbox);
      this.tierlistMemoryExpanded = DEFAULT_SETTINGS.tierlistMemoryExpanded;
      this.faviconEngineExpanded = DEFAULT_SETTINGS.faviconEngineExpanded;
      this.dataCenterExpanded = DEFAULT_SETTINGS.dataCenterExpanded;
      this.folderExportExpanded = DEFAULT_SETTINGS.folderExportExpanded;
      this.iconHierarchyExpanded = DEFAULT_SETTINGS.iconHierarchyExpanded;
      this.showPlaceholders = !!DEFAULT_SETTINGS.showPlaceholders;

      await this.saveGlobalSettings();
      this.applySettings();
      this.applyPlaceholderSettings();
      if (this.disableSettingsInteractiveGrid) {
        window.settingsInteractiveGrid?.sleep();
      } else {
        window.settingsInteractiveGrid?.updateMetrics();
        window.settingsInteractiveGrid?.wakeUp();
      }
      Alpine.store('app').toast('Configuración visual restablecida a valores por defecto.', 'info');
    },

    // ── Opciones de Memoria y Apariencia de Tier List ─────────────
    setTierlistBorderRadius(category, radius) {
      const val = Math.max(0, Math.min(50, Math.round(Number(radius) || 0)));
      if (this.tierlistBorderRadiusSync || category === 'all') {
        this.tierlistBorderRadiusTemplate = val;
        this.tierlistBorderRadiusRegistered = val;
        this.tierlistBorderRadiusGuest = val;
      } else if (category === 'template') {
        this.tierlistBorderRadiusTemplate = val;
      } else if (category === 'guest') {
        this.tierlistBorderRadiusGuest = val;
      } else {
        this.tierlistBorderRadiusRegistered = val;
      }
      this.saveGlobalSettings();
    },

    getTierlistBorderRadius(category) {
      if (category === 'template') return this.tierlistBorderRadiusTemplate ?? DEFAULT_SETTINGS.tierlistBorderRadiusTemplate ?? 12;
      if (category === 'guest') return this.tierlistBorderRadiusGuest ?? DEFAULT_SETTINGS.tierlistBorderRadiusGuest ?? 12;
      return this.tierlistBorderRadiusRegistered ?? DEFAULT_SETTINGS.tierlistBorderRadiusRegistered ?? 12;
    },

    toggleTierlistBorderRadiusSync() {
      this.tierlistBorderRadiusSync = !this.tierlistBorderRadiusSync;
      if (this.tierlistBorderRadiusSync) {
        const refVal = this.tierlistBorderRadiusRegistered ?? DEFAULT_SETTINGS.tierlistBorderRadiusRegistered ?? 12;
        this.tierlistBorderRadiusTemplate = refVal;
        this.tierlistBorderRadiusGuest = refVal;
      }
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.tierlistBorderRadiusSync
          ? 'Curvatura vinculada: Se aplicará el mismo formato a las tres categorías.'
          : 'Curvatura independiente por categoría desvinculada.',
        'info'
      );
    },

    toggleHideTierCharacterCount() {
      this.hideTierCharacterCount = !this.hideTierCharacterCount;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.hideTierCharacterCount
          ? 'Contadores de operativos por rango ocultos («0 OP»).'
          : 'Contadores de operativos por rango visibles («0 OP»).',
        'info'
      );
    },

    toggleHideTierlistRowGuides() {
      this.hideTierlistRowGuides = !this.hideTierlistRowGuides;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.hideTierlistRowGuides
          ? 'Textos de guía en filas vacías y colapsadas ocultos.'
          : 'Textos de guía en filas vacías y colapsadas visibles.',
        'info'
      );
    },

    toggleEnableTierlistToolbox() {
      this.enableTierlistToolbox = !this.enableTierlistToolbox;
      if (!this.enableTierlistToolbox) {
        Alpine.store('tierlist')?.clearSelectedTool?.();
      }
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.enableTierlistToolbox
          ? 'Caja de herramientas de Tier List habilitada.'
          : 'Caja de herramientas de Tier List deshabilitada.',
        'info'
      );
    },

    togglePersistGuestCharacters() {
      this.persistGuestCharacters = !this.persistGuestCharacters;
      this.saveGlobalSettings();
      const tierlistStore = Alpine.store('tierlist');
      if (tierlistStore && typeof tierlistStore.saveState === 'function') {
        tierlistStore.saveState();
      }
      Alpine.store('app')?.toast?.(
        this.persistGuestCharacters
          ? 'Memoria persistente activada: Los personajes temporales se guardarán en el almacenamiento local.'
          : 'Memoria de sesión: Los personajes temporales solo existirán mientras la pestaña esté abierta.',
        'info'
      );
    },

    toggleHideGuestBadge() {
      this.hideGuestBadge = !this.hideGuestBadge;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.hideGuestBadge
          ? 'Marco diferenciador de invitados desactivado (sin distintivo morado).'
          : 'Marco diferenciador de invitados activado (con distintivo morado).',
        'info'
      );
    },

    toggleHideTemplateBadge() {
      this.hideTemplateBadge = !this.hideTemplateBadge;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.hideTemplateBadge
          ? 'Marco diferenciador de plantilla desactivado (sin distintivo dorado).'
          : 'Marco diferenciador de plantilla activado (con distintivo dorado).',
        'info'
      );
    },

    toggleTierlistShowFrameTemplate() {
      this.tierlistShowFrameTemplate = !this.tierlistShowFrameTemplate;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.tierlistShowFrameTemplate
          ? 'Marco del sistema activado para personajes de plantilla.'
          : 'Marco del sistema deshabilitado para personajes de plantilla (modo limpio).',
        'info'
      );
    },

    toggleTierlistShowFrameRegistered() {
      this.tierlistShowFrameRegistered = !this.tierlistShowFrameRegistered;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.tierlistShowFrameRegistered
          ? 'Marco del sistema activado para personajes con ficha.'
          : 'Marco del sistema deshabilitado para personajes con ficha (modo limpio).',
        'info'
      );
    },

    toggleTierlistShowFrameGuest() {
      this.tierlistShowFrameGuest = !this.tierlistShowFrameGuest;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.tierlistShowFrameGuest
          ? 'Marco del sistema activado para personajes invitados.'
          : 'Marco del sistema deshabilitado para personajes invitados (modo limpio).',
        'info'
      );
    },

    toggleTierlistMemoryExpanded() {
      this.tierlistMemoryExpanded = !this.tierlistMemoryExpanded;
      this.saveGlobalSettings();
    },

    toggleFaviconEngineExpanded() {
      this.faviconEngineExpanded = !this.faviconEngineExpanded;
      this.saveGlobalSettings();
    },

    toggleDataCenterExpanded() {
      this.dataCenterExpanded = !this.dataCenterExpanded;
      this.saveGlobalSettings();
      setTimeout(() => window.lucide?.createIcons?.(), 50);
    },

    toggleFolderExportExpanded() {
      this.folderExportExpanded = !this.folderExportExpanded;
      this.saveGlobalSettings();
      setTimeout(() => window.lucide?.createIcons?.(), 50);
    },

    toggleIconHierarchyExpanded() {
      this.iconHierarchyExpanded = !this.iconHierarchyExpanded;
      this.saveGlobalSettings();
      setTimeout(() => window.lucide?.createIcons?.(), 50);
    },

    // ── Métodos de Visibilidad de Íconos y Modo Monocromático ────
    toggleHideAllIcons() {
      this.hideAllIcons = !this.hideAllIcons;
      this.hideIconsH1 = this.hideAllIcons;
      this.hideIconsH2 = this.hideAllIcons;
      this.hideIconsH3 = this.hideAllIcons;
      this.hideIconsLabels = this.hideAllIcons;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast(
        this.hideAllIcons ? 'Íconos deshabilitados en toda la aplicación.' : 'Íconos habilitados.',
        'info'
      );
    },

    toggleHideIconsH1() {
      this.hideIconsH1 = !this.hideIconsH1;
      this._syncMasterIconState();
      this.applySettings();
      this.saveGlobalSettings();
    },

    toggleHideIconsH2() {
      this.hideIconsH2 = !this.hideIconsH2;
      this._syncMasterIconState();
      this.applySettings();
      this.saveGlobalSettings();
    },

    toggleHideIconsH3() {
      this.hideIconsH3 = !this.hideIconsH3;
      this._syncMasterIconState();
      this.applySettings();
      this.saveGlobalSettings();
    },

    toggleHideIconsLabels() {
      this.hideIconsLabels = !this.hideIconsLabels;
      this._syncMasterIconState();
      this.applySettings();
      this.saveGlobalSettings();
    },

    _syncMasterIconState() {
      this.hideAllIcons = !!(this.hideIconsH1 && this.hideIconsH2 && this.hideIconsH3 && this.hideIconsLabels);
    },

    toggleDisableCustomColors() {
      this.disableCustomColors = !this.disableCustomColors;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast(
        this.disableCustomColors ? 'Modo Monocromático activo (colores neutros en títulos y etiquetas).' : 'Colores temáticos restaurados.',
        'info'
      );
    },

    toggleHideCompletenessBar() {
      this.hideCompletenessBar = !this.hideCompletenessBar;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.hideCompletenessBar ? 'Barra de completitud deshabilitada.' : 'Barra de completitud habilitada.',
        'info'
      );
    },

    toggleHideRecentSheetButton() {
      this.hideRecentSheetButton = !this.hideRecentSheetButton;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.hideRecentSheetButton ? 'Acceso rápido a ficha reciente deshabilitado.' : 'Acceso rápido a ficha reciente habilitado.',
        'info'
      );
    },


    toggleDisableGlowEffects() {
      this.disableGlowEffects = !this.disableGlowEffects;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.disableGlowEffects ? 'Resplandores neón deshabilitados (modo mate).' : 'Resplandores neón activados.',
        'info'
      );
    },

    toggleHideAnimatedFrames() {
      this.hideAnimatedFrames = !this.hideAnimatedFrames;
      this.saveGlobalSettings();
      this._syncDocumentThemeClasses();
      Alpine.store('app')?.toast?.(
        this.hideAnimatedFrames ? 'Marcos animados de Steam ocultos.' : 'Marcos animados de Steam visibles.',
        'info'
      );
    },

    toggleHideKeyboardBadges() {
      this.hideKeyboardBadges = !this.hideKeyboardBadges;
      this.saveGlobalSettings();
      this._syncDocumentThemeClasses();
      Alpine.store('app')?.toast?.(
        this.hideKeyboardBadges ? 'Insignias de atajos de teclado ocultas.' : 'Insignias de atajos de teclado visibles.',
        'info'
      );
    },

    toggleHidePowerScalingTierBadge() {
      this.hidePowerScalingTierBadge = !this.hidePowerScalingTierBadge;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.hidePowerScalingTierBadge
          ? 'Insignia de Tier de Power Scaling oculta en las tarjetas de personajes.'
          : 'Insignia de Tier de Power Scaling visible en las tarjetas de personajes.',
        'info'
      );
    },

    toggleDisableSettingsInteractiveGrid() {
      this.disableSettingsInteractiveGrid = !this.disableSettingsInteractiveGrid;
      this.saveGlobalSettings();
      if (this.disableSettingsInteractiveGrid) {
        window.settingsInteractiveGrid?.sleep();
      } else {
        window.settingsInteractiveGrid?.updateMetrics();
        window.settingsInteractiveGrid?.wakeUp();
      }
      Alpine.store('app')?.toast?.(
        this.disableSettingsInteractiveGrid ? 'Fondo estático en Ajustes activado.' : 'Fondo interactivo en Ajustes activado.',
        'info'
      );
    },

    toggleShowLoadingScreen() {
      this.showLoadingScreen = !this.showLoadingScreen;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.showLoadingScreen
          ? 'Pantalla de carga activada al abrir el programa.'
          : 'Pantalla de carga desactivada: la app entrará directo al abrir.',
        'info'
      );
    },

    toggleLoadingScreenUseCharacters() {
      this.loadingScreenUseCharacters = !this.loadingScreenUseCharacters;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.loadingScreenUseCharacters
          ? 'Pantalla de carga: mostrando retratos de tus fichas registradas.'
          : 'Pantalla de carga: usando solo bloques de colores sólidos.',
        'info'
      );
    },

    setBannerScrimOpacity(val) {
      const parsed = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      this.bannerScrimOpacity = parsed;
      this._syncDocumentThemeClasses();
      this.saveGlobalSettings();
    },

    _syncDocumentThemeClasses() {
      if (typeof document === 'undefined') return;
      document.body.classList.toggle('hide-steam-frames', !!this.hideAnimatedFrames);
      document.body.classList.toggle('hide-kbd-badges', !!this.hideKeyboardBadges);
      document.body.classList.toggle('no-glow-effects', !!this.disableGlowEffects);
      document.body.classList.toggle('hide-quick-chips', !!this.hideQuickChips);
      const scrimRatio = Math.max(0, Math.min(100, Number(this.bannerScrimOpacity ?? 100))) / 100;
      document.documentElement.style.setProperty('--banner-scrim-opacity', String(scrimRatio));
    },
    toggleHideQuickChips() {
      this.hideQuickChips = !this.hideQuickChips;
      this.saveGlobalSettings();
      this._syncDocumentThemeClasses();
      Alpine.store('app')?.toast?.(
        this.hideQuickChips ? 'Pastillas de sugerencias rápidas ocultas en las fichas.' : 'Pastillas de sugerencias rápidas visibles en las fichas.',
        'info'
      );
    },
    toggleHideTabFieldCounters() {
      this.hideTabFieldCounters = !this.hideTabFieldCounters;
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.(
        this.hideTabFieldCounters ? 'Contadores de campos en secciones deshabilitados.' : 'Contadores de campos en secciones habilitados.',
        'info'
      );
    },

    resetColor() {
      this.accentColor = DEFAULT_SETTINGS.accentColor;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Color de acento principal restablecido.', 'info');
    },

    resetSecondaryColor() {
      this.secondaryColor = DEFAULT_SETTINGS.secondaryColor;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Color secundario restablecido.', 'info');
    },

    resetTertiaryColor() {
      this.tertiaryColor = DEFAULT_SETTINGS.tertiaryColor;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Color terciario restablecido.', 'info');
    },

    resetSurfaceColor() {
      this.surfaceColor = DEFAULT_SETTINGS.surfaceColor;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Color de superficie restablecido.', 'info');
    },

    resetBorderColor() {
      this.borderColor = DEFAULT_SETTINGS.borderColor;
      this.borderWidth = DEFAULT_SETTINGS.borderWidth || 1;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Color y grosor de bordes restablecido.', 'info');
    },

    setBorderWidth(width) {
      const w = Math.max(1, Math.min(5, parseInt(width, 10) || 1));
      this.borderWidth = w;
      this.applySettings();
      this.saveGlobalSettings();
    },

    resetGlowColor() {
      this.glowMode = DEFAULT_SETTINGS.glowMode;
      this.glowColor = DEFAULT_SETTINGS.glowColor;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Resplandor restablecido.', 'info');
    },

    resetFontDisplay() {
      this.fontDisplay = DEFAULT_SETTINGS.fontDisplay;
      this.fontWeightDisplay = DEFAULT_SETTINGS.fontWeightDisplay;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Fuente Display restablecida.', 'info');
    },

    resetFontInput() {
      this.fontInput = DEFAULT_SETTINGS.fontInput;
      this.fontWeightInput = DEFAULT_SETTINGS.fontWeightInput;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Fuente de Inputs restablecida.', 'info');
    },

    resetFontHud() {
      this.fontHud = DEFAULT_SETTINGS.fontHud;
      this.fontWeightHud = DEFAULT_SETTINGS.fontWeightHud;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Fuente de HUD restablecida.', 'info');
    },

    resetFontTierlist() {
      this.fontTierlist = DEFAULT_SETTINGS.fontTierlist;
      this.fontWeightTierlist = DEFAULT_SETTINGS.fontWeightTierlist;
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app').toast('Fuente de Tier List restablecida.', 'info');
    },

    setDensity(density) {
      if (['compact', 'normal', 'comfortable'].includes(density)) {
        this.density = density;
        this.applySettings();
        this.saveGlobalSettings();
        const names = {
          compact: 'Compacta (Máximo espacio de trabajo)',
          normal: 'Normal (Equilibrada)',
          comfortable: 'Cómoda (Espaciosa y aireada)'
        };
        Alpine.store('app')?.toast?.(`Densidad visual: ${names[density]} aplicada.`, 'success');
      }
    },

    resetDensity() {
      this.density = DEFAULT_SETTINGS.density || 'normal';
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.('Densidad visual restablecida a Normal.', 'info');
    },

    setCornerStyle(style) {
      if (['chamfer', 'sharp', 'rounded'].includes(style)) {
        this.cornerStyle = style;
        this.applySettings();
        this.saveGlobalSettings();
        const names = {
          chamfer: 'Bisel Triangular (Sci-Fi / Biselado)',
          sharp: 'Angular Recto (90° Afilado)',
          rounded: 'Redondeado Clásico (Curvo Suave)'
        };
        Alpine.store('app')?.toast?.(`Geometría de esquinas: ${names[style]} aplicada.`, 'success');
      }
    },

    resetCornerStyle() {
      this.cornerStyle = DEFAULT_SETTINGS.cornerStyle || 'rounded';
      this.applySettings();
      this.saveGlobalSettings();
      Alpine.store('app')?.toast?.('Geometría de esquinas restablecida.', 'info');
    },

    // ── Kits Temáticos Globales ──────────────────────────────────
    applyThemeKit(kit) {
      if (!kit) return;
      this.accentColor = kit.color || kit.palette?.accent || DEFAULT_SETTINGS.accentColor;
      if (kit.palette) {
        if (kit.palette.secondary) this.secondaryColor = kit.palette.secondary;
        if (kit.palette.tertiary) this.tertiaryColor = kit.palette.tertiary;
        if (kit.palette.surface) this.surfaceColor = kit.palette.surface;
        if (kit.palette.border) this.borderColor = kit.palette.border;
        if (kit.palette.glow) {
          this.glowColor = kit.palette.glow;
          this.glowMode = kit.glowMode || 'custom';
        } else {
          this.glowMode = 'auto';
        }
      } else {
        if (kit.secondaryColor) this.secondaryColor = kit.secondaryColor;
        if (kit.tertiaryColor) this.tertiaryColor = kit.tertiaryColor;
        if (kit.surfaceColor) this.surfaceColor = kit.surfaceColor;
        if (kit.borderColor) this.borderColor = kit.borderColor;
        if (kit.glowColor) {
          this.glowColor = kit.glowColor;
          this.glowMode = kit.glowMode || 'custom';
        } else if (kit.glowMode) {
          this.glowMode = kit.glowMode;
        }
      }
      this.fontDisplay = kit.fontDisplay || kit.font || DEFAULT_SETTINGS.fontDisplay;
      this.fontInput = kit.fontInput || DEFAULT_SETTINGS.fontInput;
      this.fontHud = kit.fontHud || DEFAULT_SETTINGS.fontHud;
      this.fontTierlist = kit.fontTierlist || kit.fontDisplay || kit.font || DEFAULT_SETTINGS.fontTierlist;

      this.fontWeightDisplay = kit.fontWeightDisplay || DEFAULT_SETTINGS.fontWeightDisplay;
      this.fontWeightInput = kit.fontWeightInput || DEFAULT_SETTINGS.fontWeightInput;
      this.fontWeightHud = kit.fontWeightHud || DEFAULT_SETTINGS.fontWeightHud;
      this.fontWeightTierlist = kit.fontWeightTierlist || DEFAULT_SETTINGS.fontWeightTierlist;

      this.borderWidth = Math.max(1, Math.min(5, parseInt(kit.borderWidth, 10) || DEFAULT_SETTINGS.borderWidth || 1));
      this.cornerStyle = kit.cornerStyle || DEFAULT_SETTINGS.cornerStyle || 'rounded';
      this.density = kit.density || DEFAULT_SETTINGS.density;
      this.disableGlowEffects = kit.disableGlowEffects !== undefined ? !!kit.disableGlowEffects : (kit.id === 'classic-rpg');
      this.disableCustomColors = kit.disableCustomColors !== undefined ? !!kit.disableCustomColors : (kit.id === 'classic-rpg');
      this.kitId = kit.id || '';

      this.saveGlobalSettings();
      this.applySettings();
      Alpine.store('app').toast(`Kit global "${kit.name}" aplicado.`, 'success');
    },

    // ── Inyección Global de CSS en :root y #app ──────────────────
    applyThemeStateToDom(stateSource) {
      if (typeof document === 'undefined' || !stateSource) return;

      const appEl = document.getElementById('app');
      const rootEl = document.documentElement;
      const targets = [appEl, rootEl, document.body].filter(Boolean);
      const { vars, isLight } = buildThemeTokens(stateSource);
      const densityVal = stateSource.density || 'normal';
      const cornerVal = stateSource.cornerStyle || 'rounded';

      targets.forEach(el => {
        Object.entries(vars).forEach(([prop, val]) => {
          el.style.setProperty(prop, val);
        });
        el.setAttribute('data-surface-theme', isLight ? 'light' : 'dark');
        el.classList.toggle('surface-light', isLight);
        el.setAttribute('data-density', densityVal);
        el.setAttribute('data-corner-style', cornerVal);
      });

      if (document.body) {
        document.body.setAttribute('data-corner-style', cornerVal);
        document.body.setAttribute('data-density', densityVal);
        document.body.setAttribute('data-surface-theme', isLight ? 'light' : 'dark');
        document.body.classList.toggle('surface-light', isLight);
        document.body.classList.toggle('no-glow-effects', !!stateSource.disableGlowEffects);
        document.body.classList.toggle('disable-custom-colors', !!stateSource.disableCustomColors);
      }
    },

    applySettings() {
      if (typeof document === 'undefined') return;

      this.applyThemeStateToDom(this);

      if (document.body) {
        const isH1Hidden = !!(this.hideAllIcons || this.hideIconsH1);
        const isH2Hidden = !!(this.hideAllIcons || this.hideIconsH2);
        const isH3Hidden = !!(this.hideAllIcons || this.hideIconsH3);
        const isLabelsHidden = !!(this.hideAllIcons || this.hideIconsLabels);

        document.body.classList.toggle('hide-icons-h1', isH1Hidden);
        document.body.classList.toggle('hide-icons-h2', isH2Hidden);
        document.body.classList.toggle('hide-icons-h3', isH3Hidden);
        document.body.classList.toggle('hide-icons-labels', isLabelsHidden);
        this._syncDocumentThemeClasses();
      }

      this.verifyAndLoadFonts();
    },

    // ── Verificación y Carga Dinámica de Google Fonts (aislada por familia) ──
    resolveFontName(rawName, fallback = '') {
      return normalizeFontFamilyName(rawName) || fallback;
    },

    getFontStatusBadge(rawName) {
      void this.fontLoadVersion;
      const resolved = normalizeFontFamilyName(rawName);
      if (!resolved) {
        return { kind: 'empty', resolved: '', label: 'Por defecto', tone: 'muted' };
      }
      const state = getCachedGoogleFontState(resolved);
      if (state === 'local') {
        return { kind: 'local', resolved, label: 'Fuente local ✓', tone: 'ok' };
      }
      if (state === 'bundled') {
        return { kind: 'bundled', resolved, label: 'Incluida ✓', tone: 'ok' };
      }
      if (state === 'system') {
        return { kind: 'system', resolved, label: `Sistema (${resolved}) ✓`, tone: 'ok' };
      }
      if (state === 'loaded') {
        return { kind: 'loaded', resolved, label: 'Google Fonts ✓', tone: 'ok' };
      }
      if (state === 'loading') {
        return { kind: 'loading', resolved, label: 'Cargando...', tone: 'warn' };
      }
      if (state === 'error') {
        return { kind: 'error', resolved, label: 'No encontrada en Google Fonts', tone: 'error' };
      }
      return { kind: 'google', resolved, label: 'Google Fonts', tone: 'muted' };
    },

    verifyAndLoadFonts() {
      if (typeof document === 'undefined') return;

      const rawEntries = [
        { name: normalizeFontFamilyName(this.fontDisplay), weight: this.fontWeightDisplay || '700' },
        { name: normalizeFontFamilyName(this.fontInput), weight: this.fontWeightInput || '400' },
        { name: normalizeFontFamilyName(this.fontHud), weight: this.fontWeightHud || '600' },
        { name: normalizeFontFamilyName(this.fontTierlist), weight: this.fontWeightTierlist || '900' },
      ].filter((f) => f.name);

      const fontsKey = rawEntries.map((f) => `${f.name}:${f.weight}`).sort().join('|');
      if (fontsKey === this._lastLoadedFontsKey) {
        return;
      }
      this._lastLoadedFontsKey = fontsKey;

      const googleEntries = rawEntries.filter((f) => getFontSourceKind(f.name) === 'google');
      const uniqueGoogle = [...new Set(googleEntries.map((f) => f.name))];

      if (uniqueGoogle.length === 0) {
        this.fontStatus = 'success';
        this.fontStatusMessage = '✓ Tipografías del sistema aplicadas';
        this.fontLoadVersion = (this.fontLoadVersion || 0) + 1;
        return;
      }

      uniqueGoogle.forEach((font) => this.recordCustomFont(font));

      this.fontStatus = 'loading';
      this.fontStatusMessage = 'Cargando tipografías...';

      if (this._fontDebounceTimer) clearTimeout(this._fontDebounceTimer);
      this._fontDebounceTimer = setTimeout(() => {
        this.loadGoogleFonts(uniqueGoogle);
      }, 220);
    },

    preloadAllKitFonts() {
      const allKits = [...THEME_KITS, ...(this.customThemeKits || [])];
      const fonts = [];
      allKits.forEach((k) => {
        if (k.fontDisplay) fonts.push(k.fontDisplay);
        if (k.fontInput) fonts.push(k.fontInput);
        if (k.fontHud) fonts.push(k.fontHud);
        if (k.fontTierlist) fonts.push(k.fontTierlist);
      });
      if (fonts.length > 0) {
        this.loadGoogleFonts(fonts);
      }
    },

    loadGoogleFonts(fontList) {
      if (typeof document === 'undefined' || !Array.isArray(fontList) || fontList.length === 0) return;

      loadGoogleFontFamilies(fontList, (_family, status) => {
        this.fontLoadVersion = (this.fontLoadVersion || 0) + 1;
        if (status === 'loaded' || status === 'bundled' || status === 'system') {
          this.fontStatus = 'success';
          this.fontStatusMessage = '✓ Tipografías cargadas y listas';
        } else if (status === 'error') {
          this.fontStatus = 'error';
          this.fontStatusMessage = 'Alguna fuente no existe en Google Fonts';
        }
      });
    },

    getKitPalette(kit) {
      if (!kit) return [];
      const p = kit.palette || {};
      const accent = kit.color || p.accent || this.accentColor || '#00F0FF';
      const secondary = p.secondary || kit.secondaryColor || '#FF0077';
      const tertiary = p.tertiary || kit.tertiaryColor || '#D4AF37';
      const glow = p.glow || kit.glowColor || accent;
      const surface = p.surface || kit.surfaceColor || '#0A0D14';
      const border = p.border || kit.borderColor || '#222A36';

      return [
        { label: 'Primario', color: accent, key: 'accent' },
        { label: 'Secundario', color: secondary, key: 'secondary' },
        { label: 'Terciario', color: tertiary, key: 'tertiary' },
        { label: 'Resplandor', color: glow, key: 'glow' },
        { label: 'Superficie', color: surface, key: 'surface' },
        { label: 'Borde', color: border, key: 'border' },
      ];
    },

    getKitPreviewTokens(kit) {
      if (!kit) return null;
      const p = kit.palette || {};
      const accent = kit.color || p.accent || DEFAULT_SETTINGS.accentColor;
      const secondary = p.secondary || kit.secondaryColor || DEFAULT_SETTINGS.secondaryColor;
      const tertiary = p.tertiary || kit.tertiaryColor || DEFAULT_SETTINGS.tertiaryColor;
      const surface = p.surface || kit.surfaceColor || DEFAULT_SETTINGS.surfaceColor;
      const border = p.border || kit.borderColor || DEFAULT_SETTINGS.borderColor;
      const glow = p.glow || kit.glowColor || accent;
      const disableGlowEffects = kit.disableGlowEffects !== undefined
        ? !!kit.disableGlowEffects
        : (kit.id === 'classic-rpg');

      const { vars, isLight } = buildThemeTokens({
        accentColor: accent,
        secondaryColor: secondary,
        tertiaryColor: tertiary,
        surfaceColor: surface,
        borderColor: border,
        glowColor: glow,
        glowMode: kit.glowMode || 'custom',
        borderWidth: kit.borderWidth || 1,
        fontDisplay: normalizeFontFamilyName(kit.fontDisplay || kit.font || DEFAULT_SETTINGS.fontDisplay) || DEFAULT_SETTINGS.fontDisplay,
        fontHud: normalizeFontFamilyName(kit.fontHud || DEFAULT_SETTINGS.fontHud) || DEFAULT_SETTINGS.fontHud,
        fontInput: normalizeFontFamilyName(kit.fontInput || DEFAULT_SETTINGS.fontInput) || DEFAULT_SETTINGS.fontInput,
        fontTierlist: normalizeFontFamilyName(kit.fontTierlist || kit.fontDisplay || DEFAULT_SETTINGS.fontTierlist) || DEFAULT_SETTINGS.fontTierlist,
        fontWeightDisplay: kit.fontWeightDisplay || DEFAULT_SETTINGS.fontWeightDisplay,
        fontWeightHud: kit.fontWeightHud || DEFAULT_SETTINGS.fontWeightHud,
        fontWeightInput: kit.fontWeightInput || DEFAULT_SETTINGS.fontWeightInput,
        fontWeightTierlist: kit.fontWeightTierlist || DEFAULT_SETTINGS.fontWeightTierlist,
        disableGlowEffects,
      });

      const cornerStyle = kit.cornerStyle || 'rounded';
      return {
        isLight,
        accent,
        secondary,
        tertiary,
        surface,
        border,
        glow,
        disableGlowEffects,
        cornerStyle,
        borderWidth: Math.max(1, Math.min(5, parseInt(kit.borderWidth, 10) || 1)),
        headerBg: vars['--wiki-bg-header'],
        headerGradient: vars['--wiki-bg-header-gradient'],
        headerBorder: vars['--wiki-header-border'],
        headerText: vars['--wiki-header-text'],
        headerMuted: vars['--wiki-header-muted'],
        canvasBg: vars['--wiki-bg-canvas'],
        elevatedBg: vars['--wiki-bg-elevated'],
        textMain: vars['--wiki-text-main'],
        textMuted: vars['--wiki-text-muted'],
        fontDisplay: normalizeFontFamilyName(kit.fontDisplay || kit.font || DEFAULT_SETTINGS.fontDisplay) || DEFAULT_SETTINGS.fontDisplay,
        fontHud: normalizeFontFamilyName(kit.fontHud || DEFAULT_SETTINGS.fontHud) || DEFAULT_SETTINGS.fontHud,
        fontInput: normalizeFontFamilyName(kit.fontInput || DEFAULT_SETTINGS.fontInput) || DEFAULT_SETTINGS.fontInput,
        fontTierlist: normalizeFontFamilyName(kit.fontTierlist || kit.fontDisplay || DEFAULT_SETTINGS.fontTierlist) || DEFAULT_SETTINGS.fontTierlist,
      };
    },

    isKitActive(kit) {
      if (!kit) return false;
      const p = kit.palette || {};
      const norm = (val) => (val || '').trim().toLowerCase();
      const currentAccent = norm(this.accentColor);
      const kitAccent = norm(kit.color || p.accent);
      const currentSec = norm(this.secondaryColor);
      const kitSec = norm(p.secondary || kit.secondaryColor);
      const currentTert = norm(this.tertiaryColor);
      const kitTert = norm(p.tertiary || kit.tertiaryColor);
      const currentGlow = norm(this.glowColor);
      const kitGlow = norm(p.glow || kit.glowColor);
      const currentSurf = norm(this.surfaceColor);
      const kitSurf = norm(p.surface || kit.surfaceColor);
      const currentBorder = norm(this.borderColor);
      const kitBorder = norm(p.border || kit.borderColor);
      const currentDisp = norm(this.fontDisplay);
      const kitDisp = norm(kit.fontDisplay || kit.font);
      const currentHud = norm(this.fontHud);
      const kitHud = norm(kit.fontHud);
      const currentInput = norm(this.fontInput);
      const kitInput = norm(kit.fontInput);
      const currentTier = norm(this.fontTierlist);
      const kitTier = norm(kit.fontTierlist);
      const currentCorner = norm(this.cornerStyle || 'rounded');
      const kitCorner = norm(kit.cornerStyle);
      const currentDensity = norm(this.density || 'normal');
      const kitDensity = norm(kit.density);

      if (currentAccent !== kitAccent) return false;
      if (kitSec && currentSec !== kitSec) return false;
      if (kitTert && currentTert !== kitTert) return false;
      if (kitGlow && currentGlow !== kitGlow) return false;
      if (kitSurf && currentSurf !== kitSurf) return false;
      if (kitBorder && currentBorder !== kitBorder) return false;
      if (kitDisp && currentDisp !== kitDisp) return false;
      if (kitHud && currentHud !== kitHud) return false;
      if (kitInput && currentInput !== kitInput) return false;
      if (kitTier && currentTier !== kitTier) return false;
      if (kitCorner && currentCorner !== kitCorner) return false;
      if (kitDensity && currentDensity !== kitDensity) return false;
      if (kit.glowMode !== undefined && norm(this.glowMode || 'medium') !== norm(kit.glowMode)) return false;
      if (kit.borderWidth !== undefined && Number(this.borderWidth || 1) !== Number(kit.borderWidth)) return false;
      if (kit.fontWeightDisplay !== undefined && String(this.fontWeightDisplay || '600') !== String(kit.fontWeightDisplay)) return false;
      if (kit.fontWeightHud !== undefined && String(this.fontWeightHud || '500') !== String(kit.fontWeightHud)) return false;
      if (kit.fontWeightInput !== undefined && String(this.fontWeightInput || '400') !== String(kit.fontWeightInput)) return false;
      if (kit.fontWeightTierlist !== undefined && String(this.fontWeightTierlist || '900') !== String(kit.fontWeightTierlist)) return false;
      if (kit.disableGlowEffects !== undefined && Boolean(this.disableGlowEffects) !== Boolean(kit.disableGlowEffects)) return false;
      if (kit.disableCustomColors !== undefined && Boolean(this.disableCustomColors) !== Boolean(kit.disableCustomColors)) return false;
      return true;
    },

    hexToRgb(hex) {
      return parseHexRgb(hex);
    },

    // ── Fondo del Panel Principal (Dashboard) ───────────────────
    async loadDashboardBgSettings() {
      const parsed = ls.getJSON('superficha_dashboard_bg_settings');
      if (parsed && !containsMediaBlobRefs(parsed)) {
        this._applyDashboardBgSettings(parsed);
      }
      try {
        if (db && db.meta) {
          const entry = await db.meta.get('superficha_dashboard_bg_settings');
          if (entry && entry.value) {
            const hydrated = JSON.parse(JSON.stringify(entry.value));
            await hydrateMediaBlobs(hydrated);
            this._applyDashboardBgSettings(hydrated);
          }
        }
      } catch (e) {
        console.warn('[settings] Error cargando fondo del Dashboard desde IndexedDB:', e);
      }
    },

    _applyDashboardBgSettings(parsed) {
      if (!parsed || typeof parsed !== 'object') return;
      if (parsed.dashboardBgMode) this.dashboardBgMode = parsed.dashboardBgMode;
      if (parsed.dashboardBgUrl !== undefined) this.dashboardBgUrl = parsed.dashboardBgUrl;
      if (parsed.dashboardBgTransform !== undefined) this.dashboardBgTransform = parsed.dashboardBgTransform;
      if (parsed.dashboardBgBlur !== undefined) this.dashboardBgBlur = Number(parsed.dashboardBgBlur);
      if (parsed.dashboardBgOpacity !== undefined) this.dashboardBgOpacity = Number(parsed.dashboardBgOpacity);
      if (parsed.dashboardBgZoom !== undefined) this.dashboardBgZoom = Number(parsed.dashboardBgZoom);
      if (parsed.dashboardBgPosX !== undefined) this.dashboardBgPosX = Number(parsed.dashboardBgPosX);
      if (parsed.dashboardBgPosY !== undefined) this.dashboardBgPosY = Number(parsed.dashboardBgPosY);
    },

    _dashboardBgSaveTimer: null,
    saveDashboardBgSettings(immediate = false) {
      if (immediate) {
        if (this._dashboardBgSaveTimer) clearTimeout(this._dashboardBgSaveTimer);
        this._dashboardBgSaveTimer = null;
        this._doSaveDashboardBgSettings();
        return;
      }
      if (this._dashboardBgSaveTimer) clearTimeout(this._dashboardBgSaveTimer);
      this._dashboardBgSaveTimer = setTimeout(() => {
        this._dashboardBgSaveTimer = null;
        this._doSaveDashboardBgSettings();
      }, 300);
    },

    async _doSaveDashboardBgSettings() {
      const toSave = {
        dashboardBgMode: this.dashboardBgMode,
        dashboardBgUrl: this.dashboardBgUrl,
        dashboardBgTransform: this.dashboardBgTransform || '',
        dashboardBgBlur: this.dashboardBgBlur,
        dashboardBgOpacity: this.dashboardBgOpacity,
        dashboardBgZoom: this.dashboardBgZoom ?? 100,
        dashboardBgPosX: this.dashboardBgPosX ?? 50,
        dashboardBgPosY: this.dashboardBgPosY ?? 50,
      };

      // 1. Guardar en localStorage solo versión ligera (nunca ObjectURLs ni Data URLs pesadas)
      try {
        const isTransientOrHeavy =
          typeof toSave.dashboardBgUrl === 'string' &&
          (toSave.dashboardBgUrl.startsWith('blob:') ||
            (toSave.dashboardBgUrl.startsWith('data:') && toSave.dashboardBgUrl.length > 250000));
        const lsCopy = isTransientOrHeavy ? { ...toSave, dashboardBgUrl: '' } : toSave;
        ls.setJSON('superficha_dashboard_bg_settings', lsCopy);
      } catch (_) {}

      // 2. Guardar en IndexedDB externalizando la imagen/GIF como Blob binario
      try {
        if (db && db.meta) {
          const dehydrated = JSON.parse(JSON.stringify(toSave));
          const swaps = new Map();
          await dehydrateMediaBlobs(dehydrated, { collectSwaps: swaps });
          await db.meta.put({
            key: 'superficha_dashboard_bg_settings',
            value: dehydrated,
            updatedAt: Date.now()
          });
          if (swaps.size > 0 && typeof this.dashboardBgUrl === 'string' && swaps.has(this.dashboardBgUrl)) {
            this.dashboardBgUrl = swaps.get(this.dashboardBgUrl);
          }
        }
      } catch (e) {
        console.warn('[settings] Error guardando fondo del dashboard en IndexedDB:', e);
      }
    },

    getDashboardBgStyle() {
      const blur = this.dashboardBgBlur || 0;
      if (this.dashboardBgTransform) {
        return `${this.dashboardBgTransform} filter: blur(${blur}px);`;
      }
      const zoom = Math.max(1, (this.dashboardBgZoom ?? 100) / 100);
      const x = Math.max(0, Math.min(100, this.dashboardBgPosX ?? 50));
      const y = Math.max(0, Math.min(100, this.dashboardBgPosY ?? 50));
      return `filter: blur(${blur}px); transform: scale(${zoom}); transform-origin: ${x}% ${y}%; object-position: ${x}% ${y}%;`;
    },

    resetDashboardBgFrame() {
      this.dashboardBgTransform = '';
      this.dashboardBgZoom = 100;
      this.dashboardBgPosX = 50;
      this.dashboardBgPosY = 50;
      this.saveDashboardBgSettings();
      Alpine.store('app')?.toast?.('Encuadre de fondo restablecido a valores centrales.', 'info');
    },

    openCropperForDashboard() {
      if (!this.dashboardBgUrl) {
        Alpine.store('app')?.toast('Primero debes subir una imagen o GIF.', 'info');
        return;
      }
      Alpine.store('app').openCropper(this.dashboardBgUrl, 'bg_dashboard');
    },

    async processCroppedDashboardBg(file) {
      try {
        const { dataUrl, compressedKB } = await compressImageWithStats(file, 1920, 1080);
        this.dashboardBgUrl = dataUrl;
        this.dashboardBgTransform = '';
        this.dashboardBgMode = 'custom';
        this.dashboardBgPosX = 50;
        this.dashboardBgPosY = 50;
        this.dashboardBgZoom = 100;
        this.saveDashboardBgSettings();
        Alpine.store('app').toast(`Fondo del Panel ajustado y guardado (${compressedKB}KB WebP).`, 'success');
      } catch (e) {
        console.error(e);
        Alpine.store('app').toast('Error al procesar fondo del panel.', 'error');
      }
    },

    async processCroppedDashboardBgGif(dataUrl, cssTransform) {
      this.dashboardBgUrl = dataUrl;
      this.dashboardBgTransform = cssTransform;
      this.dashboardBgMode = 'custom';
      this.saveDashboardBgSettings();
      Alpine.store('app').toast('Fondo GIF del Panel configurado con encuadre visual.', 'success');
    },

    uploadDashboardBgImage(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      this.handleEnvBgFile('dashboard', file);
      event.target.value = '';
    },

    removeDashboardBgImage() {
      this.dashboardBgUrl = '';
      this.dashboardBgTransform = '';
      if (this.dashboardBgMode === 'custom') {
        this.dashboardBgMode = 'pattern';
      }
      this.saveDashboardBgSettings();
      Alpine.store('app').toast('Fondo personalizado del Panel eliminado.', 'info');
    },

    // ── Fondo de la Tier List ──────────────────────
    async loadTierlistBgSettings() {
      const parsed = ls.getJSON('superficha_tierlist_bg_settings');
      if (parsed && !containsMediaBlobRefs(parsed)) {
        this._applyTierlistBgSettings(parsed);
      }
      try {
        if (db && db.meta) {
          const entry = await db.meta.get('superficha_tierlist_bg_settings');
          if (entry && entry.value) {
            const hydrated = JSON.parse(JSON.stringify(entry.value));
            await hydrateMediaBlobs(hydrated);
            this._applyTierlistBgSettings(hydrated);
          }
        }
      } catch (e) {
        console.warn('[settings] Error cargando fondo de Tier List desde IndexedDB:', e);
      }
    },

    _applyTierlistBgSettings(parsed) {
      if (!parsed || typeof parsed !== 'object') return;
      if (parsed.tierlistBgMode) this.tierlistBgMode = parsed.tierlistBgMode;
      if (parsed.tierlistBgUrl !== undefined) this.tierlistBgUrl = parsed.tierlistBgUrl;
      if (parsed.tierlistBgTransform !== undefined) this.tierlistBgTransform = parsed.tierlistBgTransform;
      if (parsed.tierlistBgBlur !== undefined) this.tierlistBgBlur = Number(parsed.tierlistBgBlur);
      if (parsed.tierlistBgOpacity !== undefined) this.tierlistBgOpacity = Number(parsed.tierlistBgOpacity);
      if (parsed.tierlistBgZoom !== undefined) this.tierlistBgZoom = Number(parsed.tierlistBgZoom);
      if (parsed.tierlistBgPosX !== undefined) this.tierlistBgPosX = Number(parsed.tierlistBgPosX);
      if (parsed.tierlistBgPosY !== undefined) this.tierlistBgPosY = Number(parsed.tierlistBgPosY);
    },

    _tierlistBgSaveTimer: null,
    saveTierlistBgSettings(immediate = false) {
      if (immediate) {
        if (this._tierlistBgSaveTimer) clearTimeout(this._tierlistBgSaveTimer);
        this._tierlistBgSaveTimer = null;
        this._doSaveTierlistBgSettings();
        return;
      }
      if (this._tierlistBgSaveTimer) clearTimeout(this._tierlistBgSaveTimer);
      this._tierlistBgSaveTimer = setTimeout(() => {
        this._tierlistBgSaveTimer = null;
        this._doSaveTierlistBgSettings();
      }, 300);
    },

    async _doSaveTierlistBgSettings() {
      const toSave = {
        tierlistBgMode: this.tierlistBgMode,
        tierlistBgUrl: this.tierlistBgUrl,
        tierlistBgTransform: this.tierlistBgTransform || '',
        tierlistBgBlur: this.tierlistBgBlur,
        tierlistBgOpacity: this.tierlistBgOpacity,
        tierlistBgZoom: this.tierlistBgZoom ?? 100,
        tierlistBgPosX: this.tierlistBgPosX ?? 50,
        tierlistBgPosY: this.tierlistBgPosY ?? 50,
      };

      // 1. Guardar en localStorage solo versión ligera (nunca ObjectURLs ni Data URLs pesadas)
      try {
        const isTransientOrHeavy =
          typeof toSave.tierlistBgUrl === 'string' &&
          (toSave.tierlistBgUrl.startsWith('blob:') ||
            (toSave.tierlistBgUrl.startsWith('data:') && toSave.tierlistBgUrl.length > 250000));
        const lsCopy = isTransientOrHeavy ? { ...toSave, tierlistBgUrl: '' } : toSave;
        ls.setJSON('superficha_tierlist_bg_settings', lsCopy);
      } catch (_) {}

      // 2. Guardar en IndexedDB externalizando la imagen/GIF como Blob binario
      try {
        if (db && db.meta) {
          const dehydrated = JSON.parse(JSON.stringify(toSave));
          const swaps = new Map();
          await dehydrateMediaBlobs(dehydrated, { collectSwaps: swaps });
          await db.meta.put({
            key: 'superficha_tierlist_bg_settings',
            value: dehydrated,
            updatedAt: Date.now()
          });
          if (swaps.size > 0 && typeof this.tierlistBgUrl === 'string' && swaps.has(this.tierlistBgUrl)) {
            this.tierlistBgUrl = swaps.get(this.tierlistBgUrl);
          }
        }
      } catch (e) {
        console.warn('[settings] Error guardando fondo de tierlist en IndexedDB:', e);
      }
    },

    getTierlistBgStyle() {
      const blur = this.tierlistBgBlur || 0;
      if (this.tierlistBgTransform) {
        return `${this.tierlistBgTransform} filter: blur(${blur}px);`;
      }
      const zoom = Math.max(1, (this.tierlistBgZoom ?? 100) / 100);
      const x = Math.max(0, Math.min(100, this.tierlistBgPosX ?? 50));
      const y = Math.max(0, Math.min(100, this.tierlistBgPosY ?? 50));
      return `filter: blur(${blur}px); transform: scale(${zoom}); transform-origin: ${x}% ${y}%; object-position: ${x}% ${y}%;`;
    },

    resetTierlistBgFrame() {
      this.tierlistBgTransform = '';
      this.tierlistBgZoom = 100;
      this.tierlistBgPosX = 50;
      this.tierlistBgPosY = 50;
      this.saveTierlistBgSettings();
      Alpine.store('app')?.toast?.('Encuadre de fondo de Tier List restablecido a valores centrales.', 'info');
    },

    openCropperForTierlist() {
      if (!this.tierlistBgUrl) {
        Alpine.store('app')?.toast('Primero debes subir una imagen o GIF.', 'info');
        return;
      }
      Alpine.store('app').openCropper(this.tierlistBgUrl, 'bg_tierlist');
    },

    async processCroppedTierlistBg(file) {
      try {
        const { dataUrl, compressedKB } = await compressImageWithStats(file, 1920, 1080);
        this.tierlistBgUrl = dataUrl;
        this.tierlistBgTransform = '';
        this.tierlistBgMode = 'custom';
        this.tierlistBgPosX = 50;
        this.tierlistBgPosY = 50;
        this.tierlistBgZoom = 100;
        this.saveTierlistBgSettings();
        Alpine.store('app').toast(`Fondo de Tier List ajustado y guardado (${compressedKB}KB WebP).`, 'success');
      } catch (e) {
        console.error(e);
        Alpine.store('app').toast('Error al procesar fondo de tier list.', 'error');
      }
    },

    async processCroppedTierlistBgGif(dataUrl, cssTransform) {
      this.tierlistBgUrl = dataUrl;
      this.tierlistBgTransform = cssTransform;
      this.tierlistBgMode = 'custom';
      this.saveTierlistBgSettings();
      Alpine.store('app').toast('Fondo GIF de Tier List configurado con encuadre visual.', 'success');
    },

    uploadTierlistBgImage(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      this.handleEnvBgFile('tierlist', file);
      event.target.value = '';
    },

    removeTierlistBgImage() {
      this.tierlistBgUrl = '';
      this.tierlistBgTransform = '';
      if (this.tierlistBgMode === 'custom') {
        this.tierlistBgMode = 'pattern';
      }
      this.saveTierlistBgSettings();
      Alpine.store('app')?.toast?.('Fondo personalizado de Tier List eliminado.', 'info');
    },

    // ── Acciones Globales de Entorno y Fondo ─────────────────────
    isAnimatedBg(url) {
      return isAnimatedBgUrl(url);
    },

    isVideoBg(url) {
      return isMediaVideoUrl(url);
    },

    isSpecialBg(url) {
      return isAnimatedBgUrl(url) || isMediaVideoUrl(url);
    },

    unlockAnimatedBgsSecret(surface = 'dashboard') {
      const wasUnlocked = !!this.unlockedAnimatedBgs;
      this.unlockedAnimatedBgs = true;
      try {
        ls.set('superficha_secret_animated_bgs', '1');
      } catch (_) {}

      // Devolver luz al visor para que pueda ver la galería recién descubierta
      if (surface === 'dashboard') {
        if (this.dashboardBgOpacity >= 95) this.dashboardBgOpacity = 40;
        if (this.dashboardBgBlur >= 25) this.dashboardBgBlur = 0;
        this.saveDashboardBgSettings(true);
      } else if (surface === 'tierlist') {
        if (this.tierlistBgOpacity >= 95) this.tierlistBgOpacity = 40;
        if (this.tierlistBgBlur >= 25) this.tierlistBgBlur = 0;
        this.saveTierlistBgSettings(true);
      } else if (surface === 'character') {
        const charStore = Alpine.store('characters');
        if (charStore?.active) {
          if ((charStore.active.presentation?.background?.scrim ?? 20) >= 95) {
            charStore.updateBackgroundScrim(30);
          }
          if ((charStore.active.presentation?.background?.blur || 0) >= 25) {
            charStore.updateBackgroundBlur(0);
          }
        }
      }

      if (!wasUnlocked) {
        Alpine.store('app')?.toast?.('Señal sintonizada: Galería de Fondos Animados desbloqueada ✦', 'success');
      }
    },

    applyAnimatedBgToPanel(panel, animKey) {
      const preset = (this.animatedBgPresets || []).find((item) => item.key === animKey);
      if (!preset) return;

      if (panel === 'dashboard') {
        this.dashboardBgMode = 'custom';
        this.dashboardBgUrl = preset.id;
        this.dashboardBgTransform = '';
        this.dashboardBgBlur = preset.defaultBlur;
        this.dashboardBgOpacity = preset.defaultOpacity;
        this.dashboardBgZoom = 100;
        this.dashboardBgPosX = 50;
        this.dashboardBgPosY = 50;
        this.saveDashboardBgSettings(true);
      } else if (panel === 'tierlist') {
        this.tierlistBgMode = 'custom';
        this.tierlistBgUrl = preset.id;
        this.tierlistBgTransform = '';
        this.tierlistBgBlur = preset.defaultBlur;
        this.tierlistBgOpacity = preset.defaultOpacity;
        this.tierlistBgZoom = 100;
        this.tierlistBgPosX = 50;
        this.tierlistBgPosY = 50;
        this.saveTierlistBgSettings(true);
      } else if (panel === 'character') {
        const charStore = Alpine.store('characters');
        if (!charStore || !charStore.active) {
          Alpine.store('app')?.toast?.('Primero selecciona un personaje para asignarle un fondo.', 'info');
          return;
        }
        charStore.updateBackgroundMode('custom');
        charStore.setBackgroundUrl(preset.id);
        charStore.updateBackgroundBlur(preset.defaultBlur);
        charStore.updateBackgroundScrim(preset.defaultOpacity);
        charStore.updateBackgroundZoom(100);
        charStore.updateBackgroundPosX(50);
        charStore.updateBackgroundPosY(50);
      }
      Alpine.store('app')?.toast?.(`Fondo animado "${preset.name}" aplicado.`, 'info');
    },

    triggerEnvBgUpload(surface) {
      if (surface === 'character' && !Alpine.store('characters')?.active) {
        Alpine.store('app')?.toast?.('Primero selecciona un personaje para asignarle un fondo.', 'info');
        return;
      }
      const idMap = {
        dashboard: 'dashboard-bg-upload',
        tierlist: 'tierlist-bg-upload',
        character: 'char-bg-upload'
      };
      const input = document.getElementById(idMap[surface]);
      if (input) input.click();
    },

    _probeVideoFileMetadata(file) {
      return new Promise((resolve, reject) => {
        if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
          reject(new Error('Entorno sin soporte de video.'));
          return;
        }
        const tempUrl = URL.createObjectURL(file);
        const v = document.createElement('video');
        v.preload = 'metadata';
        v.muted = true;
        const cleanup = () => {
          v.onloadedmetadata = null;
          v.onerror = null;
          try { v.removeAttribute('src'); v.load(); } catch (_) {}
          try { URL.revokeObjectURL(tempUrl); } catch (_) {}
        };
        const timeoutId = setTimeout(() => {
          cleanup();
          reject(new Error('No se pudo leer el video a tiempo.'));
        }, 6000);
        v.onloadedmetadata = () => {
          clearTimeout(timeoutId);
          const meta = {
            duration: Number.isFinite(v.duration) ? v.duration : 0,
            width: v.videoWidth || 0,
            height: v.videoHeight || 0
          };
          cleanup();
          resolve(meta);
        };
        v.onerror = () => {
          clearTimeout(timeoutId);
          cleanup();
          reject(new Error('Formato de video no reproducible por este navegador.'));
        };
        v.src = tempUrl;
      });
    },

    async processVideoBgFile(surface, file) {
      const app = Alpine.store('app');
      const nameLower = (file?.name || '').toLowerCase();
      const mimeLower = (file?.type || '').toLowerCase();
      const isMp4OrWebm =
        mimeLower === 'video/mp4' ||
        mimeLower === 'video/webm' ||
        nameLower.endsWith('.mp4') ||
        nameLower.endsWith('.webm');

      if (!isMp4OrWebm) {
        app?.toast?.('Solo se permiten videos ligeros .mp4 o .webm.', 'warning');
        return;
      }

      const MAX_BYTES = 12 * 1024 * 1024; // 12 MB
      if (file.size > MAX_BYTES) {
        const mb = (file.size / (1024 * 1024)).toFixed(1);
        app?.toast?.(`Video demasiado pesado (${mb} MB). Máximo permitido: 12 MB.`, 'warning');
        return;
      }

      if (surface === 'character' && !Alpine.store('characters')?.active) {
        app?.toast?.('Primero selecciona un personaje para asignarle un fondo.', 'info');
        return;
      }

      let meta;
      try {
        meta = await this._probeVideoFileMetadata(file);
      } catch (err) {
        app?.toast?.(err?.message || 'No se pudo cargar este video.', 'error');
        return;
      }

      const MAX_SECONDS = 25;
      if (meta.duration > MAX_SECONDS) {
        app?.toast?.(`El video dura ${Math.ceil(meta.duration)}s (máx. ${MAX_SECONDS}s). Usa un bucle corto.`, 'warning');
        return;
      }

      if (meta.width > 1920 || meta.height > 1080) {
        app?.toast?.(`Resolución muy alta (${meta.width}×${meta.height}). Máximo: 1920×1080 (1080p).`, 'warning');
        return;
      }

      const finalMime = mimeLower === 'video/webm' || nameLower.endsWith('.webm') ? 'video/webm' : 'video/mp4';
      const stored = await storeFileAsBlob(file, finalMime);
      if (!stored?.objectUrl) {
        app?.toast?.('No se pudo guardar el video en almacenamiento local (IndexedDB).', 'error');
        return;
      }

      if (surface === 'dashboard') {
        this.dashboardBgMode = 'custom';
        this.dashboardBgUrl = stored.objectUrl;
        this.dashboardBgTransform = '';
        this.dashboardBgZoom = 100;
        this.dashboardBgPosX = 50;
        this.dashboardBgPosY = 50;
        this.saveDashboardBgSettings(true);
      } else if (surface === 'tierlist') {
        this.tierlistBgMode = 'custom';
        this.tierlistBgUrl = stored.objectUrl;
        this.tierlistBgTransform = '';
        this.tierlistBgZoom = 100;
        this.tierlistBgPosX = 50;
        this.tierlistBgPosY = 50;
        this.saveTierlistBgSettings(true);
      } else if (surface === 'character') {
        const charStore = Alpine.store('characters');
        if (charStore?.active) {
          charStore.updateBackgroundMode('custom');
          charStore.setBackgroundUrl(stored.objectUrl);
          if (charStore.active.presentation?.background) {
            charStore.active.presentation.background.transform = '';
          }
          charStore.updateBackgroundZoom(100);
          charStore.updateBackgroundPosX(50);
          charStore.updateBackgroundPosY(50);
        }
      }

      const mbOk = (stored.size / (1024 * 1024)).toFixed(1);
      app?.toast?.(`Fondo en video aplicado (${mbOk} MB · ${Math.max(1, Math.round(meta.duration))}s).`, 'success');
    },

    handleEnvBgFile(surface, file) {
      if (!file) return;
      const mimeLower = (file.type || '').toLowerCase();
      const nameLower = (file.name || '').toLowerCase();
      const isVideoFile =
        mimeLower.startsWith('video/') ||
        nameLower.endsWith('.mp4') ||
        nameLower.endsWith('.webm');

      if (isVideoFile) {
        if (!this.unlockedVideoBg) {
          this._videoDragAttempts = (this._videoDragAttempts || 0) + 1;
          if (this._videoDragAttempts === 1) {
            Alpine.store('app')?.toast?.('Ey, esto es solo para imágenes o GIFs.', 'warning');
            return;
          }
          if (this._videoDragAttempts === 2) {
            Alpine.store('app')?.toast?.('En serio, no insistas, no reproduzco videos…', 'warning');
            return;
          }
          this.unlockedVideoBg = true;
          try {
            ls.set('superficha_secret_video_bg', '1');
          } catch (_) {}
          Alpine.store('app')?.toast?.('Ok, tu ganas... ya deja de molestar!!', 'success');
        }
        this.processVideoBgFile(surface, file);
        return;
      }

      if (!mimeLower.startsWith('image/')) {
        Alpine.store('app')?.toast?.('Selecciona o arrastra un archivo de imagen o GIF válido.', 'warning');
        return;
      }
      if (surface === 'character') {
        if (!Alpine.store('characters')?.active) {
          Alpine.store('app')?.toast?.('Primero selecciona un personaje para asignarle un fondo.', 'info');
          return;
        }
        Alpine.store('app')?.openCropper?.(file, 'bg_character');
        return;
      }
      if (surface === 'tierlist') {
        Alpine.store('app')?.openCropper?.(file, 'bg_tierlist');
        return;
      }
      Alpine.store('app')?.openCropper?.(file, 'bg_dashboard');
    },

    handleEnvBgDrop(surface, event) {
      const file = event?.dataTransfer?.files?.[0];
      if (!file) return;
      this.handleEnvBgFile(surface, file);
    },

    handleEnvBgPaste(surface, event) {
      const items = event?.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            this.handleEnvBgFile(surface, file);
          }
          return;
        }
      }
    },

    cloneDashboardBgToAll() {
      const charStore = Alpine.store('characters');
      const dynamicFallbackUrl =
        charStore?.active?.presentation?.background?.image ||
        charStore?.active?.basics?.bannerDataUrl ||
        '';
      const resolvedUrl =
        this.dashboardBgMode === 'dynamic'
          ? (dynamicFallbackUrl || this.dashboardBgUrl)
          : this.dashboardBgUrl;
      const resolvedMode =
        this.dashboardBgMode === 'dynamic'
          ? (resolvedUrl ? 'custom' : 'pattern')
          : this.dashboardBgMode;

      // 1. Tier List
      this.tierlistBgMode = resolvedMode;
      this.tierlistBgUrl = resolvedUrl;
      this.tierlistBgBlur = this.dashboardBgBlur;
      this.tierlistBgOpacity = this.dashboardBgOpacity;
      this.tierlistBgZoom = this.dashboardBgZoom ?? 100;
      this.tierlistBgPosX = this.dashboardBgPosX ?? 50;
      this.tierlistBgPosY = this.dashboardBgPosY ?? 50;
      this.saveTierlistBgSettings(true);

      // 2. Personaje Activo (si hay)
      if (charStore && charStore.active) {
        if (!charStore.active.presentation) charStore.active.presentation = {};
        if (!charStore.active.presentation.background) charStore.active.presentation.background = {};
        charStore.active.presentation.background.mode = resolvedMode;
        charStore.active.presentation.background.image = resolvedUrl;
        charStore.active.presentation.background.blur = this.dashboardBgBlur;
        charStore.active.presentation.background.scrim = this.dashboardBgOpacity;
        charStore.active.presentation.background.zoom = this.dashboardBgZoom ?? 100;
        charStore.active.presentation.background.posX = this.dashboardBgPosX ?? 50;
        charStore.active.presentation.background.posY = this.dashboardBgPosY ?? 50;
        charStore.scheduleAutoSave();
      }

      const targetText = charStore?.active ? 'Tier List y ficha seleccionada' : 'Tier List';
      Alpine.store('app')?.toast?.(`Fondo del Panel aplicado a ${targetText}.`, 'success');
    },

    applyPresetToPanel(panel, presetKey) {
      const p = (this.envBgPresets || []).find((item) => item.key === presetKey);
      if (!p) return;

      if (panel === 'dashboard') {
        this.dashboardBgMode = 'custom';
        this.dashboardBgUrl = p.url;
        this.dashboardBgTransform = '';
        this.dashboardBgBlur = p.blur;
        this.dashboardBgOpacity = p.scrim;
        this.dashboardBgZoom = p.zoom;
        this.dashboardBgPosX = p.posX;
        this.dashboardBgPosY = p.posY;
        this.saveDashboardBgSettings(true);
      } else if (panel === 'tierlist') {
        this.tierlistBgMode = 'custom';
        this.tierlistBgUrl = p.url;
        this.tierlistBgTransform = '';
        this.tierlistBgBlur = p.blur;
        this.tierlistBgOpacity = p.scrim;
        this.tierlistBgZoom = p.zoom;
        this.tierlistBgPosX = p.posX;
        this.tierlistBgPosY = p.posY;
        this.saveTierlistBgSettings(true);
      } else if (panel === 'character') {
        const charStore = Alpine.store('characters');
        if (!charStore || !charStore.active) {
          Alpine.store('app')?.toast?.('Primero selecciona un personaje para asignarle un fondo.', 'info');
          return;
        }
        charStore.updateBackgroundMode('custom');
        charStore.setBackgroundUrl(p.url);
        charStore.updateBackgroundBlur(p.blur);
        charStore.updateBackgroundScrim(p.scrim);
        charStore.updateBackgroundZoom(p.zoom);
        charStore.updateBackgroundPosX(p.posX);
        charStore.updateBackgroundPosY(p.posY);
      }
      Alpine.store('app')?.toast?.(`Fondo "${p.name}" aplicado.`, 'info');
    },

    resetAllBackgrounds() {
      this.dashboardBgMode = 'pattern';
      this.dashboardBgUrl = '';
      this.dashboardBgBlur = 0;
      this.dashboardBgOpacity = 60;
      this.dashboardBgZoom = 100;
      this.dashboardBgPosX = 50;
      this.dashboardBgPosY = 50;
      this.saveDashboardBgSettings(true);

      this.tierlistBgMode = 'pattern';
      this.tierlistBgUrl = '';
      this.tierlistBgBlur = 0;
      this.tierlistBgOpacity = 60;
      this.tierlistBgZoom = 100;
      this.tierlistBgPosX = 50;
      this.tierlistBgPosY = 50;
      this.saveTierlistBgSettings(true);

      const charStore = Alpine.store('characters');
      if (charStore && charStore.active) {
        charStore.updateBackgroundMode('pattern');
        charStore.removeBackgroundImage();
        charStore.resetBackgroundFrame();
      }
      Alpine.store('app')?.toast?.('Fondos del Panel, Tier List y ficha seleccionada restablecidos a Cuadrícula simple.', 'info');
    },

    // ── Control Global de Placeholders ───────────────────────────
    toggleShowPlaceholders() {
      this.showPlaceholders = !this.showPlaceholders;
      this.saveShowPlaceholders();
    },

    saveShowPlaceholders() {
      ls.setJSON('superficha_show_placeholders', this.showPlaceholders);
      this.saveGlobalSettings();
      const appStore = Alpine.store('app');
      if (appStore && typeof appStore.toast === 'function') {
        appStore.toast(
          this.showPlaceholders ? 'Textos de ejemplo (Placeholders) activados.' : 'Textos de ejemplo (Placeholders) ocultados.',
          'info'
        );
      }
      this.applyPlaceholderSettings();
    },

    applyPlaceholderSettings() {
      if (typeof document === 'undefined') return;
      const val = this.showPlaceholders ? 'true' : 'false';
      if (document.documentElement) {
        document.documentElement.setAttribute('data-show-placeholders', val);
      }
      if (document.body) {
        document.body.setAttribute('data-show-placeholders', val);
      }
    }
  });
}
