/**
 * @file src/ui/tabs/tabBody.ts
 * Pestaña Cuerpo y Fisiología — Estilo B con personalidad: cabeceras con acento,
 * vista previa viva de paleta cromática (ojos/cabello/piel), chips rápidos de porte/complexión/estilo
 * y semántica visual para fenotipo, salud crónica y aura.
 */

export function renderTabBody(): string {
  return `<!-- =========================================================
           PESTAÑA 2: CUERPO Y FISIOLOGÍA (ESTILO B CON PERSONALIDAD)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'body'" class="space-y-5" data-tab-section="body"
            x-data="{
              buildPresets: ['Delgado', 'Atlético', 'Fibroso', 'Robusto', 'Menudo', 'Corpulento'],
              posturePresets: ['Erguido', 'Relajado', 'Tenso / Alerta', 'Elegante', 'Encorvado', 'Sigiloso'],
              expressionPresets: ['Seria', 'Sonrisa leve', 'Inexpresiva', 'Cansada', 'Desafiante', 'Amable'],
              voicePresets: ['Grave', 'Suave', 'Áspera', 'Pausada', 'Rápida', 'Monótona'],
              modPresets: ['Cicatrices', 'Tatuajes', 'Piercings', 'Prótesis', 'Marcas rituales', 'Ninguna'],
              clothingPresets: ['Práctico', 'Formal', 'Desgastado', 'Minimalista', 'Ostentoso', 'Urbano', 'Tradicional'],
              countFilled(keys) {
                const b = $store.characters.active?.body || {};
                return keys.filter(k => typeof b[k] === 'string' && b[k].trim().length > 0).length;
              },
              hasToken(fieldKey, token) {
                const raw = String($store.characters.active?.body?.[fieldKey] || '');
                const parts = raw.split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
                return parts.includes(token.toLowerCase());
              },
              toggleToken(fieldKey, token) {
                const b = $store.characters.active?.body;
                if (!b) return;
                const parts = String(b[fieldKey] || '').split(',').map(p => p.trim()).filter(Boolean);
                const idx = parts.findIndex(p => p.toLowerCase() === token.toLowerCase());
                if (idx >= 0) parts.splice(idx, 1);
                else parts.push(token);
                b[fieldKey] = parts.join(', ');
                $store.characters.scheduleAutoSave();
              }
            }">

            <!-- ──── TARJETA 1: BIOMETRÍA Y PALETA CROMÁTICA ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="ruler" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Biometría y paleta cromática
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Medidas físicas, constitución corporal y sus tonos de ojos, cabello y piel.
                    </p>
                  </div>
                </div>

                <div class="flex items-center gap-2 shrink-0 flex-wrap">
                  <!-- Vista previa viva de los 3 tonos corporales -->
                  <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/10 bg-white/[0.03]"
                    title="Paleta activa: Ojos · Cabello · Piel">
                    <span class="w-3 h-3 rounded-full border border-white/40 shrink-0" data-protect-circle data-protect-radius
                      :style="\`background: \${$store.characters.active?.body?.eyeColorHex || '#3b82f6'};\`"></span>
                    <span class="w-3 h-3 rounded-full border border-white/40 shrink-0" data-protect-circle data-protect-radius
                      :style="\`background: \${$store.characters.active?.body?.hairColorHex || '#1a1a1a'};\`"></span>
                    <span class="w-3 h-3 rounded-full border border-white/40 shrink-0" data-protect-circle data-protect-radius
                      :style="\`background: \${$store.characters.active?.body?.skinColorHex || '#d4a373'};\`"></span>
                  </div>

                  <!-- Selector de Sistema Métrico / Imperial -->
                  <button type="button" @click="$store.characters.toggleUnitSystem()"
                    class="souls-btn !py-1 !px-2.5 text-[11px] font-mono">
                    <i data-lucide="scale" class="w-3.5 h-3.5"></i>
                    <span
                      x-text="($store.characters.active?.body?.unitSystem || 'metric') === 'metric' ? 'Métrico: M / KG' : 'Imperial: FT / LBS'"></span>
                  </button>
                </div>
              </header>

                  <!-- Dimensiones Biométricas -->
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div class="flex flex-col justify-end">
                      <label class="form-label !flex items-center justify-between gap-1.5 min-h-[1.5rem]">
                        <span class="flex items-center gap-1.5 text-accent-cyan font-bold">
                          <svg class="w-3.5 h-3.5 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/>
                            <path d="m14.5 12.5 2-2"/>
                            <path d="m11.5 9.5 2-2"/>
                            <path d="m8.5 6.5 2-2"/>
                            <path d="m17.5 15.5 2-2"/>
                          </svg>
                          Estatura
                        </span>
                        <span class="text-[9px] font-mono text-ink-slate uppercase shrink-0"
                          x-text="($store.characters.active?.body?.unitSystem || 'metric') === 'metric' ? '(M/CM)' : '(FT/IN)'"></span>
                      </label>
                      <input type="text" class="form-input text-xs mt-auto" x-model="$store.characters.active.body.height"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Ej. 1,78 m" />
                    </div>

                    <div class="flex flex-col justify-end">
                      <label class="form-label !flex items-center justify-between gap-1.5 min-h-[1.5rem]">
                        <span class="flex items-center gap-1.5 text-accent-cyan font-bold">
                          <svg class="w-3.5 h-3.5 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
                            <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
                            <path d="M7 21h10"/>
                            <path d="M12 3v18"/>
                            <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>
                          </svg>
                          Peso
                        </span>
                        <span class="text-[9px] font-mono text-ink-slate uppercase shrink-0"
                          x-text="($store.characters.active?.body?.unitSystem || 'metric') === 'metric' ? '(KG)' : '(LBS)'"></span>
                      </label>
                      <input type="text" class="form-input text-xs mt-auto" x-model="$store.characters.active.body.weight"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Ej. 72 kg" />
                    </div>

                    <div class="flex flex-col justify-end">
                      <label class="form-label !flex items-center justify-between gap-1.5 min-h-[1.5rem]">
                        <span class="flex items-center gap-1.5 text-accent-cyan font-bold">
                          <svg class="w-3.5 h-3.5 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>
                          </svg>
                          Complexión / Constitución
                        </span>
                      </label>
                      <input type="text" class="form-input text-xs mt-auto" x-model="$store.characters.active.body.build"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Ej. Atlético, delgado, robusto..." />
                    </div>
                  </div>

                  <!-- Chips rápidos de complexión -->
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap -mt-2">
                    <span class="text-[10px] font-mono opacity-55 mr-1" style="color: var(--wiki-text-muted);">Complexión rápida:</span>
                    <template x-for="bPreset in buildPresets" :key="bPreset">
                      <button type="button"
                        @click="toggleToken('build', bPreset)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('build', bPreset)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="bPreset"></button>
                    </template>
                  </div>

                  <!-- Paleta Cromática Sensorial -->
                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-white/10">
                    <!-- Ojos -->
                    <div class="space-y-1.5" x-data="cyberColorPicker({ field: 'eyeColor', hexField: 'eyeColorHex', label: 'Color de Ojos', defaultColor: '#3b82f6', placement: 'left' })">
                      <label class="form-label flex items-center gap-1.5 text-parchment-cream">
                        <i data-lucide="eye" class="w-3.5 h-3.5 text-accent-cyan"></i> Color de Ojos
                      </label>
                      <div class="flex items-center gap-2 relative">
                        <!-- Botón Selector Cuadrado (Trigger) -->
                        <button type="button" @click="toggle()"
                          class="w-9 h-9 rounded-lg shrink-0 border border-white/20 hover:border-accent-cyan/80 transition-all hover:scale-105 active:scale-95 cursor-pointer relative shadow-sm overflow-hidden flex items-center justify-center group focus:outline-none focus:ring-2 focus:ring-accent-cyan/50"
                          :style="\`background-color: \${currentHex};\`"
                          :title="\`Abrir selector de color: \${currentHex}\`">
                          <div class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow-md"></i>
                          </div>
                        </button>
                        <input type="text" class="form-input flex-1 text-xs"
                          x-model="$store.characters.active.body.eyeColor"
                          @input="$store.characters.onColorTextInput('eyeColor')"
                          placeholder="Ej. Marrones, verdes..." />

                        <!-- Popover Flotante Cyber HUD del Selector de Color Profesional -->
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
                          class="absolute top-full left-0 mt-2 z-50 p-3.5 rounded-2xl flex flex-col gap-2.5 transition-all w-72 bg-[#0b0e14]/98 backdrop-blur-xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.98),0_0_20px_rgba(0,0,0,0.8)]">

                          <!-- Encabezado con muestra actual, título y botón Quitar -->
                          <div class="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                            <div class="flex items-center gap-2">
                              <span class="w-6 h-6 rounded-full border border-white/60 shadow-inner shrink-0" data-protect-circle data-protect-radius :style="\`background-color: \${currentHex};\`"></span>
                              <span class="text-xs font-semibold text-white tracking-wide font-sans" x-text="label"></span>
                            </div>
                            <button type="button" @click="resetColor()"
                              class="text-[11px] font-medium font-sans text-white/70 hover:text-white px-2.5 py-0.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
                              title="Restablecer o quitar color">Quitar</button>
                          </div>

                          <!-- Cuadro 2D: Saturación y Brillo (SV Box) -->
                          <div class="w-full h-28 rounded-lg relative overflow-hidden cursor-crosshair border border-white/20 select-none touch-none"
                            :style="\`background-color: hsl(\${h}, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent);\`"
                            @pointerdown="handleSvPointerDown($event)">
                            <div class="absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.9),0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent"
                              data-protect-circle data-protect-radius
                              :style="\`left: \${s}%; top: \${100 - v}%;\`"></div>
                          </div>

                          <!-- Barra Horizontal: Hue (Tono 0 - 360°) -->
                          <div class="flex flex-col gap-1">
                            <div class="flex items-center justify-between text-[10px] text-white/50 font-mono">
                              <span>Tono</span>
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

                          <!-- Fila de Inputs Multimodo (HEX / RGB / HSL) con Pipeta y selector de formato -->
                          <div class="flex items-center gap-1.5 p-1 rounded-xl bg-[#06080d] border border-white/15">
                            
                            <!-- Modo HEX -->
                            <div x-show="mode === 'hex'" class="flex-1 flex items-center gap-1.5 px-2">
                              <span class="text-[10px] font-mono font-bold text-amber-400 select-none">HEX</span>
                              <input type="text" class="w-full px-1.5 py-0.5 rounded bg-transparent border-none text-xs font-mono font-bold text-white focus:outline-none text-center"
                                maxlength="7"
                                x-model="hexInput"
                                @input="onHexInput($event)"
                                @keydown.enter.prevent="applyColor()"
                                spellcheck="false" />
                            </div>

                            <!-- Modo RGB -->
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

                            <!-- Modo HSL -->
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

                            <!-- Botón Pipeta / Cuentagotas (Color Picker) -->
                            <button type="button" @click="pickWithEyeDropper()"
                              class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-amber-300 transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
                              title="Cuentagotas: Tomar color de la pantalla o ficha">
                              <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
                            </button>

                            <!-- Botón Copiar Código de Color -->
                            <button type="button" @click="copyColor()"
                              class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
                              title="Copiar código actual al portapapeles">
                              <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                            </button>

                            <!-- Botón Conmutador de Formato (↕) -->
                            <button type="button" @click="cycleMode()"
                              class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
                              title="Cambiar formato: HEX / RGB / HSL">
                              <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>

                          <!-- Paleta de Colores Rápidos -->
                          <div class="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-white/10">
                            <template x-for="swatch in swatches" :key="swatch.color">
                              <button type="button" data-protect-circle data-protect-radius class="w-5 h-5 rounded-full border border-black/50 hover:scale-125 transition-transform cursor-pointer shadow-sm"
                                data-protect-circle data-protect-radius
                                :style="\`background-color: \${swatch.color};\`"
                                :title="swatch.title"
                                @click.prevent="setFromHex(swatch.color, true)"></button>
                            </template>
                          </div>

                          <!-- Botón de Confirmación -->
                          <button type="button" @click="applyColor()"
                            class="w-full py-2 px-3 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-500/60 text-amber-300 hover:text-white text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm mt-0.5">
                            <i data-lucide="check" class="w-3.5 h-3.5 stroke-[2.5]"></i>
                            <span>Aplicar Color</span>
                          </button>

                        </div>
                      </div>
                    </div>

                    <!-- Cabello -->
                    <div class="space-y-1.5" x-data="cyberColorPicker({ field: 'hairColor', hexField: 'hairColorHex', label: 'Color / Tipo de Cabello', defaultColor: '#1a1a1a', placement: 'center' })">
                      <label class="form-label flex items-center gap-1.5 text-parchment-cream">
                        <i data-lucide="scissors" class="w-3.5 h-3.5 text-accent-gold"></i> Color / Tipo de Cabello
                      </label>
                      <div class="flex items-center gap-2 relative">
                        <!-- Botón Selector Cuadrado (Trigger) -->
                        <button type="button" @click="toggle()"
                          class="w-9 h-9 rounded-lg shrink-0 border border-white/20 hover:border-accent-gold/80 transition-all hover:scale-105 active:scale-95 cursor-pointer relative shadow-sm overflow-hidden flex items-center justify-center group focus:outline-none focus:ring-2 focus:ring-accent-gold/50"
                          :style="\`background-color: \${currentHex};\`"
                          :title="\`Abrir selector de color: \${currentHex}\`">
                          <div class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow-md"></i>
                          </div>
                        </button>
                        <input type="text" class="form-input flex-1 text-xs"
                          x-model="$store.characters.active.body.hairColor"
                          @input="$store.characters.onColorTextInput('hairColor')"
                          placeholder="Ej. Castaño corto, negro..." />

                        <!-- Popover Flotante Cyber HUD del Selector de Color Profesional -->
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
                          class="absolute top-full left-0 sm:-left-12 md:left-0 mt-2 z-50 p-3.5 rounded-2xl flex flex-col gap-2.5 transition-all w-72 bg-[#0b0e14]/98 backdrop-blur-xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.98),0_0_20px_rgba(0,0,0,0.8)]">

                          <!-- Encabezado con muestra actual, título y botón Quitar -->
                          <div class="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                            <div class="flex items-center gap-2">
                              <span class="w-6 h-6 rounded-full border border-white/60 shadow-inner shrink-0" data-protect-circle data-protect-radius :style="\`background-color: \${currentHex};\`"></span>
                              <span class="text-xs font-semibold text-white tracking-wide font-sans" x-text="label"></span>
                            </div>
                            <button type="button" @click="resetColor()"
                              class="text-[11px] font-medium font-sans text-white/70 hover:text-white px-2.5 py-0.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
                              title="Restablecer o quitar color">Quitar</button>
                          </div>

                          <!-- Cuadro 2D: Saturación y Brillo (SV Box) -->
                          <div class="w-full h-28 rounded-lg relative overflow-hidden cursor-crosshair border border-white/20 select-none touch-none"
                            :style="\`background-color: hsl(\${h}, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent);\`"
                            @pointerdown="handleSvPointerDown($event)">
                            <div class="absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.9),0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent"
                              data-protect-circle data-protect-radius
                              :style="\`left: \${s}%; top: \${100 - v}%;\`"></div>
                          </div>

                          <!-- Barra Horizontal: Hue (Tono 0 - 360°) -->
                          <div class="flex flex-col gap-1">
                            <div class="flex items-center justify-between text-[10px] text-white/50 font-mono">
                              <span>Tono</span>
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

                          <!-- Fila de Inputs Multimodo (HEX / RGB / HSL) con Pipeta y selector de formato -->
                          <div class="flex items-center gap-1.5 p-1 rounded-xl bg-[#06080d] border border-white/15">
                            
                            <!-- Modo HEX -->
                            <div x-show="mode === 'hex'" class="flex-1 flex items-center gap-1.5 px-2">
                              <span class="text-[10px] font-mono font-bold text-amber-400 select-none">HEX</span>
                              <input type="text" class="w-full px-1.5 py-0.5 rounded bg-transparent border-none text-xs font-mono font-bold text-white focus:outline-none text-center"
                                maxlength="7"
                                x-model="hexInput"
                                @input="onHexInput($event)"
                                @keydown.enter.prevent="applyColor()"
                                spellcheck="false" />
                            </div>

                            <!-- Modo RGB -->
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

                            <!-- Modo HSL -->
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

                            <!-- Botón Pipeta / Cuentagotas (Color Picker) -->
                            <button type="button" @click="pickWithEyeDropper()"
                              class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-amber-300 transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
                              title="Cuentagotas: Tomar color de la pantalla o ficha">
                              <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
                            </button>

                            <!-- Botón Copiar Código de Color -->
                            <button type="button" @click="copyColor()"
                              class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
                              title="Copiar código actual al portapapeles">
                              <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                            </button>

                            <!-- Botón Conmutador de Formato (↕) -->
                            <button type="button" @click="cycleMode()"
                              class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
                              title="Cambiar formato: HEX / RGB / HSL">
                              <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>

                          <!-- Paleta de Colores Rápidos -->
                          <div class="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-white/10">
                            <template x-for="swatch in swatches" :key="swatch.color">
                              <button type="button" data-protect-circle data-protect-radius class="w-5 h-5 rounded-full border border-black/50 hover:scale-125 transition-transform cursor-pointer shadow-sm"
                                data-protect-circle data-protect-radius
                                :style="\`background-color: \${swatch.color};\`"
                                :title="swatch.title"
                                @click.prevent="setFromHex(swatch.color, true)"></button>
                            </template>
                          </div>

                          <!-- Botón de Confirmación -->
                          <button type="button" @click="applyColor()"
                            class="w-full py-2 px-3 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-500/60 text-amber-300 hover:text-white text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm mt-0.5">
                            <i data-lucide="check" class="w-3.5 h-3.5 stroke-[2.5]"></i>
                            <span>Aplicar Color</span>
                          </button>

                        </div>
                      </div>
                    </div>

                    <!-- Piel -->
                    <div class="space-y-1.5" x-data="cyberColorPicker({ field: 'skinColor', hexField: 'skinColorHex', label: 'Tono de Piel / Pigmento', defaultColor: '#d4a373', placement: 'right' })">
                      <label class="form-label flex items-center gap-1.5 text-parchment-cream">
                        <i data-lucide="palette" class="w-3.5 h-3.5 text-emerald-400"></i> Tono de Piel / Pigmento
                      </label>
                      <div class="flex items-center gap-2 relative">
                        <!-- Botón Selector Cuadrado (Trigger) -->
                        <button type="button" @click="toggle()"
                          class="w-9 h-9 rounded-lg shrink-0 border border-white/20 hover:border-emerald-400/80 transition-all hover:scale-105 active:scale-95 cursor-pointer relative shadow-sm overflow-hidden flex items-center justify-center group focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                          :style="\`background-color: \${currentHex};\`"
                          :title="\`Abrir selector de color: \${currentHex}\`">
                          <div class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow-md"></i>
                          </div>
                        </button>
                        <input type="text" class="form-input flex-1 text-xs"
                          x-model="$store.characters.active.body.skinColor"
                          @input="$store.characters.onColorTextInput('skinColor')"
                          placeholder="Ej. Clara, trigueña, morena..." />

                        <!-- Popover Flotante Cyber HUD del Selector de Color Profesional -->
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
                          class="absolute top-full right-0 mt-2 z-50 p-3.5 rounded-2xl flex flex-col gap-2.5 transition-all w-72 bg-[#0b0e14]/98 backdrop-blur-xl border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.98),0_0_20px_rgba(0,0,0,0.8)]">

                          <!-- Encabezado con muestra actual, título y botón Quitar -->
                          <div class="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                            <div class="flex items-center gap-2">
                              <span class="w-6 h-6 rounded-full border border-white/60 shadow-inner shrink-0" data-protect-circle data-protect-radius :style="\`background-color: \${currentHex};\`"></span>
                              <span class="text-xs font-semibold text-white tracking-wide font-sans" x-text="label"></span>
                            </div>
                            <button type="button" @click="resetColor()"
                              class="text-[11px] font-medium font-sans text-white/70 hover:text-white px-2.5 py-0.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
                              title="Restablecer o quitar color">Quitar</button>
                          </div>

                          <!-- Cuadro 2D: Saturación y Brillo (SV Box) -->
                          <div class="w-full h-28 rounded-lg relative overflow-hidden cursor-crosshair border border-white/20 select-none touch-none"
                            :style="\`background-color: hsl(\${h}, 100%, 50%); background-image: linear-gradient(to bottom, transparent, #000000), linear-gradient(to right, #ffffff, transparent);\`"
                            @pointerdown="handleSvPointerDown($event)">
                            <div class="absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.9),0_0_4px_rgba(0,0,0,0.8)] -translate-x-1/2 -translate-y-1/2 pointer-events-none bg-transparent"
                              data-protect-circle data-protect-radius
                              :style="\`left: \${s}%; top: \${100 - v}%;\`"></div>
                          </div>

                          <!-- Barra Horizontal: Hue (Tono 0 - 360°) -->
                          <div class="flex flex-col gap-1">
                            <div class="flex items-center justify-between text-[10px] text-white/50 font-mono">
                              <span>Tono</span>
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

                          <!-- Fila de Inputs Multimodo (HEX / RGB / HSL) con Pipeta y selector de formato -->
                          <div class="flex items-center gap-1.5 p-1 rounded-xl bg-[#06080d] border border-white/15">
                            
                            <!-- Modo HEX -->
                            <div x-show="mode === 'hex'" class="flex-1 flex items-center gap-1.5 px-2">
                              <span class="text-[10px] font-mono font-bold text-amber-400 select-none">HEX</span>
                              <input type="text" class="w-full px-1.5 py-0.5 rounded bg-transparent border-none text-xs font-mono font-bold text-white focus:outline-none text-center"
                                maxlength="7"
                                x-model="hexInput"
                                @input="onHexInput($event)"
                                @keydown.enter.prevent="applyColor()"
                                spellcheck="false" />
                            </div>

                            <!-- Modo RGB -->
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

                            <!-- Modo HSL -->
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

                            <!-- Botón Pipeta / Cuentagotas (Color Picker) -->
                            <button type="button" @click="pickWithEyeDropper()"
                              class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-amber-300 transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
                              title="Cuentagotas: Tomar color de la pantalla o ficha">
                              <i data-lucide="pipette" class="w-3.5 h-3.5"></i>
                            </button>

                            <!-- Botón Copiar Código de Color -->
                            <button type="button" @click="copyColor()"
                              class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
                              title="Copiar código actual al portapapeles">
                              <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                            </button>

                            <!-- Botón Conmutador de Formato (↕) -->
                            <button type="button" @click="cycleMode()"
                              class="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shrink-0 border border-white/10"
                              title="Cambiar formato: HEX / RGB / HSL">
                              <i data-lucide="chevrons-up-down" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>

                          <!-- Paleta de Colores Rápidos -->
                          <div class="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-white/10">
                            <template x-for="swatch in swatches" :key="swatch.color">
                              <button type="button" data-protect-circle data-protect-radius class="w-5 h-5 rounded-full border border-black/50 hover:scale-125 transition-transform cursor-pointer shadow-sm"
                                data-protect-circle data-protect-radius
                                :style="\`background-color: \${swatch.color};\`"
                                :title="swatch.title"
                                @click.prevent="setFromHex(swatch.color, true)"></button>
                            </template>
                          </div>

                          <!-- Botón de Confirmación -->
                          <button type="button" @click="applyColor()"
                            class="w-full py-2 px-3 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-500/60 text-amber-300 hover:text-white text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm mt-0.5">
                            <i data-lucide="check" class="w-3.5 h-3.5 stroke-[2.5]"></i>
                            <span>Aplicar Color</span>
                          </button>

                        </div>
                      </div>
                    </div>
                  </div>
            </section>

            <!-- ──── TARJETA 2: PORTE, ROSTRO Y EXPRESIÓN SENSORIAL ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="footprints" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Porte, rostro y expresión sensorial
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Cómo se mueve, qué gesto lleva al entrar, cómo suena su voz y qué aroma deja.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['postureBodyLanguage','facialExpression','voice','scentAroma']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['postureBodyLanguage','facialExpression','voice','scentAroma']) + ' / 4'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="footprints" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Postura y lenguaje corporal
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="p in posturePresets" :key="p">
                      <button type="button"
                        @click="toggleToken('postureBodyLanguage', p)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('postureBodyLanguage', p)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="p"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="2"
                    x-model="$store.characters.active.body.postureBodyLanguage"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Cómo camina, se sienta o gesticula al hablar..."></textarea>
                </div>

                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="smile" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Expresión facial habitual
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="expr in expressionPresets" :key="expr">
                      <button type="button"
                        @click="toggleToken('facialExpression', expr)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('facialExpression', expr)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="expr"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="2"
                    x-model="$store.characters.active.body.facialExpression"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Mirada seria, sonrisa contenida, gesto relajado..."></textarea>
                </div>

                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="mic" class="w-3.5 h-3.5 text-sky-300"></i> Voz y registro vocal (in-universe)
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="v in voicePresets" :key="v">
                      <button type="button"
                        @click="toggleToken('voice', v)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('voice', v)
                          ? 'background: rgba(56,189,248,0.18); border-color: rgba(56,189,248,0.55); color: #7dd3fc;'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="v"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="2" x-model="$store.characters.active.body.voice"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Tono de voz, ritmo al hablar o acento..."></textarea>
                </div>

                <div class="space-y-1.5 flex flex-col justify-end">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="wind" class="w-3.5 h-3.5 text-teal-300"></i> Olor / Aroma característico
                  </label>
                  <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.body.scentAroma"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Perfume, lluvia, tabaco, madera, ozono o ninguno notable..."></textarea>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 3: FENOTIPO, SALUD CRÓNICA Y AURA ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="heart-pulse" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Fenotipo de especie, salud crónica y aura
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Biología particular, límites o lesiones físicas y la impresión que impone su presencia.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['speciesPhenotype','physicalCondition','presenceAura']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['speciesPhenotype','physicalCondition','presenceAura']) + ' / 3'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2 border-cyan-400/50">
                  <label class="form-label flex items-center gap-1.5 text-accent-cyan">
                    <i data-lucide="dna" class="w-3.5 h-3.5"></i> Rasgos fisiológicos / Fenotipo
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.body.speciesPhenotype"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Rasgos propios de su especie o particularidades físicas..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-500/50">
                  <label class="form-label flex items-center gap-1.5 text-rose-400">
                    <i data-lucide="shield-alert" class="w-3.5 h-3.5"></i> Condición física y salud crónica
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.body.physicalCondition"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Estado físico general, lesiones antiguas o dolencias..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-amber-400/50">
                  <label class="form-label flex items-center gap-1.5 text-amber-300">
                    <i data-lucide="flame" class="w-3.5 h-3.5"></i> Presencia e impacto visual (Aura)
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.body.presenceAura"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Primera impresión que provoca al entrar a una habitación..."></textarea>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 4: INDUMENTARIA, MODIFICACIONES Y DESCRIPCIÓN ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="shirt" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Indumentaria, modificaciones y descripción
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Marcas distintivas, accesorios cotidianos, vestimenta y retrato narrativo completo.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['bodyModifications','notableAccessories','clothingStyle','physicalDescription']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['bodyModifications','notableAccessories','clothingStyle','physicalDescription']) + ' / 4'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="scissors" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Modificaciones corporales y marcas
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="m in modPresets" :key="m">
                      <button type="button"
                        @click="toggleToken('bodyModifications', m)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('bodyModifications', m)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="m"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="2"
                    x-model="$store.characters.active.body.bodyModifications"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Cicatrices, tatuajes, piercings o prótesis..."></textarea>
                </div>

                <div class="space-y-1.5 flex flex-col justify-end">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="glasses" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Accesorios cotidianos / Estéticos
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.body.notableAccessories"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Lentes, reloj, anillos, colgantes o detalles frecuentes..."></textarea>
                </div>

                <div class="sm:col-span-2 space-y-2">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <label class="form-label !mb-0 flex items-center gap-1.5">
                      <i data-lucide="shirt" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Estilo de vestir / Indumentaria habitual
                    </label>
                    <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                      <template x-for="cl in clothingPresets" :key="cl">
                        <button type="button"
                          @click="toggleToken('clothingStyle', cl)"
                          class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                          :style="hasToken('clothingStyle', cl)
                            ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                            : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                          x-text="cl"></button>
                      </template>
                    </div>
                  </div>
                  <textarea class="form-textarea text-xs" rows="2"
                    x-model="$store.characters.active.body.clothingStyle"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Prendas habituales, colores que prefiere y nivel de formalidad..."></textarea>
                </div>

                <div class="sm:col-span-2 pl-3.5 border-l-2 space-y-1.5" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent);">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="file-text" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Descripción física narrativa
                  </label>
                  <textarea class="form-textarea text-xs min-h-[90px]"
                    x-model="$store.characters.active.body.physicalDescription"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Descripción general del aspecto físico del personaje..."></textarea>
                </div>
              </div>
            </section>

          </div>
`;
}
