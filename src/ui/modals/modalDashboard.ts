/**
 * @file src/ui/modals/modalDashboard.ts
 */

export function renderModalDashboard(): string {
  return `<!-- ==============================================================
     DIÁLOGOS DE CONFIRMACIÓN Y GESTIÓN DE PERSONAJES
     (Renombrar, Eliminar y Restablecer)
     Nota: El Panel Principal ahora reside en /src/partials/views/dashboard.html
     ============================================================== -->



  <!-- ==============================================================
     RENAME DIALOG
     ============================================================== -->
  <div id="rename-dialog" class="confirm-dialog" x-show="$store.characters.renameTarget !== null" x-cloak x-data="{ get val() { return $store.characters.renameTarget?.name ?? '' },
             set val(v) { if ($store.characters.renameTarget) $store.characters.renameTarget.name = v; } }"
    x-transition @keydown.escape.window="$store.characters.renameTarget = null">
    <div class="confirm-box border-ink-teal/40 space-y-4">
      <div class="flex items-center justify-center gap-2 text-ink-teal">
        <i data-lucide="pencil" class="w-5 h-5"></i>
        <h3 class="font-title text-lg">Renombrar personaje</h3>
      </div>
      <input id="rename-input" type="text" class="rename-input text-center" placeholder="Nuevo nombre." x-model="val"
        @keydown.enter="$store.characters.rename($store.characters.renameTarget.id, val)"
        x-effect="if ($store.characters.renameTarget) $nextTick(() => $el.focus())" />
      <div class="flex gap-2 justify-center">
        <button class="header-btn-ghost px-4" @click="$store.characters.renameTarget = null">Cancelar</button>
        <button id="btn-rename-confirm" class="header-btn-edit px-4"
          @click="$store.characters.rename($store.characters.renameTarget.id, val)">Guardar</button>
      </div>
    </div>
  </div>


  <!-- ==============================================================
     DELETE CONFIRM DIALOG
     ============================================================== -->
  <div id="delete-dialog" class="confirm-dialog" x-data x-show="$store.characters.deleteTarget !== null" x-cloak
    x-transition @keydown.escape.window="$store.characters.cancelDelete()">
    <!-- Click outside to cancel -->
    <div class="absolute inset-0" @click="$store.characters.cancelDelete()"></div>

    <div class="confirm-box relative z-10 space-y-4">
      <!-- Title y Icon -->
      <div class="flex items-center justify-center gap-2 text-accent-ruby">
        <i data-lucide="triangle-alert" class="w-6 h-6"></i>
        <h3 class="font-title text-lg uppercase tracking-wider">¿Eliminar personaje?</h3>
      </div>

      <!-- Warning Message -->
      <p class="text-ink-sage text-sm leading-relaxed px-1" x-text="
        '¿Estás seguro de que quieres eliminar «'
        + ($store.characters.list.find(c => c.id === $store.characters.deleteTarget)?.name ?? '')
        + '»? Esta acción no se puede deshacer.'
      "></p>

      <!-- Buttons with Hold-to-Delete (3s) Protection -->
      <div class="flex items-center justify-center gap-4 pt-4 border-t border-parchment-brown/20">
        <button type="button"
          class="wiki-flat-btn px-3.5 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer"
          @click="$store.characters.cancelDelete()">
          Cancelar
        </button>

        <button id="btn-delete-confirm" type="button"
          x-data="{
            holding: false,
            progress: 0,
            rafId: null,
            startTs: 0,
            durationMs: 3000,
            startHold(e) {
              if (this.holding) return;
              if (e && typeof e.button === 'number' && e.button !== 0) return;
              this.holding = true;
              this.progress = 0;
              this.startTs = performance.now();
              const tick = (now) => {
                if (!this.holding) return;
                const elapsed = now - this.startTs;
                this.progress = Math.min(100, (elapsed / this.durationMs) * 100);
                if (elapsed >= this.durationMs) {
                  const target = $store.characters.deleteTarget;
                  this.cancelHold();
                  if (target !== null) $store.characters.deleteChar(target);
                  return;
                }
                this.rafId = requestAnimationFrame(tick);
              };
              this.rafId = requestAnimationFrame(tick);
            },
            cancelHold() {
              this.holding = false;
              this.progress = 0;
              if (this.rafId) {
                cancelAnimationFrame(this.rafId);
                this.rafId = null;
              }
            }
          }"
          x-effect="if ($store.characters.deleteTarget === null) cancelHold()"
          @pointerdown.prevent="startHold($event)"
          @pointerup="cancelHold()"
          @pointerleave="cancelHold()"
          @pointercancel="cancelHold()"
          @keydown.space.prevent="startHold()"
          @keydown.enter.prevent="startHold()"
          @keyup.space="cancelHold()"
          @keyup.enter="cancelHold()"
          @blur="cancelHold()"
          class="relative overflow-hidden px-4 py-2 text-xs font-title font-bold uppercase tracking-wider flex items-center justify-center gap-2 rounded-lg transition-all select-none cursor-pointer bg-transparent border-0 text-accent-ruby hover:bg-accent-ruby/10"
          :class="holding ? '!text-white scale-[0.98]' : ''"
          title="Mantén presionado durante 3 segundos para confirmar la eliminación">
          <span aria-hidden="true"
            class="absolute inset-y-0 left-0 bg-accent-ruby pointer-events-none"
            :style="'width: ' + progress + '%;'"></span>
          <i data-lucide="trash-2" class="w-4 h-4 relative z-10"></i>
          <span class="relative z-10"
            x-text="holding ? ('Mantén... ' + Math.max(0.1, ((100 - progress) / 100) * 3).toFixed(1) + 's') : 'Mantén 3s para eliminar'"></span>
        </button>
      </div>
    </div>
  </div>

  <!-- ==============================================================
     DELETE BATCH CONFIRM DIALOG (MULTISELECCIÓN)
     ============================================================== -->
  <div id="delete-batch-dialog" class="confirm-dialog" x-data x-show="$store.characters.deleteBatchModalOpen" x-cloak
    x-transition @keydown.escape.window="$store.characters.cancelDeleteBatch()">
    <!-- Click outside to cancel -->
    <div class="absolute inset-0" @click="$store.characters.cancelDeleteBatch()"></div>

    <div class="confirm-box relative z-10 space-y-4 max-w-md w-full">
      <!-- Title y Icon -->
      <div class="flex items-center justify-center gap-2 text-accent-ruby">
        <i data-lucide="triangle-alert" class="w-6 h-6"></i>
        <h3 class="font-title text-lg uppercase tracking-wider"
          x-text="\`¿Eliminar \${$store.characters.selectedCount} \${$store.characters.selectedCount === 1 ? 'personaje' : 'personajes'}?\`"></h3>
      </div>

      <!-- Warning Message -->
      <p class="text-ink-sage text-sm leading-relaxed px-1 text-center">
        ¿Estás seguro de que deseas eliminar permanentemente las fichas seleccionadas? Esta acción borrará todos sus datos y no se puede deshacer.
      </p>

      <!-- Mini stack de avatares de las fichas a eliminar -->
      <div class="flex items-center justify-center gap-2 py-1 overflow-x-auto max-w-full">
        <template x-for="c in $store.characters.selectedCharacters.slice(0, 6)" :key="c.id">
          <div class="w-9 h-9 rounded-xl overflow-hidden border border-rose-500/40 bg-black/80 shrink-0 shadow-md relative"
            :title="c.name">
            <template x-if="c.basics?.useIconForPfp ? Boolean(c.basics?.iconDataUrl || c.basics?.avatarDataUrl) : Boolean(c.basics?.avatarDataUrl || c.basics?.iconDataUrl)">
              <img :src="c.basics?.useIconForPfp ? (c.basics?.iconDataUrl || c.basics?.avatarDataUrl) : (c.basics?.avatarDataUrl || c.basics?.iconDataUrl)"
                class="w-full h-full object-cover pointer-events-none" alt="" />
            </template>
            <template x-if="!(c.basics?.useIconForPfp ? Boolean(c.basics?.iconDataUrl || c.basics?.avatarDataUrl) : Boolean(c.basics?.avatarDataUrl || c.basics?.iconDataUrl))">
              <div class="w-full h-full flex items-center justify-center text-xs font-bold text-white bg-slate-800"
                x-text="(c.name || '?').charAt(0).toUpperCase()"></div>
            </template>
          </div>
        </template>
        <template x-if="$store.characters.selectedCount > 6">
          <div class="w-9 h-9 rounded-xl border border-rose-500/50 bg-rose-500/20 text-rose-300 font-mono font-bold text-xs flex items-center justify-center shrink-0"
            x-text="\`+\${$store.characters.selectedCount - 6}\`"></div>
        </template>
      </div>

      <!-- Buttons with Hold-to-Delete (3s) Protection -->
      <div class="flex items-center justify-center gap-4 pt-4 border-t border-parchment-brown/20">
        <button type="button"
          class="wiki-flat-btn px-3.5 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer"
          @click="$store.characters.cancelDeleteBatch()">
          Cancelar
        </button>

        <button id="btn-delete-batch-confirm" type="button"
          x-data="{
            holding: false,
            progress: 0,
            rafId: null,
            startTs: 0,
            durationMs: 3000,
            startHold(e) {
              if (this.holding) return;
              if (e && typeof e.button === 'number' && e.button !== 0) return;
              this.holding = true;
              this.progress = 0;
              this.startTs = performance.now();
              const tick = (now) => {
                if (!this.holding) return;
                const elapsed = now - this.startTs;
                this.progress = Math.min(100, (elapsed / this.durationMs) * 100);
                if (elapsed >= this.durationMs) {
                  this.cancelHold();
                  $store.characters.executeDeleteSelected();
                  return;
                }
                this.rafId = requestAnimationFrame(tick);
              };
              this.rafId = requestAnimationFrame(tick);
            },
            cancelHold() {
              this.holding = false;
              this.progress = 0;
              if (this.rafId) {
                cancelAnimationFrame(this.rafId);
                this.rafId = null;
              }
            }
          }"
          x-effect="if (!$store.characters.deleteBatchModalOpen) cancelHold()"
          @pointerdown.prevent="startHold($event)"
          @pointerup="cancelHold()"
          @pointerleave="cancelHold()"
          @pointercancel="cancelHold()"
          @keydown.space.prevent="startHold()"
          @keydown.enter.prevent="startHold()"
          @keyup.space="cancelHold()"
          @keyup.enter="cancelHold()"
          @blur="cancelHold()"
          class="relative overflow-hidden px-4 py-2 text-xs font-title font-bold uppercase tracking-wider flex items-center justify-center gap-2 rounded-lg transition-all select-none cursor-pointer bg-transparent border-0 text-accent-ruby hover:bg-accent-ruby/10"
          :class="holding ? '!text-white scale-[0.98]' : ''"
          title="Mantén presionado durante 3 segundos para confirmar la eliminación">
          <span aria-hidden="true"
            class="absolute inset-y-0 left-0 bg-accent-ruby pointer-events-none"
            :style="'width: ' + progress + '%;'"></span>
          <i data-lucide="trash-2" class="w-4 h-4 relative z-10"></i>
          <span class="relative z-10"
            x-text="holding ? ('Mantén... ' + Math.max(0.1, ((100 - progress) / 100) * 3).toFixed(1) + 's') : 'Mantén 3s para eliminar'"></span>
        </button>
      </div>
    </div>
  </div>

  <!-- ==============================================================
     RESET CHARACTER CONFIRMATION MODAL (5s COOLDOWN)
     ============================================================== -->
  <div id="reset-modal" class="modal-backdrop no-print z-[99999]" x-show="$store.app.showResetModal" x-cloak x-data
    x-transition:enter="transition ease-out duration-200" x-transition:enter-start="opacity-0"
    x-transition:enter-end="opacity-100" x-transition:leave="transition ease-in duration-150"
    x-transition:leave-start="opacity-100" x-transition:leave-end="opacity-0"
    @keydown.escape.window="$store.app.closeResetModal()" role="dialog" aria-modal="true"
    aria-labelledby="reset-modal-title">

    <!-- Backdrop click to close -->
    <div class="absolute inset-0" @click="$store.app.closeResetModal()"></div>

    <div
      data-protect-contrast="true" class="modal-box relative w-full max-w-lg border border-accent-ruby/50 shadow-[0_0_50px_rgba(255,0,60,0.25),0_24px_80px_rgba(0,0,0,0.9)] z-10">

      <!-- Modal Header -->
      <div class="modal-header bg-slate-950/90 border-b border-accent-ruby/30 flex items-center justify-between p-4">
        <div>
          <div
            class="font-mono text-[10px] text-accent-ruby tracking-widest uppercase flex items-center gap-1.5 font-bold">
            <span class="inline-block w-2 h-2 rounded-full bg-accent-ruby animate-pulse"></span>
            OVERWRITE PROTOCOL // RESET DE FICHA
          </div>
          <h3 id="reset-modal-title" class="font-title text-lg text-white flex items-center gap-2 mt-0.5">
            <i data-lucide="triangle-alert" class="w-5 h-5 text-accent-ruby shrink-0"></i>
            Confirmar Restablecimiento Definitivo
          </h3>
        </div>
        <button class="header-btn-ghost p-1.5 rounded-lg hover:text-accent-ruby hover:border-accent-ruby/40"
          @click="$store.app.closeResetModal()" aria-label="Cerrar modal">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>

      <!-- Modal Body -->
      <div class="modal-body space-y-4 p-5 bg-gradient-to-b from-slate-950 to-slate-900">

        <!-- Warning Banner -->
        <div class="p-3.5 rounded bg-accent-ruby/10 border border-accent-ruby/40 flex items-start gap-3">
          <div class="p-2 rounded bg-accent-ruby/20 border border-accent-ruby/40 text-accent-ruby shrink-0 mt-0.5">
            <i data-lucide="skull" class="w-5 h-5"></i>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-accent-ruby uppercase tracking-wider font-mono">¡Advertencia de Purga de Datos!</p>
            <p class="text-slate-300 leading-relaxed">
              Estás a punto de borrar completamente todos los datos, imágenes y configuraciones de:
            </p>
            <p class="font-title text-sm text-white bg-slate-950/90 px-2.5 py-1 rounded border border-accent-ruby/30 inline-block truncate max-w-full"
              x-text="$store.app.resetTargetCharName || $store.characters.active?.name || 'Operativo'">
            </p>
          </div>
        </div>

        <!-- Módulos Afectados -->
        <div class="space-y-2">
          <p class="text-[11px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <i data-lucide="layers" class="w-3.5 h-3.5 text-accent-ruby"></i>
            Elementos que serán purgados a estado de fábrica:
          </p>

          <div class="grid grid-cols-2 gap-2 text-xs font-mono">
            <div class="p-2 rounded bg-slate-950/60 border border-slate-800 flex items-center gap-2 text-slate-300">
              <span class="w-1.5 h-1.5 rounded-full bg-accent-ruby shrink-0"></span>
              <span class="truncate">Avatar, Banner y Icono</span>
            </div>
            <div class="p-2 rounded bg-slate-950/60 border border-slate-800 flex items-center gap-2 text-slate-300">
              <span class="w-1.5 h-1.5 rounded-full bg-accent-ruby shrink-0"></span>
              <span class="truncate">Galería y Multimedia</span>
            </div>
            <div class="p-2 rounded bg-slate-950/60 border border-slate-800 flex items-center gap-2 text-slate-300">
              <span class="w-1.5 h-1.5 rounded-full bg-accent-ruby shrink-0"></span>
              <span class="truncate">Cuerpo, Mente y Ejes</span>
            </div>
            <div class="p-2 rounded bg-slate-950/60 border border-slate-800 flex items-center gap-2 text-slate-300">
              <span class="w-1.5 h-1.5 rounded-full bg-accent-ruby shrink-0"></span>
              <span class="truncate">Habilidades y Hechizos</span>
            </div>
            <div class="p-2 rounded bg-slate-950/60 border border-slate-800 flex items-center gap-2 text-slate-300">
              <span class="w-1.5 h-1.5 rounded-full bg-accent-ruby shrink-0"></span>
              <span class="truncate">Arsenal</span>
            </div>
            <div class="p-2 rounded bg-slate-950/60 border border-slate-800 flex items-center gap-2 text-slate-300">
              <span class="w-1.5 h-1.5 rounded-full bg-accent-ruby shrink-0"></span>
              <span class="truncate">Power Scaling y Stats</span>
            </div>
          </div>
        </div>

        <!-- Cooldown / Progress Visual Bar -->
        <div class="p-3 rounded bg-slate-950 border border-slate-800 space-y-2">
          <div class="flex items-center justify-between text-xs font-mono">
            <span class="flex items-center gap-1.5"
              :class="$store.app.resetCountdown > 0 ? 'text-accent-gold' : 'text-emerald-400'">
              <i :data-lucide="$store.app.resetCountdown > 0 ? 'lock' : 'unlock'" class="w-3.5 h-3.5"></i>
              <span
                x-text="$store.app.resetCountdown > 0 ? 'COOLDOWN DE SEGURIDAD ACTIVADO:' : 'DESBLOQUEADO — CONFIRMACIA“N LISTA'"></span>
            </span>
            <span class="font-bold" :class="$store.app.resetCountdown > 0 ? 'text-accent-gold' : 'text-emerald-400'"
              x-text="$store.app.resetCountdown > 0 ? \`\${$store.app.resetCountdown}s\` : '0s'"></span>
          </div>

          <!-- Progress Bar Container -->
          <div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800 relative">
            <div class="h-full transition-all duration-1000 ease-linear rounded-full"
              :class="$store.app.resetCountdown > 0 ? 'bg-accent-gold shadow-[0_0_8px_rgba(255,215,0,0.5)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'"
              :style="\`width: \${((5 - $store.app.resetCountdown) / 5) * 100}%\`"></div>
          </div>
        </div>

      </div>

      <!-- Modal Footer -->
      <div class="modal-footer bg-slate-950 border-t border-slate-800 flex items-center justify-between p-4">
        <button type="button" class="header-btn-ghost px-4 py-2" @click="$store.app.closeResetModal()">
          <i data-lucide="x-circle" class="w-4 h-4"></i>
          Cancelar
        </button>

        <button type="button" id="btn-reset-confirm" class="header-btn-danger-solid px-4 py-2 text-xs gap-2"
          :disabled="$store.app.resetCountdown > 0" @click="$store.app.confirmResetCharacter()">
          <i :data-lucide="$store.app.resetCountdown > 0 ? 'lock' : 'rotate-ccw'" class="w-4 h-4"></i>
          <span
            x-text="$store.app.resetCountdown > 0 ? \`Restablecer (\${$store.app.resetCountdown}s)\` : 'Restablecer Ficha'"></span>
        </button>
      </div>

    </div>
  </div>
`;
}
