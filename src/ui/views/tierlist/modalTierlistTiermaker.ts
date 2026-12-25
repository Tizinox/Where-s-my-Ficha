/**
 * @file src/ui/views/tierlist/modalTierlistTiermaker.ts
 * Modal de importación de plantillas web (TierMaker, TierMaker Pro y TierBuddy).
 * Estética editorial limpia y adaptable al tema activo del programa.
 */

export function renderModalTierlistTiermaker(): string {
  return `<!-- Modal de Importación Directa desde TierMaker -->
<div id="tierlist-tiermaker-modal"
  class="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm"
  x-show="$store.tierlist.showTierMakerModal" x-cloak
  @keydown.escape.window="$store.tierlist.closeTierMakerModal()"
  role="dialog" aria-modal="true" aria-labelledby="tierlist-tiermaker-modal-title">

  <!-- Backdrop click -->
  <div class="absolute inset-0" @click="$store.tierlist.closeTierMakerModal()"></div>

  <div
    data-protect-contrast="true"
    class="relative w-full max-w-2xl sm:max-w-3xl rounded-xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
    style="background-color: var(--bg-panel, #14161d); border-color: var(--border-custom, rgba(255,255,255,0.14)); color: var(--text-primary, #f1f5f9);"
    @click.stop>

    <!-- Cabecera limpia adaptada al tema -->
    <header class="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-3 shrink-0"
      style="border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, #1c1f28);">
      <div class="flex items-center gap-3 min-w-0">
        <i data-lucide="globe" class="w-5 h-5 shrink-0" style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
        <div class="min-w-0">
          <h3 id="tierlist-tiermaker-modal-title"
            class="font-title text-base sm:text-lg font-bold tracking-tight leading-snug truncate"
            style="color: var(--text-primary, #ffffff);">
            Importar plantilla web
          </h3>
          <p class="text-xs m-0 mt-0.5 truncate" style="color: var(--text-secondary, #94a3b8);">
            Importa plantillas y listas de TierMaker, TierMaker Pro o TierBuddy
          </p>
        </div>
      </div>
      <button type="button" @click="$store.tierlist.closeTierMakerModal()"
        class="wiki-flat-btn !p-1.5 shrink-0"
        aria-label="Cerrar modal">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </header>

    <!-- Cuerpo -->
    <div class="p-5 sm:p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">

      <!-- Entrada de Enlace -->
      <div class="space-y-2.5">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <label class="text-xs font-semibold tracking-wide flex items-center gap-1.5"
            style="color: var(--text-primary, #f1f5f9);">
            <i data-lucide="link" class="w-3.5 h-3.5 opacity-75" style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
            <span>Enlace de la plantilla</span>
          </label>
          <span class="text-[11px] font-mono opacity-75" style="color: var(--text-secondary, #94a3b8);">
            tiermaker.com · tiermakerpro.com · tierbuddy.com
          </span>
        </div>

        <div class="flex flex-col sm:flex-row gap-2 items-stretch">
          <div class="relative flex-1 min-w-0">
            <input type="url" x-model="$store.tierlist.tierMakerUrlInput"
              @keydown.enter.prevent="$store.tierlist.analyzeTierMakerUrl()"
              placeholder="https://tiermaker.com/create/..."
              :disabled="$store.tierlist.tierMakerIsAnalyzing"
              class="form-input w-full h-10 !pl-3.5 !pr-20 text-xs font-mono disabled:opacity-50" />

            <!-- Botón Pegar plano integrado -->
            <button type="button" @click="$store.tierlist.pasteFromClipboardToTierMaker()"
              :disabled="$store.tierlist.tierMakerIsAnalyzing"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 wiki-flat-btn !py-1 !px-2 text-[11px] font-medium disabled:opacity-40"
              title="Pegar enlace del portapapeles">
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect width="8" height="4" x="8" y="2" rx="1" ry="1"></rect>
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
              </svg>
              <span>Pegar</span>
            </button>
          </div>

          <!-- Botón Analizar -->
          <button type="button" @click="$store.tierlist.analyzeTierMakerUrl()"
            :disabled="$store.tierlist.tierMakerIsAnalyzing || !($store.tierlist.tierMakerUrlInput || '').trim()"
            class="souls-btn souls-btn-primary h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-40 disabled:pointer-events-none">
            <template x-if="!$store.tierlist.tierMakerIsAnalyzing">
              <span class="inline-flex items-center gap-1.5">
                <i data-lucide="search" class="w-3.5 h-3.5"></i>
                <span>Analizar</span>
              </span>
            </template>
            <template x-if="$store.tierlist.tierMakerIsAnalyzing">
              <span class="inline-flex items-center gap-1.5">
                <i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i>
                <span>Analizando...</span>
              </span>
            </template>
          </button>
        </div>
      </div>

      <!-- Guía Rápida compacta (estado inicial) -->
      <template x-if="!$store.tierlist.tierMakerPreview && !$store.tierlist.tierMakerIsAnalyzing">
        <div class="pt-3 border-t space-y-3" style="border-color: var(--border-subtle, rgba(255,255,255,0.08));">
          <span class="text-[11px] font-mono uppercase tracking-wider font-semibold block opacity-70"
            style="color: var(--text-secondary, #94a3b8);">
            Cómo funciona
          </span>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="p-3.5 rounded-xl border space-y-1.5"
              style="background: rgba(0,0,0,0.2); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
              <div class="flex items-center gap-2">
                <span class="text-xs font-mono font-bold" style="color: var(--wiki-accent, var(--accent, #C8AA6E));">01</span>
                <h5 class="text-xs font-semibold m-0" style="color: var(--text-primary, #f1f5f9);">Copia el enlace</h5>
              </div>
              <p class="text-[11px] m-0 leading-relaxed" style="color: var(--text-secondary, #94a3b8);">
                Abre una plantilla en TierMaker, TierMaker Pro o TierBuddy y copia su URL del navegador.
              </p>
            </div>
            <div class="p-3.5 rounded-xl border space-y-1.5"
              style="background: rgba(0,0,0,0.2); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
              <div class="flex items-center gap-2">
                <span class="text-xs font-mono font-bold" style="color: var(--wiki-accent, var(--accent, #C8AA6E));">02</span>
                <h5 class="text-xs font-semibold m-0" style="color: var(--text-primary, #f1f5f9);">Analiza el contenido</h5>
              </div>
              <p class="text-[11px] m-0 leading-relaxed" style="color: var(--text-secondary, #94a3b8);">
                Se detectan automáticamente el título, los rangos configurados y el catálogo de imágenes.
              </p>
            </div>
            <div class="p-3.5 rounded-xl border space-y-1.5"
              style="background: rgba(0,0,0,0.2); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
              <div class="flex items-center gap-2">
                <span class="text-xs font-mono font-bold" style="color: var(--wiki-accent, var(--accent, #C8AA6E));">03</span>
                <h5 class="text-xs font-semibold m-0" style="color: var(--text-primary, #f1f5f9);">Crea tu lista</h5>
              </div>
              <p class="text-[11px] m-0 leading-relaxed" style="color: var(--text-secondary, #94a3b8);">
                Ajusta las opciones de vista previa e importa todo como una nueva Tier List lista para ordenar.
              </p>
            </div>
          </div>
        </div>
      </template>

      <!-- Estado: Cargando / Analizando -->
      <template x-if="$store.tierlist.tierMakerIsAnalyzing">
        <div class="p-7 rounded-xl border flex flex-col items-center justify-center gap-5 text-center"
          style="background: rgba(0,0,0,0.22); border-color: var(--border-subtle, rgba(255,255,255,0.1));">
          <div class="relative w-24 h-24 flex items-center justify-center [perspective:800px] select-none pointer-events-none">
            <div class="tiermaker-cube-spinner">
              <div></div>
              <div></div>
              <div></div>
              <div></div>
              <div></div>
              <div></div>
            </div>
          </div>
          <div class="space-y-1">
            <h4 class="text-sm font-bold tracking-wide m-0"
              style="color: var(--text-primary, #ffffff);"
              x-text="($store.tierlist.tierMakerUrlInput || '').includes('tierbuddy.com')
                ? 'Conectando con TierBuddy...'
                : (($store.tierlist.tierMakerUrlInput || '').includes('tiermakerpro.com') ? 'Conectando con TierMaker Pro...' : 'Conectando con TierMaker...')">
            </h4>
            <p class="text-xs m-0 max-w-md leading-relaxed" style="color: var(--text-secondary, #94a3b8);">
              Extrayendo estructura de la plantilla, rangos y catálogo de imágenes.
            </p>
          </div>
        </div>
      </template>

      <!-- Estado: Error -->
      <template x-if="$store.tierlist.tierMakerError && !$store.tierlist.tierMakerIsAnalyzing">
        <div class="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 flex items-start gap-3">
          <i data-lucide="alert-triangle" class="w-4 h-4 text-rose-400 shrink-0 mt-0.5"></i>
          <div class="space-y-0.5 text-xs flex-1 min-w-0">
            <strong class="font-semibold text-rose-300 block">No se pudo procesar la plantilla</strong>
            <span class="opacity-90" x-text="$store.tierlist.tierMakerError"></span>
          </div>
        </div>
      </template>

      <!-- Estado: Vista Previa de la Plantilla Parseada -->
      <template x-if="$store.tierlist.tierMakerPreview && !$store.tierlist.tierMakerIsAnalyzing">
        <div class="space-y-5">

          <!-- Resumen editable + Rangos -->
          <div class="p-4 rounded-xl border space-y-3.5"
            style="background: rgba(0,0,0,0.22); border-color: var(--border-subtle, rgba(255,255,255,0.1));">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b"
              style="border-color: var(--border-subtle, rgba(255,255,255,0.08));">
              <div class="space-y-1 flex-1 min-w-0">
                <label class="text-[11px] font-medium block" style="color: var(--text-secondary, #94a3b8);">
                  Título de la Tier List
                </label>
                <input type="text" x-model="$store.tierlist.tierMakerPreview.title"
                  class="no-multiline w-full bg-transparent border-b pb-1 text-base sm:text-lg font-bold focus:outline-none transition-colors"
                  style="color: var(--text-primary, #ffffff); border-color: var(--border-subtle, rgba(255,255,255,0.16));"
                  placeholder="Nombre de la Tier List..." />
              </div>

              <div class="flex items-center gap-2 shrink-0 text-[11px] font-mono">
                <span class="px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5"
                  style="background: rgba(255,255,255,0.04); border-color: var(--border-subtle, rgba(255,255,255,0.1)); color: var(--text-primary, #f1f5f9);">
                  <i data-lucide="users" class="w-3.5 h-3.5" style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
                  <span x-text="\`\${$store.tierlist.tierMakerPreview.totalCount} \${$store.tierlist.tierMakerPreview.totalCount === 1 ? 'personaje' : 'personajes'}\`"></span>
                </span>
                <span class="px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5"
                  style="background: rgba(255,255,255,0.04); border-color: var(--border-subtle, rgba(255,255,255,0.1)); color: var(--text-primary, #f1f5f9);">
                  <i data-lucide="layers" class="w-3.5 h-3.5 opacity-75"></i>
                  <span x-text="\`\${$store.tierlist.getEffectivePreviewTiers().length} rangos\`"></span>
                </span>
              </div>
            </div>

            <!-- Vista previa de rangos -->
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                <span class="font-medium" style="color: var(--text-secondary, #94a3b8);">Rangos que se generarán</span>
                <span class="font-mono opacity-75" style="color: var(--text-secondary, #94a3b8);"
                  x-text="$store.tierlist.tierMakerOptions.useCustomTiers && $store.tierlist.tierMakerPreview.hasCustomTiers
                    ? 'Títulos originales'
                    : 'Rangos estándar (S, A, B, C...)'"></span>
              </div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <template x-for="t in $store.tierlist.getEffectivePreviewTiers()" :key="t.id || t.label">
                  <span class="px-2.5 py-1 rounded-md text-xs font-title font-bold text-white shadow-sm border border-white/15 max-w-xs truncate"
                    :style="\`background-color: \${t.color || '#3b82f6'};\`"
                    :title="t.label"
                    x-text="t.label"></span>
                </template>
              </div>
            </div>
          </div>

          <!-- Opciones de Importación (unificadas al tema activo) -->
          <div class="space-y-2">
            <span class="text-xs font-semibold block" style="color: var(--text-primary, #f1f5f9);">
              Opciones de importación
            </span>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <!-- Opción 1: Títulos y colores originales -->
              <div class="p-3 rounded-xl border transition-colors cursor-pointer select-none space-y-1.5"
                :style="$store.tierlist.tierMakerOptions.useCustomTiers && $store.tierlist.tierMakerPreview.hasCustomTiers
                  ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 9%, rgba(0,0,0,0.2)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent);'
                  : 'background: rgba(0,0,0,0.18); border-color: var(--border-subtle, rgba(255,255,255,0.09)); opacity: 0.78;'"
                @click="if ($store.tierlist.tierMakerPreview.hasCustomTiers) $store.tierlist.tierMakerOptions.useCustomTiers = !$store.tierlist.tierMakerOptions.useCustomTiers">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold flex items-center gap-1.5" style="color: var(--text-primary, #f1f5f9);">
                    <i data-lucide="type" class="w-3.5 h-3.5 opacity-80"></i>
                    <span>Rangos de la plantilla</span>
                  </span>
                  <div role="switch" :aria-checked="String(Boolean($store.tierlist.tierMakerOptions.useCustomTiers && $store.tierlist.tierMakerPreview.hasCustomTiers))"
                    class="w-8 h-5 rounded-full transition-colors relative shrink-0 p-0.5 border"
                    :style="$store.tierlist.tierMakerOptions.useCustomTiers && $store.tierlist.tierMakerPreview.hasCustomTiers
                      ? 'background: var(--wiki-accent, #C8AA6E); border-color: var(--wiki-accent, #C8AA6E);'
                      : 'background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.18);'">
                    <div class="w-3 h-3 rounded-full bg-white transition-transform shadow-sm"
                      :class="$store.tierlist.tierMakerOptions.useCustomTiers && $store.tierlist.tierMakerPreview.hasCustomTiers ? 'translate-x-3.5' : 'translate-x-0'"></div>
                  </div>
                </div>
                <p class="text-[11px] m-0 leading-snug" style="color: var(--text-secondary, #94a3b8);"
                  x-text="$store.tierlist.tierMakerPreview.hasCustomTiers
                    ? ($store.tierlist.tierMakerOptions.useCustomTiers
                        ? 'Conserva los títulos y colores de la plantilla.'
                        : 'Usa los rangos estándar (S, A, B, C...).')
                    : 'Esta plantilla usa los rangos estándar (S, A, B, C...).'"></p>
              </div>

              <!-- Opción 2: Personajes de la Plantilla -->
              <div class="p-3 rounded-xl border transition-colors cursor-pointer select-none space-y-1.5"
                :style="$store.tierlist.tierMakerOptions.importTemplateGuests
                  ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 9%, rgba(0,0,0,0.2)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent);'
                  : 'background: rgba(0,0,0,0.18); border-color: var(--border-subtle, rgba(255,255,255,0.09)); opacity: 0.78;'"
                @click="$store.tierlist.tierMakerOptions.importTemplateGuests = !$store.tierlist.tierMakerOptions.importTemplateGuests">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold flex items-center gap-1.5" style="color: var(--text-primary, #f1f5f9);">
                    <i data-lucide="users" class="w-3.5 h-3.5 opacity-80"></i>
                    <span>Personajes de la plantilla</span>
                  </span>
                  <div role="switch" :aria-checked="String(Boolean($store.tierlist.tierMakerOptions.importTemplateGuests))"
                    class="w-8 h-5 rounded-full transition-colors relative shrink-0 p-0.5 border"
                    :style="$store.tierlist.tierMakerOptions.importTemplateGuests
                      ? 'background: var(--wiki-accent, #C8AA6E); border-color: var(--wiki-accent, #C8AA6E);'
                      : 'background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.18);'">
                    <div class="w-3 h-3 rounded-full bg-white transition-transform shadow-sm"
                      :class="$store.tierlist.tierMakerOptions.importTemplateGuests ? 'translate-x-3.5' : 'translate-x-0'"></div>
                  </div>
                </div>
                <p class="text-[11px] m-0 leading-snug" style="color: var(--text-secondary, #94a3b8);"
                  x-text="$store.tierlist.tierMakerOptions.importTemplateGuests
                    ? \`Importa los \${$store.tierlist.tierMakerPreview.totalCount} elementos exclusivos para esta lista.\`
                    : 'Crea solo la estructura de rangos vacía.'"></p>
              </div>

              <!-- Opción 3: Fichas Registradas -->
              <div class="p-3 rounded-xl border transition-colors cursor-pointer select-none space-y-1.5"
                :style="$store.tierlist.tierMakerOptions.includeRegistered
                  ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 9%, rgba(0,0,0,0.2)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent);'
                  : 'background: rgba(0,0,0,0.18); border-color: var(--border-subtle, rgba(255,255,255,0.09)); opacity: 0.78;'"
                @click="$store.tierlist.tierMakerOptions.includeRegistered = !$store.tierlist.tierMakerOptions.includeRegistered">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold flex items-center gap-1.5" style="color: var(--text-primary, #f1f5f9);">
                    <i data-lucide="file-text" class="w-3.5 h-3.5 opacity-80"></i>
                    <span>Fichas registradas</span>
                  </span>
                  <div role="switch" :aria-checked="String(Boolean($store.tierlist.tierMakerOptions.includeRegistered))"
                    class="w-8 h-5 rounded-full transition-colors relative shrink-0 p-0.5 border"
                    :style="$store.tierlist.tierMakerOptions.includeRegistered
                      ? 'background: var(--wiki-accent, #C8AA6E); border-color: var(--wiki-accent, #C8AA6E);'
                      : 'background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.18);'">
                    <div class="w-3 h-3 rounded-full bg-white transition-transform shadow-sm"
                      :class="$store.tierlist.tierMakerOptions.includeRegistered ? 'translate-x-3.5' : 'translate-x-0'"></div>
                  </div>
                </div>
                <p class="text-[11px] m-0 leading-snug" style="color: var(--text-secondary, #94a3b8);"
                  x-text="$store.tierlist.tierMakerOptions.includeRegistered
                    ? 'Incluye tus fichas del programa en el banco.'
                    : 'Mantiene la lista aislada sin tus fichas.'"></p>
              </div>

              <!-- Opción 4: Mis Invitados -->
              <div class="p-3 rounded-xl border transition-colors cursor-pointer select-none space-y-1.5"
                :style="$store.tierlist.tierMakerOptions.includeGuests
                  ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 9%, rgba(0,0,0,0.2)); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 45%, transparent);'
                  : 'background: rgba(0,0,0,0.18); border-color: var(--border-subtle, rgba(255,255,255,0.09)); opacity: 0.78;'"
                @click="$store.tierlist.tierMakerOptions.includeGuests = !$store.tierlist.tierMakerOptions.includeGuests">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold flex items-center gap-1.5" style="color: var(--text-primary, #f1f5f9);">
                    <i data-lucide="user-check" class="w-3.5 h-3.5 opacity-80"></i>
                    <span>Mis invitados</span>
                  </span>
                  <div role="switch" :aria-checked="String(Boolean($store.tierlist.tierMakerOptions.includeGuests))"
                    class="w-8 h-5 rounded-full transition-colors relative shrink-0 p-0.5 border"
                    :style="$store.tierlist.tierMakerOptions.includeGuests
                      ? 'background: var(--wiki-accent, #C8AA6E); border-color: var(--wiki-accent, #C8AA6E);'
                      : 'background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.18);'">
                    <div class="w-3 h-3 rounded-full bg-white transition-transform shadow-sm"
                      :class="$store.tierlist.tierMakerOptions.includeGuests ? 'translate-x-3.5' : 'translate-x-0'"></div>
                  </div>
                </div>
                <p class="text-[11px] m-0 leading-snug" style="color: var(--text-secondary, #94a3b8);"
                  x-text="$store.tierlist.tierMakerOptions.includeGuests
                    ? \`Incluye tus \${($store.tierlist.guestCharacters || []).length} invitados previos en el banco.\`
                    : 'No mezcla invitados creados en otras listas.'"></p>
              </div>
            </div>
          </div>

          <!-- Catálogo detectado -->
          <div class="space-y-2">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold flex items-center gap-1.5" style="color: var(--text-primary, #f1f5f9);">
                <i data-lucide="layout-grid" class="w-3.5 h-3.5" style="color: var(--wiki-accent, var(--accent, #C8AA6E));"></i>
                <span>Catálogo detectado <span class="opacity-65 tabular-nums ml-0.5" x-text="$store.tierlist.tierMakerPreview.totalCount"></span></span>
              </span>
              <span class="text-[11px]" style="color: var(--text-secondary, #94a3b8);"
                x-text="$store.tierlist.tierMakerOptions.importTemplateGuests ? 'Se añadirán al banco' : 'Importación omitida'"></span>
            </div>

            <template x-if="$store.tierlist.tierMakerOptions.importTemplateGuests">
              <div class="p-3 rounded-xl border max-h-56 overflow-y-auto custom-scrollbar grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2"
                style="background: rgba(0,0,0,0.28); border-color: var(--border-subtle, rgba(255,255,255,0.08));">
                <template x-for="(item, idx) in $store.tierlist.tierMakerPreview.items" :key="item.id || idx">
                  <div class="rounded-lg border overflow-hidden flex flex-col items-center p-1 transition-colors hover:border-[var(--wiki-accent)]"
                    style="background: rgba(255,255,255,0.03); border-color: var(--border-subtle, rgba(255,255,255,0.08));"
                    :title="item.name">
                    <div class="w-full aspect-square rounded overflow-hidden bg-black/40">
                      <img :src="item.avatarDataUrl" :alt="item.name" loading="lazy"
                        class="w-full h-full object-cover pointer-events-none" />
                    </div>
                    <span class="w-full text-[10px] text-center truncate px-0.5 mt-1"
                      style="color: var(--text-secondary, #cbd5e1);"
                      x-text="item.name"></span>
                  </div>
                </template>
              </div>
            </template>

            <template x-if="!$store.tierlist.tierMakerOptions.importTemplateGuests">
              <div class="p-4 rounded-xl border border-dashed text-center text-xs space-y-0.5"
                style="background: rgba(0,0,0,0.16); border-color: var(--border-subtle, rgba(255,255,255,0.12)); color: var(--text-secondary, #94a3b8);">
                <p class="font-medium m-0" style="color: var(--text-primary, #e2e8f0);">Solo se importará la estructura de rangos</p>
                <p class="text-[11px] m-0 opacity-80">Las imágenes de la plantilla no se añadirán al banco.</p>
              </div>
            </template>
          </div>

        </div>
      </template>

    </div>

    <!-- Pie de modal limpio -->
    <footer class="px-5 sm:px-6 py-3.5 border-t flex items-center justify-between gap-3 flex-wrap shrink-0"
      style="border-color: var(--border-subtle, rgba(255,255,255,0.1)); background-color: var(--bg-panel-elevated, #1c1f28);">
      <span class="text-[11px] hidden sm:inline-flex items-center gap-1.5" style="color: var(--text-secondary, #94a3b8);">
        <i data-lucide="shield-check" class="w-3.5 h-3.5 text-emerald-400 shrink-0"></i>
        <span>Conversión optimizada a WebP</span>
      </span>

      <div class="flex items-center gap-2 ml-auto">
        <button type="button" @click="$store.tierlist.closeTierMakerModal()"
          class="wiki-flat-btn !px-3.5 !py-2 text-xs">
          Cancelar
        </button>

        <button type="button" @click="$store.tierlist.confirmImportTierMaker()"
          :disabled="!$store.tierlist.tierMakerPreview || $store.tierlist.tierMakerIsAnalyzing"
          class="souls-btn souls-btn-primary text-xs px-4 py-2 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-35 disabled:pointer-events-none">
          <i data-lucide="download" class="w-3.5 h-3.5"></i>
          <span x-text="$store.tierlist.tierMakerOptions.importTemplateGuests ? 'Importar como nueva Tier List' : 'Crear solo con rangos'"></span>
        </button>
      </div>
    </footer>

  </div>
</div>
`;
}
