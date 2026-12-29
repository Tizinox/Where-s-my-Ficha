/**
 * @file src/ui/tabs/tabBody.ts
 * Pestaña Cuerpo y Fisiología — Estilo B con personalidad: cabeceras con acento,
 * vista previa viva de paleta cromática (ojos/cabello/piel), chips rápidos de porte/complexión/estilo
 * y semántica visual para fenotipo, salud crónica y aura.
 */

import { renderCyberColorPopover } from '@ui/views/settings/cyberColorPopover';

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
                        <button type="button" @click.stop="toggle($event)"
                          class="w-9 h-9 shrink-0 border border-white/25 hover:border-white transition-all cursor-pointer relative overflow-hidden flex items-center justify-center group focus:outline-none"
                          :style="\`background-color: \${currentHex}; border-radius: var(--wiki-radius-sm, 2px);\`"
                          :title="\`Abrir selector de color: \${currentHex}\`">
                          <div class="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow-md"></i>
                          </div>
                        </button>
                        <input type="text" class="form-input flex-1 text-xs"
                          x-model="$store.characters.active.body.eyeColor"
                          @input="$store.characters.onColorTextInput('eyeColor')"
                          placeholder="Ej. Marrones, verdes..." />
                        ${renderCyberColorPopover({ resetLabel: 'Quitar', resetTitle: 'Restablecer o quitar color' })}
                      </div>
                    </div>

                    <!-- Cabello -->
                    <div class="space-y-1.5" x-data="cyberColorPicker({ field: 'hairColor', hexField: 'hairColorHex', label: 'Color / Tipo de Cabello', defaultColor: '#1a1a1a', placement: 'center' })">
                      <label class="form-label flex items-center gap-1.5 text-parchment-cream">
                        <i data-lucide="scissors" class="w-3.5 h-3.5 text-accent-gold"></i> Color / Tipo de Cabello
                      </label>
                      <div class="flex items-center gap-2 relative">
                        <button type="button" @click.stop="toggle($event)"
                          class="w-9 h-9 shrink-0 border border-white/25 hover:border-white transition-all cursor-pointer relative overflow-hidden flex items-center justify-center group focus:outline-none"
                          :style="\`background-color: \${currentHex}; border-radius: var(--wiki-radius-sm, 2px);\`"
                          :title="\`Abrir selector de color: \${currentHex}\`">
                          <div class="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow-md"></i>
                          </div>
                        </button>
                        <input type="text" class="form-input flex-1 text-xs"
                          x-model="$store.characters.active.body.hairColor"
                          @input="$store.characters.onColorTextInput('hairColor')"
                          placeholder="Ej. Castaño corto, negro..." />
                        ${renderCyberColorPopover({ resetLabel: 'Quitar', resetTitle: 'Restablecer o quitar color' })}
                      </div>
                    </div>

                    <!-- Piel -->
                    <div class="space-y-1.5" x-data="cyberColorPicker({ field: 'skinColor', hexField: 'skinColorHex', label: 'Tono de Piel / Pigmento', defaultColor: '#d4a373', placement: 'right' })">
                      <label class="form-label flex items-center gap-1.5 text-parchment-cream">
                        <i data-lucide="palette" class="w-3.5 h-3.5 text-emerald-400"></i> Tono de Piel / Pigmento
                      </label>
                      <div class="flex items-center gap-2 relative">
                        <button type="button" @click.stop="toggle($event)"
                          class="w-9 h-9 shrink-0 border border-white/25 hover:border-white transition-all cursor-pointer relative overflow-hidden flex items-center justify-center group focus:outline-none"
                          :style="\`background-color: \${currentHex}; border-radius: var(--wiki-radius-sm, 2px);\`"
                          :title="\`Abrir selector de color: \${currentHex}\`">
                          <div class="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow-md"></i>
                          </div>
                        </button>
                        <input type="text" class="form-input flex-1 text-xs"
                          x-model="$store.characters.active.body.skinColor"
                          @input="$store.characters.onColorTextInput('skinColor')"
                          placeholder="Ej. Clara, trigueña, morena..." />
                        ${renderCyberColorPopover({ resetLabel: 'Quitar', resetTitle: 'Restablecer o quitar color' })}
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
