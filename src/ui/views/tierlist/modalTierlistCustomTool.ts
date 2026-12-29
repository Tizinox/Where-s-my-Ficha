/**
 * @file src/ui/views/tierlist/modalTierlistCustomTool.ts
 * Modal editorial tema-nativo para crear o editar conectores e insignias personalizadas en Tier List.
 */

export function renderModalTierlistCustomTool(): string {
  return `<!-- Modal de Creación y Edición de Conector / Insignia Personalizada -->
<div id="modal-tierlist-custom-tool"
  class="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm"
  x-show="$store.tierlist.showCustomToolModal" x-cloak
  @keydown.escape.window="$store.tierlist.showCustomToolModal && $store.tierlist.closeCustomToolModal()"
  role="dialog" aria-modal="true" aria-labelledby="custom-tool-modal-title">

  <!-- Fondo oscuro con clic para cerrar -->
  <div class="absolute inset-0 cursor-pointer" @click="$store.tierlist.closeCustomToolModal()"></div>

  <!-- Ventana Editorial Tema-Nativa -->
  <div
    data-protect-contrast="true"
    class="relative w-full max-w-3xl max-h-[90dvh] rounded-2xl border shadow-2xl overflow-hidden flex flex-col transition-all select-none animate-scale-in"
    style="background-color: var(--wiki-bg-panel, #14161e); border-color: var(--wiki-border-strong, rgba(255,255,255,0.14)); color: var(--wiki-text-main, #eef0f6);"
    @click.stop>

    <!-- Cabecera limpia y directa -->
    <header class="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-4 shrink-0"
      style="background-color: var(--wiki-bg-elevated, #191c25); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
      <div class="min-w-0">
        <h3 id="custom-tool-modal-title"
          class="text-base sm:text-lg font-bold tracking-tight leading-snug truncate"
          style="font-family: var(--font-wiki-heading, var(--font-display, inherit)); color: var(--wiki-text-main, #eef0f6);"
          x-text="$store.tierlist.editingCustomToolId ? 'Editar conector personalizado' : 'Nuevo conector personalizado'"></h3>
        <p class="text-xs mt-0.5 truncate opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
          Crea un operador entre fichas, una insignia sobre el personaje o ambos a la vez.
        </p>
      </div>

      <button type="button" @click="$store.tierlist.closeCustomToolModal()"
        class="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        title="Cerrar (Esc)">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </header>

    <!-- Cuerpo en 2 columnas equilibradas (comparte el estado de cyberColorPicker para abrir el selector en el espacio libre derecho) -->
    <div class="p-5 sm:p-6 overflow-y-auto custom-scrollbar flex-1"
      x-data="cyberColorPicker({
        label: 'Color del conector',
        defaultColor: '#C8AA6E',
        value: () => $store.tierlist.customToolForm.color,
        onSelect: (c) => { $store.tierlist.customToolForm.color = c; },
        liveUpdate: true
      })"
      x-effect="if (!$store.tierlist.showCustomToolModal && isOpen) close()">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        <!-- ════════ COLUMNA IZQUIERDA: Configuración limpia (7 cols) ════════ -->
        <div class="lg:col-span-7 space-y-5">

          <!-- 1. Símbolo y Nombre -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <label class="form-label !mb-0 text-xs">
                  Símbolo o sigla <span class="text-rose-400">*</span>
                </label>
                <span class="text-[10.5px] font-mono tabular-nums opacity-60"
                  style="color: var(--wiki-text-muted);"
                  x-text="($store.tierlist.customToolForm.symbol || '').length + ' / 8'"></span>
              </div>
              <input type="text" x-model="$store.tierlist.customToolForm.symbol" maxlength="8"
                @keydown.enter.prevent="$store.tierlist.saveCustomRatingTool()"
                placeholder="Ej. VS, BUFF, S1..."
                class="no-multiline form-input font-mono font-bold uppercase tracking-wider text-sm"
                :style="{ color: $store.tierlist.customToolForm.color || 'var(--wiki-accent, #C8AA6E)' }" />
              <p class="text-[11px] opacity-65 m-0" style="color: var(--wiki-text-muted);">
                Texto corto visible en la fila o en la esquina del avatar.
              </p>
            </div>

            <div class="space-y-1.5">
              <label class="form-label !mb-0 text-xs">Nombre descriptivo</label>
              <input type="text" x-model="$store.tierlist.customToolForm.name"
                @keydown.enter.prevent="$store.tierlist.saveCustomRatingTool()"
                placeholder="Ej. Enfrentamiento, Buff..."
                class="no-multiline form-input text-xs" />
              <p class="text-[11px] opacity-65 m-0" style="color: var(--wiki-text-muted);">
                Se muestra en el menú y al pasar el cursor.
              </p>
            </div>
          </div>

          <!-- 2. Alcance / Modo de uso (sin cajas oscuras pesadas) -->
          <div class="space-y-2 pt-1 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
            <label class="form-label !mb-0 text-xs pt-2 block">Dónde se puede usar</label>
            <div class="grid grid-cols-3 gap-2">
              <button type="button" @click="$store.tierlist.customToolForm.type = 'both'"
                class="px-3 py-2.5 rounded-xl text-left flex flex-col gap-1 transition-all cursor-pointer border-b-2"
                :style="$store.tierlist.customToolForm.type === 'both'
                  ? { backgroundColor: 'color-mix(in srgb, ' + ($store.tierlist.customToolForm.color || 'var(--wiki-accent, #C8AA6E)') + ' 12%, transparent)', borderBottomColor: $store.tierlist.customToolForm.color || 'var(--wiki-accent, #C8AA6E)', color: 'var(--wiki-text-main)' }
                  : { backgroundColor: 'transparent', borderBottomColor: 'transparent', color: 'var(--wiki-text-muted)' }">
                <div class="flex items-center justify-between gap-1">
                  <i data-lucide="layers" class="w-4 h-4 shrink-0"
                    :style="$store.tierlist.customToolForm.type === 'both' ? { color: $store.tierlist.customToolForm.color || 'var(--wiki-accent)' } : {}"></i>
                  <i data-lucide="check" x-show="$store.tierlist.customToolForm.type === 'both'" class="w-3.5 h-3.5 shrink-0"
                    :style="{ color: $store.tierlist.customToolForm.color || 'var(--wiki-accent)' }"></i>
                </div>
                <span class="text-xs font-semibold">Ambos</span>
                <span class="text-[10.5px] opacity-70 leading-tight">Fila e insignia</span>
              </button>

              <button type="button" @click="$store.tierlist.customToolForm.type = 'row_operator'"
                class="px-3 py-2.5 rounded-xl text-left flex flex-col gap-1 transition-all cursor-pointer border-b-2"
                :style="$store.tierlist.customToolForm.type === 'row_operator'
                  ? { backgroundColor: 'color-mix(in srgb, ' + ($store.tierlist.customToolForm.color || 'var(--wiki-accent, #C8AA6E)') + ' 12%, transparent)', borderBottomColor: $store.tierlist.customToolForm.color || 'var(--wiki-accent, #C8AA6E)', color: 'var(--wiki-text-main)' }
                  : { backgroundColor: 'transparent', borderBottomColor: 'transparent', color: 'var(--wiki-text-muted)' }">
                <div class="flex items-center justify-between gap-1">
                  <i data-lucide="arrow-left-right" class="w-4 h-4 shrink-0"
                    :style="$store.tierlist.customToolForm.type === 'row_operator' ? { color: $store.tierlist.customToolForm.color || 'var(--wiki-accent)' } : {}"></i>
                  <i data-lucide="check" x-show="$store.tierlist.customToolForm.type === 'row_operator'" class="w-3.5 h-3.5 shrink-0"
                    :style="{ color: $store.tierlist.customToolForm.color || 'var(--wiki-accent)' }"></i>
                </div>
                <span class="text-xs font-semibold">Solo en fila</span>
                <span class="text-[10.5px] opacity-70 leading-tight">Entre fichas</span>
              </button>

              <button type="button" @click="$store.tierlist.customToolForm.type = 'badge'"
                class="px-3 py-2.5 rounded-xl text-left flex flex-col gap-1 transition-all cursor-pointer border-b-2"
                :style="$store.tierlist.customToolForm.type === 'badge'
                  ? { backgroundColor: 'color-mix(in srgb, ' + ($store.tierlist.customToolForm.color || 'var(--wiki-accent, #C8AA6E)') + ' 12%, transparent)', borderBottomColor: $store.tierlist.customToolForm.color || 'var(--wiki-accent, #C8AA6E)', color: 'var(--wiki-text-main)' }
                  : { backgroundColor: 'transparent', borderBottomColor: 'transparent', color: 'var(--wiki-text-muted)' }">
                <div class="flex items-center justify-between gap-1">
                  <i data-lucide="award" class="w-4 h-4 shrink-0"
                    :style="$store.tierlist.customToolForm.type === 'badge' ? { color: $store.tierlist.customToolForm.color || 'var(--wiki-accent)' } : {}"></i>
                  <i data-lucide="check" x-show="$store.tierlist.customToolForm.type === 'badge'" class="w-3.5 h-3.5 shrink-0"
                    :style="{ color: $store.tierlist.customToolForm.color || 'var(--wiki-accent)' }"></i>
                </div>
                <span class="text-xs font-semibold">Solo insignia</span>
                <span class="text-[10.5px] opacity-70 leading-tight">Sobre avatar</span>
              </button>
            </div>
          </div>

          <!-- 3. Color del conector (Paleta rápida + botón que despliega el selector avanzado en la columna derecha) -->
          <div class="space-y-3 pt-1 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">

            <div class="flex items-center justify-between gap-2 pt-2">
              <label class="form-label !mb-0 text-xs">Color</label>
              <button type="button" @click="toggle()"
                class="wiki-flat-btn !py-0.5 !px-1.5 text-[11px]"
                :style="{ color: currentHex || 'var(--wiki-accent)' }">
                <i data-lucide="palette" class="w-3.5 h-3.5"></i>
                <span x-text="isOpen ? 'Ocultar selector' : 'Selector personalizado'"></span>
              </button>
            </div>

            <div class="flex items-center gap-2.5">
              <button type="button" @click="toggle()"
                class="w-8 h-8 rounded-full border-2 border-white/40 transition-transform cursor-pointer flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 shadow-sm"
                data-protect-circle data-protect-radius
                :style="{ backgroundColor: currentHex }"
                title="Mostrar u ocultar selector de color avanzado">
                <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow"></i>
              </button>

              <div class="flex-1 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border"
                style="background: var(--bg-panel-3, rgba(0,0,0,0.28)); border-color: var(--wiki-border, rgba(255,255,255,0.12));">
                <span class="text-xs font-mono opacity-55">#</span>
                <input type="text"
                  :value="(currentHex || '').replace('#', '').toUpperCase()"
                  @input="setFromHex('#' + $event.target.value, false)"
                  class="no-multiline bg-transparent text-xs font-mono uppercase font-bold tracking-wider focus:outline-none w-full"
                  style="color: var(--wiki-text-main);"
                  placeholder="C8AA6E" maxlength="6" />
              </div>
            </div>

            <!-- Paleta rápida de colores (círculos reales 24x24) -->
            <div class="flex items-center gap-2 flex-wrap pt-1">
              <template x-for="c in [
                '#C8AA6E', '#38bdf8', '#3b82f6', '#8b5cf6',
                '#d946ef', '#ec4899', '#f43f5e', '#ef4444',
                '#f97316', '#f59e0b', '#eab308', '#84cc16',
                '#10b981', '#e2e8f0'
              ]" :key="c">
                <button type="button"
                  data-protect-circle data-protect-radius
                  @click="$store.tierlist.customToolForm.color = c; if (typeof setFromHex === 'function') setFromHex(c, true);"
                  class="w-6 h-6 rounded-full transition-transform cursor-pointer flex items-center justify-center hover:scale-110 active:scale-95 shrink-0"
                  :class="($store.tierlist.customToolForm.color || '').toLowerCase() === c.toLowerCase() ? 'ring-2 ring-white ring-offset-2 ring-offset-[#14161e] scale-110' : 'opacity-85 hover:opacity-100'"
                  :style="{ backgroundColor: c }"
                  :title="c">
                  <svg x-cloak
                    class="w-3 h-3 pointer-events-none"
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"
                    :class="($store.tierlist.customToolForm.color || '').toLowerCase() === c.toLowerCase() ? 'inline-block text-black' : '!hidden'">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </button>
              </template>
            </div>
          </div>

        </div>

        <!-- ════════ COLUMNA DERECHA: Vista previa fiel al tablero (5 cols) ════════ -->
        <div class="lg:col-span-5 flex flex-col gap-4 lg:pl-5 lg:border-l"
          style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">

          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold tracking-wide" style="color: var(--wiki-text-main);">
              Vista previa en tablero
            </span>
            <span class="text-[10.5px] font-mono opacity-75"
              :style="{ color: $store.tierlist.customToolForm.color || 'var(--wiki-accent)' }"
              x-text="$store.tierlist.customToolForm.type === 'both' ? 'Fila + Insignia' : ($store.tierlist.customToolForm.type === 'row_operator' ? 'Solo en fila' : 'Solo insignia')"></span>
          </div>

          <!-- Fila de Tier realista y limpia -->
          <div class="rounded-xl border overflow-hidden"
            style="background: var(--wiki-bg-canvas, rgba(0,0,0,0.32)); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
            <div class="flex items-stretch min-h-[104px]">
              <!-- Rango S de muestra -->
              <div class="w-16 shrink-0 flex flex-col items-center justify-center select-none"
                style="background: linear-gradient(135deg, #ef4444, #f97316);">
                <span class="font-bold text-2xl text-white leading-none"
                  style="font-family: var(--font-wiki-heading, var(--font-display, inherit));">S</span>
              </div>

              <!-- Operativos + Conector / Insignia -->
              <div class="flex-1 p-3.5 flex items-center justify-center gap-3 flex-wrap">
                <!-- Ficha 1 -->
                <div class="flex flex-col items-center gap-1 shrink-0">
                  <div class="relative w-12 h-12 rounded-lg border flex items-center justify-center"
                    style="background: var(--wiki-bg-elevated, rgba(255,255,255,0.04)); border-color: var(--wiki-border, rgba(255,255,255,0.12));">
                    <i data-lucide="user" class="w-5 h-5 opacity-45"></i>

                    <!-- Insignia sobre avatar (respeta estilo y posición elegidos en Apariencia) -->
                    <div x-show="$store.tierlist.customToolForm.type !== 'row_operator'"
                      class="tier-character-badges pointer-events-none"
                      :class="$store.tierlist.getBadgeContainerClass()">
                      <span class="tier-modifier-badge uppercase"
                        :style="$store.tierlist.getBadgeInlineStyle({ symbol: $store.tierlist.customToolForm.symbol || '?', color: $store.tierlist.customToolForm.color || '#C8AA6E' })">
                        <span x-text="$store.tierlist.customToolForm.symbol || '?'"></span>
                      </span>
                    </div>
                  </div>
                  <span class="text-[10px] font-mono opacity-65">Alfa</span>
                </div>

                <!-- Conector central entre fichas -->
                <div class="shrink-0 flex items-center justify-center min-w-[28px]">
                  <span x-show="$store.tierlist.customToolForm.type !== 'badge' && ($store.tierlist.operatorDisplayMode || 'symbol') === 'symbol'"
                    class="font-mono font-black leading-none select-none transition-all"
                    :style="{
                      color: $store.tierlist.customToolForm.color || '#C8AA6E',
                      fontSize: ($store.tierlist.customToolForm.symbol || '').length <= 2 ? '20px' : (($store.tierlist.customToolForm.symbol || '').length <= 4 ? '14px' : '11px')
                    }"
                    x-text="$store.tierlist.customToolForm.symbol || '?'"></span>

                  <span x-show="$store.tierlist.customToolForm.type !== 'badge' && $store.tierlist.operatorDisplayMode === 'card'"
                    class="px-2.5 py-1.5 rounded-lg border font-mono font-black leading-none select-none transition-all"
                    :style="{
                      color: $store.tierlist.customToolForm.color || '#C8AA6E',
                      borderColor: ($store.tierlist.customToolForm.color || '#C8AA6E') + '77',
                      backgroundColor: ($store.tierlist.customToolForm.color || '#C8AA6E') + '18',
                      fontSize: ($store.tierlist.customToolForm.symbol || '').length <= 2 ? '16px' : (($store.tierlist.customToolForm.symbol || '').length <= 4 ? '12px' : '10px')
                    }"
                    x-text="$store.tierlist.customToolForm.symbol || '?'"></span>

                  <span x-show="$store.tierlist.customToolForm.type === 'badge'"
                    class="w-4 h-px bg-white/15"></span>
                </div>

                <!-- Ficha 2 -->
                <div class="flex flex-col items-center gap-1 shrink-0">
                  <div class="relative w-12 h-12 rounded-lg border flex items-center justify-center"
                    style="background: var(--wiki-bg-elevated, rgba(255,255,255,0.04)); border-color: var(--wiki-border, rgba(255,255,255,0.12));">
                    <i data-lucide="user" class="w-5 h-5 opacity-45"></i>
                  </div>
                  <span class="text-[10px] font-mono opacity-65">Beta</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Resumen limpio del conector (sin caja contenedora) -->
          <div class="space-y-1.5 text-xs">
            <div class="flex items-center gap-2.5">
              <span class="font-mono font-black text-base leading-none shrink-0"
                :style="{ color: $store.tierlist.customToolForm.color || 'var(--wiki-accent)' }"
                x-text="$store.tierlist.customToolForm.symbol || '?'"></span>
              <span class="font-semibold truncate" style="color: var(--wiki-text-main);"
                x-text="($store.tierlist.customToolForm.name || '').trim() || 'Sin nombre descriptivo'"></span>
            </div>
            <p class="text-[11px] opacity-70 m-0 leading-relaxed" style="color: var(--wiki-text-muted);"
              x-text="$store.tierlist.customToolForm.type === 'both'
                ? 'Podrás usarlo entre fichas en la fila o adherirlo como insignia sobre un avatar.'
                : ($store.tierlist.customToolForm.type === 'row_operator'
                  ? 'Se coloca como separador u operador entre fichas dentro de un rango.'
                  : 'Se coloca en la esquina superior de cualquier personaje como sello rápido.')"></p>
          </div>

          <!-- Selector de color avanzado integrado en el espacio libre debajo de la descripción -->
          <div x-show="isOpen" x-cloak
            x-transition:enter="transition ease-out duration-150"
            x-transition:enter-start="opacity-0 translate-y-1"
            x-transition:enter-end="opacity-100 translate-y-0"
            x-transition:leave="transition ease-in duration-100"
            x-transition:leave-start="opacity-100 translate-y-0"
            x-transition:leave-end="opacity-0 translate-y-1"
            class="pt-3.5 border-t space-y-2.5"
            style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">

            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-4 h-4 rounded-full border border-white/50 shrink-0"
                  data-protect-circle data-protect-radius
                  :style="{ backgroundColor: currentHex }"></span>
                <span class="text-xs font-semibold truncate" style="color: var(--wiki-text-main);">Selector de color</span>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" @click="resetColor()"
                  class="wiki-flat-btn !py-0.5 !px-1.5 text-[11px]"
                  title="Restablecer color predeterminado">Por defecto</button>
                <button type="button" @click="close()"
                  class="wiki-flat-btn !p-1"
                  title="Cerrar selector">
                  <i data-lucide="x" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>

            <!-- Cuadro 2D: Saturación y Brillo -->
            <div class="w-full h-28 rounded-lg relative overflow-hidden cursor-crosshair border select-none touch-none"
              :style="\`border-color: var(--wiki-border, rgba(255,255,255,0.18)); background-color: hsl(\${h}, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent);\`"
              @pointerdown="handleSvPointerDown($event)">
              <div class="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.85)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent"
                data-protect-circle data-protect-radius
                :style="\`left: \${s}%; top: \${100 - v}%;\`"></div>
            </div>

            <!-- Barra Horizontal: Tono -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-[10px] font-mono opacity-65" style="color: var(--wiki-text-muted);">
                <span>Tono</span>
                <span x-text="\`\${h}°\`"></span>
              </div>
              <div class="w-full h-3 rounded-full relative cursor-pointer border border-black/60 select-none touch-none"
                style="background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%);"
                @pointerdown="handleHuePointerDown($event)">
                <div class="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border border-black/80 shadow -translate-x-1/2 pointer-events-none"
                  data-protect-circle data-protect-radius
                  :style="\`left: \${(h / 360) * 100}%;\`"></div>
              </div>
            </div>

            <!-- Controles HEX / RGB / HSL + Cuentagotas + Copiar -->
            <div class="flex items-center gap-1.5">
              <div x-show="mode === 'hex'" class="flex-1 flex items-center gap-1.5 px-2.5 py-1 rounded-lg border"
                style="background: var(--bg-panel-3, rgba(0,0,0,0.28)); border-color: var(--wiki-border, rgba(255,255,255,0.12));">
                <span class="text-[10px] font-mono font-bold select-none" :style="{ color: currentHex || 'var(--wiki-accent)' }">HEX</span>
                <input type="text"
                  class="no-multiline w-full bg-transparent border-none text-xs font-mono font-bold focus:outline-none text-center uppercase"
                  style="color: var(--wiki-text-main);"
                  maxlength="32" x-model="hexInput" @input="onHexInput($event)"
                  @keydown.enter.prevent="applyColor()" spellcheck="false" />
              </div>

              <div x-show="mode === 'rgb'" class="flex-1 grid grid-cols-3 gap-1">
                <input type="number" min="0" max="255" aria-label="R"
                  class="no-multiline w-full px-1 py-1 rounded-md border text-[11px] font-mono font-bold text-center focus:outline-none"
                  style="background: var(--bg-panel-3, rgba(0,0,0,0.28)); border-color: var(--wiki-border); color: var(--wiki-text-main);"
                  x-model.number="rgbR" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
                <input type="number" min="0" max="255" aria-label="G"
                  class="no-multiline w-full px-1 py-1 rounded-md border text-[11px] font-mono font-bold text-center focus:outline-none"
                  style="background: var(--bg-panel-3, rgba(0,0,0,0.28)); border-color: var(--wiki-border); color: var(--wiki-text-main);"
                  x-model.number="rgbG" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
                <input type="number" min="0" max="255" aria-label="B"
                  class="no-multiline w-full px-1 py-1 rounded-md border text-[11px] font-mono font-bold text-center focus:outline-none"
                  style="background: var(--bg-panel-3, rgba(0,0,0,0.28)); border-color: var(--wiki-border); color: var(--wiki-text-main);"
                  x-model.number="rgbB" @input="onRgbInput()" @keydown.enter.prevent="applyColor()" />
              </div>

              <div x-show="mode === 'hsl'" class="flex-1 grid grid-cols-3 gap-1">
                <input type="number" min="0" max="360" aria-label="H"
                  class="no-multiline w-full px-1 py-1 rounded-md border text-[11px] font-mono font-bold text-center focus:outline-none"
                  style="background: var(--bg-panel-3, rgba(0,0,0,0.28)); border-color: var(--wiki-border); color: var(--wiki-text-main);"
                  x-model.number="hslH" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
                <input type="number" min="0" max="100" aria-label="S"
                  class="no-multiline w-full px-1 py-1 rounded-md border text-[11px] font-mono font-bold text-center focus:outline-none"
                  style="background: var(--bg-panel-3, rgba(0,0,0,0.28)); border-color: var(--wiki-border); color: var(--wiki-text-main);"
                  x-model.number="hslS" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
                <input type="number" min="0" max="100" aria-label="L"
                  class="no-multiline w-full px-1 py-1 rounded-md border text-[11px] font-mono font-bold text-center focus:outline-none"
                  style="background: var(--bg-panel-3, rgba(0,0,0,0.28)); border-color: var(--wiki-border); color: var(--wiki-text-main);"
                  x-model.number="hslL" @input="onHslInput()" @keydown.enter.prevent="applyColor()" />
              </div>

              <button type="button" @click="pickWithEyeDropper()"
                class="wiki-flat-btn !p-1.5 shrink-0"
                title="Cuentagotas: tomar color de la pantalla">
                <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="copyColor()"
                class="wiki-flat-btn !p-1.5 shrink-0"
                title="Copiar código">
                <i data-lucide="copy" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" @click="cycleMode()"
                class="wiki-flat-btn !p-1.5 shrink-0"
                title="Cambiar formato: HEX / RGB / HSL">
                <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>

    <!-- Pie de acciones limpias -->
    <footer class="px-5 sm:px-6 py-3.5 border-t flex items-center justify-between gap-3 shrink-0"
      style="background-color: var(--wiki-bg-elevated, #191c25); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
      <div>
        <template x-if="$store.tierlist.editingCustomToolId">
          <button type="button"
            @click="$store.tierlist.deleteCustomRatingTool($store.tierlist.editingCustomToolId, true)"
            class="wiki-flat-btn is-danger !py-1.5 !px-2 text-xs">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            <span>Eliminar</span>
          </button>
        </template>
      </div>

      <div class="flex items-center gap-2">
        <button type="button" @click="$store.tierlist.closeCustomToolModal()"
          class="wiki-flat-btn !py-1.5 !px-3 text-xs">
          Cancelar
        </button>

        <button type="button" @click="$store.tierlist.saveCustomRatingTool()"
          :disabled="!($store.tierlist.customToolForm.symbol || '').trim()"
          class="px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer hover:brightness-110 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
          :style="{
            backgroundColor: $store.tierlist.customToolForm.color || 'var(--wiki-accent, #C8AA6E)',
            color: '#111318'
          }">
          <i data-lucide="check" class="w-3.5 h-3.5"></i>
          <span x-text="$store.tierlist.editingCustomToolId ? 'Guardar cambios' : 'Crear conector'"></span>
        </button>
      </div>
    </footer>

  </div>
</div>
`;
}
