/**
 * @file src/ui/views/settings/cyberColorPopover.ts
 * Popover flotante del selector de color profesional Cyber HUD.
 * Reutilizado por los selectores de identidad en Ajustes y herramientas de Tier List.
 */

export function renderCyberColorPopover(): string {
  return `<!-- Popover Flotante Cyber HUD del Selector de Color Profesional -->
<div x-show="isOpen"
  x-cloak
  @click.outside="close()"
  @keydown.escape.window="close()"
  x-transition:enter="transition cubic-bezier(0.16, 1, 0.3, 1) duration-200"
  x-transition:enter-start="opacity-0 translate-y-2 scale-95"
  x-transition:enter-end="opacity-100 translate-y-0 scale-100"
  x-transition:leave="transition cubic-bezier(0.16, 1, 0.3, 1) duration-150"
  x-transition:leave-start="opacity-100 translate-y-0 scale-100"
  x-transition:leave-end="opacity-0 translate-y-2 scale-95"
  data-protect-contrast
  class="cyber-color-popover absolute top-full left-0 mt-2 z-[70] p-3.5 rounded-2xl flex flex-col gap-2.5 transition-all w-72 bg-[#0b0e14]/98 backdrop-blur-xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.98),0_0_20px_rgba(0,0,0,0.8)]">

  <!-- Encabezado -->
  <div class="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
    <div class="flex items-center gap-2 min-w-0">
      <span class="w-6 h-6 rounded-full border border-white/60 shadow-inner shrink-0" data-protect-circle data-protect-radius :style="\`background-color: \${currentHex};\`"></span>
      <span class="text-xs font-semibold text-white tracking-wide font-sans truncate" x-text="label"></span>
    </div>
    <button type="button" @click="resetColor()"
      class="text-[11px] font-medium font-sans text-white/70 hover:text-white px-2.5 py-0.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer shrink-0"
      title="Restablecer color predeterminado">Por defecto</button>
  </div>

  <!-- Cuadro 2D: Saturación y Brillo -->
  <div class="w-full h-28 rounded-lg relative overflow-hidden cursor-crosshair border border-white/20 select-none touch-none"
    :style="\`background-color: hsl(\${h}, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent);\`"
    @pointerdown="handleSvPointerDown($event)">
    <div class="absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.9),0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent"
      data-protect-circle data-protect-radius
      :style="\`left: \${s}%; top: \${100 - v}%;\`"></div>
  </div>

  <!-- Barra Horizontal: Hue -->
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

  <!-- Fila de Inputs Multimodo (HEX / RGB / HSL) -->
  <div class="flex items-center gap-1.5 p-1 rounded-xl bg-[#06080d] border border-white/15">
    <div x-show="mode === 'hex'" class="flex-1 flex items-center gap-1.5 px-2">
      <span class="text-[10px] font-mono font-bold select-none" style="color: var(--wiki-accent, #00F0FF);">HEX</span>
      <input type="text" class="w-full px-1.5 py-0.5 rounded bg-transparent border-none text-xs font-mono font-bold text-white focus:outline-none text-center uppercase"
        maxlength="7"
        x-model="hexInput"
        @input="onHexInput($event)"
        @keydown.enter.prevent="applyColor()"
        spellcheck="false" />
    </div>

    <div x-show="mode === 'rgb'" class="flex-1 flex items-center justify-between gap-1 px-1">
      <div class="flex flex-col items-center flex-1">
        <input type="number" min="0" max="255" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
          x-model.number="rgbR" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">R</span>
      </div>
      <div class="flex flex-col items-center flex-1">
        <input type="number" min="0" max="255" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
          x-model.number="rgbG" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">G</span>
      </div>
      <div class="flex flex-col items-center flex-1">
        <input type="number" min="0" max="255" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
          x-model.number="rgbB" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">B</span>
      </div>
    </div>

    <div x-show="mode === 'hsl'" class="flex-1 flex items-center justify-between gap-1 px-1">
      <div class="flex flex-col items-center flex-1">
        <input type="number" min="0" max="360" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
          x-model.number="hslH" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">H°</span>
      </div>
      <div class="flex flex-col items-center flex-1">
        <input type="number" min="0" max="100" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
          x-model.number="hslS" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">S%</span>
      </div>
      <div class="flex flex-col items-center flex-1">
        <input type="number" min="0" max="100" class="w-full px-1 py-0.5 rounded bg-white/10 border border-white/15 text-xs font-mono font-bold text-white text-center focus:border-amber-400 focus:outline-none"
          x-model.number="hslL" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono text-white/50 mt-0.5 select-none">L%</span>
      </div>
    </div>

    <button type="button" @click="pickWithEyeDropper()"
      class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-amber-300 transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
      title="Cuentagotas: Tomar color de la pantalla o elemento">
      <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
    </button>

    <button type="button" @click="copyColor()"
      class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
      title="Copiar código actual al portapapeles">
      <i data-lucide="copy" class="w-3.5 h-3.5"></i>
    </button>

    <button type="button" @click="cycleMode()"
      class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
      title="Cambiar formato: HEX / RGB / HSL">
      <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
    </button>
  </div>

  <!-- Paleta de Muestras Rápidas -->
  <template x-if="swatches && swatches.length > 0">
    <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
      <template x-for="swatch in swatches" :key="swatch.color">
        <button type="button" class="w-5 h-5 rounded-md border border-white/20 hover:scale-125 transition-transform cursor-pointer shadow-sm relative group"
          :style="\`background-color: \${swatch.color};\`"
          :title="swatch.title || swatch.color"
          @click.prevent="setFromHex(swatch.color, true)"></button>
      </template>
    </div>
  </template>

  <!-- Botón de Confirmación -->
  <button type="button" @click="applyColor()"
    class="w-full py-2 px-3 rounded-xl text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm mt-0.5 hover:brightness-110"
    style="background-color: var(--wiki-accent-dim, rgba(0, 240, 255, 0.2)); border: 1px solid var(--wiki-accent, #00F0FF); color: var(--wiki-accent, #00F0FF);">
    <i data-lucide="check" class="w-3.5 h-3.5 stroke-[2.5]"></i>
    <span>Confirmar Color</span>
  </button>

</div>`;
}

