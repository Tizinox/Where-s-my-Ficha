/**
 * @file src/ui/views/settings/cyberColorPopover.ts
 * Popover unificado del selector de color, teletransportado a `document.body` (`position: fixed`),
 * 100 % sólido y tematizado (--wiki-*), con estética editorial plana, historial compartido de
 * colores recientes e íconos Lucide.
 */

export interface CyberColorPopoverOptions {
  resetLabel?: string;
  resetTitle?: string;
  resetClickExpr?: string;
  applyLabel?: string;
  closeClickExpr?: string;
  subtitleExpr?: string;
  swatchesExpr?: string;
  teleport?: boolean;
  inlineModal?: boolean;
  overlayIdExpr?: string;
  showBackdrop?: boolean;
}

export function renderCyberColorPopoverBody(options: CyberColorPopoverOptions = {}): string {
  const {
    resetLabel = 'Quitar',
    resetTitle = 'Restablecer color',
    resetClickExpr = 'resetColor()',
    applyLabel = 'Aplicar',
    closeClickExpr = 'close()',
    subtitleExpr = '',
    swatchesExpr = 'swatches',
  } = options;

  return `
  <!-- Encabezado plano -->
  <div class="flex items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.12));">
    <div class="flex items-center gap-2 min-w-0">
      <span class="w-4 h-4 rounded-full border border-white/60 shrink-0"
        data-swatch data-protect-circle data-protect-radius
        :style="\`background-color: \${currentHex};\`"></span>
      <div class="min-w-0">
        <span class="text-xs font-semibold tracking-wide truncate block leading-tight"
          style="color: var(--wiki-text-main, #f1f5f9);" x-text="label"></span>
        ${subtitleExpr ? `<span class="text-[10px] font-mono truncate block" style="color: var(--wiki-text-muted, #94a3b8);" x-text="${subtitleExpr}"></span>` : ''}
      </div>
    </div>
    <div class="flex items-center gap-1 shrink-0">
      <button type="button" @click="${resetClickExpr}"
        class="wiki-flat-btn !py-0.5 !px-1.5 text-[11px]"
        title="${resetTitle}">${resetLabel}</button>
      <button type="button" @click="${closeClickExpr}"
        class="wiki-flat-btn !p-1"
        title="Cerrar (Esc)">
        <i data-lucide="x" class="w-3.5 h-3.5"></i>
      </button>
    </div>
  </div>

  <!-- Cuadro 2D: Saturación y Brillo -->
  <div class="w-full h-28 relative overflow-hidden cursor-crosshair border select-none touch-none"
    style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.22));"
    :style="\`background-color: hsl(\${h}, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent); border-color: var(--wiki-border-strong, rgba(255,255,255,0.22));\`"
    @pointerdown="handleSvPointerDown($event)">
    <div class="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.9)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent"
      data-protect-circle data-protect-radius
      :style="\`left: \${s}%; top: \${100 - v}%;\`"></div>
  </div>

  <!-- Barra Horizontal: Tono (0 - 360°) -->
  <div class="flex flex-col gap-1">
    <div class="flex items-center justify-between text-[10px] font-mono" style="color: var(--wiki-text-muted, #94a3b8);">
      <span>Tono</span>
      <span x-text="\`\${h}°\`"></span>
    </div>
    <div class="w-full h-3 rounded-full relative cursor-pointer border border-black/60 select-none touch-none"
      data-protect-radius
      style="background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%);"
      @pointerdown="handleHuePointerDown($event)">
      <div class="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border border-black/80 shadow -translate-x-1/2 pointer-events-none"
        data-protect-circle data-protect-radius
        :style="\`left: \${(h / 360) * 100}%;\`"></div>
    </div>
  </div>

  <!-- Inputs Multimodo (HEX flexible / RGB / HSL) + Pipeta + Copiar + Formato -->
  <div class="flex items-center gap-1 pb-1 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.12));">
    <div x-show="mode === 'hex'" class="flex-1 flex items-center gap-1.5 min-w-0">
      <span class="text-[10px] font-mono font-bold select-none shrink-0" style="color: var(--wiki-accent, #cda869);">HEX</span>
      <input type="text"
        class="no-multiline wiki-flat-input !py-0.5 !px-1 !border-b-0 w-full text-xs font-mono font-semibold text-center uppercase"
        maxlength="32"
        x-model="hexInput"
        @input="onHexInput($event)"
        @keydown.enter.prevent="applyColor()"
        spellcheck="false"
        title="Pega #HEX, RGB o HSL directamente" />
    </div>

    <div x-show="mode === 'rgb'" class="flex-1 flex items-center gap-1 min-w-0">
      <div class="flex flex-col items-center flex-1 min-w-0">
        <input type="number" min="0" max="255" class="no-multiline wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center"
          x-model.number="rgbR" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono opacity-60 select-none">R</span>
      </div>
      <div class="flex flex-col items-center flex-1 min-w-0">
        <input type="number" min="0" max="255" class="no-multiline wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center"
          x-model.number="rgbG" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono opacity-60 select-none">G</span>
      </div>
      <div class="flex flex-col items-center flex-1 min-w-0">
        <input type="number" min="0" max="255" class="no-multiline wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center"
          x-model.number="rgbB" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono opacity-60 select-none">B</span>
      </div>
    </div>

    <div x-show="mode === 'hsl'" class="flex-1 flex items-center gap-1 min-w-0">
      <div class="flex flex-col items-center flex-1 min-w-0">
        <input type="number" min="0" max="360" class="no-multiline wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center"
          x-model.number="hslH" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono opacity-60 select-none">H°</span>
      </div>
      <div class="flex flex-col items-center flex-1 min-w-0">
        <input type="number" min="0" max="100" class="no-multiline wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center"
          x-model.number="hslS" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono opacity-60 select-none">S%</span>
      </div>
      <div class="flex flex-col items-center flex-1 min-w-0">
        <input type="number" min="0" max="100" class="no-multiline wiki-flat-input !py-0.5 !px-0.5 w-full text-[11px] font-mono text-center"
          x-model.number="hslL" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
        <span class="text-[9px] font-mono opacity-60 select-none">L%</span>
      </div>
    </div>

    <span class="wiki-flat-divider mx-0.5"></span>

    <button type="button" @click="pickWithEyeDropper()"
      class="wiki-flat-btn !p-1 shrink-0"
      title="Cuentagotas: capturar color de la pantalla">
      <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
    </button>
    <button type="button" @click="copyColor()"
      class="wiki-flat-btn !p-1 shrink-0"
      title="Copiar código HEX">
      <i data-lucide="copy" class="w-3.5 h-3.5"></i>
    </button>
    <button type="button" @click="cycleMode()"
      class="wiki-flat-btn !p-1 shrink-0"
      title="Cambiar formato: HEX / RGB / HSL">
      <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
    </button>
  </div>

  <!-- Colores Recientes compartidos -->
  <template x-if="recentColors && recentColors.length > 0">
    <div class="flex flex-col gap-1">
      <span class="text-[10px] font-mono uppercase tracking-wider" style="color: var(--wiki-text-muted, #94a3b8);">Recientes</span>
      <div class="flex flex-wrap items-center gap-1.5">
        <template x-for="rc in recentColors" :key="'rc-' + rc">
          <button type="button"
            class="w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer"
            data-swatch
            :style="\`background-color: \${rc};\`"
            :title="'Reciente: ' + rc.toUpperCase()"
            @click.prevent="setFromHex(rc, true)"></button>
        </template>
      </div>
    </div>
  </template>

  <!-- Paleta de Muestras Rápidas -->
  <template x-if="${swatchesExpr} && ${swatchesExpr}.length > 0">
    <div class="flex flex-wrap items-center gap-1.5">
      <template x-for="swatch in ${swatchesExpr}" :key="swatch.color || swatch">
        <button type="button"
          class="w-5 h-5 border border-black/40 hover:scale-115 transition-transform cursor-pointer"
          data-swatch
          :style="\`background-color: \${swatch.color || swatch};\`"
          :title="swatch.title || swatch.color || swatch"
          @click.prevent="setFromHex(swatch.color || swatch, true)"></button>
      </template>
    </div>
  </template>

  <!-- Pie de confirmación plano -->
  <div class="flex items-center justify-end gap-2 pt-2 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.12));">
    <button type="button" @click="${closeClickExpr}" class="wiki-flat-btn text-xs">Cancelar</button>
    <button type="button" @click="applyColor()" class="wiki-flat-btn is-primary text-xs">
      <i data-lucide="check" class="w-3.5 h-3.5"></i>
      <span>${applyLabel}</span>
    </button>
  </div>
`;
}

export function renderCyberColorPopover(options: CyberColorPopoverOptions = {}): string {
  const {
    teleport = true,
    showBackdrop = false,
    overlayIdExpr = '',
    closeClickExpr = 'close()',
  } = options;

  const body = renderCyberColorPopoverBody(options);

  if (showBackdrop) {
    const inner = `
<div x-show="isOpen && !isPickingEyeDropper"
  ${overlayIdExpr ? `:id="${overlayIdExpr}"` : ''}
  x-cloak
  @click.self="${closeClickExpr}"
  @keydown.escape.window="if (isOpen && !isPickingEyeDropper && !window._wimsfEyeDropperActive) ${closeClickExpr}"
  class="fixed inset-0 z-[1000010] flex items-center justify-center p-4 bg-black/60">
  <div
    @click.stop
    class="cyber-color-popover p-3.5 flex flex-col gap-2.5 w-72 max-w-[94vw] max-h-[90vh] overflow-y-auto border shadow-2xl"
    style="background-color: var(--wiki-bg-canvas, #141720); border-color: var(--wiki-border-strong, rgba(255,255,255,0.2)); border-radius: var(--wiki-radius-sm, 2px); color: var(--wiki-text-main, #f1f5f9);">
    ${body}
  </div>
</div>`;
    return teleport ? `<template x-teleport="body">${inner}</template>` : inner;
  }

  const popoverHtml = `
<div x-show="isOpen && !isPickingEyeDropper"
  x-cloak
  @click.stop
  @click.outside="if (!isPickingEyeDropper && !window._wimsfEyeDropperActive) ${closeClickExpr}"
  @keydown.escape.window="if (isOpen && !isPickingEyeDropper && !window._wimsfEyeDropperActive) ${closeClickExpr}"
  :style="popoverStyle + ' background-color: var(--wiki-bg-canvas, #141720); border-color: var(--wiki-border-strong, rgba(255,255,255,0.2)); border-radius: var(--wiki-radius-sm, 2px); color: var(--wiki-text-main, #f1f5f9);'"
  class="cyber-color-popover p-3 flex flex-col gap-2.5 w-72 max-w-[94vw] border shadow-2xl">
  ${body}
</div>`;

  return teleport ? `<template x-teleport="body">${popoverHtml}</template>` : popoverHtml;
}
