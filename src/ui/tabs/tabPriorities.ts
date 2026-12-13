/**
 * @file src/ui/tabs/tabPriorities.ts
 * Pestaña Prioridades y Metas — Estilo B con personalidad: cabeceras con acento y progreso,
 * barra viva de hitos secundarios, chips rápidos de urgencia/jerarquía/reacción y semántica visual.
 */

export function renderTabPriorities(): string {
  return `<!-- =========================================================
           PESTAÑA 6: PRIORIDADES Y METAS (ESTILO B CON PERSONALIDAD)
           ========================================================= -->
          <div x-show="$store.app.currentTab === 'priorities'" class="space-y-5" data-tab-section="priorities"
            x-data="{
              urgencyPresets: ['Inmediata', 'Plazo límite', 'Corto plazo', 'Largo plazo', 'Sin apuro', 'Meta de vida'],
              hierarchyPresets: ['Familia', 'Deber', 'Honor', 'Supervivencia', 'Verdad', 'Libertad', 'Poder', 'Amor'],
              failurePresets: ['Plan B metódico', 'Adaptación fría', 'Autocrítica severa', 'Impulso / Furia', 'Aislamiento', 'Negación', 'Revancha'],
              countFilled(keys) {
                const p = $store.characters.active?.priorities || {};
                return keys.filter(k => typeof p[k] === 'string' && p[k].trim().length > 0).length;
              },
              hasToken(fieldKey, token, sep = ',') {
                const raw = String($store.characters.active?.priorities?.[fieldKey] || '');
                const parts = raw.split(sep === '>' ? />/ : /,/).map(p => p.trim().toLowerCase()).filter(Boolean);
                return parts.includes(token.toLowerCase());
              },
              toggleToken(fieldKey, token, sep = ',') {
                const p = $store.characters.active?.priorities;
                if (!p) return;
                const joiner = sep === '>' ? ' > ' : ', ';
                const parts = String(p[fieldKey] || '').split(sep === '>' ? />/ : /,/).map(v => v.trim()).filter(Boolean);
                const idx = parts.findIndex(v => v.toLowerCase() === token.toLowerCase());
                if (idx >= 0) parts.splice(idx, 1);
                else parts.push(token);
                p[fieldKey] = parts.join(joiner);
                $store.characters.scheduleAutoSave();
              },
              goalStats() {
                const list = $store.characters.active?.priorities?.secondaryGoals || [];
                const total = list.length;
                const completed = list.filter(g => g.status === 'completed').length;
                const inProgress = list.filter(g => g.status === 'in_progress').length;
                const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                return { total, completed, inProgress, pct };
              },
              goalDotColor(status) {
                if (status === 'completed') return '#10b981';
                if (status === 'in_progress') return '#38bdf8';
                if (status === 'abandoned') return '#f43f5e';
                return '#f59e0b';
              }
            }">

            <!-- ──── TARJETA 1: METAS, AMBICIÓN E HITOS ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="target" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Metas, ambición e hitos
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      El norte principal que persigue, su urgencia y los pasos intermedios en camino.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['mainGoal','wantVsNeed','timeHorizonUrgency','victoryFantasy']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['mainGoal','wantVsNeed','timeHorizonUrgency','victoryFantasy']) + ' / 4'"></span>
                </span>
              </header>

              <!-- Objetivo Principal destacado editorialmente -->
              <div class="pl-3.5 border-l-2 space-y-1.5" style="border-color: var(--wiki-accent, #C8AA6E);">
                <label class="form-label flex items-center gap-1.5 font-semibold" style="color: var(--wiki-accent, #C8AA6E);">
                  <i data-lucide="crosshair" class="w-4 h-4"></i> Objetivo principal / Meta cumbre
                </label>
                <input type="text"
                  class="form-input text-sm font-medium"
                  x-model="$store.characters.active.priorities.mainGoal"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="La meta definitiva que organiza su vida o su arco actual..." />
              </div>

              <!-- Horizonte temporal con chips de urgencia rápidos -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5 text-amber-300">
                    <i data-lucide="hourglass" class="w-3.5 h-3.5"></i> Horizonte temporal y urgencia
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="preset in urgencyPresets" :key="preset">
                      <button type="button"
                        @click="toggleToken('timeHorizonUrgency', preset)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('timeHorizonUrgency', preset)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="preset"></button>
                    </template>
                  </div>
                </div>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.priorities.timeHorizonUrgency"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Marca un ritmo arriba o detalla si tiene un plazo concreto, cuenta regresiva o paciencia infinita..."></textarea>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 50%, transparent);">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="split" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Deseo vs. Necesidad (Want vs. Need)
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.priorities.wantVsNeed"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Lo que cree querer conscientemente frente a lo que realmente necesita..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-emerald-400/50">
                  <label class="form-label flex items-center gap-1.5 text-emerald-400">
                    <i data-lucide="trophy" class="w-3.5 h-3.5"></i> Fantasía de victoria / Recompensa
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.priorities.victoryFantasy"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Cómo imagina su vida, paz o gloria el día en que lo consiga..."></textarea>
                </div>
              </div>

              <!-- Objetivos Secundarios con barra de progreso viva y atajos semánticos -->
              <div class="pt-4 border-t space-y-3" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-2.5 flex-wrap">
                    <label class="form-label !mb-0 flex items-center gap-1.5 font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
                      <i data-lucide="list-checks" class="w-4 h-4" style="color: var(--wiki-accent, #C8AA6E);"></i> Objetivos secundarios e hitos
                    </label>
                    <span x-show="goalStats().total > 0"
                      class="text-[10.5px] font-mono px-2 py-0.5 rounded-full"
                      style="background: rgba(255,255,255,0.05); color: var(--wiki-text-muted);"
                      x-text="goalStats().completed + ' / ' + goalStats().total + ' cumplidos'"></span>
                  </div>
                  <button type="button"
                    class="souls-btn souls-btn-primary !py-1 !px-2.5 text-xs"
                    @click="$store.characters.addSecondaryGoal('in_progress'); $nextTick(() => window.lucide?.createIcons?.())">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span>Añadir objetivo</span>
                  </button>
                </div>

                <!-- Mini barra de progreso de objetivos -->
                <div x-show="goalStats().total > 0" class="w-full h-1.5 rounded-full overflow-hidden" style="background: rgba(255,255,255,0.07);">
                  <div class="h-full rounded-full transition-all duration-300"
                    :style="\`width: \${goalStats().pct}%; background: linear-gradient(90deg, var(--wiki-accent, #C8AA6E), #10b981);\`"></div>
                </div>

                <!-- Lista plana con indicadores semánticos -->
                <div x-show="($store.characters.active?.priorities?.secondaryGoals || []).length > 0"
                  class="divide-y" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                  <template x-for="(goal, idx) in ($store.characters.active?.priorities?.secondaryGoals || [])"
                    :key="goal.id || idx">
                    <div class="flex items-center gap-2.5 py-2.5 first:pt-1 group">
                      <span class="w-2 h-2 rounded-full shrink-0 transition-colors"
                        :style="\`background: \${goalDotColor(goal.status)}; box-shadow: 0 0 7px \${goalDotColor(goal.status)};\`"></span>

                      <button type="button"
                        class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase transition-all shrink-0 cursor-pointer"
                        :class="{
                          'bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/35': goal.status === 'in_progress',
                          'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35': goal.status === 'completed',
                          'bg-amber-500/15 text-accent-gold border border-amber-500/35': goal.status === 'pending' || !goal.status,
                          'bg-rose-500/15 text-rose-400 border border-rose-500/35': goal.status === 'abandoned'
                        }" @click="$store.characters.cycleSecondaryGoalStatus(goal.id)"
                        :title="'Clic para rotar estado. Actual: ' + (goal.status || 'pending')">
                        <span x-show="goal.status === 'in_progress'">En curso</span>
                        <span x-show="goal.status === 'completed'">Cumplido</span>
                        <span x-show="goal.status === 'pending' || !goal.status">Pendiente</span>
                        <span x-show="goal.status === 'abandoned'">Descartado</span>
                      </button>

                      <input type="text" class="form-input text-xs flex-1 transition-opacity"
                        :class="goal.status === 'completed' ? 'line-through opacity-70' : (goal.status === 'abandoned' ? 'opacity-50' : '')"
                        x-model="goal.text"
                        @input="$store.characters.scheduleAutoSave()"
                        placeholder="Describe este objetivo secundario o hito..." />

                      <div class="flex items-center gap-0.5 opacity-45 group-hover:opacity-100 transition-opacity shrink-0">
                        <button type="button"
                          class="p-1 text-ink-slate hover:text-white disabled:opacity-25 transition-colors cursor-pointer"
                          :disabled="idx === 0" @click="$store.characters.reorderSecondaryGoals(idx, idx - 1)"
                          title="Mover arriba">
                          <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button"
                          class="p-1 text-ink-slate hover:text-white disabled:opacity-25 transition-colors cursor-pointer"
                          :disabled="idx === ($store.characters.active?.priorities?.secondaryGoals?.length - 1)"
                          @click="$store.characters.reorderSecondaryGoals(idx, idx + 1)" title="Mover abajo">
                          <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button"
                          class="p-1 text-ink-slate hover:text-rose-400 transition-colors cursor-pointer"
                          @click="$store.characters.removeSecondaryGoal(goal.id)" title="Eliminar objetivo">
                          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                      </div>
                    </div>
                  </template>
                </div>

                <!-- Estado vacío con atajos de 1 clic -->
                <div x-show="!$store.characters.active?.priorities?.secondaryGoals || $store.characters.active?.priorities?.secondaryGoals?.length === 0"
                  class="py-3 text-center space-y-2.5">
                  <p class="text-xs m-0 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                    Sin hitos secundarios todavía. Añade uno directamente con su estado inicial:
                  </p>
                  <div class="flex items-center justify-center gap-2 flex-wrap">
                    <button type="button"
                      @click="$store.characters.addSecondaryGoal('in_progress'); $nextTick(() => window.lucide?.createIcons?.())"
                      class="px-3 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                      style="background: rgba(56,189,248,0.12); border-color: rgba(56,189,248,0.4); color: #38bdf8;">
                      + Meta en curso
                    </button>
                    <button type="button"
                      @click="$store.characters.addSecondaryGoal('pending'); $nextTick(() => window.lucide?.createIcons?.())"
                      class="px-3 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                      style="background: rgba(245,158,11,0.12); border-color: rgba(245,158,11,0.4); color: #fbbf24;">
                      + Hito pendiente
                    </button>
                    <button type="button"
                      @click="$store.characters.addSecondaryGoal('completed'); $nextTick(() => window.lucide?.createIcons?.())"
                      class="px-3 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer hover:brightness-110"
                      style="background: rgba(16,185,129,0.12); border-color: rgba(16,185,129,0.4); color: #34d399;">
                      + Logro cumplido
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 2: MOTOR INTERNO Y CONFLICTO ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="compass" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Motor interno y conflicto activo
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Lo que enciende su voluntad, lo que teme perder y el dilema que lo presiona hoy.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['deepMotivation','greatestFear','currentConflict']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['deepMotivation','greatestFear','currentConflict']) + ' / 3'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2 border-amber-400/50">
                  <label class="form-label flex items-center gap-1.5 text-amber-300">
                    <i data-lucide="flame" class="w-3.5 h-3.5"></i> Motivación profunda
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.priorities.deepMotivation"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="La razón de fondo que lo mueve a levantarse y seguir adelante..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-rose-500/50">
                  <label class="form-label flex items-center gap-1.5 text-rose-400">
                    <i data-lucide="shield-alert" class="w-3.5 h-3.5"></i> Mayor temor / Lo que evita
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.priorities.greatestFear"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Aquello que más teme perder, repetir o enfrentar..."></textarea>
                </div>
              </div>

              <div class="pl-3.5 border-l-2 border-orange-400/65 space-y-1.5">
                <label class="form-label flex items-center gap-1.5 text-orange-300">
                  <i data-lucide="swords" class="w-3.5 h-3.5"></i> Conflicto actual y dilema activo
                </label>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.priorities.currentConflict"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="El problema o encrucijada principal que enfrenta en este momento..."></textarea>
              </div>
            </section>

            <!-- ──── TARJETA 3: LÍMITES, LEALTADES Y JERARQUÍA ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="scale" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Límites de sacrificio, lealtades y jerarquía
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Qué está dispuesto a pagar, a quién responde primero y cómo decide cuando todo choca.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['sacrificeLine','maxLoyalty','conflictHierarchy']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['sacrificeLine','maxLoyalty','conflictHierarchy']) + ' / 3'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2 border-amber-400/50">
                  <label class="form-label flex items-center gap-1.5 text-amber-300">
                    <i data-lucide="heart-handshake" class="w-3.5 h-3.5"></i> Línea de sacrificio
                  </label>
                  <textarea class="form-textarea text-xs" rows="2"
                    x-model="$store.characters.active.priorities.sacrificeLine"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Qué estaría dispuesto a sacrificar por su meta..."></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-sky-400/50">
                  <label class="form-label flex items-center gap-1.5 text-sky-300">
                    <i data-lucide="shield" class="w-3.5 h-3.5"></i> Lealtad máxima
                  </label>
                  <textarea class="form-textarea text-xs" rows="2"
                    x-model="$store.characters.active.priorities.maxLoyalty"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="Persona, causa o promesa que pone por encima de todo..."></textarea>
                </div>
              </div>

              <!-- Escala de jerarquía con constructor rápido en cadena (>) -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="git-merge" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> Escala de jerarquía en conflicto
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="val in hierarchyPresets" :key="val">
                      <button type="button"
                        @click="toggleToken('conflictHierarchy', val, '>')"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('conflictHierarchy', val, '>')
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="val"></button>
                    </template>
                  </div>
                </div>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.priorities.conflictHierarchy"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Pulsa valores arriba en orden de importancia (ej. Familia > Deber > Supervivencia) o escríbelo libremente..."></textarea>
              </div>
            </section>

            <!-- ──── TARJETA 4: REACCIÓN AL FRACASO ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-4"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="alert-octagon" class="w-5 h-5 shrink-0 mt-0.5 text-rose-400"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      Reacción al fracaso y contingencia
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      Respuesta emocional y táctica cuando el plan colapsa o pierde lo que buscaba.
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['failureReaction']) > 0 ? 'background: #10b981;' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['failureReaction']) > 0 ? 'Definido' : 'Pendiente'"></span>
                </span>
              </header>

              <div class="space-y-2">
                <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                  <span class="text-[10px] font-mono opacity-55 mr-1" style="color: var(--wiki-text-muted);">Reacción típica:</span>
                  <template x-for="react in failurePresets" :key="react">
                    <button type="button"
                      @click="toggleToken('failureReaction', react)"
                      class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                      :style="hasToken('failureReaction', react)
                        ? 'background: rgba(244,63,94,0.18); border-color: rgba(244,63,94,0.55); color: #fda4af;'
                        : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                      x-text="react"></button>
                  </template>
                </div>
                <textarea class="form-textarea text-xs" rows="3"
                  x-model="$store.characters.active.priorities.failureReaction"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="Cómo reacciona psicológicamente y qué hace cuando un plan sale mal o sus metas colapsan..."></textarea>
              </div>
            </section>

          </div>
`;
}
