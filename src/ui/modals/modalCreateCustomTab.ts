/**
 * @file src/ui/modals/modalCreateCustomTab.ts
 * Modal rediseñado para crear y configurar secciones personalizadas en Ficha B.
 * - Usa el CyberColorPicker nativo del sistema (teletransportado al body, opaco y sin recorte)
 * - Permite subir ícono propio con Cropper 1:1 (zoom, rotación, espejo, GIF) si el usuario desbloqueó el secreto "Where is my favicon"
 * - Aviso Beta discreto sin carteles invasivos
 */

const CUSTOM_TAB_ICONS: Array<{ id: string; label: string }> = [
  { id: 'layers', label: 'Capas' },
  { id: 'sparkles', label: 'Magia' },
  { id: 'book-open', label: 'Grimorio' },
  { id: 'scroll-text', label: 'Crónica' },
  { id: 'sword', label: 'Combate' },
  { id: 'shield', label: 'Defensa' },
  { id: 'flame', label: 'Fuego' },
  { id: 'zap', label: 'Energía' },
  { id: 'gem', label: 'Reliquia' },
  { id: 'crown', label: 'Realeza' },
  { id: 'heart', label: 'Vínculos' },
  { id: 'skull', label: 'Peligro' },
  { id: 'ghost', label: 'Espíritu' },
  { id: 'eye', label: 'Visión' },
  { id: 'compass', label: 'Viaje' },
  { id: 'map-pin', label: 'Ubicación' },
  { id: 'dna', label: 'Genética' },
  { id: 'bot', label: 'Implante' },
  { id: 'target', label: 'Objetivo' },
  { id: 'crosshair', label: 'Precisión' },
  { id: 'package', label: 'Inventario' },
  { id: 'boxes', label: 'Colección' },
  { id: 'coins', label: 'Economía' },
  { id: 'briefcase', label: 'Equipo' },
  { id: 'trophy', label: 'Logros' },
  { id: 'dice-5', label: 'Azar' },
  { id: 'gamepad-2', label: 'Juego' },
  { id: 'palette', label: 'Arte' },
  { id: 'activity', label: 'Estado' },
  { id: 'clover', label: 'Suerte' },
  { id: 'bomb', label: 'Explosivo' },
  { id: 'coffee', label: 'Descanso' },
  { id: 'clapperboard', label: 'Escenas' },
];

export function renderModalCreateCustomTab(): string {
  const iconButtonsHtml = CUSTOM_TAB_ICONS.map(
    (ic) => `
      <button type="button"
        @click="$store.characters.customTabForm.icon = '${ic.id}'; if ($store.characters.customTabForm.customIconUrl) $store.characters.clearCustomTabIcon();"
        title="${ic.label}"
        class="h-9 rounded-lg flex items-center justify-center border transition-all cursor-pointer"
        :style="!$store.characters.customTabForm.customIconUrl && $store.characters.customTabForm.icon === '${ic.id}'
          ? \`background-color: color-mix(in srgb, \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'} 18%, transparent); border-color: \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'}; color: \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`
          : 'background-color: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.09); color: rgba(203,213,225,0.75);'">
        <i data-lucide="${ic.id}" class="w-4 h-4 pointer-events-none"></i>
      </button>`,
  ).join('');

  return `<!-- ==============================================================
     MODAL: Creador y Configurador de Sección Personalizada (Ficha B)
     ============================================================== -->
<div id="modal-create-custom-tab" x-data class="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6"
  x-show="$store.characters.customTabModalOpen" x-cloak
  @keydown.escape.window="if (!$store.app.showCropper) $store.characters.closeCustomTabModal()"
  role="dialog" aria-modal="true" aria-labelledby="custom-tab-modal-title">

  <!-- Backdrop -->
  <div class="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
    x-show="$store.characters.customTabModalOpen"
    x-transition:enter="ease-out duration-200"
    x-transition:enter-start="opacity-0"
    x-transition:enter-end="opacity-100"
    x-transition:leave="ease-in duration-150"
    x-transition:leave-start="opacity-100"
    x-transition:leave-end="opacity-0"
    @click="$store.characters.closeCustomTabModal()"></div>

  <!-- Contenedor del Modal -->
  <template x-if="$store.characters.customTabModalOpen">
    <div data-protect-contrast="true"
      class="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl p-5 sm:p-6 space-y-5 custom-scrollbar"
      style="background-color: var(--wiki-bg-panel, #181a22); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14));"
      x-init="$nextTick(() => window.lucide?.createIcons?.({ root: $el }))"
      x-transition:enter="ease-out duration-200"
      x-transition:enter-start="opacity-0 scale-95 translate-y-3"
      x-transition:enter-end="opacity-100 scale-100 translate-y-0"
      x-transition:leave="ease-in duration-150"
      x-transition:leave-start="opacity-100 scale-100 translate-y-0"
      x-transition:leave-end="opacity-0 scale-95 translate-y-3">

      <!-- Encabezado con vista previa en vivo -->
      <div class="flex items-center justify-between gap-3 pb-4 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
        <div class="flex items-center gap-3 min-w-0">
          <!-- Vista previa en vivo del ícono sin marco (personalizado o Lucide reactivo) -->
          <div class="w-9 h-9 flex items-center justify-center shrink-0 overflow-hidden relative select-none transition-colors"
            :style="\`color: \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`">
            <template x-if="$store.characters.customTabForm.customIconUrl">
              <div class="w-full h-full relative overflow-hidden flex items-center justify-center">
                <img :src="$store.characters.customTabForm.customIconUrl"
                  alt="Ícono de sección"
                  :class="$store.characters.customTabForm.customIconIsGif ? '' : 'w-full h-full object-contain'"
                  :style="$store.characters.customTabForm.customIconIsGif ? ($store.characters.customTabForm.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
              </div>
            </template>
            <template x-if="!$store.characters.customTabForm.customIconUrl">
              <span class="w-6 h-6 flex items-center justify-center"
                x-effect="(() => { const ic = $store.characters.customTabForm.icon || 'layers'; $el.innerHTML = '<i data-lucide=&quot;' + ic + '&quot; class=&quot;w-6 h-6&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
            </template>
          </div>

          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <h3 id="custom-tab-modal-title" class="text-base font-bold truncate" style="color: var(--wiki-text-main, #f1f5f9);"
                x-text="$store.characters.customTabEditingId ? 'Configurar Sección' : ($store.characters.customTabForm.label?.trim() || 'Nueva Sección')"></h3>
            </div>
            <p class="text-xs truncate m-0 mt-0.5" style="color: var(--wiki-text-muted, #94a3b8);"
              x-text="$store.characters.customTabForm.description?.trim() || 'Pestaña modular independiente para esta ficha'"></p>
          </div>
        </div>

        <button type="button" @click="$store.characters.closeCustomTabModal()"
          class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          aria-label="Cerrar">
          <i data-lucide="x" class="w-4.5 h-4.5"></i>
        </button>
      </div>

      <!-- Formulario -->
      <form @submit.prevent="$store.characters.saveCustomTabModal()" class="space-y-5">

        <!-- Nombre y Descripción -->
        <div class="grid grid-cols-1 gap-3.5">
          <div class="space-y-1.5">
            <label class="block text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
              Nombre de la sección <span class="text-rose-400">*</span>
            </label>
            <input type="text" x-model="$store.characters.customTabForm.label"
              @input="$store.characters.customTabForm._autoFilledFromTemplate = false"
              placeholder="Ej: Grimorio de Hechizos, Implantes, Vehículo, Mascotas..."
              required autofocus
              class="souls-input w-full text-sm" />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-semibold" style="color: var(--wiki-text-muted, #94a3b8);">
              Descripción o lema <span class="font-normal opacity-70">(opcional)</span>
            </label>
            <input type="text" x-model="$store.characters.customTabForm.description"
              placeholder="Ej: Fórmulas arcanas y conjuros del pacto antiguo"
              class="souls-input w-full text-xs" />
          </div>
        </div>

        <!-- Ícono Representativo (+ Subida Custom si el secreto "Where is my favicon" está desbloqueado) -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <label class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
              Ícono
            </label>

            <!-- Desbloqueado con el secreto "Where is my favicon" -->
            <div x-show="$store.settings.faviconEasterEggUnlocked" x-cloak class="flex items-center gap-1.5">
              <input type="file" accept="image/*" class="hidden" x-ref="customTabIconInput"
                @change="$store.characters.uploadCustomTabIcon($event)" />
              <button type="button" @click="$refs.customTabIconInput.click()"
                class="souls-btn !py-1 !px-2.5 text-[11px]">
                <i data-lucide="upload" class="w-3 h-3"></i>
                <span x-text="$store.characters.customTabForm.customIconUrl ? 'Cambiar imagen' : 'Subir ícono propio'"></span>
              </button>
              <button type="button" x-show="$store.characters.customTabForm.customIconUrl" x-cloak
                @click="$store.characters.reCropCustomTabIcon()"
                class="souls-btn !py-1 !px-2 text-[11px]" title="Ajustar zoom, rotación y encuadre">
                <i data-lucide="crop" class="w-3 h-3"></i>
              </button>
              <button type="button" x-show="$store.characters.customTabForm.customIconUrl" x-cloak
                @click="$store.characters.clearCustomTabIcon()"
                class="souls-btn !py-1 !px-2 text-[11px] text-rose-400 hover:text-rose-300" title="Volver a ícono estándar">
                <i data-lucide="trash-2" class="w-3 h-3"></i>
              </button>
            </div>
          </div>

          <!-- Aviso compacto cuando hay un ícono personalizado subido -->
          <div x-show="$store.characters.customTabForm.customIconUrl" x-cloak
            class="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border"
            style="background: rgba(255,255,255,0.03); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14));">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-7 h-7 overflow-hidden relative shrink-0 flex items-center justify-center">
                <img :src="$store.characters.customTabForm.customIconUrl" alt="Ícono propio"
                  :class="$store.characters.customTabForm.customIconIsGif ? '' : 'w-full h-full object-contain'"
                  :style="$store.characters.customTabForm.customIconIsGif ? ($store.characters.customTabForm.customIconTransform || 'width:100%;height:100%;object-fit:contain;') : ''" />
              </div>
              <div class="min-w-0">
                <div class="text-xs font-medium truncate" style="color: var(--wiki-text-main, #f1f5f9);">Ícono personalizado activo</div>
                <div class="text-[11px] truncate" style="color: var(--wiki-text-muted, #94a3b8);">Haz clic en cualquier ícono de abajo para reemplazarlo.</div>
              </div>
            </div>
          </div>

          <!-- Rejilla limpia de íconos -->
          <div class="grid grid-cols-7 sm:grid-cols-11 gap-1.5 p-2.5 rounded-xl border max-h-36 overflow-y-auto custom-scrollbar"
            style="background: rgba(0,0,0,0.22); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
            ${iconButtonsHtml}
          </div>
        </div>

        <!-- Color de Acento (CyberColorPicker del sistema teletransportado al body) -->
        <div class="space-y-2.5"
          x-data="cyberColorPicker({
            label: 'Color de Sección',
            defaultColor: '#C8AA6E',
            liveUpdate: true,
            value: () => $store.characters.customTabForm.accentColor || '#C8AA6E',
            onSelect: (c) => { $store.characters.customTabForm.accentColor = c; }
          })">
          <div class="flex items-center justify-between gap-2">
            <label class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
              Color de acento
            </label>
            <button type="button"
              @click="$store.characters.customTabForm.accentColor = ''; close();"
              class="text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer hover:bg-white/[0.07]"
              :style="!$store.characters.customTabForm.accentColor
                ? { background: 'color-mix(in srgb, var(--wiki-accent, #C8AA6E) 16%, transparent)', color: 'var(--wiki-accent, #C8AA6E)', fontWeight: '600' }
                : { color: 'var(--wiki-text-muted, #94a3b8)' }">
              Usar tema global
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2.5 p-2.5 rounded-xl border"
            style="background: rgba(0,0,0,0.22); border-color: var(--wiki-border, rgba(255,255,255,0.1));">

            <!-- Trigger + Input HEX (idéntico al Diseñador de Temas del sistema) -->
            <div class="flex items-center gap-2">
              <button type="button"
                @click.stop="openAtAnchor($el, {
                  channelKey: 'customTabAccent',
                  label: 'Color de Sección',
                  defaultColor: '#C8AA6E',
                  swatches: ($store.settings?.popularAccentSwatches || []).map(s => ({ color: s.color, title: s.name }))
                })"
                class="relative w-8 h-8 rounded-lg border border-white/25 hover:border-white cursor-pointer shrink-0 flex items-center justify-center group transition-transform active:scale-95"
                :style="\`background-color: \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`"
                title="Abrir selector de color del sistema">
                <i data-lucide="pipette" class="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none text-white drop-shadow"></i>
              </button>

              <input type="text"
                :value="$store.characters.customTabForm.accentColor || ''"
                @input="const v = $event.target.value.trim(); $store.characters.customTabForm.accentColor = v; if (/^#[0-9a-fA-F]{6}$/.test(v)) setFromHex(v, true);"
                placeholder="Tema global"
                maxlength="7"
                spellcheck="false"
                class="souls-input !py-1.5 !px-2.5 text-xs font-mono uppercase w-28" />
            </div>

            <div class="hidden sm:block h-5 w-px bg-white/10"></div>

            <!-- Muestras rápidas compactas -->
            <div class="flex items-center gap-1.5 flex-wrap">
              <template x-for="sw in [
                { label: 'Oro', color: '#C8AA6E' },
                { label: 'Cyan', color: '#00F0FF' },
                { label: 'Violeta', color: '#A855F7' },
                { label: 'Ámbar', color: '#F59E0B' },
                { label: 'Rubí', color: '#EF4444' },
                { label: 'Esmeralda', color: '#10B981' },
                { label: 'Rosa', color: '#F43F5E' },
                { label: 'Azul', color: '#3B82F6' }
              ]" :key="sw.color">
                <button type="button"
                  @click="$store.characters.customTabForm.accentColor = sw.color; setFromHex(sw.color, true);"
                  :title="sw.label"
                  data-protect-circle data-protect-radius
                  class="w-5 h-5 rounded-full border transition-transform cursor-pointer shrink-0"
                  :class="($store.characters.customTabForm.accentColor || '').toUpperCase() === sw.color ? 'scale-125 border-white ring-2 ring-white/30' : 'border-white/20 hover:scale-110'"
                  :style="\`background-color: \${sw.color};\`"></button>
              </template>
            </div>
          </div>

          <!-- Popover del sistema teletransportado al body (100% opaco, sin solaparse ni recortarse) -->
          <template x-teleport="body">
            <div x-show="isOpen"
              x-cloak
              @click.stop
              @click.outside="close()"
              @keydown.escape.window="close()"
              :style="popoverStyle"
              data-protect-contrast="true"
              class="cyber-color-popover p-3.5 rounded-2xl flex flex-col gap-2.5 w-72 backdrop-blur-xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.95)]">

              <div class="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-6 h-6 rounded-full border border-white/60 shadow-inner shrink-0" data-protect-circle data-protect-radius :style="\`background-color: \${currentHex};\`"></span>
                  <span class="text-xs font-semibold text-white tracking-wide font-sans truncate" x-text="label"></span>
                </div>
                <button type="button" @click="$store.characters.customTabForm.accentColor = ''; close();"
                  class="text-[11px] font-medium font-sans text-white/75 hover:text-white px-2.5 py-0.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer shrink-0"
                  title="Usar color del tema global">Tema global</button>
              </div>

              <div class="w-full h-28 rounded-lg relative overflow-hidden cursor-crosshair border border-white/20 select-none touch-none"
                :style="\`background-color: hsl(\${h}, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent);\`"
                @pointerdown="handleSvPointerDown($event)">
                <div class="absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.9),0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent"
                  data-protect-circle data-protect-radius
                  :style="\`left: \${s}%; top: \${100 - v}%;\`"></div>
              </div>

              <div class="flex flex-col gap-1">
                <div class="flex items-center justify-between text-[10px] text-white/50 font-mono">
                  <span>Tono Espectral</span>
                  <span x-text="\`\${h}°\`"></span>
                </div>
                <div class="w-full h-3.5 rounded-full relative cursor-pointer border border-black/70 select-none touch-none"
                  style="background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%);"
                  @pointerdown="handleHuePointerDown($event)">
                  <div class="absolute top-1/2 -translate-y-1/2 w-4.5 h-4.5 rounded-full bg-white border border-black/80 shadow-[0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 pointer-events-none"
                    data-protect-circle data-protect-radius
                    :style="\`left: \${(h / 360) * 100}%;\`"></div>
                </div>
              </div>

              <div class="flex items-center gap-1.5 p-1 rounded-xl bg-[#06080d] border border-white/15">
                <div x-show="mode === 'hex'" class="flex-1 flex items-center gap-1.5 px-2">
                  <span class="text-[10px] font-mono font-bold text-amber-400 select-none">HEX</span>
                  <input type="text" class="w-full px-1.5 py-0.5 rounded bg-transparent border-none text-xs font-mono font-bold text-white focus:outline-none text-center uppercase"
                    maxlength="7" x-model="hexInput" @input="onHexInput($event)" @keydown.enter.prevent="applyColor()" spellcheck="false" />
                </div>

                <div x-show="mode === 'rgb'" class="flex-1 flex items-center justify-between gap-1 px-1">
                  <div class="flex flex-col items-center flex-1">
                    <input type="number" min="0" max="255" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:outline-none"
                      x-model.number="rgbR" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
                    <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">R</span>
                  </div>
                  <div class="flex flex-col items-center flex-1">
                    <input type="number" min="0" max="255" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:outline-none"
                      x-model.number="rgbG" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
                    <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">G</span>
                  </div>
                  <div class="flex flex-col items-center flex-1">
                    <input type="number" min="0" max="255" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:outline-none"
                      x-model.number="rgbB" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
                    <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">B</span>
                  </div>
                </div>

                <div x-show="mode === 'hsl'" class="flex-1 flex items-center justify-between gap-1 px-1">
                  <div class="flex flex-col items-center flex-1">
                    <input type="number" min="0" max="360" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:outline-none"
                      x-model.number="hslH" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
                    <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">H°</span>
                  </div>
                  <div class="flex flex-col items-center flex-1">
                    <input type="number" min="0" max="100" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:outline-none"
                      x-model.number="hslS" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
                    <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">S%</span>
                  </div>
                  <div class="flex flex-col items-center flex-1">
                    <input type="number" min="0" max="100" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:outline-none"
                      x-model.number="hslL" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
                    <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">L%</span>
                  </div>
                </div>

                <button type="button" @click="pickWithEyeDropper()"
                  class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-amber-300 transition-colors cursor-pointer shrink-0 border border-white/10"
                  title="Cuentagotas">
                  <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
                </button>
                <button type="button" @click="copyColor()"
                  class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition-colors cursor-pointer shrink-0 border border-white/10"
                  title="Copiar código">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                </button>
                <button type="button" @click="cycleMode()"
                  class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition-colors cursor-pointer shrink-0 border border-white/10"
                  title="Cambiar formato (HEX / RGB / HSL)">
                  <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
                </button>
              </div>

              <template x-if="swatches && swatches.length > 0">
                <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
                  <template x-for="swatch in swatches" :key="swatch.color">
                    <button type="button" class="w-5 h-5 rounded-md border border-white/20 hover:scale-125 transition-transform cursor-pointer shadow-sm"
                      :style="\`background-color: \${swatch.color};\`"
                      :title="swatch.title || swatch.color"
                      @click.prevent="setFromHex(swatch.color, true)"></button>
                  </template>
                </div>
              </template>

              <button type="button" @click="applyColor()"
                class="w-full py-2 rounded-xl text-xs font-semibold text-white border border-white/20 bg-white/10 hover:bg-white/15 transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
                <i data-lucide="check" class="w-3.5 h-3.5"></i>
                <span>Aplicar color</span>
              </button>
            </div>
          </template>
        </div>

        <!-- Estructura Inicial (Solo al crear) -->
        <template x-if="!$store.characters.customTabEditingId">
          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <label class="block text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
                Estructura inicial
              </label>
              <label data-create-import-json-btn="true"
                class="wiki-flat-btn !py-1 !px-2 text-[11px] cursor-pointer"
                title="Importar una sección o plantilla .json recibida desde otra PC (con íconos, GIFs y candados incluidos)">
                <i data-lucide="upload" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                <span>Importar .JSON</span>
                <input type="file" accept=".json,application/json" class="hidden"
                  @change="$store.characters.loadPortableSectionFile($event)" />
              </label>
            </div>

            <!-- Vista previa rápida si el usuario eligió un archivo .JSON portable -->
            <template x-if="$store.characters.sectionImportPreview?.ok">
              <div data-create-import-preview="true"
                x-data="{ get sm() { return $store.characters.sectionImportPreview.summary; } }"
                class="p-3 rounded-xl border space-y-2.5"
                style="background: rgba(0,0,0,0.3); border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 50%, transparent);">
                <div class="flex items-start justify-between gap-2.5">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-8 h-8 flex items-center justify-center shrink-0 overflow-hidden"
                      :style="{ color: sm.accentColor || 'var(--wiki-accent, #C8AA6E)' }">
                      <template x-if="sm.customIconUrl">
                        <img :src="sm.customIconUrl" alt="" class="w-full h-full object-contain" />
                      </template>
                      <template x-if="!sm.customIconUrl">
                        <span class="w-5 h-5 flex items-center justify-center"
                          x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (sm.icon || 'layers') + '&quot; class=&quot;w-5 h-5&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                      </template>
                    </div>
                    <div class="min-w-0">
                      <div class="text-xs font-bold truncate" style="color: var(--wiki-text-main);" x-text="sm.name"></div>
                      <div class="text-[10.5px] truncate opacity-75" style="color: var(--wiki-text-muted);"
                        x-text="sm.blockCount + (sm.blockCount === 1 ? ' bloque' : ' bloques') + (sm.lockedBlockCount ? ' · ' + sm.lockedBlockCount + ' protegidos' : '') + (sm.embeddedAssetCount ? ' · ' + sm.embeddedAssetCount + ' assets' : '') + ' · ' + sm.sizeLabel"></div>
                    </div>
                  </div>
                  <button type="button" @click="$store.characters.clearPortableSectionImport()"
                    class="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer" title="Descartar archivo">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <button type="button"
                    @click="$store.characters.confirmImportPortableSection('sheet')"
                    class="souls-btn souls-btn-primary !py-1.5 !px-3 text-[11px] flex-1 justify-center">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span>Importar a esta ficha</span>
                  </button>
                  <button type="button"
                    @click="$store.characters.confirmImportPortableSection('template')"
                    class="souls-btn !py-1.5 !px-2.5 text-[11px]">
                    <i data-lucide="bookmark-plus" class="w-3.5 h-3.5"></i>
                    <span>Guardar en plantillas</span>
                  </button>
                </div>
              </div>
            </template>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button type="button" @click="$store.characters.customTabForm.template = 'blank'"
                class="p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1"
                :style="$store.characters.customTabForm.template === 'blank'
                  ? \`background: color-mix(in srgb, \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'} 14%, transparent); border-color: \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`
                  : 'background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));'">
                <div class="flex items-center gap-1.5 text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
                  <i data-lucide="layers" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <span>En blanco</span>
                </div>
                <p class="text-[11px] m-0 leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">Vacía, lista para diseñar tus bloques.</p>
              </button>

              <button type="button" @click="$store.characters.customTabForm.template = 'cards'"
                class="p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1"
                :style="$store.characters.customTabForm.template === 'cards'
                  ? \`background: color-mix(in srgb, \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'} 14%, transparent); border-color: \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`
                  : 'background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));'">
                <div class="flex items-center gap-1.5 text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
                  <i data-lucide="boxes" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <span>Ficha / Tarjeta</span>
                </div>
                <p class="text-[11px] m-0 leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">Nombre, categoría y descripción listos.</p>
              </button>

              <button type="button" @click="$store.characters.customTabForm.template = 'attributes'"
                class="p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1"
                :style="$store.characters.customTabForm.template === 'attributes'
                  ? \`background: color-mix(in srgb, \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'} 14%, transparent); border-color: \${$store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`
                  : 'background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));'">
                <div class="flex items-center gap-1.5 text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
                  <i data-lucide="gauge" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <span>Atributos</span>
                </div>
                <p class="text-[11px] m-0 leading-snug" style="color: var(--wiki-text-muted, #94a3b8);">3 medidores numéricos con barras +/-.</p>
              </button>
            </div>

            <!-- Mis Plantillas Guardadas (reutilizables entre todas tus fichas) -->
            <template x-if="($store.characters.customSectionTemplates || []).length > 0">
              <div class="pt-2.5 space-y-2" data-personal-templates-section="true">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-semibold flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
                    <i data-lucide="bookmark" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                    <span>Mis plantillas guardadas</span>
                  </span>
                  <span class="text-[10px] font-mono opacity-65" style="color: var(--wiki-text-muted);"
                    x-text="($store.characters.customSectionTemplates || []).length + (($store.characters.customSectionTemplates || []).length === 1 ? ' plantilla' : ' plantillas')"></span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto custom-scrollbar pr-0.5">
                  <template x-for="tpl in ($store.characters.customSectionTemplates || [])" :key="tpl.id">
                    <div
                      @click="$store.characters.selectPersonalTemplateInForm(tpl.id)"
                      data-personal-template-card="true"
                      class="group/tpl relative p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5"
                      :style="$store.characters.customTabForm.template === ('tpl:' + tpl.id)
                        ? \`background: color-mix(in srgb, \${tpl.accentColor || $store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'} 15%, transparent); border-color: \${tpl.accentColor || $store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`
                        : 'background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));'">
                      <span class="w-6 h-6 mt-0.5 flex items-center justify-center shrink-0 overflow-hidden"
                        :style="\`color: \${tpl.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`">
                        <template x-if="tpl.customIconUrl">
                          <img :src="tpl.customIconUrl" alt="" class="w-full h-full object-contain" />
                        </template>
                        <template x-if="!tpl.customIconUrl">
                          <span class="w-4 h-4 flex items-center justify-center"
                            x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (tpl.icon || 'layers') + '&quot; class=&quot;w-4 h-4&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                        </template>
                      </span>
                      <div class="min-w-0 flex-1 pr-11">
                        <div class="text-xs font-semibold truncate" style="color: var(--wiki-text-main, #f1f5f9);" x-text="tpl.name"></div>
                        <div class="text-[10.5px] truncate opacity-75" style="color: var(--wiki-text-muted, #94a3b8);"
                          x-text="(tpl.blockCount || 0) + ((tpl.blockCount || 0) === 1 ? ' bloque' : ' bloques') + (tpl.includeValues ? ' · con datos' : ' · solo estructura')"></div>
                      </div>
                      <div class="absolute top-2 right-2 flex items-center gap-0.5 opacity-45 group-hover/tpl:opacity-100 transition-opacity">
                        <button type="button"
                          @click.stop="$store.characters.exportPersonalTemplateAsJson(tpl.id)"
                          class="p-1 rounded-md hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                          title="Exportar plantilla como archivo .JSON">
                          <i data-lucide="download" class="w-3 h-3"></i>
                        </button>
                        <button type="button"
                          @click.stop="$store.characters.deleteCustomSectionTemplate(tpl.id)"
                          class="p-1 rounded-md hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Eliminar plantilla guardada">
                          <i data-lucide="trash-2" class="w-3 h-3"></i>
                        </button>
                      </div>
                    </div>
                  </template>
                </div>
              </div>
            </template>

            <!-- Categorías del Sistema (inspeccionar en solo lectura o copiar como punto de partida) -->
            <div class="pt-2.5 space-y-2" data-system-blueprints-section="true">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-semibold flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
                  <i data-lucide="eye" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <span>Categorías del sistema (ver o copiar)</span>
                </span>
                <span class="text-[10px] font-mono opacity-65" style="color: var(--wiki-text-muted);">Solo lectura · copiables</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto custom-scrollbar pr-0.5">
                <template x-for="bp in $store.characters.getSystemTabBlueprints()" :key="bp.id">
                  <div
                    @click="$store.characters.selectSystemBlueprintInForm(bp.id)"
                    data-system-blueprint-card="true"
                    class="group/bp relative p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5"
                    :style="$store.characters.customTabForm.template === ('sys:' + bp.id)
                      ? \`background: color-mix(in srgb, \${bp.accentColor || $store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'} 15%, transparent); border-color: \${bp.accentColor || $store.characters.customTabForm.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`
                      : 'background: rgba(255,255,255,0.03); border-color: var(--wiki-border, rgba(255,255,255,0.1));'">
                    <span class="w-6 h-6 mt-0.5 flex items-center justify-center shrink-0"
                      :style="\`color: \${bp.accentColor || 'var(--wiki-accent, #C8AA6E)'};\`"
                      x-effect="(() => { $el.innerHTML = '<i data-lucide=&quot;' + (bp.icon || 'layers') + '&quot; class=&quot;w-4 h-4&quot;></i>'; window.lucide?.createIcons?.({ root: $el }); })()"></span>
                    <div class="min-w-0 flex-1 pr-6">
                      <div class="text-xs font-semibold truncate" style="color: var(--wiki-text-main, #f1f5f9);" x-text="bp.label"></div>
                      <div class="text-[10.5px] truncate opacity-75" style="color: var(--wiki-text-muted, #94a3b8);" x-text="bp.description"></div>
                    </div>
                    <button type="button"
                      data-inspect-blueprint-btn="true"
                      @click.stop="$store.characters.openSystemBlueprintPreview(bp.id)"
                      class="absolute top-2 right-2 p-1 rounded-md opacity-60 group-hover/bp:opacity-100 hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer transition-opacity"
                      title="Ver estructura en solo lectura (sin modificar)">
                      <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </template>

        <!-- Botones de Acción -->
        <div class="flex items-center justify-end gap-2.5 pt-4 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
          <button type="button" @click="$store.characters.closeCustomTabModal()"
            class="souls-btn">
            <span>Cancelar</span>
          </button>
          <button type="submit"
            class="souls-btn souls-btn-primary">
            <i :data-lucide="$store.characters.customTabEditingId ? 'check' : 'plus'" class="w-3.5 h-3.5"></i>
            <span x-text="$store.characters.customTabEditingId ? 'Guardar cambios' : 'Crear sección'"></span>
          </button>
        </div>

      </form>
    </div>
  </template>
</div>
`;
}
