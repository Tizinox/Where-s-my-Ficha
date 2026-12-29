/**
 * @file src/ui/views/settings/index.ts
 * Vista principal de Configuración estilo Discord / Notion (Menú lateral + 1 columna).
 */

import { type SettingsNavItemConfig, escapeHtmlAttr, renderSettingsNavItem } from '@ui/components/uiPrimitives';
import { t } from '@core/i18n/index.ts';
import { renderSettingsIdentity } from './settingsIdentity';
import { renderSettingsPresets } from './settingsPresets';
import { renderSettingsEnvironment } from './settingsEnvironment';
import { renderSettingsEmojis } from './settingsEmojis';
import { renderSettingsData } from './settingsData';
import { renderSettingsExtras } from './settingsExtras';
import { renderSettingsSystem } from './settingsSystem';
import { renderSettingsCredits } from './settingsCredits';

interface SettingsNavGroup {
  sectionLabel: string;
  items: SettingsNavItemConfig[];
}

function getSettingsNavGroups(): SettingsNavGroup[] {
  return [
    {
      sectionLabel: t('settings.groups.personalization'),
      items: [
        { subTab: 'presets', icon: 'sparkles', label: t('settings.tabs.presets') },
        { subTab: 'identity', icon: 'layout-template', label: t('settings.tabs.identity') },
        { subTab: 'environment', icon: 'image', label: t('settings.tabs.environment') },
      ],
    },
    {
      sectionLabel: t('settings.groups.contentAndData'),
      items: [
        { subTab: 'emojis', icon: 'smile', label: t('settings.tabs.emojis') },
        { subTab: 'data', icon: 'database', label: t('settings.tabs.data') },
      ],
    },
    {
      sectionLabel: t('settings.groups.application'),
      items: [
        { subTab: 'extras', icon: 'trophy', label: t('settings.tabs.extras') },
        { subTab: 'system', icon: 'cpu', label: t('settings.tabs.system') },
        { subTab: 'credits', icon: 'heart-handshake', label: t('settings.tabs.credits') },
      ],
    },
  ];
}

const SETTINGS_PANELS = [
  { subTab: 'presets', render: renderSettingsPresets },
  { subTab: 'identity', render: renderSettingsIdentity },
  { subTab: 'environment', render: renderSettingsEnvironment },
  { subTab: 'emojis', render: renderSettingsEmojis },
  { subTab: 'data', render: renderSettingsData },
  { subTab: 'extras', render: renderSettingsExtras },
  { subTab: 'system', render: renderSettingsSystem },
  { subTab: 'credits', render: renderSettingsCredits },
] as const;

function renderSettingsSidebar(): string {
  const navGroupsHtml = getSettingsNavGroups()
    .map(
      (group) => `
            <div class="wiki-settings-nav-label">${group.sectionLabel}</div>${group.items.map(renderSettingsNavItem).join('')}`,
    )
    .join('\n');

  return `
        <aside class="wiki-settings-sidebar" aria-label="${escapeHtmlAttr(t('settings.sidebarAria'))}">
          <nav class="wiki-settings-nav" role="tablist">${navGroupsHtml}
          </nav>
        </aside>`;
}

export function renderSettingsView(): string {
  const panelsHtml = SETTINGS_PANELS.map(
    (panel) => `
          <div class="wiki-settings-panel" x-show="$store.settings.activeSubTab === '${panel.subTab}'">
            <template x-if="$store.settings.isSubTabVisited('${panel.subTab}')">
              <div>
                ${panel.render()}
              </div>
            </template>
          </div>`,
  ).join('\n');

  return `<!-- VISTA PRINCIPAL: CONFIGURACIÓN ESTILO DISCORD / NOTION -->
<main id="main-settings-view"
  x-show="$store.app.activeView === 'settings'"
  x-cloak
  @mousemove="window.settingsInteractiveGrid?.handlePointerMove($event)"
  @mousedown="window.settingsInteractiveGrid?.handlePointerDown($event)"
  @mouseup="window.settingsInteractiveGrid?.handlePointerUp()"
  @mouseleave="window.settingsInteractiveGrid?.handlePointerLeave()"
  @keydown.escape.window="if ($store.app.activeView === 'settings' && !$store.app.showTierlistAppearanceStudio && !$store.settings.showCustomFontsModal && !$store.app.showHotkeysModal) $store.settings.closeModal()"
  class="settings-fullscreen-view"
  role="region"
  aria-label="${escapeHtmlAttr(t('settings.ariaLabel'))}">

  <!-- Lienzo de cuadrícula interactiva reactiva al puntero (Configuración) -->
  <div id="settings-interactive-grid-container"
    x-show="$store.app.activeView === 'settings' && !$store.settings.disableSettingsInteractiveGrid"
    aria-hidden="true">
    <canvas id="settings-interactive-grid-canvas"></canvas>
  </div>

  <template x-if="$store.app.isViewVisited('settings')">
    <div class="wiki-shell">

      <!-- CABECERA SOBRIA -->
      <header class="wiki-settings-header">
        <div class="wiki-settings-title-group">
          <h1 class="wiki-settings-title">${t('settings.title')}</h1>
          <kbd class="wiki-settings-kbd">Ctrl + ,</kbd>
        </div>

        <button type="button"
          @click="$store.settings.closeModal()"
          class="wiki-flat-btn"
          aria-label="${escapeHtmlAttr(t('settings.backAria'))}">
          <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
          <span x-text="$store.app.previousView === 'tierlist' ? $store.i18n.t('settings.backToTierList') : ($store.app.previousView === 'editor' && $store.characters.active ? $store.i18n.t('settings.backToSheet') : $store.i18n.t('settings.backToDashboard'))"></span>
        </button>
      </header>

      <!-- CUERPO: MENÚ LATERAL + CONTENIDO -->
      <div class="wiki-settings-layout">
        ${renderSettingsSidebar()}

        <div class="wiki-settings-content">
          ${panelsHtml}

          <!-- Pie limpio: guardado automático real + restauración segura en 2 pasos -->
          <footer class="wiki-settings-footer"
            x-data="{
              confirmReset: false,
              _resetTimer: null,
              armReset() {
                this.confirmReset = true;
                if (this._resetTimer) clearTimeout(this._resetTimer);
                this._resetTimer = setTimeout(() => { this.confirmReset = false; }, 6000);
              },
              cancelReset() {
                this.confirmReset = false;
                if (this._resetTimer) clearTimeout(this._resetTimer);
              },
              runReset() {
                this.cancelReset();
                $store.settings.resetToDefault();
              }
            }">
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button"
                x-show="!confirmReset"
                @click="armReset()"
                class="wiki-flat-btn is-danger !px-0"
                title="${escapeHtmlAttr(t('settings.footer.resetVisualTitle'))}">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                <span>${t('settings.footer.resetVisual')}</span>
              </button>

              <template x-if="confirmReset">
                <div class="inline-flex items-center gap-2 flex-wrap">
                  <span class="text-xs" style="color: var(--wiki-text-muted);">${t('settings.footer.confirmResetQuestion')}</span>
                  <button type="button" @click="runReset()" class="wiki-flat-btn is-danger !px-2 font-semibold">
                    <i data-lucide="check" class="w-3.5 h-3.5"></i>
                    <span>${t('settings.footer.confirmResetYes')}</span>
                  </button>
                  <button type="button" @click="cancelReset()" class="wiki-flat-btn !px-2">
                    ${t('common.cancel')}
                  </button>
                </div>
              </template>
            </div>

            <div class="flex flex-wrap items-center gap-3 ml-auto">
              <span class="text-[11px] font-mono" style="color: var(--wiki-text-dim);">
                ${t('common.autoSaved')}
              </span>
              <span class="wiki-flat-divider"></span>
              <button type="button"
                @click="$store.settings.closeModal()"
                class="wiki-flat-btn is-primary">
                <i data-lucide="check" class="w-3.5 h-3.5"></i>
                <span>${t('common.done')}</span>
              </button>
            </div>
          </footer>
        </div>

      </div>
    </div>
  </template>
</main>`;
}
