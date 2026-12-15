/**
 * @file src/ui/views/tierlist/modalTierlistGuest.ts
 * Modal unificado de creación/edición de operativos sin ficha:
 * - Modo individual (1 imagen, URL o edición)
 * - Cambio automático a modo lote al seleccionar o arrastrar 2+ imágenes
 */

export function renderModalTierlistGuest(): string {
  return `<!-- Modal Unificado de Personajes sin Ficha (Individual y Lote Automático) -->
<div id="tierlist-guest-modal"
  class="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
  x-show="$store.tierlist.showAddGuestModal" x-cloak
  @keydown.escape.window="!$store.app.showCropper && !$store.tierlist.isProcessingBatch && $store.tierlist.closeAddGuestModal()"
  role="dialog" aria-modal="true">

  <!-- Fondo oscuro que captura clics afuera (no cierra si el Cropper o el lote está procesando) -->
  <div class="absolute inset-0" @click="!$store.app.showCropper && !$store.tierlist.isProcessingBatch && $store.tierlist.closeAddGuestModal()"></div>

  <div
    data-protect-contrast="true"
    class="relative w-full max-w-2xl sm:max-w-3xl bg-[#0b0e17] border border-violet-500/40 rounded-2xl shadow-[0_0_30px_rgba(168,85,247,0.18)] shadow-2xl overflow-hidden flex flex-col text-parchment-cream"
    @click.stop>

    <!-- Modal Header (Adaptativo: Individual / Edición / Lote) -->
    <div
      class="px-6 sm:px-7 py-5 border-b border-white/10 bg-gradient-to-r from-violet-950/60 to-black/80 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3.5 min-w-0">
        <div
          class="p-2.5 rounded-xl bg-violet-600/25 text-violet-300 border border-violet-500/40 shadow-[0_0_15px_rgba(168,85,247,0.3)] shrink-0">
          <i x-show="$store.tierlist.guestModalMode !== 'batch'" data-lucide="user-plus" class="w-5 h-5"></i>
          <i x-show="$store.tierlist.guestModalMode === 'batch'" data-lucide="images" class="w-5 h-5" x-cloak></i>
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2.5 flex-wrap">
            <h3 class="font-title text-xl font-bold text-white uppercase tracking-wider leading-tight"
              x-text="$store.tierlist.guestModalMode === 'batch'
                ? 'Añadir Operativos en Lote'
                : ($store.tierlist.editingGuestId ? 'Editar Operativo sin Ficha' : 'Añadir Operativo sin Ficha')"></h3>
            <template x-if="$store.tierlist.guestModalMode === 'batch'">
              <span class="text-[10px] font-mono px-2.5 py-0.5 rounded-full border border-violet-400/50 bg-violet-500/20 text-violet-200 font-bold"
                x-text="\`\${$store.tierlist.batchGuestsQueue.length} \${$store.tierlist.batchGuestsQueue.length === 1 ? 'Operativo' : 'Operativos'}\`">
              </span>
            </template>
          </div>
          <p class="text-xs font-mono text-slate-400 truncate"
            x-text="$store.tierlist.guestModalMode === 'batch'
              ? 'Varias imágenes detectadas: revisa o edita sus nombres antes de añadirlas juntas al banco'
              : ($store.tierlist.editingGuestId
                ? 'Modifica el nombre o encuadre de este operativo de la Tier List'
                : 'Sube 1 imagen para modo individual o selecciona varias para trabajar en lote')"></p>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <template x-if="$store.tierlist.guestModalMode === 'batch'">
          <button type="button" :disabled="$store.tierlist.isProcessingBatch"
            @click="$store.tierlist.switchGuestModalToSingle()"
            class="px-2.5 py-1.5 rounded-lg border border-white/15 hover:border-white/30 bg-white/5 hover:bg-white/10 text-[11px] font-mono font-bold text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
            title="Volver al formulario individual">
            ← Individual
          </button>
        </template>
        <button type="button" :disabled="$store.tierlist.isProcessingBatch"
          @click="$store.tierlist.closeAddGuestModal()"
          class="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40">
          <i data-lucide="x" class="w-4.5 h-4.5"></i>
        </button>
      </div>
    </div>

    <!-- ================================================================
         CUERPO MODO INDIVIDUAL
         ================================================================ -->
    <div x-show="$store.tierlist.guestModalMode !== 'batch'" class="p-6 sm:p-7 space-y-6 overflow-y-auto max-h-[78vh] custom-scrollbar">
      <!-- Banner informativo adaptativo -->
      <div class="p-4 rounded-xl border text-xs font-mono flex items-start gap-3.5 transition-all"
        :class="$store.settings.persistGuestCharacters ? 'bg-purple-950/40 border-purple-500/40 text-purple-200' : 'bg-violet-950/30 border-violet-500/30 text-violet-200/90'">
        <i data-lucide="info" class="w-5 h-5 text-violet-400 shrink-0 mt-0.5"></i>
        <div class="space-y-0.5 leading-relaxed">
          <span class="font-bold block text-sm"
            x-text="$store.settings.persistGuestCharacters ? 'MEMORIA PERSISTENTE ACTIVADA' : 'MODO TEMPORAL DE SESIÓN'"></span>
          <span
            x-text="$store.settings.persistGuestCharacters ? 'Este operativo se guardará en tu navegador y seguirá disponible en el tablero o banco aunque recargues la página.' : 'Este personaje solo existirá durante esta sesión. No ocupará base de datos completa. Puedes activar la memoria permanente en Configuración ➔ Tier List y Sistema.'"></span>
        </div>
      </div>

      <!-- Alcance: Solo esta Tier List vs Todas las Tier Lists (oculto al editar personajes de Plantilla) -->
      <div x-show="!$store.tierlist.editingGuestIsTemplate" class="space-y-2">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <label class="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
            ¿Dónde aparecerá este invitado?
          </label>
          <span class="text-[10px] font-mono text-slate-400"
            x-text="$store.tierlist.guestForm.scope === 'global' ? 'Compartido entre tus Tier Lists' : ('Exclusivo de «' + ($store.tierlist.currentList?.title || 'esta lista') + '»')"></span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button type="button"
            @click="$store.tierlist.guestForm.scope = 'list'"
            class="px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5"
            :class="$store.tierlist.guestForm.scope !== 'global'
              ? 'bg-violet-600/25 border-violet-400 text-white shadow-[0_0_12px_rgba(168,85,247,0.2)]'
              : 'bg-black/50 border-white/15 text-slate-400 hover:text-slate-200 hover:border-white/25'">
            <div class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              :class="$store.tierlist.guestForm.scope !== 'global' ? 'bg-violet-500/30 text-violet-200' : 'bg-white/5 text-slate-400'">
              <i data-lucide="lock" class="w-3.5 h-3.5"></i>
            </div>
            <div class="min-w-0">
              <span class="block text-xs font-mono font-bold leading-tight">Solo esta Tier List</span>
              <span class="block text-[10px] font-mono opacity-75 truncate"
                x-text="$store.tierlist.currentList?.title || 'Lista actual'"></span>
            </div>
          </button>

          <button type="button"
            @click="$store.tierlist.guestForm.scope = 'global'"
            class="px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5"
            :class="$store.tierlist.guestForm.scope === 'global'
              ? 'bg-cyan-600/20 border-cyan-400 text-white shadow-[0_0_12px_rgba(34,211,238,0.18)]'
              : 'bg-black/50 border-white/15 text-slate-400 hover:text-slate-200 hover:border-white/25'">
            <div class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              :class="$store.tierlist.guestForm.scope === 'global' ? 'bg-cyan-500/25 text-cyan-200' : 'bg-white/5 text-slate-400'">
              <i data-lucide="globe" class="w-3.5 h-3.5"></i>
            </div>
            <div class="min-w-0">
              <span class="block text-xs font-mono font-bold leading-tight">Todas las Tier Lists</span>
              <span class="block text-[10px] font-mono opacity-75 truncate">Disponible en general</span>
            </div>
          </button>
        </div>
      </div>

      <!-- Input: Nombre -->
      <div class="space-y-1.5">
        <label class="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
          Nombre del Personaje <span class="text-rose-400">*</span>
        </label>
        <input type="text" x-model="$store.tierlist.guestForm.name"
          @keydown.enter.prevent="$store.tierlist.createGuestCharacter()"
          placeholder="Ej: Gojo Satoru, Shadow the Hedgehog, Operativo Alfa..."
          class="w-full px-4 py-3 rounded-xl bg-black/70 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-400 transition-colors shadow-inner" />
      </div>

      <!-- Input: Rol o Etiqueta Rápida (Opcional) -->
      <div class="space-y-1.5">
        <label class="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between gap-2 flex-wrap">
          <span>Rol, Categoría o Franquicia (Opcional)</span>
          <span class="text-[10px] text-slate-500 font-mono">Ej: Antagonista, DLC, S1, JoJo Part 5</span>
        </label>
        <input type="text" x-model="$store.tierlist.guestForm.role"
          @keydown.enter.prevent="$store.tierlist.createGuestCharacter()"
          placeholder="Ej: Villano, DLC, Temporada 1, JoJo Part 5..."
          class="w-full px-4 py-2.5 rounded-xl bg-black/70 border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-400 transition-colors shadow-inner font-mono" />
      </div>

      <!-- Input: Foto de Perfil (PFP) o GIF (Admite 1 o múltiples archivos) -->
      <div class="space-y-2.5">
        <label class="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
          Foto de Perfil (PFP / GIF / Imagen)
        </label>

        <!-- Archivo(s) local(es) — 1 archivo = modo individual, 2+ = cambia a modo lote -->
        <label
          @dragover.prevent
          @drop.prevent="$store.tierlist.handleGuestImageFileDrop($event)"
          class="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-white/20 bg-black/40 hover:bg-violet-950/25 hover:border-violet-400/60 cursor-pointer transition-all text-center group min-h-[128px] w-full">
          <i data-lucide="upload"
            class="w-6 h-6 text-slate-400 group-hover:text-violet-400 mb-2 transition-transform group-hover:scale-110"></i>
          <span class="text-xs font-mono font-bold text-slate-200 group-hover:text-white"
            x-text="$store.tierlist.editingGuestId ? 'Subir o Arrastrar Imagen' : 'Subir o Arrastrar Imagen(es)'"></span>
          <span class="text-[10px] text-slate-400 mt-1 leading-snug"
            x-text="$store.tierlist.editingGuestId
              ? 'PNG, JPG, WebP, GIF (Autocompleta nombre)'
              : 'PNG, JPG, WebP, GIF · Selecciona varias para modo lote'"></span>
          <input type="file" :multiple="!$store.tierlist.editingGuestId" accept="image/*,.gif,.webp" class="hidden"
            @change="$store.tierlist.handleGuestImageUpload($event)" />
        </label>
      </div>

      <!-- Live Preview del Token (centrado con aire y proporción fiel al tablero) -->
      <div class="p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row items-center gap-6">
        <div class="shrink-0 flex flex-col items-center justify-center min-w-[136px] py-1 space-y-2.5">
          <span class="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold text-center">
            Vista Previa
          </span>
          <div
            class="relative rounded-xl overflow-hidden flex items-center justify-center mx-auto border-2 transition-all shadow-xl bg-transparent"
            :style="[
              $store.tierlist.getTokenPreviewBoxStyle(),
              $store.settings.hideGuestBadge
                ? 'border-color: rgba(255,255,255,0.3); box-shadow: 0 0 12px rgba(0,0,0,0.6);'
                : 'border-color: #a855f7; box-shadow: 0 0 16px rgba(168,85,247,0.4);'
            ].join(' ')">
            <template x-if="$store.tierlist.guestForm.pfpPreview || $store.tierlist.guestForm.pfpUrl">
              <img :src="$store.tierlist.guestForm.pfpPreview || $store.tierlist.guestForm.pfpUrl"
                :class="$store.tierlist.getTokenPreviewImageClass()"
                @load="$store.tierlist.captureGuestPreviewRatio($el)"
                :style="$store.tierlist.guestForm.avatarTransform || ''" alt="Preview" />
            </template>
            <template x-if="!($store.tierlist.guestForm.pfpPreview || $store.tierlist.guestForm.pfpUrl)">
              <span class="font-title text-2xl font-bold"
                :class="$store.settings.hideGuestBadge ? 'text-white/90' : 'text-violet-300'"
                x-text="($store.tierlist.guestForm.name || '?').charAt(0).toUpperCase()"></span>
            </template>
            <div
              class="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black via-black/85 to-transparent px-1.5 pt-2.5 pb-1 pointer-events-none z-10">
              <p class="text-[9px] font-mono text-center text-white truncate font-bold"
                x-text="$store.tierlist.guestForm.name || 'Invitado'"></p>
            </div>
            <template x-if="!$store.settings.hideGuestBadge">
              <span
                class="absolute top-1 left-1 px-1 py-0.2 rounded text-[7px] font-mono font-bold bg-violet-600 text-white z-20 shadow-sm border border-violet-300/40 pointer-events-none">GUEST</span>
            </template>
          </div>

          <!-- Botones de Acción para la Imagen Cargada -->
          <template x-if="$store.tierlist.guestForm.pfpPreview || $store.tierlist.guestForm.pfpUrl">
            <div class="flex items-center justify-center gap-1.5 pt-0.5">
              <button type="button" @click="$store.tierlist.openCropperForCurrentGuestImage()"
                class="px-2.5 py-1 rounded-lg bg-violet-600/30 hover:bg-violet-600/60 border border-violet-400/40 text-violet-200 text-[10px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm hover:scale-105"
                title="Volver a abrir el encuadre para rotar, espejar o cambiar proporción">
                <i data-lucide="crop" class="w-3 h-3 text-violet-300"></i>
                <span>Encuadrar</span>
              </button>
              <button type="button" @click="$store.tierlist.clearGuestImage()"
                class="p-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 border border-rose-500/40 text-rose-300 transition-colors cursor-pointer"
                title="Quitar imagen">
                <i data-lucide="trash-2" class="w-3 h-3"></i>
              </button>
            </div>
          </template>
        </div>

        <div class="text-xs text-slate-300 font-mono space-y-2 flex-1 text-center sm:text-left">
          <div class="flex items-center justify-center sm:justify-start gap-2">
            <i data-lucide="eye" class="w-4 h-4 text-violet-400 shrink-0"></i>
            <p class="font-bold text-white uppercase tracking-wider">Así lucirá en el tablero y banco:</p>
          </div>
          <p class="text-slate-400 leading-relaxed text-[11px]">
            Podrás arrastrarlo libremente a cualquier rango (S, A, B, etc.) o devolverlo al banco disponible. La vista previa respeta la proporción activa de tu lista (<span class="text-violet-300 font-bold" x-text="$store.tierlist.tokenAspectRatioLabel"></span>).
          </p>
        </div>
      </div>
    </div>

    <!-- ================================================================
         CUERPO MODO LOTE AUTOMÁTICO (2+ IMÁGENES)
         ================================================================ -->
    <div x-show="$store.tierlist.guestModalMode === 'batch'" x-cloak
      @dragover.prevent
      @drop.prevent="$store.tierlist.handleGuestImageFileDrop($event)"
      class="p-6 sm:p-7 space-y-5 overflow-y-auto max-h-[74vh] custom-scrollbar">

      <!-- Zona rápida para añadir aún más imágenes al lote -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-violet-400/35 bg-violet-950/20">
        <div class="flex items-center gap-3 min-w-0">
          <i data-lucide="file-check-2" class="w-4.5 h-4.5 text-violet-300 shrink-0"></i>
          <div class="text-xs font-mono min-w-0">
            <span class="font-bold text-violet-200 block">Nombres detectados automáticamente</span>
            <span class="text-[11px] text-slate-400">Puedes editar cada nombre abajo o arrastrar más imágenes aquí para sumarlas al lote.</span>
          </div>
        </div>
        <label class="px-3 py-2 rounded-lg bg-violet-600/25 hover:bg-violet-600/40 border border-violet-400/40 text-violet-100 text-[11px] font-mono font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-all">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          <span>Añadir más</span>
          <input type="file" multiple accept="image/*,.gif,.webp" class="hidden"
            :disabled="$store.tierlist.isProcessingBatch"
            @change="$store.tierlist.handleGuestImageUpload($event)" />
        </label>
      </div>

      <!-- Alcance del Lote: Solo esta Tier List vs Todas las Tier Lists -->
      <div class="p-3.5 rounded-xl border border-white/10 bg-black/50 space-y-2">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
            <i data-lucide="layers" class="w-3.5 h-3.5 text-violet-400"></i>
            <span>¿Dónde aparecerá este lote?</span>
          </span>
          <span class="text-[10px] font-mono text-slate-400"
            x-text="$store.tierlist.guestForm.scope === 'global' ? 'Visible en todas tus Tier Lists' : ('Exclusivo de «' + ($store.tierlist.currentList?.title || 'esta lista') + '»')"></span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button type="button" :disabled="$store.tierlist.isProcessingBatch"
            @click="$store.tierlist.guestForm.scope = 'list'"
            class="px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 disabled:opacity-40"
            :class="$store.tierlist.guestForm.scope !== 'global'
              ? 'bg-violet-600/25 border-violet-400 text-white shadow-[0_0_12px_rgba(168,85,247,0.2)]'
              : 'bg-black/60 border-white/15 text-slate-400 hover:text-slate-200 hover:border-white/25'">
            <div class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              :class="$store.tierlist.guestForm.scope !== 'global' ? 'bg-violet-500/30 text-violet-200' : 'bg-white/5 text-slate-400'">
              <i data-lucide="lock" class="w-3.5 h-3.5"></i>
            </div>
            <div class="min-w-0">
              <span class="block text-xs font-mono font-bold leading-tight">Solo esta Tier List</span>
              <span class="block text-[10px] font-mono opacity-75 truncate"
                x-text="$store.tierlist.currentList?.title || 'Lista actual'"></span>
            </div>
          </button>

          <button type="button" :disabled="$store.tierlist.isProcessingBatch"
            @click="$store.tierlist.guestForm.scope = 'global'"
            class="px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 disabled:opacity-40"
            :class="$store.tierlist.guestForm.scope === 'global'
              ? 'bg-cyan-600/20 border-cyan-400 text-white shadow-[0_0_12px_rgba(34,211,238,0.18)]'
              : 'bg-black/60 border-white/15 text-slate-400 hover:text-slate-200 hover:border-white/25'">
            <div class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              :class="$store.tierlist.guestForm.scope === 'global' ? 'bg-cyan-500/25 text-cyan-200' : 'bg-white/5 text-slate-400'">
              <i data-lucide="globe" class="w-3.5 h-3.5"></i>
            </div>
            <div class="min-w-0">
              <span class="block text-xs font-mono font-bold leading-tight">Todas las Tier Lists</span>
              <span class="block text-[10px] font-mono opacity-75 truncate">Disponible en general</span>
            </div>
          </button>
        </div>
      </div>

      <!-- Barra de Configuración y Etiquetado Rápido en Lote -->
      <div class="p-4 rounded-xl border border-white/10 space-y-3 bg-black/60 shadow-inner">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
            <i data-lucide="sparkles" class="w-3.5 h-3.5 text-violet-400"></i>
            <span>Acciones Rápidas para todo el Lote</span>
          </span>
          <span class="text-[10px] font-mono text-slate-400">Aplica metadatos en un clic</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
          <!-- Rol / Etiqueta Global -->
          <div class="space-y-1.5">
            <label class="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
              <i data-lucide="tag" class="w-3 h-3 text-violet-400"></i>
              <span>Rol / Categoría Común:</span>
            </label>
            <div class="flex items-center gap-1.5">
              <input type="text" x-model="$store.tierlist.batchDefaultRole"
                @keydown.enter.prevent="$store.tierlist.applyBatchRoleToAll()"
                placeholder="Ej: DLC 1, Villano, Battle Cats..."
                class="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-black/80 border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-400 font-mono transition-colors shadow-inner" />
              <button type="button" @click="$store.tierlist.applyBatchRoleToAll()"
                class="px-3 py-1.5 rounded-lg bg-violet-600/30 hover:bg-violet-600/50 border border-violet-500/40 text-violet-200 hover:text-white font-mono text-xs font-bold transition-all cursor-pointer shrink-0 shadow-sm">
                Aplicar
              </button>
            </div>
          </div>

          <!-- Prefijo Rápido a Nombres -->
          <div class="space-y-1.5">
            <label class="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
              <i data-lucide="type" class="w-3 h-3 text-cyan-400"></i>
              <span>Prefijo a Nombres:</span>
            </label>
            <div class="flex items-center gap-1.5">
              <input type="text" x-model="$store.tierlist.batchNamePrefix"
                @keydown.enter.prevent="$store.tierlist.applyBatchPrefixToAll()"
                placeholder="Ej: SF6 - , Parte 5 - "
                class="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-black/80 border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono transition-colors shadow-inner" />
              <button type="button" @click="$store.tierlist.applyBatchPrefixToAll()"
                class="px-3 py-1.5 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-500/40 text-cyan-200 hover:text-white font-mono text-xs font-bold transition-all cursor-pointer shrink-0 shadow-sm">
                Añadir
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Barra de Progreso durante Importación -->
      <div x-show="$store.tierlist.isProcessingBatch" x-transition class="p-4 rounded-xl bg-black/70 border border-violet-500/40 space-y-2">
        <div class="flex items-center justify-between text-xs font-mono">
          <span class="font-bold flex items-center gap-2 text-violet-300">
            <i data-lucide="refresh-cw" class="w-3.5 h-3.5 animate-spin"></i>
            Procesando e importando operativos...
          </span>
          <span class="text-white font-bold" x-text="\`\${$store.tierlist.batchProcessingProgress}%\`"></span>
        </div>
        <div class="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
          <div class="h-full rounded-full transition-all duration-200 bg-gradient-to-r from-violet-500 to-fuchsia-500"
            :style="\`width: \${$store.tierlist.batchProcessingProgress}%;\`"></div>
        </div>
      </div>

      <!-- Lista de Operativos Detectados -->
      <div class="space-y-2.5 max-h-[42vh] overflow-y-auto pr-1.5 custom-scrollbar">
        <template x-for="(item, index) in $store.tierlist.batchGuestsQueue" :key="item.id">
          <div class="p-3 rounded-xl border border-white/10 bg-black/60 hover:border-white/20 transition-all flex items-center gap-3.5">
            <!-- Miniatura / Avatar (respeta proporción sin recortar) -->
            <div class="w-14 h-12 rounded-xl border border-white/15 bg-transparent overflow-hidden relative shrink-0 shadow-md flex items-center justify-center">
              <template x-if="item.previewUrl">
                <img :src="item.previewUrl" class="w-full h-full object-contain" :style="item.avatarTransform || ''" alt="" />
              </template>
              <template x-if="!item.previewUrl">
                <span class="font-title text-lg font-bold text-violet-300" x-text="(item.name || '?').charAt(0).toUpperCase()"></span>
              </template>
              <template x-if="item.isGif">
                <span class="absolute bottom-0 inset-x-0 text-center text-[8px] font-mono font-black bg-pink-600/90 text-white tracking-widest uppercase">GIF</span>
              </template>
            </div>

            <!-- Entrada de Nombre y Metadatos -->
            <div class="flex-1 min-w-0 space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <label class="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                  <span class="text-violet-300">#<span x-text="index + 1"></span></span>
                  <span>Nombre del Personaje</span>
                </label>
                <span class="text-[9.5px] font-mono text-slate-400" x-text="item.sizeKB > 0 ? \`\${item.sizeKB} KB\` : 'Pack'"></span>
              </div>
              <div class="flex flex-col sm:flex-row items-center gap-2">
                <input type="text" x-model="item.name" :disabled="$store.tierlist.isProcessingBatch"
                  placeholder="Nombre del personaje..."
                  class="flex-1 w-full px-3 py-1.5 rounded-lg bg-black/80 border border-white/15 focus:border-violet-400 text-xs text-white placeholder-slate-500 focus:outline-none font-mono transition-colors shadow-inner" />
                <div class="w-full sm:w-44 flex items-center gap-1">
                  <i data-lucide="tag" class="w-3 h-3 text-violet-400 shrink-0"></i>
                  <input type="text" x-model="item.role" :disabled="$store.tierlist.isProcessingBatch"
                    placeholder="Rol / Etiqueta..."
                    class="w-full px-2.5 py-1.5 rounded-lg bg-black/80 border border-white/15 focus:border-violet-400 text-xs text-violet-200 placeholder-slate-500 focus:outline-none font-mono transition-colors shadow-inner"
                    title="Rol, franquicia o etiqueta para este personaje" />
                </div>
              </div>
            </div>

            <!-- Botón de Descarte Individual -->
            <button type="button" :disabled="$store.tierlist.isProcessingBatch"
              @click="$store.tierlist.removeBatchGuestItem(item.id)"
              class="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0 disabled:opacity-40"
              title="Descartar este archivo">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
          </div>
        </template>
      </div>
    </div>

    <!-- Modal Footer (Adaptativo: Individual / Lote) -->
    <div class="px-6 sm:px-7 py-4 border-t border-white/10 bg-black/60 flex items-center justify-between gap-3.5 flex-wrap">
      <!-- Lado izquierdo: Promover a Ficha Oficial (edición) o contador de lote -->
      <div>
        <template x-if="$store.tierlist.guestModalMode !== 'batch' && $store.tierlist.editingGuestId">
          <button type="button" @click="$store.tierlist.promoteGuestToOfficial($store.tierlist.editingGuestId)"
            class="px-4 py-2.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/50 text-emerald-300 hover:text-white font-mono text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-md hover:scale-[1.02]"
            title="Convertir este invitado en una ficha oficial permanente guardada en tu colección">
            <i data-lucide="sparkles" class="w-4 h-4 text-emerald-400"></i>
            <span>Convertir en Ficha Oficial</span>
          </button>
        </template>

        <template x-if="$store.tierlist.guestModalMode === 'batch'">
          <div class="text-xs font-mono text-slate-400 flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-violet-400 animate-pulse"></span>
            <span x-text="\`\${$store.tierlist.batchGuestsQueue.length} \${$store.tierlist.batchGuestsQueue.length === 1 ? 'operativo listo para añadir' : 'operativos listos para añadir'}\`"></span>
          </div>
        </template>
      </div>

      <!-- Lado derecho: Acciones -->
      <div class="flex items-center gap-3 ml-auto">
        <button type="button" :disabled="$store.tierlist.isProcessingBatch"
          @click="$store.tierlist.closeAddGuestModal()"
          class="px-5 py-2.5 rounded-xl text-xs font-mono font-bold text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-40">
          Cancelar
        </button>

        <template x-if="$store.tierlist.guestModalMode !== 'batch'">
          <button type="button" @click="$store.tierlist.createGuestCharacter()"
            :disabled="!($store.tierlist.guestForm.name || '').trim()"
            class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg shadow-violet-900/40 transition-all hover:scale-[1.02] disabled:opacity-40 disabled:pointer-events-none cursor-pointer">
            <i data-lucide="check" class="w-4 h-4 stroke-[2.5]"></i>
            <span x-text="$store.tierlist.editingGuestId ? 'Guardar Cambios' : 'Añadir al Banco'"></span>
          </button>
        </template>

        <template x-if="$store.tierlist.guestModalMode === 'batch'">
          <button type="button"
            :disabled="$store.tierlist.isProcessingBatch || $store.tierlist.batchGuestsQueue.length === 0"
            @click="$store.tierlist.confirmBatchGuestsImport()"
            class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg shadow-violet-900/40 transition-all hover:scale-[1.02] disabled:opacity-40 disabled:pointer-events-none cursor-pointer">
            <i data-lucide="image-plus" class="w-4 h-4"></i>
            <span x-text="$store.tierlist.guestForm.scope === 'global'
              ? \`Añadir a todas (\${$store.tierlist.batchGuestsQueue.length})\`
              : \`Añadir a esta Tier (\${$store.tierlist.batchGuestsQueue.length})\`"></span>
          </button>
        </template>
      </div>
    </div>
  </div>
</div>
`;
}
