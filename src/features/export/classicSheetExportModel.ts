/**
 * @file src/features/export/classicSheetExportModel.ts
 * Fase 1 — Modelo de datos, inventario inteligente de secciones y utilidades
 * para la exportación visual multipágina de Ficha B (Clásica).
 */

import { ALL_TABS } from '@app/constants.ts';
import type { TierlistVisualScale } from '@features/tierlist/tierlistVisualExporter.ts';

export type ClassicExportFormat = 'zip-png' | 'zip-webp' | 'pdf' | 'png-single';
export type ClassicExportTheme = 'theme' | 'dark' | 'light';
export type ClassicExportBackground = 'sheet' | 'solid' | 'transparent';
export type ClassicExportOrientation = 'portrait' | 'landscape';

export interface ClassicExportSectionItem {
  /** ID de sección del sistema ('basics', 'body', ...) o ID de customTab ('ct_...') */
  id: string;
  label: string;
  icon: string;
  kind: 'system' | 'custom';
  hasContent: boolean;
  filledCount: number;
  summary: string;
  defaultSelected: boolean;
}

export interface ClassicExportProgress {
  phase: 'preparing' | 'rendering' | 'packaging' | 'done';
  current: number;
  total: number;
  sectionId?: string;
  sectionLabel?: string;
}

export interface ClassicExportOptions {
  /** IDs de secciones a incluir; si se omite, se usan las preseleccionadas con contenido */
  sectionIds?: string[];
  format?: ClassicExportFormat;
  orientation?: ClassicExportOrientation;
  theme?: ClassicExportTheme;
  background?: ClassicExportBackground;
  scale?: TierlistVisualScale;
  includeImages?: boolean;
  showPageNumbers?: boolean;
  showHeaderBanner?: boolean;
  onProgress?: (progress: ClassicExportProgress) => void;
  signal?: AbortSignal;
}

export interface ClassicExportPageArtifact {
  sectionId: string;
  sectionLabel: string;
  filename: string;
  mimeType: string;
  bytes: Uint8Array;
  width: number;
  height: number;
  effectiveScale: number;
}

export interface ClassicExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  format: ClassicExportFormat;
  pageCount: number;
  pages: ClassicExportPageArtifact[];
}

function cleanStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countNonEmptyStrings(values: unknown[]): number {
  let count = 0;
  for (const v of values) {
    if (cleanStr(v)) count++;
  }
  return count;
}

function countNonEmptyArray(arr: unknown): number {
  if (!Array.isArray(arr)) return 0;
  return arr.filter((item) => {
    if (typeof item === 'string') return Boolean(cleanStr(item));
    if (item && typeof item === 'object') {
      return Object.values(item as Record<string, unknown>).some((v) =>
        Array.isArray(v) ? v.length > 0 : Boolean(cleanStr(v))
      );
    }
    return false;
  }).length;
}

function countCustomFieldList(fields: unknown): number {
  if (!Array.isArray(fields)) return 0;
  let total = 0;
  for (const f of fields) {
    if (!f || typeof f !== 'object') continue;
    const rec = f as Record<string, unknown>;
    const type = String(rec.type || '');

    if (type === 'divider' || type === 'spacer') {
      continue;
    }

    if (type === 'card' || type === 'group' || type === 'toggle') {
      const innerCount = countCustomFieldList(rec.fields);
      if (innerCount > 0) total += innerCount;
      else if (cleanStr(rec.cardSubtitle)) total++;
      continue;
    }

    if (type === 'columns') {
      if (Array.isArray(rec.columns)) {
        for (const col of rec.columns as Array<Record<string, unknown>>) {
          total += countCustomFieldList(col?.fields);
        }
      }
      continue;
    }

    if (type === 'tabs') {
      if (Array.isArray(rec.tabs)) {
        for (const tab of rec.tabs as Array<Record<string, unknown>>) {
          total += countCustomFieldList(tab?.fields);
        }
      }
      continue;
    }

    if (type === 'heading') {
      if (cleanStr(rec.label)) total++;
      continue;
    }

    if (type === 'stat') {
      if (rec.current !== undefined || rec.max !== undefined) total++;
      continue;
    }

    if (type === 'scale' || type === 'rating') {
      if (rec.value !== undefined && rec.value !== null && rec.value !== '') total++;
      continue;
    }

    if (type === 'checklist' || type === 'ranking') {
      if (Array.isArray(rec.items) && rec.items.some((it: any) => cleanStr(it?.text ?? it))) total++;
      continue;
    }

    if (type === 'matrix') {
      const rows = Array.isArray(rec.rows) ? rec.rows : [];
      const hasMatrixData = rows.some(
        (r: any) =>
          cleanStr(r?.label) ||
          (Array.isArray(r?.cells) && r.cells.some((c: unknown) => Boolean(cleanStr(c))))
      );
      if (hasMatrixData) total++;
      continue;
    }

    if (type === 'color_palette') {
      if (Array.isArray(rec.swatches) && rec.swatches.length > 0) total++;
      continue;
    }

    if (type === 'gallery') {
      if (Array.isArray(rec.items) && rec.items.some((it: any) => Boolean(cleanStr(typeof it === 'string' ? it : it?.url || it?.dataUrl)))) {
        total++;
      }
      continue;
    }

    if (type === 'image') {
      if (cleanStr(rec.imageUrl) || cleanStr(rec.value) || cleanStr(rec.dataUrl)) total++;
      continue;
    }

    if (type === 'time_cost') {
      if (cleanStr(rec.td) || cleanStr(rec.cd) || cleanStr(rec.cost)) total++;
      continue;
    }

    if (type === 'char_link') {
      if (Array.isArray(rec.links) && rec.links.length > 0) total++;
      else if (cleanStr(rec.value)) total++;
      continue;
    }

    if (type === 'collection') {
      if (Array.isArray(rec.items)) {
        for (const it of rec.items as Array<Record<string, unknown>>) {
          const itemInner = countCustomFieldList(it?.fields);
          if (itemInner > 0) total += itemInner;
          else if (cleanStr(it?.title) || cleanStr(it?.subtitle) || cleanStr(it?.description) || cleanStr(it?.imageUrl)) total++;
        }
      }
      continue;
    }

    if (cleanStr(rec.value) || (rec.locked && cleanStr(rec.placeholder))) total++;
    else if (cleanStr(rec.customNote)) total++;
    else if (Array.isArray(rec.selectedValues) && rec.selectedValues.length > 0) total++;
    else if (typeof rec.imageUrl === 'string' && rec.imageUrl.trim()) total++;
    else if (Array.isArray(rec.links) && rec.links.length > 0) total++;
  }
  return total;
}

function inspectSystemSection(char: any, tabId: string): { filledCount: number; summary: string } {
  switch (tabId) {
    case 'basics': {
      const b = char?.basics || {};
      const quotesCount = countNonEmptyArray(b.quotes);
      const filled =
        countNonEmptyStrings([
          b.fullName || b.name || char?.name,
          b.nickname || b.alias,
          b.role,
          b.race || b.species,
          b.realAge || b.age,
          b.apparentAge,
          b.genderPronouns || b.gender,
          b.orientation,
          b.alignment,
          b.quote,
          b.shortBio,
        ]) + quotesCount;
      const hasMedia = Boolean(b.avatarDataUrl || b.bannerDataUrl || char?.avatar);
      const total = filled + (hasMedia ? 1 : 0);
      return {
        filledCount: total,
        summary: total > 0 ? `${filled} datos${hasMedia ? ' · media' : ''}` : 'Vacía',
      };
    }
    case 'body': {
      const body = char?.body || {};
      const filled = countNonEmptyStrings([
        body.height,
        body.weight,
        body.build,
        body.skinColor || body.skinTone,
        body.hairColor || body.hair,
        body.eyeColor || body.eyes,
        body.distinctiveMarks || body.distinctiveFeatures,
        body.clothingStyle || body.outfit,
        body.notableAccessories,
        body.bodyModifications,
        body.voice,
        body.postureBodyLanguage || body.mannerisms,
        body.scentAroma,
        body.facialExpression,
        body.speciesPhenotype,
        body.physicalCondition,
        body.presenceAura,
        body.physicalDescription,
      ]);
      return {
        filledCount: filled,
        summary: filled > 0 ? `${filled} rasgos físicos` : 'Vacía',
      };
    }
    case 'mind': {
      const m = char?.mind || {};
      const modifiedAxes = Array.isArray(m.axes) ? m.axes.filter((a: any) => a && Number(a.value) !== 50).length : 0;
      const filled =
        countNonEmptyStrings([
          m.personalitySummary,
          m.virtues || m.strengths,
          m.flaws,
          m.mbti,
          m.fobiasTraumas || m.fears,
          m.defenseMechanisms,
          m.triggers,
          m.habitsCompulsions || m.habits,
          m.sanityNotes,
          m.sanityAnchor,
        ]) + modifiedAxes;
      return {
        filledCount: filled,
        summary: filled > 0 ? `${filled} rasgos${modifiedAxes > 0 ? ` · ${modifiedAxes} ejes` : ''}` : 'Vacía',
      };
    }
    case 'social': {
      const s = char?.social || {};
      const rels = countNonEmptyArray(s.relations || s.relationships || char?.relationships);
      const facs = countNonEmptyArray(s.factions);
      const filled =
        countNonEmptyStrings([
          s.faction || s.affiliation,
          s.reputation,
          s.originResidencia,
          s.titlesEpithets,
          s.socialMask,
          s.lifestyleStandard,
          s.communicationStyle,
          s.rumorsPublicView,
          s.debtsFavors,
          s.rivalsEnemies || s.enemies,
          s.dependents,
          s.languages,
          s.networkInfluence,
        ]) +
        rels +
        facs;
      return {
        filledCount: filled,
        summary: filled > 0 ? (rels > 0 ? `${rels} vínculos · ${filled - rels} notas` : `${filled} campos`) : 'Vacía',
      };
    }
    case 'beliefs': {
      const b = char?.beliefs || {};
      const filled = countNonEmptyStrings([
        b.moralCode || b.codeOfHonor,
        b.religion,
        b.loves || b.values,
        b.hates,
        b.redLine || b.taboos,
        b.worldview || b.philosophy,
        b.superstitions,
        b.selfImage,
        b.biasesPrejudices,
        b.blindSpots,
        b.originEvent,
        b.authorityStance,
        b.statedVsActive,
      ]);
      return {
        filledCount: filled,
        summary: filled > 0 ? `${filled} principios` : 'Vacía',
      };
    }
    case 'priorities': {
      const pr = char?.priorities || {};
      const goals = countNonEmptyArray(pr.secondaryGoals || pr.goals || pr.objectives);
      const filled =
        countNonEmptyStrings([
          pr.mainGoal || pr.longTermGoal,
          pr.greatestFear,
          pr.deepMotivation || pr.motivation,
          pr.currentConflict,
          pr.maxLoyalty,
          pr.sacrificeLine,
          pr.wantVsNeed,
          pr.timeHorizonUrgency,
          pr.failureReaction,
          pr.conflictHierarchy,
          pr.victoryFantasy,
        ]) + goals;
      return {
        filledCount: filled,
        summary: filled > 0 ? `${filled} objetivos` : 'Vacía',
      };
    }
    case 'skills': {
      const count = countNonEmptyArray(char?.skills);
      return {
        filledCount: count,
        summary: count > 0 ? `${count} ${count === 1 ? 'habilidad' : 'habilidades'}` : 'Sin habilidades',
      };
    }
    case 'weapons': {
      const count = countNonEmptyArray(char?.weapons);
      return {
        filledCount: count,
        summary: count > 0 ? `${count} ${count === 1 ? 'arma/objeto' : 'armas/objetos'}` : 'Sin arsenal',
      };
    }
    case 'power': {
      const ps = char?.powerScaling || {};
      const feats = countNonEmptyArray(ps.feats);
      const hax = countNonEmptyArray(ps.haxList);
      const res = countNonEmptyArray(ps.resistancesList);
      const stats = countNonEmptyStrings([
        ps.overallTier,
        ps.overallTierCustom,
        ps.tier,
        ps.tierCustom,
        ps.dc,
        ps.strikingStrength,
        ps.durability,
        ps.speed,
        ps.speedTravel,
        ps.speedCombat,
        ps.speedReaction,
        ps.speedAttack,
        ps.liftingStrength,
        ps.range,
        ps.iq || ps.intelligence,
        ps.biq,
        ps.stamina,
        ps.standardEquipment,
        ps.weaknesses,
        ps.resistancesNotes,
        ps.summary,
      ]);
      const total = stats + feats + hax + res;
      return {
        filledCount: total,
        summary: total > 0 ? `${stats} stats${feats > 0 ? ` · ${feats} hazañas` : ''}` : 'Vacía',
      };
    }
    case 'extras': {
      const ex = char?.extras || {};
      const tracks = countNonEmptyArray(ex.mediaTracks);
      const gallery = countNonEmptyArray(ex.gallery);
      const filled =
        countNonEmptyStrings([
          ex.voiceActor,
          ex.charClass || ex.class,
          ex.fgcStyle,
          ex.backstory,
          ex.curiosities,
          ex.playlist,
          ex.secondaryLikes,
          ex.conceptInspirations,
          ex.narrativeRoleTropes,
          ex.sentimentalItems,
          ex.aestheticMoodboard,
          ex.rpDynamicsShips,
          ex.dialogueFormattingStyle,
        ]) +
        tracks +
        gallery;
      return {
        filledCount: filled,
        summary: filled > 0 ? `${filled} bloques` : 'Vacía',
      };
    }
    case 'steam': {
      const b = char?.basics || {};
      const badges = countNonEmptyArray(b.steamBadges);
      const hasFrame = Boolean(b.avatarFrame?.name);
      const hasIcon = Boolean(b.steamIcon?.name);
      const total = badges + (hasFrame ? 1 : 0) + (hasIcon ? 1 : 0);
      return {
        filledCount: total,
        summary: total > 0 ? `${total} elementos Steam` : 'Vacía',
      };
    }
    default:
      return { filledCount: 0, summary: 'Vacía' };
  }
}

/**
 * Construye el inventario ordenado de secciones exportables para una Ficha B,
 * respetando pestañas habilitadas, orden y secciones personalizadas (`customTabs`).
 */
export function buildClassicExportInventory(rawChar: any): ClassicExportSectionItem[] {
  const char = rawChar || {};
  const enabledList: string[] | null = Array.isArray(char.enabledTabs)
    ? char.enabledTabs
    : Array.isArray(char.activeTabs)
      ? char.activeTabs
      : null;
  const hiddenSet = new Set<string>(Array.isArray(char.hiddenTabs) ? char.hiddenTabs : []);

  const items: ClassicExportSectionItem[] = [];

  for (const tab of ALL_TABS) {
    if (hiddenSet.has(tab.id)) continue;
    if (enabledList && !enabledList.includes(tab.id)) {
      if (tab.id !== 'basics') continue;
    } else if (!enabledList && tab.isOptional) {
      // Si es opcional (power/steam), incluirla solo si tiene contenido
      const probe = inspectSystemSection(char, tab.id);
      if (probe.filledCount === 0) continue;
    }

    const { filledCount, summary } = inspectSystemSection(char, tab.id);
    const hasContent = filledCount > 0;
    items.push({
      id: tab.id,
      label: tab.label,
      icon: tab.icon,
      kind: 'system',
      hasContent,
      filledCount,
      summary,
      defaultSelected: tab.id === 'basics' || hasContent,
    });
  }

  // Secciones personalizadas (customTabs)
  if (Array.isArray(char.customTabs)) {
    for (const ct of char.customTabs) {
      if (!ct || !ct.id || hiddenSet.has(ct.id)) continue;
      const blocks = Array.isArray(ct.blocks) ? ct.blocks : [];
      let filledCount = 0;
      for (const b of blocks) {
        filledCount += countCustomFieldList(b?.fields);
      }
      if (cleanStr(ct.description)) filledCount++;
      const hasContent = filledCount > 0;
      items.push({
        id: ct.id,
        label: ct.label || 'Sección personalizada',
        icon: ct.icon || 'layout-template',
        kind: 'custom',
        hasContent,
        filledCount,
        summary: hasContent ? `${filledCount} ${filledCount === 1 ? 'campo' : 'campos'}` : 'Vacía',
        defaultSelected: hasContent,
      });
    }
  }

  return items;
}

export function slugifyExportName(raw: string, fallback = 'ficha'): string {
  const safe = String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  return safe || fallback;
}

export function buildClassicSectionPageFilename(
  pageIndex: number,
  section: Pick<ClassicExportSectionItem, 'label' | 'id'>,
  ext: 'png' | 'webp'
): string {
  const num = String(pageIndex + 1).padStart(2, '0');
  const slug = slugifyExportName(section.label || section.id, 'seccion');
  return `${num}_${slug}.${ext}`;
}

export function buildClassicExportArchiveFilename(
  rawChar: any,
  format: ClassicExportFormat,
  singleSection?: Pick<ClassicExportSectionItem, 'label' | 'id'>
): string {
  const charSlug = slugifyExportName(rawChar?.basics?.fullName || rawChar?.basics?.name || rawChar?.name || 'ficha');
  if (format === 'png-single' && singleSection) {
    const secSlug = slugifyExportName(singleSection.label || singleSection.id, 'seccion');
    return `${charSlug}_${secSlug}.png`;
  }
  if (format === 'pdf') return `${charSlug}_dossier.pdf`;
  return `${charSlug}_dossier.zip`;
}
