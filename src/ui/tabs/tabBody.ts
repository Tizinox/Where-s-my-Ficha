/**
 * @file src/ui/tabs/tabBody.ts
 * Pestaña Cuerpo y Fisiología — Estilo B con personalidad: cabeceras con acento,
 * vista previa viva de paleta cromática (ojos/cabello/piel), chips rápidos de porte/complexión/estilo
 * y semántica visual para fenotipo, salud crónica y aura.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';
import { renderCyberColorPopover } from '@ui/views/settings/cyberColorPopover';

function getBodyPresets() {
  return {
    buildPresets: [
      t('tabsCore.body.buildPresets.slim'),
      t('tabsCore.body.buildPresets.athletic'),
      t('tabsCore.body.buildPresets.wiry'),
      t('tabsCore.body.buildPresets.sturdy'),
      t('tabsCore.body.buildPresets.petite'),
      t('tabsCore.body.buildPresets.heavyset'),
    ],
    posturePresets: [
      t('tabsCore.body.posturePresets.upright'),
      t('tabsCore.body.posturePresets.relaxed'),
      t('tabsCore.body.posturePresets.tense'),
      t('tabsCore.body.posturePresets.elegant'),
      t('tabsCore.body.posturePresets.slouched'),
      t('tabsCore.body.posturePresets.stealthy'),
    ],
    expressionPresets: [
      t('tabsCore.body.expressionPresets.serious'),
      t('tabsCore.body.expressionPresets.slightSmile'),
      t('tabsCore.body.expressionPresets.stoic'),
      t('tabsCore.body.expressionPresets.tired'),
      t('tabsCore.body.expressionPresets.defiant'),
      t('tabsCore.body.expressionPresets.kind'),
    ],
    voicePresets: [
      t('tabsCore.body.voicePresets.deep'),
      t('tabsCore.body.voicePresets.soft'),
      t('tabsCore.body.voicePresets.raspy'),
      t('tabsCore.body.voicePresets.measured'),
      t('tabsCore.body.voicePresets.fast'),
      t('tabsCore.body.voicePresets.monotone'),
    ],
    modPresets: [
      t('tabsCore.body.modPresets.scars'),
      t('tabsCore.body.modPresets.tattoos'),
      t('tabsCore.body.modPresets.piercings'),
      t('tabsCore.body.modPresets.prosthetics'),
      t('tabsCore.body.modPresets.ritualMarks'),
      t('tabsCore.body.modPresets.none'),
    ],
    clothingPresets: [
      t('tabsCore.body.clothingPresets.practical'),
      t('tabsCore.body.clothingPresets.formal'),
      t('tabsCore.body.clothingPresets.worn'),
      t('tabsCore.body.clothingPresets.minimalist'),
      t('tabsCore.body.clothingPresets.ostentatious'),
      t('tabsCore.body.clothingPresets.urban'),
      t('tabsCore.body.clothingPresets.traditional'),
    ],
  };
}

export function renderTabBody(): string {
  const presets = getBodyPresets();
  const colorPopoverHtml = renderCyberColorPopover({
    resetLabel: t('tabsCore.body.colorReset'),
    resetTitle: escapeHtmlAttr(t('tabsCore.body.colorResetTitle')),
    applyLabel: t('tabsCore.body.colorApply'),
  });

  return `<!-- =========================================================
           PESTAÑA 2: CUERPO Y FISIOLOGÍA (ESTILO B CON PERSONALIDAD)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'body'" class="space-y-5" data-tab-section="body"
            x-data="{
              buildPresets: ${escapeHtmlAttr(JSON.stringify(presets.buildPresets))},
              posturePresets: ${escapeHtmlAttr(JSON.stringify(presets.posturePresets))},
              expressionPresets: ${escapeHtmlAttr(JSON.stringify(presets.expressionPresets))},
              voicePresets: ${escapeHtmlAttr(JSON.stringify(presets.voicePresets))},
              modPresets: ${escapeHtmlAttr(JSON.stringify(presets.modPresets))},
              clothingPresets: ${escapeHtmlAttr(JSON.stringify(presets.clothingPresets))},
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
                      ${t('tabsCore.body.biometricsTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.body.biometricsSubtitle')}
                    </p>
                  </div>
                </div>

                <div class="flex items-center gap-2 shrink-0 flex-wrap">
                  <!-- Vista previa viva de los 3 tonos corporales -->
                  <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/10 bg-white/[0.03]"
                    title="${escapeHtmlAttr(t('tabsCore.body.palettePreviewTitle'))}">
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
                      x-text="($store.characters.active?.body?.unitSystem || 'metric') === 'metric' ? $store.i18n.t('tabsCore.body.unitMetric') : $store.i18n.t('tabsCore.body.unitImperial')"></span>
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
                          ${t('tabsCore.body.height')}
                        </span>
                        <span class="text-[9px] font-mono text-ink-slate uppercase shrink-0"
                          x-text="($store.characters.active?.body?.unitSystem || 'metric') === 'metric' ? $store.i18n.t('tabsCore.body.heightUnitMetric') : $store.i18n.t('tabsCore.body.heightUnitImperial')"></span>
                      </label>
                      <input type="text" class="form-input text-xs mt-auto" x-model="$store.characters.active.body.height"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="${escapeHtmlAttr(t('tabsCore.body.heightPlaceholder'))}" />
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
                          ${t('tabsCore.body.weight')}
                        </span>
                        <span class="text-[9px] font-mono text-ink-slate uppercase shrink-0"
                          x-text="($store.characters.active?.body?.unitSystem || 'metric') === 'metric' ? $store.i18n.t('tabsCore.body.weightUnitMetric') : $store.i18n.t('tabsCore.body.weightUnitImperial')"></span>
                      </label>
                      <input type="text" class="form-input text-xs mt-auto" x-model="$store.characters.active.body.weight"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="${escapeHtmlAttr(t('tabsCore.body.weightPlaceholder'))}" />
                    </div>

                    <div class="flex flex-col justify-end">
                      <label class="form-label !flex items-center justify-between gap-1.5 min-h-[1.5rem]">
                        <span class="flex items-center gap-1.5 text-accent-cyan font-bold">
                          <svg class="w-3.5 h-3.5 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>
                          </svg>
                          ${t('tabsCore.body.build')}
                        </span>
                      </label>
                      <input type="text" class="form-input text-xs mt-auto" x-model="$store.characters.active.body.build"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="${escapeHtmlAttr(t('tabsCore.body.buildPlaceholder'))}" />
                    </div>
                  </div>

                  <!-- Chips rápidos de complexión -->
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap -mt-2">
                    <span class="text-[10px] font-mono opacity-55 mr-1" style="color: var(--wiki-text-muted);">${t('tabsCore.body.quickBuildLabel')}</span>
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
                    <div class="space-y-1.5" x-data="cyberColorPicker({ field: 'eyeColor', hexField: 'eyeColorHex', label: ${escapeHtmlAttr(JSON.stringify(t('tabsCore.body.eyeColor')))}, defaultColor: '#3b82f6', placement: 'left' })">
                      <label class="form-label flex items-center gap-1.5 text-parchment-cream">
                        <i data-lucide="eye" class="w-3.5 h-3.5 text-accent-cyan"></i> ${t('tabsCore.body.eyeColor')}
                      </label>
                      <div class="flex items-center gap-2 relative">
                        <button type="button" @click.stop="toggle($event)"
                          class="w-9 h-9 shrink-0 border border-white/25 hover:border-white transition-all cursor-pointer relative overflow-hidden flex items-center justify-center group focus:outline-none"
                          :style="\`background-color: \${currentHex}; border-radius: var(--wiki-radius-sm, 2px);\`"
                          :title="$store.i18n.t('tabsCore.body.openColorPicker', { hex: currentHex })">
                          <div class="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow-md"></i>
                          </div>
                        </button>
                        <input type="text" class="form-input flex-1 text-xs"
                          x-model="$store.characters.active.body.eyeColor"
                          @input="$store.characters.onColorTextInput('eyeColor')"
                          placeholder="${escapeHtmlAttr(t('tabsCore.body.eyeColorPlaceholder'))}" />
                        ${colorPopoverHtml}
                      </div>
                    </div>

                    <!-- Cabello -->
                    <div class="space-y-1.5" x-data="cyberColorPicker({ field: 'hairColor', hexField: 'hairColorHex', label: ${escapeHtmlAttr(JSON.stringify(t('tabsCore.body.hairColor')))}, defaultColor: '#1a1a1a', placement: 'center' })">
                      <label class="form-label flex items-center gap-1.5 text-parchment-cream">
                        <i data-lucide="scissors" class="w-3.5 h-3.5 text-accent-gold"></i> ${t('tabsCore.body.hairColor')}
                      </label>
                      <div class="flex items-center gap-2 relative">
                        <button type="button" @click.stop="toggle($event)"
                          class="w-9 h-9 shrink-0 border border-white/25 hover:border-white transition-all cursor-pointer relative overflow-hidden flex items-center justify-center group focus:outline-none"
                          :style="\`background-color: \${currentHex}; border-radius: var(--wiki-radius-sm, 2px);\`"
                          :title="$store.i18n.t('tabsCore.body.openColorPicker', { hex: currentHex })">
                          <div class="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow-md"></i>
                          </div>
                        </button>
                        <input type="text" class="form-input flex-1 text-xs"
                          x-model="$store.characters.active.body.hairColor"
                          @input="$store.characters.onColorTextInput('hairColor')"
                          placeholder="${escapeHtmlAttr(t('tabsCore.body.hairColorPlaceholder'))}" />
                        ${colorPopoverHtml}
                      </div>
                    </div>

                    <!-- Piel -->
                    <div class="space-y-1.5" x-data="cyberColorPicker({ field: 'skinColor', hexField: 'skinColorHex', label: ${escapeHtmlAttr(JSON.stringify(t('tabsCore.body.skinColor')))}, defaultColor: '#d4a373', placement: 'right' })">
                      <label class="form-label flex items-center gap-1.5 text-parchment-cream">
                        <i data-lucide="palette" class="w-3.5 h-3.5 text-emerald-400"></i> ${t('tabsCore.body.skinColor')}
                      </label>
                      <div class="flex items-center gap-2 relative">
                        <button type="button" @click.stop="toggle($event)"
                          class="w-9 h-9 shrink-0 border border-white/25 hover:border-white transition-all cursor-pointer relative overflow-hidden flex items-center justify-center group focus:outline-none"
                          :style="\`background-color: \${currentHex}; border-radius: var(--wiki-radius-sm, 2px);\`"
                          :title="$store.i18n.t('tabsCore.body.openColorPicker', { hex: currentHex })">
                          <div class="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <i data-lucide="pipette" class="w-3.5 h-3.5 text-white drop-shadow-md"></i>
                          </div>
                        </button>
                        <input type="text" class="form-input flex-1 text-xs"
                          x-model="$store.characters.active.body.skinColor"
                          @input="$store.characters.onColorTextInput('skinColor')"
                          placeholder="${escapeHtmlAttr(t('tabsCore.body.skinColorPlaceholder'))}" />
                        ${colorPopoverHtml}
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
                      ${t('tabsCore.body.presenceTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.body.presenceSubtitle')}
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
                    <i data-lucide="footprints" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.body.posture')}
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
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.posturePlaceholder'))}"></textarea>
                </div>

                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="smile" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.body.facialExpression')}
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
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.facialExpressionPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="mic" class="w-3.5 h-3.5 text-sky-300"></i> ${t('tabsCore.body.voice')}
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
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.voicePlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 flex flex-col justify-end">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="wind" class="w-3.5 h-3.5 text-teal-300"></i> ${t('tabsCore.body.scent')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.body.scentAroma"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.scentPlaceholder'))}"></textarea>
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
                      ${t('tabsCore.body.phenotypeTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.body.phenotypeSubtitle')}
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
                    <i data-lucide="dna" class="w-3.5 h-3.5"></i> ${t('tabsCore.body.speciesPhenotype')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.body.speciesPhenotype"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.speciesPhenotypePlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-500/50">
                  <label class="form-label flex items-center gap-1.5 text-rose-400">
                    <i data-lucide="shield-alert" class="w-3.5 h-3.5"></i> ${t('tabsCore.body.physicalCondition')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.body.physicalCondition"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.physicalConditionPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-amber-400/50">
                  <label class="form-label flex items-center gap-1.5 text-amber-300">
                    <i data-lucide="flame" class="w-3.5 h-3.5"></i> ${t('tabsCore.body.presenceAura')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.body.presenceAura"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.presenceAuraPlaceholder'))}"></textarea>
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
                      ${t('tabsCore.body.attireTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.body.attireSubtitle')}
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
                    <i data-lucide="scissors" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.body.bodyModifications')}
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
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.bodyModificationsPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 flex flex-col justify-end">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="glasses" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.body.accessories')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.body.notableAccessories"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.accessoriesPlaceholder'))}"></textarea>
                </div>

                <div class="sm:col-span-2 space-y-2">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <label class="form-label !mb-0 flex items-center gap-1.5">
                      <i data-lucide="shirt" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.body.clothingStyle')}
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
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.clothingStylePlaceholder'))}"></textarea>
                </div>

                <div class="sm:col-span-2 pl-3.5 border-l-2 space-y-1.5" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent);">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="file-text" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.body.physicalDescription')}
                  </label>
                  <textarea class="form-textarea text-xs min-h-[90px]"
                    x-model="$store.characters.active.body.physicalDescription"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.body.physicalDescriptionPlaceholder'))}"></textarea>
                </div>
              </div>
            </section>

          </div>
`;
}
