/**
 * @file src/ui/views/settings/settingsCredits.ts
 * Sub-pestaña 7: Créditos del proyecto, librerías/servicios externos y formulario de Feedback.
 */

import { t } from '@core/i18n/index.ts';

interface ExternalResourceLink {
  name: string;
  roleKey: string;
  url: string;
}

const LIBRARIES_USED: ExternalResourceLink[] = [
  { name: 'Vite', roleKey: 'settings.credits.libs.vite', url: 'https://vite.dev' },
  { name: 'TypeScript', roleKey: 'settings.credits.libs.typescript', url: 'https://www.typescriptlang.org' },
  { name: 'Alpine.js', roleKey: 'settings.credits.libs.alpine', url: 'https://alpinejs.dev' },
  { name: 'Tailwind CSS', roleKey: 'settings.credits.libs.tailwind', url: 'https://tailwindcss.com' },
  { name: 'Dexie.js', roleKey: 'settings.credits.libs.dexie', url: 'https://dexie.org' },
  { name: 'i18next', roleKey: 'settings.credits.libs.i18next', url: 'https://www.i18next.com' },
  { name: 'Lucide Icons', roleKey: 'settings.credits.libs.lucide', url: 'https://lucide.dev' },
  { name: 'Cropper.js', roleKey: 'settings.credits.libs.cropper', url: 'https://fengyuanchen.github.io/cropperjs/' },
  { name: 'SnapDOM', roleKey: 'settings.credits.libs.snapdom', url: 'https://github.com/zumerlab/snapdom' },
  { name: 'pdf-lib', roleKey: 'settings.credits.libs.pdflib', url: 'https://pdf-lib.js.org' },
  { name: 'fflate', roleKey: 'settings.credits.libs.fflate', url: 'https://github.com/101arrowz/fflate' },
  { name: 'Vitest', roleKey: 'settings.credits.libs.vitest', url: 'https://vitest.dev' },
];

const EXTERNAL_SERVICES: ExternalResourceLink[] = [
  { name: 'Google Fonts', roleKey: 'settings.credits.services.googleFonts', url: 'https://fonts.google.com' },
  { name: 'Minecraft-Heads', roleKey: 'settings.credits.services.minecraftHeads', url: 'https://minecraft-heads.com' },
  { name: 'MC-Heads', roleKey: 'settings.credits.services.mcHeads', url: 'https://mc-heads.net' },
  { name: 'Minotar', roleKey: 'settings.credits.services.minotar', url: 'https://minotar.net' },
  { name: 'Steam / Steam Card Exchange', roleKey: 'settings.credits.services.steam', url: 'https://www.steamcardexchange.net' },
  { name: 'TierMaker', roleKey: 'settings.credits.services.tiermaker', url: 'https://tiermaker.com' },
  { name: 'TierMaker Pro', roleKey: 'settings.credits.services.tiermakerPro', url: 'https://tiermakerpro.com' },
  { name: 'wsrv.nl', roleKey: 'settings.credits.services.wsrv', url: 'https://wsrv.nl' },
  { name: 'The Color API', roleKey: 'settings.credits.services.colorApi', url: 'https://www.thecolorapi.com' },
  { name: 'Tally', roleKey: 'settings.credits.services.tally', url: 'https://tally.so' },
  { name: 'GitHub', roleKey: 'settings.credits.services.github', url: 'https://github.com/Tizinox/Where-s-my-Ficha' },
];

const FEEDBACK_FORM_URL = 'https://tally.so/r/EqXaNl';

function renderResourceGrid(items: ExternalResourceLink[]): string {
  return items
    .map(
      (item) => `
      <a href="${item.url}" target="_blank" rel="noopener noreferrer"
        class="wiki-settings-card flex items-start justify-between gap-2.5 transition-colors hover:border-[var(--wiki-accent)] group no-underline">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-[var(--wiki-text-main)] group-hover:text-[var(--wiki-accent)] transition-colors truncate">${item.name}</div>
          <div class="text-[11px] mt-0.5 leading-snug" style="color: var(--wiki-text-muted);">${t(item.roleKey)}</div>
        </div>
        <i data-lucide="external-link" class="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-55 group-hover:opacity-100 group-hover:text-[var(--wiki-accent)] transition-all"></i>
      </a>`,
    )
    .join('');
}

export function renderSettingsCredits(): string {
  return `<!-- SUB-PESTAÑA 7: CRÉDITOS Y FEEDBACK -->
<div class="space-y-5">

  <div class="wiki-settings-pane-head">
    <h2 class="wiki-settings-pane-title">${t('settings.credits.title')}</h2>
    <p class="wiki-settings-pane-desc">${t('settings.credits.desc')}</p>
  </div>

  <!-- 1. AYÚDANOS A MEJORAR (FEEDBACK Y REPORTES) -->
  <section class="wiki-settings-section space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div class="flex items-start gap-2.5 min-w-0">
        <i data-lucide="message-square-text" class="w-4 h-4 shrink-0 mt-0.5" style="color: var(--wiki-accent);"></i>
        <div>
          <div class="text-sm font-semibold text-[var(--wiki-text-main)]">${t('settings.credits.helpImproveTitle')}</div>
          <p class="text-xs mt-0.5 m-0" style="color: var(--wiki-text-muted);">
            ${t('settings.credits.helpImproveDesc')}
          </p>
        </div>
      </div>

      <a href="${FEEDBACK_FORM_URL}" target="_blank" rel="noopener noreferrer"
        class="wiki-flat-btn is-primary shrink-0 no-underline">
        <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        <span>${t('settings.credits.sendFeedbackBtn')}</span>
      </a>
    </div>

    <!-- Pautas y expectativas claras -->
    <div class="wiki-settings-card space-y-2.5" style="border-color: var(--wiki-border-strong, var(--wiki-border));">
      <div class="flex items-center gap-2 text-xs font-semibold text-[var(--wiki-text-main)]">
        <i data-lucide="info" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);"></i>
        <span>${t('settings.credits.guidelinesTitle')}</span>
      </div>

      <ul class="space-y-2 text-xs m-0 pl-4 list-disc" style="color: var(--wiki-text-muted);">
        <li>
          <strong class="text-[var(--wiki-text-main)]">${t('settings.credits.guidelineResponseLabel')}</strong>
          ${t('settings.credits.guidelineResponseText')}
        </li>
        <li>
          <strong class="text-[var(--wiki-text-main)]">${t('settings.credits.guidelineEvalLabel')}</strong>
          ${t('settings.credits.guidelineEvalText')}
        </li>
        <li>
          <strong class="text-[var(--wiki-text-main)]">${t('settings.credits.guidelinePriorityLabel')}</strong>
          ${t('settings.credits.guidelinePriorityText')}
        </li>
        <li>
          <strong class="text-[var(--wiki-text-main)]">${t('settings.credits.guidelineClearLabel')}</strong>
          ${t('settings.credits.guidelineClearText')}
        </li>
        <li>
          <strong class="text-[var(--wiki-text-main)]">${t('settings.credits.guidelineRespectLabel')}</strong>
          ${t('settings.credits.guidelineRespectText')}
        </li>
      </ul>
    </div>
  </section>

  <!-- 2. CRÉDITOS DEL PROYECTO -->
  <section class="wiki-settings-section space-y-4">
    <div class="flex items-center justify-between gap-2">
      <div class="text-sm font-semibold text-[var(--wiki-text-main)]">${t('settings.credits.projectCreditsTitle')}</div>
      <a href="https://github.com/Tizinox/Where-s-my-Ficha" target="_blank" rel="noopener noreferrer"
        class="text-xs font-medium inline-flex items-center gap-1 hover:underline no-underline"
        style="color: var(--wiki-accent);">
        <span>${t('settings.credits.githubRepo')}</span>
        <i data-lucide="external-link" class="w-3 h-3"></i>
      </a>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <!-- Creador -->
      <div class="wiki-settings-card flex items-start gap-3">
        <img src="/assets/credits/tizinox.png" alt="Tizinox"
          class="w-10 h-10 object-contain shrink-0 select-none mt-0.5" draggable="false" />
        <div class="min-w-0">
          <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Tizinox</div>
          <div class="text-[11px] font-mono uppercase tracking-wider mt-0.5" style="color: var(--wiki-accent);">${t('settings.credits.creatorRole')}</div>
          <p class="text-xs mt-1.5 m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
            ${t('settings.credits.creatorBio')}
          </p>
        </div>
      </div>

      <!-- Co-creador y Programador Principal -->
      <div class="wiki-settings-card flex items-start gap-3">
        <img src="/assets/credits/antigravity.png" alt="Antigravity"
          class="w-10 h-10 object-contain shrink-0 select-none mt-0.5" draggable="false" />
        <div class="min-w-0">
          <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Antigravity</div>
          <div class="text-[11px] font-mono uppercase tracking-wider mt-0.5" style="color: var(--wiki-accent);">${t('settings.credits.coCreatorRole')}</div>
          <p class="text-xs mt-1.5 m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
            ${t('settings.credits.coCreatorBio')}
          </p>
        </div>
      </div>
    </div>

    <!-- Agradecimientos Especiales -->
    <div class="wiki-settings-card flex items-start gap-3 pt-3 border-t"
      style="border-color: var(--wiki-border);">
      <i data-lucide="heart" class="w-4 h-4 shrink-0 mt-0.5" style="color: var(--wiki-accent);"></i>
      <div class="space-y-1">
        <div class="text-xs font-semibold text-[var(--wiki-text-main)]">${t('settings.credits.thanksTitle')}</div>
        <p class="text-xs m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
          ${t('settings.credits.thanksPrefix')} <strong class="text-[var(--wiki-text-main)]">Where's My Ficha</strong> ${t('settings.credits.thanksSuffix')}
        </p>
      </div>
    </div>
  </section>

  <!-- 3. LIBRERÍAS Y TECNOLOGÍAS -->
  <section class="wiki-settings-section space-y-3">
    <div class="flex items-center gap-2">
      <i data-lucide="code-2" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
      <div>
        <div class="text-sm font-semibold text-[var(--wiki-text-main)]">${t('settings.credits.librariesTitle')}</div>
        <p class="text-xs m-0" style="color: var(--wiki-text-muted);">${t('settings.credits.librariesDesc')}</p>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      ${renderResourceGrid(LIBRARIES_USED)}
    </div>
  </section>

  <!-- 4. PÁGINAS Y SERVICIOS EXTERNOS -->
  <section class="wiki-settings-section !border-b-0 space-y-3">
    <div class="flex items-center gap-2">
      <i data-lucide="globe" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
      <div>
        <div class="text-sm font-semibold text-[var(--wiki-text-main)]">${t('settings.credits.servicesTitle')}</div>
        <p class="text-xs m-0" style="color: var(--wiki-text-muted);">${t('settings.credits.servicesDesc')}</p>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      ${renderResourceGrid(EXTERNAL_SERVICES)}
    </div>
  </section>

</div>`;
}
