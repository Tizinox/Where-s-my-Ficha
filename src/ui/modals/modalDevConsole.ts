/**
 * @file src/ui/modals/modalDevConsole.ts
 */

export function renderModalDevConsole(): string {
  return `<!-- ==============================================================
     CONSOLA DE COMANDOS — Terminal Flotante Integrada al Tema
     ============================================================== -->
<div id="dev-console-modal" class="fixed z-[999999] pointer-events-none transition-all duration-150" x-data
  :class="$store.devConsole.posX === null ? ($store.devConsole.windowSize === 'expanded' ? 'bottom-6 right-6 w-[95vw] max-w-[880px]' : 'bottom-6 right-6 w-[92vw] max-w-[660px]') : ($store.devConsole.windowSize === 'expanded' ? 'w-[95vw] max-w-[880px]' : 'w-[92vw] max-w-[660px]')"
  :style="$store.devConsole.posX !== null && $store.devConsole.posY !== null ? \`left: \${$store.devConsole.posX}px; top: \${$store.devConsole.posY}px; right: auto; bottom: auto; position: fixed;\` : ''"
  x-show="$store.devConsole.showModal" x-cloak
  @keydown.escape.window="if ($store.devConsole.showModal) $store.devConsole.closeModal()"
  x-transition:enter="transition ease-out duration-150"
  x-transition:enter-start="opacity-0 scale-95" x-transition:enter-end="opacity-100 scale-100"
  x-transition:leave="transition ease-in duration-120" x-transition:leave-start="opacity-100 scale-100"
  x-transition:leave-end="opacity-0 scale-95" role="region" aria-label="Consola de Comandos">

  <!-- Ventana flotante (Render diferido bajo demanda) -->
  <template x-if="$store.devConsole.showModal">
    <div
      data-protect-contrast="true"
      class="pointer-events-auto relative bg-[#07090e]/[0.98] border rounded-xl overflow-hidden flex flex-col text-slate-200 font-mono text-xs transition-all duration-150"
      :style="\`border-color: \${$store.app.hexToRgba($store.settings.accentColor || '#00F0FF', 0.45)}; box-shadow: \${$store.settings.disableGlowEffects ? '0 22px 60px rgba(0,0,0,0.92)' : \`0 22px 60px rgba(0,0,0,0.92), 0 0 28px \${$store.app.hexToRgba($store.settings.glowColor || $store.settings.accentColor || '#00F0FF', 0.16)}\`};\`">

      <!-- ──── 1. BARRA SUPERIOR (Arrastrable / Drag Handle) ──── -->
      <div @pointerdown="$store.devConsole.startDrag($event)"
        class="px-3.5 py-2 bg-[#05060a] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0 select-none cursor-grab active:cursor-grabbing"
        title="Mantén presionado y arrastra para mover la consola">

        <!-- Lado Izquierdo: Título, estado en vivo y pestañas -->
        <div class="flex items-center gap-2.5 flex-wrap">
          <h3 id="dev-console-title"
            class="font-title text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2"
            :style="\`color: \${$store.settings.accentColor || '#00F0FF'};\`">
            <span>CONSOLA</span>

            <button type="button" @click.stop="$store.devConsole.togglePauseLive()"
              :title="$store.devConsole.isLivePaused ? 'Transmisión pausada. Clic para reanudar' : 'Transmisión en vivo. Clic para pausar'"
              class="text-[9px] px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer transition-colors border"
              :class="$store.devConsole.isLivePaused ? 'bg-amber-500/15 text-amber-300 border-amber-500/40' : 'bg-white/5 text-slate-300 border-white/15 hover:text-white'">
              <span x-text="$store.devConsole.isLivePaused ? 'PAUSADO' : 'EN VIVO'"></span>
            </button>
          </h3>

          <!-- Selector de Modo / Pestañas de la Consola -->
          <div class="flex items-center bg-black/60 border border-white/10 rounded-md p-0.5 text-[10px]">
            <button type="button" @click="$store.devConsole.activeTab = 'terminal'"
              :class="$store.devConsole.activeTab === 'terminal' ? 'font-bold text-white bg-white/10' : 'text-slate-400 hover:text-white'"
              :style="$store.devConsole.activeTab === 'terminal' ? \`color: \${$store.settings.accentColor || '#00F0FF'};\` : ''"
              class="px-2 py-0.5 rounded transition-colors cursor-pointer">
              Terminal
            </button>
            <button type="button" @click="$store.devConsole.activeTab = 'logs'"
              :class="$store.devConsole.activeTab === 'logs' ? 'font-bold text-white bg-white/10' : 'text-slate-400 hover:text-white'"
              :style="$store.devConsole.activeTab === 'logs' ? \`color: \${$store.settings.accentColor || '#00F0FF'};\` : ''"
              class="px-2 py-0.5 rounded transition-colors cursor-pointer">
              Logs
            </button>
            <button type="button" @click="$store.devConsole.activeTab = 'all'"
              :class="$store.devConsole.activeTab === 'all' ? 'font-bold text-white bg-white/10' : 'text-slate-400 hover:text-white'"
              :style="$store.devConsole.activeTab === 'all' ? \`color: \${$store.settings.accentColor || '#00F0FF'};\` : ''"
              class="px-2 py-0.5 rounded transition-colors cursor-pointer">
              Todos
            </button>
          </div>
        </div>

        <!-- Lado Derecho: Controles de Ventana (texto limpio sin iconos SVG) -->
        <div class="flex items-center gap-1 text-[10px]">
          <button type="button" @click="$store.devConsole.clearLogs()" title="Limpiar historial de la consola"
            class="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 hover:text-rose-300 hover:border-rose-500/40 transition-colors font-bold cursor-pointer">
            Limpiar
          </button>

          <button type="button" @click="$store.devConsole.toggleWindowSize()"
            :title="$store.devConsole.windowSize === 'expanded' ? 'Reducir ancho de ventana' : 'Expandir ancho de ventana'"
            class="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
            x-text="$store.devConsole.windowSize === 'expanded' ? 'Compacto' : 'Ancho'">
          </button>

          <button type="button" @click="$store.devConsole.toggleMinimize()"
            :title="$store.devConsole.isMinimized ? 'Desplegar consola' : 'Minimizar consola'"
            class="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
            x-text="$store.devConsole.isMinimized ? 'Mostrar' : 'Minimizar'">
          </button>

          <button type="button" @click="$store.devConsole.closeModal()" title="Cerrar consola (Esc / Ctrl+K / Ctrl+\`)"
            class="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 hover:text-rose-300 hover:border-rose-500/40 transition-colors font-bold cursor-pointer">
            ×
          </button>
        </div>
      </div>

      <!-- ──── 2. BARRA DE ACCIONES RÁPIDAS (solo texto, pelado) ──── -->
      <div x-show="!$store.devConsole.isMinimized"
        class="px-3 py-1.5 bg-[#040508] border-b border-white/10 flex items-center gap-1.5 overflow-x-auto text-[10px] shrink-0 custom-scrollbar select-none">
        <span class="text-slate-500 text-[9px] uppercase font-bold shrink-0">Rápido:</span>
        <template x-for="action in $store.devConsole.quickActions" :key="action.cmd">
          <button type="button" @click="$store.devConsole.runQuickAction(action.cmd)"
            class="px-2 py-0.5 rounded bg-white/[0.04] hover:bg-white/10 border border-white/10 hover:border-white/25 text-slate-300 hover:text-white font-mono cursor-pointer shrink-0 transition-colors"
            :title="action.title"
            x-text="action.label">
          </button>
        </template>
      </div>

      <!-- ──── 3. BARRA DE CONTROL PARA EVENTOS y LOGS (Solo visible en modo logs o all) ──── -->
      <div x-show="!$store.devConsole.isMinimized && $store.devConsole.activeTab !== 'terminal'"
        class="px-3 py-1.5 bg-[#05070a] border-b border-white/5 flex flex-wrap items-center justify-between gap-2">
        <!-- Filtros por Severidad -->
        <div class="flex items-center bg-black/60 border border-white/10 rounded-md p-0.5 text-[10px]">
          <button type="button" @click="$store.devConsole.filter = 'ALL'"
            :class="$store.devConsole.filter === 'ALL' ? 'bg-white/15 text-white font-bold' : 'text-slate-400 hover:text-white'"
            class="px-1.5 py-0.5 rounded transition-colors cursor-pointer">
            TODOS
          </button>
          <button type="button" @click="$store.devConsole.filter = 'INFO'"
            :class="$store.devConsole.filter === 'INFO' ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-slate-400 hover:text-white'"
            class="px-1.5 py-0.5 rounded transition-colors cursor-pointer">
            INFO
          </button>
          <button type="button" @click="$store.devConsole.filter = 'WARN'"
            :class="$store.devConsole.filter === 'WARN' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-white'"
            class="px-1.5 py-0.5 rounded transition-colors cursor-pointer">
            AVISO
          </button>
          <button type="button" @click="$store.devConsole.filter = 'ERROR'"
            :class="$store.devConsole.filter === 'ERROR' ? 'bg-rose-500/20 text-rose-300 font-bold' : 'text-slate-400 hover:text-white'"
            class="px-1.5 py-0.5 rounded transition-colors cursor-pointer">
            ERROR
          </button>
        </div>

        <!-- Búsqueda con resaltado -->
        <div class="relative flex-1 min-w-[140px] max-w-[280px]">
          <input type="text" x-model="$store.devConsole.searchQuery"
            placeholder="Buscar eventos o registros..."
            class="w-full px-2.5 pr-6 py-0.5 bg-black/60 border border-white/10 rounded-md text-[10px] font-mono text-slate-200 placeholder:text-slate-500 focus:border-white/35 focus:bg-black/80 outline-none transition-colors" />
          <button type="button" x-show="$store.devConsole.searchQuery" @click="$store.devConsole.searchQuery = ''"
            class="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs cursor-pointer">
            ×
          </button>
        </div>

        <!-- Acciones de Exportación de Logs -->
        <div class="flex items-center gap-1 text-[9px] font-bold">
          <button type="button" @click="$store.devConsole.copyLogs()" title="Copiar logs completos al portapapeles"
            class="px-2 py-0.5 rounded bg-white/5 border border-white/15 text-slate-200 hover:bg-white/15 transition-colors cursor-pointer">
            COPIAR
          </button>
          <button type="button" @click="$store.devConsole.downloadLogs('log')" title="Descargar como .log"
            class="px-2 py-0.5 rounded bg-white/5 border border-white/15 text-slate-200 hover:bg-white/15 transition-colors cursor-pointer">
            .LOG
          </button>
          <button type="button" @click="$store.devConsole.downloadLogs('json')" title="Descargar como .json"
            class="px-2 py-0.5 rounded bg-white/5 border border-white/15 text-slate-200 hover:bg-white/15 transition-colors cursor-pointer">
            .JSON
          </button>
        </div>
      </div>

      <!-- Barra de Aviso si está en Pausa -->
      <div x-show="$store.devConsole.isLivePaused && $store.devConsole.pendingCountWhilePaused > 0"
        @click="$store.devConsole.togglePauseLive()"
        class="px-3 py-1 bg-amber-500/15 border-b border-amber-500/35 text-amber-300 text-[10px] font-mono flex items-center justify-between cursor-pointer hover:bg-amber-500/25 transition-colors select-none">
        <span>Transmisión en pausa (<strong x-text="$store.devConsole.pendingCountWhilePaused"></strong> eventos retenidos)</span>
        <span class="underline font-bold text-amber-200">REANUDAR</span>
      </div>

      <!-- ──── 4. CONTENEDOR PRINCIPAL DE REGISTROS Y SALIDAS (Oculto al minimizar) ──── -->
      <div x-show="!$store.devConsole.isMinimized" x-collapse>
        <div id="dev-console-logs-container"
          class="p-3.5 overflow-y-auto space-y-2 min-h-[240px] max-h-[46vh] bg-[#040609] text-[11px] font-mono leading-relaxed select-text custom-scrollbar">

          <!-- Estado inicial si la terminal está limpia (comandos clickeables) -->
          <template x-if="$store.devConsole.activeTab === 'terminal' && $store.devConsole.filteredLogs.length === 0">
            <div class="py-8 px-4 text-center space-y-3">
              <div class="space-y-1">
                <p class="text-sm font-bold font-title tracking-wider"
                  :style="\`color: \${$store.settings.accentColor || '#00F0FF'};\`">CONSOLA LISTA</p>
                <p class="text-[11px] text-slate-400 max-w-md mx-auto">
                  Escribe un comando abajo, usa TAB para autocompletar o haz clic en uno de inicio:
                </p>
              </div>
              <div class="flex flex-wrap justify-center gap-1.5 pt-1 text-[10px]">
                <button type="button" @click="$store.devConsole.runQuickAction('char')"
                  class="px-2.5 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white font-mono cursor-pointer transition-colors">char</button>
                <button type="button" @click="$store.devConsole.runQuickAction('ls')"
                  class="px-2.5 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white font-mono cursor-pointer transition-colors">ls</button>
                <button type="button" @click="$store.devConsole.runQuickAction('audit')"
                  class="px-2.5 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white font-mono cursor-pointer transition-colors">audit</button>
                <button type="button" @click="$store.devConsole.runQuickAction('backup')"
                  class="px-2.5 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white font-mono cursor-pointer transition-colors">backup</button>
                <button type="button" @click="$store.devConsole.runQuickAction('help')"
                  class="px-2.5 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white font-mono cursor-pointer transition-colors">help</button>
              </div>
            </div>
          </template>

          <!-- Bucle de Renderizado de Entradas -->
          <template x-for="log in $store.devConsole.filteredLogs" :key="log.id">
            <div>
              <!-- ── Separador de Sesión ── -->
              <template x-if="log.isSessionDivider">
                <div
                  class="py-1 px-3 rounded bg-white/[0.03] border border-dashed border-white/15 text-slate-400 font-mono text-[10px] text-center my-2 select-none font-bold tracking-wider"
                  x-text="log.message"></div>
              </template>

              <!-- ── Easter Egg Especial Desbloqueado ── -->
              <template x-if="log.level === 'EASTER_EGG'">
                <div
                  class="p-3 rounded-lg border bg-black/85 my-1.5 space-y-1.5 shadow-lg transition-all animate-fadeIn"
                  :style="'border-color: ' + $store.settings.accentColor + '; box-shadow: 0 0 16px ' + ($store.settings.activeGlowColor) + '40;'">
                  <div class="flex items-center justify-between">
                    <span
                      class="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded border"
                      :style="'color: ' + $store.settings.accentColor + '; border-color: ' + $store.settings.accentColor + '; background: rgba(' + $store.settings.rgbChannels + ', 0.15);'">
                      [ EASTER EGG UNLOCKED ]
                    </span>
                    <span class="text-[10px] text-slate-500 font-mono" x-text="\`[\${log.time}]\`"></span>
                  </div>
                  <p class="font-bold font-mono tracking-wide pl-1 text-sm"
                    :style="'color: ' + $store.settings.accentColor + ';'"
                    x-text="log.message"></p>
                </div>
              </template>

              <!-- ── Prompt Ingresado por el Usuario ── -->
              <template x-if="log.level === 'PROMPT'">
                <div
                  class="flex items-center gap-2 py-1 px-2.5 rounded bg-white/[0.04] border border-white/10 my-1 font-mono text-xs font-bold">
                  <span class="select-none" :style="\`color: \${$store.settings.accentColor || '#00F0FF'};\`">ficha:~$</span>
                  <span class="text-slate-100" x-text="log.message.replace(/^>\\s*/, '')"></span>
                  <span class="text-[9px] text-slate-500 ml-auto font-normal" x-text="\`[\${log.time}]\`"></span>
                </div>
              </template>

              <!-- ── Salida de Comando de Texto (CMD_OUTPUT / CMD_SUCCESS) ── -->
              <template x-if="log.level === 'CMD_OUTPUT' || log.level === 'CMD_SUCCESS'">
                <div
                  class="p-2.5 rounded bg-black/70 border border-white/10 my-1 font-mono text-[11px] text-slate-200 whitespace-pre-wrap leading-relaxed select-text border-l-2"
                  :style="\`border-left-color: \${$store.settings.accentColor || '#00F0FF'};\`">
                  <span x-text="log.message"></span>
                </div>
              </template>

              <!-- ── Entrada Estándar de Log del Sistema (INFO, WARN, ERROR) ── -->
              <template
                x-if="!log.isSessionDivider && log.level !== 'EASTER_EGG' && log.level !== 'PROMPT' && log.level !== 'CMD_OUTPUT' && log.level !== 'CMD_SUCCESS'">
                <div
                  class="border-b border-white/5 font-mono group hover:bg-white/[0.03] px-2 py-1 rounded transition-colors cursor-pointer select-text"
                  @click="$store.devConsole.toggleLogExpansion(log)"
                  :title="'Clic para ' + (log.isExpanded ? 'ocultar' : 'ver') + ' detalles técnicos y stack trace'">

                  <div class="flex items-start justify-between gap-2 w-full">
                    <div class="flex items-start gap-1.5 min-w-0 flex-1">
                      <span class="text-slate-500 text-[10px] shrink-0 select-none"
                        x-text="log.isExpanded ? 'v' : '>'"></span>

                      <span class="text-slate-500 text-[10px] shrink-0 font-mono" x-text="\`[\${log.time}]\`"></span>

                      <!-- Severity Badge -->
                      <span
                        class="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase shrink-0 tracking-wider font-mono"
                        :class="{
                          'bg-cyan-950/80 text-cyan-300 border border-cyan-800/40': log.level === 'INFO',
                          'bg-amber-950/80 text-amber-300 border border-amber-800/40': log.level === 'WARN',
                          'bg-rose-950/80 text-rose-300 border border-rose-800/40': log.level === 'ERROR'
                        }" x-text="\`[\${log.level === 'WARN' ? 'AVISO' : log.level}]\`">
                      </span>

                      <!-- Badge de Contador de Logs Repetidos -->
                      <template x-if="log.count > 1">
                        <span
                          class="px-1.5 py-0.2 rounded-full bg-white/10 text-slate-200 border border-white/20 text-[9px] font-mono font-bold shrink-0"
                          x-text="'(x' + log.count + ')'"
                          :title="'Este evento se disparó ' + log.count + ' veces'"></span>
                      </template>

                      <!-- Mensaje de Log con Resaltado en Vivo -->
                      <span class="break-words font-mono text-[11px] min-w-0 flex-1 leading-snug" :class="{
                          'text-cyan-100/90': log.level === 'INFO',
                          'text-amber-200': log.level === 'WARN',
                          'text-rose-200 font-semibold': log.level === 'ERROR'
                        }" x-html="$store.devConsole.getHighlightedMessage(log)">
                      </span>
                    </div>

                    <!-- Botón de Reportar Error -->
                    <div class="flex items-center gap-1 shrink-0">
                      <template x-if="log.level === 'ERROR'">
                        <button type="button" @click.stop="$store.devConsole.reportError(log)"
                          class="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500 hover:text-white border border-rose-500/50 text-rose-300 text-[9px] font-mono font-bold uppercase transition-colors shrink-0 cursor-pointer"
                          title="Copia automáticamente un reporte de error formateado al portapapeles">
                          Reportar
                        </button>
                      </template>
                    </div>
                  </div>

                  <!-- Acordeón de Detalles Técnicos / Stack Trace Completo -->
                  <div x-show="log.isExpanded" x-collapse @click.stop class="mt-2 pl-4 pr-1 space-y-1.5">
                    <div
                      class="p-2.5 rounded bg-black/90 border border-white/15 text-[10px] space-y-1.5 shadow-inner">
                      <div class="flex items-center justify-between text-slate-400 border-b border-white/10 pb-1">
                        <span class="font-bold text-slate-200">Detalle Técnico / Stack Trace:</span>
                        <button type="button" @click.stop="$store.devConsole.copySingleLog(log)"
                          class="text-[9px] text-slate-300 hover:text-white hover:underline cursor-pointer">
                          Copiar detalle
                        </button>
                      </div>
                      <pre
                        class="whitespace-pre-wrap break-words text-slate-300 font-mono text-[10px] max-h-44 overflow-y-auto select-text custom-scrollbar leading-relaxed bg-black/40 p-1.5 rounded border border-white/5"
                        x-html="$store.devConsole.getHighlightedDetails(log)"></pre>
                    </div>
                  </div>

                </div>
              </template>
            </div>
          </template>

          <template x-if="$store.devConsole.filteredLogs.length === 0 && $store.devConsole.activeTab !== 'terminal'">
            <div class="text-center py-8 text-slate-500 italic font-mono">
              No hay registros disponibles para el filtro o búsqueda seleccionada.
            </div>
          </template>
        </div>

        <!-- ──── 5. SUGERENCIAS DE AUTOCOMPLETADO CLI (Comandos + Argumentos Reales) ──── -->
        <div x-show="$store.devConsole.commandSuggestions.length > 0" x-transition
          class="px-3 py-1.5 bg-[#030508] border-t border-white/10 flex items-center gap-1.5 overflow-x-auto text-[10px] shrink-0 custom-scrollbar select-none">
          <span class="text-slate-500 text-[9px] uppercase font-bold shrink-0">TAB:</span>
          <template x-for="sug in $store.devConsole.commandSuggestions" :key="sug.fullValue || sug.cmd">
            <button type="button" @click="$store.devConsole.applySuggestion(sug)"
              class="px-2 py-0.5 rounded bg-white/[0.05] hover:bg-white/15 border border-white/15 text-slate-200 hover:text-white font-mono font-bold flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
              :style="\`border-color: \${$store.app.hexToRgba($store.settings.accentColor || '#00F0FF', 0.35)}; color: \${$store.settings.accentColor || '#00F0FF'};\`"
              :title="sug.desc">
              <span x-text="sug.cmd"></span>
              <span class="text-slate-500 font-normal text-[8px]" x-show="sug.params" x-text="sug.params"></span>
            </button>
          </template>
        </div>

        <!-- ──── 6. PROMPT DE ENTRADA INTERACTIVO CLI ──── -->
        <div class="px-3.5 py-2.5 bg-[#020305] border-t border-white/15 flex items-center gap-2 shrink-0">
          <span class="font-mono font-bold select-none text-xs shrink-0"
            :style="\`color: \${$store.settings.accentColor || '#00F0FF'};\`">ficha:~$</span>
          <input type="text" id="dev-cli-input" x-model="$store.devConsole.commandInput"
            @keydown.tab="$store.devConsole.handleTabAutocomplete($event)"
            @keydown.enter.prevent="$store.devConsole.executeCommand($store.devConsole.commandInput)"
            @keydown.arrow-up.prevent="$store.devConsole.navigateHistory('up')"
            @keydown.arrow-down.prevent="$store.devConsole.navigateHistory('down')"
            placeholder="Escribe un comando (ej: char, ls, go tierlist, tab skills, audit, help)..."
            class="flex-1 bg-transparent text-slate-100 font-mono text-xs outline-none placeholder:text-slate-600 border-none focus:ring-0 p-0" />
          <button type="button" @click="$store.devConsole.executeCommand($store.devConsole.commandInput)"
            class="px-3 py-1 rounded border text-[10px] font-mono font-bold transition-colors cursor-pointer select-none shrink-0"
            :style="\`background-color: \${$store.app.hexToRgba($store.settings.accentColor || '#00F0FF', 0.16)}; border-color: \${$store.app.hexToRgba($store.settings.accentColor || '#00F0FF', 0.5)}; color: \${$store.settings.accentColor || '#00F0FF'};\`">
            Ejecutar
          </button>
        </div>

        <!-- ──── 7. FOOTER CON CONTADORES Y AUTO-SCROLL ──── -->
        <div
          class="px-3 py-1.5 bg-[#05060a] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 font-mono shrink-0 select-none">
          <div class="flex items-center gap-2">
            <span>Historial: <strong class="text-slate-200" x-text="$store.devConsole.logs.length"></strong>/120</span>
            <span class="text-[9px] text-slate-600 hidden sm:inline">· TAB autocompletar · ↑↓ historial · Esc cerrar · Ctrl+K</span>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" @click="$store.devConsole.resetPosition()" x-show="$store.devConsole.posX !== null"
              class="text-[9px] text-slate-300 hover:text-white underline cursor-pointer">
              Restablecer Posición
            </button>
            <button type="button" @click="$store.devConsole.autoScroll = !$store.devConsole.autoScroll"
              :class="$store.devConsole.autoScroll ? 'bg-white/10 border-white/25 text-slate-200' : 'bg-white/[0.03] border-white/10 text-slate-500 hover:text-white'"
              class="px-2 py-0.5 rounded border text-[9px] font-mono transition-colors cursor-pointer"
              :title="$store.devConsole.autoScroll ? 'Clic para pausar el desplazamiento automático' : 'Clic para reanudar el desplazamiento automático'">
              Auto-Scroll: <strong x-text="$store.devConsole.autoScroll ? 'ACTIVO' : 'PAUSADO'"></strong>
            </button>
          </div>
        </div>

      </div>

    </div>
  </template>
</div>
`;
}
