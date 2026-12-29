/**
 * @file src/ui/views/sheetClassic.ts
 * Contenedor principal de Ficha Clásica (Rama main / Modular por 12 Pestañas).
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';
import { renderTabBasics } from '@ui/tabs/tabBasics';
import { renderTabBody } from '@ui/tabs/tabBody';
import { renderTabMind } from '@ui/tabs/tabMind';
import { renderTabSocial } from '@ui/tabs/tabSocial';
import { renderTabBeliefs } from '@ui/tabs/tabBeliefs';
import { renderTabPriorities } from '@ui/tabs/tabPriorities';
import { renderTabSkills } from '@ui/tabs/tabSkills';
import { renderTabWeapons } from '@ui/tabs/tabWeapons';
import { renderTabPower } from '@ui/tabs/tabPower';
import { renderTabExtras } from '@ui/tabs/tabExtras';
import { renderTabSteam } from '@ui/tabs/tabSteam';
import { renderTabCustom } from '@ui/tabs/tabCustom';

const CLASSIC_LAZY_TABS = [
  { id: 'body', render: renderTabBody },
  { id: 'mind', render: renderTabMind },
  { id: 'social', render: renderTabSocial },
  { id: 'beliefs', render: renderTabBeliefs },
  { id: 'priorities', render: renderTabPriorities },
  { id: 'skills', render: renderTabSkills },
  { id: 'weapons', render: renderTabWeapons },
  { id: 'power', render: renderTabPower },
  { id: 'extras', render: renderTabExtras },
  { id: 'steam', render: renderTabSteam },
] as const;

export function renderClassicSheet(): string {
  const lazyTabsHtml = CLASSIC_LAZY_TABS.map(
    (tab) => `
          <template x-if="$store.app.isTabVisited('${tab.id}')">
            <div class="contents">${tab.render()}</div>
          </template>`,
  ).join('');

  return `
        <div id="tab-content" class="min-h-[600px] min-h-[60vh] wiki-editorial-fields"
          @click="(() => { const lbl = $event.target?.closest?.('label.form-label'); if (!lbl) return; const sel = '.rich-text-editor, input.form-input, select.form-select, textarea.form-textarea:not([aria-hidden=&quot;true&quot;])'; const t = lbl.parentElement?.querySelector?.(sel) || lbl.parentElement?.parentElement?.querySelector?.(sel); if (t && typeof t.focus === 'function') t.focus(); })()"
          x-show="!$store.characters.loading && !$store.app.isSheetLoading" x-cloak>
          <!-- Encabezado de sección -->
          <div class="section-header-bar flex items-center justify-between gap-3 flex-wrap">
            <template x-for="tab in $store.app.activeTabObjects" :key="tab.id">
              <span x-show="$store.app.currentTab === tab.id">
                <h2 class="section-title">
                  <template x-if="tab.customIconUrl">
                    <span class="w-6 h-6 flex items-center justify-center shrink-0 overflow-hidden relative select-none">
                      <img :src="tab.customIconUrl" alt=""
                        :class="tab.customIconIsGif ? '' : 'w-full h-full object-contain'"
                        :style="tab.customIconIsGif ? (tab.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
                    </span>
                  </template>
                  <template x-if="!tab.customIconUrl">
                    <span :data-animate-icon="tab.icon" data-size="24" class="w-6 h-6 flex items-center justify-center shrink-0"
                      :style="tab.isCustom && tab.accentColor ? \`color: \${tab.accentColor};\` : ''"></span>
                  </template>
                  <span x-text="tab.isCustom ? tab.label : $store.i18n.t(\`sheet.tabNames.\${tab.id}\`, { defaultValue: tab.label })"></span>
                </h2>
              </span>
            </template>
            <div class="flex flex-wrap items-center gap-1.5 shrink-0 ml-auto">
              <button type="button"
                data-mobile-open-sections="true"
                @click="$store.app.openMobileSidebar()"
                class="md:!hidden wiki-flat-btn"
                title="${escapeHtmlAttr(t('sheet.classic.switchSectionTitle'))}">
                <i data-lucide="panel-left" class="w-3.5 h-3.5"></i>
                <span>${t('sheet.classic.sections')}</span>
              </button>
              <button id="btn-classic-convert-sheet" type="button"
                @click="$store.characters.openSheetConverterModal($store.characters.active?.id, 'unified')"
                class="wiki-flat-btn"
                title="${escapeHtmlAttr(t('sheet.classic.convertToUnifiedTitle'))}">
                <i data-lucide="arrow-right-left" class="w-3.5 h-3.5"></i>
                <span class="hidden sm:inline">${t('sheet.classic.switchToSheetA')}</span>
                <span class="sm:hidden">${t('sheet.classic.sheetAShort')}</span>
              </button>
            </div>
          </div>

          <!-- Franja moderna de Ficha Protegida (cuando el candado superior está activo) -->
          <div id="sheet-locked-banner"
            x-show="$store.characters.active?.isLocked" x-cloak
            data-sheet-locked-banner="true"
            class="mb-4 px-4 py-2.5 rounded-xl border flex items-center justify-between gap-3 flex-wrap text-xs"
            style="background: rgba(245, 158, 11, 0.08); border-color: rgba(245, 158, 11, 0.32);">
            <div class="flex items-center gap-2.5 min-w-0">
              <i data-lucide="shield-check" class="w-4 h-4 text-amber-300 shrink-0"></i>
              <span class="font-semibold text-amber-200">${t('sheet.lockedBanner.title')}</span>
              <span class="opacity-75 hidden sm:inline" style="color: var(--wiki-text-muted, #94a3b8);">
                ${t('sheet.lockedBanner.desc')}
              </span>
            </div>
            <button type="button"
              data-allow-when-locked="true"
              data-sheet-unlock-char-btn="true"
              @click="$store.characters.toggleLocked($store.characters.activeId)"
              class="wiki-flat-btn !py-1 !px-2.5 text-[11px] !text-amber-300 hover:!text-amber-200 shrink-0">
              <i data-lucide="unlock" class="w-3.5 h-3.5"></i>
              <span>${t('sheet.lockedBanner.unlock')}</span>
            </button>
          </div>

          <div :class="$store.characters.active?.isLocked ? 'is-sheet-locked' : ''">
          <!-- Pestañas Modulares del Personaje -->
          ${renderTabBasics()}

          <!-- Pestañas Secundarias con Renderizado Diferido Bajo Demanda (Lazy Mount) -->${lazyTabsHtml}

          <!-- Pestaña para Secciones Personalizadas Dinámicas -->
          ${renderTabCustom()}
          </div>
        </div>`;
}
