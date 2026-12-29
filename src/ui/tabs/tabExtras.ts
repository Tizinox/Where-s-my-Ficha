/**
 * @file src/ui/tabs/tabExtras.ts
 * Pestaña Extras y Guía de Rol — Cabeceras con acento, chips de tropo/estética/dinámicas,
 * detector vivo de muestras HEX en moodboard, galería visual ilimitada y centro multimedia
 * interactivo (muestra de voz + playlist con reproductores embebidos).
 */

import { t } from '@core/i18n/index.ts';
import { escapeHtmlAttr } from '@ui/components/uiPrimitives';

function renderMediaEmbedPreview(urlExpr: string, metaExpr: string, titleExpr: string): string {
  return `
    <div x-data="{ lp: $store.characters.getExtrasLinkPreview(${urlExpr}, ${metaExpr}), playingYt: false }"
      x-effect="(() => {
        const nextUrl = ${urlExpr} || '';
        const nextMeta = ${metaExpr} || null;
        const prevUrl = lp?.url || '';
        lp = $store.characters.getExtrasLinkPreview(nextUrl, nextMeta);
        if (prevUrl !== lp.url) playingYt = false;
      })()"
      class="w-full">
      <template x-if="lp && lp.kind !== 'none'">
        <div class="w-full">
          <!-- Spotify embebido -->
          <template x-if="lp.kind === 'spotify'">
            <div class="rounded-xl overflow-hidden border"
              style="background: rgba(0,0,0,0.28); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <iframe :src="lp.embedSrc"
                class="w-full border-0 block"
                :class="lp.compactSpotify ? 'h-[80px]' : 'h-[152px]'"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"></iframe>
            </div>
          </template>

          <!-- YouTube / YouTube Music (miniatura HD + 1 clic para reproducir inline) -->
          <template x-if="lp.kind === 'youtube'">
            <div class="rounded-xl overflow-hidden border"
              style="background: rgba(0,0,0,0.32); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <template x-if="!playingYt">
                <div class="flex flex-col sm:flex-row items-stretch">
                  <button type="button" @click="playingYt = true"
                    class="relative w-full sm:w-44 aspect-video sm:aspect-auto sm:min-h-[96px] bg-black overflow-hidden shrink-0 group cursor-pointer border-0 p-0 text-left">
                    <img :src="lp.thumbnail" :alt="${titleExpr} || lp.title || 'YouTube'"
                      class="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-300" loading="lazy" />
                    <span class="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                      <span class="w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-transform group-hover:scale-110"
                        style="background: rgba(255, 0, 51, 0.92); color: #ffffff;">
                        <svg class="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                      </span>
                    </span>
                    <span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-black/75 text-white"
                      x-text="lp.provider"></span>
                  </button>
                  <div class="flex-1 min-w-0 px-3 py-2.5 flex items-center justify-between gap-2">
                    <div class="min-w-0 space-y-0.5">
                      <p class="text-xs font-semibold truncate m-0" style="color: var(--wiki-text-main, #f1f5f9);"
                        x-text="${titleExpr} || lp.title || $store.i18n.t('tabsCombat.extras.media.playVideoAudio')"></p>
                      <p class="text-[11px] truncate m-0 opacity-70" style="color: var(--wiki-text-muted, #94a3b8);"
                        x-text="lp.author ? (lp.author + ' · ' + lp.provider) : lp.host"></p>
                      <button type="button" @click="playingYt = true"
                        class="wiki-flat-btn !px-0 !py-0.5 text-[11px] font-mono mt-1"
                        style="color: var(--wiki-accent, #C8AA6E);">
                        <i data-lucide="play" class="w-3 h-3"></i>
                        <span>${t('tabsCombat.extras.media.playHere')}</span>
                      </button>
                    </div>
                    <a :href="lp.url" target="_blank" rel="noopener noreferrer"
                      class="wiki-flat-btn !p-1.5 shrink-0" title="${escapeHtmlAttr(t('tabsCombat.extras.media.openYoutubeTitle'))}">
                      <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                    </a>
                  </div>
                </div>
              </template>
              <template x-if="playingYt">
                <div class="w-full aspect-video max-h-[260px] bg-black">
                  <iframe :src="lp.embedSrc" class="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen loading="lazy"></iframe>
                </div>
              </template>
            </div>
          </template>

          <!-- Vocaroo embebido -->
          <template x-if="lp.kind === 'vocaroo'">
            <div class="rounded-xl overflow-hidden border p-1.5"
              style="background: rgba(0,0,0,0.28); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <iframe :src="lp.embedSrc" class="w-full h-[64px] border-0 block rounded-lg"
                allow="autoplay" loading="lazy"></iframe>
            </div>
          </template>

          <!-- SoundCloud embebido -->
          <template x-if="lp.kind === 'soundcloud'">
            <div class="rounded-xl overflow-hidden border"
              style="background: rgba(0,0,0,0.28); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <iframe :src="lp.embedSrc" class="w-full h-[116px] border-0 block" allow="autoplay" loading="lazy"></iframe>
            </div>
          </template>

          <!-- Vimeo embebido -->
          <template x-if="lp.kind === 'vimeo'">
            <div class="w-full aspect-video max-h-[260px] rounded-xl overflow-hidden border bg-black"
              style="border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <iframe :src="lp.embedSrc" class="w-full h-full border-0" allowfullscreen loading="lazy"></iframe>
            </div>
          </template>

          <!-- Audio directo (.mp3, .wav, .ogg, .m4a, .flac) -->
          <template x-if="lp.kind === 'audio'">
            <div class="rounded-xl border px-3 py-2 space-y-1.5"
              style="background: rgba(0,0,0,0.25); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <div class="flex items-center justify-between gap-2 text-[11px]">
                <span class="font-medium truncate flex items-center gap-1.5" style="color: var(--wiki-text-main, #f1f5f9);">
                  <i data-lucide="volume-2" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <span class="truncate" x-text="${titleExpr} || lp.title || $store.i18n.t('tabsCombat.extras.media.directAudio')"></span>
                </span>
                <a :href="lp.url" target="_blank" rel="noopener noreferrer"
                  class="wiki-flat-btn !p-1 shrink-0" title="${escapeHtmlAttr(t('tabsCombat.extras.media.openLinkTitle'))}">
                  <i data-lucide="external-link" class="w-3 h-3"></i>
                </a>
              </div>
              <audio controls :src="lp.embedSrc" class="w-full h-9"></audio>
            </div>
          </template>

          <!-- Enlace genérico / bookmark -->
          <template x-if="lp.kind === 'bookmark' || lp.kind === 'image'">
            <a :href="lp.url" target="_blank" rel="noopener noreferrer"
              class="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border transition-colors hover:bg-white/[0.04]"
              style="background: rgba(0,0,0,0.22); border-color: var(--wiki-border, rgba(255,255,255,0.1));">
              <div class="flex items-center gap-2.5 min-w-0">
                <img :src="lp.favicon" alt="" class="w-4 h-4 rounded-sm shrink-0" loading="lazy" />
                <div class="min-w-0">
                  <p class="text-xs font-medium truncate m-0" style="color: var(--wiki-text-main, #f1f5f9);"
                    x-text="${titleExpr} || lp.title || lp.provider || lp.host"></p>
                  <p class="text-[10.5px] font-mono truncate m-0 opacity-65" style="color: var(--wiki-text-muted, #94a3b8);"
                    x-text="lp.host"></p>
                </div>
              </div>
              <i data-lucide="external-link" class="w-3.5 h-3.5 shrink-0 opacity-70" style="color: var(--wiki-accent, #C8AA6E);"></i>
            </a>
          </template>
        </div>
      </template>
    </div>
  `;
}

export function renderTabExtras(): string {
  return `<!-- =========================================================
               PESTAÑA 10: EXTRAS Y GUÍA DE ROL (ESTILO B CON PERSONALIDAD)
               ========================================================= -->
          <div x-show="$store.app.currentTab === 'extras'" class="space-y-5" data-tab-section="extras"
            x-data="{
              galleryDragOver: false,
              tropePresets: [
                $store.i18n.t('tabsCombat.extras.presets.tropes.protagonist'),
                $store.i18n.t('tabsCombat.extras.presets.tropes.antihero'),
                $store.i18n.t('tabsCombat.extras.presets.tropes.mentor'),
                $store.i18n.t('tabsCombat.extras.presets.tropes.rival'),
                $store.i18n.t('tabsCombat.extras.presets.tropes.strategist'),
                $store.i18n.t('tabsCombat.extras.presets.tropes.loneWolf'),
                $store.i18n.t('tabsCombat.extras.presets.tropes.comicRelief'),
                $store.i18n.t('tabsCombat.extras.presets.tropes.tragic')
              ],
              aestheticPresets: [
                $store.i18n.t('tabsCombat.extras.presets.aesthetics.nocturnal'),
                $store.i18n.t('tabsCombat.extras.presets.aesthetics.gothic'),
                $store.i18n.t('tabsCombat.extras.presets.aesthetics.minimalist'),
                $store.i18n.t('tabsCombat.extras.presets.aesthetics.solar'),
                $store.i18n.t('tabsCombat.extras.presets.aesthetics.industrial'),
                $store.i18n.t('tabsCombat.extras.presets.aesthetics.melancholic'),
                $store.i18n.t('tabsCombat.extras.presets.aesthetics.vintage')
              ],
              rpPresets: [
                $store.i18n.t('tabsCombat.extras.presets.rp.slowBurn'),
                $store.i18n.t('tabsCombat.extras.presets.rp.enemiesToAllies'),
                $store.i18n.t('tabsCombat.extras.presets.rp.foundFamily'),
                $store.i18n.t('tabsCombat.extras.presets.rp.politicalDrama'),
                $store.i18n.t('tabsCombat.extras.presets.rp.action'),
                $store.i18n.t('tabsCombat.extras.presets.rp.sliceOfLife')
              ],
              trackTagPresets: [
                $store.i18n.t('tabsCombat.extras.presets.trackTags.mainTheme'),
                $store.i18n.t('tabsCombat.extras.presets.trackTags.combat'),
                $store.i18n.t('tabsCombat.extras.presets.trackTags.emotional'),
                $store.i18n.t('tabsCombat.extras.presets.trackTags.opening'),
                $store.i18n.t('tabsCombat.extras.presets.trackTags.ambient')
              ],
              newTrackTitle: '',
              newTrackUrl: '',
              newTrackTag: '',
              showLegacyPlaylistNotes: false,
              countFilled(keys) {
                const ex = $store.characters.active?.extras || {};
                return keys.filter(k => typeof ex[k] === 'string' && ex[k].trim().length > 0).length;
              },
              countMediaFilled() {
                const ex = $store.characters.active?.extras || {};
                let n = 0;
                if (typeof ex.voiceActor === 'string' && ex.voiceActor.trim()) n++;
                if (typeof ex.voiceUrl === 'string' && ex.voiceUrl.trim()) n++;
                const tracks = Array.isArray(ex.mediaTracks) ? ex.mediaTracks.length : 0;
                if (tracks > 0 || (typeof ex.playlist === 'string' && ex.playlist.trim())) n++;
                return n;
              },
              submitNewTrack() {
                const added = $store.characters.addExtrasMediaTrack(this.newTrackTitle, this.newTrackUrl, this.newTrackTag);
                if (added) {
                  this.newTrackTitle = '';
                  this.newTrackUrl = '';
                  this.newTrackTag = '';
                }
              },
              hasToken(fieldKey, token) {
                const raw = String($store.characters.active?.extras?.[fieldKey] || '');
                const parts = raw.split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
                return parts.includes(token.toLowerCase());
              },
              toggleToken(fieldKey, token) {
                const ex = $store.characters.active?.extras;
                if (!ex) return;
                const parts = String(ex[fieldKey] || '').split(',').map(p => p.trim()).filter(Boolean);
                const idx = parts.findIndex(p => p.toLowerCase() === token.toLowerCase());
                if (idx >= 0) parts.splice(idx, 1);
                else parts.push(token);
                ex[fieldKey] = parts.join(', ');
                $store.characters.scheduleAutoSave();
              },
              extractMoodHexes() {
                const raw = String($store.characters.active?.extras?.aestheticMoodboard || '');
                const matches = raw.match(/#[0-9a-fA-F]{6}\\b/g) || [];
                const seen = new Set();
                return matches.filter(hex => {
                  const u = hex.toUpperCase();
                  if (seen.has(u)) return false;
                  seen.add(u);
                  return true;
                }).slice(0, 8);
              },
              isValidHttpUrl(url) {
                return /^https?:\\/\\//i.test(String(url || '').trim());
              }
            }">

            <!-- ──── TARJETA 1: CONCEPTO CREATIVO E INSPIRACIÓN ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="lightbulb" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      ${t('tabsCombat.extras.concept.title')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCombat.extras.concept.subtitle')}
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['conceptInspirations','narrativeRoleTropes']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['conceptInspirations','narrativeRoleTropes']) + ' / 2'"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="layers" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCombat.extras.concept.inspirationsLabel')}
                  </label>
                  <textarea class="form-textarea text-xs min-h-[104px]" rows="4"
                    x-model="$store.characters.active.extras.conceptInspirations"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCombat.extras.concept.inspirationsPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-2">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="clapperboard" class="w-3.5 h-3.5 text-amber-300"></i> ${t('tabsCombat.extras.concept.tropesLabel')}
                  </label>
                  <textarea class="form-textarea text-xs min-h-[104px]" rows="4"
                    x-model="$store.characters.active.extras.narrativeRoleTropes"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCombat.extras.concept.tropesPlaceholder'))}"></textarea>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap pt-0.5">
                    <template x-for="tr in tropePresets" :key="tr">
                      <button type="button"
                        @click="toggleToken('narrativeRoleTropes', tr)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('narrativeRoleTropes', tr)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="tr"></button>
                    </template>
                  </div>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 2: RELIQUIAS, ESTÉTICA Y GALERÍA VISUAL ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="palette" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      ${t('tabsCombat.extras.aesthetic.title')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCombat.extras.aesthetic.subtitle')}
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="($store.characters.active?.extras?.gallery ?? []).length > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="$store.i18n.t('tabsCombat.extras.aesthetic.imageCount', { count: ($store.characters.active?.extras?.gallery ?? []).length })"></span>
                </span>
              </header>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
                <div class="space-y-2 pt-2.5 border-t-2 border-rose-400/50">
                  <label class="form-label !mb-0 flex items-center gap-1.5 text-rose-300">
                    <i data-lucide="heart" class="w-3.5 h-3.5"></i> ${t('tabsCombat.extras.aesthetic.sentimentalLabel')}
                  </label>
                  <textarea class="form-textarea text-xs min-h-[104px]" rows="4"
                    x-model="$store.characters.active.extras.sentimentalItems"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCombat.extras.aesthetic.sentimentalPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-2 pt-2.5 border-t-2" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 55%, transparent);">
                  <label class="form-label !mb-0 flex items-center gap-1.5">
                    <i data-lucide="palette" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCombat.extras.aesthetic.moodboardLabel')}
                  </label>
                  <textarea class="form-textarea text-xs min-h-[104px]" rows="4"
                    x-model="$store.characters.active.extras.aestheticMoodboard"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCombat.extras.aesthetic.moodboardPlaceholder'))}"></textarea>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap pt-0.5">
                    <template x-for="aes in aestheticPresets" :key="aes">
                      <button type="button"
                        @click="toggleToken('aestheticMoodboard', aes)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('aestheticMoodboard', aes)
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="aes"></button>
                    </template>
                  </div>

                  <!-- Muestras HEX detectadas automáticamente -->
                  <div x-show="extractMoodHexes().length > 0" class="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span class="text-[10px] font-mono opacity-60" style="color: var(--wiki-text-muted);">${t('tabsCombat.extras.aesthetic.detectedPalette')}</span>
                    <template x-for="hex in extractMoodHexes()" :key="hex">
                      <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono border border-white/15 bg-white/[0.04]"
                        style="color: var(--wiki-text-main, #f1f5f9);">
                        <span class="w-2.5 h-2.5 rounded-full border border-white/35 shrink-0" data-protect-circle data-protect-radius
                          :style="\`background: \${hex};\`"></span>
                        <span x-text="hex.toUpperCase()"></span>
                      </span>
                    </template>
                  </div>
                </div>
              </div>

              <!-- Galería de Referencia Visual (Sin límite, carga múltiple y arrastrar/soltar) -->
              <div class="pt-4 border-t space-y-3" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));"
                @dragover.prevent="galleryDragOver = true"
                @dragleave.self="galleryDragOver = false"
                @drop.prevent="galleryDragOver = false; $store.characters.uploadGalleryFiles($event.dataTransfer?.files)">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-2">
                    <i data-lucide="images" class="w-4 h-4" style="color: var(--wiki-accent, #C8AA6E);"></i>
                    <span class="text-xs font-semibold tracking-wide" style="color: var(--wiki-text-main, #f1f5f9);">${t('tabsCombat.extras.gallery.title')}</span>
                    <span class="text-[10.5px] font-mono opacity-60 hidden sm:inline" style="color: var(--wiki-text-muted);">${t('tabsCombat.extras.gallery.unlimited')}</span>
                  </div>
                  <div class="flex items-center gap-2.5">
                    <span x-show="($store.characters.active?.extras?.gallery ?? []).length > 0"
                      class="text-[11px] font-mono opacity-65 hidden md:inline" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCombat.extras.gallery.hint')}
                    </span>
                    <label for="gallery-upload" class="souls-btn !py-1 !px-2.5 text-xs no-print cursor-pointer">
                      <i data-lucide="image-plus" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCombat.extras.gallery.uploadBtn')}</span>
                    </label>
                  </div>
                </div>

                <input id="gallery-upload" type="file" accept="image/*" multiple class="hidden"
                  @change="$store.characters.uploadGalleryImage($event)" />

                <!-- Dropzone limpia a ancho completo cuando está vacía -->
                <label for="gallery-upload"
                  x-show="($store.characters.active?.extras?.gallery ?? []).length === 0"
                  class="gallery-dropzone-empty no-print"
                  :class="galleryDragOver ? 'is-dragover' : ''">
                  <i data-lucide="image-plus" class="w-7 h-7 opacity-80" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="space-y-0.5">
                    <div class="text-xs font-semibold" style="color: var(--wiki-text-main, #f1f5f9);">
                      ${t('tabsCombat.extras.gallery.dropTitle')}
                    </div>
                    <div class="text-[11px] opacity-70" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCombat.extras.gallery.dropDesc')}
                    </div>
                  </div>
                </label>

                <!-- Grid moderno cuando hay imágenes -->
                <div x-show="($store.characters.active?.extras?.gallery ?? []).length > 0" class="gallery-grid">
                  <template x-for="(img, imgIdx) in ($store.characters.active?.extras?.gallery ?? [])" :key="img.id">
                    <div class="gallery-cell group">
                      <div class="relative w-full h-48 flex items-center justify-center bg-black/35 overflow-hidden">
                        <img :src="img.dataUrl" :alt="img.caption || $store.i18n.t('tabsCombat.extras.gallery.imgAltFallback')"
                          @click="$store.app.openLightbox(img.dataUrl)" title="${escapeHtmlAttr(t('tabsCombat.extras.gallery.fullscreenTitle'))}"
                          class="gallery-img print-exact"
                          :class="(img.imageFit || 'contain') === 'cover' ? 'w-full h-full object-cover fit-cover' : 'max-h-full max-w-full w-auto h-auto object-contain fit-contain'" />

                        <!-- Controles flotantes visibles al pasar el cursor -->
                        <div class="absolute inset-x-2 top-2 flex items-center justify-between gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity z-10 no-print">
                          <div class="flex items-center gap-1">
                            <button type="button"
                              class="px-2 py-1 rounded-md bg-black/80 backdrop-blur-md text-[10px] font-medium border border-white/15 text-parchment-cream hover:text-accent-gold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              @click.stop="$store.characters.toggleGalleryImageFit(img.id)"
                              title="${escapeHtmlAttr(t('tabsCombat.extras.gallery.toggleFitTitle'))}">
                              <i :data-lucide="(img.imageFit || 'contain') === 'cover' ? 'minimize-2' : 'maximize-2'"
                                class="w-3 h-3"></i>
                              <span x-text="(img.imageFit || 'contain') === 'cover' ? $store.i18n.t('tabsCombat.extras.gallery.fitCover') : $store.i18n.t('tabsCombat.extras.gallery.fitContain')"></span>
                            </button>
                            <button type="button"
                              class="w-6 h-6 rounded-md bg-black/80 backdrop-blur-md border border-white/15 text-white/75 hover:text-white disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                              :disabled="imgIdx === 0"
                              @click.stop="$store.characters.moveGalleryImage(img.id, -1)"
                              title="${escapeHtmlAttr(t('tabsCombat.extras.gallery.moveLeftTitle'))}">
                              <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
                            </button>
                            <button type="button"
                              class="w-6 h-6 rounded-md bg-black/80 backdrop-blur-md border border-white/15 text-white/75 hover:text-white disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                              :disabled="imgIdx === (($store.characters.active?.extras?.gallery ?? []).length - 1)"
                              @click.stop="$store.characters.moveGalleryImage(img.id, 1)"
                              title="${escapeHtmlAttr(t('tabsCombat.extras.gallery.moveRightTitle'))}">
                              <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>

                          <button type="button" class="gallery-cell-remove"
                            @click.stop="$store.characters.removeGalleryImage(img.id)" title="${escapeHtmlAttr(t('tabsCombat.extras.gallery.removeTitle'))}">
                            <i data-lucide="x" class="w-3.5 h-3.5"></i>
                          </button>
                        </div>

                        <!-- Insignia discreta de peso / GIF -->
                        <span x-show="img.compressedKB || img.isGif"
                          class="absolute bottom-2 left-2 text-[9.5px] bg-black/75 backdrop-blur-sm text-white/80 px-1.5 py-0.5 rounded font-mono border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                          x-text="(img.isGif ? 'GIF · ' : '') + (img.compressedKB ? img.compressedKB + ' KB' : '')"></span>
                      </div>

                      <!-- Nota / título breve opcional -->
                      <div class="px-2.5 py-1.5 border-t" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                        <input type="text"
                          class="no-multiline w-full bg-transparent border-none text-[11.5px] focus:outline-none placeholder-white/30"
                          style="color: var(--wiki-text-main, #f1f5f9);"
                          x-model="img.caption"
                          @input="$store.characters.scheduleAutoSave()"
                          placeholder="${escapeHtmlAttr(t('tabsCombat.extras.gallery.captionPlaceholder'))}" />
                      </div>
                    </div>
                  </template>

                  <!-- Tarjeta para seguir añadiendo sin límite -->
                  <label for="gallery-upload" class="gallery-add-btn no-print"
                    :class="galleryDragOver ? 'is-dragover' : ''">
                    <i data-lucide="image-plus" class="w-6 h-6"></i>
                    <span class="text-xs font-semibold">${t('tabsCombat.extras.gallery.addMore')}</span>
                    <span class="text-[10.5px] opacity-65 font-normal">${t('tabsCombat.extras.gallery.addMoreHint')}</span>
                  </label>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 3: GUÍA DE ROL ESCRITO, DINÁMICAS Y TRIVIA ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-5"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="message-square" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      ${t('tabsCombat.extras.rp.title')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCombat.extras.rp.subtitle')}
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countFilled(['rpDynamicsShips','dialogueFormattingStyle','curiosities','secondaryLikes']) > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="countFilled(['rpDynamicsShips','dialogueFormattingStyle','curiosities','secondaryLikes']) + ' / 4'"></span>
                </span>
              </header>

              <!-- Dinámicas de rol con chips rápidos -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="form-label !mb-0 flex items-center gap-1.5 text-orange-300">
                    <i data-lucide="flame" class="w-3.5 h-3.5"></i> ${t('tabsCombat.extras.rp.dynamicsLabel')}
                  </label>
                  <div data-quick-chips="true" class="flex items-center gap-1 flex-wrap">
                    <template x-for="dyn in rpPresets" :key="dyn">
                      <button type="button"
                        @click="toggleToken('rpDynamicsShips', dyn)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-all cursor-pointer"
                        :style="hasToken('rpDynamicsShips', dyn)
                          ? 'background: rgba(249,115,22,0.18); border-color: rgba(249,115,22,0.55); color: #fdba74;'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="dyn"></button>
                    </template>
                  </div>
                </div>
                <textarea class="form-textarea text-xs" rows="2"
                  x-model="$store.characters.active.extras.rpDynamicsShips"
                  @input="$store.characters.scheduleAutoSave()"
                  placeholder="${escapeHtmlAttr(t('tabsCombat.extras.rp.dynamicsPlaceholder'))}"></textarea>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="space-y-1.5 pt-2.5 border-t-2" style="border-color: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 50%, transparent);">
                  <label class="form-label flex items-center gap-1.5">
                    <i data-lucide="type" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i> ${t('tabsCombat.extras.rp.dialogueLabel')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.extras.dialogueFormattingStyle"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCombat.extras.rp.dialoguePlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-sky-400/50">
                  <label class="form-label flex items-center gap-1.5 text-sky-300">
                    <i data-lucide="help-circle" class="w-3.5 h-3.5"></i> ${t('tabsCombat.extras.rp.curiositiesLabel')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.extras.curiosities"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCombat.extras.rp.curiositiesPlaceholder'))}"></textarea>
                </div>

                <div class="space-y-1.5 pt-2.5 border-t-2 border-emerald-400/50">
                  <label class="form-label flex items-center gap-1.5 text-emerald-400">
                    <i data-lucide="coffee" class="w-3.5 h-3.5"></i> ${t('tabsCombat.extras.rp.hobbiesLabel')}
                  </label>
                  <textarea class="form-textarea text-xs" rows="3"
                    x-model="$store.characters.active.extras.secondaryLikes"
                    @input="$store.characters.scheduleAutoSave()"
                    placeholder="${escapeHtmlAttr(t('tabsCombat.extras.rp.hobbiesPlaceholder'))}"></textarea>
                </div>
              </div>
            </section>

            <!-- ──── TARJETA 4: MULTIMEDIA, VOZ Y BANDA SONORA ──── -->
            <section class="form-card !p-5 sm:!p-6 space-y-6"
              style="border-left: 3px solid var(--wiki-accent, #C8AA6E);">
              <header class="flex items-start justify-between gap-3 pb-3.5 border-b flex-wrap" style="border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                <div class="flex items-start gap-3 min-w-0">
                  <i data-lucide="music" class="w-5 h-5 shrink-0 mt-0.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                  <div class="min-w-0">
                    <h4 class="text-base sm:text-[17px] font-bold tracking-tight m-0 leading-snug"
                      style="color: var(--wiki-accent, #C8AA6E); font-family: var(--font-wiki-heading, inherit);">
                      ${t('tabsCombat.extras.soundtrack.title')}
                    </h4>
                    <p class="text-xs m-0 mt-0.5 opacity-75" style="color: var(--wiki-text-muted, #94a3b8);">
                      ${t('tabsCombat.extras.soundtrack.subtitle')}
                    </p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0"
                  style="background: rgba(255,255,255,0.04); color: var(--wiki-text-muted, #94a3b8);">
                  <span class="w-1.5 h-1.5 rounded-full transition-colors"
                    :style="countMediaFilled() > 0 ? 'background: var(--wiki-accent, #C8AA6E);' : 'background: rgba(255,255,255,0.2);'"></span>
                  <span x-text="$store.i18n.t('tabsCombat.extras.soundtrack.trackCount', { count: $store.characters.active?.extras?.mediaTracks?.length || 0 })"></span>
                </span>
              </header>

              <!-- 1. VOZ Y DOBLAJE -->
              <div class="space-y-3">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <label class="form-label !mb-0 flex items-center gap-1.5">
                        <i data-lucide="mic" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                        <span>${t('tabsCombat.extras.soundtrack.voiceActorLabel')}</span>
                      </label>
                      <button type="button"
                        x-show="isValidHttpUrl($store.characters.active?.extras?.voiceActor)" x-cloak
                        @click="$store.characters.moveVoiceActorUrlToSample()"
                        class="wiki-flat-btn !px-1.5 !py-0.5 text-[10.5px] font-mono"
                        style="color: var(--wiki-accent, #C8AA6E);"
                        title="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.moveToSampleTitle'))}">
                        ${t('tabsCombat.extras.soundtrack.moveToSample')}
                      </button>
                    </div>
                    <input type="text" class="form-input text-xs"
                      x-model="$store.characters.active.extras.voiceActor"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.voiceActorPlaceholder'))}" />
                  </div>

                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <label class="form-label !mb-0 flex items-center gap-1.5">
                        <i data-lucide="volume-2" class="w-3.5 h-3.5 text-sky-300"></i>
                        <span>${t('tabsCombat.extras.soundtrack.voiceSampleLabel')}</span>
                      </label>
                      <a x-show="isValidHttpUrl($store.characters.active?.extras?.voiceUrl)" x-cloak
                        :href="$store.characters.active?.extras?.voiceUrl"
                        target="_blank" rel="noopener noreferrer"
                        class="wiki-flat-btn !px-1.5 !py-0.5 text-[10.5px] font-mono !text-sky-300">
                        <span>${t('tabsCombat.extras.soundtrack.open')}</span>
                        <i data-lucide="external-link" class="w-3 h-3"></i>
                      </a>
                    </div>
                    <input type="url" class="form-input text-xs font-mono"
                      x-model="$store.characters.active.extras.voiceUrl"
                      @input="$store.characters.scheduleAutoSave()"
                      @change="$store.characters.enrichExtrasVoiceMeta()"
                      @blur="$store.characters.enrichExtrasVoiceMeta()"
                      placeholder="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.voiceSamplePlaceholder'))}" />
                  </div>
                </div>

                <!-- Vista previa / reproductor en vivo de la muestra de voz -->
                <div x-show="isValidHttpUrl($store.characters.active?.extras?.voiceUrl)" x-cloak>
                  ${renderMediaEmbedPreview(
                    '$store.characters.active?.extras?.voiceUrl',
                    '$store.characters.active?.extras?.voiceMeta',
                    '$store.characters.active?.extras?.voiceActor',
                  )}
                </div>
              </div>

              <!-- 2. BANDA SONORA Y PLAYLIST INTERACTIVA -->
              <div class="pt-4 border-t space-y-4" style="border-color: var(--wiki-border, rgba(255,255,255,0.08));">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-2">
                    <i data-lucide="music" class="w-4 h-4" style="color: var(--wiki-accent, #C8AA6E);"></i>
                    <span class="text-xs font-semibold tracking-wide" style="color: var(--wiki-text-main, #f1f5f9);">
                      ${t('tabsCombat.extras.soundtrack.playlistTitle')}
                    </span>
                    <span class="text-[10.5px] font-mono opacity-60 hidden sm:inline" style="color: var(--wiki-text-muted);">
                      ${t('tabsCombat.extras.soundtrack.playlistSupported')}
                    </span>
                  </div>
                </div>

                <!-- Barra rápida para añadir tema o enlace -->
                <div class="p-3 rounded-xl border space-y-2.5 no-print"
                  style="background: var(--wiki-bg-elevated, rgba(255,255,255,0.025)); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                  <div class="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                    <input type="text" class="no-multiline form-input text-xs md:col-span-5"
                      x-model="newTrackTitle"
                      @keydown.enter.prevent="submitNewTrack()"
                      placeholder="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.newTitlePlaceholder'))}" />
                    <input type="url" class="no-multiline form-input text-xs font-mono md:col-span-5"
                      x-model="newTrackUrl"
                      @keydown.enter.prevent="submitNewTrack()"
                      placeholder="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.newUrlPlaceholder'))}" />
                    <button type="button" @click="submitNewTrack()"
                      :disabled="!newTrackTitle.trim() && !newTrackUrl.trim()"
                      class="souls-btn souls-btn-primary !py-2 !px-3 text-xs justify-center md:col-span-2 disabled:opacity-40 cursor-pointer">
                      <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                      <span>${t('tabsCombat.extras.soundtrack.addBtn')}</span>
                    </button>
                  </div>

                  <!-- Chips rápidos de contexto / etiqueta -->
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-[10px] font-mono opacity-60 mr-0.5" style="color: var(--wiki-text-muted);">${t('tabsCombat.extras.soundtrack.contextLabel')}</span>
                    <template x-for="tagOpt in trackTagPresets" :key="tagOpt">
                      <button type="button"
                        @click="newTrackTag = (newTrackTag === tagOpt ? '' : tagOpt)"
                        class="px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-colors cursor-pointer"
                        :style="newTrackTag === tagOpt
                          ? 'background: color-mix(in srgb, var(--wiki-accent, #C8AA6E) 22%, transparent); border-color: var(--wiki-accent, #C8AA6E); color: var(--wiki-text-main, #ffffff);'
                          : 'background: rgba(255,255,255,0.03); border-color: rgba(255,255,255,0.1); color: var(--wiki-text-muted, #94a3b8);'"
                        x-text="tagOpt"></button>
                    </template>
                  </div>
                </div>

                <!-- Lista de temas musicales -->
                <div x-show="($store.characters.active?.extras?.mediaTracks || []).length > 0" class="space-y-3">
                  <template x-for="(track, tIdx) in ($store.characters.active?.extras?.mediaTracks || [])" :key="track.id || tIdx">
                    <div class="p-3.5 rounded-xl border space-y-2.5"
                      style="background: rgba(0,0,0,0.2); border-color: var(--wiki-border, rgba(255,255,255,0.09));">
                      <!-- Cabecera editable del tema -->
                      <div class="flex items-center justify-between gap-2 flex-wrap">
                        <div class="flex items-center gap-2 min-w-0 flex-1">
                          <span class="text-[10px] font-mono opacity-50 shrink-0 w-5 text-center"
                            style="color: var(--wiki-text-muted);"
                            x-text="(tIdx + 1) + '.'"></span>
                          <input type="text"
                            class="no-multiline bg-transparent border-0 border-b border-transparent focus:border-[var(--wiki-accent,#C8AA6E)] text-xs font-semibold flex-1 min-w-[120px] py-0.5 focus:outline-none transition-colors"
                            style="color: var(--wiki-text-main, #f1f5f9);"
                            x-model="track.title"
                            @input="$store.characters.scheduleAutoSave()"
                            placeholder="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.trackTitlePlaceholder'))}" />
                          <input type="text"
                            class="no-multiline w-28 sm:w-32 bg-white/[0.04] border border-white/10 rounded-full px-2.5 py-0.5 text-[10.5px] font-mono text-center focus:outline-none focus:border-[var(--wiki-accent,#C8AA6E)] transition-colors"
                            style="color: var(--wiki-accent, #C8AA6E);"
                            x-model="track.tag"
                            @input="$store.characters.scheduleAutoSave()"
                            placeholder="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.trackTagPlaceholder'))}" />
                        </div>

                        <div class="flex items-center gap-0.5 shrink-0 no-print">
                          <button type="button" class="wiki-flat-btn !p-1 disabled:opacity-30"
                            :disabled="tIdx === 0"
                            @click="$store.characters.moveExtrasMediaTrack(track.id, -1)"
                            title="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.moveUpTitle'))}">
                            <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                          </button>
                          <button type="button" class="wiki-flat-btn !p-1 disabled:opacity-30"
                            :disabled="tIdx === (($store.characters.active?.extras?.mediaTracks?.length || 1) - 1)"
                            @click="$store.characters.moveExtrasMediaTrack(track.id, 1)"
                            title="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.moveDownTitle'))}">
                            <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                          </button>
                          <button type="button" class="wiki-flat-btn !p-1 !text-rose-400 hover:!text-rose-200"
                            @click="$store.characters.removeExtrasMediaTrack(track.id)"
                            title="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.removeTitle'))}">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                          </button>
                        </div>
                      </div>

                      <!-- Enlace editable del tema -->
                      <div class="flex items-center gap-2 no-print">
                        <i data-lucide="link" class="w-3 h-3 shrink-0 opacity-55" style="color: var(--wiki-text-muted);"></i>
                        <input type="url"
                          class="no-multiline w-full bg-transparent border-0 text-[11px] font-mono opacity-80 focus:opacity-100 focus:outline-none"
                          style="color: var(--wiki-text-muted, #94a3b8);"
                          x-model="track.url"
                          @input="$store.characters.scheduleAutoSave()"
                          @change="$store.characters.enrichExtrasTrackMeta(track)"
                          @blur="$store.characters.enrichExtrasTrackMeta(track)"
                          placeholder="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.trackUrlPlaceholder'))}" />
                      </div>

                      <!-- Reproductor / tarjeta multimedia en vivo -->
                      <div x-show="isValidHttpUrl(track.url)" x-cloak>
                        ${renderMediaEmbedPreview('track.url', 'track.meta', 'track.title')}
                      </div>
                    </div>
                  </template>
                </div>

                <!-- Estado vacío limpio -->
                <div x-show="($store.characters.active?.extras?.mediaTracks || []).length === 0"
                  class="py-5 text-center rounded-xl border border-dashed space-y-1 opacity-75"
                  style="border-color: var(--wiki-border, rgba(255,255,255,0.1)); color: var(--wiki-text-muted, #94a3b8);">
                  <i data-lucide="music" class="w-5 h-5 mx-auto opacity-60"></i>
                  <p class="text-xs m-0">${t('tabsCombat.extras.soundtrack.empty')}</p>
                </div>

                <!-- Notas libres / lista en texto plano (visible automáticamente si ya tenía datos previos) -->
                <div class="pt-1">
                  <button type="button"
                    x-show="!showLegacyPlaylistNotes && !($store.characters.active?.extras?.playlist || '').trim()"
                    @click="showLegacyPlaylistNotes = true"
                    class="wiki-flat-btn !px-0 !py-1 text-[11px] font-mono opacity-75 hover:opacity-100 no-print">
                    <i data-lucide="file-text" class="w-3.5 h-3.5"></i>
                    <span>${t('tabsCombat.extras.soundtrack.addNotesBtn')}</span>
                  </button>

                  <div x-show="showLegacyPlaylistNotes || Boolean(($store.characters.active?.extras?.playlist || '').trim())" x-cloak class="space-y-1.5">
                    <label class="form-label !mb-0 flex items-center gap-1.5 text-[11px] opacity-80">
                      <i data-lucide="file-text" class="w-3.5 h-3.5" style="color: var(--wiki-accent, #C8AA6E);"></i>
                      <span>${t('tabsCombat.extras.soundtrack.notesLabel')}</span>
                    </label>
                    <textarea class="form-textarea text-xs min-h-[76px]" rows="3"
                      x-model="$store.characters.active.extras.playlist"
                      @input="$store.characters.scheduleAutoSave()"
                      placeholder="${escapeHtmlAttr(t('tabsCombat.extras.soundtrack.notesPlaceholder'))}"></textarea>
                  </div>
                </div>
              </div>
            </section>

          </div>
`;
}
