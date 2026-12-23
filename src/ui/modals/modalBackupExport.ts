/**
 * @file src/ui/modals/modalBackupExport.ts
 * Mini-menú previo a la exportación de copia de seguridad sellada (.wimsf.zip).
 * Permite elegir exactamente qué secciones incluir (por defecto todas activas).
 */

export function renderModalBackupExport(): string {
  return `<!-- Mini-menú de Exportación Selectiva de Copia de Seguridad (.wimsf.zip) -->
<div id="backup-export-modal"
  x-data="{
    get summary() { return $store.characters.getFullBackupSummary(); },
    get opts() { return $store.characters.backupExportModal; },
    get allSelected() {
      const o = this.opts;
      return Boolean(o.includeCharacters && o.includeFolders && o.includeConfig && o.includeKits && o.includeTierLists && o.includeEmojis);
    },
    get anySelected() {
      const o = this.opts;
      return Boolean(o.includeCharacters || o.includeFolders || o.includeConfig || o.includeKits || o.includeTierLists || o.includeEmojis);
    }
  }"
  x-show="$store.characters.backupExportModal.isOpen"
  x-cloak
  x-transition:enter="transition ease-out duration-150"
  x-transition:enter-start="opacity-0"
  x-transition:enter-end="opacity-100"
  x-transition:leave="transition ease-in duration-100"
  x-transition:leave-start="opacity-100"
  x-transition:leave-end="opacity-0"
  @keydown.escape.window="if ($store.characters.backupExportModal.isOpen) $store.characters.closeBackupExportModal()"
  @click.self="$store.characters.closeBackupExportModal()"
  class="fixed inset-0 z-[100060] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
  role="dialog" aria-modal="true" aria-labelledby="backup-export-modal-title">

  <div data-protect-contrast="true"
    class="relative w-full max-w-md rounded-xl border shadow-2xl overflow-hidden flex flex-col"
    style="background: var(--bg-panel, #14161d); border-color: var(--border-custom, rgba(255,255,255,0.14)); color: var(--text-primary, #eef0f6);"
    @click.stop>

    <!-- Cabecera -->
    <div class="px-5 py-3.5 border-b flex items-center justify-between gap-3"
      style="background: var(--bg-panel-elevated, #1c1f28); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
      <div class="flex items-center gap-2.5 min-w-0">
        <i data-lucide="archive" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
        <div class="min-w-0">
          <h3 id="backup-export-modal-title"
            class="font-title text-base font-bold uppercase tracking-wider leading-tight truncate"
            style="color: var(--text-primary, #eef0f6);">
            Exportar copia (.zip)
          </h3>
          <p class="text-[11px] truncate m-0 mt-0.5" style="color: var(--text-secondary, #94a3b8);">
            Elige qué quieres incluir en el respaldo sellado
          </p>
        </div>
      </div>

      <button type="button" @click="$store.characters.closeBackupExportModal()"
        class="wiki-flat-btn !p-1.5 shrink-0" title="Cerrar" aria-label="Cerrar menú de exportación">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>

    <!-- Lista de secciones a incluir -->
    <div class="px-5 py-4 space-y-2.5 max-h-[65vh] overflow-y-auto custom-scrollbar">
      <div class="flex items-center justify-between text-[11px] pb-1">
        <span class="font-mono uppercase tracking-wider" style="color: var(--text-secondary, #94a3b8);">
          Contenido del paquete
        </span>
        <button type="button"
          data-backup-toggle-all="true"
          @click="$store.characters.setBackupExportAll(!allSelected)"
          class="wiki-flat-btn !py-0 !px-1 text-[11px] font-mono"
          style="color: var(--wiki-accent, var(--accent, #C8AA6E));"
          x-text="allSelected ? 'Desmarcar todo' : 'Marcar todo'">
        </button>
      </div>

      <!-- 1. Fichas -->
      <label class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors hover:bg-white/[0.03]"
        :style="opts.includeCharacters
          ? 'border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 6%, transparent);'
          : 'border-color: var(--border-subtle, rgba(255,255,255,0.08));'">
        <div class="flex items-center gap-2.5 min-w-0">
          <i data-lucide="users" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
          <div class="min-w-0">
            <span class="block text-xs font-semibold truncate">Fichas de personajes</span>
            <span class="block text-[10.5px] font-mono opacity-75"
              x-text="\`\${summary.chars} \${summary.chars === 1 ? 'ficha' : 'fichas'} con avatares, galerías y secciones\`"></span>
          </div>
        </div>
        <input type="checkbox" data-backup-opt="characters"
          x-model="$store.characters.backupExportModal.includeCharacters"
          class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 shrink-0 cursor-pointer" />
      </label>

      <!-- 2. Carpetas -->
      <label class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors hover:bg-white/[0.03]"
        :style="opts.includeFolders
          ? 'border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 6%, transparent);'
          : 'border-color: var(--border-subtle, rgba(255,255,255,0.08));'">
        <div class="flex items-center gap-2.5 min-w-0">
          <i data-lucide="folder" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
          <div class="min-w-0">
            <span class="block text-xs font-semibold truncate">Carpetas y categorías</span>
            <span class="block text-[10.5px] font-mono opacity-75"
              x-text="\`\${summary.folders} \${summary.folders === 1 ? 'carpeta' : 'carpetas'} con logos y colores\`"></span>
          </div>
        </div>
        <input type="checkbox" data-backup-opt="folders"
          x-model="$store.characters.backupExportModal.includeFolders"
          class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 shrink-0 cursor-pointer" />
      </label>

      <!-- 3. Configuración (ajustes, fondos, favicon, plantillas) -->
      <label class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors hover:bg-white/[0.03]"
        :style="opts.includeConfig
          ? 'border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 6%, transparent);'
          : 'border-color: var(--border-subtle, rgba(255,255,255,0.08));'">
        <div class="flex items-center gap-2.5 min-w-0">
          <i data-lucide="sliders" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
          <div class="min-w-0">
            <span class="block text-xs font-semibold truncate">Configuración y entorno</span>
            <span class="block text-[10.5px] font-mono opacity-75">Ajustes, fondos, favicon y plantillas</span>
          </div>
        </div>
        <input type="checkbox" data-backup-opt="config"
          x-model="$store.characters.backupExportModal.includeConfig"
          class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 shrink-0 cursor-pointer" />
      </label>

      <!-- 4. Kits de temas -->
      <label class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors hover:bg-white/[0.03]"
        :style="opts.includeKits
          ? 'border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 6%, transparent);'
          : 'border-color: var(--border-subtle, rgba(255,255,255,0.08));'">
        <div class="flex items-center gap-2.5 min-w-0">
          <i data-lucide="palette" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
          <div class="min-w-0">
            <span class="block text-xs font-semibold truncate">Kits de temas</span>
            <span class="block text-[10.5px] font-mono opacity-75"
              x-text="\`\${summary.kits} \${summary.kits === 1 ? 'kit personalizado' : 'kits personalizados'}\`"></span>
          </div>
        </div>
        <input type="checkbox" data-backup-opt="kits"
          x-model="$store.characters.backupExportModal.includeKits"
          class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 shrink-0 cursor-pointer" />
      </label>

      <!-- 5. Tier Lists -->
      <label class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors hover:bg-white/[0.03]"
        :style="opts.includeTierLists
          ? 'border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 6%, transparent);'
          : 'border-color: var(--border-subtle, rgba(255,255,255,0.08));'">
        <div class="flex items-center gap-2.5 min-w-0">
          <i data-lucide="trophy" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
          <div class="min-w-0">
            <span class="block text-xs font-semibold truncate">Tier Lists</span>
            <span class="block text-[10.5px] font-mono opacity-75"
              x-text="\`\${summary.tierlists} \${summary.tierlists === 1 ? 'lista' : 'listas'} con invitados y emblemas\`"></span>
          </div>
        </div>
        <input type="checkbox" data-backup-opt="tierlists"
          x-model="$store.characters.backupExportModal.includeTierLists"
          class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 shrink-0 cursor-pointer" />
      </label>

      <!-- 6. Emojis personalizados -->
      <label class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors hover:bg-white/[0.03]"
        :style="opts.includeEmojis
          ? 'border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent); background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 6%, transparent);'
          : 'border-color: var(--border-subtle, rgba(255,255,255,0.08));'">
        <div class="flex items-center gap-2.5 min-w-0">
          <i data-lucide="smile" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
          <div class="min-w-0">
            <span class="block text-xs font-semibold truncate">Emojis personalizados</span>
            <span class="block text-[10.5px] font-mono opacity-75"
              x-text="\`\${summary.emojis} \${summary.emojis === 1 ? 'emoji' : 'emojis'} en tu biblioteca\`"></span>
          </div>
        </div>
        <input type="checkbox" data-backup-opt="emojis"
          x-model="$store.characters.backupExportModal.includeEmojis"
          class="accent-[var(--wiki-accent,#C8AA6E)] w-4 h-4 shrink-0 cursor-pointer" />
      </label>
    </div>

    <!-- Pie con acciones -->
    <div class="px-5 py-3 border-t flex items-center justify-between gap-2"
      style="background: var(--bg-panel-elevated, #1c1f28); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
      <button type="button" @click="$store.characters.closeBackupExportModal()"
        class="wiki-flat-btn !px-3 !py-1.5 text-xs font-mono">
        Cancelar
      </button>

      <button type="button"
        data-confirm-backup-zip-export="true"
        @click="$store.characters.confirmBackupZipExport()"
        :disabled="!anySelected || $store.characters.isExportingBackup"
        class="px-4 py-1.5 rounded-lg text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
        style="background: var(--wiki-accent, var(--accent, #C8AA6E)); color: #0c0e14;">
        <i data-lucide="shield-check" class="w-3.5 h-3.5" x-show="!$store.characters.isExportingBackup"></i>
        <i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin" x-show="$store.characters.isExportingBackup" x-cloak></i>
        <span x-text="$store.characters.isExportingBackup ? 'Empaquetando...' : 'Descargar .zip'"></span>
      </button>
    </div>
  </div>
</div>`;
}
