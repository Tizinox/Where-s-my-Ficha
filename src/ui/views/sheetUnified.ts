/**
 * @file src/ui/views/sheetUnified.ts
 * Ficha de personaje unificada (Ficha A) estilo hoja editorial física en 3 columnas,
 * con Modo de Edición ligero (reordenar entre columnas por Drag & Drop o controles 1/2/3,
 * renombrar etiquetas, ocultar cajas y añadir hasta 6 bloques simples).
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

function getAlignmentOptions(): Array<{ value: string; label: string }> {
  return [
    { value: 'Legal Bueno', label: t('sheet.unified.alignments.lawfulGood') },
    { value: 'Legal Neutral', label: t('sheet.unified.alignments.lawfulNeutral') },
    { value: 'Legal Malvado', label: t('sheet.unified.alignments.lawfulEvil') },
    { value: 'Neutral Bueno', label: t('sheet.unified.alignments.neutralGood') },
    { value: 'Neutral Absoluto', label: t('sheet.unified.alignments.trueNeutral') },
    { value: 'Neutral Malvado', label: t('sheet.unified.alignments.neutralEvil') },
    { value: 'Caótico Bueno', label: t('sheet.unified.alignments.chaoticGood') },
    { value: 'Caótico Neutral', label: t('sheet.unified.alignments.chaoticNeutral') },
    { value: 'Caótico Malvado', label: t('sheet.unified.alignments.chaoticEvil') },
  ];
}

function getVisualAssetTabs(): Array<{
  key: 'avatar' | 'banner' | 'icon';
  label: string;
  dataProp: string;
  title: string;
}> {
  return [
    {
      key: 'avatar',
      label: t('sheet.unified.visual.tabs.avatar.label'),
      dataProp: 'avatarDataUrl',
      title: t('sheet.unified.visual.tabs.avatar.title'),
    },
    {
      key: 'banner',
      label: t('sheet.unified.visual.tabs.banner.label'),
      dataProp: 'bannerDataUrl',
      title: t('sheet.unified.visual.tabs.banner.title'),
    },
    {
      key: 'icon',
      label: t('sheet.unified.visual.tabs.icon.label'),
      dataProp: 'iconDataUrl',
      title: t('sheet.unified.visual.tabs.icon.title'),
    },
  ];
}

function renderTopActionBar(): string {
  return `
  <div class="flex items-center justify-between pb-4 mb-4 border-b border-[var(--wiki-border-strong)] flex-wrap gap-3">
    <div class="flex items-center gap-2 flex-wrap">
      <button type="button" class="souls-btn text-xs py-1 px-3 cursor-pointer"
        @click="$store.characters.toggleUnifiedEditMode(false); $store.app.openDashboardView()" title="${escapeHtmlAttr(t('sheet.unified.topBar.backToArchiveTitle'))}">
        ${t('sheet.unified.topBar.backToArchive')}
      </button>
      <div class="relative flex items-center gap-1.5" x-data="{ folderMenuOpen: false }" @click.outside="folderMenuOpen = false">
        <span class="text-[11px] uppercase font-mono opacity-75 tracking-wider" style="color: var(--wiki-text-muted);">${t('sheet.unified.topBar.folder')}</span>
        <button type="button"
          @click="folderMenuOpen = !folderMenuOpen; $nextTick(() => window.lucide?.createIcons?.())"
          class="wiki-flat-btn !py-1 !px-2 text-xs inline-flex items-center gap-1.5"
          title="${escapeHtmlAttr(t('sheet.unified.topBar.changeFolderTitle'))}">
          <span class="w-2 h-2 rounded-full shrink-0"
            :style="{ backgroundColor: ($store.characters.folders.find(f => f.id === $store.characters.active?.folderId)?.color) || 'var(--wiki-text-muted)' }"></span>
          <span class="max-w-[140px] truncate font-semibold"
            x-text="$store.characters.folders.find(f => f.id === $store.characters.active?.folderId)?.name || $store.i18n.t('sheet.unified.topBar.noFolder')"></span>
          <i data-lucide="chevron-down" class="w-3 h-3 opacity-70 transition-transform" :class="folderMenuOpen ? 'rotate-180' : ''"></i>
        </button>

        <div x-show="folderMenuOpen" x-cloak
          x-transition:leave="transition ease-in duration-100"
          x-transition:leave-start="opacity-100 translate-y-0 scale-100"
          x-transition:leave-end="opacity-0 -translate-y-1 scale-[0.97]"
          class="wimsf-cascade-menu is-origin-left absolute left-0 top-full mt-1 w-52 rounded-xl border shadow-2xl p-1.5 z-50 space-y-0.5 text-xs"
          style="background: var(--wiki-bg-elevated, #1c1f28); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
          <button type="button"
            @click="$store.characters.moveCharacterToFolder($store.characters.active.id, 'unassigned'); folderMenuOpen = false"
            class="w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-white/[0.07] cursor-pointer transition-colors"
            style="color: var(--wiki-text-muted);">
            <span class="flex items-center gap-2 min-w-0">
              <span class="w-2 h-2 rounded-full bg-white/25 shrink-0"></span>
              <span class="truncate">${t('sheet.unified.topBar.noFolder')}</span>
            </span>
            <span x-show="!$store.characters.active?.folderId" class="text-[11px] font-bold" style="color: var(--wiki-accent);">✓</span>
          </button>
          <template x-for="f in $store.characters.folders" :key="f.id">
            <button type="button"
              @click="$store.characters.moveCharacterToFolder($store.characters.active.id, f.id); folderMenuOpen = false"
              class="w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-white/[0.07] cursor-pointer transition-colors"
              style="color: var(--wiki-text-main);">
              <span class="flex items-center gap-2 min-w-0">
                <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: f.color || 'var(--wiki-accent)' }"></span>
                <span class="truncate" x-text="f.name"></span>
              </span>
              <span x-show="$store.characters.active?.folderId === f.id" class="text-[11px] font-bold" style="color: var(--wiki-accent);">✓</span>
            </button>
          </template>
        </div>
      </div>
    </div>

    <div class="flex items-center gap-1.5 flex-wrap">
      <!-- Botón Añadir Pestaña (permite sumar Power-Scaling en Ficha A igual que en Ficha B) -->
      <div class="relative"
        x-data="{ addTabOpen: false }"
        x-show="!$store.characters.unifiedEditMode && !$store.characters.active?.isLocked"
        @click.outside="addTabOpen = false">
        <button id="btn-unified-add-tab" type="button"
          data-unified-add-tab-trigger="true"
          class="souls-btn text-xs py-1 px-2.5 cursor-pointer inline-flex items-center gap-1.5"
          @click="addTabOpen = !addTabOpen; $nextTick(() => window.lucide?.createIcons?.())"
          title="${escapeHtmlAttr(t('sheet.unified.topBar.addTabTitle'))}">
          <i data-lucide="plus-circle" class="w-3.5 h-3.5"></i>
          <span>${t('sheet.unified.topBar.addTab')}</span>
        </button>

        <div x-show="addTabOpen" x-cloak
          data-unified-add-tab-menu="true"
          x-transition:leave="transition ease-in duration-100"
          x-transition:leave-start="opacity-100 translate-y-0 scale-100"
          x-transition:leave-end="opacity-0 -translate-y-1 scale-[0.97]"
          class="wimsf-cascade-menu absolute right-0 top-full mt-1 w-56 rounded-xl border shadow-2xl p-1.5 z-50 space-y-0.5 text-xs"
          style="background: var(--wiki-bg-elevated, #1c1f28); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
          <button type="button"
            data-unified-toggle-power="true"
            @click="$store.characters.toggleUnifiedPowerScaling(); addTabOpen = false"
            class="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-white/[0.07] cursor-pointer transition-colors"
            style="color: var(--wiki-text-main);">
            <span class="flex items-center gap-2 min-w-0">
              <i data-lucide="gauge" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);"></i>
              <span class="truncate font-medium">${t('sheet.tabNames.power')}</span>
            </span>
            <span class="text-[10.5px] font-mono shrink-0"
              :style="$store.characters.isUnifiedPowerScalingVisible() ? { color: 'var(--wiki-accent)', fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }"
              x-text="$store.characters.isUnifiedPowerScalingVisible() ? $store.i18n.t('sheet.unified.topBar.tabActive') : $store.i18n.t('sheet.unified.topBar.tabAdd')"></span>
          </button>
        </div>
      </div>

      <!-- Botón Editar diseño (oculto si la ficha está bloqueada o en Modo Edición) -->
      <button id="btn-unified-edit-layout" type="button"
        x-show="!$store.characters.unifiedEditMode && !$store.characters.active?.isLocked"
        data-unified-edit-toggle="true"
        class="souls-btn text-xs py-1 px-2.5 cursor-pointer inline-flex items-center gap-1.5"
        @click="$store.characters.toggleUnifiedEditMode(true)"
        title="${escapeHtmlAttr(t('sheet.unified.topBar.editLayoutTitle'))}">
        <i data-lucide="layout-panel-left" class="w-3.5 h-3.5"></i>
        <span>${t('sheet.unified.topBar.editLayout')}</span>
      </button>
      <button id="btn-unified-convert-sheet" type="button" class="wiki-flat-btn"
        @click="$store.characters.toggleUnifiedEditMode(false); $store.characters.openSheetConverterModal($store.characters.active?.id, 'classic')"
        title="${escapeHtmlAttr(t('sheet.unified.topBar.convertToClassicTitle'))}">
        <i data-lucide="arrow-left-right" class="w-3.5 h-3.5"></i>
        <span>${t('sheet.unified.topBar.switchToSheetB')}</span>
      </button>
    </div>
  </div>`;
}

function renderEditModeBar(): string {
  return `
  <!-- BARRA LIGERA DE MODO EDICIÓN DE DISEÑO (FICHA A) -->
  <div x-show="$store.characters.unifiedEditMode" x-cloak
    data-unified-edit-banner="true"
    class="mb-4 rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs"
    style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 9%, rgba(0,0,0,0.28)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 35%, transparent);">
    <div class="flex items-center gap-2 min-w-0">
      <i data-lucide="move" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
      <div class="min-w-0">
        <span class="font-bold" style="color: var(--wiki-text-main);">${t('sheet.unified.editBar.title')}</span>
        <span class="hidden sm:inline opacity-80 ml-1.5" style="color: var(--wiki-text-muted);">
          ${t('sheet.unified.editBar.hint')}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-1.5 flex-wrap shrink-0">
      <!-- Botón + Añadir caja con menú compacto posicionado junto al disparador -->
      <div class="relative">
        <button type="button"
          data-unified-add-box-trigger="true"
          @click.stop="openAddBoxMenu($el)"
          class="wiki-flat-btn is-primary !py-1 !px-2 text-xs">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          <span>${t('sheet.unified.editBar.addBox')}</span>
        </button>

        <template x-teleport="body">
          <div x-show="addBoxMenuOpen" x-cloak
            @click.outside="closeAddBoxMenu()"
            @keydown.escape.window="addBoxMenuOpen && closeAddBoxMenu()"
            data-unified-add-box-menu="true"
            x-transition:leave="transition ease-in duration-100"
            x-transition:leave-start="opacity-100 translate-y-0 scale-100"
            x-transition:leave-end="opacity-0 -translate-y-1 scale-[0.97]"
            class="wimsf-cascade-menu w-72 rounded-xl border shadow-2xl p-2 space-y-1.5"
            :style="addBoxMenuStyle + ' background: var(--wiki-bg-elevated, #1c1f28); border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));'">
            <div class="flex items-center justify-between gap-2 px-1.5 pb-1.5 border-b"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
              <span class="text-[10px] font-mono uppercase tracking-wider opacity-75" style="color: var(--wiki-text-muted);">${t('sheet.unified.editBar.insertIn')}</span>
              <div class="inline-flex items-center gap-1 font-mono text-[10px]">
                <button type="button" @click="addBoxTargetCol = 0"
                  class="px-1.5 py-0.5 rounded cursor-pointer"
                  :style="addBoxTargetCol === 0 ? { background: 'var(--wiki-accent, #C8AA6E)', color: '#111', fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }">${t('sheet.unified.editBar.colShort', { num: 1 })}</button>
                <button type="button" @click="addBoxTargetCol = 1"
                  class="px-1.5 py-0.5 rounded cursor-pointer"
                  :style="addBoxTargetCol === 1 ? { background: 'var(--wiki-accent, #C8AA6E)', color: '#111', fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }">${t('sheet.unified.editBar.colShort', { num: 2 })}</button>
                <button type="button" @click="addBoxTargetCol = 2"
                  class="px-1.5 py-0.5 rounded cursor-pointer"
                  :style="addBoxTargetCol === 2 ? { background: 'var(--wiki-accent, #C8AA6E)', color: '#111', fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }">${t('sheet.unified.editBar.colShort', { num: 3 })}</button>
              </div>
            </div>

            <template x-for="item in $store.characters.getUnifiedCustomBoxCatalog()" :key="item.kind">
              <button type="button"
                :data-unified-add-kind="item.kind"
                @click="$store.characters.addCustomUnifiedBox(item.kind, addBoxTargetCol); closeAddBoxMenu();"
                class="w-full px-2 py-1.5 rounded-lg text-left flex items-start gap-2.5 transition-colors hover:bg-white/[0.07] cursor-pointer">
                <span class="w-4 h-4 mt-0.5 shrink-0 flex items-center justify-center" style="color: var(--wiki-accent, #C8AA6E);">
                  <svg x-show="item.kind === 'text'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="21" y1="6" x2="3" y2="6"/><line x1="15" y1="12" x2="3" y2="12"/><line x1="17" y1="18" x2="3" y2="18"/></svg>
                  <svg x-show="item.kind === 'fields'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                  <svg x-show="item.kind === 'tags'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H2v7l6.29 6.29c.94.94 2.48.94 3.42 0l3.58-3.58c.94-.94.94-2.48 0-3.42L9 5Z"/><path d="M6 9.01V9"/><path d="m15 5 6.3 6.3a2.4 2.4 0 0 1 0 3.4L17 19"/></svg>
                  <svg x-show="item.kind === 'stats'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>
                  <svg x-show="item.kind === 'checklist'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/></svg>
                  <svg x-show="item.kind === 'image'" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                </span>
                <span class="min-w-0">
                  <span class="block text-xs font-semibold leading-tight" style="color: var(--wiki-text-main);" x-text="$store.i18n.t(\`sheet.unified.boxCatalog.\${item.kind}.label\`, { defaultValue: item.label })"></span>
                  <span class="block text-[10.5px] opacity-75 leading-tight mt-0.5" style="color: var(--wiki-text-muted);" x-text="$store.i18n.t(\`sheet.unified.boxCatalog.\${item.kind}.desc\`, { defaultValue: item.desc })"></span>
                </span>
              </button>
            </template>
          </div>
        </template>
      </div>

      <!-- Mostrar elementos ocultos si existe alguno -->
      <button type="button"
        x-show="$store.characters.getUnifiedHiddenTotalCount() > 0"
        data-unified-restore-hidden="true"
        @click="$store.characters.restoreAllUnifiedHiddenItems()"
        class="wiki-flat-btn !py-1 !px-2 text-[11px]"
        title="${escapeHtmlAttr(t('sheet.unified.editBar.restoreHiddenTitle'))}">
        <i data-lucide="eye" class="w-3.5 h-3.5"></i>
        <span x-text="$store.i18n.t('sheet.unified.editBar.restoreHidden', { count: $store.characters.getUnifiedHiddenTotalCount() })"></span>
      </button>

      <button type="button"
        data-unified-reset-layout="true"
        @click="$store.characters.resetUnifiedLayoutPositions()"
        class="wiki-flat-btn !py-1 !px-2 text-[11px]"
        title="${escapeHtmlAttr(t('sheet.unified.editBar.resetTitle'))}">
        <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
        <span>${t('sheet.unified.editBar.reset')}</span>
      </button>

      <button type="button"
        @click="$store.characters.toggleUnifiedEditMode(false)"
        class="wiki-flat-btn is-primary !py-1 !px-2.5 text-xs">
        <i data-lucide="check" class="w-3.5 h-3.5"></i>
        <span>${t('sheet.unified.editBar.done')}</span>
      </button>
    </div>
  </div>`;
}

function renderBannerHero(): string {
  return `
  <template x-if="$store.characters.active?.basics?.bannerDataUrl">
    <div class="relative w-full h-32 sm:h-44 border border-[var(--wiki-border-strong)] bg-transparent mb-4 overflow-hidden group">
      <img :src="$store.app.getOptimizedImageUrl($store.characters.active.basics.bannerDataUrl)"
        alt="${escapeHtmlAttr(t('sheet.unified.banner.alt'))}"
        class="w-full h-full object-cover block"
        :style="$store.characters.active.basics.bannerTransform || 'width:100%;height:100%;object-fit:cover;display:block;'" />
      <div class="absolute inset-0 pointer-events-none border border-white/10"></div>
      <div
        class="absolute top-2 right-2 flex items-center gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
        <label class="souls-btn souls-btn-primary text-[10px] py-1 px-2 cursor-pointer select-none bg-[var(--wiki-bg-header)]/90">
          <span>${t('sheet.unified.banner.change')}</span>
          <input type="file" accept="image/*" class="hidden"
            @change="$store.characters.uploadBanner($event, $store.characters.active?.id)" />
        </label>
        <button type="button" class="souls-btn text-[10px] py-1 px-2 cursor-pointer bg-[var(--wiki-bg-header)]/90 !text-rose-400"
          @click="$store.characters.removeAsset('banner')" title="${escapeHtmlAttr(t('sheet.unified.banner.removeTitle'))}">
          ${t('sheet.unified.banner.remove')}
        </button>
      </div>
    </div>
  </template>`;
}

function renderEditableHeaderField(cfg: {
  id: 'role' | 'race' | 'alignment' | 'nickname';
  defaultSpanishLabel: string;
  labelKey: string;
  modelExpr: string;
  placeholder: string;
  isAlignment?: boolean;
}): string {
  const alignmentOptionsHtml = cfg.isAlignment
    ? getAlignmentOptions()
        .map((a) => `<option value="${escapeHtmlAttr(a.value)}">${a.label}</option>`)
        .join('\n')
    : '';

  return `
    <div class="rpg-header-field transition-opacity"
      x-data="{ get hf() { return $store.characters.getUnifiedHeaderField('${cfg.id}'); } }"
      x-show="!hf?.hidden || $store.characters.unifiedEditMode"
      :class="hf?.hidden ? 'opacity-45 border-dashed' : ''">
      <div class="flex items-center justify-between gap-1 mb-1">
        <span x-show="!$store.characters.unifiedEditMode" class="rpg-header-label !mb-0 truncate"
          x-text="(!hf?.label || hf.label === '${cfg.defaultSpanishLabel}') ? $store.i18n.t(\`${cfg.labelKey}\`, { defaultValue: hf?.label || '' }) : hf.label"></span>
        <input x-show="$store.characters.unifiedEditMode" x-cloak
          type="text"
          x-model="hf.label"
          @input="$store.characters.scheduleAutoSave()"
          class="bg-transparent border-b border-white/20 focus:border-[var(--wiki-accent)] text-[10px] font-mono uppercase tracking-wider font-bold focus:outline-none flex-1 min-w-0"
          style="color: var(--wiki-accent);" />
        <div x-show="$store.characters.unifiedEditMode" x-cloak class="flex items-center gap-0.5 shrink-0">
          ${
            cfg.isAlignment
              ? `<button type="button" @click="$store.characters.toggleUnifiedAlignmentFreeText()"
                  class="px-1 py-0.5 rounded text-[9px] font-mono hover:bg-white/10 cursor-pointer"
                  style="color: var(--wiki-text-muted);"
                  :title="hf?.freeText ? $store.i18n.t('sheet.unified.header.alignmentToListTitle') : $store.i18n.t('sheet.unified.header.alignmentToFreeTitle')"
                  x-text="hf?.freeText ? $store.i18n.t('sheet.unified.header.alignmentList') : $store.i18n.t('sheet.unified.header.alignmentFree')"></button>`
              : ''
          }
          <button type="button"
            @click="$store.characters.toggleUnifiedHeaderFieldHidden('${cfg.id}')"
            class="p-0.5 rounded hover:bg-white/10 cursor-pointer inline-flex items-center"
            style="color: var(--wiki-text-muted);"
            :title="hf?.hidden ? $store.i18n.t('sheet.unified.header.showFieldTitle') : $store.i18n.t('sheet.unified.header.hideFieldTitle')">
            <span x-show="!hf?.hidden" class="inline-flex items-center"><i data-lucide="eye" class="w-3 h-3"></i></span>
            <span x-show="hf?.hidden" class="inline-flex items-center"><i data-lucide="eye-off" class="w-3 h-3 text-amber-400"></i></span>
          </button>
        </div>
      </div>

      ${
        cfg.isAlignment
          ? `
            <select x-show="!hf?.freeText"
              class="souls-select text-xs !p-1.5"
              x-model="${cfg.modelExpr}"
              @change="$store.characters.scheduleAutoSave()">
              <option value="">${t('sheet.unified.header.selectPlaceholder')}</option>
              ${alignmentOptionsHtml}
            </select>
            <input x-show="hf?.freeText" x-cloak
              type="text"
              class="souls-input text-xs !p-1.5"
              x-model="${cfg.modelExpr}"
              @input="$store.characters.scheduleAutoSave()"
              placeholder="${escapeHtmlAttr(t('sheet.unified.header.alignmentFreePlaceholder'))}" />
          `
          : `
            <input type="text"
              class="souls-input text-xs !p-1.5"
              x-model="${cfg.modelExpr}"
              @input="$store.characters.scheduleAutoSave()"
              placeholder="${escapeHtmlAttr(cfg.placeholder)}" />
          `
      }
    </div>`;
}

function renderEditorialHeader(): string {
  return `
  <div class="rpg-sheet-header-grid"
    :style="$store.characters.unifiedEditMode
      ? {}
      : (() => {
          const vis = ($store.characters.getUnifiedLayout().headerFields || []).filter(f => !f.hidden).length;
          return vis === 0
            ? { gridTemplateColumns: '1fr' }
            : { gridTemplateColumns: 'minmax(0, 2fr) repeat(' + vis + ', minmax(0, 1fr))' };
        })()">

    <!-- Nombre del Personaje -->
    <div class="rpg-header-field is-title">
      <div class="flex items-center gap-3 min-w-0">
        <template x-if="$store.characters.active?.basics?.iconDataUrl">
          <div class="relative w-11 h-11 sm:w-12 sm:h-12 border border-[var(--wiki-border-strong)] bg-transparent overflow-hidden shrink-0">
            <img :src="$store.app.getOptimizedImageUrl($store.characters.active.basics.iconDataUrl)"
              alt="${escapeHtmlAttr(t('sheet.unified.header.iconAlt'))}"
              class="w-full h-full object-cover block"
              :style="$store.characters.active.basics.iconTransform || 'width:100%;height:100%;object-fit:cover;display:block;'" />
          </div>
        </template>
        <div class="min-w-0 flex-1">
          <span x-show="!$store.characters.unifiedEditMode"
            class="rpg-header-label"
            x-text="(!$store.characters.getUnifiedLayout().headerNameLabel || $store.characters.getUnifiedLayout().headerNameLabel === 'Nombre del Personaje') ? $store.i18n.t('sheet.unified.header.nameLabel') : $store.characters.getUnifiedLayout().headerNameLabel"></span>
          <input x-show="$store.characters.unifiedEditMode" x-cloak
            type="text"
            x-model="$store.characters.getUnifiedLayout().headerNameLabel"
            @input="$store.characters.scheduleAutoSave()"
            class="bg-transparent border-b border-white/20 focus:border-[var(--wiki-accent)] text-[10px] font-mono uppercase tracking-wider font-bold focus:outline-none w-full mb-1"
            style="color: var(--wiki-accent);" />
          <input type="text"
            class="souls-input font-wiki-serif text-lg font-bold !p-1.5 w-full"
            x-model="$store.characters.active.basics.fullName"
            @input="$store.characters.active.name = $store.characters.active.basics.fullName; $store.characters.scheduleAutoSave()"
            placeholder="${escapeHtmlAttr(t('sheet.unified.header.fullNamePlaceholder'))}" />
        </div>
      </div>
    </div>

    ${renderEditableHeaderField({
      id: 'role',
      defaultSpanishLabel: 'Clase / Rol',
      labelKey: 'sheet.unified.header.roleLabel',
      modelExpr: '$store.characters.active.basics.role',
      placeholder: t('sheet.unified.header.rolePlaceholder'),
    })}
    ${renderEditableHeaderField({
      id: 'race',
      defaultSpanishLabel: 'Especie / Raza',
      labelKey: 'sheet.unified.header.raceLabel',
      modelExpr: '$store.characters.active.basics.race',
      placeholder: t('sheet.unified.header.racePlaceholder'),
    })}
    ${renderEditableHeaderField({
      id: 'alignment',
      defaultSpanishLabel: 'Alineamiento',
      labelKey: 'sheet.unified.header.alignmentLabel',
      modelExpr: '$store.characters.active.basics.alignment',
      placeholder: '',
      isAlignment: true,
    })}
    ${renderEditableHeaderField({
      id: 'nickname',
      defaultSpanishLabel: 'Título / Alias',
      labelKey: 'sheet.unified.header.nicknameLabel',
      modelExpr: '$store.characters.active.basics.nickname',
      placeholder: t('sheet.unified.header.nicknamePlaceholder'),
    })}

  </div>`;
}

function renderUnifiedBoxBodyTemplates(): string {
  const assetButtons = getVisualAssetTabs()
    .map(
      (tab) => `
            <button type="button"
              class="souls-btn text-[11px] py-1.5 px-2 justify-center cursor-pointer"
              :class="{ 'souls-btn-primary': visualTab === '${tab.key}' }"
              @click="visualTab = '${tab.key}'"
              title="${escapeHtmlAttr(tab.title)}">
              <span class="w-1.5 h-1.5 rounded-full shrink-0"
                :class="$store.characters.active?.basics?.${tab.dataProp} ? 'bg-emerald-400' : 'bg-slate-500/60'"></span>
              <span>${tab.label}</span>
            </button>`,
    )
    .join('');

  return `
    <!-- ═══ 1. ATRIBUTOS & ESCALA DE PODER ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'power_stats'">
      <div class="rpg-box-body space-y-2">
        <div class="rpg-stat-grid">
          <template x-for="slot in ($store.characters.getUnifiedLayout().statSlots || [])" :key="slot.id">
            <div class="rpg-stat-bubble transition-opacity"
              x-show="!slot.hidden || $store.characters.unifiedEditMode"
              :class="slot.hidden ? 'opacity-40 border-dashed' : ''">
              <div class="flex items-center justify-center gap-1">
                <span x-show="!$store.characters.unifiedEditMode" class="rpg-stat-label truncate"
                  x-text="slot.builtinKey && (!slot.label || ({ tier: 'Tier General', ap: 'Potencia (AP)', speed: 'Velocidad', durability: 'Durabilidad', range: 'Rango', stamina: 'Estamina' })[slot.builtinKey] === slot.label) ? $store.i18n.t(\`sheet.unified.stats.\${slot.builtinKey}.label\`, { defaultValue: slot.label }) : slot.label"></span>
                <input x-show="$store.characters.unifiedEditMode" x-cloak
                  type="text"
                  x-model="slot.label"
                  @input="$store.characters.scheduleAutoSave()"
                  class="bg-transparent border-b border-white/20 focus:border-[var(--wiki-accent)] text-[10px] font-mono uppercase text-center focus:outline-none w-full min-w-0"
                  style="color: var(--wiki-text-muted);" />
                <button x-show="$store.characters.unifiedEditMode" x-cloak type="button"
                  @click="$store.characters.removeOrToggleUnifiedStatSlot(slot.id)"
                  class="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-amber-300 cursor-pointer shrink-0 inline-flex items-center"
                  :title="slot.builtinKey ? (slot.hidden ? $store.i18n.t('sheet.unified.stats.showTitle') : $store.i18n.t('sheet.unified.stats.hideTitle')) : $store.i18n.t('sheet.unified.stats.deleteTitle')">
                  <span x-show="slot.builtinKey && !slot.hidden" class="inline-flex items-center"><i data-lucide="eye" class="w-3 h-3"></i></span>
                  <span x-show="slot.builtinKey && slot.hidden" class="inline-flex items-center"><i data-lucide="eye-off" class="w-3 h-3 text-amber-400"></i></span>
                  <span x-show="!slot.builtinKey" class="inline-flex items-center"><i data-lucide="trash-2" class="w-3 h-3 text-rose-400"></i></span>
                </button>
              </div>

              <template x-if="slot.builtinKey === 'tier'">
                <input type="text" class="souls-input font-mono text-center font-bold text-xs !p-1 mt-1"
                  x-model="$store.characters.active.powerScaling.tier"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.stats.tier.placeholder'))}" />
              </template>
              <template x-if="slot.builtinKey === 'ap'">
                <input type="text" class="souls-input text-xs text-center !p-1 mt-1"
                  x-model="$store.characters.active.powerScaling.strikingStrength"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.stats.ap.placeholder'))}" />
              </template>
              <template x-if="slot.builtinKey === 'speed'">
                <input type="text" class="souls-input text-xs text-center !p-1 mt-1"
                  x-model="$store.characters.active.powerScaling.speed"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.stats.speed.placeholder'))}" />
              </template>
              <template x-if="slot.builtinKey === 'durability'">
                <input type="text" class="souls-input text-xs text-center !p-1 mt-1"
                  x-model="$store.characters.active.powerScaling.durability"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.stats.durability.placeholder'))}" />
              </template>
              <template x-if="slot.builtinKey === 'range'">
                <input type="text" class="souls-input text-xs text-center !p-1 mt-1"
                  x-model="$store.characters.active.powerScaling.range"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.stats.range.placeholder'))}" />
              </template>
              <template x-if="slot.builtinKey === 'stamina'">
                <input type="text" class="souls-input text-xs text-center !p-1 mt-1"
                  x-model="$store.characters.active.powerScaling.stamina"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.stats.stamina.placeholder'))}" />
              </template>
              <template x-if="!slot.builtinKey">
                <input type="text" class="souls-input text-xs text-center !p-1 mt-1"
                  x-model="slot.value"
                  @input="$store.characters.scheduleAutoSave()"
                  :placeholder="slot.placeholder || $store.i18n.t('sheet.unified.stats.customPlaceholder')" />
              </template>
            </div>
          </template>
        </div>

        <button x-show="$store.characters.unifiedEditMode" x-cloak type="button"
          data-unified-add-stat="true"
          @click="$store.characters.addUnifiedStatSlot(); $nextTick(() => window.lucide?.createIcons?.())"
          class="wiki-flat-btn !py-1 !px-2 text-[11px] w-full justify-center">
          <i data-lucide="plus" class="w-3 h-3"></i>
          <span>${t('sheet.unified.stats.add')}</span>
        </button>
      </div>
    </template>

    <!-- ═══ 2. HABILIDADES & PODERES ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'skills'">
      <div class="rpg-box-body space-y-2">
        <div class="flex items-center gap-1.5 pb-2 border-b border-[var(--wiki-border)]">
          <input type="text" class="souls-input text-xs flex-1 !p-1.5"
            x-model="newSkillName"
            @keydown.enter.prevent="addQuickSkill()"
            placeholder="${escapeHtmlAttr(t('sheet.unified.skills.newPlaceholder'))}" />
          <button type="button" data-quick-add="skill"
            class="souls-btn souls-btn-primary text-sm font-bold leading-none py-1.5 px-2.5 cursor-pointer shrink-0"
            @click="addQuickSkill()"
            title="${escapeHtmlAttr(t('sheet.unified.skills.addTitle'))}" aria-label="${escapeHtmlAttr(t('sheet.unified.skills.addTitle'))}">
            +
          </button>
        </div>

        <div class="space-y-1.5">
          <template x-for="(skill, sIdx) in ($store.characters.active?.skills || [])" :key="skill.id || sIdx">
            <div class="p-2 border border-[var(--wiki-border)] bg-[var(--wiki-bg-elevated)] text-xs">
              <div class="flex items-center justify-between gap-1.5">
                <input type="text"
                  class="souls-input font-wiki-serif font-bold text-xs text-parchment-cream !p-1 flex-1 min-w-0"
                  x-model="skill.title"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.skills.namePlaceholder'))}" />
                <button type="button" @click="removeSkill(sIdx)"
                  class="text-slate-400 hover:text-rose-400 cursor-pointer p-0.5 shrink-0" title="${escapeHtmlAttr(t('sheet.unified.skills.deleteTitle'))}">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              </div>
              <input type="text"
                class="souls-input text-[11px] !p-1 mt-1"
                x-model="skill.summary"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="${escapeHtmlAttr(t('sheet.unified.skills.summaryPlaceholder'))}" />
            </div>
          </template>

          <div x-show="!($store.characters.active?.skills || []).length" class="text-xs italic text-slate-500 py-1">
            ${t('sheet.unified.skills.empty')}
          </div>
        </div>
      </div>
    </template>

    <!-- ═══ 3. ARMAS & ATAQUES ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'weapons'">
      <div class="rpg-box-body space-y-2">
        <div class="flex items-center gap-1.5 pb-2 border-b border-[var(--wiki-border)]">
          <input type="text" class="souls-input text-xs flex-1 !p-1.5"
            x-model="newWeaponName"
            @keydown.enter.prevent="addQuickWeapon()"
            placeholder="${escapeHtmlAttr(t('sheet.unified.weapons.newPlaceholder'))}" />
          <button type="button" data-quick-add="weapon"
            class="souls-btn souls-btn-primary text-sm font-bold leading-none py-1.5 px-2.5 cursor-pointer shrink-0"
            @click="addQuickWeapon()"
            title="${escapeHtmlAttr(t('sheet.unified.weapons.addTitle'))}" aria-label="${escapeHtmlAttr(t('sheet.unified.weapons.addTitle'))}">
            +
          </button>
        </div>

        <div class="space-y-1.5">
          <template x-for="(weapon, wIdx) in ($store.characters.active?.weapons || [])" :key="weapon.id || wIdx">
            <div class="p-2 border border-[var(--wiki-border)] bg-[var(--wiki-bg-elevated)] text-xs space-y-1">
              <div class="flex items-center justify-between gap-1.5">
                <input type="text"
                  class="souls-input font-wiki-serif font-bold text-xs text-parchment-cream !p-1 flex-1 min-w-0"
                  x-model="weapon.name"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.weapons.namePlaceholder'))}" />
                <button type="button" @click="removeWeapon(wIdx)"
                  class="text-slate-400 hover:text-rose-400 cursor-pointer p-0.5 shrink-0" title="${escapeHtmlAttr(t('sheet.unified.weapons.deleteTitle'))}">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              </div>
              <input type="text"
                class="souls-input text-[10.5px] font-mono text-slate-300 !p-1 w-full"
                x-model="weapon.weaponType"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="${escapeHtmlAttr(t('sheet.unified.weapons.typePlaceholder'))}" />
            </div>
          </template>

          <div x-show="!($store.characters.active?.weapons || []).length" class="text-xs italic text-slate-500 py-1">
            ${t('sheet.unified.weapons.empty')}
          </div>
        </div>
      </div>
    </template>

    <!-- ═══ 4. INVENTARIO & OBJETOS ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'inventory'">
      <div class="rpg-box-body space-y-2">
        <label class="text-[10px] font-display uppercase tracking-wider text-slate-400 block">${t('sheet.unified.inventory.label')}</label>
        <textarea
          class="souls-input text-xs w-full min-h-[90px]"
          x-model="$store.characters.active.extras.sentimentalItems"
          @input="$store.characters.scheduleAutoSave()"
          placeholder="${escapeHtmlAttr(t('sheet.unified.inventory.placeholder'))}"></textarea>
      </div>
    </template>

    <!-- ═══ 5. IDENTIDAD VISUAL ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'visual_identity'">
      <div class="rpg-box-body flex flex-col items-center space-y-3 text-center">
        <div class="grid grid-cols-3 gap-1 w-full">${assetButtons}
        </div>

        <div class="rpg-portrait-frame w-full flex justify-center"
          :class="{ 'is-dragover': isDragging && !draggedBoxId }"
          @dragover.prevent="if (!draggedBoxId) isDragging = true" @dragleave.prevent="isDragging = false"
          @drop.prevent="if (!draggedBoxId) handleDrop($event)">
          <div class="relative mx-auto transition-all"
            :class="{
              'w-56 h-72': visualTab === 'avatar',
              'w-full aspect-[16/5]': visualTab === 'banner',
              'w-44 h-44': visualTab === 'icon'
            }">
            <div class="w-full h-full relative overflow-hidden bg-transparent"
              data-protect-radius="true"
              :style="(visualTab === 'avatar' || visualTab === 'icon') ? \`border-radius: \${$store.characters.getAvatarRadiusCss($store.characters.active)};\` : ''">
              <template x-if="activeData.dataUrl">
                <img :src="$store.app.getOptimizedImageUrl(activeData.dataUrl)" :alt="$store.i18n.t(\`sheet.unified.visual.tabs.\${visualTab}.alt\`)"
                  class="w-full h-full object-cover block"
                  :style="activeData.transform || 'width:100%;height:100%;object-fit:cover;display:block;'" />
              </template>
              <template x-if="!activeData.dataUrl">
                <div class="w-full h-full flex flex-col items-center justify-center p-3 text-center text-slate-500">
                  <i data-lucide="image" class="w-9 h-9 mb-1.5 opacity-50"></i>
                  <span class="text-xs uppercase font-mono font-bold tracking-wider" x-text="$store.i18n.t(\`sheet.unified.visual.tabs.\${visualTab}.empty\`)"></span>
                  <span class="text-[10px] text-slate-600 mt-0.5">${t('sheet.unified.visual.dropHere')}</span>
                </div>
              </template>
            </div>

            <template x-if="visualTab === 'icon' && $store.characters.canRenderSteamAvatarFrame($store.characters.active)">
              <img :src="$store.characters.active.basics.avatarFrame.url"
                class="steam-avatar-frame-overlay pointer-events-none" alt="" />
            </template>
          </div>
        </div>

        <div class="w-full space-y-2 pt-2 border-t border-[var(--wiki-border)]">
          <label class="souls-btn souls-btn-primary text-xs py-1.5 px-2 w-full cursor-pointer select-none text-center block">
            <span x-text="activeData.dataUrl ? $store.i18n.t(\`sheet.unified.visual.tabs.\${visualTab}.change\`) : $store.i18n.t(\`sheet.unified.visual.tabs.\${visualTab}.upload\`)"></span>
            <input type="file" accept="image/*" class="hidden" @change="
              if (visualTab === 'avatar') $store.characters.uploadAvatar($event);
              else if (visualTab === 'banner') $store.characters.uploadBanner($event, $store.characters.active?.id);
              else if (visualTab === 'icon') $store.characters.uploadIcon($event, $store.characters.active?.id);
            " />
          </label>

          <div x-show="activeData.dataUrl" class="flex items-center justify-center gap-1 pt-1 flex-wrap">
            <button type="button" class="souls-btn text-[10px] py-1 px-2"
              @click="$store.characters.reCropAsset(visualTab)" title="${escapeHtmlAttr(t('sheet.unified.visual.cropTitle'))}">
              ${t('sheet.unified.visual.crop')}
            </button>
            <button type="button" class="souls-btn text-[10px] py-1 px-2"
              @click="$store.characters.rotateAsset(visualTab)" title="${escapeHtmlAttr(t('sheet.unified.visual.rotateTitle'))}">
              ${t('sheet.unified.visual.rotate')}
            </button>
            <button type="button" class="souls-btn text-[10px] py-1 px-2"
              @click="$store.characters.flipAsset(visualTab)" title="${escapeHtmlAttr(t('sheet.unified.visual.flipTitle'))}">
              ${t('sheet.unified.visual.flip')}
            </button>
            <button type="button" class="souls-btn text-[10px] py-1 px-2 !text-rose-400"
              @click="$store.characters.removeAsset(visualTab)" title="${escapeHtmlAttr(t('sheet.unified.visual.removeTitle'))}">
              ${t('sheet.unified.visual.remove')}
            </button>
          </div>

          <p class="text-[10px] font-mono text-slate-400 pt-0.5" x-text="$store.i18n.t(\`sheet.unified.visual.tabs.\${visualTab}.recommended\`)"></p>

          <div class="pt-2.5 mt-1 border-t border-[var(--wiki-border)] space-y-1.5 text-left">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-mono uppercase tracking-wider text-slate-400">${t('sheet.unified.visual.pfpSource')}</span>
              <span class="text-[10px] font-mono font-semibold" style="color: var(--wiki-accent);"
                x-text="$store.characters.active?.basics?.useIconForPfp ? $store.i18n.t('sheet.unified.visual.pfpIcon') : $store.i18n.t('sheet.unified.visual.pfpPortrait')"></span>
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button"
                @click="$store.characters.setPfpSource(false)"
                class="souls-btn text-[11px] py-1.5 px-2 justify-center cursor-pointer"
                :class="{ 'souls-btn-primary': !$store.characters.active?.basics?.useIconForPfp }">
                ${t('sheet.unified.visual.pfpPortrait')}
              </button>
              <button type="button"
                @click="$store.characters.setPfpSource(true)"
                class="souls-btn text-[11px] py-1.5 px-2 justify-center cursor-pointer"
                :class="{ 'souls-btn-primary': Boolean($store.characters.active?.basics?.useIconForPfp) }">
                ${t('sheet.unified.visual.pfpIcon')}
              </button>
            </div>
          </div>

          <div class="pt-2.5 mt-1 border-t border-[var(--wiki-border)] space-y-1.5 text-left">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-mono uppercase tracking-wider text-slate-400">${t('sheet.unified.visual.frameStyle')}</span>
              <span class="text-[10px] font-mono font-semibold" style="color: var(--wiki-accent);"
                x-text="$store.characters.getAvatarRadius($store.characters.active) === 0 ? $store.i18n.t('sheet.unified.visual.frameSquare') : ($store.characters.getAvatarRadius($store.characters.active) >= 50 ? $store.i18n.t('sheet.unified.visual.frameCircle') : $store.i18n.t('sheet.unified.visual.frameRounded'))"></span>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button"
                @click="$store.characters.setAvatarShape('square')"
                class="souls-btn text-[11px] py-1.5 px-2 justify-center items-center gap-1.5 cursor-pointer"
                :class="{ 'souls-btn-primary': $store.characters.getAvatarRadius($store.characters.active) === 0 }">
                <span class="w-3 h-3 border-[1.5px] border-current inline-block shrink-0" data-protect-radius="true" style="border-radius: 0px;"></span>
                <span>${t('sheet.unified.visual.frameSquare')}</span>
              </button>
              <button type="button"
                @click="$store.characters.setAvatarShape('rounded')"
                class="souls-btn text-[11px] py-1.5 px-2 justify-center items-center gap-1.5 cursor-pointer"
                :class="{ 'souls-btn-primary': $store.characters.getAvatarRadius($store.characters.active) > 0 && $store.characters.getAvatarRadius($store.characters.active) < 50 }">
                <span class="w-3 h-3 border-[1.5px] border-current inline-block shrink-0" data-protect-radius="true" style="border-radius: 3px;"></span>
                <span>${t('sheet.unified.visual.frameRounded')}</span>
              </button>
              <button type="button"
                @click="$store.characters.setAvatarShape('circle')"
                class="souls-btn text-[11px] py-1.5 px-2 justify-center items-center gap-1.5 cursor-pointer"
                :class="{ 'souls-btn-primary': $store.characters.getAvatarRadius($store.characters.active) >= 50 }">
                <span class="w-3 h-3 border-[1.5px] border-current inline-block shrink-0" data-protect-circle="true" data-protect-radius="true" style="border-radius: 9999px;"></span>
                <span>${t('sheet.unified.visual.frameCircle')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ═══ 6. CONDICIÓN & RASGOS FÍSICOS ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'physical_traits'">
      <div class="rpg-box-body space-y-2">
        <div class="grid grid-cols-2 gap-2 text-xs">
          <template x-for="trait in ($store.characters.getUnifiedLayout().traitSlots || [])" :key="trait.id">
            <div class="p-2 border border-[var(--wiki-border)] bg-[var(--wiki-bg-elevated)] transition-opacity"
              x-show="!trait.hidden || $store.characters.unifiedEditMode"
              :class="trait.hidden ? 'opacity-40 border-dashed' : ''">
              <div class="flex items-center justify-between gap-1">
                <span x-show="!$store.characters.unifiedEditMode"
                  class="block text-[9.5px] font-display uppercase text-slate-400 truncate"
                  x-text="trait.builtinKey && (!trait.label || ({ height: 'Estatura', weight: 'Peso / Complexión', eyeColor: 'Ojos', hairColor: 'Cabello' })[trait.builtinKey] === trait.label) ? $store.i18n.t(\`sheet.unified.traits.\${trait.builtinKey}.label\`, { defaultValue: trait.label }) : trait.label"></span>
                <input x-show="$store.characters.unifiedEditMode" x-cloak
                  type="text"
                  x-model="trait.label"
                  @input="$store.characters.scheduleAutoSave()"
                  class="bg-transparent border-b border-white/20 focus:border-[var(--wiki-accent)] text-[9.5px] font-mono uppercase focus:outline-none w-full min-w-0 text-slate-300" />
                <button x-show="$store.characters.unifiedEditMode" x-cloak type="button"
                  @click="$store.characters.removeOrToggleUnifiedTraitSlot(trait.id)"
                  class="p-0.5 rounded hover:bg-white/10 text-slate-400 cursor-pointer shrink-0 inline-flex items-center"
                  :title="trait.builtinKey ? (trait.hidden ? $store.i18n.t('sheet.unified.traits.showTitle') : $store.i18n.t('sheet.unified.traits.hideTitle')) : $store.i18n.t('sheet.unified.traits.deleteTitle')">
                  <span x-show="trait.builtinKey && !trait.hidden" class="inline-flex items-center"><i data-lucide="eye" class="w-3 h-3"></i></span>
                  <span x-show="trait.builtinKey && trait.hidden" class="inline-flex items-center"><i data-lucide="eye-off" class="w-3 h-3 text-amber-400"></i></span>
                  <span x-show="!trait.builtinKey" class="inline-flex items-center"><i data-lucide="trash-2" class="w-3 h-3 text-rose-400"></i></span>
                </button>
              </div>

              <template x-if="trait.builtinKey === 'height'">
                <input type="text" class="souls-input text-xs !p-1 mt-0.5 w-full"
                  x-model="$store.characters.active.body.height"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.traits.height.placeholder'))}" />
              </template>
              <template x-if="trait.builtinKey === 'weight'">
                <input type="text" class="souls-input text-xs !p-1 mt-0.5 w-full"
                  x-model="$store.characters.active.body.weight"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.traits.weight.placeholder'))}" />
              </template>
              <template x-if="trait.builtinKey === 'eyeColor'">
                <input type="text" class="souls-input text-xs !p-1 mt-0.5 w-full"
                  x-model="$store.characters.active.body.eyeColor"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.traits.eyeColor.placeholder'))}" />
              </template>
              <template x-if="trait.builtinKey === 'hairColor'">
                <input type="text" class="souls-input text-xs !p-1 mt-0.5 w-full"
                  x-model="$store.characters.active.body.hairColor"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.traits.hairColor.placeholder'))}" />
              </template>
              <template x-if="!trait.builtinKey">
                <input type="text" class="souls-input text-xs !p-1 mt-0.5 w-full"
                  x-model="trait.value"
                  @input="$store.characters.scheduleAutoSave()"
                  :placeholder="trait.placeholder || $store.i18n.t('sheet.unified.traits.customPlaceholder')" />
              </template>
            </div>
          </template>
        </div>

        <button x-show="$store.characters.unifiedEditMode" x-cloak type="button"
          data-unified-add-trait="true"
          @click="$store.characters.addUnifiedTraitSlot(); $nextTick(() => window.lucide?.createIcons?.())"
          class="wiki-flat-btn !py-1 !px-2 text-[11px] w-full justify-center">
          <i data-lucide="plus" class="w-3 h-3"></i>
          <span>${t('sheet.unified.traits.add')}</span>
        </button>
      </div>
    </template>

    <!-- ═══ 7. PERSONALIDAD & RASGOS ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'personality'">
      <div class="rpg-box-body space-y-3 text-xs">
        <div>
          <span class="block text-[10px] font-display uppercase tracking-wider text-slate-400 mb-1">${t('sheet.unified.personality.summaryLabel')}</span>
          <textarea
            class="souls-input text-xs w-full min-h-[70px]"
            x-model="$store.characters.active.mind.personalitySummary"
            @input="$store.characters.scheduleAutoSave()"
            placeholder="${escapeHtmlAttr(t('sheet.unified.personality.summaryPlaceholder'))}"></textarea>
        </div>

        <div class="pt-2 border-t border-[var(--wiki-border)]">
          <span class="block text-[10px] font-display uppercase tracking-wider text-emerald-400 mb-1">${t('sheet.unified.personality.virtuesLabel')}</span>
          <input type="text" class="souls-input text-xs w-full !p-1.5"
            x-model="$store.characters.active.mind.virtues" @input="$store.characters.scheduleAutoSave()"
            placeholder="${escapeHtmlAttr(t('sheet.unified.personality.virtuesPlaceholder'))}" />
        </div>

        <div class="pt-2 border-t border-[var(--wiki-border)]">
          <span class="block text-[10px] font-display uppercase tracking-wider text-rose-400 mb-1">${t('sheet.unified.personality.flawsLabel')}</span>
          <input type="text" class="souls-input text-xs w-full !p-1.5"
            x-model="$store.characters.active.mind.flaws" @input="$store.characters.scheduleAutoSave()"
            placeholder="${escapeHtmlAttr(t('sheet.unified.personality.flawsPlaceholder'))}" />
        </div>
      </div>
    </template>

    <!-- ═══ 8. HISTORIA, LORE & TRASFONDO ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'lore'">
      <div class="rpg-box-body p-0">
        <textarea
          class="rpg-lined-area w-full border-0 focus:outline-none resize-vertical"
          style="min-height: 216px;"
          x-model="$store.characters.active.beliefs.originEvent"
          @input="$store.characters.scheduleAutoSave()"
          placeholder="${escapeHtmlAttr(t('sheet.unified.lore.placeholder'))}"></textarea>
      </div>
    </template>

    <!-- ═══ 9. CITAS CÉLEBRES & LEMAS ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'quotes'">
      <div class="rpg-box-body space-y-2">
        <div class="flex items-center gap-1.5 pb-2 border-b border-[var(--wiki-border)]">
          <input type="text" class="souls-input text-xs flex-1 !p-1.5"
            x-model="newQuoteText"
            @keydown.enter.prevent="addQuickQuote()"
            placeholder="${escapeHtmlAttr(t('sheet.unified.quotes.newPlaceholder'))}" />
          <button type="button" data-quick-add="quote"
            class="souls-btn souls-btn-primary text-sm font-bold leading-none py-1.5 px-2.5 cursor-pointer shrink-0"
            @click="addQuickQuote()"
            title="${escapeHtmlAttr(t('sheet.unified.quotes.addTitle'))}" aria-label="${escapeHtmlAttr(t('sheet.unified.quotes.addTitle'))}">
            +
          </button>
        </div>

        <div class="space-y-1.5">
          <template x-for="(quote, qIdx) in ($store.characters.active?.basics?.quotes || [])" :key="qIdx">
            <div class="p-2 border-l-2 border-[var(--wiki-accent)] bg-[var(--wiki-bg-elevated)] text-xs italic font-serif text-parchment-cream flex items-center justify-between gap-1.5">
              <input type="text"
                class="souls-input italic font-serif text-xs text-parchment-cream !p-1 flex-1 min-w-0"
                :value="quote"
                @input="$store.characters.updateQuote(qIdx, $event.target.value)"
                placeholder="${escapeHtmlAttr(t('sheet.unified.quotes.itemPlaceholder'))}" />
              <button type="button" @click="$store.characters.removeQuote(qIdx)"
                class="text-slate-400 hover:text-rose-400 cursor-pointer p-0.5 shrink-0"
                title="${escapeHtmlAttr(t('sheet.unified.quotes.deleteTitle'))}">
                <i data-lucide="trash-2" class="w-3 h-3"></i>
              </button>
            </div>
          </template>

          <div x-show="!($store.characters.active?.basics?.quotes || []).length" class="text-xs italic text-slate-500 py-1">
            ${t('sheet.unified.quotes.empty')}
          </div>
        </div>
      </div>
    </template>

    <!-- ═══ 10. NOTAS & CURIOSIDADES ═══ -->
    <template x-if="box.kind === 'builtin' && box.id === 'curiosities'">
      <div class="rpg-box-body space-y-2 text-xs">
        <textarea
          class="souls-input text-xs w-full min-h-[80px]"
          x-model="$store.characters.active.extras.curiosities"
          @input="$store.characters.scheduleAutoSave()"
          placeholder="${escapeHtmlAttr(t('sheet.unified.curiosities.placeholder'))}"></textarea>
      </div>
    </template>

    <!-- ═══ BLOQUE PERSONALIZADO A: TEXTO LIBRE (CON FORMATO ENRIQUECIDO Y EMOJIS) ═══ -->
    <template x-if="box.kind === 'text'">
      <div class="rpg-box-body space-y-2 text-xs">
        <textarea
          class="souls-input text-xs w-full min-h-[92px]"
          x-model="box.content"
          @input="$store.characters.scheduleAutoSave()"
          placeholder="${escapeHtmlAttr(t('sheet.unified.custom.textPlaceholder'))}"></textarea>
      </div>
    </template>

    <!-- ═══ BLOQUE PERSONALIZADO B: CAMPOS CORTOS (ETIQUETA + VALOR) ═══ -->
    <template x-if="box.kind === 'fields'">
      <div class="rpg-box-body space-y-2 text-xs">
        <div class="space-y-1.5">
          <template x-for="(entry, eIdx) in (box.entries || [])" :key="entry.id || eIdx">
            <div class="flex items-center gap-1.5">
              <input type="text"
                class="souls-input text-[11px] font-mono uppercase !p-1.5 w-[42%] shrink-0"
                x-model="entry.label"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="${escapeHtmlAttr(t('sheet.unified.custom.fieldLabelPlaceholder'))}" />
              <input type="text"
                class="souls-input text-xs !p-1.5 flex-1 min-w-0"
                x-model="entry.value"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="${escapeHtmlAttr(t('sheet.unified.custom.fieldValuePlaceholder'))}" />
              <button type="button"
                @click="$store.characters.removeUnifiedCustomFieldEntry(box.id, eIdx)"
                class="p-1 text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                title="${escapeHtmlAttr(t('sheet.unified.custom.removeFieldTitle'))}">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </div>
          </template>
        </div>
        <button type="button"
          @click="$store.characters.addUnifiedCustomFieldEntry(box.id); $nextTick(() => window.lucide?.createIcons?.())"
          class="wiki-flat-btn !py-1 !px-2 text-[11px]">
          <i data-lucide="plus" class="w-3 h-3"></i>
          <span>${t('sheet.unified.custom.addField')}</span>
        </button>
      </div>
    </template>

    <!-- ═══ BLOQUE PERSONALIZADO C: ETIQUETAS / RASGOS ═══ -->
    <template x-if="box.kind === 'tags'">
      <div class="rpg-box-body space-y-2.5 text-xs" x-data="{ draftTag: '' }">
        <div class="flex items-center gap-1.5">
          <input type="text"
            class="souls-input text-xs flex-1 !p-1.5"
            x-model="draftTag"
            @keydown.enter.prevent="if ($store.characters.addUnifiedCustomTag(box.id, draftTag)) draftTag = ''"
            placeholder="${escapeHtmlAttr(t('sheet.unified.custom.tagPlaceholder'))}" />
          <button type="button"
            @click="if ($store.characters.addUnifiedCustomTag(box.id, draftTag)) draftTag = ''"
            class="souls-btn souls-btn-primary text-sm font-bold leading-none py-1.5 px-2.5 cursor-pointer shrink-0"
            title="${escapeHtmlAttr(t('sheet.unified.custom.addTagTitle'))}">+</button>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <template x-for="(tag, tIdx) in (box.tags || [])" :key="tag + '-' + tIdx">
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium"
              style="background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 16%, transparent); color: var(--wiki-text-main); border: 1px solid color-mix(in srgb, var(--wiki-accent, #C8AA6E) 35%, transparent);">
              <span x-text="tag"></span>
              <button type="button"
                @click="$store.characters.removeUnifiedCustomTag(box.id, tIdx)"
                class="opacity-65 hover:opacity-100 hover:text-rose-400 cursor-pointer leading-none">&times;</button>
            </span>
          </template>
          <span x-show="!(box.tags || []).length" class="text-[11px] italic opacity-60" style="color: var(--wiki-text-muted);">
            ${t('sheet.unified.custom.tagsEmpty')}
          </span>
        </div>
      </div>
    </template>

    <!-- ═══ BLOQUE PERSONALIZADO D: BARRAS NUMÉRICAS ═══ -->
    <template x-if="box.kind === 'stats'">
      <div class="rpg-box-body space-y-2.5 text-xs">
        <div class="space-y-2">
          <template x-for="(bar, bIdx) in (box.bars || [])" :key="bar.id || bIdx">
            <div class="space-y-1">
              <div class="flex items-center gap-1.5">
                <input type="text"
                  class="souls-input text-xs font-semibold !p-1 flex-1 min-w-0"
                  x-model="bar.label"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('sheet.unified.custom.barLabelPlaceholder'))}" />
                <input type="number" min="0" :max="bar.max || 10"
                  class="souls-input text-xs font-mono text-center !p-1 w-12"
                  x-model.number="bar.value"
                  @input="$store.characters.scheduleAutoSave()" />
                <span class="text-[10px] font-mono opacity-60">/</span>
                <input type="number" min="1" max="999"
                  class="souls-input text-xs font-mono text-center !p-1 w-12"
                  x-model.number="bar.max"
                  @input="$store.characters.scheduleAutoSave()" />
                <button type="button"
                  @click="$store.characters.removeUnifiedCustomBar(box.id, bIdx)"
                  class="p-0.5 text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                  title="${escapeHtmlAttr(t('sheet.unified.custom.removeBarTitle'))}">
                  <i data-lucide="x" class="w-3 h-3"></i>
                </button>
              </div>
              <div class="w-full h-1.5 rounded-full overflow-hidden bg-white/10">
                <div class="h-full rounded-full transition-all"
                  :style="{ width: Math.max(0, Math.min(100, ((Number(bar.value) || 0) / Math.max(1, Number(bar.max) || 10)) * 100)) + '%', background: 'var(--wiki-accent, #C8AA6E)' }"></div>
              </div>
            </div>
          </template>
        </div>
        <button type="button"
          @click="$store.characters.addUnifiedCustomBar(box.id); $nextTick(() => window.lucide?.createIcons?.())"
          class="wiki-flat-btn !py-1 !px-2 text-[11px]">
          <i data-lucide="plus" class="w-3 h-3"></i>
          <span>${t('sheet.unified.custom.addBar')}</span>
        </button>
      </div>
    </template>

    <!-- ═══ BLOQUE PERSONALIZADO E: CHECKLIST ═══ -->
    <template x-if="box.kind === 'checklist'">
      <div class="rpg-box-body space-y-2 text-xs">
        <div class="space-y-1.5">
          <template x-for="(chk, cIdx) in (box.checks || [])" :key="chk.id || cIdx">
            <div class="flex items-center gap-2">
              <input type="checkbox"
                class="accent-[var(--wiki-accent,#C8AA6E)] w-3.5 h-3.5 cursor-pointer shrink-0"
                x-model="chk.done"
                @change="$store.characters.scheduleAutoSave()" />
              <input type="text"
                class="souls-input text-xs !p-1 flex-1 min-w-0"
                :class="chk.done ? 'line-through opacity-60' : ''"
                x-model="chk.text"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="${escapeHtmlAttr(t('sheet.unified.custom.checkPlaceholder'))}" />
              <button type="button"
                @click="$store.characters.removeUnifiedCustomCheck(box.id, cIdx)"
                class="p-0.5 text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                title="${escapeHtmlAttr(t('sheet.unified.custom.removeCheckTitle'))}">
                <i data-lucide="x" class="w-3 h-3"></i>
              </button>
            </div>
          </template>
        </div>
        <button type="button"
          @click="$store.characters.addUnifiedCustomCheck(box.id); $nextTick(() => window.lucide?.createIcons?.())"
          class="wiki-flat-btn !py-1 !px-2 text-[11px]">
          <i data-lucide="plus" class="w-3 h-3"></i>
          <span>${t('sheet.unified.custom.addCheck')}</span>
        </button>
      </div>
    </template>

    <!-- ═══ BLOQUE PERSONALIZADO F: IMAGEN DE REFERENCIA ═══ -->
    <template x-if="box.kind === 'image'">
      <div class="rpg-box-body space-y-2.5 text-xs">
        <template x-if="box.imageUrl">
          <div class="space-y-2">
            <div class="rounded-lg overflow-hidden border border-[var(--wiki-border)] bg-black/25">
              <img :src="$store.app.getOptimizedImageUrl(box.imageUrl)" alt="${escapeHtmlAttr(t('sheet.unified.custom.imageAlt'))}"
                class="w-full max-h-64 object-contain block mx-auto" />
            </div>
            <div class="flex items-center gap-1.5">
              <input type="text"
                class="souls-input text-[11px] !p-1.5 flex-1 min-w-0"
                x-model="box.imageCaption"
                @input="$store.characters.scheduleAutoSave()"
                placeholder="${escapeHtmlAttr(t('sheet.unified.custom.imageCaptionPlaceholder'))}" />
              <label class="wiki-flat-btn !py-1 !px-2 text-[11px] cursor-pointer shrink-0">
                <span>${t('sheet.unified.custom.imageChange')}</span>
                <input type="file" accept="image/*" class="hidden"
                  @change="$store.characters.uploadUnifiedCustomBoxImage(box.id, $event)" />
              </label>
              <button type="button"
                @click="$store.characters.clearUnifiedCustomBoxImage(box.id)"
                class="wiki-flat-btn is-danger !p-1 shrink-0" title="${escapeHtmlAttr(t('sheet.unified.custom.imageRemoveTitle'))}">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>
        </template>

        <template x-if="!box.imageUrl">
          <label class="block rounded-lg border border-dashed py-6 px-4 text-center space-y-1 cursor-pointer transition-colors hover:bg-white/[0.04]"
            style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.16));">
            <div class="text-xs font-semibold" style="color: var(--wiki-text-main);">${t('sheet.unified.custom.imageUploadTitle')}</div>
            <div class="text-[10.5px] opacity-70" style="color: var(--wiki-text-muted);">${t('sheet.unified.custom.imageUploadFormats')}</div>
            <input type="file" accept="image/*" class="hidden"
              @change="$store.characters.uploadUnifiedCustomBoxImage(box.id, $event)" />
          </label>
        </template>
      </div>
    </template>
  `;
}

function renderDynamicThreeColumns(): string {
  const boxBodiesHtml = renderUnifiedBoxBodyTemplates();

  return `
  <div class="rpg-sheet-3col"
    :style="$store.characters.unifiedEditMode
      ? {}
      : (() => {
          const activeCols = [0, 1, 2].filter(c => $store.characters.getUnifiedColumnBoxes(c, false).length > 0).length;
          if (activeCols <= 1) return { gridTemplateColumns: '1fr' };
          if (activeCols === 2) return { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' };
          return {};
        })()"
    @dragend.window="resetUnifiedDrag()">
    <template x-for="colIdx in [0, 1, 2]" :key="'ucol-' + colIdx">
      <div class="min-w-0 flex flex-col transition-colors"
        x-show="$store.characters.unifiedEditMode || $store.characters.getUnifiedColumnBoxes(colIdx, false).length > 0"
        :data-unified-col="colIdx"
        :class="$store.characters.unifiedEditMode ? 'rounded-xl p-1.5 -m-1.5 border border-dashed' : ''"
        :style="$store.characters.unifiedEditMode
          ? (dropTargetCol === colIdx && !dropTargetBoxId
            ? { borderColor: 'var(--wiki-accent, #C8AA6E)', background: 'color-mix(in srgb, var(--wiki-accent, #C8AA6E) 7%, transparent)' }
            : { borderColor: 'color-mix(in srgb, var(--wiki-border-strong, rgba(255,255,255,0.2)) 55%, transparent)', background: 'transparent' })
          : {}"
        @dragover.prevent="handleUnifiedColDragOver(colIdx)"
        @drop.prevent.stop="handleUnifiedDrop(colIdx)">

        <!-- Cabecera compacta de columna (solo en Modo Edición) -->
        <div x-show="$store.characters.unifiedEditMode" x-cloak
          class="flex items-center justify-between gap-2 px-1.5 pb-2 mb-1 text-[10px] font-mono uppercase tracking-wider"
          style="color: var(--wiki-text-muted);">
          <span x-text="colIdx === 0 ? $store.i18n.t('sheet.unified.columns.left') : (colIdx === 1 ? $store.i18n.t('sheet.unified.columns.center') : $store.i18n.t('sheet.unified.columns.right'))"></span>
          <button type="button"
            data-unified-col-add-btn="true"
            @click.stop="openAddBoxMenu($el, colIdx)"
            class="wiki-flat-btn !py-0.5 !px-1.5 text-[10px]"
            title="${escapeHtmlAttr(t('sheet.unified.columns.addBoxInColTitle'))}">
            <i data-lucide="plus" class="w-3 h-3"></i>
            <span>${t('sheet.unified.columns.boxShort')}</span>
          </button>
        </div>

        <!-- Cajas ordenadas de la columna -->
        <template x-for="(box, bIdx) in $store.characters.getUnifiedColumnBoxes(colIdx, $store.characters.unifiedEditMode)" :key="box.id">
          <div class="relative"
            :data-unified-box-id="box.id"
            draggable="false"
            :class="draggedBoxId === box.id ? 'opacity-40 scale-[0.99] transition-all' : ''">

            <!-- Línea guía exacta: soltar ARRIBA -->
            <div x-show="draggedBoxId && dropTargetCol === colIdx && dropTargetBoxId === box.id && dropTargetPos === 'before'" x-cloak
              data-unified-drop-line="before"
              class="pointer-events-none absolute -top-2.5 inset-x-0 z-30 flex items-center">
              <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1" style="background: var(--wiki-accent, #C8AA6E); box-shadow: 0 0 8px var(--wiki-accent, #C8AA6E);"></span>
              <div class="h-[2.5px] flex-1 rounded-full" style="background: var(--wiki-accent, #C8AA6E); box-shadow: 0 0 8px var(--wiki-accent, #C8AA6E);"></div>
            </div>

            <!-- Tarjeta .rpg-box -->
            <div class="rpg-box transition-all"
              :class="[
                box.hidden ? 'opacity-45' : '',
                $store.characters.unifiedEditMode ? 'ring-1 ring-white/10' : ''
              ]">
              <div class="rpg-box-header gap-2">
                <div class="flex items-center gap-1.5 min-w-0 flex-1">
                  <!-- Tirador de arrastre (solo en Modo Edición) -->
                  <span x-show="$store.characters.unifiedEditMode" x-cloak
                    data-unified-drag-handle="true"
                    @pointerdown.stop="startUnifiedBoxPointerDrag(box.id, box.kind === 'builtin' && (!box.title || ({ power_stats: 'Atributos & Escala de Poder', skills: 'Habilidades & Poderes', weapons: 'Armas & Ataques', inventory: 'Inventario & Objetos', visual_identity: 'Identidad Visual', physical_traits: 'Condición & Rasgos Físicos', personality: 'Personalidad & Rasgos', lore: 'Historia, Lore & Trasfondo', quotes: 'Citas Célebres & Lemas', curiosities: 'Notas & Curiosidades' })[box.id] === box.title) ? $store.i18n.t(\`sheet.unified.boxes.\${box.id}\`, { defaultValue: box.title }) : box.title, $event)"
                    class="cursor-grab active:cursor-grabbing p-0.5 -ml-1 rounded hover:bg-white/10 text-slate-400 hover:text-white shrink-0 select-none touch-none"
                    title="${escapeHtmlAttr(t('sheet.unified.boxControls.dragTitle'))}">
                    <i data-lucide="grip-vertical" class="w-3.5 h-3.5"></i>
                  </span>

                  <span x-show="!$store.characters.unifiedEditMode" class="truncate"
                    x-text="box.kind === 'builtin' && (!box.title || ({ power_stats: 'Atributos & Escala de Poder', skills: 'Habilidades & Poderes', weapons: 'Armas & Ataques', inventory: 'Inventario & Objetos', visual_identity: 'Identidad Visual', physical_traits: 'Condición & Rasgos Físicos', personality: 'Personalidad & Rasgos', lore: 'Historia, Lore & Trasfondo', quotes: 'Citas Célebres & Lemas', curiosities: 'Notas & Curiosidades' })[box.id] === box.title) ? $store.i18n.t(\`sheet.unified.boxes.\${box.id}\`, { defaultValue: box.title }) : box.title"></span>
                  <input x-show="$store.characters.unifiedEditMode" x-cloak
                    type="text"
                    x-model="box.title"
                    @input="$store.characters.scheduleAutoSave()"
                    class="bg-transparent border-b border-white/20 focus:border-[var(--wiki-accent)] text-xs font-bold uppercase tracking-wider focus:outline-none flex-1 min-w-0"
                    style="color: var(--wiki-accent);" />
                </div>

                <!-- Metadatos normales (fuera de Modo Edición) -->
                <div x-show="!$store.characters.unifiedEditMode" class="shrink-0 flex items-center">
                  <span x-show="box.id === 'skills'" class="text-[10px] font-mono opacity-60"
                    x-text="$store.i18n.t('sheet.unified.skills.count', { count: ($store.characters.active?.skills || []).length })"></span>
                  <span x-show="box.id === 'weapons'" class="text-[10px] font-mono opacity-60"
                    x-text="$store.i18n.t('sheet.unified.weapons.count', { count: ($store.characters.active?.weapons || []).length })"></span>
                  <span x-show="box.id === 'visual_identity'" class="text-[10px] font-mono opacity-75"
                    x-text="$store.i18n.t(\`sheet.unified.visual.tabs.\${visualTab}.label\`)"></span>
                  <span x-show="box.id === 'lore'" class="text-[10px] font-mono opacity-60">${t('sheet.unified.lore.badge')}</span>
                </div>

                <!-- Controles precisos de posicionamiento (solo en Modo Edición) -->
                <div x-show="$store.characters.unifiedEditMode" x-cloak
                  data-unified-box-controls="true"
                  class="flex items-center gap-0.5 shrink-0 font-mono text-[10px]">
                  <button type="button"
                    @click="moveUnifiedBoxAnimated(() => $store.characters.nudgeUnifiedBox(box.id, -1))"
                    class="p-0.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                    title="${escapeHtmlAttr(t('sheet.unified.boxControls.moveUpTitle'))}">
                    <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button"
                    @click="moveUnifiedBoxAnimated(() => $store.characters.nudgeUnifiedBox(box.id, 1))"
                    class="p-0.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                    title="${escapeHtmlAttr(t('sheet.unified.boxControls.moveDownTitle'))}">
                    <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                  </button>

                  <span class="inline-flex items-center gap-0.5 mx-0.5 pl-1 border-l border-white/15">
                    <button type="button"
                      @click="moveUnifiedBoxAnimated(() => $store.characters.moveUnifiedBoxTo(box.id, 0))"
                      class="w-4 h-4 rounded flex items-center justify-center cursor-pointer transition-colors"
                      :style="colIdx === 0 ? { background: 'var(--wiki-accent, #C8AA6E)', color: '#111', fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }"
                      title="${escapeHtmlAttr(t('sheet.unified.boxControls.moveToColTitle', { num: 1 }))}">1</button>
                    <button type="button"
                      @click="moveUnifiedBoxAnimated(() => $store.characters.moveUnifiedBoxTo(box.id, 1))"
                      class="w-4 h-4 rounded flex items-center justify-center cursor-pointer transition-colors"
                      :style="colIdx === 1 ? { background: 'var(--wiki-accent, #C8AA6E)', color: '#111', fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }"
                      title="${escapeHtmlAttr(t('sheet.unified.boxControls.moveToColTitle', { num: 2 }))}">2</button>
                    <button type="button"
                      @click="moveUnifiedBoxAnimated(() => $store.characters.moveUnifiedBoxTo(box.id, 2))"
                      class="w-4 h-4 rounded flex items-center justify-center cursor-pointer transition-colors"
                      :style="colIdx === 2 ? { background: 'var(--wiki-accent, #C8AA6E)', color: '#111', fontWeight: '700' } : { color: 'var(--wiki-text-muted)' }"
                      title="${escapeHtmlAttr(t('sheet.unified.boxControls.moveToColTitle', { num: 3 }))}">3</button>
                  </span>

                  <button type="button"
                    @click="$store.characters.toggleUnifiedBoxHidden(box.id)"
                    class="p-0.5 rounded hover:bg-white/10 text-slate-300 hover:text-amber-300 cursor-pointer inline-flex items-center"
                    :title="box.hidden ? $store.i18n.t('sheet.unified.boxControls.showBoxTitle') : $store.i18n.t('sheet.unified.boxControls.hideBoxTitle')">
                    <span x-show="!box.hidden" class="inline-flex items-center"><i data-lucide="eye" class="w-3.5 h-3.5"></i></span>
                    <span x-show="box.hidden" class="inline-flex items-center"><i data-lucide="eye-off" class="w-3.5 h-3.5 text-amber-400"></i></span>
                  </button>

                  <button type="button"
                    x-show="box.kind !== 'builtin'"
                    @click="$store.characters.removeCustomUnifiedBox(box.id)"
                    class="p-0.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="${escapeHtmlAttr(t('sheet.unified.boxControls.deleteBoxTitle'))}">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>

              ${boxBodiesHtml}
            </div>

            <!-- Línea guía exacta: soltar ABAJO -->
            <div x-show="draggedBoxId && dropTargetCol === colIdx && dropTargetBoxId === box.id && dropTargetPos === 'after'" x-cloak
              data-unified-drop-line="after"
              class="pointer-events-none absolute -bottom-2.5 inset-x-0 z-30 flex items-center">
              <span class="w-2.5 h-2.5 rounded-full shrink-0 -ml-1" style="background: var(--wiki-accent, #C8AA6E); box-shadow: 0 0 8px var(--wiki-accent, #C8AA6E);"></span>
              <div class="h-[2.5px] flex-1 rounded-full" style="background: var(--wiki-accent, #C8AA6E); box-shadow: 0 0 8px var(--wiki-accent, #C8AA6E);"></div>
            </div>
          </div>
        </template>

        <!-- Zona de caída para columna vacía (solo visible en Modo Edición) -->
        <div x-show="$store.characters.unifiedEditMode && $store.characters.getUnifiedColumnBoxes(colIdx, true).length === 0" x-cloak
          class="flex-1 min-h-[120px] rounded-xl border border-dashed flex flex-col items-center justify-center gap-1.5 p-4 text-center text-xs opacity-70"
          style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.16)); color: var(--wiki-text-muted);">
          <span>${t('sheet.unified.columns.emptyDropHint')}</span>
        </div>
      </div>
    </template>
  </div>`;
}

export function renderUnifiedSheet(): string {
  return `<!-- ==============================================================
     FICHA DE PERSONAJE UNIFICADA (FICHA A · 3 COLUMNAS EDITABLES)
     ============================================================== -->
<div class="rpg-sheet-shell" id="unified-character-sheet"
  :class="!$store.characters.unifiedEditMode ? 'wiki-editorial-fields' : ''"
  x-data="sheetVisualMedia('unified')" @mouseup.window="dragArmedBoxId = null">
  ${renderTopActionBar()}

  <!-- Franja de Ficha Protegida contra edición (paridad con Ficha B) -->
  <div id="unified-sheet-locked-banner"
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
    ${renderEditModeBar()}
    ${renderBannerHero()}
    ${renderEditorialHeader()}
    ${renderDynamicThreeColumns()}
  </div>
</div>`;
}
