/**
 * store/characters.js
 * Alpine.store('characters') — Orquestador modular de gestión de personajes con persistencia Dexie.js (IndexedDB).
 *
 * Módulos desacoplados:
 * - schema.js: Esquemas canónicos, valores iniciales, defaults y validaciones de estructura.
 * - undo.js: Historial de sesión en memoria con pool de deduplicación de imágenes Base64.
 * - folders.js: Gestión de carpetas, agrupación y Drag y Drop.
 * - media.js: Carga de avatares, báneres, fondos, recortes e identidades visuales.
 * - steam.js: Marcos animados de Steam, avatares, vitrina de insignias y estilo de bordes.
 * - submodels.js: Habilidades, Armas, Galería, Relaciones, Facciones, Power-Scaling y Ejes.
 */

import { db, runMigrationIfNecessary } from '@core/db/dexie.ts';
import {
  dehydrateMediaBlobs,
  hydrateMediaBlobs,
  applyObjectUrlSwapsInPlace,
  replaceObjectUrlsWithRefsSync,
  rehydrateBlobsToDataUrls,
  migrateInlineMediaToBlobs,
  clearAllMediaBlobs
} from '@core/db/mediaBlobStore.ts';
import { ls } from '@core/db/storage.ts';
import { DEFAULT_TIERS, STORAGE_KEY as TIERLIST_STORAGE_KEY } from '@features/tierlist/constants.js';
import { sanitizeCharacterData } from '@core/rich-text/textFormatterEngine.js';
import {
  exportCharacterJSON,
  exportAllCharactersJSON,
  exportAllCharactersZip,
  exportFolderCharactersJSON,
  buildFolderJSONString,
  importCharacterJSON,
  importBackupZipArchive,
} from '@features/export/exportEngine.js';
import { isAllowedBackupArchiveName } from '@features/export/backupZipEngine.ts';
import {
  getDefaultPersonalityAxes,
  getDefaultStyle,
  getDefaultVisualSettings,
  createEmptyCharacter,
  getTierRank,
  ensureCharacterDefaults
} from './schema.js';
import { createUndoMethods } from './undo.js';
import { createFolderMethods } from './folders.js';
import { createMediaMethods } from './media.js';
import { createSteamMethods } from './steam.js';
import { createSubmodelMethods } from './submodels.js';
import { createCustomTabMethods } from './customTabs.js';
import { createUnifiedLayoutMethods } from './unifiedLayout.ts';
import { flattenStudioFields } from './customStudioCatalog.ts';
import {
  SHEET_TYPE_META,
  normalizeSheetType,
  getOppositeSheetType,
  getSheetConversionSummary,
  convertCharacterSheetData
} from './sheetConverter.ts';

// Re-exportar funciones de esquema para retrocompatibilidad total con cualquier módulo externo
export {
  getDefaultPersonalityAxes,
  getDefaultStyle,
  getDefaultVisualSettings,
  createEmptyCharacter,
  getTierRank,
  ensureCharacterDefaults
};

// ── Registro del store ───────────────────────────────────────────────────────
export function registerCharactersStore(Alpine) {
  Alpine.store('characters', {
    list: [],               // Array de personajes en memoria
    activeId: null,         // ID del personaje activo
    loading: true,
    createSheetModalOpen: false,
    sheetConverterModal: {
      isOpen: false,
      charId: null,
      targetType: 'classic'
    },
    renameTarget: null,     // { id, name } para modal de renombre
    deleteTarget: null,     // ID para confirmación de borrado
    deleteCountdown: 0,     // Segundos de protección anti-missclick
    _deleteTimer: null,

    // ── Selección Múltiple y Operaciones en Lote en Dashboard ───────
    selectedIds: [],
    lastSelectedId: null,
    deleteBatchModalOpen: false,
    deleteBatchCountdown: 0,
    _deleteBatchTimer: null,

    // ── Previsualización antes de Importar (JSON Preview Modal) ───────
    jsonPreview: {
      isOpen: false,
      sourceName: '',
      isRoster: false,
      isFolderBackup: false,
      folderInfo: null,
      char: null,
      characters: [],
      folders: [],
      exportedAt: null,
      existingMatch: null,
      rawJSON: '',
      showRaw: false,
      copiedRaw: false,
      rosterImportMode: 'merge', // 'merge' | 'replace'
      appBundle: null,
      hasAppBundle: false,
      includeAppBundle: true,
      confirmingReplace: false,
      manualInputOpen: false,
      manualInputText: '',
      zipVerified: false,
      zipMediaCount: 0,
    },
    isExportingBackup: false,
    isVerifyingBackup: false,
    backupExportModal: {
      isOpen: false,
      includeCharacters: true,
      includeFolders: true,
      includeConfig: true,
      includeKits: true,
      includeTierLists: true,
      includeEmojis: true,
    },

    openBackupExportModal() {
      this.backupExportModal = {
        isOpen: true,
        includeCharacters: true,
        includeFolders: true,
        includeConfig: true,
        includeKits: true,
        includeTierLists: true,
        includeEmojis: true,
      };
      if (typeof window !== 'undefined' && window.lucide) {
        setTimeout(() => window.lucide.createIcons(), 40);
      }
    },

    closeBackupExportModal() {
      this.backupExportModal.isOpen = false;
    },

    setBackupExportAll(checked) {
      const val = Boolean(checked);
      this.backupExportModal.includeCharacters = val;
      this.backupExportModal.includeFolders = val;
      this.backupExportModal.includeConfig = val;
      this.backupExportModal.includeKits = val;
      this.backupExportModal.includeTierLists = val;
      this.backupExportModal.includeEmojis = val;
    },

    async confirmBackupZipExport() {
      const opts = {
        includeCharacters: Boolean(this.backupExportModal.includeCharacters),
        includeFolders: Boolean(this.backupExportModal.includeFolders),
        includeConfig: Boolean(this.backupExportModal.includeConfig),
        includeKits: Boolean(this.backupExportModal.includeKits),
        includeTierLists: Boolean(this.backupExportModal.includeTierLists),
        includeEmojis: Boolean(this.backupExportModal.includeEmojis),
      };
      const anySelected = Object.values(opts).some(Boolean);
      if (!anySelected) {
        Alpine.store('app')?.toast?.('Marca al menos una categoría para exportar.', 'warning');
        return;
      }
      const ok = await this.exportAllJSON(opts);
      if (ok) {
        this.closeBackupExportModal();
      }
    },

    // ── Estado de Auto-Guardado Inteligente y Persistencia Reactiva ─────────
    saveStatus: 'saved',    // 'idle' | 'pending' | 'saving' | 'saved' | 'error'
    hasPendingChanges: false,
    lastSavedTime: Date.now(),
    saveError: null,
    _idleSaveTimer: null,
    _autoSaveIntervalTimer: null,
    _isSaving: false,

    // Intervalo de guardado automático: 30000ms (30 segundos por defecto)
    autoSaveIntervalMs: Number(ls.get('superficha_autosave_interval', 30000)) || 30000,
    autoSaveIdleMs: 1200,   // 1.2s de inactividad de escritura para persistir silenciosamente

    get autoSaveIntervalLabel() {
      const ms = this.autoSaveIntervalMs;
      if (ms === 0) return 'Solo Manual';
      if (ms === 15000) return 'Cada 15s';
      if (ms === 30000) return 'Cada 30s';
      if (ms === 60000) return 'Cada 1 min';
      if (ms === 120000) return 'Cada 2 min';
      return `${ms / 1000}s`;
    },

    setAutoSaveInterval(intervalMs) {
      this.autoSaveIntervalMs = Number(intervalMs);
      ls.set('superficha_autosave_interval', intervalMs);
      this.restartAutoSaveInterval();
      const label = this.autoSaveIntervalLabel;
      Alpine.store('app')?.toast(`Intervalo de auto-guardado: ${label}`, 'info');
    },

    restartAutoSaveInterval() {
      if (this._autoSaveIntervalTimer) {
        clearInterval(this._autoSaveIntervalTimer);
        this._autoSaveIntervalTimer = null;
      }
      if (this.autoSaveIntervalMs > 0) {
        this._autoSaveIntervalTimer = setInterval(() => {
          if (this.hasPendingChanges && this.active && !this.active.isLocked && !this._isSaving) {
            // Safety net: persistir durante idle time del navegador si está disponible para no colisionar
            if ('requestIdleCallback' in window) {
              window.requestIdleCallback(() => {
                if (this.hasPendingChanges && this.active && !this.active.isLocked && !this._isSaving) {
                  this._saveActive(false);
                }
              }, { timeout: 2000 });
            } else {
              this._saveActive(false);
            }
          }
        }, this.autoSaveIntervalMs);
      }
    },

    // ── Recordatorio de Backup (7 Días) ──────────────────────────────
    lastJsonExportTimestamp: (() => {
      const stored = ls.get('superficha_last_export_timestamp', null);
      if (stored === null || stored === undefined || stored === '' || stored === 0 || stored === '0') {
        const now = Date.now();
        ls.set('superficha_last_export_timestamp', now);
        return now;
      }
      return Number(stored) || Date.now();
    })(),

    lastManualBackupTimestamp: Number(ls.get('superficha_last_manual_backup_ts', 0)) || 0,

    getLastBackupLabel() {
      if (!this.lastManualBackupTimestamp) {
        return 'Aún no has descargado una copia completa';
      }
      return `Última copia: ${this.formatDate(this.lastManualBackupTimestamp)}`;
    },

    getFullBackupSummary() {
      const settingsStore = Alpine.store('settings');
      const emojisStore = Alpine.store('customEmojis');
      const tierlistStore = Alpine.store('tierlist');
      return {
        chars: Array.isArray(this.list) ? this.list.length : 0,
        folders: Array.isArray(this.folders) ? this.folders.length : 0,
        kits: Array.isArray(settingsStore?.customThemeKits) ? settingsStore.customThemeKits.length : 0,
        tierlists: Array.isArray(tierlistStore?.lists) ? tierlistStore.lists.length : 0,
        emojis: Array.isArray(emojisStore?.list) ? emojisStore.list.length : 0,
      };
    },

    get isBackupRecommended() {
      if (this.list.length === 0) return false;
      if (!this.lastJsonExportTimestamp) return false;
      const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
      return (Date.now() - this.lastJsonExportTimestamp) > SEVEN_DAYS_MS;
    },

    // ── Modo de Vista del Panel de Personajes ('grid' | 'banner') ────
    rosterViewMode: ls.get('superficha_roster_view_mode', 'grid'),

    setRosterViewMode(mode) {
      this.rosterViewMode = mode;
      ls.set('superficha_roster_view_mode', mode);
    },

    // ── Integración de Submódulos Desacoplados ───────────────────────
    ...createUndoMethods(),
    ...createFolderMethods(),
    ...createMediaMethods(),
    ...createSteamMethods(),
    ...createSubmodelMethods(),
    ...createCustomTabMethods(),
    ...createUnifiedLayoutMethods(),

    // ── Paginación y Filtros de Lista de Personajes ──────────────────
    itemsPerPage: 9,
    currentPage: 1,
    searchQuery: '',
    filterFavorite: ls.get('superficha_filter_favorite', 'false') === 'true',
    tierFilter: 'all',
    classFilter: 'all',
    sortBy: 'updatedAt',

    setFilterFavorite(val) {
      this.filterFavorite = Boolean(val);
      ls.set('superficha_filter_favorite', this.filterFavorite ? 'true' : 'false');
      this.currentPage = 1;
    },

    toggleFilterFavorite() {
      this.setFilterFavorite(!this.filterFavorite);
    },

    clearDashboardFilters() {
      this.searchQuery = '';
      this.filterFavorite = false;
      ls.set('superficha_filter_favorite', 'false');
      this.tierFilter = 'all';
      this.classFilter = 'all';
      this.sortBy = 'updatedAt';
      this.currentPage = 1;
    },

    formatDate(timestamp) {
      if (!timestamp) return 'Reciente';
      try {
        const d = new Date(timestamp);
        return d.toLocaleDateString('es-ES', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      } catch {
        return 'Reciente';
      }
    },

    get availableTiers() {
      const tiers = new Set();
      this.list.forEach(c => {
        if (c.powerScaling?.tier && typeof c.powerScaling.tier === 'string' && c.powerScaling.tier.trim()) {
          tiers.add(c.powerScaling.tier.trim());
        }
      });
      return Array.from(tiers).sort();
    },

    get availableClasses() {
      const classes = new Set();
      this.list.forEach(c => {
        const cls = (c.basics?.role || '').trim();
        if (cls) {
          classes.add(cls);
        }
      });
      return Array.from(classes).sort();
    },

    // ── Motor de Búsqueda Transversal Profunda ───────────────────
    getSearchMatch(char, rawQuery) {
      if (!char || !rawQuery || typeof rawQuery !== 'string' || !rawQuery.trim()) {
        return { matched: true, subfieldTag: null };
      }
      const q = rawQuery.toLowerCase().trim();

      // 1. Identidad Principal
      const name = (char.name || '').toLowerCase();
      const fullName = (char.basics?.fullName || '').toLowerCase();
      const alias = (char.basics?.alias || '').toLowerCase();
      const nickname = (char.basics?.nickname || '').toLowerCase();
      const race = (char.basics?.race || '').toLowerCase();
      const role = (char.basics?.role || '').toLowerCase();
      const alignment = (char.basics?.alignment || '').toLowerCase();

      if (name.includes(q) || fullName.includes(q) || alias.includes(q) || nickname.includes(q) || race.includes(q) || role.includes(q) || alignment.includes(q)) {
        return { matched: true, subfieldTag: null };
      }

      // 2. Cuerpo, Biometría y Expresión Física
      const eyes = (char.body?.eyeColor || '').toLowerCase();
      const hair = (char.body?.hairColor || '').toLowerCase();
      const skin = (char.body?.skinColor || '').toLowerCase();
      const height = (char.body?.height || '').toLowerCase();
      const weight = (char.body?.weight || '').toLowerCase();
      const build = (char.body?.build || '').toLowerCase();
      const posture = (char.body?.postureBodyLanguage || '').toLowerCase();
      const scent = (char.body?.scentAroma || '').toLowerCase();
      const face = (char.body?.facialExpression || '').toLowerCase();
      const phenotype = (char.body?.speciesPhenotype || '').toLowerCase();
      const condition = (char.body?.physicalCondition || '').toLowerCase();
      const aura = (char.body?.presenceAura || '').toLowerCase();
      const voice = (char.body?.voice || '').toLowerCase();
      const style = (char.body?.clothingStyle || '').toLowerCase();
      const physDesc = (char.body?.physicalDescription || '').toLowerCase();
      const mods = (char.body?.bodyModifications || '').toLowerCase();
      const accessories = (char.body?.notableAccessories || '').toLowerCase();

      if (eyes.includes(q) || hair.includes(q) || skin.includes(q) || height.includes(q) || weight.includes(q) ||
          build.includes(q) || posture.includes(q) || scent.includes(q) || face.includes(q) || phenotype.includes(q) ||
          condition.includes(q) || aura.includes(q) || voice.includes(q) || style.includes(q) || physDesc.includes(q) ||
          mods.includes(q) || accessories.includes(q)) {
        return { matched: true, subfieldTag: `Cuerpo ➔ Biometría / Apariencia` };
      }

      // 3. Mente, Personalidad y Sanidad
      const mindSummary = (char.mind?.personalitySummary || '').toLowerCase();
      const virtues = (char.mind?.virtues || '').toLowerCase();
      const flaws = (char.mind?.flaws || '').toLowerCase();
      const traumas = (char.mind?.fobiasTraumas || '').toLowerCase();
      const defense = (char.mind?.defenseMechanisms || '').toLowerCase();
      const triggers = (char.mind?.triggers || '').toLowerCase();
      const habits = (char.mind?.habitsCompulsions || '').toLowerCase();
      const sanityStatus = (char.mind?.sanityStatus || '').toLowerCase();
      const sanityNotes = (char.mind?.sanityNotes || '').toLowerCase();
      const sanityAnchor = (char.mind?.sanityAnchor || char.priorities?.sanityAnchor || '').toLowerCase();

      if (mindSummary.includes(q) || virtues.includes(q) || flaws.includes(q) ||
          traumas.includes(q) || defense.includes(q) || triggers.includes(q) || habits.includes(q) ||
          sanityStatus.includes(q) || sanityNotes.includes(q) || sanityAnchor.includes(q)) {
        return { matched: true, subfieldTag: `Mente ➔ Personalidad y Sanidad` };
      }

      // 4. Social y Relaciones
      const faction = (char.social?.faction || '').toLowerCase();
      const reputation = (char.social?.reputation || '').toLowerCase();
      const originResidencia = (char.social?.originResidencia || '').toLowerCase();
      const titles = (char.social?.titlesEpithets || '').toLowerCase();
      const socialMask = (char.social?.socialMask || '').toLowerCase();
      const lifestyle = (char.social?.lifestyleStandard || '').toLowerCase();
      const commStyle = (char.social?.communicationStyle || '').toLowerCase();
      const rumors = (char.social?.rumorsPublicView || '').toLowerCase();
      const debts = (char.social?.debtsFavors || '').toLowerCase();
      const rivals = (char.social?.rivalsEnemies || '').toLowerCase();
      const dependents = (char.social?.dependents || '').toLowerCase();
      const languages = (char.social?.languages || '').toLowerCase();
      const network = (char.social?.networkInfluence || '').toLowerCase();

      if (faction.includes(q) || reputation.includes(q) || originResidencia.includes(q) || titles.includes(q) ||
          socialMask.includes(q) || lifestyle.includes(q) || commStyle.includes(q) || rumors.includes(q) ||
          debts.includes(q) || rivals.includes(q) || dependents.includes(q) || languages.includes(q) || network.includes(q)) {
        return { matched: true, subfieldTag: `Social ➔ Entorno y Redes` };
      }

      if (Array.isArray(char.social?.relations)) {
        for (const rel of char.social.relations) {
          if ((rel.name || '').toLowerCase().includes(q) || (rel.bondType || '').toLowerCase().includes(q) ||
              (rel.status || '').toLowerCase().includes(q) || (rel.description || '').toLowerCase().includes(q)) {
            return { matched: true, subfieldTag: `Social ➔ Relación: ${rel.name || 'Vínculo'}` };
          }
        }
      }

      if (Array.isArray(char.social?.factions)) {
        for (const fac of char.social.factions) {
          if ((fac.name || '').toLowerCase().includes(q) || (fac.affinity || '').toLowerCase().includes(q)) {
            return { matched: true, subfieldTag: `Social ➔ Facción: ${fac.name || 'Gremio'}` };
          }
        }
      }

      // 5. Creencias y Filosofía
      const moral = (char.beliefs?.moralCode || '').toLowerCase();
      const religion = (char.beliefs?.religion || '').toLowerCase();
      const loves = (char.beliefs?.loves || '').toLowerCase();
      const hates = (char.beliefs?.hates || '').toLowerCase();
      const redLine = (char.beliefs?.redLine || '').toLowerCase();
      const worldview = (char.beliefs?.worldview || '').toLowerCase();
      const superstitions = (char.beliefs?.superstitions || '').toLowerCase();
      const selfImage = (char.beliefs?.selfImage || '').toLowerCase();
      const biases = (char.beliefs?.biasesPrejudices || '').toLowerCase();
      const blindSpots = (char.beliefs?.blindSpots || '').toLowerCase();
      const originEvent = (char.beliefs?.originEvent || '').toLowerCase();
      const authorityStance = (char.beliefs?.authorityStance || '').toLowerCase();
      const statedVsActive = (char.beliefs?.statedVsActive || '').toLowerCase();

      if (moral.includes(q) || religion.includes(q) || loves.includes(q) || hates.includes(q) || redLine.includes(q) ||
          worldview.includes(q) || superstitions.includes(q) || selfImage.includes(q) || biases.includes(q) ||
          blindSpots.includes(q) || originEvent.includes(q) || authorityStance.includes(q) || statedVsActive.includes(q)) {
        return { matched: true, subfieldTag: `Creencias ➔ Filosofía y Moral` };
      }

      // 6. Prioridades y Motivaciones
      const mainGoal = (char.priorities?.mainGoal || '').toLowerCase();
      const greatestFear = (char.priorities?.greatestFear || '').toLowerCase();
      const deepMotivation = (char.priorities?.deepMotivation || '').toLowerCase();
      const currentConflict = (char.priorities?.currentConflict || '').toLowerCase();
      const maxLoyalty = (char.priorities?.maxLoyalty || '').toLowerCase();
      const sacrificeLine = (char.priorities?.sacrificeLine || '').toLowerCase();
      const wantVsNeed = (char.priorities?.wantVsNeed || '').toLowerCase();
      const timeHorizonUrgency = (char.priorities?.timeHorizonUrgency || '').toLowerCase();
      const failureReaction = (char.priorities?.failureReaction || '').toLowerCase();
      const conflictHierarchy = (char.priorities?.conflictHierarchy || '').toLowerCase();
      const victoryFantasy = (char.priorities?.victoryFantasy || '').toLowerCase();

      if (mainGoal.includes(q) || greatestFear.includes(q) || deepMotivation.includes(q) || currentConflict.includes(q) ||
          maxLoyalty.includes(q) || sacrificeLine.includes(q) || wantVsNeed.includes(q) || timeHorizonUrgency.includes(q) ||
          failureReaction.includes(q) || conflictHierarchy.includes(q) || victoryFantasy.includes(q)) {
        return { matched: true, subfieldTag: `Prioridades ➔ Objetivos y Conflictos` };
      }

      if (Array.isArray(char.priorities?.secondaryGoals)) {
        for (const goal of char.priorities.secondaryGoals) {
          if ((goal.text || '').toLowerCase().includes(q)) {
            return { matched: true, subfieldTag: `Prioridades ➔ Meta Secundaria` };
          }
        }
      }

      // 7. Habilidades
      if (Array.isArray(char.skills)) {
        for (const s of char.skills) {
          if ((s.title || '').toLowerCase().includes(q) || (s.summary || '').toLowerCase().includes(q) ||
              (s.effect || '').toLowerCase().includes(q) || (s.condicion || '').toLowerCase().includes(q) ||
              (s.elementType || '').toLowerCase().includes(q) || (s.drawback || '').toLowerCase().includes(q)) {
            return { matched: true, subfieldTag: `Habilidad ➔ ${s.title || 'Poder'}` };
          }
          if (Array.isArray(s.tags) && s.tags.some(t => String(t).toLowerCase().includes(q))) {
            return { matched: true, subfieldTag: `Habilidad ➔ Tag: ${s.title || 'Habilidad'}` };
          }
        }
      }

      // 8. Armas y Artefactos
      if (Array.isArray(char.weapons)) {
        for (const w of char.weapons) {
          if ((w.name || '').toLowerCase().includes(q) || (w.weaponType || '').toLowerCase().includes(q) ||
              (w.properties || '').toLowerCase().includes(q) || (w.lore || '').toLowerCase().includes(q) ||
              (w.damage || '').toLowerCase().includes(q)) {
            return { matched: true, subfieldTag: `Arma ➔ ${w.name || 'Artefacto'}` };
          }
        }
      }

      // 9. Power-Scaling
      if (char.powerScaling) {
        const tier = (char.powerScaling.tier || '').toLowerCase();
        const overall = (char.powerScaling.overallTier || '').toLowerCase();
        const dc = (char.powerScaling.dc || '').toLowerCase();
        const str = (char.powerScaling.strikingStrength || '').toLowerCase();
        const dur = (char.powerScaling.durability || '').toLowerCase();
        const spd = (char.powerScaling.speed || '').toLowerCase();

        if (tier.includes(q) || overall.includes(q) || dc.includes(q) || str.includes(q) || dur.includes(q) || spd.includes(q)) {
          return { matched: true, subfieldTag: `Power-Scaling ➔ Stats` };
        }

        if (Array.isArray(char.powerScaling.feats)) {
          for (const f of char.powerScaling.feats) {
            if ((f.title || '').toLowerCase().includes(q) || (f.context || '').toLowerCase().includes(q)) {
              return { matched: true, subfieldTag: `Power-Scaling ➔ Hazaña: ${f.title || 'Feat'}` };
            }
          }
        }

        if (Array.isArray(char.powerScaling.haxList) && char.powerScaling.haxList.some(h => String(h).toLowerCase().includes(q))) {
          return { matched: true, subfieldTag: `Power-Scaling ➔ Hax` };
        }

        if (Array.isArray(char.powerScaling.resistancesList) && char.powerScaling.resistancesList.some(r => String(r).toLowerCase().includes(q))) {
          return { matched: true, subfieldTag: `Power-Scaling ➔ Resistencia` };
        }
      }

      // 10. Extras y Guía de Rol
      const notes = (char.extras?.roleNotes || '').toLowerCase();
      const backstory = (char.extras?.backstory || '').toLowerCase();
      const curiosities = (char.extras?.curiosities || '').toLowerCase();
      const playlist = (char.extras?.playlist || '').toLowerCase();
      const secondaryLikes = (char.extras?.secondaryLikes || '').toLowerCase();
      const conceptInspirations = (char.extras?.conceptInspirations || '').toLowerCase();
      const narrativeRoleTropes = (char.extras?.narrativeRoleTropes || '').toLowerCase();
      const sentimentalItems = (char.extras?.sentimentalItems || '').toLowerCase();
      const aestheticMoodboard = (char.extras?.aestheticMoodboard || '').toLowerCase();
      const rpDynamicsShips = (char.extras?.rpDynamicsShips || '').toLowerCase();
      const dialogueFormattingStyle = (char.extras?.dialogueFormattingStyle || '').toLowerCase();

      if (notes.includes(q) || backstory.includes(q) ||
          curiosities.includes(q) || playlist.includes(q) || secondaryLikes.includes(q) ||
          conceptInspirations.includes(q) || narrativeRoleTropes.includes(q) || sentimentalItems.includes(q) ||
          aestheticMoodboard.includes(q) || rpDynamicsShips.includes(q) || dialogueFormattingStyle.includes(q)) {
        return { matched: true, subfieldTag: `Extras ➔ Inspiración y Guía de Rol` };
      }

      // 11. Secciones Personalizadas (customTabs)
      if (Array.isArray(char.customTabs) && char.customTabs.length > 0) {
        const searchFieldList = (list) => {
          if (!Array.isArray(list)) return false;
          for (const f of list) {
            if (!f || typeof f !== 'object') continue;
            if ((f.label || '').toLowerCase().includes(q)) return true;
            if (typeof f.value === 'string' && f.value.toLowerCase().includes(q)) return true;
            if (typeof f.cardSubtitle === 'string' && f.cardSubtitle.toLowerCase().includes(q)) return true;
            if (Array.isArray(f.selectedValues) && f.selectedValues.some((v) => String(v).toLowerCase().includes(q))) return true;
            if (Array.isArray(f.fields) && searchFieldList(f.fields)) return true;
            if (Array.isArray(f.columns) && f.columns.some((c) => searchFieldList(c?.fields))) return true;
            if (Array.isArray(f.tabs) && f.tabs.some((p) => (p?.label || '').toLowerCase().includes(q) || searchFieldList(p?.fields))) return true;
            if (Array.isArray(f.items) && f.items.some((it) => (it?.title || '').toLowerCase().includes(q) || (it?.subtitle || '').toLowerCase().includes(q) || searchFieldList(it?.fields))) return true;
          }
          return false;
        };
        for (const ct of char.customTabs) {
          if (!ct) continue;
          const tabTitle = ct.label || 'Sección';
          if (tabTitle.toLowerCase().includes(q) || (ct.description || '').toLowerCase().includes(q)) {
            return { matched: true, subfieldTag: `Sección ➔ ${tabTitle}` };
          }
          const blocks = Array.isArray(ct.blocks) ? ct.blocks : [];
          if (blocks.some((b) => searchFieldList(b?.fields))) {
            return { matched: true, subfieldTag: `Sección ➔ ${tabTitle}` };
          }
        }
      }

      return { matched: false, subfieldTag: null };
    },

    get filteredList() {
      const trimmedQuery = (this.searchQuery || '').trim();
      const activeFolder = this.activeFolderId;
      const tierFilter = this.tierFilter;
      const classFilter = this.classFilter;
      const validFolderIds = (activeFolder === 'unassigned') ? new Set(this.folders.map(f => f.id)) : null;

      const filtered = this.list.filter(c => {
        if (trimmedQuery) {
          const matchResult = this.getSearchMatch(c, trimmedQuery);
          if (!matchResult.matched) return false;
        }

        if (tierFilter && tierFilter !== 'all') {
          const tier = (c.powerScaling?.tier || '').trim();
          if (tier !== tierFilter) return false;
        }

        if (classFilter && classFilter !== 'all') {
          const charClass = (c.basics?.role || '').trim();
          if (charClass !== classFilter) return false;
        }

        if (this.filterFavorite && !c.isFavorite) {
          return false;
        }

        if (activeFolder && activeFolder !== 'all') {
          if (activeFolder === 'unassigned') {
            if (c.folderId && validFolderIds && validFolderIds.has(c.folderId)) return false;
          } else {
            if (c.folderId !== activeFolder) return false;
          }
        }

        return true;
      });

      return filtered.sort((a, b) => {
        if (this.sortBy === 'favorites') {
          const favA = a.isFavorite ? 1 : 0;
          const favB = b.isFavorite ? 1 : 0;
          if (favA !== favB) return favB - favA;
          const timeA = a.updatedAt || a.createdAt || 0;
          const timeB = b.updatedAt || b.createdAt || 0;
          return timeB - timeA;
        }
        if (this.sortBy === 'name' || this.sortBy === 'name_asc') {
          return (a.name || '').localeCompare(b.name || '');
        }
        if (this.sortBy === 'name_desc') {
          return (b.name || '').localeCompare(a.name || '');
        }
        if (this.sortBy === 'created') {
          const timeA = a.createdAt || a.updatedAt || 0;
          const timeB = b.createdAt || b.updatedAt || 0;
          return timeB - timeA;
        }
        if (this.sortBy === 'tier') {
          const rankA = getTierRank(a.powerScaling?.tier);
          const rankB = getTierRank(b.powerScaling?.tier);
          if (rankA !== rankB) return rankA - rankB;
          return (a.name || '').localeCompare(b.name || '');
        }
        const timeA = a.updatedAt || a.createdAt || 0;
        const timeB = b.updatedAt || b.createdAt || 0;
        return timeB - timeA;
      });
    },

    get totalPages() {
      return Math.max(1, Math.ceil(this.filteredList.length / this.itemsPerPage));
    },

    get paginatedList() {
      const start = (this.currentPage - 1) * this.itemsPerPage;
      return this.filteredList.slice(start, start + this.itemsPerPage);
    },

    setPage(page) {
      const p = Math.max(1, Math.min(page, this.totalPages));
      this.currentPage = p;
    },

    nextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
      }
    },

    prevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
      }
    },

    _adjustPaginationAfterDeletion() {
      if (this.currentPage > this.totalPages) {
        this.currentPage = Math.max(1, this.totalPages);
      }
    },

    // ── Getters Principales ──────────────────────────────────────────
    get active() {
      return this.list.find(c => c.id === this.activeId) ?? null;
    },

    get activeFolder() {
      if (!this.activeFolderId || this.activeFolderId === 'all' || this.activeFolderId === 'unassigned') {
        return null;
      }
      return (this.folders || []).find(f => f.id === this.activeFolderId) || null;
    },

    get unassignedCharCount() {
      const validFolderIds = new Set((this.folders || []).map(f => f.id));
      return (this.list || []).filter(c => !c.folderId || !validFolderIds.has(c.folderId)).length;
    },

    get selectedCount() {
      return this.selectedIds?.length || 0;
    },

    get selectedCharacters() {
      const set = new Set(this.selectedIds || []);
      return (this.list || []).filter(c => set.has(c.id));
    },

    // ── Métodos de Selección Múltiple en Dashboard ───────────────────
    isCharacterSelected(id) {
      return (this.selectedIds || []).includes(id);
    },

    toggleSelect(id) {
      if (!id) return;
      if (!Array.isArray(this.selectedIds)) this.selectedIds = [];
      const idx = this.selectedIds.indexOf(id);
      if (idx > -1) {
        this.selectedIds.splice(idx, 1);
      } else {
        this.selectedIds.push(id);
      }
      this.lastSelectedId = id;
    },

    selectCharacter(id) {
      if (!id) return;
      if (!Array.isArray(this.selectedIds)) this.selectedIds = [];
      if (!this.selectedIds.includes(id)) {
        this.selectedIds.push(id);
      }
      this.lastSelectedId = id;
    },

    deselectCharacter(id) {
      if (!id || !Array.isArray(this.selectedIds)) return;
      const idx = this.selectedIds.indexOf(id);
      if (idx > -1) this.selectedIds.splice(idx, 1);
    },

    clearSelection() {
      this.selectedIds = [];
      this.lastSelectedId = null;
    },

    selectAllVisible() {
      const visibleIds = (this.paginatedList || []).map(c => c.id);
      if (!visibleIds.length) return;
      if (!Array.isArray(this.selectedIds)) this.selectedIds = [];
      const set = new Set(this.selectedIds);
      visibleIds.forEach(id => set.add(id));
      this.selectedIds = Array.from(set);
      this.lastSelectedId = visibleIds[visibleIds.length - 1];
    },

    selectRange(charId) {
      if (!charId) return;
      const visibleCards = this.paginatedList || [];
      const list = visibleCards.map(c => c.id);
      if (!list.length) {
        this.toggleSelect(charId);
        return;
      }
      const targetIdx = list.indexOf(charId);
      if (targetIdx === -1) {
        this.toggleSelect(charId);
        return;
      }
      const anchorId = this.lastSelectedId;
      const anchorIdx = anchorId ? list.indexOf(anchorId) : -1;
      if (anchorIdx === -1) {
        this.selectCharacter(charId);
      } else {
        const start = Math.min(anchorIdx, targetIdx);
        const end = Math.max(anchorIdx, targetIdx);
        const slice = list.slice(start, end + 1);
        if (!Array.isArray(this.selectedIds)) this.selectedIds = [];
        const set = new Set(this.selectedIds);
        slice.forEach(id => set.add(id));
        this.selectedIds = Array.from(set);
        this.lastSelectedId = charId;
      }
    },

    handleCardClick(event, charId) {
      if (!charId) return;

      // 1. Shift + Click: Rango continuo
      if (event && event.shiftKey) {
        event.preventDefault();
        event.stopPropagation();
        this.selectRange(charId);
        return;
      }

      // 2. Ctrl / Cmd + Click: Toggle individual
      if (event && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        event.stopPropagation();
        this.toggleSelect(charId);
        return;
      }

      // 3. Si hay selección activa, cualquier clic sobre la tarjeta suma o resta
      if (this.selectedCount > 0) {
        event?.preventDefault?.();
        event?.stopPropagation?.();
        this.toggleSelect(charId);
        return;
      }

      // 4. Clic normal sin selección activa: abre la ficha del personaje
      this.openCharacterSheet(charId);
    },

    async toggleFavoriteSelected() {
      if (!this.selectedCount) return;
      const chars = this.selectedCharacters;
      const allFav = chars.every(c => c.isFavorite);
      for (const c of chars) {
        c.isFavorite = !allFav;
        c.updatedAt = Date.now();
        await this._persist(c);
      }
      Alpine.store('app')?.toast(
        allFav 
          ? `${chars.length} fichas removidas de favoritas` 
          : `${chars.length} fichas marcadas como favoritas ★`, 
        'info'
      );
    },

    async exportSelectedJSON() {
      if (!this.selectedCount) return;
      await exportAllCharactersJSON(this.selectedCharacters);
      Alpine.store('app')?.toast(`Exportadas ${this.selectedCount} fichas en JSON ✓`, 'success');
    },

    confirmDeleteSelected() {
      if (!this.selectedCount) return;
      this.deleteBatchCountdown = 0;
      this.deleteBatchModalOpen = true;
      if (this._deleteBatchTimer) {
        clearInterval(this._deleteBatchTimer);
        this._deleteBatchTimer = null;
      }
    },

    cancelDeleteBatch() {
      this.deleteBatchModalOpen = false;
      this.deleteBatchCountdown = 0;
      if (this._deleteBatchTimer) {
        clearInterval(this._deleteBatchTimer);
        this._deleteBatchTimer = null;
      }
    },

    async executeDeleteSelected() {
      if (this._deleteBatchTimer) {
        clearInterval(this._deleteBatchTimer);
        this._deleteBatchTimer = null;
      }
      const idsToDelete = [...(this.selectedIds || [])];
      if (!idsToDelete.length) {
        this.deleteBatchModalOpen = false;
        return;
      }
      const count = idsToDelete.length;
      const deleteSet = new Set(idsToDelete);

      this.list = this.list.filter(c => !deleteSet.has(c.id));
      for (const id of idsToDelete) {
        await db.characters.delete(id);
      }

      if (deleteSet.has(this.activeId)) {
        this.activeId = this.list[0]?.id ?? null;
        await db.meta.put({ key: 'activeId', value: this.activeId });
      }

      this.clearSelection();
      this.deleteBatchModalOpen = false;
      this.deleteBatchCountdown = 0;
      this._adjustPaginationAfterDeletion();
      Alpine.store('app')?.toast(`${count} ${count === 1 ? 'ficha eliminada' : 'fichas eliminadas'} correctamente.`, 'error');
    },

    // ── Estilos Dinámicos HUD acordes a la Configuración del Usuario ─
    getMultiselectAccentColor() {
      return Alpine.store('settings')?.accentColor || '#00f0ff';
    },

    getMultiselectRgbChannels() {
      return Alpine.store('settings')?.rgbChannels || '0, 240, 255';
    },

    getMultiselectBarStyle() {
      if (!this.selectedCount || this.selectedCount <= 0) {
        return 'display: none !important;';
      }
      const settings = Alpine.store('settings');
      const rgb = settings?.rgbChannels || '0, 240, 255';
      const surface = settings?.surfaceColor || '#07090d';
      return `background-color: ${surface}f2; border-color: rgba(${rgb}, 0.55); box-shadow: 0 20px 50px rgba(0,0,0,0.95), 0 0 35px rgba(${rgb}, 0.35);`;
    },

    getMultiselectLaserStyle() {
      const settings = Alpine.store('settings');
      const accent = settings?.accentColor || '#00f0ff';
      return `background: linear-gradient(90deg, transparent, ${accent}, transparent);`;
    },

    getMultiselectIconBoxStyle() {
      const settings = Alpine.store('settings');
      const accent = settings?.accentColor || '#00f0ff';
      const rgb = settings?.rgbChannels || '0, 240, 255';
      return `background-color: rgba(${rgb}, 0.18); border-color: rgba(${rgb}, 0.45); color: ${accent}; box-shadow: 0 0 12px rgba(${rgb}, 0.4);`;
    },

    getCharAccentColor(char = null) {
      const globalAccent = Alpine.store('settings')?.accentColor || '#00F0FF';
      const target = char || this.active;
      if (!target) return globalAccent;
      const customColor = target.visualSettings?.accentColor || target.style?.accentColor;
      if (!customColor || customColor === '#00F0FF') {
        return globalAccent;
      }
      return customColor;
    },

    // ── Inicialización (carga desde Dexie.js / IndexedDB, idempotente contra doble disparo) ──
    _initPromise: null,

    async init() {
      if (this._initPromise) {
        return this._initPromise;
      }
      this._initPromise = this._runInit();
      return this._initPromise;
    },

    async _runInit() {
      try {
        if (window.__NEEDS_FACTORY_RESET__) {
          await db.characters.clear();
          await db.meta.clear();
          await clearAllMediaBlobs();
          try {
            if (typeof indexedDB !== 'undefined') {
              await indexedDB.deleteDatabase('keyval-store');
            }
          } catch { }
          window.__NEEDS_FACTORY_RESET__ = false;
        } else {
          await runMigrationIfNecessary();
          await migrateInlineMediaToBlobs();
        }

        const chars = await db.characters.toArray();
        let anyCorruptedRepaired = false;
        const loadedChars = [];
        const seenIds = new Set();

        for (const rawChar of chars.filter(Boolean)) {
          if (rawChar.id && seenIds.has(rawChar.id)) continue;
          const hadCorruptedTokens = sanitizeCharacterData(rawChar);
          await hydrateMediaBlobs(rawChar);
          const c = this._ensureDefaults(rawChar);
          if (c.id) seenIds.add(c.id);
          loadedChars.push(c);
          if (hadCorruptedTokens) {
            anyCorruptedRepaired = true;
            await this._persist(c);
          }
        }
        loadedChars.sort((a, b) => a.createdAt - b.createdAt);
        this.list = loadedChars;

        if (anyCorruptedRepaired) {
          console.info('[characters] Auto-reparación completada: Base de datos purgada de tokens residuales.');
        }

        try {
          const parsedBackup = ls.getJSON('superficha_active_char_backup');
          if (parsedBackup && parsedBackup.id && parsedBackup.data) {
            sanitizeCharacterData(parsedBackup.data);
            await hydrateMediaBlobs(parsedBackup.data);
            const exIdx = this.list.findIndex(c => c.id === parsedBackup.id);
            if (exIdx !== -1) {
              if (!this.list[exIdx].updatedAt || (parsedBackup.updatedAt || 0) >= (this.list[exIdx].updatedAt || 0)) {
                this.list[exIdx] = this._ensureDefaults(parsedBackup.data);
                await this._persist(this.list[exIdx]);
              }
            } else {
              const restored = this._ensureDefaults(parsedBackup.data);
              this.list.push(restored);
              await this._persist(restored);
            }
            ls.remove('superficha_active_char_backup');
          }
        } catch (backupErr) {
          console.warn('[characters] Error restaurando backup sincrónico:', backupErr);
        }

        try {
          const savedFoldersMeta = await db.meta.get('folders');
          let loadedFolders = savedFoldersMeta?.value;
          if (!Array.isArray(loadedFolders)) {
            const lsFolders = ls.getJSON('superficha_folders');
            if (lsFolders) loadedFolders = lsFolders;
          }
          this.folders = Array.isArray(loadedFolders) ? loadedFolders : [];
        } catch (errFolders) {
          console.warn('[characters] Error cargando carpetas:', errFolders);
          this.folders = [];
        }

        // Restaurar la última carpeta / vista del menú principal validando que siga existiendo
        try {
          const savedFolderId = ls.get('superficha_active_folder_id', 'all') || 'all';
          if (
            savedFolderId === 'all' ||
            savedFolderId === 'unassigned' ||
            this.folders.some(f => f && f.id === savedFolderId)
          ) {
            this.activeFolderId = savedFolderId;
          } else {
            this.activeFolderId = 'all';
            ls.set('superficha_active_folder_id', 'all');
          }
          const savedFav = ls.get('superficha_filter_favorite', 'false') === 'true';
          this.filterFavorite = savedFav && this.list.some(c => c.isFavorite);
          if (!this.filterFavorite && savedFav) {
            ls.set('superficha_filter_favorite', 'false');
          }
        } catch {
          this.activeFolderId = 'all';
          this.filterFavorite = false;
        }

        await this.loadCustomSectionTemplates();

        if (this.list.length === 0) {
          const initialChar = createEmptyCharacter({ name: 'Nuevo Personaje' });
          this.list = [initialChar];
          this.activeId = initialChar.id;
          await this._persist(initialChar);
          await db.meta.put({ key: 'activeId', value: initialChar.id });
          // Inicializar timestamp de backup en la primera creación para evitar alerta preventiva inmediata
          this.lastJsonExportTimestamp = Date.now();
          ls.set('superficha_last_export_timestamp', this.lastJsonExportTimestamp);
        } else {
          const savedMeta = await db.meta.get('activeId');
          const savedActive = savedMeta?.value;
          if (savedActive && this.list.find(c => c.id === savedActive)) {
            this.activeId = savedActive;
          } else if (this.list.length > 0) {
            this.activeId = this.list[0].id;
          }
        }

        if (this.active) {
          this.syncTabsToApp(this.active);
          this.updateOverallCompletion();
        }
        this.startQuoteRotation();
        this.restartAutoSaveInterval();
        Alpine.store('app')?.restoreNavigationState?.();
      } catch (e) {
        console.error('[characters] Error cargando Dexie.js:', e);
        Alpine.store('app').toast('Error al cargar los personajes.', 'error');
      } finally {
        this.loading = false;
      }
    },

    // ── Restablecer Toda la Aplicación a Estado de Fábrica ───────────
    async factoryResetApp() {
      try {
        if (typeof indexedDB !== 'undefined') {
          await db.characters.clear();
          await db.meta.clear();
          await clearAllMediaBlobs();
          try {
            await indexedDB.deleteDatabase('keyval-store');
          } catch { }
        }

        ls.keys().forEach(k => {
          if (
            k.startsWith('superficha_') ||
            k.startsWith('wimsf_') ||
            k.startsWith('sys_') ||
            k === TIERLIST_STORAGE_KEY ||
            k === 'activeId' ||
            k.includes('ficha')
          ) {
            ls.remove(k);
          }
        });
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(TIERLIST_STORAGE_KEY);
          }
        } catch { }

        const freshChar = createEmptyCharacter({ name: 'Nuevo Personaje' });
        this.list = [freshChar];
        this.activeId = freshChar.id;
        this.folders = [];
        this.customSectionTemplates = [];
        this.activeFolderId = 'all';
        this.filterFavorite = false;
        this._initPromise = null;
        await this._persist(freshChar);
        await db.meta.put({ key: 'activeId', value: freshChar.id });
        await db.meta.delete('folders');
        await db.meta.delete('wimsf_custom_section_templates_v1');
        await db.meta.delete(TIERLIST_STORAGE_KEY);

        // Reiniciar Tier Lists en memoria a una lista vacía limpia
        const tierlistStore = Alpine.store('tierlist');
        if (tierlistStore) {
          const freshListId = 'tl_default';
          tierlistStore.lists = [{
            id: freshListId,
            title: 'Tier List Principal',
            icon: 'trophy',
            customIconUrl: null,
            customIconTransform: '',
            iconZoom: 100,
            iconX: 50,
            iconY: 50,
            iconFit: 'cover',
            includeRegistered: true,
            includeGuests: true,
            tokenAspectRatio: 'auto',
            tokenImageFit: 'cover',
            tiers: JSON.parse(JSON.stringify(DEFAULT_TIERS)),
            createdAt: Date.now(),
            updatedAt: Date.now(),
          }];
          tierlistStore.activeListId = freshListId;
          tierlistStore.guestCharacters = [];
          tierlistStore.selectedTokenIds = [];
          tierlistStore.historyPast = [];
          tierlistStore.historyFuture = [];
          tierlistStore.searchQuery = '';
          tierlistStore.customTools = [];
          tierlistStore.customStamps = [];
          tierlistStore.selectedToolId = null;
          tierlistStore.showListsModal = false;
        }

        // Limpiar emojis personalizados en memoria
        const customEmojisStore = Alpine.store('customEmojis');
        if (customEmojisStore) {
          customEmojisStore.list = [];
          customEmojisStore.favorites = [];
          customEmojisStore.recents = [];
        }

        // Restablecer ajustes globales, fondos, kits y Favicon al estado por defecto
        const settingsStore = Alpine.store('settings');
        if (settingsStore) {
          if (typeof settingsStore.resetToDefault === 'function') {
            await settingsStore.resetToDefault();
          }
          settingsStore.customThemeKits = [];
          settingsStore.dashboardBgMode = 'pattern';
          settingsStore.dashboardBgUrl = '';
          settingsStore.dashboardBgBlur = 0;
          settingsStore.dashboardBgOpacity = 60;
          settingsStore.tierlistBgMode = 'pattern';
          settingsStore.tierlistBgUrl = '';
          settingsStore.tierlistBgBlur = 0;
          settingsStore.tierlistBgOpacity = 60;
          settingsStore.recentFavicons = [];
          settingsStore.uploadedFaviconRawUrl = '';
          settingsStore.pendingFaviconUploadName = '';
          settingsStore.faviconEasterEggUnlocked = false;
          settingsStore.faviconEngineMode = 'custom_heads';
          settingsStore.faviconPlayerRenderStyle = '3d';
          if (typeof settingsStore.resetFavicon === 'function') {
            settingsStore.resetFavicon();
          } else if (typeof settingsStore.injectFaviconLink === 'function') {
            settingsStore.activeFavicon = '';
            settingsStore.activeFaviconName = '';
            settingsStore.injectFaviconLink('/favicon.png');
          }
          settingsStore.closeModal?.();
          settingsStore.applySettings?.();
        }

        const appStore = Alpine.store('app');
        if (appStore) {
          appStore.currentTab = 'basics';
          appStore.showDashboard = false;
          appStore.resetTierLabelWidth?.();
          appStore.resetTierRowMinHeight?.();
          if (typeof appStore.closeAllModals === 'function') {
            appStore.closeAllModals();
          }
          appStore.toast('Programa restablecido a valores de fábrica.', 'success');
        }
      } catch (err) {
        console.error('[characters] Error en factoryResetApp:', err);
      }
    },

    _ensureDefaults(char) {
      return ensureCharacterDefaults(char);
    },

    // ── CRUD de Personajes ──────────────────────────────────────────
    openCreateSheetModal() {
      this.createSheetModalOpen = true;
    },

    closeCreateSheetModal() {
      this.createSheetModalOpen = false;
    },

    async createNew(sheetType = null) {
      if (sheetType !== 'unified' && sheetType !== 'classic') {
        this.openCreateSheetModal();
        return null;
      }

      this.createSheetModalOpen = false;
      const targetFolderId = (this.activeFolderId && this.activeFolderId !== 'all' && this.activeFolderId !== 'unassigned' && (this.folders || []).some(f => f.id === this.activeFolderId))
        ? this.activeFolderId
        : null;
      const char = createEmptyCharacter({ sheetType, folderId: targetFolderId });
      this.list.push(char);
      await this._persist(char);
      await this.selectActive(char.id);
      this.setPage(this.totalPages);
      Alpine.store('app').toast(`Personaje "${char.name}" creado.`, 'success');
      Alpine.store('app').openEditorView(char.id);
      return char;
    },

    async duplicate(id) {
      const source = this.list.find(c => c.id === id);
      if (!source) return;
      const copy = createEmptyCharacter({
        ...JSON.parse(JSON.stringify(source)),
        id: crypto.randomUUID(),
        name: `${source.name} (copia)`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      this.list.push(copy);
      await this._persist(copy);
      this.setPage(this.totalPages);
      Alpine.store('app').toast(`"${copy.name}" creado como copia.`, 'success');
      return copy;
    },

    // ── Conversor Lossless Ficha A (Simple) ⇄ Ficha B (Compleja) ─────
    getSheetTypeMeta(type) {
      return SHEET_TYPE_META[normalizeSheetType(type)];
    },

    getConversionSummary(charId = null, targetType = null) {
      const targetId = charId || this.activeId;
      const char = this.list.find(c => c.id === targetId) || (this.active?.id === targetId ? this.active : null);
      if (!char) return null;
      const resolvedTarget = targetType ? normalizeSheetType(targetType) : getOppositeSheetType(char.sheetType);
      return getSheetConversionSummary(char, resolvedTarget);
    },

    openSheetConverterModal(charId = null, targetType = null) {
      try {
        window.globalTextFormatter?.syncAllEditorsToTextareas?.();
      } catch (_) {}
      const targetId = charId || this.activeId;
      const char = this.list.find(c => c.id === targetId) || (this.active?.id === targetId ? this.active : null);
      if (!char) {
        Alpine.store('app')?.toast('No se encontró la ficha para convertir.', 'warning');
        return;
      }
      const resolvedTarget = targetType ? normalizeSheetType(targetType) : getOppositeSheetType(char.sheetType);
      this.sheetConverterModal = {
        isOpen: true,
        charId: char.id,
        targetType: resolvedTarget
      };
      Alpine.nextTick?.(() => {
        window.lucide?.createIcons?.();
      });
    },

    closeSheetConverterModal() {
      this.sheetConverterModal = {
        isOpen: false,
        charId: null,
        targetType: 'classic'
      };
    },

    async confirmSheetConversion({ createCopy = false } = {}) {
      const { charId, targetType } = this.sheetConverterModal || {};
      return await this.convertSheetType(charId || this.activeId, targetType, { createCopy });
    },

    async convertSheetType(charId = null, targetType = null, { createCopy = false, openAfterCopy = true } = {}) {
      const targetId = charId || this.activeId;
      const idx = this.list.findIndex(c => c.id === targetId);
      const sourceChar = idx !== -1 ? this.list[idx] : (this.active?.id === targetId ? this.active : null);
      if (!sourceChar) {
        Alpine.store('app')?.toast('No se encontró el personaje para convertir.', 'warning');
        return null;
      }

      const resolvedTarget = targetType ? normalizeSheetType(targetType) : getOppositeSheetType(sourceChar.sheetType);
      const targetMeta = SHEET_TYPE_META[resolvedTarget];

      if (!createCopy && normalizeSheetType(sourceChar.sheetType) === resolvedTarget) {
        this.closeSheetConverterModal();
        return sourceChar;
      }

      if (!createCopy && sourceChar.isLocked) {
        Alpine.store('app')?.toast('Ficha bloqueada: desbloquéala o usa "Convertir en una copia".', 'warning');
        return null;
      }

      try {
        window.globalTextFormatter?.syncAllEditorsToTextareas?.();
      } catch (_) {}

      const rawSource = (typeof window !== 'undefined' && window.Alpine?.raw)
        ? window.Alpine.raw(sourceChar)
        : sourceChar;

      const appStore = Alpine.store('app');

      if (createCopy) {
        const convertedCopy = convertCharacterSheetData(rawSource, resolvedTarget);
        const baseName = convertedCopy.name || convertedCopy.basics?.fullName || 'Personaje';
        convertedCopy.id = crypto.randomUUID();
        convertedCopy.isLocked = false;
        convertedCopy.createdAt = Date.now();
        convertedCopy.updatedAt = Date.now();
        convertedCopy.name = `${baseName} (${targetMeta.code})`;
        if (convertedCopy.basics && (!convertedCopy.basics.fullName || convertedCopy.basics.fullName === baseName)) {
          convertedCopy.basics.fullName = convertedCopy.name;
        }

        this.list.push(convertedCopy);
        await this._persist(convertedCopy);
        this.closeSheetConverterModal();

        if (openAfterCopy) {
          await this.selectActive(convertedCopy.id);
          appStore?.openEditorView?.(convertedCopy.id);
        } else {
          this.setPage?.(this.totalPages);
        }

        Alpine.nextTick?.(() => {
          window.lucide?.createIcons?.();
        });
        appStore?.toast(`Copia "${convertedCopy.name}" creada en ${targetMeta.name} sin alterar la original.`, 'success');
        return convertedCopy;
      }

      if (this.activeId === sourceChar.id) {
        this.pushUndoSnapshot?.(`Conversión a ${targetMeta.name}`);
      }

      const convertedChar = convertCharacterSheetData(rawSource, resolvedTarget);
      for (const k of Object.keys(sourceChar)) {
        if (!(k in convertedChar)) {
          delete sourceChar[k];
        }
      }
      Object.assign(sourceChar, convertedChar);

      if (this.activeId === sourceChar.id) {
        if (appStore) {
          const keepTabs = new Set(['basics']);
          if (appStore.currentTab) keepTabs.add(appStore.currentTab);
          appStore.visitedTabs = Array.from(keepTabs);
        }
        this.syncTabsToApp?.(sourceChar);
        this.clearTabCompletionCache?.();
        this.updateOverallCompletion?.();
        appStore?.saveNavigationState?.();
        this.hasPendingChanges = false;
        this.saveStatus = 'saved';
        this.lastSavedTime = Date.now();
      }

      await this._persist(sourceChar);
      this.closeSheetConverterModal();

      Alpine.nextTick?.(() => {
        window.lucide?.createIcons?.();
      });
      appStore?.toast(`"${sourceChar.name}" convertido a ${targetMeta.name} sin pérdida de datos.`, 'success');
      return sourceChar;
    },

    async rename(id, newName) {
      const char = this.list.find(c => c.id === id);
      if (!char || !newName?.trim()) return;
      char.name = newName.trim();
      char.updatedAt = Date.now();
      await this._persist(char);
      this.renameTarget = null;
      Alpine.store('app').toast(`Renombrado a "${char.name}".`, 'success');
    },

    async toggleFavorite(id) {
      const char = this.list.find(c => c.id === id) || (this.active?.id === id ? this.active : null);
      if (!char) return;
      char.isFavorite = !char.isFavorite;
      char.updatedAt = Date.now();
      await this._persist(char);
      if (this.active && this.active.id === char.id) {
        this.active.isFavorite = char.isFavorite;
      }
      const label = char.isFavorite ? 'marcada como favorita ★' : 'desmarcada de favoritas';
      Alpine.store('app')?.toast(`"${char.name}" ${label}.`, 'info');
    },

    async toggleLocked(id) {
      const char = this.list.find(c => c.id === id) || (this.active?.id === id ? this.active : null);
      if (!char) return;
      char.isLocked = !char.isLocked;
      char.updatedAt = Date.now();
      await this._persist(char);
      if (this.active && this.active.id === char.id) {
        this.active.isLocked = char.isLocked;
        if (char.isLocked) {
          this.unifiedEditMode = false;
          if (this.studioOpen && !this.studioReadOnly) {
            this.studioOpen = false;
            this.studioPreviewMode = false;
          }
        }
      }
      const label = char.isLocked ? 'bloqueada contra edición' : 'desbloqueada para edición';
      Alpine.store('app')?.toast(`"${char.name}" ${label}.`, char.isLocked ? 'warning' : 'success');
    },

    async confirmDelete(id) {
      this.deleteTarget = id;
      this.deleteCountdown = 0;
      if (this._deleteTimer) {
        clearInterval(this._deleteTimer);
        this._deleteTimer = null;
      }
    },

    cancelDelete() {
      this.deleteTarget = null;
      this.deleteCountdown = 0;
      if (this._deleteTimer) {
        clearInterval(this._deleteTimer);
        this._deleteTimer = null;
      }
    },

    async deleteChar(id) {
      if (this._deleteTimer) {
        clearInterval(this._deleteTimer);
        this._deleteTimer = null;
      }
      const idx = this.list.findIndex(c => c.id === id);
      if (idx === -1) {
        this.deleteTarget = null;
        return;
      }
      const name = this.list[idx].name;
      this.list.splice(idx, 1);
      await db.characters.delete(id);
      this.deleteTarget = null;
      this.deleteCountdown = 0;

      if (this.activeId === id) {
        this.studioOpen = false;
        this.studioTabId = null;
        this.studioPreviewMode = false;
        this.studioReadOnly = false;
        this.studioPreviewTab = null;
        this.unifiedEditMode = false;
        this.activeId = this.list[0]?.id ?? null;
        await db.meta.put({ key: 'activeId', value: this.activeId });
      }
      this._adjustPaginationAfterDeletion();
      Alpine.store('app').toast(`"${name}" eliminado.`, 'error');
    },

    async resetCharacter(id) {
      const targetId = id || this.activeId;
      const char = this.list.find(c => c.id === targetId);
      if (!char) return;

      const charName = char.name || char.basics?.fullName || 'Personaje';
      const emptyChar = createEmptyCharacter({
        id: char.id,
        createdAt: char.createdAt,
        name: 'Nuevo Personaje',
        sheetType: char.sheetType,
      });

      Object.keys(char).forEach(key => delete char[key]);
      Object.assign(char, emptyChar);

      await this._persist(char);

      if (this.activeId === targetId) {
        Alpine.store('app').currentTab = 'basics';
      }

      Alpine.store('app').toast(`"${charName}" ha sido restablecido a estado de fábrica.`, 'warning');
    },

    syncTabsToApp(char = null) {
      const target = char || this.active;
      if (!target) return;
      const appStore = Alpine.store('app');
      if (appStore) {
        if (Array.isArray(target.activeTabs) && target.activeTabs.length > 0) {
          appStore.activeTabs = [...target.activeTabs];
        }
        if (!appStore.activeTabs.includes(appStore.currentTab)) {
          appStore.currentTab = appStore.activeTabs[0] || 'basics';
        }
        appStore.warmupTabs?.();
      }
    },

    async selectActive(id) {
      if (this.hasPendingChanges && this.active) {
        await this._saveActive(false);
      }
      if (!this.list.find(c => c.id === id)) return;
      this.clearTabCompletionCache();

      // Resetear pestañas secundarias y cerrar editores al cambiar de personaje
      if (this.activeId !== id) {
        this.studioOpen = false;
        this.studioTabId = null;
        this.studioPreviewMode = false;
        this.studioReadOnly = false;
        this.studioPreviewTab = null;
        this.unifiedEditMode = false;
        const appStore = window.Alpine?.store('app');
        if (appStore) {
          const keepTabs = new Set(['basics']);
          if (appStore.currentTab) keepTabs.add(appStore.currentTab);
          appStore.visitedTabs = Array.from(keepTabs);
        }
      }

      this.activeId = id;
      await db.meta.put({ key: 'activeId', value: id });
      if (this.active) {
        this.syncTabsToApp(this.active);
        this.updateOverallCompletion();
      }
      Alpine.store('app')?.saveNavigationState?.();
    },

    openCharacterSheet(id) {
      this.unifiedEditMode = false;
      if (Alpine.store('app')) {
        Alpine.store('app').isSheetLoading = true;
      }
      this.selectActive(id);
      Alpine.store('app').openEditorView(id);
    },

    // ── Exportación y Respaldo ───────────────────────────────────────
    async exportJSONForChar(charId = null) {
      const idToFind = charId || this.activeId;
      const char = this.list.find(c => c.id === idToFind) || (this.active?.id === idToFind ? this.active : null);
      if (!char) {
        Alpine.store('app').toast('No se encontró el personaje para exportar.', 'warning');
        return;
      }
      await exportCharacterJSON(char);
      this.lastJsonExportTimestamp = Date.now();
      ls.set('superficha_last_export_timestamp', this.lastJsonExportTimestamp);
      Alpine.store('app').toast(`Backup de "${char.name}" descargado.`, 'success');
    },

    // ── Indicador de Completitud por Sección y Global (con Caché) ───
    _tabCompletionCache: new Map(),

    clearTabCompletionCache() {
      if (this._tabCompletionCache) {
        this._tabCompletionCache.clear();
      }
    },

    getTabCompletion(tabId, char = null) {
      const target = char || this.active;
      if (!target) return { filled: 0, total: 1, percent: 0 };

      const isTargetActive = (!char || char.id === this.activeId);
      if (isTargetActive && this._tabCompletionCache && this._tabCompletionCache.has(tabId)) {
        return this._tabCompletionCache.get(tabId);
      }

      const isVal = (v) => v !== null && v !== undefined && String(v).trim().length > 0;

      let fields = [];
      switch (tabId) {
        case 'basics':
          fields = [
            isVal(target.basics?.fullName),
            isVal(target.basics?.nickname),
            isVal(target.basics?.race),
            isVal(target.basics?.genderPronouns),
            isVal(target.basics?.realAge),
            isVal(target.basics?.role),
            isVal(target.basics?.alignment) && target.basics.alignment !== 'Neutral Absoluto',
            isVal(target.basics?.avatarDataUrl)
          ];
          break;
        case 'body':
          fields = [
            isVal(target.body?.height) || isVal(target.body?.weight) || isVal(target.body?.build),
            isVal(target.body?.eyeColor) || isVal(target.body?.hairColor) || isVal(target.body?.skinColor),
            isVal(target.body?.postureBodyLanguage) || isVal(target.body?.facialExpression),
            isVal(target.body?.voice) || isVal(target.body?.scentAroma),
            isVal(target.body?.speciesPhenotype),
            isVal(target.body?.physicalCondition) || isVal(target.body?.presenceAura),
            isVal(target.body?.notableAccessories) || isVal(target.body?.bodyModifications),
            isVal(target.body?.clothingStyle) || isVal(target.body?.physicalDescription)
          ];
          break;
        case 'mind':
          fields = [
            isVal(target.mind?.personalitySummary),
            isVal(target.mind?.virtues) || isVal(target.mind?.flaws),
            isVal(target.mind?.fobiasTraumas) || isVal(target.mind?.triggers),
            isVal(target.mind?.defenseMechanisms) || isVal(target.mind?.habitsCompulsions),
            (isVal(target.mind?.sanityStatus) && target.mind.sanityStatus !== 'Estable') || isVal(target.mind?.sanityNotes) || isVal(target.mind?.sanityAnchor),
            Array.isArray(target.mind?.axes) && (
              target.mind.axes.some(a => Number(a?.value ?? 50) !== 50) ||
              target.mind.axes.length > 15
            )
          ];
          break;
        case 'social':
          fields = [
            isVal(target.social?.faction) || isVal(target.social?.reputation),
            isVal(target.social?.socialMask),
            isVal(target.social?.lifestyleStandard),
            isVal(target.social?.communicationStyle),
            isVal(target.social?.rumorsPublicView),
            isVal(target.social?.debtsFavors) || isVal(target.social?.rivalsEnemies),
            isVal(target.social?.languages),
            isVal(target.social?.networkInfluence),
            Array.isArray(target.social?.relations) && target.social.relations.length > 0
          ];
          break;
        case 'beliefs':
          fields = [
            isVal(target.beliefs?.moralCode),
            isVal(target.beliefs?.religion),
            isVal(target.beliefs?.worldview),
            isVal(target.beliefs?.selfImage),
            isVal(target.beliefs?.originEvent),
            isVal(target.beliefs?.authorityStance),
            isVal(target.beliefs?.statedVsActive),
            isVal(target.beliefs?.blindSpots),
            isVal(target.beliefs?.biasesPrejudices),
            isVal(target.beliefs?.redLine),
            isVal(target.beliefs?.loves) || isVal(target.beliefs?.hates)
          ];
          break;
        case 'priorities':
          fields = [
            isVal(target.priorities?.mainGoal),
            isVal(target.priorities?.deepMotivation),
            isVal(target.priorities?.greatestFear),
            isVal(target.priorities?.sacrificeLine) || isVal(target.priorities?.maxLoyalty),
            isVal(target.priorities?.wantVsNeed),
            isVal(target.priorities?.currentConflict) || isVal(target.priorities?.timeHorizonUrgency),
            isVal(target.priorities?.conflictHierarchy) || isVal(target.priorities?.failureReaction),
            Array.isArray(target.priorities?.secondaryGoals) && target.priorities.secondaryGoals.length > 0
          ];
          break;
        case 'skills':
          fields = [
            Array.isArray(target.skills) && target.skills.length > 0,
            Array.isArray(target.skills) && target.skills.some(s => isVal(s.title) && isVal(s.effect)),
            Array.isArray(target.skills) && target.skills.length >= 2
          ];
          break;
        case 'weapons':
          fields = [
            Array.isArray(target.weapons) && target.weapons.length > 0,
            Array.isArray(target.weapons) && target.weapons.some(w => isVal(w.name))
          ];
          break;
        case 'power':
          fields = [
            isVal(target.powerScaling?.tier),
            isVal(target.powerScaling?.strikingStrength),
            isVal(target.powerScaling?.durability),
            isVal(target.powerScaling?.speed)
          ];
          break;
        case 'extras':
          fields = [
            isVal(target.extras?.conceptInspirations) || isVal(target.extras?.narrativeRoleTropes),
            isVal(target.extras?.sentimentalItems) || isVal(target.extras?.aestheticMoodboard),
            isVal(target.extras?.rpDynamicsShips) || isVal(target.extras?.dialogueFormattingStyle),
            isVal(target.extras?.curiosities) || isVal(target.extras?.secondaryLikes),
            isVal(target.extras?.voiceActor) || isVal(target.extras?.voiceUrl) || isVal(target.extras?.playlist) ||
              (Array.isArray(target.extras?.mediaTracks) && target.extras.mediaTracks.length > 0) ||
              (Array.isArray(target.extras?.gallery) && target.extras.gallery.length > 0)
          ];
          break;
        case 'steam':
          fields = [
            Boolean(target.basics?.avatarFrame?.url)
          ];
          break;
        default: {
          const ct = target.customTabs?.find(c => c.id === tabId);
          if (ct && Array.isArray(ct.blocks) && ct.blocks.length > 0) {
            const collected = [];
            ct.blocks.forEach(b => {
              if (!b) return;
              if (Array.isArray(b.fields)) {
                flattenStudioFields(b.fields).forEach(f => {
                  if (!f || f.type === 'divider' || f.type === 'spacer' || f.type === 'heading' || (f.type === 'accent_bar' && (f.barOrientation || 'horizontal') !== 'vertical')) return;
                  if (f.type === 'stat') {
                    collected.push(Number(f.current) > 0);
                  } else if (f.type === 'number' || f.type === 'scale' || f.type === 'rating') {
                    collected.push(f.value !== '' && f.value !== null && f.value !== undefined && Number(f.value) !== 0);
                  } else if (f.type === 'time_cost') {
                    collected.push(isVal(f.td) || isVal(f.cd) || isVal(f.cost));
                  } else if (f.type === 'checklist' || f.type === 'ranking') {
                    const items = Array.isArray(f.items) ? f.items : [];
                    collected.push(items.some(it => isVal(it?.text)));
                  } else if (f.type === 'collection') {
                    const items = Array.isArray(f.items) ? f.items : [];
                    collected.push(items.some(it => {
                      if (isVal(it?.title) || isVal(it?.description) || isVal(it?.image)) return true;
                      if (Array.isArray(it?.fields)) {
                        return it.fields.some(sf =>
                          isVal(sf?.value) ||
                          isVal(sf?.td) || isVal(sf?.cd) || isVal(sf?.cost) ||
                          (Array.isArray(sf?.selectedValues) && sf.selectedValues.length > 0) ||
                          (Array.isArray(sf?.links) && sf.links.length > 0) ||
                          (sf?.type === 'stat' && Number(sf.current) > 0)
                        );
                      }
                      return false;
                    }));
                  } else if (f.type === 'gallery') {
                    const items = Array.isArray(f.items) ? f.items : [];
                    collected.push(items.some(it => isVal(it?.dataUrl)));
                  } else if (f.type === 'color_palette') {
                    collected.push(Array.isArray(f.swatches) && f.swatches.length > 0);
                  } else if (f.type === 'char_link') {
                    collected.push(Array.isArray(f.links) && f.links.length > 0);
                  } else if (f.type === 'matrix') {
                    const rows = Array.isArray(f.rows) ? f.rows : [];
                    collected.push(rows.some(r => Array.isArray(r?.cells) && r.cells.some(c => isVal(c))));
                  } else {
                    collected.push(isVal(f.value) || (Array.isArray(f.links) && f.links.length > 0));
                  }
                });
              } else if (b.type === 'cards' || b.type === 'attributes' || b.type === 'gallery') {
                collected.push(Array.isArray(b.items) && b.items.length > 0);
              } else if (b.type === 'text') {
                collected.push(isVal(b.content));
              }
            });
            fields = collected.length > 0 ? collected : [false];
          } else {
            fields = [false];
          }
        }
      }

      const total = fields.length;
      const filled = fields.filter(Boolean).length;
      const percent = Math.round((filled / (total || 1)) * 100);
      const res = { filled, total, percent };
      if (isTargetActive && this._tabCompletionCache) {
        this._tabCompletionCache.set(tabId, res);
      }
      return res;
    },

    overallCompletion: 0,

    updateOverallCompletion(char = null) {
      const target = char || this.active;
      if (!target) {
        this.overallCompletion = 0;
        return 0;
      }

      const appStore = Alpine.store('app');
      const activeTabIds = (appStore?.activeTabs || ['basics', 'body', 'mind', 'social', 'beliefs', 'priorities', 'skills', 'weapons', 'power', 'extras'])
        .filter(id => id !== 'steam');

      let totalCount = 0;
      let filledCount = 0;

      activeTabIds.forEach(tabId => {
        const { filled, total } = this.getTabCompletion(tabId, target);
        filledCount += filled;
        totalCount += total;
      });

      const res = Math.round((filledCount / (totalCount || 1)) * 100);
      if (!char || char.id === this.activeId) {
        this.overallCompletion = res;
      }
      return res;
    },

    getOverallCompletion(char = null) {
      if (char && char.id !== this.activeId) {
        return this.updateOverallCompletion(char);
      }
      if (this.overallCompletion === 0 && this.active) {
        return this.updateOverallCompletion();
      }
      return this.overallCompletion;
    },


    // ── Exportacion JSON (backup individual y masivo) ──────────────────
    async exportJSON() {
      if (!this.active) {
        Alpine.store('app').toast('No hay personaje activo para exportar.', 'warning');
        return;
      }
      await this._saveActive();
      await exportCharacterJSON(this.active);
      this.lastJsonExportTimestamp = Date.now();
      ls.set('superficha_last_export_timestamp', this.lastJsonExportTimestamp);
      Alpine.store('app').toast(`Backup de "${this.active.name}" descargado.`, 'success');
    },

    async collectFullBackupBundle() {
      const settingsStore = Alpine.store('settings');
      const emojisStore = Alpine.store('customEmojis');
      const tierlistStore = Alpine.store('tierlist');
      const unwrap = (v) => {
        if (v === null || v === undefined) return v;
        const raw = window.Alpine?.raw ? window.Alpine.raw(v) : v;
        return JSON.parse(JSON.stringify(raw));
      };

      let settingsData = ls.getJSON('superficha_settings', null);
      let dashboardBg = ls.getJSON('superficha_dashboard_bg_settings', null);
      let dashboardHeaderMedia = null;
      let tierlistBg = ls.getJSON('superficha_tierlist_bg_settings', null);
      let tierlistState = ls.getJSON('wimsf_tierlist_state_v1', null);
      let customEmojis = Array.isArray(emojisStore?.list) ? unwrap(emojisStore.list) : [];

      try {
        if (db?.meta?.get) {
          const [gEntry, dBgEntry, dHeadEntry, tBgEntry, tlEntry, emEntry] = await Promise.all([
            db.meta.get('global_settings').catch(() => null),
            db.meta.get('superficha_dashboard_bg_settings').catch(() => null),
            db.meta.get('superficha_dashboard_header_media').catch(() => null),
            db.meta.get('superficha_tierlist_bg_settings').catch(() => null),
            db.meta.get('wimsf_tierlist_state_v1').catch(() => null),
            db.meta.get('custom_emojis').catch(() => null),
          ]);
          if (gEntry?.value && typeof gEntry.value === 'object') settingsData = unwrap(gEntry.value);
          if (dBgEntry?.value && typeof dBgEntry.value === 'object') dashboardBg = unwrap(dBgEntry.value);
          if (dHeadEntry?.value && typeof dHeadEntry.value === 'object') dashboardHeaderMedia = unwrap(dHeadEntry.value);
          if (tBgEntry?.value && typeof tBgEntry.value === 'object') tierlistBg = unwrap(tBgEntry.value);
          if (tlEntry?.data && typeof tlEntry.data === 'object') tierlistState = unwrap(tlEntry.data);
          if (Array.isArray(emEntry?.data) && emEntry.data.length > 0) customEmojis = unwrap(emEntry.data);
        }
      } catch {
        // Fallback silencioso a memoria/localStorage
      }

      if (!tierlistState && tierlistStore && Array.isArray(tierlistStore.lists) && tierlistStore.lists.length > 0) {
        tierlistState = unwrap({
          lists: tierlistStore.lists,
          activeListId: tierlistStore.activeListId,
          guestCharacters: tierlistStore.guestCharacters || [],
          customTools: tierlistStore.customTools || [],
          customStamps: tierlistStore.customStamps || [],
        });
      }

      const customThemeKits = Array.isArray(settingsStore?.customThemeKits)
        ? unwrap(settingsStore.customThemeKits)
        : (ls.getJSON('superficha_custom_theme_kits', []) || []);

      const activeFavicon = settingsStore?.activeFavicon || ls.get('sys_active_favicon', '') || '';
      const activeFaviconName = settingsStore?.activeFaviconName || ls.get('sys_active_favicon_name', '') || '';
      const activeFaviconRaw = ls.get('sys_active_favicon_raw', '') || '';
      const recentFavicons = Array.isArray(settingsStore?.recentFavicons)
        ? unwrap(settingsStore.recentFavicons)
        : (ls.getJSON('sys_recent_favicons', []) || []);
      const faviconEasterEggUnlocked = Boolean(
        settingsStore?.faviconEasterEggUnlocked || ls.get('sys_easteregg_favicon', '') === 'true'
      );

      const favicon = (activeFavicon || recentFavicons.length > 0 || faviconEasterEggUnlocked)
        ? { activeFavicon, activeFaviconName, activeFaviconRaw, recentFavicons, faviconEasterEggUnlocked }
        : null;

      let customSectionTemplates = Array.isArray(this.customSectionTemplates) && this.customSectionTemplates.length > 0
        ? unwrap(this.customSectionTemplates)
        : (ls.getJSON('wimsf_custom_section_templates_v1', []) || []);
      try {
        if ((!customSectionTemplates || customSectionTemplates.length === 0) && db?.meta?.get) {
          const tplEntry = await db.meta.get('wimsf_custom_section_templates_v1').catch(() => null);
          if (Array.isArray(tplEntry?.data) && tplEntry.data.length > 0) {
            customSectionTemplates = unwrap(tplEntry.data);
          }
        }
      } catch { /* ignorar */ }

      const bundle = {
        settings: settingsData,
        customThemeKits,
        dashboardBg,
        dashboardHeaderMedia,
        tierlistBg,
        favicon,
        tierlistState,
        customEmojis,
        customSectionTemplates,
      };
      // Rehidratar cualquier idb-blob:// o ObjectURL a Base64 portable para el archivo de copia completa
      return await rehydrateBlobsToDataUrls(bundle);
    },

    async restoreFullBackupBundle(bundle, mode = 'merge') {
      if (!bundle || typeof bundle !== 'object') return;
      const settingsStore = Alpine.store('settings');
      const emojisStore = Alpine.store('customEmojis');
      const tierlistStore = Alpine.store('tierlist');

      // 1. Ajustes globales de apariencia/interfaz
      if (bundle.settings && typeof bundle.settings === 'object') {
        const cleanSettings = JSON.parse(JSON.stringify(bundle.settings));
        ls.setJSON('superficha_settings', cleanSettings);
        try {
          if (db?.meta?.put) {
            await db.meta.put({ key: 'global_settings', value: cleanSettings });
          }
        } catch { /* ignorar */ }
        if (settingsStore) {
          Object.keys(cleanSettings).forEach((k) => {
            if (k in settingsStore && typeof settingsStore[k] !== 'function') {
              settingsStore[k] = cleanSettings[k];
            }
          });
          settingsStore.applySettings?.();
        }
      }

      // 2. Kits de temas personalizados
      if (Array.isArray(bundle.customThemeKits) && bundle.customThemeKits.length > 0 && settingsStore) {
        const incoming = JSON.parse(JSON.stringify(bundle.customThemeKits));
        if (mode === 'replace') {
          settingsStore.customThemeKits = incoming;
        } else {
          const existing = Array.isArray(settingsStore.customThemeKits) ? [...settingsStore.customThemeKits] : [];
          for (const kit of incoming) {
            if (!existing.some((e) => e.id === kit.id)) {
              existing.push(kit);
            }
          }
          settingsStore.customThemeKits = existing;
        }
        settingsStore.saveCustomThemeKits?.();
      }

      // 3. Fondos personalizados (Dashboard y Tier List)
      if (bundle.dashboardBg && typeof bundle.dashboardBg === 'object') {
        const cleanBg = JSON.parse(JSON.stringify(bundle.dashboardBg));
        await dehydrateMediaBlobs(cleanBg);
        try {
          if (db?.meta?.put) {
            await db.meta.put({ key: 'superficha_dashboard_bg_settings', value: cleanBg, updatedAt: Date.now() });
          }
        } catch { /* ignorar */ }
        await settingsStore?.loadDashboardBgSettings?.();
      }
      if (bundle.dashboardHeaderMedia && typeof bundle.dashboardHeaderMedia === 'object') {
        const cleanHeadMedia = JSON.parse(JSON.stringify(bundle.dashboardHeaderMedia));
        await dehydrateMediaBlobs(cleanHeadMedia);
        try {
          if (db?.meta?.put) {
            await db.meta.put({ key: 'superficha_dashboard_header_media', value: cleanHeadMedia, updatedAt: Date.now() });
          }
        } catch { /* ignorar */ }
        await settingsStore?.loadDashboardHeaderMedia?.();
      }
      if (bundle.tierlistBg && typeof bundle.tierlistBg === 'object') {
        const cleanTlBg = JSON.parse(JSON.stringify(bundle.tierlistBg));
        await dehydrateMediaBlobs(cleanTlBg);
        try {
          if (db?.meta?.put) {
            await db.meta.put({ key: 'superficha_tierlist_bg_settings', value: cleanTlBg, updatedAt: Date.now() });
          }
        } catch { /* ignorar */ }
        await settingsStore?.loadTierlistBgSettings?.();
      }

      // 4. Favicon personalizado
      if (bundle.favicon && typeof bundle.favicon === 'object') {
        const fav = bundle.favicon;
        if (fav.faviconEasterEggUnlocked) {
          ls.set('sys_easteregg_favicon', 'true');
          if (settingsStore) settingsStore.faviconEasterEggUnlocked = true;
        }
        if (Array.isArray(fav.recentFavicons)) {
          ls.setJSON('sys_recent_favicons', fav.recentFavicons);
          if (settingsStore) settingsStore.recentFavicons = JSON.parse(JSON.stringify(fav.recentFavicons));
        }
        if (fav.activeFavicon) {
          ls.set('sys_active_favicon', fav.activeFavicon);
          ls.set('sys_active_favicon_name', fav.activeFaviconName || '');
          if (fav.activeFaviconRaw) ls.set('sys_active_favicon_raw', fav.activeFaviconRaw);
          if (settingsStore) {
            settingsStore.activeFavicon = fav.activeFavicon;
            settingsStore.activeFaviconName = fav.activeFaviconName || '';
            settingsStore.applyFavicon?.();
          }
        }
      }

      // 5. Emojis personalizados
      if (Array.isArray(bundle.customEmojis) && bundle.customEmojis.length > 0) {
        const incoming = JSON.parse(JSON.stringify(bundle.customEmojis));
        const current = Array.isArray(emojisStore?.list) ? [...emojisStore.list] : [];
        const finalList = mode === 'replace'
          ? incoming
          : [...current, ...incoming.filter((em) => !current.some((c) => c.id === em.id))];
        const dehydratedEmojis = JSON.parse(JSON.stringify(finalList));
        const emojiSwaps = new Map();
        await dehydrateMediaBlobs(dehydratedEmojis, { collectSwaps: emojiSwaps });
        applyObjectUrlSwapsInPlace(finalList, emojiSwaps);
        if (emojisStore) {
          emojisStore.list = finalList;
          emojisStore._rebuildLookup?.();
        }
        try {
          if (db?.meta?.put) {
            await db.meta.put({ key: 'custom_emojis', data: dehydratedEmojis, updatedAt: Date.now() });
          }
        } catch { /* ignorar */ }
      }

      // 6. Tier Lists guardadas (deshidratadas a Blobs binarios en IndexedDB)
      if (bundle.tierlistState && typeof bundle.tierlistState === 'object') {
        const cleanTl = JSON.parse(JSON.stringify(bundle.tierlistState));
        const dehydratedTl = JSON.parse(JSON.stringify(cleanTl));
        const tlSwaps = new Map();
        await dehydrateMediaBlobs(dehydratedTl, { collectSwaps: tlSwaps });
        applyObjectUrlSwapsInPlace(cleanTl, tlSwaps);
        try {
          if (db?.meta?.put) {
            await db.meta.put({ key: 'wimsf_tierlist_state_v1', data: dehydratedTl, updatedAt: Date.now() });
          }
        } catch { /* ignorar */ }
        if (tierlistStore) {
          if (typeof tierlistStore._applyParsedState === 'function') {
            tierlistStore._applyParsedState(cleanTl, true);
          } else if (typeof tierlistStore.loadSavedStateFromIndexedDB === 'function') {
            await tierlistStore.loadSavedStateFromIndexedDB();
          }
          tierlistStore.refreshIcons?.();
        }
      }

      // 7. Plantillas de Secciones Personalizadas
      if (Array.isArray(bundle.customSectionTemplates) && bundle.customSectionTemplates.length > 0) {
        const incoming = JSON.parse(JSON.stringify(bundle.customSectionTemplates));
        const current = Array.isArray(this.customSectionTemplates) ? [...this.customSectionTemplates] : [];
        const finalTemplates = mode === 'replace'
          ? incoming
          : [...current, ...incoming.filter((tpl) => tpl && !current.some((c) => c && c.id === tpl.id))];
        this.customSectionTemplates = finalTemplates;
        if (typeof this._persistCustomSectionTemplates === 'function') {
          await this._persistCustomSectionTemplates();
        } else {
          try { ls.setJSON('wimsf_custom_section_templates_v1', finalTemplates); } catch { /* ignorar */ }
        }
      }
    },

    async exportAllJSON(options = null) {
      if (this.isExportingBackup) return false;
      this.isExportingBackup = true;
      try {
        const opts = {
          includeCharacters: options?.includeCharacters !== false,
          includeFolders: options?.includeFolders !== false,
          includeConfig: options?.includeConfig !== false,
          includeKits: options?.includeKits !== false,
          includeTierLists: options?.includeTierLists !== false,
          includeEmojis: options?.includeEmojis !== false,
        };

        if (this.hasPendingChanges && this.active) {
          await this._saveActive(false);
        }

        const fullBundle = await this.collectFullBackupBundle();
        const filteredBundle = {
          includeFolders: opts.includeFolders,
          settings: opts.includeConfig ? fullBundle.settings : null,
          dashboardBg: opts.includeConfig ? fullBundle.dashboardBg : null,
          dashboardHeaderMedia: opts.includeConfig ? fullBundle.dashboardHeaderMedia : null,
          tierlistBg: opts.includeConfig ? fullBundle.tierlistBg : null,
          favicon: opts.includeConfig ? fullBundle.favicon : null,
          customSectionTemplates: opts.includeConfig ? (fullBundle.customSectionTemplates || []) : [],
          customThemeKits: opts.includeKits ? (fullBundle.customThemeKits || []) : [],
          tierlistState: opts.includeTierLists ? fullBundle.tierlistState : null,
          customEmojis: opts.includeEmojis ? (fullBundle.customEmojis || []) : [],
        };

        const charsToExport = opts.includeCharacters ? (this.list || []) : [];
        const foldersCount = opts.includeFolders && Array.isArray(this.folders) ? this.folders.length : 0;

        const hasAnyData = charsToExport.length > 0
          || foldersCount > 0
          || (filteredBundle.customThemeKits && filteredBundle.customThemeKits.length > 0)
          || (filteredBundle.customEmojis && filteredBundle.customEmojis.length > 0)
          || (filteredBundle.customSectionTemplates && filteredBundle.customSectionTemplates.length > 0)
          || Boolean(filteredBundle.tierlistState)
          || Boolean(filteredBundle.settings)
          || Boolean(filteredBundle.dashboardBg)
          || Boolean(filteredBundle.tierlistBg)
          || Boolean(filteredBundle.favicon);

        if (!hasAnyData) {
          Alpine.store('app').toast('No hay datos en las categorías seleccionadas para exportar.', 'warning');
          return false;
        }

        const packed = await exportAllCharactersZip(charsToExport, filteredBundle);
        const now = Date.now();
        this.lastJsonExportTimestamp = now;
        this.lastManualBackupTimestamp = now;
        ls.set('superficha_last_export_timestamp', now);
        ls.set('superficha_last_manual_backup_ts', now);
        const sizeLabel = packed?.zipBytes
          ? (packed.zipBytes >= 1024 * 1024
            ? `${(packed.zipBytes / (1024 * 1024)).toFixed(2)} MB`
            : `${Math.max(1, Math.round(packed.zipBytes / 1024))} KB`)
          : '';
        const parts = [];
        if (opts.includeCharacters && charsToExport.length > 0) parts.push(`${charsToExport.length} fichas`);
        if (opts.includeFolders && foldersCount > 0) parts.push(`${foldersCount} carpetas`);
        if (opts.includeConfig) parts.push('configuración');
        if (opts.includeKits && filteredBundle.customThemeKits.length > 0) parts.push(`${filteredBundle.customThemeKits.length} kits`);
        if (opts.includeTierLists && filteredBundle.tierlistState) parts.push('Tier Lists');
        if (opts.includeEmojis && filteredBundle.customEmojis.length > 0) parts.push(`${filteredBundle.customEmojis.length} emojis`);
        const detail = parts.length > 0 ? `: ${parts.join(', ')}` : '';
        Alpine.store('app').toast(
          `Copia sellada (.wimsf.zip) descargada${detail}${sizeLabel ? ' · ' + sizeLabel : ''}.`,
          'success'
        );
        return true;
      } catch (err) {
        console.error('[characters] Error generando copia de seguridad .zip:', err);
        Alpine.store('app')?.toast?.('Error al generar la copia de seguridad .zip.', 'error');
        return false;
      } finally {
        this.isExportingBackup = false;
      }
    },

    async exportFolderJSON(folderId) {
      if (!folderId) return;
      const count = this.getFolderCharCount(folderId);
      const folderName = this.getFolderName(folderId);
      if (count === 0) {
        Alpine.store('app')?.toast(`La carpeta «${folderName}» no contiene personajes para exportar.`, 'warning');
        return;
      }
      await this._saveActive();
      await exportFolderCharactersJSON(folderId, this.list, this.folders);
      Alpine.store('app')?.toast(`Copia de la carpeta «${folderName}» (${count} fichas) descargada.`, 'success');
    },

    async copyFolderJSONToClipboard(folderId) {
      if (!folderId) return;
      const count = this.getFolderCharCount(folderId);
      const folderName = this.getFolderName(folderId);
      if (count === 0) {
        Alpine.store('app')?.toast(`La carpeta «${folderName}» no contiene personajes para copiar.`, 'warning');
        return;
      }
      await this._saveActive();
      const jsonStr = await buildFolderJSONString(folderId, this.list, this.folders);
      if (!jsonStr) return;

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(jsonStr);
        } else {
          const ta = document.createElement('textarea');
          ta.value = jsonStr;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        Alpine.store('app')?.toast(`¡JSON de la carpeta «${folderName}» (${count} fichas) copiado al portapapeles!`, 'success');
      } catch (err) {
        console.warn('[characters] Error copiando carpeta al portapapeles:', err);
        Alpine.store('app')?.toast('No se pudo acceder al portapapeles.', 'error');
      }
    },

    // ── Previsualización antes de Importar (JSON Preview) ───────────────
    openImportPreview(result, sourceName = 'Archivo JSON') {
      if (!result) return;
      this.jsonPreview.sourceName = sourceName;
      this.jsonPreview.showRaw = false;
      this.jsonPreview.copiedRaw = false;

      if (result.isRosterBackup && Array.isArray(result.characters)) {
        this.jsonPreview.isRoster = true;
        this.jsonPreview.isFolderBackup = result.subType === 'superficha_folder_backup' || !!result.folder;
        this.jsonPreview.folderInfo = result.folder || null;
        this.jsonPreview.char = null;
        this.jsonPreview.existingMatch = null;
        this.jsonPreview.characters = result.characters;
        this.jsonPreview.folders = result.folders || [];
        this.jsonPreview.exportedAt = result.exportedAt || null;
        this.jsonPreview.rosterImportMode = 'merge';
        this.jsonPreview.appBundle = result.appBundle || null;
        this.jsonPreview.hasAppBundle = Boolean(result.hasAppBundle);
        this.jsonPreview.includeAppBundle = Boolean(result.hasAppBundle);
        this.jsonPreview.confirmingReplace = false;
        this.jsonPreview.zipVerified = Boolean(result.zipVerified);
        this.jsonPreview.zipMediaCount = Number(result.zipMediaCount || 0);
        this.jsonPreview.rawJSON = JSON.stringify(result, null, 2);
      } else {
        this.jsonPreview.isRoster = false;
        this.jsonPreview.isFolderBackup = false;
        this.jsonPreview.folderInfo = null;
        this.jsonPreview.characters = [];
        this.jsonPreview.folders = [];
        this.jsonPreview.appBundle = null;
        this.jsonPreview.hasAppBundle = false;
        this.jsonPreview.includeAppBundle = false;
        this.jsonPreview.confirmingReplace = false;
        this.jsonPreview.zipVerified = false;
        this.jsonPreview.zipMediaCount = 0;
        this.jsonPreview.char = result;
        this.jsonPreview.rawJSON = JSON.stringify(result, null, 2);

        // Detectar si ya existe un personaje con el mismo ID o nombre (case-insensitive)
        const norm = (str) => (str || '').trim().toLowerCase();
        const targetName = norm(result.name);
        const match = this.list.find(c => {
          if (result.id && c.id === result.id) return true;
          if (targetName && norm(c.name) === targetName) return true;
          return false;
        });
        this.jsonPreview.existingMatch = match || null;
      }

      this.jsonPreview.isOpen = true;
      if (typeof window !== 'undefined' && window.lucide) {
        setTimeout(() => window.lucide.createIcons(), 60);
      }
    },

    closeImportPreview() {
      this.jsonPreview.isOpen = false;
      this.jsonPreview.isFolderBackup = false;
      this.jsonPreview.folderInfo = null;
      this.jsonPreview.char = null;
      this.jsonPreview.characters = [];
      this.jsonPreview.folders = [];
      this.jsonPreview.appBundle = null;
      this.jsonPreview.hasAppBundle = false;
      this.jsonPreview.includeAppBundle = false;
      this.jsonPreview.confirmingReplace = false;
      this.jsonPreview.zipVerified = false;
      this.jsonPreview.zipMediaCount = 0;
      this.jsonPreview.existingMatch = null;
      this.jsonPreview.rawJSON = '';
      this.jsonPreview.showRaw = false;
      this.jsonPreview.copiedRaw = false;
    },

    async confirmImportAsNew() {
      if (!this.jsonPreview.char) return;
      try {
        const charData = JSON.parse(JSON.stringify(this.jsonPreview.char));
        delete charData._sourceFile;
        charData.id = crypto.randomUUID();
        charData.createdAt = Date.now();
        charData.updatedAt = Date.now();
        const char = this._ensureDefaults(charData);
        this.list.push(char);
        await this._persist(char);
        await this.selectActive(char.id);
        this.closeImportPreview();
        Alpine.store('app')?.toast(`"${char.name}" se importó como nueva ficha.`, 'success');
        Alpine.store('app')?.closeDashboard?.();
        Alpine.store('settings')?.closeModal?.();
      } catch (e) {
        console.error('[characters] Error importando como nueva ficha:', e);
        Alpine.store('app')?.toast('Error al guardar la nueva ficha.', 'error');
      }
    },

    async confirmImportOverwrite() {
      if (!this.jsonPreview.char || !this.jsonPreview.existingMatch) return;
      try {
        const matchId = this.jsonPreview.existingMatch.id;
        const charData = JSON.parse(JSON.stringify(this.jsonPreview.char));
        charData.id = matchId;
        charData.updatedAt = Date.now();
        const updatedChar = this._ensureDefaults(charData);

        const idx = this.list.findIndex(c => c.id === matchId);
        if (idx !== -1) {
          this.list[idx] = updatedChar;
        }
        await this._persist(updatedChar);
        await this.selectActive(matchId);
        this.closeImportPreview();
        Alpine.store('app')?.toast(`"${updatedChar.name}" fue sobrescrita con los datos del JSON.`, 'success');
        Alpine.store('app')?.closeDashboard?.();
        Alpine.store('settings')?.closeModal?.();
      } catch (e) {
        console.error('[characters] Error sobrescribiendo ficha:', e);
        Alpine.store('app')?.toast('Error al actualizar la ficha.', 'error');
      }
    },

    async confirmImportRoster(mode = 'merge') {
      if (!this.jsonPreview.isRoster || !Array.isArray(this.jsonPreview.characters)) return;
      try {
        if (mode === 'replace') {
          if (typeof indexedDB !== 'undefined') {
            await db.characters.clear();
          }
          this.list = [];
          if (!this.jsonPreview.isFolderBackup) {
            this.folders = [];
          }
        }

        if (Array.isArray(this.jsonPreview.folders) && this.jsonPreview.folders.length > 0) {
          for (const f of this.jsonPreview.folders) {
            if (!this.folders.some(existing => existing.id === f.id)) {
              this.folders.push(f);
            }
          }
          await this.saveFolders();
        } else if (mode === 'replace' && !this.jsonPreview.isFolderBackup) {
          await this.saveFolders();
        }

        let count = 0;
        let lastImportedId = null;
        for (const rawChar of this.jsonPreview.characters) {
          const charData = JSON.parse(JSON.stringify(rawChar));
          delete charData._sourceFile;
          if (mode === 'merge') {
            charData.id = crypto.randomUUID();
          } else {
            charData.id = charData.id || crypto.randomUUID();
          }
          charData.createdAt = charData.createdAt || Date.now();
          charData.updatedAt = Date.now();
          const char = this._ensureDefaults(charData);
          this.list.push(char);
          await this._persist(char);
          lastImportedId = char.id;
          count++;
        }

        if (lastImportedId) {
          await this.selectActive(lastImportedId);
        }

        const restoredBundle = Boolean(this.jsonPreview.hasAppBundle && this.jsonPreview.includeAppBundle && this.jsonPreview.appBundle);
        if (restoredBundle) {
          await this.restoreFullBackupBundle(this.jsonPreview.appBundle, mode);
        }

        this.closeImportPreview();
        const extraMsg = restoredBundle ? ' + ajustes/extras restaurados' : '';
        Alpine.store('app')?.toast(`Respaldo importado: ${count} fichas${extraMsg}.`, 'success');
        Alpine.store('app')?.closeDashboard?.();
        Alpine.store('settings')?.closeModal?.();
      } catch (e) {
        console.error('[characters] Error importando paquete de roster:', e);
        Alpine.store('app')?.toast('Error al importar el respaldo de roster.', 'error');
      }
    },

    async copyPreviewRawJSON() {
      if (!this.jsonPreview.rawJSON) return;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(this.jsonPreview.rawJSON);
        } else {
          const ta = document.createElement('textarea');
          ta.value = this.jsonPreview.rawJSON;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        this.jsonPreview.copiedRaw = true;
        setTimeout(() => { this.jsonPreview.copiedRaw = false; }, 2000);
        Alpine.store('app')?.toast('Código JSON copiado al portapapeles.', 'success');
      } catch {
        Alpine.store('app')?.toast('No se pudo copiar el texto.', 'error');
      }
    },

    async copyActiveJSONToClipboard() {
      if (!this.active) {
        Alpine.store('app')?.toast('No hay personaje activo para copiar.', 'warning');
        return;
      }
      await this._saveActive();
      const rawChar = (typeof window !== 'undefined' && window.Alpine?.raw)
        ? window.Alpine.raw(this.active)
        : this.active;
      const data = JSON.parse(JSON.stringify(rawChar));
      if (this.active.powerScaling) {
        const rawPS = (typeof window !== 'undefined' && window.Alpine?.raw)
          ? window.Alpine.raw(this.active.powerScaling)
          : this.active.powerScaling;
        data.powerScaling = JSON.parse(JSON.stringify(rawPS));
      }
      await rehydrateBlobsToDataUrls(data);
      const jsonStr = JSON.stringify(data, null, 2);
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(jsonStr);
        } else {
          const ta = document.createElement('textarea');
          ta.value = jsonStr;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        Alpine.store('app')?.toast(`¡JSON de "${this.active.name}" copiado al portapapeles!`, 'success');
      } catch (err) {
        console.warn('[characters] Error copiando JSON activo:', err);
        Alpine.store('app')?.toast('No se pudo copiar al portapapeles.', 'error');
      }
    },

    async pasteJSONFromClipboard() {
      try {
        let text = '';
        if (navigator.clipboard?.readText) {
          text = await navigator.clipboard.readText();
        }
        if (!text || !text.trim()) {
          Alpine.store('app')?.toast('El portapapeles no contiene texto legible.', 'warning');
          this.jsonPreview.manualInputOpen = true;
          return;
        }
        const result = await importCharacterJSON(text.trim());
        this.openImportPreview(result, 'Portapapeles');
      } catch (err) {
        console.warn('[characters] Error leyendo portapapeles:', err);
        this.jsonPreview.manualInputOpen = true;
        Alpine.store('app')?.toast('Pega el código JSON en el campo manual.', 'info');
      }
    },

    async processManualJSONInput() {
      const text = this.jsonPreview.manualInputText;
      if (!text || !text.trim()) {
        Alpine.store('app')?.toast('Por favor introduce un texto o JSON válido.', 'warning');
        return;
      }
      try {
        const result = await importCharacterJSON(text.trim());
        this.jsonPreview.manualInputText = '';
        this.jsonPreview.manualInputOpen = false;
        this.openImportPreview(result, 'Entrada Manual');
      } catch (err) {
        Alpine.store('app')?.toast(err.message || 'JSON inválido.', 'error');
      }
    },

    async handleBackupZipDrop(event) {
      event.preventDefault();
      const rawFiles = event.dataTransfer?.files;
      if (!rawFiles || rawFiles.length === 0) {
        Alpine.store('app')?.toast?.('Solo se aceptan archivos .zip / .wimsf.zip de copia de seguridad (no texto ni archivos sueltos).', 'warning');
        return;
      }
      if (rawFiles.length > 1) {
        Alpine.store('app')?.toast?.('Arrastra un único archivo .zip / .wimsf.zip de copia de seguridad. No se admiten archivos sueltos.', 'error');
        return;
      }
      await this.importBackupZip(rawFiles[0]);
    },

    async importBackupZip(eventOrFile) {
      let file = null;
      if (eventOrFile instanceof File) {
        file = eventOrFile;
      } else if (eventOrFile?.target?.files?.[0]) {
        file = eventOrFile.target.files[0];
      }
      if (!file) return;

      if (!isAllowedBackupArchiveName(file.name)) {
        Alpine.store('app')?.toast?.(
          'Archivo rechazado: solo se admiten copias de seguridad en formato .zip / .wimsf.zip (no archivos sueltos).',
          'error'
        );
        if (eventOrFile?.target && 'value' in eventOrFile.target) {
          eventOrFile.target.value = '';
        }
        return;
      }

      this.isVerifyingBackup = true;
      try {
        const result = await importBackupZipArchive(file);
        this.openImportPreview(result, file.name);
      } catch (err) {
        console.warn('[characters] Copia de seguridad .zip rechazada:', err);
        Alpine.store('app')?.toast?.(
          err?.message || 'Copia de seguridad rechazada: el archivo está corrupto o fue modificado.',
          'error'
        );
      } finally {
        this.isVerifyingBackup = false;
        if (eventOrFile?.target && 'value' in eventOrFile.target) {
          eventOrFile.target.value = '';
        }
      }
    },

    async handleJSONDrop(event) {
      event.preventDefault();
      const rawFiles = event.dataTransfer?.files;
      if (rawFiles && rawFiles.length > 0) {
        // Si el usuario arrastra un respaldo .zip / .wimsf.zip al tablero, verificarlo estrictamente
        if (rawFiles.length === 1 && isAllowedBackupArchiveName(rawFiles[0].name)) {
          await this.importBackupZip(rawFiles[0]);
          return;
        }
        // Filtrar archivos con extensión .json o MIME application/json
        const jsonFiles = Array.from(rawFiles).filter(f => {
          const name = (f.name || '').toLowerCase();
          return name.endsWith('.json') || f.type === 'application/json' || f.type === '';
        });

        if (jsonFiles.length === 0) {
          Alpine.store('app')?.toast('Por favor arrastra archivos válidos con extensión .json.', 'warning');
          return;
        }

        // ── CASO A: Se arrastra 1 solo archivo ──────────────────────────────
        if (jsonFiles.length === 1) {
          const file = jsonFiles[0];
          try {
            const result = await importCharacterJSON(file);
            // Si el archivo contiene múltiples personajes internamente (ej. un array o paquete de roster)
            if (result && result.isRosterBackup && Array.isArray(result.characters)) {
              result.characters.forEach(c => {
                c._sourceFile = file.name;
              });
              this.openImportPreview(result, `${file.name} (${result.characters.length} personajes)`);
            } else if (result) {
              result._sourceFile = file.name;
              this.openImportPreview(result, file.name);
            }
          } catch (e) {
            Alpine.store('app')?.toast(e.message || 'Error al procesar el archivo arrastrado.', 'error');
          }
          return;
        }

        // ── CASO B: Se arrastran 2 o más archivos JSON separados a la vez ───
        const allChars = [];
        const allFolders = [];
        const processedFileNames = [];
        const failedFiles = [];

        for (const file of jsonFiles) {
          try {
            const result = await importCharacterJSON(file);
            processedFileNames.push(file.name);

            if (result && result.isRosterBackup && Array.isArray(result.characters)) {
              result.characters.forEach(c => {
                c._sourceFile = file.name;
                allChars.push(c);
              });
              if (Array.isArray(result.folders)) {
                allFolders.push(...result.folders);
              }
            } else if (result) {
              result._sourceFile = file.name;
              allChars.push(result);
            }
          } catch (fileErr) {
            console.warn(`[characters] Error al leer archivo ${file.name}:`, fileErr);
            failedFiles.push(file.name);
          }
        }

        if (allChars.length === 0) {
          Alpine.store('app')?.toast('Ninguno de los archivos arrastrados contiene información válida de personajes.', 'error');
          return;
        }

        if (failedFiles.length > 0) {
          Alpine.store('app')?.toast(`Se ignoraron ${failedFiles.length} archivo(s) no compatibles.`, 'warning');
        }

        // Si los archivos procesados en conjunto sumaron solo 1 personaje
        if (allChars.length === 1) {
          this.openImportPreview(allChars[0], processedFileNames[0] || 'Archivo JSON');
          return;
        }

        // Múltiples personajes provenientes de múltiples archivos separados
        const aggregatedRoster = {
          isRosterBackup: true,
          subType: 'superficha_multi_file_drop',
          totalCharacters: allChars.length,
          characters: allChars,
          folders: allFolders,
          sourceFiles: processedFileNames,
          exportedAt: Date.now()
        };

        this.openImportPreview(
          aggregatedRoster,
          `${processedFileNames.length} archivos JSON (${allChars.length} personajes)`
        );
        return;
      }

      // Soporte para texto plano arrastrado que contenga código JSON
      const text = event.dataTransfer?.getData('text');
      if (text && text.trim()) {
        try {
          const result = await importCharacterJSON(text.trim());
          this.openImportPreview(result, 'Texto Arrastrado');
        } catch (e) {
          Alpine.store('app')?.toast(e.message || 'El texto arrastrado no es un JSON válido.', 'error');
        }
      }
    },

    async importJSON(eventOrFile) {
      let file = null;
      let sourceName = 'Archivo JSON';
      if (eventOrFile instanceof File) {
        file = eventOrFile;
        sourceName = file.name;
      } else if (eventOrFile?.target?.files?.[0]) {
        file = eventOrFile.target.files[0];
        sourceName = file.name;
      }
      if (!file) return;

      try {
        const result = await importCharacterJSON(file);
        this.openImportPreview(result, sourceName);
      } catch (e) {
        Alpine.store('app')?.toast(e.message || 'Error al importar el archivo.', 'error');
      }

      if (eventOrFile?.target && 'value' in eventOrFile.target) {
        eventOrFile.target.value = '';
      }
    },

    triggerJSONImport() {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.onchange = (e) => this.importJSON(e);
      input.click();
    },

    // ── Auto-guardado Inteligente por Intervalos y Inactividad ─────────
    scheduleAutoSave() {
      if (this.active?.isLocked) {
        return;
      }
      this.clearTabCompletionCache();
      this.hasPendingChanges = true;
      if (this.saveStatus !== 'pending' && this.saveStatus !== 'saving') {
        this.saveStatus = 'pending';
      }

      if (this._idleSaveTimer) {
        clearTimeout(this._idleSaveTimer);
        this._idleSaveTimer = null;
      }
      if (this.autoSaveIntervalMs > 0) {
        this._idleSaveTimer = setTimeout(() => {
          if (this.hasPendingChanges && this.active && !this.active.isLocked && !this._isSaving) {
            this._saveActive(false);
          }
        }, this.autoSaveIdleMs);
      }
    },

    async forceSave() {
      if (this.active?.isLocked) {
        Alpine.store('app')?.toast('Ficha bloqueada: Desbloquéala desde el candado para guardar cambios.', 'warning');
        return;
      }
      if (this._idleSaveTimer) {
        clearTimeout(this._idleSaveTimer);
        this._idleSaveTimer = null;
      }
      await this._saveActive(true);
    },

    saveIfPendingSync() {
      if (this.hasPendingChanges && this.active && !this.active.isLocked) {
        try {
          this.active.updatedAt = Date.now();
          const raw = window.Alpine?.raw ? window.Alpine.raw(this.active) : this.active;
          const safeClone = replaceObjectUrlsWithRefsSync(JSON.parse(JSON.stringify(raw)));
          const str = JSON.stringify(safeClone);
          // Solo respaldar en localStorage si el payload es liviano (<1MB) para prevenir QuotaExceededError
          if (str.length < 1000000) {
            ls.setJSON('superficha_active_char_backup', {
              id: this.active.id,
              updatedAt: this.active.updatedAt,
              data: safeClone
            });
          }
        } catch (_) {
          // Fallback silencioso; IndexedDB es la fuente de verdad primaria
        }
      }
    },

    async saveIfPending() {
      if (this.hasPendingChanges && this.active && !this.active.isLocked && !this._isSaving) {
        await this._saveActive(false);
      }
    },

    async _saveActive(notifySuccess = false) {
      if (this._isSaving) return;
      const char = this.active;
      if (!char) return;
      if (char.isLocked) {
        if (notifySuccess) {
          Alpine.store('app')?.toast('Ficha protegida contra edición.', 'warning');
        }
        return;
      }

      // Cancelar cualquier temporizador de idle pendiente ya que estamos guardando en este instante
      if (this._idleSaveTimer) {
        clearTimeout(this._idleSaveTimer);
        this._idleSaveTimer = null;
      }

      this._isSaving = true;
      this.saveStatus = 'saving';
      try {
        char.updatedAt = Date.now();
        await this._persist(char);
        ls.remove('superficha_active_char_backup');
        this.hasPendingChanges = false;
        this.saveStatus = 'saved';
        this.lastSavedTime = Date.now();
        this.saveError = null;
        this.updateOverallCompletion();
        if (notifySuccess) {
          Alpine.store('app')?.toast('Ficha guardada manualmente ✓', 'success');
        }
      } catch (e) {
        console.error('[characters] Error en auto-guardado:', e);
        this.saveStatus = 'error';
        this.saveError = e.message || 'Error de persistencia';
        Alpine.store('app')?.toast('Error al guardar datos. Haz clic para reintentar.', 'error', {
          label: 'REINTENTAR',
          onClick: () => this.forceSave()
        });
      } finally {
        this._isSaving = false;
      }
    },

    async _persist(char) {
      if (!char) return;
      let clone;
      try {
        const raw = window.Alpine?.raw ? window.Alpine.raw(char) : char;
        clone = JSON.parse(JSON.stringify(raw));
      } catch (cloneErr) {
        try {
          clone = JSON.parse(JSON.stringify(char));
        } catch (jsonErr) {
          console.error('[characters] Error de serialización al persistir ficha:', cloneErr, jsonErr);
          throw cloneErr;
        }
      }
      // Externalizar imágenes/medios Base64 a Blobs binarios en IndexedDB y liberar RAM en vivo
      const swaps = new Map();
      await dehydrateMediaBlobs(clone, { collectSwaps: swaps });
      await db.characters.put(clone);
      if (swaps.size > 0) {
        applyObjectUrlSwapsInPlace(char, swaps);
      }
    }
  });
}
