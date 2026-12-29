/**
 * @file src/ui/views/settings/settingsData.ts
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

export function renderSettingsData(): string {
  return `<!-- SUB-PESTAÑA 5: COPIAS DE SEGURIDAD Y DATOS (1 COLUMNA INTUITIVA) -->
<div x-data="{ showFolders: false, showStorage: false, selectedFolderId: $store.characters.folders?.[0]?.id || 'unassigned' }"
  class="space-y-5">

  <div class="wiki-settings-pane-head">
    <h2 class="wiki-settings-pane-title">${t('settings.data.title')}</h2>
    <p class="wiki-settings-pane-desc">${t('settings.data.desc')}</p>
  </div>

  <!-- 1. ACCIONES PRINCIPALES (COPIA COMPLETA REAL + IMPORTACIÓN CLARA) -->
  <section class="wiki-settings-section space-y-4"
    x-data="{ get summary() { return $store.characters.getFullBackupSummary(); } }">

    <!-- Barra de estado de respaldo (plana) -->
    <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b text-xs"
      style="border-color: var(--wiki-border);">
      <div class="flex items-center gap-2 min-w-0">
        <i data-lucide="shield-check" class="w-3.5 h-3.5 shrink-0"
          :style="$store.characters.lastManualBackupTimestamp ? 'color: var(--wiki-accent);' : 'color: #f59e0b;'"></i>
        <span class="font-medium truncate"
          :style="$store.characters.lastManualBackupTimestamp ? 'color: var(--wiki-text-main);' : 'color: #fbbf24;'"
          x-text="$store.characters.getLastBackupLabel()"></span>
      </div>
      <span class="text-[11px] font-mono" style="color: var(--wiki-text-muted);"
        x-text="[
          $store.i18n.t('settings.data.summarySheets', { count: summary.chars }),
          $store.i18n.t('settings.data.summaryFolders', { count: summary.folders }),
          $store.i18n.t('settings.data.summaryKits', { count: summary.kits }),
          $store.i18n.t('settings.data.summaryTierlists', { count: summary.tierlists }),
          $store.i18n.t('settings.data.summaryEmojis', { count: summary.emojis })
        ].join(' · ')"></span>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
      <!-- Columna Izquierda: Guardar copia de seguridad (.wimsf.zip sellado) -->
      <div class="wiki-settings-card flex flex-col justify-between gap-4">
        <div class="space-y-3">
          <div>
            <div class="text-sm font-semibold text-[var(--wiki-text-main)]">${t('settings.data.saveBackupTitle')}</div>
            <p class="text-xs mt-1 m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
              ${t('settings.data.saveBackupDescPrefix')} <code class="font-mono">.wimsf.zip</code> ${t('settings.data.saveBackupDescSuffix')}
            </p>
          </div>

          <!-- Acción principal #1: Copia completa real en .zip (abre mini-menú selectivo) -->
          <div class="flex justify-center pt-1">
            <button type="button"
              @click="$store.characters.openBackupExportModal()"
              :disabled="$store.characters.isExportingBackup"
              class="wiki-flat-btn is-primary w-full justify-center py-2.5 border disabled:opacity-50"
              style="border-color: color-mix(in srgb, var(--wiki-accent) 40%, transparent); background: color-mix(in srgb, var(--wiki-accent) 8%, transparent);">
              <i data-lucide="archive" class="w-4 h-4" x-show="!$store.characters.isExportingBackup"></i>
              <i data-lucide="loader-2" class="w-4 h-4 animate-spin" x-show="$store.characters.isExportingBackup" x-cloak></i>
              <span x-text="$store.characters.isExportingBackup ? $store.i18n.t('settings.data.packingZip') : $store.i18n.t('settings.data.downloadZip')"></span>
            </button>
          </div>
        </div>

        <!-- Bloque secundario separado: Solo ficha activa (muestra el nombre exacto) -->
        <div class="pt-3 border-t space-y-2.5" style="border-color: var(--wiki-border);">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-mono uppercase tracking-wider" style="color: var(--wiki-text-muted);">${t('settings.data.onlyActiveSheet')}</span>
            <span class="font-semibold truncate max-w-[160px]" style="color: var(--wiki-accent);"
              x-text="$store.characters.active ? ($store.characters.active.name || $store.i18n.t('common.unnamed')) : $store.i18n.t('settings.data.noneOpen')"></span>
          </div>

          <div class="space-y-2" x-show="$store.characters.active">
            <div class="flex flex-wrap items-center justify-center gap-2">
              <button type="button" @click="$store.characters.exportJSON()"
                class="wiki-flat-btn"
                title="${escapeHtmlAttr(t('settings.data.downloadJsonTitle'))}">
                <i data-lucide="file-text" class="w-3.5 h-3.5 shrink-0"></i>
                <span>${t('settings.data.downloadJson')}</span>
              </button>
              <span class="wiki-flat-divider"></span>
              <button type="button" @click="$store.characters.copyActiveJSONToClipboard()"
                class="wiki-flat-btn"
                title="${escapeHtmlAttr(t('settings.data.copyJsonTitle'))}">
                <i data-lucide="copy" class="w-3.5 h-3.5 shrink-0"></i>
                <span>${t('settings.data.copyJson')}</span>
              </button>
            </div>
            <div class="flex justify-center">
              <button type="button"
                @click="$store.settings.closeModal(); $store.app.openExportModal(null)"
                class="wiki-flat-btn"
                title="${escapeHtmlAttr(t('settings.data.exportVisualTitle'))}">
                <i data-lucide="file-image" class="w-3.5 h-3.5 shrink-0"></i>
                <span>${t('settings.data.exportVisual')}</span>
              </button>
            </div>
          </div>

          <p x-show="!$store.characters.active" class="text-[11px] m-0 italic text-center" style="color: var(--wiki-text-dim);">
            ${t('settings.data.openSheetHint')}
          </p>
        </div>
      </div>

      <!-- Columna Derecha: Restaurar copia de seguridad (SOLO .zip / .wimsf.zip verificados) -->
      <div class="wiki-settings-card flex flex-col justify-between gap-3"
        x-data="{ isDragging: false }"
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="isDragging = false; $store.characters.handleBackupZipDrop($event)">
        <div>
          <div class="text-sm font-semibold text-[var(--wiki-text-main)]">${t('settings.data.restoreTitle')}</div>
          <p class="text-xs mt-1 m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
            ${t('settings.data.restoreDescPrefix')} <code class="font-mono">.zip</code> ${t('settings.data.restoreDescMiddle')} <code class="font-mono">.wimsf.zip</code> ${t('settings.data.restoreDescSuffix')}
          </p>
        </div>

        <input x-ref="settingsBackupZipInput" type="file"
          data-backup-zip-input="true"
          accept=".zip,.wimsf,.wimsf.zip,application/zip,application/x-zip-compressed"
          class="hidden"
          @change="$store.characters.importBackupZip($event)" />

        <!-- Dropzone interactivo visible -->
        <button type="button"
          @click="$refs.settingsBackupZipInput.click()"
          :disabled="$store.characters.isVerifyingBackup"
          class="flex-1 min-h-[112px] w-full p-4 border border-dashed flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer bg-transparent disabled:opacity-50"
          :style="isDragging
            ? 'border-color: var(--wiki-accent); background: var(--wiki-accent-dim); color: var(--wiki-text-main);'
            : 'border-color: var(--wiki-border-strong); color: var(--wiki-text-muted);'">
          <i data-lucide="shield-check" class="w-6 h-6" x-show="!$store.characters.isVerifyingBackup" :style="isDragging ? 'color: var(--wiki-accent);' : 'color: var(--wiki-accent); opacity: 0.85;'"></i>
          <i data-lucide="loader-2" class="w-6 h-6 animate-spin" x-show="$store.characters.isVerifyingBackup" x-cloak style="color: var(--wiki-accent);"></i>
          <span class="text-xs font-semibold text-[var(--wiki-text-main)]"
            x-text="$store.characters.isVerifyingBackup ? $store.i18n.t('settings.data.verifyingZip') : (isDragging ? $store.i18n.t('settings.data.dropZipHere') : $store.i18n.t('settings.data.dragZipHere'))"></span>
          <span class="text-[11px]" style="color: var(--wiki-text-muted);">${t('settings.data.clickPickZip')}</span>
        </button>

        <!-- Aviso de protección de integridad + acceso directo para importar .json suelto -->
        <div class="space-y-2 pt-1">
          <div class="flex items-center justify-center gap-1.5 text-[10.5px] font-mono text-center"
            style="color: var(--wiki-text-dim);">
            <i data-lucide="lock" class="w-3 h-3 shrink-0" style="color: var(--wiki-accent);"></i>
            <span>${t('settings.data.sha256Badge')}</span>
          </div>
          <div class="pt-2 border-t flex justify-center" style="border-color: var(--wiki-border);">
            <button type="button" @click="$store.characters.triggerJSONImport()" class="wiki-flat-btn text-xs"
              title="${escapeHtmlAttr(t('settings.data.importLooseJsonTitle'))}">
              <i data-lucide="upload" class="w-3.5 h-3.5 shrink-0"></i>
              <span>${t('settings.data.importLooseJson')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 2. EXPORTAR POR CARPETA (COLAPSADO POR DEFECTO) -->
  <div>
    <button type="button" @click="showFolders = !showFolders" class="wiki-accordion-header">
      <div class="flex items-center gap-2.5 min-w-0">
        <i data-lucide="folder-output" class="w-4 h-4 shrink-0 text-[var(--wiki-accent)]"></i>
        <div>
          <span class="text-sm font-semibold block">${t('settings.data.exportFolderTitle')}</span>
          <span class="text-xs text-[var(--wiki-text-muted)] font-normal block">${t('settings.data.exportFolderDesc')}</span>
        </div>
      </div>
      <i data-lucide="chevron-down" class="w-4 h-4 text-[var(--wiki-text-muted)] transition-transform shrink-0"
        :class="showFolders ? 'rotate-180' : ''"></i>
    </button>

    <div x-show="showFolders" x-collapse class="wiki-accordion-body space-y-3">
      <div class="flex flex-wrap items-center gap-3">
        <select x-model="selectedFolderId" class="wiki-flat-select text-xs flex-1 min-w-[200px]">
          <option value="unassigned" x-text="$store.i18n.t('settings.data.unassignedFolderOption', { count: $store.characters.getFolderCharCount('unassigned') })"></option>
          <template x-for="f in $store.characters.folders" :key="f.id">
            <option :value="f.id" x-text="$store.i18n.t('settings.data.folderOption', { name: f.name, count: $store.characters.getFolderCharCount(f.id) })"></option>
          </template>
        </select>

        <button type="button" @click="$store.characters.openCreateFolderModal()" class="wiki-flat-btn">
          <i data-lucide="folder-plus" class="w-3.5 h-3.5"></i>
          <span>${t('settings.data.newFolder')}</span>
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button type="button"
          @click="$store.characters.exportFolderJSON(selectedFolderId)"
          :disabled="$store.characters.getFolderCharCount(selectedFolderId) === 0"
          class="wiki-flat-btn is-primary !px-0">
          <i data-lucide="download" class="w-3.5 h-3.5"></i>
          <span>${t('settings.data.downloadFolder')}</span>
        </button>
        <span class="wiki-flat-divider"></span>
        <button type="button"
          @click="$store.characters.copyFolderJSONToClipboard(selectedFolderId)"
          :disabled="$store.characters.getFolderCharCount(selectedFolderId) === 0"
          class="wiki-flat-btn">
          <i data-lucide="clipboard" class="w-3.5 h-3.5"></i>
          <span>${t('settings.data.copyJsonShort')}</span>
        </button>
      </div>
    </div>
  </div>

  <!-- 3. ESPACIO OCUPADO Y LIMPIEZA (COLAPSADO POR DEFECTO) -->
  <div>
    <button type="button"
      @click="showStorage = !showStorage; if (showStorage) $store.settings.refreshStorageTelemetry()"
      class="wiki-accordion-header">
      <div class="flex items-center gap-2.5 min-w-0">
        <i data-lucide="hard-drive" class="w-4 h-4 shrink-0 text-[var(--wiki-accent)]"></i>
        <div>
          <span class="text-sm font-semibold block">${t('settings.data.storageTitle')}</span>
          <span class="text-xs text-[var(--wiki-text-muted)] font-normal block"
            x-text="$store.i18n.t('settings.data.storageSubtitle', { mb: $store.settings.storageUsageMB })"></span>
        </div>
      </div>
      <i data-lucide="chevron-down" class="w-4 h-4 text-[var(--wiki-text-muted)] transition-transform shrink-0"
        :class="showStorage ? 'rotate-180' : ''"></i>
    </button>

    <div x-show="showStorage" x-collapse class="wiki-accordion-body space-y-4">
      <div class="wiki-settings-card space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span style="color: var(--wiki-text-muted);">${t('settings.data.storageTotalLabel')}</span>
          <strong class="font-mono" x-text="$store.i18n.t('settings.data.storageTotalValue', { mb: $store.settings.storageUsageMB, gb: $store.settings.storageQuotaGB, percent: Number($store.settings.storagePercentage || 0).toFixed(1) })"></strong>
        </div>
        <div class="w-full h-2 overflow-hidden" style="background: var(--wiki-bg-outer); border: 1px solid var(--wiki-border);">
          <div class="h-full transition-all duration-300" style="background-color: var(--wiki-accent);"
            :style="\`width: \${Math.max(Number($store.settings.storageUsageMB) > 0 ? 1 : 0, Math.min(100, Number($store.settings.storagePercentage || 0)))}%\`"></div>
        </div>
      </div>

      <div class="wiki-settings-card divide-y text-xs" style="border-color: var(--wiki-border);">
        <div class="flex items-center justify-between py-1.5">
          <span style="color: var(--wiki-text-muted);">${t('settings.data.breakdownSheets')} <span class="opacity-65 tabular-nums ml-1" x-text="$store.settings.storageBreakdown.rosterCount"></span></span>
          <strong class="font-mono" x-text="\`\${($store.settings.storageBreakdown.rosterBytes / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
        <div class="flex items-center justify-between py-1.5" style="border-color: var(--wiki-border);">
          <span style="color: var(--wiki-text-muted);">${t('settings.data.breakdownTierlist')} <span class="opacity-65 tabular-nums ml-1" x-text="($store.settings.storageBreakdown.tierlistGuestsCount || 0) + ($store.settings.storageBreakdown.tierlistTemplatesCount || 0)"></span></span>
          <strong class="font-mono" x-text="\`\${($store.settings.storageBreakdown.tierlistBytes / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
        <div class="flex items-center justify-between py-1.5" style="border-color: var(--wiki-border);">
          <span style="color: var(--wiki-text-muted);">${t('settings.data.breakdownBackgrounds')}</span>
          <strong class="font-mono" x-text="\`\${($store.settings.storageBreakdown.backgroundsBytes / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
        <div class="flex items-center justify-between py-1.5" style="border-color: var(--wiki-border);">
          <span style="color: var(--wiki-text-muted);">${t('settings.data.breakdownEmojis')}</span>
          <strong class="font-mono" x-text="\`\${($store.settings.storageBreakdown.emojisBytes / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
        <div class="flex items-center justify-between py-1.5" style="border-color: var(--wiki-border);">
          <span style="color: var(--wiki-text-muted);">${t('settings.data.breakdownSystem')}</span>
          <strong class="font-mono" x-text="\`\${(($store.settings.storageBreakdown.systemOverheadBytes || 0) / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <span x-show="$store.settings.storageIsPersisted"
          class="text-xs inline-flex items-center gap-1.5 font-mono"
          style="color: var(--wiki-accent);">
          <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
          <span>${t('settings.data.storageProtected')}</span>
        </span>
        <button type="button"
          x-show="!$store.settings.storageIsPersisted && $store.settings.storagePersistenceSupported"
          @click="$store.settings.requestPersistence()" class="wiki-flat-btn is-primary !px-0">
          <i data-lucide="shield" class="w-3.5 h-3.5"></i>
          <span>${t('settings.data.protectStorageBtn')}</span>
        </button>
        <span class="wiki-flat-divider"></span>
        <button type="button" @click="$store.settings.runStorageCleanup()" :disabled="$store.settings.isCleaningStorage"
          class="wiki-flat-btn">
          <i data-lucide="recycle" class="w-3.5 h-3.5" :class="$store.settings.isCleaningStorage ? 'animate-spin' : ''"></i>
          <span x-text="$store.settings.isCleaningStorage ? $store.i18n.t('settings.data.cleaningStorage') : $store.i18n.t('settings.data.cleanupBtn')"></span>
        </button>
      </div>

      <template x-if="$store.settings.heavyAssets.length > 0">
        <div class="space-y-1.5 pt-2 border-t" style="border-color: var(--wiki-border);">
          <div class="text-xs font-semibold">${t('settings.data.heavyAssetsTitle')}</div>
          <div class="space-y-1 max-h-48 overflow-y-auto divide-y" style="border-color: var(--wiki-border);">
            <template x-for="asset in $store.settings.heavyAssets" :key="asset.id">
              <div class="py-2 flex items-center justify-between gap-2 text-xs">
                <div class="min-w-0">
                  <div class="font-medium truncate" x-text="asset.name"></div>
                  <div class="text-[11px] truncate" style="color: var(--wiki-text-muted);" x-text="asset.context"></div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="font-mono text-[11px]" style="color: var(--wiki-accent);" x-text="asset.sizeFormatted"></span>
                  <button type="button" x-show="asset.actionType !== 'none'" @click="$store.settings.handleHeavyAssetAction(asset)"
                    class="wiki-flat-btn !p-1" title="${escapeHtmlAttr(t('settings.data.goToItem'))}">
                    <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
            </template>
          </div>
        </div>
      </template>
    </div>
  </div>

  <!-- 4. REINICIO DE FÁBRICA -->
  <section class="wiki-settings-section !border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div>
      <div class="text-sm font-semibold" style="color: #fb7185;">${t('settings.data.factoryResetTitle')}</div>
      <div class="text-xs" style="color: var(--wiki-text-muted);">${t('settings.data.factoryResetDesc')}</div>
    </div>
    <button type="button" @click="$store.app.openFactoryResetModal()" class="wiki-flat-btn is-danger shrink-0">
      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
      <span>${t('settings.data.factoryResetBtn')}</span>
    </button>
  </section>

</div>
`;
}
