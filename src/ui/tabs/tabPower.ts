/**
 * @file src/ui/tabs/tabPower.ts
 * Pestaña Power Scaling y Telemetría — Rework armónico Estilo B:
 * Hero de Nivel Global reactivo al color de rareza + tira de 4 pilares clave,
 * selectores con buscador interno generado por helper sin duplicación,
 * módulo completo de Hax + Resistencias, Debilidades limpias y Feat Log colapsable con auditoría semántica.
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

interface PowerAttrConfig {
  prop: string;
  legacyProp?: string;
  customProp: string;
  optionsKey: string;
  label: string;
  placeholder: string;
  emptyLabelKey: string;
  icon: string;
  accentColor: string;
  showDict?: boolean;
}

function renderAttributeSelector(cfg: PowerAttrConfig): string {
  const readExpr = cfg.legacyProp ? `(ps.${cfg.prop} || ps.${cfg.legacyProp})` : `ps.${cfg.prop}`;
  const setExpr = cfg.legacyProp
    ? `ps.${cfg.prop} = opt.value; ps.${cfg.legacyProp} = opt.value;`
    : `ps.${cfg.prop} = opt.value;`;
  const clearExpr = cfg.legacyProp
    ? `ps.${cfg.prop} = ''; ps.${cfg.legacyProp} = '';`
    : `ps.${cfg.prop} = '';`;
  const isSelectedExpr = cfg.legacyProp
    ? `(ps.${cfg.prop} === opt.value || ps.${cfg.legacyProp} === opt.value)`
    : `(ps.${cfg.prop} === opt.value)`;

  const dictBlock = cfg.showDict
    ? `<p x-show="${readExpr} && $store.app.powerScalingDict[${readExpr}]"
          class="text-[11px] italic m-0 pt-0.5 opacity-65 leading-snug"
          style="color: var(--wiki-text-muted);"
          x-text="$store.app.powerScalingDict[${readExpr}]"></p>`
    : '';

  return `
                  <div class="power-attribute-card py-1 space-y-2 transition-colors relative"
                    :class="open ? 'is-open-card z-[99999] relative !overflow-visible' : ''"
                    x-data="{ open: false, q: '' }">
                    <label class="text-xs font-semibold flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
                      <i data-lucide="${cfg.icon}" class="w-3.5 h-3.5 shrink-0" style="color: ${cfg.accentColor};"></i>
                      <span class="truncate">${cfg.label}</span>
                    </label>

                    <div class="space-y-1.5">
                      <div class="relative custom-dropdown-wrapper" :class="{ 'is-open z-[99999]': open }"
                        @click.outside="open = false; q = ''">
                        <button type="button"
                          @click="open = !open; if (open) { q = ''; $nextTick(() => $refs.searchInput?.focus()); }"
                          class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer"
                          style="background: var(--wiki-bg-canvas, rgba(0,0,0,0.28)); border-color: var(--wiki-border, rgba(255,255,255,0.12)); color: var(--wiki-text-main, #f1f5f9);">
                          <span class="truncate text-left font-medium"
                            :style="${readExpr} ? 'color: var(--wiki-text-main);' : 'color: var(--wiki-text-muted); opacity: 0.75;'"
                            x-text="${readExpr} ? ($store.app.powerScalingLabels[${readExpr}] || ${readExpr}) : $store.i18n.t('${cfg.emptyLabelKey}')"></span>
                          <i data-lucide="chevron-down"
                            class="w-3.5 h-3.5 shrink-0 transition-transform duration-150"
                            style="color: ${cfg.accentColor};"
                            :class="open ? 'rotate-180' : 'opacity-70'"></i>
                        </button>

                        <div x-show="open" x-transition.origin.top.duration.150ms
                          class="custom-dropdown-menu p-1.5 space-y-1">
                          <!-- Buscador instantáneo dentro del desplegable -->
                          <div class="sticky top-0 z-10 pb-1.5 mb-1 border-b"
                            style="background: var(--wiki-bg-elevated, #181a22); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                            <div class="relative">
                              <i data-lucide="search" class="w-3 h-3 opacity-55 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                style="color: var(--wiki-text-muted);"></i>
                              <input type="text" x-ref="searchInput" x-model="q" @click.stop
                                placeholder="${escapeHtmlAttr(t('tabsCombat.power.filterLevelPlaceholder'))}"
                                style="padding-left: 1.75rem !important;"
                                class="no-multiline form-input text-[11px] !py-1 !pr-2 w-full" />
                            </div>
                          </div>

                          <div class="max-h-56 overflow-y-auto custom-scrollbar space-y-0.5">
                            <div x-show="!q.trim()"
                              @click.stop.prevent="${clearExpr} open = false; q = ''; $store.characters.scheduleAutoSave()"
                              class="custom-dropdown-item text-xs italic opacity-75">
                              ${t(cfg.emptyLabelKey)}
                            </div>

                            <template x-for="opt in filterPowerOptions($store.app.powerOptions.${cfg.optionsKey}, q)" :key="opt.value">
                              <div
                                @click.stop.prevent="${setExpr} open = false; q = ''; $store.characters.scheduleAutoSave()"
                                class="custom-dropdown-item space-y-0.5 group"
                                :class="${isSelectedExpr} ? 'is-selected' : ''">
                                <div class="flex items-center justify-between gap-2">
                                  <span class="font-semibold text-xs" x-text="opt.label"></span>
                                  <i data-lucide="check" x-show="${isSelectedExpr}" class="w-3 h-3 shrink-0"></i>
                                </div>
                                <p x-show="opt.subtext" class="text-[10px] leading-tight m-0 opacity-75" x-text="opt.subtext"></p>
                              </div>
                            </template>

                            <div x-show="filterPowerOptions($store.app.powerOptions.${cfg.optionsKey}, q).length === 0"
                              class="px-2 py-3 text-center text-[11px] italic opacity-65" style="color: var(--wiki-text-muted);">
                              ${t('tabsCombat.power.noMatches')}
                            </div>
                          </div>
                        </div>
                      </div>

                      <input type="text" class="form-input text-xs" x-model="ps.${cfg.customProp}"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="${escapeHtmlAttr(cfg.placeholder)}" />
                    </div>
                    ${dictBlock}
                  </div>`;
}

function getPhysicalAttrs(): PowerAttrConfig[] {
  return [
    {
      prop: 'tier',
      customProp: 'tierCustom',
      optionsKey: 'ap',
      label: t('tabsCombat.power.attrs.ap.label'),
      placeholder: t('tabsCombat.power.attrs.ap.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.ap.empty',
      icon: 'flame',
      accentColor: 'var(--wiki-accent, #C8AA6E)',
      showDict: true,
    },
    {
      prop: 'dc',
      customProp: 'dcCustom',
      optionsKey: 'dc',
      label: t('tabsCombat.power.attrs.dc.label'),
      placeholder: t('tabsCombat.power.attrs.dc.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.dc.empty',
      icon: 'bomb',
      accentColor: 'var(--wiki-accent, #C8AA6E)',
      showDict: true,
    },
    {
      prop: 'strikingStrength',
      customProp: 'strikingStrengthCustom',
      optionsKey: 'strikingStrength',
      label: t('tabsCombat.power.attrs.strikingStrength.label'),
      placeholder: t('tabsCombat.power.attrs.strikingStrength.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.strikingStrength.empty',
      icon: 'sword',
      accentColor: 'var(--wiki-accent, #C8AA6E)',
      showDict: true,
    },
    {
      prop: 'durability',
      customProp: 'durabilityCustom',
      optionsKey: 'durability',
      label: t('tabsCombat.power.attrs.durability.label'),
      placeholder: t('tabsCombat.power.attrs.durability.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.durability.empty',
      icon: 'shield',
      accentColor: 'var(--wiki-accent, #C8AA6E)',
      showDict: true,
    },
    {
      prop: 'liftingStrength',
      customProp: 'liftingStrengthCustom',
      optionsKey: 'liftingStrength',
      label: t('tabsCombat.power.attrs.liftingStrength.label'),
      placeholder: t('tabsCombat.power.attrs.liftingStrength.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.liftingStrength.empty',
      icon: 'dumbbell',
      accentColor: 'var(--wiki-accent, #C8AA6E)',
      showDict: true,
    },
    {
      prop: 'range',
      customProp: 'rangeCustom',
      optionsKey: 'range',
      label: t('tabsCombat.power.attrs.range.label'),
      placeholder: t('tabsCombat.power.attrs.range.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.range.empty',
      icon: 'target',
      accentColor: 'var(--wiki-accent, #C8AA6E)',
      showDict: true,
    },
  ];
}

function getSpeedAttrs(): PowerAttrConfig[] {
  return [
    {
      prop: 'speedTravel',
      customProp: 'speedTravelCustom',
      optionsKey: 'speed',
      label: t('tabsCombat.power.attrs.speedTravel.label'),
      placeholder: t('tabsCombat.power.attrs.speedTravel.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.speedTravel.empty',
      icon: 'wind',
      accentColor: '#10b981',
    },
    {
      prop: 'speedCombat',
      customProp: 'speedCombatCustom',
      optionsKey: 'speed',
      label: t('tabsCombat.power.attrs.speedCombat.label'),
      placeholder: t('tabsCombat.power.attrs.speedCombat.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.speedCombat.empty',
      icon: 'swords',
      accentColor: '#10b981',
    },
    {
      prop: 'speedReaction',
      customProp: 'speedReactionCustom',
      optionsKey: 'speed',
      label: t('tabsCombat.power.attrs.speedReaction.label'),
      placeholder: t('tabsCombat.power.attrs.speedReaction.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.speedReaction.empty',
      icon: 'eye',
      accentColor: '#10b981',
    },
    {
      prop: 'speedAttack',
      customProp: 'speedAttackCustom',
      optionsKey: 'speed',
      label: t('tabsCombat.power.attrs.speedAttack.label'),
      placeholder: t('tabsCombat.power.attrs.speedAttack.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.speedAttack.empty',
      icon: 'crosshair',
      accentColor: '#10b981',
    },
  ];
}

function getCognitionAttrs(): PowerAttrConfig[] {
  return [
    {
      prop: 'iq',
      legacyProp: 'intelligence',
      customProp: 'iqCustom',
      optionsKey: 'iq',
      label: t('tabsCombat.power.attrs.iq.label'),
      placeholder: t('tabsCombat.power.attrs.iq.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.iq.empty',
      icon: 'brain',
      accentColor: '#a855f7',
      showDict: true,
    },
    {
      prop: 'biq',
      customProp: 'biqCustom',
      optionsKey: 'biq',
      label: t('tabsCombat.power.attrs.biq.label'),
      placeholder: t('tabsCombat.power.attrs.biq.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.biq.empty',
      icon: 'swords',
      accentColor: '#a855f7',
      showDict: true,
    },
    {
      prop: 'stamina',
      customProp: 'staminaCustom',
      optionsKey: 'stamina',
      label: t('tabsCombat.power.attrs.stamina.label'),
      placeholder: t('tabsCombat.power.attrs.stamina.placeholder'),
      emptyLabelKey: 'tabsCombat.power.attrs.stamina.empty',
      icon: 'battery-charging',
      accentColor: '#a855f7',
      showDict: true,
    },
  ];
}

export function renderTabPower(): string {
  const physicalAttrs = getPhysicalAttrs();
  const speedAttrs = getSpeedAttrs();
  const cognitionAttrs = getCognitionAttrs();

  return `<!-- =============================================================
           PESTAÑA 9: POWER SCALING Y TELEMETRÍA (REWORK ESTILO B)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'power'" class="space-y-5" data-tab-section="power"
            x-data="{
              collapsedFeats: {},
              haxPresets: [
                $store.i18n.t('tabsCombat.power.hax.presets.spatial'),
                $store.i18n.t('tabsCombat.power.hax.presets.temporal'),
                $store.i18n.t('tabsCombat.power.hax.presets.regeneration'),
                $store.i18n.t('tabsCombat.power.hax.presets.powerNull'),
                $store.i18n.t('tabsCombat.power.hax.presets.sealing'),
                $store.i18n.t('tabsCombat.power.hax.presets.intangibility'),
                $store.i18n.t('tabsCombat.power.hax.presets.mind'),
                $store.i18n.t('tabsCombat.power.hax.presets.causality')
              ],
              get ps() { return $store.characters.active?.powerScaling || {}; },
              filterPowerOptions(list, q) {
                const arr = Array.isArray(list) ? list : [];
                const query = String(q || '').trim().toLowerCase();
                if (!query) return arr;
                return arr.filter(opt =>
                  String(opt.label || '').toLowerCase().includes(query) ||
                  String(opt.value || '').toLowerCase().includes(query) ||
                  String(opt.subtext || '').toLowerCase().includes(query)
                );
              },
              countFilled(keys) {
                const p = this.ps;
                return keys.filter(k => {
                  const v = p[k];
                  return typeof v === 'string' && v.trim().length > 0;
                }).length;
              },
              getBestSpeed() {
                const p = this.ps;
                const val = p.speedCombat || p.speedReaction || p.speedAttack || p.speedTravel || p.speedCombatCustom || p.speedTravelCustom || '';
                return val ? ($store.app.powerScalingLabels[val] || val) : '—';
              },
              getTierColor() {
                if (!this.ps.overallTier) return 'var(--wiki-accent, #C8AA6E)';
                return $store.characters.getPowerScalingRarity(this.ps.overallTier)?.color || 'var(--wiki-accent, #C8AA6E)';
              },
              getAuditColor(state) {
                if (state === 'outlier') return '#f59e0b';
                if (state === 'anti-feat') return '#f43f5e';
                return '#10b981';
              },
              getAuditLabel(state) {
                if (state === 'outlier') return $store.i18n.t('tabsCombat.power.feats.audit.outlier');
                if (state === 'anti-feat') return $store.i18n.t('tabsCombat.power.feats.audit.antiFeat');
                return $store.i18n.t('tabsCombat.power.feats.audit.consistent');
              },
              getTargetStatLabel(stat) {
                const keyMap = {
                  'Attack Potency': 'tabsCombat.power.feats.stats.ap',
                  'Destructive Capacity': 'tabsCombat.power.feats.stats.dc',
                  'Striking Strength': 'tabsCombat.power.feats.stats.strikingStrength',
                  'Durability': 'tabsCombat.power.feats.stats.durability',
                  'Speed': 'tabsCombat.power.feats.stats.speed',
                  'Lifting Strength': 'tabsCombat.power.feats.stats.liftingStrength',
                  'Intelligence / IQ': 'tabsCombat.power.feats.stats.iq',
                  'Battle IQ / BIQ': 'tabsCombat.power.feats.stats.biq',
                  'Stamina': 'tabsCombat.power.feats.stats.stamina',
                  'Range': 'tabsCombat.power.feats.stats.range',
                  'Hax / Resistance': 'tabsCombat.power.feats.stats.haxResistance'
                };
                return keyMap[stat] ? $store.i18n.t(keyMap[stat]) : stat;
              },
              isValidHttpUrl(url) {
                return /^https?:\\/\\//i.test(String(url || '').trim());
              },
              toggleHaxPreset(tag) {
                const p = this.ps;
                if (!p) return;
                if (!Array.isArray(p.haxList)) p.haxList = [];
                const idx = p.haxList.findIndex(item => String(item).toLowerCase() === tag.toLowerCase());
                if (idx >= 0) p.haxList.splice(idx, 1);
                else p.haxList.push(tag);
                $store.characters.scheduleAutoSave();
              },
              hasHax(tag) {
                const list = Array.isArray(this.ps.haxList) ? this.ps.haxList : [];
                return list.some(item => String(item).toLowerCase() === tag.toLowerCase());
              },
              toggleFeat(id) {
                this.collapsedFeats = { ...this.collapsedFeats, [id]: !this.collapsedFeats[id] };
              }
            }">

            <!-- Header Editorial de Power Scaling (se añade o quita libremente desde Añadir pestaña) -->
            <section class="form-card !p-5 sm:!p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <div class="flex items-start gap-3 min-w-0">
                <i data-lucide="gauge" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                <div class="min-w-0">
                  <h3 class="text-base sm:text-lg font-bold tracking-tight m-0 leading-snug"
                    style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                    ${t('tabsCombat.power.title')}
                  </h3>
                  <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                    ${t('tabsCombat.power.subtitle')}
                  </p>
                </div>
              </div>
            </section>

            <!-- Contenido del Módulo -->
            <div class="space-y-5">

              <!-- ──── HERO: NIVEL GLOBAL + RESUMEN DE 4 PILARES ──── -->
              <section class="form-card form-card-dropdown-host !p-5 sm:!p-6 space-y-5 relative !overflow-visible"
                :style="\`border-left: 3px solid \${getTierColor()}; clip-path: none; overflow: visible;\`">
                <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div class="flex items-start gap-3 min-w-0">
                    <i data-lucide="shield-check" class="w-6 h-6 shrink-0 mt-0.5" :style="\`color: \${getTierColor()};\`"></i>
                    <div class="min-w-0 space-y-1">
                      <div class="flex items-center gap-2.5 flex-wrap">
                        <template x-if="ps.overallTier">
                          <span class="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider shrink-0"
                            :style="\`color: \${getTierColor()};\`">
                            <span class="w-1.5 h-1.5 rounded-full shrink-0" data-protect-circle data-protect-radius
                              :style="\`background: \${getTierColor()}; box-shadow: 0 0 6px \${getTierColor()};\`"></span>
                            <span x-text="$store.characters.getPowerScalingRarity(ps.overallTier).badge"></span>
                          </span>
                        </template>
                        <span class="text-[11px] font-mono opacity-65" style="color: var(--wiki-text-muted);">
                          ${t('tabsCombat.power.hero.canonicalClassification')}
                        </span>
                      </div>
                      <h4 class="text-lg sm:text-xl font-bold tracking-tight m-0 flex items-center gap-2 flex-wrap"
                        style="color: var(--wiki-text-main, #f1f5f9); font-family: var(--font-wiki-heading, inherit);">
                        <span>${t('tabsCombat.power.hero.overallTierTitle')}</span>
                        <span x-show="ps.overallTier"
                          class="font-mono text-base font-bold"
                          :style="\`color: \${getTierColor()};\`"
                          x-text="\`[\${ps.overallTier}]\`"></span>
                      </h4>
                    </div>
                  </div>

                  <!-- Selector con buscador de Overall Tier -->
                  <div class="w-full lg:w-96 space-y-2" x-data="{ open: false, q: '' }">
                    <div class="relative custom-dropdown-wrapper" :class="{ 'is-open z-[99999]': open }"
                      @click.outside="open = false; q = ''">
                      <button type="button"
                        @click="open = !open; if (open) { q = ''; $nextTick(() => $refs.overallSearch?.focus()); }"
                        class="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer"
                        :style="\`background: var(--wiki-bg-elevated, rgba(255,255,255,0.04)); border-color: color-mix(in srgb, \${getTierColor()} 50%, transparent); color: var(--wiki-text-main, #f1f5f9);\`">
                        <span class="truncate text-left font-semibold"
                          :style="ps.overallTier ? \`color: \${getTierColor()};\` : 'color: var(--wiki-text-muted);'"
                          x-text="ps.overallTier ? ($store.app.powerScalingLabels[ps.overallTier] || ps.overallTier) : $store.i18n.t('tabsCombat.power.hero.selectOverallTier')"></span>
                        <i data-lucide="chevron-down"
                          class="w-4 h-4 shrink-0 transition-transform duration-150"
                          :style="\`color: \${getTierColor()};\`"
                          :class="open ? 'rotate-180' : 'opacity-75'"></i>
                      </button>

                      <div x-show="open" x-transition.origin.top.duration.150ms
                        class="custom-dropdown-menu p-1.5 space-y-1">
                        <div class="sticky top-0 z-10 pb-1.5 mb-1 border-b"
                          style="background: var(--wiki-bg-elevated, #181a22); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
                          <div class="relative">
                            <i data-lucide="search" class="w-3 h-3 opacity-55 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                              style="color: var(--wiki-text-muted);"></i>
                            <input type="text" x-ref="overallSearch" x-model="q" @click.stop
                              placeholder="${escapeHtmlAttr(t('tabsCombat.power.hero.searchOverallPlaceholder'))}"
                              style="padding-left: 1.75rem !important;"
                              class="no-multiline form-input text-[11px] !py-1 !pr-2 w-full" />
                          </div>
                        </div>

                        <div class="max-h-64 overflow-y-auto custom-scrollbar space-y-0.5">
                          <div x-show="!q.trim()"
                            @click.stop.prevent="ps.overallTier = ''; open = false; q = ''; $store.characters.scheduleAutoSave()"
                            class="custom-dropdown-item text-xs italic opacity-75">
                            ${t('tabsCombat.power.hero.noOverallTier')}
                          </div>
                          <template x-for="opt in filterPowerOptions($store.app.powerOptions.overallTier, q)" :key="opt.value">
                            <div
                              @click.stop.prevent="ps.overallTier = opt.value; open = false; q = ''; $store.characters.scheduleAutoSave()"
                              class="custom-dropdown-item space-y-0.5 group"
                              :class="ps.overallTier === opt.value ? 'is-selected' : ''">
                              <div class="flex items-center justify-between gap-2">
                                <span class="font-semibold text-xs" x-text="opt.label"></span>
                                <i data-lucide="check" x-show="ps.overallTier === opt.value" class="w-3 h-3 shrink-0"></i>
                              </div>
                              <p x-show="opt.subtext" class="text-[10px] leading-tight m-0 opacity-75" x-text="opt.subtext"></p>
                            </div>
                          </template>
                        </div>
                      </div>
                    </div>

                    <input type="text" class="form-input text-xs"
                      x-model="ps.overallTierCustom" @input="$store.characters.scheduleAutoSave()"
                      placeholder="${escapeHtmlAttr(t('tabsCombat.power.hero.customTierPlaceholder'))}" />
                  </div>
                </div>

                <!-- Tira viva de los 4 pilares clave de un vistazo (abierta, sin cajas) -->
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x pt-4 border-t"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <div class="lg:pr-4 min-w-0">
                    <div class="text-[10px] font-mono uppercase tracking-wider flex items-center gap-1.5 opacity-80" style="color: var(--wiki-accent);">
                      <i data-lucide="flame" class="w-3 h-3 shrink-0"></i> ${t('tabsCombat.power.hero.pillarAp')}
                    </div>
                    <div class="text-xs font-semibold truncate mt-1" style="color: var(--wiki-text-main);"
                      x-text="ps.tier ? ($store.app.powerScalingLabels[ps.tier] || ps.tier) : (ps.tierCustom || '—')"></div>
                  </div>

                  <div class="lg:px-4 min-w-0" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                    <div class="text-[10px] font-mono uppercase tracking-wider flex items-center gap-1.5 text-emerald-400">
                      <i data-lucide="zap" class="w-3 h-3 shrink-0"></i> ${t('tabsCombat.power.hero.pillarSpeed')}
                    </div>
                    <div class="text-xs font-semibold truncate mt-1" style="color: var(--wiki-text-main);"
                      x-text="getBestSpeed()"></div>
                  </div>

                  <div class="lg:px-4 min-w-0" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                    <div class="text-[10px] font-mono uppercase tracking-wider flex items-center gap-1.5 text-sky-400">
                      <i data-lucide="shield" class="w-3 h-3 shrink-0"></i> ${t('tabsCombat.power.hero.pillarDurability')}
                    </div>
                    <div class="text-xs font-semibold truncate mt-1" style="color: var(--wiki-text-main);"
                      x-text="ps.durability ? ($store.app.powerScalingLabels[ps.durability] || ps.durability) : (ps.durabilityCustom || '—')"></div>
                  </div>

                  <div class="lg:pl-4 min-w-0" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                    <div class="text-[10px] font-mono uppercase tracking-wider flex items-center gap-1.5 text-purple-400">
                      <i data-lucide="brain" class="w-3 h-3 shrink-0"></i> ${t('tabsCombat.power.hero.pillarIqBiq')}
                    </div>
                    <div class="text-xs font-semibold truncate mt-1" style="color: var(--wiki-text-main);"
                      x-text="(ps.biq ? ($store.app.powerScalingLabels[ps.biq] || ps.biq) : (ps.iq || ps.intelligence ? ($store.app.powerScalingLabels[ps.iq || ps.intelligence] || (ps.iq || ps.intelligence)) : '—'))"></div>
                  </div>
                </div>
              </section>

              <!-- ──── TARJETA 1: MATRIZ DE ATRIBUTOS FÍSICOS Y DESTRUCTIVOS ──── -->
              <section class="form-card form-card-dropdown-host !p-5 sm:!p-6 space-y-4 relative !overflow-visible"
                style="border-left: 3px solid var(--wiki-accent, #C8AA6E); clip-path: none; overflow: visible;">
                <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <div class="flex items-start gap-3 min-w-0">
                    <i data-lucide="bar-chart-3" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                    <div class="min-w-0">
                      <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                        style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                        ${t('tabsCombat.power.physical.title')}
                      </h4>
                      <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                        ${t('tabsCombat.power.physical.subtitle')}
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center gap-2.5 flex-wrap relative shrink-0" x-data="{ showProbModal: false }">
                    <span class="inline-flex items-center gap-1.5 text-[11px] font-mono opacity-75"
                      style="color: var(--wiki-text-muted);">
                      <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                        :style="countFilled(['tier','dc','strikingStrength','durability','liftingStrength','range']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                      <span class="tabular-nums" x-text="countFilled(['tier','dc','strikingStrength','durability','liftingStrength','range']) + ' / 6'"></span>
                    </span>

                    <button type="button"
                      @click="showProbModal = !showProbModal; if (showProbModal) $nextTick(() => window.lucide?.createIcons?.())"
                      class="wiki-flat-btn !py-1 !px-2 text-xs no-print"
                      title="${escapeHtmlAttr(t('tabsCombat.power.physical.probabilitiesTitle'))}">
                      <i data-lucide="bar-chart-3" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCombat.power.physical.probabilitiesBtn')}</span>
                    </button>

                    <button type="button" @click="$store.characters.randomizePowerMatrix()"
                      class="wiki-flat-btn is-primary !py-1 !px-2 text-xs no-print group"
                      title="${escapeHtmlAttr(t('tabsCombat.power.physical.randomizeTitle'))}">
                      <i data-lucide="dice-5" class="w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-300"></i>
                      <span>${t('tabsCombat.power.physical.randomizeBtn')}</span>
                    </button>

                    <!-- Popover de Probabilidades -->
                    <div x-show="showProbModal" x-cloak @click.outside="showProbModal = false"
                      @keydown.escape.window="showProbModal = false"
                      data-protect-contrast="true"
                      x-transition:enter="transition cubic-bezier(0.16, 1, 0.3, 1) duration-200"
                      x-transition:enter-start="opacity-0 translate-y-2 scale-95"
                      x-transition:enter-end="opacity-100 translate-y-0 scale-100"
                      x-transition:leave="transition cubic-bezier(0.16, 1, 0.3, 1) duration-150"
                      x-transition:leave-start="opacity-100 translate-y-0 scale-100"
                      x-transition:leave-end="opacity-0 translate-y-2 scale-95"
                      class="absolute right-0 top-full mt-2 w-80 sm:w-96 p-4 rounded-xl bg-[#0b0e14]/95 backdrop-blur-2xl border border-white/20 shadow-2xl z-[99999] space-y-3 text-left"
                      style="background-color: var(--wiki-bg-canvas, #141720);">
                      <div class="flex items-center justify-between border-b border-white/10 pb-2.5">
                        <div class="flex items-center gap-2">
                          <i data-lucide="bar-chart-3" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
                          <div>
                            <h4 class="text-xs font-bold text-white font-mono tracking-wide uppercase m-0">${t('tabsCombat.power.physical.probModalTitle')}</h4>
                            <p class="text-[10px] text-slate-400 m-0">${t('tabsCombat.power.physical.probModalSubtitle')}</p>
                          </div>
                        </div>
                        <button type="button" @click="showProbModal = false"
                          class="text-slate-400 hover:text-white p-1 rounded hover:bg-white/10 transition-colors cursor-pointer">
                          <i data-lucide="x" class="w-3.5 h-3.5"></i>
                        </button>
                      </div>

                      <div class="divide-y divide-white/10 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                        <template x-for="r in $store.characters.getPowerRaritiesList()" :key="r.id">
                          <div class="py-2 first:pt-0.5 last:pb-0.5 space-y-1">
                            <div class="flex items-center justify-between text-xs">
                              <span class="font-bold flex items-center gap-1.5" :style="'color: ' + r.color + ';'">
                                <span class="w-2 h-2 rounded-full shrink-0" data-protect-circle data-protect-radius
                                  :style="'background-color: ' + r.color + ';'"></span>
                                <span class="font-mono uppercase text-[11px] tracking-wider" x-text="r.badge"></span>
                                <span class="text-white/80 font-mono text-[11px]" x-text="\`· \${r.label}\`"></span>
                              </span>
                              <span class="font-mono font-bold text-white text-xs tabular-nums" x-text="\`\${r.chancePercent}%\`"></span>
                            </div>
                            <div class="text-[10px] text-slate-400 font-mono" x-text="r.tierRangeLabel"></div>
                            <div class="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                              <div class="h-full rounded-full transition-all duration-300"
                                :style="'width: ' + r.chancePercent + '%; background-color: ' + r.color + ';'"></div>
                            </div>
                          </div>
                        </template>
                      </div>

                      <div class="pt-2 border-t border-white/10 text-[10.5px] text-slate-300 space-y-1">
                        <div class="flex items-start gap-1.5 text-amber-300 font-mono text-[10px]">
                          <i data-lucide="alert-triangle" class="w-3.5 h-3.5 shrink-0 mt-0.5"></i>
                          <span>${t('tabsCombat.power.physical.probModalWarning')}</span>
                        </div>
                        <p class="text-[10px] text-slate-400 leading-relaxed m-0">
                          ${t('tabsCombat.power.physical.probModalNote')}
                        </p>
                      </div>
                    </div>
                  </div>
                </header>

                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5 overflow-visible">
                  ${physicalAttrs.map(renderAttributeSelector).join('\n')}
                </div>
              </section>

              <!-- ──── TARJETA 2: DESGLOSE DE VELOCIDAD ──── -->
              <section class="form-card form-card-dropdown-host !p-5 sm:!p-6 space-y-4 relative !overflow-visible"
                style="border-left: 3px solid #10b981; clip-path: none; overflow: visible;">
                <header class="flex items-start justify-between gap-3 pb-3.5 border-b"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <div class="flex items-start gap-3 min-w-0">
                    <i data-lucide="zap" class="w-5 h-5 shrink-0 mt-0.5 text-emerald-400"></i>
                    <div class="min-w-0">
                      <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug text-emerald-400"
                        style="font-family: var(--font-wiki-heading, inherit);">
                        ${t('tabsCombat.power.speed.title')}
                      </h4>
                      <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                        ${t('tabsCombat.power.speed.subtitle')}
                      </p>
                    </div>
                  </div>
                  <span class="inline-flex items-center gap-1.5 text-[11px] font-mono opacity-75 shrink-0"
                    style="color: var(--wiki-text-muted);">
                    <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                      :style="countFilled(['speedTravel','speedCombat','speedReaction','speedAttack']) > 0 ? 'background: #10b981;' : 'background: rgba(255,255,255,0.2);'"></span>
                    <span class="tabular-nums" x-text="countFilled(['speedTravel','speedCombat','speedReaction','speedAttack']) + ' / 4'"></span>
                  </span>
                </header>

                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5 overflow-visible">
                  ${speedAttrs.map(renderAttributeSelector).join('\n')}
                </div>
              </section>

              <!-- ──── TARJETA 3: COGNICIÓN, COMBATE MARCIAL Y ENERGÍA ──── -->
              <section class="form-card form-card-dropdown-host !p-5 sm:!p-6 space-y-4 relative !overflow-visible"
                style="border-left: 3px solid #a855f7; clip-path: none; overflow: visible;">
                <header class="flex items-start justify-between gap-3 pb-3.5 border-b"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <div class="flex items-start gap-3 min-w-0">
                    <i data-lucide="brain-circuit" class="w-5 h-5 shrink-0 mt-0.5 text-purple-400"></i>
                    <div class="min-w-0">
                      <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug text-purple-300"
                        style="font-family: var(--font-wiki-heading, inherit);">
                        ${t('tabsCombat.power.cognition.title')}
                      </h4>
                      <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                        ${t('tabsCombat.power.cognition.subtitle')}
                      </p>
                    </div>
                  </div>
                  <span class="inline-flex items-center gap-1.5 text-[11px] font-mono opacity-75 shrink-0"
                    style="color: var(--wiki-text-muted);">
                    <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                      :style="((ps.iq || ps.intelligence ? 1 : 0) + (ps.biq ? 1 : 0) + (ps.stamina ? 1 : 0)) > 0 ? 'background: #a855f7;' : 'background: rgba(255,255,255,0.2);'"></span>
                    <span class="tabular-nums" x-text="((ps.iq || ps.intelligence ? 1 : 0) + (ps.biq ? 1 : 0) + (ps.stamina ? 1 : 0)) + ' / 3'"></span>
                  </span>
                </header>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-5 overflow-visible">
                  ${cognitionAttrs.map(renderAttributeSelector).join('\n')}
                </div>
              </section>

              <!-- ──── TARJETA 4: HAX, RESISTENCIAS E INMUNIDADES ──── -->
              <section class="form-card !p-5 sm:!p-6 space-y-5"
                style="border-left: 3px solid #38bdf8;">
                <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <div class="flex items-start gap-3 min-w-0">
                    <i data-lucide="shield-alert" class="w-5 h-5 shrink-0 mt-0.5 text-sky-400"></i>
                    <div class="min-w-0">
                      <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug text-sky-300"
                        style="font-family: var(--font-wiki-heading, inherit);">
                        ${t('tabsCombat.power.hax.title')}
                      </h4>
                      <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                        ${t('tabsCombat.power.hax.subtitle')}
                      </p>
                    </div>
                  </div>
                  <span class="text-[11px] font-mono opacity-75 shrink-0 tabular-nums"
                    style="color: var(--wiki-text-muted);"
                    x-text="$store.i18n.t('tabsCombat.power.hax.summaryCount', { hax: (ps.haxList || []).length, resistances: (ps.resistancesList || []).length })"></span>
                </header>

                <!-- Sub-bloque 1: Hax / Habilidades especiales -->
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <label class="form-label !mb-0 flex items-center gap-1.5 text-amber-300">
                      <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCombat.power.hax.haxLabel')}</span>
                    </label>
                    <div data-quick-chips="true" class="flex items-center gap-2 flex-wrap">
                      <template x-for="hx in haxPresets" :key="hx">
                        <button type="button" @click="toggleHaxPreset(hx)"
                          class="px-1.5 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer"
                          :style="hasHax(hx)
                            ? 'background: rgba(245,158,11,0.16); color: #fcd34d;'
                            : 'background: transparent; color: var(--wiki-text-muted, #94a3b8);'"
                          x-text="hx"></button>
                      </template>
                    </div>
                  </div>

                  <div class="flex items-center gap-2 flex-wrap">
                    <template x-for="(hx, idx) in (ps.haxList || [])" :key="hx + '-' + idx">
                      <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium"
                        style="background: rgba(245,158,11,0.14); color: #fcd34d;">
                        <span x-text="hx"></span>
                        <button type="button" @click="$store.characters.removeHaxTag(idx)"
                          class="opacity-65 hover:opacity-100 hover:text-rose-400 cursor-pointer leading-none"
                          title="${escapeHtmlAttr(t('tabsCombat.power.hax.removeHaxTitle'))}">&times;</button>
                      </span>
                    </template>

                    <div class="inline-flex items-center gap-1 border-b pb-0.5"
                      style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.22));">
                      <input type="text" x-model="ps.haxInput"
                        @keydown.enter.prevent="$store.characters.addHaxTag()"
                        placeholder="${escapeHtmlAttr(t('tabsCombat.power.hax.addHaxPlaceholder'))}"
                        class="no-multiline bg-transparent border-none text-xs w-40 focus:outline-none placeholder-white/35"
                        style="color: var(--wiki-text-main, #f1f5f9);" />
                      <button type="button" @click="$store.characters.addHaxTag()"
                        class="text-xs font-bold opacity-75 hover:opacity-100 cursor-pointer text-amber-300">+</button>
                    </div>
                  </div>
                </div>

                <!-- Sub-bloque 2: Resistencias e Inmunidades -->
                <div class="pt-4 border-t space-y-3" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));"
                  x-data="{ openPresets: false }">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <label class="form-label !mb-0 flex items-center gap-1.5 text-sky-300">
                      <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCombat.power.hax.resistancesLabel')}</span>
                    </label>
                    <button type="button" @click="openPresets = !openPresets"
                      class="wiki-flat-btn !py-1 !px-2 text-xs no-print">
                      <i data-lucide="list-filter" class="w-3.5 h-3.5 text-sky-400"></i>
                      <span x-text="openPresets ? $store.i18n.t('tabsCombat.power.hax.hideCatalog') : $store.i18n.t('tabsCombat.power.hax.showCatalog')"></span>
                      <i data-lucide="chevron-down" class="w-3 h-3 transition-transform" :class="openPresets ? 'rotate-180' : ''"></i>
                    </button>
                  </div>

                  <!-- Catálogo colapsable limpio (sin caja) -->
                  <div x-show="openPresets" x-collapse class="pt-2.5 border-t space-y-3"
                    style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                    <template x-for="cat in $store.app.powerOptions.resistancePresets" :key="cat.category">
                      <div class="space-y-1.5">
                        <span class="text-[10.5px] font-mono font-bold tracking-wide block"
                          :style="\`color: \${cat.color}\`" x-text="cat.category"></span>
                        <div class="flex flex-wrap gap-2">
                          <template x-for="item in cat.items" :key="item">
                            <button type="button" @click="$store.characters.toggleResistancePreset(item)"
                              class="text-[11px] px-1.5 py-0.5 rounded font-mono transition-all cursor-pointer inline-flex items-center gap-1"
                              :class="(ps.resistancesList || []).includes(item)
                                ? 'bg-sky-500/20 text-sky-200 font-semibold'
                                : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'">
                              <span x-text="(ps.resistancesList || []).includes(item) ? '−' : '+'" class="text-[10px]"></span>
                              <span x-text="item"></span>
                            </button>
                          </template>
                        </div>
                      </div>
                    </template>
                  </div>

                  <!-- Tags activos de resistencias + input inline -->
                  <div class="flex items-center gap-2 flex-wrap">
                    <template x-for="(res, index) in (ps.resistancesList || [])" :key="res + '-' + index">
                      <span class="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-medium">
                        <span x-text="res"></span>
                        <button type="button" @click="$store.characters.removeResistanceTag(index)"
                          class="opacity-65 hover:opacity-100 hover:text-rose-400 cursor-pointer leading-none"
                          title="${escapeHtmlAttr(t('tabsCombat.power.hax.removeResistanceTitle'))}">&times;</button>
                      </span>
                    </template>

                    <div class="inline-flex items-center gap-1 border-b pb-0.5"
                      style="border-color: var(--wiki-border-strong, rgba(255,255,255,0.22));">
                      <input type="text" x-model="ps.resistancesInput"
                        @keydown.enter.prevent="$store.characters.addResistanceTag()"
                        placeholder="${escapeHtmlAttr(t('tabsCombat.power.hax.addResistancePlaceholder'))}"
                        class="no-multiline bg-transparent border-none text-xs w-44 focus:outline-none placeholder-white/35"
                        style="color: var(--wiki-text-main, #f1f5f9);" />
                      <button type="button" @click="$store.characters.addResistanceTag()"
                        class="text-xs font-bold opacity-75 hover:opacity-100 cursor-pointer text-sky-300">+</button>
                    </div>
                  </div>

                  <div class="space-y-1.5 pt-1">
                    <label class="form-label !mb-0 text-xs">${t('tabsCombat.power.hax.notesLabel')}</label>
                    <textarea class="form-textarea min-h-[68px] text-xs" x-model="ps.resistancesNotes"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="${escapeHtmlAttr(t('tabsCombat.power.hax.notesPlaceholder'))}"></textarea>
                  </div>
                </div>
              </section>

              <!-- ──── TARJETA 5: DEBILIDADES CRÍTICAS Y VULNERABILIDADES ──── -->
              <section class="form-card !p-5 sm:!p-6 space-y-4"
                style="border-left: 3px solid #f43f5e;">
                <header class="flex items-start justify-between gap-3 pb-3.5 border-b"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <div class="flex items-start gap-3 min-w-0">
                    <i data-lucide="alert-triangle" class="w-5 h-5 shrink-0 mt-0.5 text-rose-400"></i>
                    <div class="min-w-0">
                      <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug text-rose-400"
                        style="font-family: var(--font-wiki-heading, inherit);">
                        ${t('tabsCombat.power.weaknesses.title')}
                      </h4>
                      <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                        ${t('tabsCombat.power.weaknesses.subtitle')}
                      </p>
                    </div>
                  </div>
                  <span class="inline-flex items-center gap-1.5 text-[11px] font-mono opacity-75 shrink-0"
                    style="color: var(--wiki-text-muted);">
                    <span class="w-1.5 h-1.5 rounded-full" data-protect-circle data-protect-radius
                      :style="countFilled(['weaknesses']) > 0 ? 'background: #f43f5e;' : 'background: rgba(255,255,255,0.2);'"></span>
                    <span x-text="countFilled(['weaknesses']) > 0 ? $store.i18n.t('tabsCombat.power.weaknesses.defined') : $store.i18n.t('tabsCombat.power.weaknesses.pending')"></span>
                  </span>
                </header>

                <textarea class="form-textarea min-h-[105px] text-xs leading-relaxed"
                  x-model="ps.weaknesses" @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('tabsCombat.power.weaknesses.placeholder'))}"></textarea>
              </section>

              <!-- ──── TARJETA 6: REGISTRO DE HAZAÑAS (FEAT LOG CON AUDITORÍA) ──── -->
              <section class="form-card !p-5 sm:!p-6 space-y-4"
                style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
                <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <div class="flex items-start gap-3 min-w-0">
                    <i data-lucide="scroll-text" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                    <div class="min-w-0">
                      <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                        style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                        ${t('tabsCombat.power.feats.title')}
                      </h4>
                      <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                        ${t('tabsCombat.power.feats.subtitle')}
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center gap-2.5 shrink-0">
                    <span x-show="(ps.feats || []).length > 0"
                      class="text-[11px] font-mono opacity-75 tabular-nums"
                      style="color: var(--wiki-text-muted);"
                      x-text="$store.i18n.t('tabsCombat.power.feats.count', { count: (ps.feats || []).length })"></span>
                    <button type="button" class="wiki-flat-btn is-primary !py-1 !px-2 text-xs no-print"
                      @click="$store.characters.addFeat(); $nextTick(() => window.lucide?.createIcons?.())">
                      <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCombat.power.feats.addBtn')}</span>
                    </button>
                  </div>
                </header>

                <!-- Lista plana y colapsable de Hazañas con semántica por auditoría -->
                <div x-show="(ps.feats || []).length > 0" class="divide-y"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                  <template x-for="(feat, index) in (ps.feats || [])" :key="feat.id">
                    <div class="py-3.5 first:pt-1 last:pb-0 space-y-3 group">
                      <!-- Cabecera colapsable de la hazaña -->
                      <div class="flex items-center justify-between gap-2.5 cursor-pointer select-none"
                        @click="toggleFeat(feat.id)">
                        <div class="flex items-center gap-2.5 min-w-0 flex-wrap">
                          <span class="w-2.5 h-2.5 rounded-full shrink-0" data-protect-circle data-protect-radius
                            :style="\`background: \${getAuditColor(feat.auditState)}; box-shadow: 0 0 7px \${getAuditColor(feat.auditState)};\`"></span>
                          <span class="text-sm font-semibold truncate" style="color: var(--wiki-text-main, #f1f5f9);"
                            x-text="feat.title?.trim() || $store.i18n.t('tabsCombat.power.feats.defaultTitle', { num: index + 1 })"></span>

                          <span class="text-[10.5px] font-mono font-semibold shrink-0"
                            :style="\`color: \${getAuditColor(feat.auditState)};\`"
                            x-text="getAuditLabel(feat.auditState)"></span>

                          <span x-show="feat.targetStat"
                            class="text-[10.5px] font-mono opacity-70 shrink-0"
                            style="color: var(--wiki-text-muted);"
                            x-text="'· ' + getTargetStatLabel(feat.targetStat)"></span>

                          <span x-show="feat.tier && String(feat.tier).trim()"
                            class="text-[10.5px] font-mono font-semibold shrink-0"
                            style="color: var(--wiki-accent, #C8AA6E);"
                            x-text="'· ' + feat.tier"></span>
                        </div>

                        <div class="flex items-center gap-1.5 shrink-0" @click.stop>
                          <a x-show="isValidHttpUrl(feat.link)" :href="feat.link" target="_blank" rel="noopener noreferrer"
                            class="inline-flex items-center gap-1 text-[10.5px] font-mono text-sky-300 hover:text-sky-200 hover:underline transition-colors"
                            title="${escapeHtmlAttr(t('tabsCombat.power.feats.evidenceTitle'))}">
                            <span>${t('tabsCombat.power.feats.evidence')}</span>
                            <i data-lucide="external-link" class="w-2.5 h-2.5"></i>
                          </a>

                          <button type="button" @click="$store.characters.removeFeat(feat.id)"
                            class="p-1 text-slate-400 hover:text-rose-400 opacity-60 group-hover:opacity-100 transition-all cursor-pointer"
                            title="${escapeHtmlAttr(t('tabsCombat.power.feats.deleteTitle'))}">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                          </button>

                          <button type="button" @click="toggleFeat(feat.id)"
                            class="p-1 text-slate-400 hover:text-white cursor-pointer"
                            :title="collapsedFeats[feat.id] ? $store.i18n.t('tabsCombat.power.feats.expandTitle') : $store.i18n.t('tabsCombat.power.feats.collapseTitle')">
                            <i data-lucide="chevron-down" class="w-4 h-4 transition-transform"
                              :class="collapsedFeats[feat.id] ? '' : 'rotate-180'"></i>
                          </button>
                        </div>
                      </div>

                      <!-- Cuerpo editable de la hazaña -->
                      <div x-show="!collapsedFeats[feat.id]"
                        class="pl-3.5 border-l-2 space-y-3"
                        :style="\`border-color: color-mix(in srgb, \${getAuditColor(feat.auditState)} 55%, transparent);\`">
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div class="md:col-span-3 space-y-1">
                            <label class="form-label !mb-0 text-xs">${t('tabsCombat.power.feats.titleLabel')}</label>
                            <input type="text" class="form-input text-xs font-medium" x-model="feat.title"
                              @input="$store.characters.scheduleAutoSave()"
                              placeholder="${escapeHtmlAttr(t('tabsCombat.power.feats.titlePlaceholder'))}" />
                          </div>

                          <div class="space-y-1">
                            <label class="form-label !mb-0 text-xs">${t('tabsCombat.power.feats.statLabel')}</label>
                            <select class="form-select text-xs" x-model="feat.targetStat"
                              @change="$store.characters.scheduleAutoSave()">
                              <option value="">${t('tabsCombat.power.feats.selectStat')}</option>
                              <option value="Attack Potency">${t('tabsCombat.power.feats.stats.ap')}</option>
                              <option value="Destructive Capacity">${t('tabsCombat.power.feats.stats.dc')}</option>
                              <option value="Striking Strength">${t('tabsCombat.power.feats.stats.strikingStrength')}</option>
                              <option value="Durability">${t('tabsCombat.power.feats.stats.durability')}</option>
                              <option value="Speed">${t('tabsCombat.power.feats.stats.speed')}</option>
                              <option value="Lifting Strength">${t('tabsCombat.power.feats.stats.liftingStrength')}</option>
                              <option value="Intelligence / IQ">${t('tabsCombat.power.feats.stats.iq')}</option>
                              <option value="Battle IQ / BIQ">${t('tabsCombat.power.feats.stats.biq')}</option>
                              <option value="Stamina">${t('tabsCombat.power.feats.stats.stamina')}</option>
                              <option value="Range">${t('tabsCombat.power.feats.stats.range')}</option>
                              <option value="Hax / Resistance">${t('tabsCombat.power.feats.stats.haxResistance')}</option>
                            </select>
                          </div>

                          <div class="space-y-1">
                            <label class="form-label !mb-0 text-xs">${t('tabsCombat.power.feats.tierLabel')}</label>
                            <input type="text" class="form-input text-xs" x-model="feat.tier"
                              @input="$store.characters.scheduleAutoSave()" placeholder="${escapeHtmlAttr(t('tabsCombat.power.feats.tierPlaceholder'))}" />
                          </div>

                          <div class="space-y-1">
                            <label class="form-label !mb-0 text-xs">${t('tabsCombat.power.feats.auditLabel')}</label>
                            <select class="form-select text-xs font-medium" x-model="feat.auditState"
                              :style="\`border-color: color-mix(in srgb, \${getAuditColor(feat.auditState)} 50%, transparent); color: \${getAuditColor(feat.auditState)};\`"
                              @change="$store.characters.scheduleAutoSave()">
                              <option value="consistent">${t('tabsCombat.power.feats.audit.consistent')}</option>
                              <option value="outlier">${t('tabsCombat.power.feats.audit.outlierOption')}</option>
                              <option value="anti-feat">${t('tabsCombat.power.feats.audit.antiFeat')}</option>
                            </select>
                          </div>
                        </div>

                        <div class="space-y-1">
                          <label class="form-label !mb-0 text-xs">${t('tabsCombat.power.feats.contextLabel')}</label>
                          <textarea class="form-textarea min-h-[72px] text-xs" x-model="feat.context"
                            @input="$store.characters.scheduleAutoSave()"
                            placeholder="${escapeHtmlAttr(t('tabsCombat.power.feats.contextPlaceholder'))}"></textarea>
                        </div>

                        <div class="space-y-1">
                          <label class="form-label !mb-0 text-xs">${t('tabsCombat.power.feats.linkLabel')}</label>
                          <input type="url" class="form-input text-xs font-mono" x-model="feat.link"
                            @input="$store.characters.scheduleAutoSave()" placeholder="https://..." />
                        </div>
                      </div>
                    </div>
                  </template>
                </div>

                <div x-show="!(ps.feats || []).length" class="py-8 text-center opacity-65 space-y-1.5"
                  style="color: var(--wiki-text-muted);">
                  <i data-lucide="ghost" class="w-7 h-7 mx-auto opacity-55"></i>
                  <p class="text-xs m-0">${t('tabsCombat.power.feats.empty')}</p>
                </div>
              </section>

            </div>
          </div>
`;
}
