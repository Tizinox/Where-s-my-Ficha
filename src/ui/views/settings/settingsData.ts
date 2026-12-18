/**
 * @file src/ui/views/settings/settingsData.ts
 */

export function renderSettingsData(): string {
  return `<!-- SUB-PESTAÑA 5: COPIAS DE SEGURIDAD Y DATOS (1 COLUMNA INTUITIVA) -->
<div x-data="{ showFolders: false, showStorage: false, selectedFolderId: $store.characters.folders?.[0]?.id || 'unassigned' }"
  class="space-y-5">

  <div class="wiki-settings-pane-head">
    <h2 class="wiki-settings-pane-title">Copias de Seguridad y Datos</h2>
    <p class="wiki-settings-pane-desc">Exporta tus fichas para guardarlas a salvo, restaura archivos o gestiona el espacio usado.</p>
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
        x-text="\`\${summary.chars} fichas · \${summary.folders} carpetas · \${summary.kits} kits · \${summary.tierlists} Tier List · \${summary.emojis} emojis\`"></span>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
      <!-- Columna Izquierda: Guardar copia de seguridad -->
      <div class="wiki-settings-card flex flex-col justify-between gap-4">
        <div class="space-y-3">
          <div>
            <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Guardar copia de seguridad</div>
            <p class="text-xs mt-1 m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
              Respalda en un solo archivo <code class="font-mono">.json</code> todas tus fichas, carpetas, temas propios, fondos, favicon, Tier Lists y emojis.
            </p>
          </div>

          <!-- Acción principal #1: Copia completa real (centrada) -->
          <div class="flex justify-center pt-1">
            <button type="button" @click="$store.characters.exportAllJSON()" class="wiki-flat-btn is-primary w-full justify-center py-2.5 border"
              style="border-color: color-mix(in srgb, var(--wiki-accent) 40%, transparent); background: color-mix(in srgb, var(--wiki-accent) 8%, transparent);">
              <i data-lucide="download" class="w-4 h-4"></i>
              <span>Descargar copia completa (.json)</span>
            </button>
          </div>
        </div>

        <!-- Bloque secundario separado: Solo ficha activa (muestra el nombre exacto) -->
        <div class="pt-3 border-t space-y-2.5" style="border-color: var(--wiki-border);">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-mono uppercase tracking-wider" style="color: var(--wiki-text-muted);">Solo ficha activa</span>
            <span class="font-semibold truncate max-w-[160px]" style="color: var(--wiki-accent);"
              x-text="$store.characters.active ? ($store.characters.active.name || 'Sin nombre') : 'Ninguna abierta'"></span>
          </div>

          <div class="space-y-2" x-show="$store.characters.active">
            <div class="flex flex-wrap items-center justify-center gap-2">
              <button type="button" @click="$store.characters.exportJSON()"
                class="wiki-flat-btn"
                title="Descargar solo la ficha activa en formato .json">
                <i data-lucide="file-text" class="w-3.5 h-3.5 shrink-0"></i>
                <span>Descargar .json</span>
              </button>
              <span class="wiki-flat-divider"></span>
              <button type="button" @click="$store.characters.copyActiveJSONToClipboard()"
                class="wiki-flat-btn"
                title="Copiar el código JSON de la ficha activa al portapapeles">
                <i data-lucide="copy" class="w-3.5 h-3.5 shrink-0"></i>
                <span>Copiar .json</span>
              </button>
            </div>
            <div class="flex justify-center" x-show="$store.characters.active?.sheetType !== 'classic'">
              <button type="button"
                @click="$store.settings.closeModal(); $store.app.openExportModal(null)"
                class="wiki-flat-btn"
                title="Exportar esta ficha como imagen PNG para compartir (no restaurable)">
                <i data-lucide="file-image" class="w-3.5 h-3.5 shrink-0"></i>
                <span>Exportar como Imagen PNG (compartir)</span>
              </button>
            </div>
          </div>

          <p x-show="!$store.characters.active" class="text-[11px] m-0 italic text-center" style="color: var(--wiki-text-dim);">
            Abre una ficha desde el panel principal para exportarla individualmente.
          </p>
        </div>
      </div>

      <!-- Columna Derecha: Restaurar o importar (con zona real de arrastre) -->
      <div class="wiki-settings-card flex flex-col justify-between gap-3"
        x-data="{ isDragging: false }"
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="isDragging = false; $store.characters.handleJSONDrop($event)">
        <div>
          <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Restaurar o importar</div>
          <p class="text-xs mt-1 m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
            Admite copias completas, carpetas o fichas sueltas en <code class="font-mono">.json</code>. Antes de aplicar, siempre verás una vista previa.
          </p>
        </div>

        <input x-ref="settingsJsonFileInput" type="file" accept=".json,application/json" class="hidden"
          @change="$store.characters.importJSON($event)" />

        <!-- Dropzone interactivo visible -->
        <button type="button"
          @click="$refs.settingsJsonFileInput.click()"
          class="flex-1 min-h-[104px] w-full p-4 border border-dashed flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer bg-transparent"
          :style="isDragging
            ? 'border-color: var(--wiki-accent); background: var(--wiki-accent-dim); color: var(--wiki-text-main);'
            : 'border-color: var(--wiki-border-strong); color: var(--wiki-text-muted);'">
          <i data-lucide="upload-cloud" class="w-6 h-6" :style="isDragging ? 'color: var(--wiki-accent);' : 'color: var(--wiki-accent); opacity: 0.85;'"></i>
          <span class="text-xs font-semibold text-[var(--wiki-text-main)]"
            x-text="isDragging ? 'Suelta el archivo .json aquí' : 'Arrastra tu archivo .json aquí'"></span>
          <span class="text-[11px]" style="color: var(--wiki-text-muted);">o haz clic para elegir desde tu equipo</span>
        </button>

        <!-- Opciones alternativas de pegado (centradas) -->
        <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button type="button" @click="$store.characters.pasteJSONFromClipboard()"
            class="wiki-flat-btn"
            title="Leer JSON directamente desde el portapapeles">
            <i data-lucide="clipboard" class="w-3.5 h-3.5 shrink-0"></i>
            <span>Pegar portapapeles</span>
          </button>
          <span class="wiki-flat-divider"></span>
          <button type="button"
            @click="$store.characters.jsonPreview.manualInputOpen = !$store.characters.jsonPreview.manualInputOpen"
            class="wiki-flat-btn"
            :class="{ 'is-active': $store.characters.jsonPreview.manualInputOpen }"
            title="Abrir cuadro de texto para pegar JSON manualmente">
            <i data-lucide="code-2" class="w-3.5 h-3.5 shrink-0"></i>
            <span x-text="$store.characters.jsonPreview.manualInputOpen ? 'Cerrar texto' : 'Pegar manual'"></span>
          </button>
        </div>
      </div>
    </div>

    <!-- Pegar JSON manual cuando el usuario lo abre -->
    <div x-show="$store.characters.jsonPreview.manualInputOpen" x-cloak class="pt-3 border-t space-y-2.5" style="border-color: var(--wiki-border);">
      <div class="flex items-center justify-between text-xs">
        <span class="font-semibold">Pegar contenido JSON manualmente</span>
        <button type="button" @click="$store.characters.jsonPreview.manualInputText = ''"
          class="wiki-flat-btn is-danger !py-0">Limpiar</button>
      </div>
      <textarea x-model="$store.characters.jsonPreview.manualInputText" placeholder="{ ... }" rows="4"
        class="souls-textarea text-xs font-mono resize-y"></textarea>
      <button type="button" @click="$store.characters.processManualJSONInput()" class="wiki-flat-btn is-primary !px-0">
        <i data-lucide="file-search" class="w-3.5 h-3.5"></i>
        <span>Revisar e importar</span>
      </button>
    </div>
  </section>

  <!-- 2. EXPORTAR POR CARPETA (COLAPSADO POR DEFECTO) -->
  <div>
    <button type="button" @click="showFolders = !showFolders" class="wiki-accordion-header">
      <div class="flex items-center gap-2.5 min-w-0">
        <i data-lucide="folder-output" class="w-4 h-4 shrink-0 text-[var(--wiki-accent)]"></i>
        <div>
          <span class="text-sm font-semibold block">Exportar solo una carpeta</span>
          <span class="text-xs text-[var(--wiki-text-muted)] font-normal block">Descarga o comparte únicamente los personajes de una categoría</span>
        </div>
      </div>
      <i data-lucide="chevron-down" class="w-4 h-4 text-[var(--wiki-text-muted)] transition-transform shrink-0"
        :class="showFolders ? 'rotate-180' : ''"></i>
    </button>

    <div x-show="showFolders" x-collapse class="wiki-accordion-body space-y-3">
      <div class="flex flex-wrap items-center gap-3">
        <select x-model="selectedFolderId" class="wiki-flat-select text-xs flex-1 min-w-[200px]">
          <option value="unassigned" x-text="\`Sin carpeta (\${$store.characters.getFolderCharCount('unassigned')} fichas)\`"></option>
          <template x-for="f in $store.characters.folders" :key="f.id">
            <option :value="f.id" x-text="\`\${f.name} (\${$store.characters.getFolderCharCount(f.id)} fichas)\`"></option>
          </template>
        </select>

        <button type="button" @click="$store.characters.openCreateFolderModal()" class="wiki-flat-btn">
          <i data-lucide="folder-plus" class="w-3.5 h-3.5"></i>
          <span>Nueva carpeta</span>
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button type="button"
          @click="$store.characters.exportFolderJSON(selectedFolderId)"
          :disabled="$store.characters.getFolderCharCount(selectedFolderId) === 0"
          class="wiki-flat-btn is-primary !px-0">
          <i data-lucide="download" class="w-3.5 h-3.5"></i>
          <span>Descargar carpeta</span>
        </button>
        <span class="wiki-flat-divider"></span>
        <button type="button"
          @click="$store.characters.copyFolderJSONToClipboard(selectedFolderId)"
          :disabled="$store.characters.getFolderCharCount(selectedFolderId) === 0"
          class="wiki-flat-btn">
          <i data-lucide="clipboard" class="w-3.5 h-3.5"></i>
          <span>Copiar JSON</span>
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
          <span class="text-sm font-semibold block">Espacio usado en el navegador</span>
          <span class="text-xs text-[var(--wiki-text-muted)] font-normal block"
            x-text="\`\${$store.settings.storageUsageMB} MB usados · Ver desglose, archivos grandes o limpiar caché\`"></span>
        </div>
      </div>
      <i data-lucide="chevron-down" class="w-4 h-4 text-[var(--wiki-text-muted)] transition-transform shrink-0"
        :class="showStorage ? 'rotate-180' : ''"></i>
    </button>

    <div x-show="showStorage" x-collapse class="wiki-accordion-body space-y-4">
      <div class="wiki-settings-card space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span style="color: var(--wiki-text-muted);">Espacio total utilizado</span>
          <strong class="font-mono" x-text="\`\${$store.settings.storageUsageMB} MB de \${$store.settings.storageQuotaGB} GB\`"></strong>
        </div>
        <div class="w-full h-2 overflow-hidden" style="background: var(--wiki-bg-outer); border: 1px solid var(--wiki-border);">
          <div class="h-full transition-all duration-300" style="background-color: var(--wiki-accent);"
            :style="\`width: \${Math.max(2, Math.min(100, $store.settings.storagePercentage * 10))}%\`"></div>
        </div>
      </div>

      <div class="wiki-settings-card divide-y text-xs" style="border-color: var(--wiki-border);">
        <div class="flex items-center justify-between py-1.5">
          <span style="color: var(--wiki-text-muted);">Fichas (<span x-text="$store.settings.storageBreakdown.rosterCount"></span>)</span>
          <strong class="font-mono" x-text="\`\${($store.settings.storageBreakdown.rosterBytes / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
        <div class="flex items-center justify-between py-1.5" style="border-color: var(--wiki-border);">
          <span style="color: var(--wiki-text-muted);">Tier List (<span x-text="($store.settings.storageBreakdown.tierlistGuestsCount || 0) + ($store.settings.storageBreakdown.tierlistTemplatesCount || 0)"></span>)</span>
          <strong class="font-mono" x-text="\`\${($store.settings.storageBreakdown.tierlistBytes / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
        <div class="flex items-center justify-between py-1.5" style="border-color: var(--wiki-border);">
          <span style="color: var(--wiki-text-muted);">Fondos</span>
          <strong class="font-mono" x-text="\`\${($store.settings.storageBreakdown.backgroundsBytes / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
        <div class="flex items-center justify-between py-1.5" style="border-color: var(--wiki-border);">
          <span style="color: var(--wiki-text-muted);">Emojis</span>
          <strong class="font-mono" x-text="\`\${($store.settings.storageBreakdown.emojisBytes / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
        <div class="flex items-center justify-between py-1.5" style="border-color: var(--wiki-border);">
          <span style="color: var(--wiki-text-muted);">Sistema y caché</span>
          <strong class="font-mono" x-text="\`\${(($store.settings.storageBreakdown.systemOverheadBytes || 0) / (1024 * 1024)).toFixed(1)} MB\`"></strong>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <span x-show="$store.settings.storageIsPersisted"
          class="text-xs inline-flex items-center gap-1.5 font-mono"
          style="color: var(--wiki-accent);">
          <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
          <span>Almacenamiento protegido</span>
        </span>
        <button type="button"
          x-show="!$store.settings.storageIsPersisted && $store.settings.storagePersistenceSupported"
          @click="$store.settings.requestPersistence()" class="wiki-flat-btn is-primary !px-0">
          <i data-lucide="shield" class="w-3.5 h-3.5"></i>
          <span>Proteger datos contra limpieza del navegador</span>
        </button>
        <span class="wiki-flat-divider"></span>
        <button type="button" @click="$store.settings.runStorageCleanup()" :disabled="$store.settings.isCleaningStorage"
          class="wiki-flat-btn">
          <i data-lucide="recycle" class="w-3.5 h-3.5" :class="$store.settings.isCleaningStorage ? 'animate-spin' : ''"></i>
          <span x-text="$store.settings.isCleaningStorage ? 'Limpiando...' : 'Limpiar archivos temporales'"></span>
        </button>
      </div>

      <template x-if="$store.settings.heavyAssets.length > 0">
        <div class="space-y-1.5 pt-2 border-t" style="border-color: var(--wiki-border);">
          <div class="text-xs font-semibold">Imágenes más pesadas (&gt; 1 MB)</div>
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
                    class="wiki-flat-btn !p-1" title="Ir al elemento">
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
      <div class="text-sm font-semibold" style="color: #fb7185;">Empezar desde cero</div>
      <div class="text-xs" style="color: var(--wiki-text-muted);">Borra fichas locales y restaura todo a estado inicial (pide confirmación).</div>
    </div>
    <button type="button" @click="$store.app.openFactoryResetModal()" class="wiki-flat-btn is-danger shrink-0">
      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
      <span>Borrar todo</span>
    </button>
  </section>

</div>
`;
}
