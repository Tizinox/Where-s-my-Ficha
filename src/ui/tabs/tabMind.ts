/**
 * @file src/ui/tabs/tabMind.ts
 * Pestaña Mente y Psicología — Estilo B con personalidad: cabeceras con acento,
 * indicador vivo de sanidad con píldoras clicables, chips de temperamento/defensas/manías,
 * y filtros rápidos por categoría en Ejes de Personalidad.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

function getMindPresets() {
  return {
    temperamentPresets: [
      t('tabsCore.mind.temperamentPresets.serene'),
      t('tabsCore.mind.temperamentPresets.analytical'),
      t('tabsCore.mind.temperamentPresets.impulsive'),
      t('tabsCore.mind.temperamentPresets.empathetic'),
      t('tabsCore.mind.temperamentPresets.cynical'),
      t('tabsCore.mind.temperamentPresets.obsessive'),
      t('tabsCore.mind.temperamentPresets.melancholic'),
      t('tabsCore.mind.temperamentPresets.resilient'),
    ],
    defensePresets: [
      t('tabsCore.mind.defensePresets.sarcasm'),
      t('tabsCore.mind.defensePresets.avoidance'),
      t('tabsCore.mind.defensePresets.hypercontrol'),
      t('tabsCore.mind.defensePresets.isolation'),
      t('tabsCore.mind.defensePresets.intellectualization'),
      t('tabsCore.mind.defensePresets.denial'),
      t('tabsCore.mind.defensePresets.projection'),
    ],
    habitPresets: [
      t('tabsCore.mind.habitPresets.fingerTapping'),
      t('tabsCore.mind.habitPresets.checkSurroundings'),
      t('tabsCore.mind.habitPresets.lipBiting'),
      t('tabsCore.mind.habitPresets.orderRitual'),
      t('tabsCore.mind.habitPresets.avoidEyeContact'),
    ],
    sanityPresets: [
      { label: t('tabsCore.mind.sanityPresets.stable.label'), short: t('tabsCore.mind.sanityPresets.stable.short'), hex: '#10b981', dotClass: 'sanity-dot-emerald' },
      { label: t('tabsCore.mind.sanityPresets.lucid.label'), short: t('tabsCore.mind.sanityPresets.lucid.short'), hex: '#38bdf8', dotClass: 'sanity-dot-cyan' },
      { label: t('tabsCore.mind.sanityPresets.stressed.label'), short: t('tabsCore.mind.sanityPresets.stressed.short'), hex: '#f59e0b', dotClass: 'sanity-dot-amber' },
      { label: t('tabsCore.mind.sanityPresets.unstable.label'), short: t('tabsCore.mind.sanityPresets.unstable.short'), hex: '#f97316', dotClass: 'sanity-dot-orange' },
      { label: t('tabsCore.mind.sanityPresets.fragmented.label'), short: t('tabsCore.mind.sanityPresets.fragmented.short'), hex: '#f43f5e', dotClass: 'sanity-dot-rose' },
      { label: t('tabsCore.mind.sanityPresets.collapse.label'), short: t('tabsCore.mind.sanityPresets.collapse.short'), hex: '#a855f7', dotClass: 'sanity-dot-purple' },
      { label: t('tabsCore.mind.sanityPresets.psychosis.label'), short: t('tabsCore.mind.sanityPresets.psychosis.short'), hex: '#ef4444', dotClass: 'sanity-dot-red' },
    ],
  };
}

export function renderTabMind(): string {
  const presets = getMindPresets();

  return `<!-- =========================================================
           PESTAÑA 3: MENTE Y PSICOLOGÍA (ESTILO B CON PERSONALIDAD)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'mind'" class="space-y-5" data-tab-section="mind" x-data="{
              categoryFilter: 'all',
              showAddAxisModal: false,
              newAxisLeft: '',
              newAxisRight: '',
              newAxisValue: 50,
              newAxisCategory: '',
              temperamentPresets: ${escapeHtmlAttr(JSON.stringify(presets.temperamentPresets))},
              defensePresets: ${escapeHtmlAttr(JSON.stringify(presets.defensePresets))},
              habitPresets: ${escapeHtmlAttr(JSON.stringify(presets.habitPresets))},
              sanityPresets: ${escapeHtmlAttr(JSON.stringify(presets.sanityPresets))},
              categoryKeyMap: {
                emocional: 'emotional',
                emotional: 'emotional',
                intelectual: 'intellectual',
                intellectual: 'intellectual',
                conductual: 'behavioral',
                behavioral: 'behavioral',
                comportamental: 'behavioral',
                moral: 'moral',
                social: 'social'
              },
              canonicalCategoryMap: {
                emotional: 'Emocional',
                intellectual: 'Intelectual',
                behavioral: 'Conductual',
                moral: 'Moral',
                social: 'Social'
              },
              normalizeCategory(cat) {
                const raw = String(cat || '').trim();
                if (!raw) return 'Emocional';
                const key = this.categoryKeyMap[raw.toLowerCase()];
                if (key && this.canonicalCategoryMap[key]) return this.canonicalCategoryMap[key];
                return raw.charAt(0).toUpperCase() + raw.slice(1);
              },
              getCategoryLabel(cat) {
                const raw = String(cat || 'Emocional').trim();
                const key = this.categoryKeyMap[raw.toLowerCase()];
                if (key) return $store.i18n.t('tabsCore.mind.axisCategories.' + key);
                return raw;
              },
              countFilled(keys) {
                const m = $store.characters.active?.mind || {};
                return keys.filter(k => typeof m[k] === 'string' && m[k].trim().length > 0).length;
              },
              hasToken(fieldKey, token) {
                const raw = String($store.characters.active?.mind?.[fieldKey] || '');
                const parts = raw.split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
                return parts.includes(token.toLowerCase());
              },
              toggleToken(fieldKey, token) {
                const m = $store.characters.active?.mind;
                if (!m) return;
                const parts = String(m[fieldKey] || '').split(',').map(p => p.trim()).filter(Boolean);
                const idx = parts.findIndex(p => p.toLowerCase() === token.toLowerCase());
                if (idx >= 0) parts.splice(idx, 1);
                else parts.push(token);
                m[fieldKey] = parts.join(', ');
                $store.characters.scheduleAutoSave();
              },
              getSanityColor(status) {
                const s = String(status || '').toLowerCase();
                if (!s) return '#94a3b8';
                if (s.includes('estable') || s.includes('estável') || s.includes('estavel') || s.includes('stable') || s.includes('equilibrad') || s.includes('balanced')) return '#10b981';
                if (s.includes('lúcid') || s.includes('lucid') || s.includes('hiperalerta') || s.includes('hyperalert')) return '#38bdf8';
                if (s.includes('estrés') || s.includes('estres') || s.includes('stress') || s.includes('fatig')) return '#f59e0b';
                if (s.includes('inestable') || s.includes('instável') || s.includes('instavel') || s.includes('unstable') || s.includes('ansios') || s.includes('anxious')) return '#f97316';
                if (s.includes('fragment') || s.includes('trauma')) return '#f43f5e';
                if (s.includes('ruptura') || s.includes('psicosis') || s.includes('psicose') || s.includes('psychosis') || s.includes('breakdown')) return '#ef4444';
                if (s.includes('colapso') || s.includes('collapse') || s.includes('borde') || s.includes('beira') || s.includes('edge')) return '#a855f7';
                return '#C8AA6E';
              },
              getAvailableCategories() {
                const axes = $store.characters.active?.mind?.axes || [];
                const map = new Map();
                const defaults = ['Emocional', 'Intelectual', 'Conductual', 'Moral', 'Social'];
                defaults.forEach(d => map.set(d.toLowerCase(), d));

                axes.forEach(a => {
                  const raw = (a.category || '').trim();
                  if (raw) {
                    const norm = this.normalizeCategory(raw);
                    const lower = norm.toLowerCase();
                    if (!map.has(lower)) {
                      map.set(lower, norm);
                    }
                  }
                });
                return Array.from(map.values());
              },
              getFilteredAxes() {
                const axes = $store.characters.active?.mind?.axes || [];
                if (this.categoryFilter === 'all') return axes;
                const target = this.normalizeCategory(this.categoryFilter).toLowerCase();
                return axes.filter(a => this.normalizeCategory(a.category || 'General').toLowerCase() === target);
              },
              getCategoryColor(cat) {
                const c = this.normalizeCategory(cat).toLowerCase();
                if (c.includes('emocional')) return '#fb7185';
                if (c.includes('social')) return '#38bdf8';
                if (c.includes('intelectual')) return '#fbbf24';
                if (c.includes('conductual')) return '#34d399';
                if (c.includes('moral')) return '#c084fc';
                return '#38bdf8';
              },
              getCategoryBadgeClass(cat) {
                const c = this.normalizeCategory(cat).toLowerCase();
                if (c.includes('emocional')) return 'border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20';
                if (c.includes('social')) return 'border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan hover:bg-accent-cyan/20';
                if (c.includes('intelectual')) return 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20';
                if (c.includes('conductual')) return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20';
                if (c.includes('moral')) return 'border-purple-500/40 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20';
                return 'border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan hover:bg-accent-cyan/20';
              },
              confirmAddAxis() {
                if (!this.newAxisLeft?.trim() || !this.newAxisRight?.trim()) {
                  $store.app.toast($store.i18n.t('tabsCore.mind.axisToastMissingPoles'), 'warning');
                  return;
                }
                const cat = this.normalizeCategory(this.newAxisCategory);
                $store.characters.addPersonalityAxis(
                  this.newAxisLeft.trim(),
                  this.newAxisRight.trim(),
                  this.newAxisValue,
                  cat
                );
                this.newAxisLeft = '';
                this.newAxisRight = '';
                this.newAxisValue = 50;
                this.newAxisCategory = '';
                this.showAddAxisModal = false;
              }
            }">

            <!-- ──── TARJETA 1: PERFIL PSICOLÓGICO Y ARQUETIPO ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="brain" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      ${t('tabsCore.mind.profileTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.mind.profileSubtitle')}
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['personalitySummary','virtues','flaws']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['personalitySummary','virtues','flaws']) + ' / 3'"></span>
                </span>
              </header>

              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="smile" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.mind.personalitySummary')}
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="trait in temperamentPresets" :key="trait">
                      <button type="button"
                        @click="toggleToken('personalitySummary', trait)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('personalitySummary', trait)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="trait"></button>
                    </template>
                  </div>
                </div>
                <textarea class="form-textarea text-xs min-h-[85px]"
                  x-model="$store.characters.active.mind.personalitySummary"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('tabsCore.mind.personalitySummaryPlaceholder'))}"></textarea>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2 border-emerald-400/50">
                  <label class="form-label flex items-center gap-1.5 text-emerald-400">
                    <i data-lucide="check-circle" class="w-3.5 h-3.5"></i> ${t('tabsCore.mind.virtues')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.mind.virtues"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.mind.virtuesPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-500/50">
                  <label class="form-label flex items-center gap-1.5 text-rose-400">
                    <i data-lucide="alert-circle" class="w-3.5 h-3.5"></i> ${t('tabsCore.mind.flaws')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.mind.flaws"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.mind.flawsPlaceholder'))}"></textarea>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 2: ESTABILIDAD EMOCIONAL, SANIDAD Y VULNERABILIDADES ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="shield-alert" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      ${t('tabsCore.mind.stabilityTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.mind.stabilitySubtitle')}
                    </p>
                  </div>
                </div>
                <!-- Píldora viva de estado de sanidad -->
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full border shrink-0 max-w-[220px]"
                  :style="\`background: color-mix(in srgb, \${getSanityColor($store.characters.active?.mind?.sanityStatus)} 14%, transparent); border-color: color-mix(in srgb, \${getSanityColor($store.characters.active?.mind?.sanityStatus)} 42%, transparent); color: \${getSanityColor($store.characters.active?.mind?.sanityStatus)};\`">
                  <span class="w-2 h-2 rounded-full shrink-0"
                    :style="\`background: \${getSanityColor($store.characters.active?.mind?.sanityStatus)}; box-shadow: 0 0 7px \${getSanityColor($store.characters.active?.mind?.sanityStatus)};\`"></span>
                  <span class="truncate" x-text="$store.characters.active?.mind?.sanityStatus?.trim() || $store.i18n.t('tabsCore.mind.unassessed')"></span>
                </span>
              </header>

              <!-- Selector visual rápido de 7 estados de sanidad + notas clínicas -->
              <div class="space-y-3">
                <div data-quick-chips="true" class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-[10px] font-mono opacity-60 mr-0.5" style="color: var(--wiki-text-muted);">${t('tabsCore.mind.quickStatusLabel')}</span>
                  <template x-for="preset in sanityPresets" :key="preset.label">
                    <button type="button"
                      @click="$store.characters.active.mind.sanityStatus = preset.label; $store.characters.scheduleAutoSave()"
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer"
                      :style="$store.characters.active?.mind?.sanityStatus === preset.label
                        ? \`background: color-mix(in srgb, \${preset.hex} 20%, transparent); border-color: \${preset.hex}; color: \${preset.hex};\`
                        : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'">
                      <span class="w-1.5 h-1.5 rounded-full shrink-0" :style="\`background: \${preset.hex};\`"></span>
                      <span x-text="preset.short"></span>
                    </button>
                  </template>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div class="space-y-1.5">
                    <label class="form-label flex items-center gap-1.5">
                      <i data-lucide="activity" class="w-3.5 h-3.5" :style="\`color: \${getSanityColor($store.characters.active?.mind?.sanityStatus)};\`"></i> ${t('tabsCore.mind.sanityStatus')}
                    </label>
                    <input type="text" class="form-input text-xs font-mono"
                      x-model="$store.characters.active.mind.sanityStatus"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="${escapeHtmlAttr(t('tabsCore.mind.sanityStatusPlaceholder'))}" />
                  </div>

                  <div class="space-y-1.5">
                    <label class="form-label flex items-center gap-1.5">
                      <i data-lucide="file-text" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.mind.sanityNotes')}
                    </label>
                    <input type="text" class="form-input text-xs"
                      x-model="$store.characters.active.mind.sanityNotes"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="${escapeHtmlAttr(t('tabsCore.mind.sanityNotesPlaceholder'))}" />
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-500/50">
                  <label class="form-label flex items-center gap-1.5 text-rose-400">
                    <i data-lucide="shield-x" class="w-3.5 h-3.5"></i> ${t('tabsCore.mind.phobiasTraumas')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.mind.fobiasTraumas"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.mind.phobiasTraumasPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-amber-400/50">
                  <label class="form-label flex items-center gap-1.5 text-amber-300">
                    <i data-lucide="zap" class="w-3.5 h-3.5"></i> ${t('tabsCore.mind.triggers')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3" x-model="$store.characters.active.mind.triggers"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.mind.triggersPlaceholder'))}"></textarea>
                </div>
              </div>

              <!-- Anclaje de cordura destacado en esmeralda calmante -->
              <div class="pl-3.5 py-2 pr-3 rounded-r-xl border-l-2 border-emerald-400/75 space-y-1.5"
                style="background: rgba(16, 185, 129, 0.05);">
                <label class="form-label flex items-center gap-1.5 text-emerald-400 font-semibold">
                  <i data-lucide="anchor" class="w-3.5 h-3.5"></i> ${t('tabsCore.mind.sanityAnchor')}
                </label>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.mind.sanityAnchor"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('tabsCore.mind.sanityAnchorPlaceholder'))}"></textarea>
              </div>
            </section>

            <!-- ──── TARJETA 3: MECANISMOS DE DEFENSA Y HÁBITOS COMPULSIVOS ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="shield" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      ${t('tabsCore.mind.defensesTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.mind.defensesSubtitle')}
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['defenseMechanisms','habitsCompulsions']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['defenseMechanisms','habitsCompulsions']) + ' / 2'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="lock" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCore.mind.defenseMechanisms')}
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="def in defensePresets" :key="def">
                      <button type="button"
                        @click="toggleToken('defenseMechanisms', def)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('defenseMechanisms', def)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="def"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.mind.defenseMechanisms"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.mind.defenseMechanismsPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="repeat" class="w-3.5 h-3.5 text-sky-300"></i> ${t('tabsCore.mind.habitsCompulsions')}
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="hab in habitPresets" :key="hab">
                      <button type="button"
                        @click="toggleToken('habitsCompulsions', hab)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('habitsCompulsions', hab)
                          ? 'background: rgba(56,189,248,0.18); border-color: rgba(56,189,248,0.55); color: #7dd3fc;'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="hab"></button>
                    </template>
                  </div>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.mind.habitsCompulsions"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCore.mind.habitsCompulsionsPlaceholder'))}"></textarea>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 4: EJES DE PERSONALIDAD (ESPECTRO BIPOLAR) ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-4"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="sliders" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      ${t('tabsCore.mind.axesTitle')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCore.mind.axesSubtitle')}
                    </p>
                  </div>
                </div>

                <div class="flex items-center gap-2 flex-wrap shrink-0">
                  <span class="text-[11px] font-mono px-2.5 py-0.5 rounded-full"
                    style="background: rgba(255,255,255,0.05); color: var(--wiki-text-muted);"
                    x-text="$store.i18n.t('tabsCore.mind.axesCount', { count: ($store.characters.active?.mind?.axes || []).length })"></span>

                  <button type="button"
                    class="souls-btn !py-1 !px-2.5 text-xs"
                    @click="$store.characters.resetPersonalityAxes()"
                    title="${escapeHtmlAttr(t('tabsCore.mind.restoreAxesTitle'))}">
                    <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                    <span>${t('tabsCore.mind.restoreAxes')}</span>
                  </button>
                  <button type="button"
                    class="souls-btn souls-btn-primary !py-1 !px-2.5 text-xs"
                    @click="showAddAxisModal = !showAddAxisModal">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span>${t('tabsCore.mind.newAxis')}</span>
                  </button>
                </div>
              </header>

              <!-- Barra horizontal de filtros rápidos por categoría con color semántico -->
              <div class="flex items-center gap-1.5 flex-wrap">
                <button type="button"
                  @click="categoryFilter = 'all'"
                  class="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border transition-all cursor-pointer"
                  :style="categoryFilter === 'all'
                    ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 20%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                    : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'">
                  ${t('tabsCore.mind.filterAll')} <span class="opacity-65 tabular-nums ml-0.5" x-text="($store.characters.active?.mind?.axes || []).length"></span>
                </button>
                <template x-for="cat in getAvailableCategories()" :key="cat">
                  <button type="button"
                    @click="categoryFilter = cat"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border transition-all cursor-pointer"
                    :style="categoryFilter.toLowerCase() === cat.toLowerCase()
                      ? \`background: color-mix(in srgb, \${getCategoryColor(cat)} 18%, transparent); border-color: \${getCategoryColor(cat)}; color: \${getCategoryColor(cat)};\`
                      : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'">
                    <span class="w-1.5 h-1.5 rounded-full shrink-0" :style="\`background: \${getCategoryColor(cat)};\`"></span>
                    <span x-text="getCategoryLabel(cat)"></span>
                  </button>
                </template>
              </div>

              <!-- Formulario Inline para Crear Nuevo Eje Personalizado -->
              <div x-show="showAddAxisModal"
                class="p-3.5 rounded-xl border border-white/10 bg-white/[0.03] space-y-3" x-transition>
                    <div class="flex items-center justify-between border-b border-accent-cyan/20 pb-1.5">
                      <span class="text-xs font-mono font-bold text-accent-cyan flex items-center gap-1.5">
                        <i data-lucide="plus-circle" class="w-3.5 h-3.5"></i> ${t('tabsCore.mind.createAxisTitle')}
                      </span>
                      <button type="button" class="text-ink-slate hover:text-white cursor-pointer" @click="showAddAxisModal = false">
                        <i data-lucide="x" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label class="text-[11px] font-mono text-accent-cyan block mb-1 font-bold">${t('tabsCore.mind.leftPoleLabel')}</label>
                        <input type="text" class="form-input text-xs bg-black/60" x-model="newAxisLeft"
                          placeholder="${escapeHtmlAttr(t('tabsCore.mind.leftPoleExample'))}" />
                      </div>
                      <div>
                        <label class="text-[11px] font-mono text-ink-slate block mb-1">${t('tabsCore.mind.categoryLabel')}</label>
                        <div class="flex items-center gap-1.5">
                          <input type="text" class="form-input text-xs bg-black/60 flex-1" x-model="newAxisCategory"
                            placeholder="${escapeHtmlAttr(t('tabsCore.mind.categoryExample'))}" />
                          <select
                            class="form-select text-xs bg-black/60 border-white/20 text-ink-slate px-1.5 py-1 rounded"
                            @change="if ($el.value) newAxisCategory = getCategoryLabel($el.value)">
                            <option value="">${t('tabsCore.mind.categoryOptionsPlaceholder')}</option>
                            <template x-for="cat in getAvailableCategories()" :key="cat">
                              <option :value="cat" x-text="getCategoryLabel(cat)"></option>
                            </template>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label class="text-[11px] font-mono text-rose-400 block mb-1 font-bold">${t('tabsCore.mind.rightPoleLabel')}</label>
                        <input type="text" class="form-input text-xs bg-black/60" x-model="newAxisRight"
                          placeholder="${escapeHtmlAttr(t('tabsCore.mind.rightPoleExample'))}" />
                      </div>
                    </div>

                    <div class="flex flex-col sm:flex-row items-center gap-3 pt-1">
                      <div class="flex-1 w-full flex items-center gap-2">
                        <span class="text-xs font-mono font-bold text-accent-cyan px-2 py-0.5 rounded bg-cyan-950/40 border border-cyan-500/30 shrink-0"
                          x-text="\`\${100 - newAxisValue}%\`"></span>
                        <input type="range" min="0" max="100" class="personality-slider flex-1"
                          x-model.number="newAxisValue" />
                        <span class="text-xs font-mono font-bold text-rose-400 px-2 py-0.5 rounded bg-rose-950/40 border border-rose-500/30 shrink-0"
                          x-text="\`\${newAxisValue}%\`"></span>
                      </div>
                      <div class="flex items-center gap-2 shrink-0">
                        <button type="button"
                          class="px-3 py-1 rounded-lg text-xs font-mono font-bold bg-white/10 hover:bg-white/20 text-parchment-cream cursor-pointer"
                          @click="showAddAxisModal = false">${t('tabsCore.mind.cancel')}</button>
                        <button type="button"
                          class="header-btn-accent text-xs py-1 px-3.5 flex items-center gap-1 cursor-pointer"
                          @click="confirmAddAxis()">
                          <i data-lucide="check" class="w-3.5 h-3.5"></i> ${t('tabsCore.mind.saveAxis')}
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- Lista plana de Ejes Dinámicos (separados por líneas finas, sin sub-tarjetas) -->
                  <div class="divide-y pt-1" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                    <template x-for="(axis, idx) in getFilteredAxes()" :key="axis.id">
                      <div class="py-3 first:pt-1 last:pb-0 space-y-2 group"
                        x-data="{ showCatDropdown: false }">
                        <div class="flex flex-col sm:flex-row items-center gap-2">
                          <!-- Polo Izquierdo y su Porcentaje Dinámico -->
                          <div class="w-full sm:w-1/3 flex items-center gap-1.5 min-w-0">
                            <input type="text"
                              class="form-input text-xs flex-1 text-left font-medium text-parchment-cream placeholder-ink-slate bg-black/40 border-parchment-brown/30"
                              x-model="axis.leftLabel" @input="$store.characters.scheduleAutoSave()"
                              placeholder="${escapeHtmlAttr(t('tabsCore.mind.leftPolePlaceholder'))}" />
                            <div class="flex items-center gap-0.5 shrink-0 px-1.5 py-0.5 rounded border transition-all"
                              :class="(100 - (axis.value ?? 50)) > 50 ? 'bg-cyan-500/20 border-cyan-500/40 text-accent-cyan shadow-[0_0_8px_rgba(0,240,255,0.25)]' : ((100 - (axis.value ?? 50)) === 50 ? 'bg-white/5 border-white/10 text-amber-300' : 'bg-black/40 border-white/5 text-ink-slate')">
                              <input type="number" min="0" max="100"
                                class="w-8 text-center text-xs font-mono font-bold bg-transparent border-none p-0 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0"
                                :class="(100 - (axis.value ?? 50)) > 50 ? 'text-accent-cyan' : ((100 - (axis.value ?? 50)) === 50 ? 'text-amber-300' : 'text-ink-slate')"
                                :value="100 - (axis.value ?? 50)"
                                @input="let v = parseInt($el.value); if (isNaN(v)) v = 0; if (v > 100) v = 100; if (v < 0) v = 0; axis.value = 100 - v; $store.characters.scheduleAutoSave()" />
                              <span class="text-[10px] font-mono font-semibold opacity-70">%</span>
                            </div>
                          </div>

                          <!-- Slider Central -->
                          <div class="flex-1 w-full flex items-center px-1">
                            <input type="range" min="0" max="100" class="personality-slider w-full"
                              x-model.number="axis.value" @input="$store.characters.scheduleAutoSave()"
                              :title="\`\${axis.leftLabel || $store.i18n.t('tabsCore.mind.leftPoleShort')}: \${100 - (axis.value ?? 50)}% | \${axis.rightLabel || $store.i18n.t('tabsCore.mind.rightPoleShort')}: \${axis.value ?? 50}%\`" />
                          </div>

                          <!-- Porcentaje Dinámico y Polo Derecho -->
                          <div class="w-full sm:w-1/3 flex items-center gap-1.5 min-w-0">
                            <div class="flex items-center gap-0.5 shrink-0 px-1.5 py-0.5 rounded border transition-all"
                              :class="(axis.value ?? 50) > 50 ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 shadow-[0_0_8px_rgba(244,63,94,0.25)]' : ((axis.value ?? 50) === 50 ? 'bg-white/5 border-white/10 text-amber-300' : 'bg-black/40 border-white/5 text-ink-slate')">
                              <input type="number" min="0" max="100"
                                class="w-8 text-center text-xs font-mono font-bold bg-transparent border-none p-0 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0"
                                :class="(axis.value ?? 50) > 50 ? 'text-rose-300' : ((axis.value ?? 50) === 50 ? 'text-amber-300' : 'text-ink-slate')"
                                :value="axis.value ?? 50"
                                @input="let v = parseInt($el.value); if (isNaN(v)) v = 0; if (v > 100) v = 100; if (v < 0) v = 0; axis.value = v; $store.characters.scheduleAutoSave()" />
                              <span class="text-[10px] font-mono font-semibold opacity-70">%</span>
                            </div>
                            <input type="text"
                              class="form-input text-xs flex-1 sm:text-right font-medium text-parchment-cream placeholder-ink-slate bg-black/40 border-parchment-brown/30"
                              x-model="axis.rightLabel" @input="$store.characters.scheduleAutoSave()"
                              placeholder="${escapeHtmlAttr(t('tabsCore.mind.rightPolePlaceholder'))}" />
                          </div>

                          <!-- Controles de Reordenación y Eliminación -->
                          <div
                            class="flex items-center gap-1 shrink-0 opacity-70 group-hover:opacity-100 transition-opacity">
                            <button type="button"
                              class="p-1 text-ink-slate hover:text-white transition-colors cursor-pointer"
                              :disabled="idx === 0" @click="$store.characters.reorderPersonalityAxes(idx, idx - 1)"
                              title="${escapeHtmlAttr(t('tabsCore.mind.moveUpTitle'))}">
                              <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                            </button>
                            <button type="button"
                              class="p-1 text-ink-slate hover:text-white transition-colors cursor-pointer"
                              :disabled="idx === (getFilteredAxes().length - 1)"
                              @click="$store.characters.reorderPersonalityAxes(idx, idx + 1)" title="${escapeHtmlAttr(t('tabsCore.mind.moveDownTitle'))}">
                              <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                            </button>
                            <button type="button"
                              class="p-1 text-ink-slate hover:text-accent-ruby transition-colors cursor-pointer"
                              @click="$store.characters.removePersonalityAxis(axis.id)" title="${escapeHtmlAttr(t('tabsCore.mind.removeAxisTitle'))}">
                              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>
                        </div>

                        <!-- Categoría / Etiqueta del Eje con Selector Interactivo -->
                        <div
                          class="flex items-center justify-between text-[11px] font-mono text-ink-slate pt-1.5 border-t border-white/5">
                          <div class="relative flex items-center gap-1.5">
                            <span class="text-ink-slate text-[10px] uppercase font-bold">${t('tabsCore.mind.categoryLabel')}</span>

                            <!-- Botón Selector de Categoría Interactivo con Icono Temático -->
                            <div class="relative">
                              <button type="button" @click="showCatDropdown = !showCatDropdown"
                                class="px-2 py-0.5 text-[10px] font-mono font-bold rounded-lg border transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-sm select-none"
                                :class="getCategoryBadgeClass(axis.category)">
                                <template x-if="normalizeCategory(axis.category).toLowerCase().includes('emocional')">
                                  <svg class="w-3 h-3 text-rose-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
                                </template>
                                <template x-if="normalizeCategory(axis.category).toLowerCase().includes('social')">
                                  <svg class="w-3 h-3 text-cyan-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                                </template>
                                <template x-if="normalizeCategory(axis.category).toLowerCase().includes('intelectual')">
                                  <svg class="w-3 h-3 text-amber-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a5 5 0 0 1 5 5v1a5 5 0 0 1-2 4v4a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-4a5 5 0 0 1-2-4V7a5 5 0 0 1 5-5Z"/><line x1="9" y1="22" x2="15" y2="22"/><line x1="10" y1="18" x2="14" y2="18"/></svg>
                                </template>
                                <template x-if="normalizeCategory(axis.category).toLowerCase().includes('conductual')">
                                  <svg class="w-3 h-3 text-emerald-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                                </template>
                                <template x-if="normalizeCategory(axis.category).toLowerCase().includes('moral')">
                                  <svg class="w-3 h-3 text-purple-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>
                                </template>
                                <template x-if="!['emocional', 'social', 'intelectual', 'conductual', 'moral'].some(c => normalizeCategory(axis.category).toLowerCase().includes(c))">
                                  <svg class="w-3 h-3 text-accent-cyan shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><circle cx="7" cy="7" r=".5" fill="currentColor"/></svg>
                                </template>
                                <span x-text="getCategoryLabel(axis.category)"></span>
                                <svg class="w-2.5 h-2.5 opacity-70 shrink-0 transition-transform" :class="showCatDropdown ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                              </button>

                              <!-- Dropdown flotante para cambiar categoría o escribir personalizada -->
                              <div x-show="showCatDropdown" @click.outside="showCatDropdown = false"
                                data-protect-contrast="true" class="absolute left-0 top-full mt-1 w-48 p-1.5 rounded-xl bg-black/95 border border-accent-cyan/30 shadow-2xl backdrop-blur-md z-30 space-y-1"
                                x-transition>
                                <div
                                  class="text-[9px] font-mono font-bold uppercase text-ink-slate px-2 py-0.5 border-b border-white/10">
                                  ${t('tabsCore.mind.availableCategories')}
                                </div>
                                <template x-for="cat in getAvailableCategories()" :key="cat">
                                  <button type="button"
                                    class="w-full text-left px-2 py-1 rounded text-[11px] font-mono flex items-center justify-between hover:bg-white/10 cursor-pointer"
                                    :class="normalizeCategory(axis.category).toLowerCase() === cat.toLowerCase() ? 'text-accent-cyan font-bold bg-accent-cyan/15' : 'text-parchment-cream'"
                                    @click="axis.category = cat; showCatDropdown = false; $store.characters.scheduleAutoSave()">
                                    <div class="flex items-center gap-1.5 min-w-0">
                                      <template x-if="cat.toLowerCase().includes('emocional')">
                                        <svg class="w-3 h-3 text-rose-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
                                      </template>
                                      <template x-if="cat.toLowerCase().includes('social')">
                                        <svg class="w-3 h-3 text-cyan-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                                      </template>
                                      <template x-if="cat.toLowerCase().includes('intelectual')">
                                        <svg class="w-3 h-3 text-amber-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a5 5 0 0 1 5 5v1a5 5 0 0 1-2 4v4a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-4a5 5 0 0 1-2-4V7a5 5 0 0 1 5-5Z"/><line x1="9" y1="22" x2="15" y2="22"/><line x1="10" y1="18" x2="14" y2="18"/></svg>
                                      </template>
                                      <template x-if="cat.toLowerCase().includes('conductual')">
                                        <svg class="w-3 h-3 text-emerald-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                                      </template>
                                      <template x-if="cat.toLowerCase().includes('moral')">
                                        <svg class="w-3 h-3 text-purple-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>
                                      </template>
                                      <template x-if="!['emocional', 'social', 'intelectual', 'conductual', 'moral'].some(c => cat.toLowerCase().includes(c))">
                                        <svg class="w-3 h-3 text-accent-cyan shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><circle cx="7" cy="7" r=".5" fill="currentColor"/></svg>
                                      </template>
                                      <span x-text="getCategoryLabel(cat)" class="truncate"></span>
                                    </div>
                                    <svg class="w-3 h-3 text-accent-cyan shrink-0" x-show="normalizeCategory(axis.category).toLowerCase() === cat.toLowerCase()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                  </button>
                                </template>

                                <!-- Escribir categoría propia -->
                                <div class="pt-1 border-t border-white/10">
                                  <input type="text"
                                    class="no-multiline w-full px-2 py-1 text-[10px] font-mono bg-black/60 border border-white/20 rounded text-parchment-cream placeholder-ink-slate focus:border-accent-cyan focus:outline-none"
                                    placeholder="${escapeHtmlAttr(t('tabsCore.mind.newCategoryPlaceholder'))}"
                                    @keydown.enter.prevent="if ($el.value.trim()) { axis.category = normalizeCategory($el.value); $el.value = ''; showCatDropdown = false; $store.characters.scheduleAutoSave(); }" />
                                </div>
                              </div>
                            </div>
                          </div>

                          <span class="text-[10px] text-ink-slate flex items-center gap-1.5">
                            <span class="uppercase tracking-wider font-mono text-[9px]">${t('tabsCore.mind.predominance')}</span>
                            <span x-show="(axis.value ?? 50) < 50" class="text-accent-cyan font-mono font-bold flex items-center gap-1">
                              <span x-text="\`← \${100 - (axis.value ?? 50)}% \${axis.leftLabel || $store.i18n.t('tabsCore.mind.leftPoleFallback')}\`"></span>
                            </span>
                            <span x-show="(axis.value ?? 50) > 50" class="text-rose-400 font-mono font-bold flex items-center gap-1">
                              <span x-text="\`\${axis.value ?? 50}% \${axis.rightLabel || $store.i18n.t('tabsCore.mind.rightPoleFallback')} →\`"></span>
                            </span>
                            <span x-show="(axis.value ?? 50) === 50" class="text-amber-300 font-mono font-bold">
                              ${t('tabsCore.mind.balanced50')}
                            </span>
                          </span>
                        </div>
                      </div>
                    </template>

                    <!-- Estado Vacío -->
                    <div x-show="getFilteredAxes().length === 0"
                      class="text-center py-6 text-ink-slate space-y-2">
                      <p class="text-xs italic opacity-70 m-0">${t('tabsCore.mind.emptyFilteredAxes')}</p>
                      <button type="button" class="souls-btn !py-1 !px-3 text-xs mx-auto" @click="categoryFilter = 'all'">
                        <i data-lucide="filter" class="w-3.5 h-3.5"></i> ${t('tabsCore.mind.showAllAxes')}
                      </button>
                    </div>
                  </div>
            </section>
          </div>
`;
}
