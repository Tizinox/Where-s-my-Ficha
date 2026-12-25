/**
 * @file src/features/export/classicSheetSectionRenderers.ts
 * Fase 2 — Renderers editoriales ricos por sección para Ficha B (Clásica).
 *
 * Preserva:
 * - Emojis personalizados (:codigo:) y emojis nativos del sistema en títulos, campos y etiquetas.
 * - Formato enriquecido: colores (<span style="color:...">), negrita, cursiva, subrayado, tachado y alineación.
 * - Todos los parámetros canónicos de `schema.js` y `submodels.js` (ejes de personalidad, swatches de color,
 *   habilidades con coste/CD/duración/alcance/condición/debilidad, armas con rareza coloreada y habilidad vinculada,
 *   Power-Scaling completo con sub-velocidades/Hax/resistencias/hazañas, Extras con multimedia/galería, y Steam).
 */

import { DEFAULT_RARITY_COLORS } from '@app/constants.ts';
import { escapeHtml, sanitizeImageUrl } from '@core/security/sanitize.ts';
import { POWER_SCALING_LABELS } from '@features/characters/data/powerScalingDict.js';
import { formatUnifiedExportRichText } from './unifiedSheetVisualExporter.ts';
import type { ClassicExportSectionItem } from './classicSheetExportModel.ts';

export interface ClassicThemeTokens {
  bgOuter: string;
  bgCanvas: string;
  bgCard: string;
  border: string;
  accent: string;
  textMain: string;
  textMuted: string;
  textDim: string;
  fontDisplay: string;
  fontBody: string;
  radius: string;
}

const SKILL_TYPE_META: Record<string, { label: string; color: string }> = {
  active: { label: 'Activa', color: '#38bdf8' },
  passive: { label: 'Pasiva', color: '#22c55e' },
  ultimate: { label: 'Definitiva', color: '#f59e0b' },
  reaction: { label: 'Reacción', color: '#a855f7' },
  transformation: { label: 'Transformación', color: '#f43f5e' },
};

function rich(val: unknown): string {
  return formatUnifiedExportRichText(val);
}

/**
 * Formatea texto en línea preservando emojis (:shortcode: y nativos) y colores sin saltos de párrafo extra.
 */
export function richInline(val: unknown): string {
  const html = formatUnifiedExportRichText(val);
  if (!html) return '';
  return html.replace(/^<p[^>]*>([\s\S]*?)<\/p>$/i, '$1');
}

function safeAsset(raw: unknown): string {
  const safe = sanitizeImageUrl(String(raw || '').trim());
  if (!safe) return '';
  try {
    const app = (window as any)?.Alpine?.store?.('app');
    if (typeof app?.getOptimizedImageUrl === 'function') {
      return sanitizeImageUrl(app.getOptimizedImageUrl(safe)) || safe;
    }
  } catch {
    // Fallback
  }
  return safe;
}

function renderFieldBlock(label: string, rawVal: unknown, tokens: ClassicThemeTokens): string {
  const html = rich(rawVal);
  if (!html) return '';
  return `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
    <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:6px;">${escapeHtml(label)}</div>
    <div style="font-size:13.5px;line-height:1.58;color:${tokens.textMain};word-break:break-word;">${html}</div>
  </div>`;
}

function renderKeyValueGrid(
  pairs: Array<[string, unknown, string?]>,
  tokens: ClassicThemeTokens,
  cols = 2
): string {
  const items = pairs
    .map(([label, val, swatchHex]) => {
      const html = richInline(val);
      if (!html) return '';
      const safeHex =
        swatchHex && /^#[0-9a-f]{3,8}$/i.test(swatchHex.trim())
          ? `<span style="display:inline-block;width:11px;height:11px;border-radius:2px;background:${escapeHtml(swatchHex.trim())};border:1px solid ${tokens.border};vertical-align:middle;margin-right:6px;"></span>`
          : '';
      return `<div style="padding:10px 12px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
        <div style="font-size:9.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${tokens.textMuted};margin-bottom:3px;">${escapeHtml(label)}</div>
        <div style="font-size:13px;font-weight:600;color:${tokens.textMain};word-break:break-word;">${safeHex}${html}</div>
      </div>`;
    })
    .filter(Boolean);
  if (items.length === 0) return '';
  return `<div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:10px;">${items.join('')}</div>`;
}

function renderBadgeRow(tags: unknown[], tokens: ClassicThemeTokens, accentColor?: string): string {
  const clean = (Array.isArray(tags) ? tags : [])
    .map((t) => richInline(t))
    .filter(Boolean);
  if (clean.length === 0) return '';
  const borderCol = accentColor || tokens.border;
  return `<div style="display:flex;flex-wrap:wrap;gap:6px;">${clean
    .map(
      (html) =>
        `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;font-size:11px;font-weight:600;border:1px solid ${borderCol};color:${tokens.textMain};background:${tokens.bgOuter};border-radius:${tokens.radius};">${html}</span>`
    )
    .join('')}</div>`;
}

function resolvePowerLabel(code: unknown, customNote?: unknown): string {
  const raw = String(code || '').trim();
  const custom = String(customNote || '').trim();
  const dictLabel = raw ? ((POWER_SCALING_LABELS as Record<string, string>)[raw] || raw) : '';
  if (dictLabel && custom) return `${dictLabel} — ${custom}`;
  return dictLabel || custom;
}

// ── Secciones Personalizadas (Custom Tabs) ────────────────────────────────────

function renderCustomFieldsHtml(fields: unknown, tokens: ClassicThemeTokens, includeImages: boolean): string {
  if (!Array.isArray(fields) || fields.length === 0) return '';
  const parts: string[] = [];

  for (const raw of fields) {
    if (!raw || typeof raw !== 'object') continue;
    const f = raw as Record<string, unknown>;
    const type = String(f.type || 'text');
    const label = String(f.label || '');

    if (type === 'group' && Array.isArray(f.fields)) {
      const inner = renderCustomFieldsHtml(f.fields, tokens, includeImages);
      if (inner) {
        parts.push(`<div style="padding:14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:10px;">
          ${label ? `<div style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${tokens.accent};border-bottom:1px solid ${tokens.border};padding-bottom:6px;">${richInline(label)}</div>` : ''}
          ${inner}
        </div>`);
      }
      continue;
    }

    if (type === 'columns' && Array.isArray(f.columns)) {
      const cols = (f.columns as Array<Record<string, unknown>>)
        .map((c) => renderCustomFieldsHtml(c?.fields, tokens, includeImages))
        .filter(Boolean);
      if (cols.length > 0) {
        parts.push(`<div style="display:grid;grid-template-columns:repeat(${Math.min(3, cols.length)},minmax(0,1fr));gap:10px;">${cols
          .map((cHtml) => `<div style="display:flex;flex-direction:column;gap:10px;">${cHtml}</div>`)
          .join('')}</div>`);
      }
      continue;
    }

    if (type === 'tabs' && Array.isArray(f.tabs)) {
      for (const tab of f.tabs as Array<Record<string, unknown>>) {
        const inner = renderCustomFieldsHtml(tab?.fields, tokens, includeImages);
        if (inner) {
          parts.push(`<div style="padding:14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${tokens.accent};">${richInline(String(tab?.label || 'Fase'))}</div>
            ${inner}
          </div>`);
        }
      }
      continue;
    }

    if (type === 'image' && includeImages && typeof f.imageUrl === 'string' && f.imageUrl.trim()) {
      const safe = safeAsset(f.imageUrl);
      if (safe) {
        parts.push(`<div style="overflow:hidden;border:1px solid ${tokens.border};border-radius:${tokens.radius};background:${tokens.bgCard};">
          <img src="${escapeHtml(safe)}" alt="" style="width:100%;max-height:360px;object-fit:cover;display:block;" />
          ${label ? `<div style="padding:8px 12px;font-size:11px;color:${tokens.textMuted};">${richInline(label)}</div>` : ''}
        </div>`);
      }
      continue;
    }

    if (Array.isArray(f.selectedValues) && f.selectedValues.length > 0) {
      parts.push(`<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
        ${label ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${tokens.accent};margin-bottom:6px;">${richInline(label)}</div>` : ''}
        ${renderBadgeRow(f.selectedValues, tokens)}
      </div>`);
      continue;
    }

    const block = renderFieldBlock(label || 'Campo', f.value, tokens);
    if (block) parts.push(block);
  }

  return parts.join('');
}

// ── Renderers Especializados Fase 2 ───────────────────────────────────────────

function renderBasicsSection(char: any, tokens: ClassicThemeTokens, includeImages: boolean): string {
  const b = char?.basics || {};
  const avatar = includeImages ? safeAsset(b.avatarDataUrl || char?.avatar || '') : '';
  const banner = includeImages ? safeAsset(b.bannerDataUrl || '') : '';
  const frameImg = includeImages ? safeAsset(b.avatarFrame?.imageUrl || b.avatarFrame?.url || '') : '';
  const nameHtml = richInline(b.fullName || b.name || char?.name || 'Personaje sin nombre');
  const nickHtml = richInline(b.nickname || b.alias || '');

  const quotesList: string[] = [];
  if (Array.isArray(b.quotes)) {
    for (const q of b.quotes) {
      const text = typeof q === 'string' ? q : q?.text || q?.quote || '';
      const qHtml = richInline(text);
      if (qHtml) quotesList.push(qHtml);
    }
  } else if (b.quote) {
    const qHtml = richInline(b.quote);
    if (qHtml) quotesList.push(qHtml);
  }

  const bannerBlock = banner
    ? `<div style="width:100%;height:175px;overflow:hidden;border:1px solid ${tokens.border};border-radius:${tokens.radius};">
        <img src="${escapeHtml(banner)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;" />
      </div>`
    : '';

  const avatarBlock = avatar
    ? `<div style="position:relative;width:96px;height:96px;flex-shrink:0;">
        <img src="${escapeHtml(avatar)}" alt="" style="width:96px;height:96px;object-fit:cover;border:1px solid ${tokens.border};border-radius:${tokens.radius};display:block;" />
        ${frameImg ? `<img src="${escapeHtml(frameImg)}" alt="" style="position:absolute;inset:-8px;width:112px;height:112px;object-fit:contain;pointer-events:none;" />` : ''}
      </div>`
    : '';

  const hero = `<div style="display:flex;gap:18px;align-items:center;padding:16px 18px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
    ${avatarBlock}
    <div style="min-width:0;flex:1;">
      <div style="font-family:${tokens.fontDisplay};font-size:25px;font-weight:700;color:${tokens.textMain};line-height:1.2;">${nameHtml}</div>
      ${nickHtml ? `<div style="font-size:13px;color:${tokens.accent};margin-top:3px;font-weight:600;">${nickHtml}</div>` : ''}
      ${quotesList.length > 0 ? `<div style="margin-top:8px;font-style:italic;font-size:13px;color:${tokens.textMuted};line-height:1.45;">«${quotesList[0]}»</div>` : ''}
    </div>
  </div>`;

  const grid = renderKeyValueGrid(
    [
      ['Rol / Ocupación', b.role],
      ['Raza / Especie', b.race || b.species],
      ['Edad Real', b.realAge || b.age],
      ['Edad Aparente', b.apparentAge],
      ['Género / Pronombres', b.genderPronouns || b.gender],
      ['Orientación', b.orientation],
      ['Alineación', b.alignment],
      ['Clase / Arquetipo', char?.extras?.charClass || b.charClass],
    ],
    tokens,
    2
  );

  const extraQuotes =
    quotesList.length > 1
      ? `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:6px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Frases Célebres</div>
          ${quotesList.slice(1).map((q) => `<div style="font-style:italic;font-size:13px;color:${tokens.textMain};">«${q}»</div>`).join('')}
        </div>`
      : '';

  const bio = renderFieldBlock('Resumen Biográfico', b.shortBio, tokens);
  return `<div style="display:flex;flex-direction:column;gap:12px;">${bannerBlock}${hero}${grid}${extraQuotes}${bio}</div>`;
}

function renderBodySection(char: any, tokens: ClassicThemeTokens): string {
  const body = char?.body || {};
  const grid = renderKeyValueGrid(
    [
      ['Estatura', body.height],
      ['Peso', body.weight],
      ['Complexión', body.build],
      ['Color de Ojos', body.eyeColor || body.eyes, body.eyeColorHex],
      ['Color de Cabello', body.hairColor || body.hair, body.hairColorHex],
      ['Tono de Piel', body.skinColor || body.skinTone, body.skinColorHex],
      ['Fenotipo / Especie', body.speciesPhenotype],
      ['Condición Física', body.physicalCondition],
      ['Voz', body.voice],
      ['Aroma / Esencia', body.scentAroma],
      ['Expresión Habitual', body.facialExpression],
      ['Presencia / Aura', body.presenceAura],
    ],
    tokens,
    3
  );
  const blocks = [
    renderFieldBlock('Descripción Física', body.physicalDescription, tokens),
    renderFieldBlock('Marcas y Rasgos Distintivos', body.distinctiveMarks || body.distinctiveFeatures, tokens),
    renderFieldBlock('Estilo de Vestimenta', body.clothingStyle || body.outfit, tokens),
    renderFieldBlock('Accesorios Notables', body.notableAccessories, tokens),
    renderFieldBlock('Modificaciones Corporales', body.bodyModifications, tokens),
    renderFieldBlock('Postura y Lenguaje Corporal', body.postureBodyLanguage || body.mannerisms, tokens),
  ].filter(Boolean);
  return `<div style="display:flex;flex-direction:column;gap:12px;">${grid}${blocks.join('')}</div>`;
}

function renderMindSection(char: any, tokens: ClassicThemeTokens): string {
  const m = char?.mind || {};
  const grid = renderKeyValueGrid(
    [
      ['MBTI', m.mbti],
      ['Estado de Cordura', m.sanityStatus],
      ['Ancla Emocional', m.sanityAnchor],
      ['Arquetipo / Eneagrama', [m.archetype, m.enneagram].filter(Boolean).join(' · ')],
    ],
    tokens,
    2
  );

  // Ejes de personalidad modificados (barras bipolares limpias)
  const axes = Array.isArray(m.axes) ? m.axes.filter((a: any) => a && Number(a.value) !== 50) : [];
  const axesHtml =
    axes.length > 0
      ? `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Ejes de Personalidad</div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px;">
            ${axes
              .map((ax: any) => {
                const v = Math.max(0, Math.min(100, Number(ax.value ?? 50)));
                return `<div>
                  <div style="display:flex;justify-content:space-between;font-size:10.5px;color:${tokens.textMuted};margin-bottom:4px;">
                    <span>${escapeHtml(ax.leftLabel || '')}</span>
                    <span style="font-family:monospace;color:${tokens.accent};font-weight:700;">${v}%</span>
                    <span>${escapeHtml(ax.rightLabel || '')}</span>
                  </div>
                  <div style="position:relative;height:5px;background:${tokens.border};border-radius:999px;overflow:hidden;">
                    <div style="position:absolute;left:0;top:0;bottom:0;width:${v}%;background:${tokens.accent};"></div>
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        </div>`
      : '';

  const blocks = [
    renderFieldBlock('Perfil Psicológico', m.personalitySummary, tokens),
    renderFieldBlock('Virtudes y Fortalezas', m.virtues || m.strengths, tokens),
    renderFieldBlock('Defectos y Vulnerabilidades', m.flaws, tokens),
    renderFieldBlock('Fobias y Traumas', m.fobiasTraumas || m.fears, tokens),
    renderFieldBlock('Mecanismos de Defensa', m.defenseMechanisms, tokens),
    renderFieldBlock('Detonantes', m.triggers, tokens),
    renderFieldBlock('Hábitos y Compulsiones', m.habitsCompulsions || m.habits, tokens),
    renderFieldBlock('Notas de Sanidad', m.sanityNotes, tokens),
  ].filter(Boolean);

  return `<div style="display:flex;flex-direction:column;gap:12px;">${grid}${axesHtml}${blocks.join('')}</div>`;
}

function renderSocialSection(char: any, tokens: ClassicThemeTokens): string {
  const s = char?.social || {};
  const grid = renderKeyValueGrid(
    [
      ['Facción / Afiliación', s.faction || s.affiliation],
      ['Reputación', s.reputation],
      ['Origen / Residencia', s.originResidencia],
      ['Títulos y Epítetos', s.titlesEpithets],
      ['Nivel de Vida', s.lifestyleStandard],
      ['Idiomas', s.languages],
      ['Estilo de Comunicación', s.communicationStyle],
      ['Red de Influencia', s.networkInfluence],
    ],
    tokens,
    2
  );

  const factions = Array.isArray(s.factions) ? s.factions.filter((f: any) => f?.name) : [];
  const factionsHtml =
    factions.length > 0
      ? `<div style="padding:12px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:8px;">Facciones y Afinidades</div>
          ${renderBadgeRow(
            factions.map((f: any) => `${f.name}${f.affinity ? ` · ${f.affinity}` : ''}`),
            tokens
          )}
        </div>`
      : '';

  const relations = Array.isArray(s.relations) ? s.relations.filter((r: any) => r?.name || r?.description) : [];
  const relationsHtml =
    relations.length > 0
      ? `<div style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Vínculos y Relaciones</div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
            ${relations
              .map(
                (r: any) => `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
                  <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
                    <span style="font-size:13.5px;font-weight:700;color:${tokens.textMain};">${richInline(r.name || 'Vínculo')}</span>
                    ${r.bondType ? `<span style="font-size:10px;font-weight:700;text-transform:uppercase;color:${tokens.accent};">${escapeHtml(r.bondType)}</span>` : ''}
                  </div>
                  ${r.status ? `<div style="font-size:11px;color:${tokens.textMuted};margin-top:2px;">${richInline(r.status)}</div>` : ''}
                  ${r.description ? `<div style="font-size:12.5px;line-height:1.5;color:${tokens.textMain};margin-top:6px;">${rich(r.description)}</div>` : ''}
                </div>`
              )
              .join('')}
          </div>
        </div>`
      : '';

  const blocks = [
    renderFieldBlock('Máscara Social', s.socialMask, tokens),
    renderFieldBlock('Rumores y Percepción Pública', s.rumorsPublicView, tokens),
    renderFieldBlock('Rivales y Enemigos', s.rivalsEnemies || s.enemies, tokens),
    renderFieldBlock('Deudas y Favores', s.debtsFavors, tokens),
    renderFieldBlock('Dependientes', s.dependents, tokens),
  ].filter(Boolean);

  return `<div style="display:flex;flex-direction:column;gap:12px;">${grid}${factionsHtml}${relationsHtml}${blocks.join('')}</div>`;
}

function renderBeliefsSection(char: any, tokens: ClassicThemeTokens): string {
  const b = char?.beliefs || {};
  const blocks = [
    renderFieldBlock('Código Moral', b.moralCode || b.codeOfHonor, tokens),
    renderFieldBlock('Cosmovisión / Filosofía', b.worldview || b.philosophy, tokens),
    renderFieldBlock('Religión / Espiritualidad', b.religion, tokens),
    renderFieldBlock('Qué Ama / Valora', b.loves || b.values, tokens),
    renderFieldBlock('Qué Odia / Detesta', b.hates, tokens),
    renderFieldBlock('Línea Roja (Innegociable)', b.redLine || b.taboos, tokens),
    renderFieldBlock('Autoimagen', b.selfImage, tokens),
    renderFieldBlock('Postura ante la Autoridad', b.authorityStance, tokens),
    renderFieldBlock('Evento de Origen de sus Creencias', b.originEvent, tokens),
    renderFieldBlock('Sesgos, Puntos Ciegos y Supersticiones', [b.biasesPrejudices, b.blindSpots, b.superstitions].filter(Boolean).join('\n\n'), tokens),
    renderFieldBlock('Lo que Dice vs. Lo que Hace', b.statedVsActive, tokens),
  ].filter(Boolean);
  return `<div style="display:flex;flex-direction:column;gap:12px;">${blocks.join('')}</div>`;
}

function renderPrioritiesSection(char: any, tokens: ClassicThemeTokens): string {
  const pr = char?.priorities || {};
  const secGoals = Array.isArray(pr.secondaryGoals) ? pr.secondaryGoals.map((g: any) => richInline(typeof g === 'string' ? g : g?.text || g?.title || '')).filter(Boolean) : [];
  const secGoalsHtml =
    secGoals.length > 0
      ? `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:6px;">Metas Secundarias</div>
          <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.55;color:${tokens.textMain};">
            ${secGoals.map((g: string) => `<li style="margin-bottom:3px;">${g}</li>`).join('')}
          </ul>
        </div>`
      : '';

  const blocks = [
    renderFieldBlock('Objetivo Principal', pr.mainGoal || pr.longTermGoal, tokens),
    secGoalsHtml,
    renderFieldBlock('Motivación Profunda', pr.deepMotivation || pr.motivation, tokens),
    renderFieldBlock('Mayor Miedo', pr.greatestFear, tokens),
    renderFieldBlock('Conflicto Actual', pr.currentConflict, tokens),
    renderFieldBlock('Lealtad Máxima y Línea de Sacrificio', [pr.maxLoyalty, pr.sacrificeLine].filter(Boolean).join('\n\n'), tokens),
    renderFieldBlock('Deseo vs. Necesidad', pr.wantVsNeed, tokens),
    renderFieldBlock('Urgencia y Horizonte Temporal', pr.timeHorizonUrgency, tokens),
    renderFieldBlock('Reacción al Fracaso y Fantasía de Victoria', [pr.failureReaction, pr.victoryFantasy].filter(Boolean).join('\n\n'), tokens),
    renderFieldBlock('Jerarquía en Conflicto', pr.conflictHierarchy, tokens),
  ].filter(Boolean);
  return `<div style="display:flex;flex-direction:column;gap:12px;">${blocks.join('')}</div>`;
}

function renderSkillsSection(char: any, tokens: ClassicThemeTokens, includeImages: boolean): string {
  const list = Array.isArray(char?.skills) ? char.skills : [];
  const cards = list
    .map((sk: any) => {
      if (!sk) return '';
      const meta = SKILL_TYPE_META[sk.type] || SKILL_TYPE_META.active;
      const img = includeImages ? safeAsset(sk.imageDataUrl) : '';
      const fit = sk.imageFit === 'contain' ? 'contain' : 'cover';

      const params: Array<[string, string]> = [
        ['Coste', sk.cost],
        ['Cooldown', sk.cd],
        ['Duración', sk.td],
        ['Alcance', sk.range],
        ['Elemento', sk.elementType],
        ['Rango / Tier', sk.tier],
      ]
        .filter(([, v]) => Boolean(String(v || '').trim()))
        .map(([k, v]) => [k, String(v)]);

      const paramsHtml =
        params.length > 0
          ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
              ${params
                .map(
                  ([k, v]) =>
                    `<span style="padding:3px 8px;font-size:11px;border:1px solid ${tokens.border};background:${tokens.bgOuter};border-radius:${tokens.radius};color:${tokens.textMain};"><strong style="color:${tokens.textMuted};font-weight:600;">${escapeHtml(k)}:</strong> ${richInline(v)}</span>`
                )
                .join('')}
            </div>`
          : '';

      const titleHtml = richInline(sk.title || 'Habilidad sin nombre');
      const summaryHtml = rich(sk.summary);
      const effectHtml = rich(sk.effect || sk.description);
      const condHtml = richInline(sk.condicion);
      const drawbackHtml = rich(sk.drawback);
      const tagsHtml = renderBadgeRow(sk.tags || [], tokens);

      return `<article style="padding:15px 17px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-left:3px solid ${meta.color};border-radius:${tokens.radius};display:flex;gap:14px;align-items:flex-start;">
        ${img ? `<img src="${escapeHtml(img)}" alt="" style="width:86px;height:86px;object-fit:${fit};border:1px solid ${tokens.border};border-radius:${tokens.radius};flex-shrink:0;background:${tokens.bgOuter};" />` : ''}
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="font-family:${tokens.fontDisplay};font-size:16.5px;font-weight:700;color:${tokens.textMain};">${titleHtml}</div>
            <span style="font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${meta.color};">${escapeHtml(meta.label)}</span>
          </div>
          ${summaryHtml ? `<div style="font-size:12.5px;color:${tokens.textMuted};line-height:1.5;">${summaryHtml}</div>` : ''}
          ${paramsHtml}
          ${condHtml ? `<div style="font-size:12px;color:${tokens.textMuted};"><strong style="color:${tokens.accent};">Condición:</strong> ${condHtml}</div>` : ''}
          ${effectHtml ? `<div style="font-size:13px;line-height:1.58;color:${tokens.textMain};margin-top:2px;">${effectHtml}</div>` : ''}
          ${drawbackHtml ? `<div style="font-size:12px;line-height:1.5;color:#fda4af;border-top:1px dashed ${tokens.border};padding-top:6px;margin-top:2px;"><strong>Contrapartida:</strong> ${drawbackHtml}</div>` : ''}
          ${tagsHtml ? `<div style="margin-top:4px;">${tagsHtml}</div>` : ''}
        </div>
      </article>`;
    })
    .filter(Boolean);

  return `<div style="display:flex;flex-direction:column;gap:12px;">${cards.join('')}</div>`;
}

function renderWeaponsSection(char: any, tokens: ClassicThemeTokens, includeImages: boolean): string {
  const list = Array.isArray(char?.weapons) ? char.weapons : [];
  const skills = Array.isArray(char?.skills) ? char.skills : [];

  const cards = list
    .map((w: any) => {
      if (!w) return '';
      const rarity = String(w.rarity || 'Común');
      const rarityCol =
        (typeof w.rarityColor === 'string' && w.rarityColor.trim()) ||
        (DEFAULT_RARITY_COLORS as Record<string, string>)[rarity] ||
        tokens.accent;
      const img = includeImages ? safeAsset(w.imageDataUrl) : '';
      const fit = w.imageFit === 'cover' ? 'cover' : 'contain';
      const isVert = w.imageOrientation === 'vertical';

      const linkedSkill = w.linkedSkillId
        ? skills.find((s: any) => s?.id === w.linkedSkillId)
        : null;

      const stats: Array<[string, string]> = [
        ['Tipo', w.weaponType],
        ['Estado', w.equipState],
        ['Cantidad', w.quantity !== null && w.quantity !== undefined && w.quantity !== '' ? String(w.quantity) : ''],
        ['Daño', w.damage],
        ['Alcance', w.range],
        ['CD', w.cd],
        ['Duración', w.td],
        ['Habilidad vinculada', linkedSkill?.title || ''],
      ].filter(([, v]) => Boolean(String(v || '').trim())) as Array<[string, string]>;

      const statsHtml =
        stats.length > 0
          ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
              ${stats
                .map(
                  ([k, v]) =>
                    `<span style="padding:3px 8px;font-size:11px;border:1px solid ${tokens.border};background:${tokens.bgOuter};border-radius:${tokens.radius};color:${tokens.textMain};"><strong style="color:${tokens.textMuted};font-weight:600;">${escapeHtml(k)}:</strong> ${richInline(v)}</span>`
                )
                .join('')}
            </div>`
          : '';

      const propsHtml = rich(w.properties);
      const loreHtml = rich(w.lore);
      const tagsHtml = renderBadgeRow(w.tags || [], tokens);

      return `<article style="padding:15px 17px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-left:3px solid ${escapeHtml(rarityCol)};border-radius:${tokens.radius};display:flex;gap:16px;align-items:flex-start;">
        ${img ? `<img src="${escapeHtml(img)}" alt="" style="width:${isVert ? 86 : 126}px;height:${isVert ? 116 : 86}px;object-fit:${fit};border:1px solid ${tokens.border};border-radius:${tokens.radius};flex-shrink:0;background:${tokens.bgOuter};" />` : ''}
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="font-family:${tokens.fontDisplay};font-size:17px;font-weight:700;color:${tokens.textMain};">${richInline(w.name || 'Artefacto sin nombre')}</div>
            <span style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${escapeHtml(rarityCol)};">${escapeHtml(rarity)}</span>
          </div>
          ${statsHtml}
          ${propsHtml ? `<div style="font-size:13px;line-height:1.55;color:${tokens.textMain};margin-top:2px;">${propsHtml}</div>` : ''}
          ${loreHtml ? `<div style="font-size:12.5px;line-height:1.55;color:${tokens.textMuted};font-style:italic;border-top:1px dashed ${tokens.border};padding-top:6px;">${loreHtml}</div>` : ''}
          ${tagsHtml ? `<div style="margin-top:4px;">${tagsHtml}</div>` : ''}
        </div>
      </article>`;
    })
    .filter(Boolean);

  return `<div style="display:flex;flex-direction:column;gap:12px;">${cards.join('')}</div>`;
}

function renderPowerSection(char: any, tokens: ClassicThemeTokens): string {
  const ps = char?.powerScaling || {};
  const overall = resolvePowerLabel(ps.overallTier || ps.tier, ps.overallTierCustom);

  const heroTier = overall
    ? `<div style="padding:14px 18px;background:${tokens.bgCard};border:1px solid ${tokens.accent};border-radius:${tokens.radius};display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <span style="font-size:10.5px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${tokens.textMuted};">Nivel General / Overall Tier</span>
        <span style="font-family:${tokens.fontDisplay};font-size:19px;font-weight:700;color:${tokens.accent};">${richInline(overall)}</span>
      </div>`
    : '';

  const coreStats = renderKeyValueGrid(
    [
      ['Potencia de Ataque (AP)', resolvePowerLabel(ps.tier, ps.tierCustom)],
      ['Capacidad Destructiva (DC)', resolvePowerLabel(ps.dc, ps.dcCustom)],
      ['Fuerza de Golpeo', resolvePowerLabel(ps.strikingStrength, ps.strikingStrengthCustom)],
      ['Durabilidad', resolvePowerLabel(ps.durability, ps.durabilityCustom)],
      ['Velocidad General', resolvePowerLabel(ps.speed, ps.speedCustom)],
      ['Vel. Desplazamiento', resolvePowerLabel(ps.speedTravel, ps.speedTravelCustom)],
      ['Vel. Combate', resolvePowerLabel(ps.speedCombat, ps.speedCombatCustom)],
      ['Vel. Reacción', resolvePowerLabel(ps.speedReaction, ps.speedReactionCustom)],
      ['Vel. Ataque', resolvePowerLabel(ps.speedAttack, ps.speedAttackCustom)],
      ['Fuerza de Levantamiento', resolvePowerLabel(ps.liftingStrength, ps.liftingStrengthCustom)],
      ['Alcance', resolvePowerLabel(ps.range, ps.rangeCustom)],
      ['Inteligencia (IQ)', resolvePowerLabel(ps.iq || ps.intelligence, ps.iqCustom || ps.intelligenceCustom)],
      ['Int. de Combate (BIQ)', resolvePowerLabel(ps.biq, ps.biqCustom)],
      ['Estamina', resolvePowerLabel(ps.stamina, ps.staminaCustom)],
    ],
    tokens,
    2
  );

  const haxHtml =
    Array.isArray(ps.haxList) && ps.haxList.length > 0
      ? `<div style="padding:12px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:8px;">Hax y Habilidades Especiales</div>
          ${renderBadgeRow(ps.haxList, tokens)}
        </div>`
      : '';

  const resHtml =
    (Array.isArray(ps.resistancesList) && ps.resistancesList.length > 0) || ps.resistancesNotes
      ? `<div style="padding:12px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Resistencias</div>
          ${renderBadgeRow(ps.resistancesList || [], tokens)}
          ${ps.resistancesNotes ? `<div style="font-size:12.5px;color:${tokens.textMain};line-height:1.5;">${rich(ps.resistancesNotes)}</div>` : ''}
        </div>`
      : '';

  const feats = Array.isArray(ps.feats) ? ps.feats.filter((f: any) => f?.title || f?.context) : [];
  const featsHtml =
    feats.length > 0
      ? `<div style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Hazañas Documentadas (Feats)</div>
          ${feats
            .map(
              (f: any) => `<div style="padding:12px 14px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;">
                  <span style="font-size:13.5px;font-weight:700;color:${tokens.textMain};">${richInline(f.title || 'Hazaña')}</span>
                  <span style="font-size:10.5px;font-family:monospace;color:${tokens.accent};">${escapeHtml([f.targetStat, f.tier].filter(Boolean).join(' · '))}</span>
                </div>
                ${f.context ? `<div style="font-size:12.5px;line-height:1.55;color:${tokens.textMuted};margin-top:5px;">${rich(f.context)}</div>` : ''}
              </div>`
            )
            .join('')}
        </div>`
      : '';

  const extraBlocks = [
    renderFieldBlock('Equipamiento Estándar', ps.standardEquipment, tokens),
    renderFieldBlock('Debilidades', ps.weaknesses, tokens),
    renderFieldBlock('Resumen', ps.summary, tokens),
  ].filter(Boolean);

  return `<div style="display:flex;flex-direction:column;gap:12px;">${heroTier}${coreStats}${haxHtml}${resHtml}${featsHtml}${extraBlocks.join('')}</div>`;
}

function renderExtrasSection(char: any, tokens: ClassicThemeTokens, includeImages: boolean): string {
  const ex = char?.extras || {};
  const metaGrid = renderKeyValueGrid(
    [
      ['Clase RPG', [ex.charClass || ex.class, ex.charClassCustomDesc].filter(Boolean).join(' — ')],
      ['Estilo / Arquetipo FGC', [ex.fgcStyle, ex.fgcStyleCustomDesc].filter(Boolean).join(' — ')],
      ['Actor / Actriz de Voz', ex.voiceActor],
    ],
    tokens,
    2
  );

  const blocks = [
    renderFieldBlock('Rol Narrativo / Tropo', ex.narrativeRoleTropes, tokens),
    renderFieldBlock('Fuentes de Inspiración / Mezcla de Concepto', ex.conceptInspirations, tokens),
    renderFieldBlock('Historia / Trasfondo', ex.backstory, tokens),
    renderFieldBlock('Curiosidades', ex.curiosities, tokens),
    renderFieldBlock('Gustos Secundarios', ex.secondaryLikes, tokens),
    renderFieldBlock('Objetos Sentimentales', ex.sentimentalItems, tokens),
    renderFieldBlock('Estética / Moodboard', ex.aestheticMoodboard, tokens),
    renderFieldBlock('Dinámicas de Rol y Vínculos', ex.rpDynamicsShips, tokens),
    renderFieldBlock('Estilo de Diálogo', ex.dialogueFormattingStyle, tokens),
    renderFieldBlock('Playlist', ex.playlist, tokens),
  ].filter(Boolean);

  const tracks = Array.isArray(ex.mediaTracks) ? ex.mediaTracks.filter((t: any) => t?.title || t?.url) : [];
  const tracksHtml =
    tracks.length > 0
      ? `<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Multimedia y Temas Musicales</div>
          ${tracks
            .map(
              (tr: any) => `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;border-bottom:1px solid ${tokens.border};padding-bottom:6px;">
                <div style="font-size:13px;font-weight:600;color:${tokens.textMain};">${richInline(tr.title || tr.url)}</div>
                ${tr.tag ? `<span style="font-size:10px;text-transform:uppercase;color:${tokens.accent};">${escapeHtml(tr.tag)}</span>` : ''}
              </div>`
            )
            .join('')}
        </div>`
      : '';

  const gallery = includeImages && Array.isArray(ex.gallery)
    ? ex.gallery
        .map((g: any) => ({
          url: safeAsset(typeof g === 'string' ? g : g?.dataUrl || g?.url || g?.image),
          caption: typeof g === 'object' ? g?.caption || g?.title || '' : '',
        }))
        .filter((g: any) => Boolean(g.url))
    : [];

  const galleryHtml =
    gallery.length > 0
      ? `<div style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Galería de Referencia</div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">
            ${gallery
              .slice(0, 9)
              .map(
                (g: any) => `<div style="overflow:hidden;border:1px solid ${tokens.border};border-radius:${tokens.radius};background:${tokens.bgCard};">
                  <img src="${escapeHtml(g.url)}" alt="" style="width:100%;height:140px;object-fit:cover;display:block;" />
                  ${g.caption ? `<div style="padding:6px 8px;font-size:10.5px;color:${tokens.textMuted};">${richInline(g.caption)}</div>` : ''}
                </div>`
              )
              .join('')}
          </div>
        </div>`
      : '';

  return `<div style="display:flex;flex-direction:column;gap:12px;">${metaGrid}${blocks.join('')}${tracksHtml}${galleryHtml}</div>`;
}

function renderSteamSection(char: any, tokens: ClassicThemeTokens, includeImages: boolean): string {
  const b = char?.basics || {};
  const badges = Array.isArray(b.steamBadges) ? b.steamBadges : [];
  const frame = b.avatarFrame;
  const icon = b.steamIcon;

  const parts: string[] = [];
  if (frame?.name) {
    const fImg = includeImages ? safeAsset(frame.imageUrl || frame.url) : '';
    parts.push(`<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;align-items:center;gap:14px;">
      ${fImg ? `<img src="${escapeHtml(fImg)}" alt="" style="width:60px;height:60px;object-fit:contain;flex-shrink:0;" />` : ''}
      <div>
        <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Marco de Perfil</div>
        <div style="font-size:14px;font-weight:700;color:${tokens.textMain};margin-top:2px;">${escapeHtml(frame.name)}</div>
        ${frame.game ? `<div style="font-size:11.5px;color:${tokens.textMuted};">${escapeHtml(frame.game)}</div>` : ''}
      </div>
    </div>`);
  }

  if (icon?.name) {
    const iImg = includeImages ? safeAsset(icon.imageUrl || icon.url) : '';
    parts.push(`<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};display:flex;align-items:center;gap:14px;">
      ${iImg ? `<img src="${escapeHtml(iImg)}" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:${tokens.radius};flex-shrink:0;" />` : ''}
      <div>
        <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};">Avatar / Ícono Steam</div>
        <div style="font-size:14px;font-weight:700;color:${tokens.textMain};margin-top:2px;">${escapeHtml(icon.name)}</div>
      </div>
    </div>`);
  }

  if (badges.length > 0) {
    parts.push(`<div style="padding:14px 16px;background:${tokens.bgCard};border:1px solid ${tokens.border};border-radius:${tokens.radius};">
      <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${tokens.accent};margin-bottom:10px;">Insignias Destacadas</div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">
        ${badges
          .map((bd: any) => {
            const img = includeImages ? safeAsset(bd?.imageUrl || bd?.icon || bd?.url) : '';
            return `<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid ${tokens.border};border-radius:${tokens.radius};background:${tokens.bgOuter};">
              ${img ? `<img src="${escapeHtml(img)}" alt="" style="width:36px;height:36px;object-fit:contain;flex-shrink:0;" />` : ''}
              <div style="min-width:0;">
                <div style="font-size:12px;font-weight:600;color:${tokens.textMain};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(bd?.name || 'Insignia')}</div>
                ${bd?.game ? `<div style="font-size:10px;color:${tokens.textMuted};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(bd.game)}</div>` : ''}
              </div>
            </div>`;
          })
          .join('')}
      </div>
    </div>`);
  }

  return `<div style="display:flex;flex-direction:column;gap:12px;">${parts.join('')}</div>`;
}

/**
 * Despachador principal de renderizado editorial rico por sección de Ficha B.
 */
export function renderClassicSectionBodyHtml(
  char: any,
  section: ClassicExportSectionItem,
  tokens: ClassicThemeTokens,
  includeImages: boolean
): string {
  if (section.kind === 'custom') {
    const ct = (Array.isArray(char?.customTabs) ? char.customTabs : []).find((t: any) => t?.id === section.id);
    if (!ct) return '';
    const blocks = Array.isArray(ct.blocks) ? ct.blocks : [];
    const descHtml = ct.description ? renderFieldBlock('Descripción', ct.description, tokens) : '';
    const blocksHtml = blocks
      .map((b: any) => renderCustomFieldsHtml(b?.fields, tokens, includeImages))
      .filter(Boolean)
      .join('');
    return `<div style="display:flex;flex-direction:column;gap:12px;">${descHtml}${blocksHtml}</div>`;
  }

  switch (section.id) {
    case 'basics':
      return renderBasicsSection(char, tokens, includeImages);
    case 'body':
      return renderBodySection(char, tokens);
    case 'mind':
      return renderMindSection(char, tokens);
    case 'social':
      return renderSocialSection(char, tokens);
    case 'beliefs':
      return renderBeliefsSection(char, tokens);
    case 'priorities':
      return renderPrioritiesSection(char, tokens);
    case 'skills':
      return renderSkillsSection(char, tokens, includeImages);
    case 'weapons':
      return renderWeaponsSection(char, tokens, includeImages);
    case 'power':
      return renderPowerSection(char, tokens);
    case 'extras':
      return renderExtrasSection(char, tokens, includeImages);
    case 'steam':
      return renderSteamSection(char, tokens, includeImages);
    default:
      return '';
  }
}
