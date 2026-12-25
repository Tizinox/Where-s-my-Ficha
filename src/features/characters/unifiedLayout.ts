/**
 * @file src/features/characters/unifiedLayout.ts
 * Modelo ligero de edición de diseño para Ficha A (Unificada · 3 columnas):
 * - Reordenar y mover cajas entre las 3 columnas (Drag & Drop + flechas + selector 1/2/3)
 * - Renombrar títulos y etiquetas (cabecera, cajas, atributos, rasgos físicos)
 * - Ocultar/mostrar cajas o campos sin perder datos
 * - Añadir hasta 6 tipos de bloques ligeros (texto libre, campos cortos, etiquetas, barras, checklist, imagen)
 * - Totalmente reversible al pasar a Ficha B y volver a Ficha A, y 100 % fiel en exportación PNG/WebP/PDF.
 */

import { compressImage } from '@core/media/imageCompressor.js';

export type UnifiedBuiltInBoxId =
  | 'power_stats'
  | 'skills'
  | 'weapons'
  | 'inventory'
  | 'visual_identity'
  | 'physical_traits'
  | 'personality'
  | 'lore'
  | 'quotes'
  | 'curiosities';

export type UnifiedCustomBoxKind =
  | 'text'
  | 'fields'
  | 'tags'
  | 'stats'
  | 'checklist'
  | 'image';

export type UnifiedColumnIndex = 0 | 1 | 2;

export type UnifiedHeaderFieldId = 'role' | 'race' | 'alignment' | 'nickname';
export type UnifiedBuiltInStatKey = 'tier' | 'ap' | 'speed' | 'durability' | 'range' | 'stamina';
export type UnifiedBuiltInTraitKey = 'height' | 'weight' | 'eyeColor' | 'hairColor';

export interface UnifiedHeaderFieldConfig {
  id: UnifiedHeaderFieldId;
  label: string;
  hidden?: boolean;
  freeText?: boolean;
}

export interface UnifiedCustomFieldEntry {
  id: string;
  label: string;
  value: string;
}

export interface UnifiedCustomBarEntry {
  id: string;
  label: string;
  value: number;
  max: number;
}

export interface UnifiedCustomCheckEntry {
  id: string;
  text: string;
  done: boolean;
}

export interface UnifiedBoxItem {
  id: string;
  kind: 'builtin' | UnifiedCustomBoxKind;
  col: UnifiedColumnIndex;
  title: string;
  hidden?: boolean;
  content?: string;
  entries?: UnifiedCustomFieldEntry[];
  tags?: string[];
  bars?: UnifiedCustomBarEntry[];
  checks?: UnifiedCustomCheckEntry[];
  imageUrl?: string;
  imageCaption?: string;
}

export interface UnifiedStatSlot {
  id: string;
  builtinKey?: UnifiedBuiltInStatKey;
  label: string;
  placeholder?: string;
  value?: string;
  hidden?: boolean;
}

export interface UnifiedTraitSlot {
  id: string;
  builtinKey?: UnifiedBuiltInTraitKey;
  label: string;
  placeholder?: string;
  value?: string;
  hidden?: boolean;
}

export interface UnifiedLayoutConfig {
  version: 1;
  headerNameLabel: string;
  headerFields: UnifiedHeaderFieldConfig[];
  boxes: UnifiedBoxItem[];
  statSlots: UnifiedStatSlot[];
  traitSlots: UnifiedTraitSlot[];
}

export interface UnifiedCustomBoxCatalogEntry {
  kind: UnifiedCustomBoxKind;
  label: string;
  desc: string;
  icon: string;
  defaultTitle: string;
}

export const UNIFIED_CUSTOM_BOX_CATALOG: readonly UnifiedCustomBoxCatalogEntry[] = [
  {
    kind: 'text',
    label: 'Texto libre',
    desc: 'Párrafo con colores, negritas y emojis',
    icon: 'align-left',
    defaultTitle: 'Notas Adicionales',
  },
  {
    kind: 'fields',
    label: 'Campos cortos',
    desc: 'Pares de Etiqueta y Valor rápido',
    icon: 'list',
    defaultTitle: 'Datos Extra',
  },
  {
    kind: 'tags',
    label: 'Etiquetas / Rasgos',
    desc: 'Pastillas rápidas (ej. gustos, afiliaciones)',
    icon: 'tags',
    defaultTitle: 'Etiquetas & Rasgos',
  },
  {
    kind: 'stats',
    label: 'Barras numéricas',
    desc: 'Medidores simples (ej. Fuerza 8/10)',
    icon: 'bar-chart-3',
    defaultTitle: 'Estadísticas Extra',
  },
  {
    kind: 'checklist',
    label: 'Checklist',
    desc: 'Objetivos, metas o logros marcables',
    icon: 'square-check',
    defaultTitle: 'Objetivos & Logros',
  },
  {
    kind: 'image',
    label: 'Imagen de referencia',
    desc: 'Boceto, emblema o foto adicional',
    icon: 'image',
    defaultTitle: 'Referencia Visual',
  },
] as const;

export const DEFAULT_UNIFIED_HEADER_FIELDS: readonly UnifiedHeaderFieldConfig[] = [
  { id: 'role', label: 'Clase / Rol', hidden: false },
  { id: 'race', label: 'Especie / Raza', hidden: false },
  { id: 'alignment', label: 'Alineamiento', hidden: false, freeText: false },
  { id: 'nickname', label: 'Título / Alias', hidden: false },
] as const;

export const DEFAULT_UNIFIED_BOXES: readonly UnifiedBoxItem[] = [
  { id: 'power_stats', kind: 'builtin', col: 0, title: 'Atributos & Escala de Poder', hidden: true },
  { id: 'skills', kind: 'builtin', col: 0, title: 'Habilidades & Poderes', hidden: false },
  { id: 'weapons', kind: 'builtin', col: 0, title: 'Armas & Ataques', hidden: false },
  { id: 'inventory', kind: 'builtin', col: 0, title: 'Inventario & Objetos', hidden: false },
  { id: 'visual_identity', kind: 'builtin', col: 1, title: 'Identidad Visual', hidden: false },
  { id: 'physical_traits', kind: 'builtin', col: 1, title: 'Condición & Rasgos Físicos', hidden: false },
  { id: 'personality', kind: 'builtin', col: 2, title: 'Personalidad & Rasgos', hidden: false },
  { id: 'lore', kind: 'builtin', col: 2, title: 'Historia, Lore & Trasfondo', hidden: false },
  { id: 'quotes', kind: 'builtin', col: 2, title: 'Citas Célebres & Lemas', hidden: false },
  { id: 'curiosities', kind: 'builtin', col: 2, title: 'Notas & Curiosidades', hidden: false },
] as const;

export const DEFAULT_UNIFIED_STAT_SLOTS: readonly UnifiedStatSlot[] = [
  { id: 'tier', builtinKey: 'tier', label: 'Tier General', placeholder: 'Ej. 8-C, 1-A', hidden: false },
  { id: 'ap', builtinKey: 'ap', label: 'Potencia (AP)', placeholder: 'Potencia destructiva', hidden: false },
  { id: 'speed', builtinKey: 'speed', label: 'Velocidad', placeholder: 'Velocidad de combate', hidden: false },
  { id: 'durability', builtinKey: 'durability', label: 'Durabilidad', placeholder: 'Resistencia defensiva', hidden: false },
  { id: 'range', builtinKey: 'range', label: 'Rango', placeholder: 'Cuerpo a cuerpo, metros, km...', hidden: false },
  { id: 'stamina', builtinKey: 'stamina', label: 'Estamina', placeholder: 'Límite de fatiga / aguante', hidden: false },
] as const;

export const DEFAULT_UNIFIED_TRAIT_SLOTS: readonly UnifiedTraitSlot[] = [
  { id: 'height', builtinKey: 'height', label: 'Estatura', placeholder: 'Ej. 1,78 m', hidden: false },
  { id: 'weight', builtinKey: 'weight', label: 'Peso / Complexión', placeholder: 'Ej. 72 kg / Atlético', hidden: false },
  { id: 'eyeColor', builtinKey: 'eyeColor', label: 'Ojos', placeholder: 'Ej. Marrones, grises...', hidden: false },
  { id: 'hairColor', builtinKey: 'hairColor', label: 'Cabello', placeholder: 'Ej. Negro, castaño...', hidden: false },
] as const;

const BUILTIN_BOX_MAP = new Map<string, UnifiedBoxItem>(
  DEFAULT_UNIFIED_BOXES.map((b) => [b.id, b]),
);

const VALID_CUSTOM_KINDS = new Set<string>(['text', 'fields', 'tags', 'stats', 'checklist', 'image']);

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function clampCol(raw: unknown, fallback: UnifiedColumnIndex = 0): UnifiedColumnIndex {
  const n = Number(raw);
  if (n === 0 || n === 1 || n === 2) return n;
  return fallback;
}

/**
 * Crea una copia fresca del diseño por defecto de Ficha A (3 columnas).
 */
export function createDefaultUnifiedLayout(): UnifiedLayoutConfig {
  return {
    version: 1,
    headerNameLabel: 'Nombre del Personaje',
    headerFields: DEFAULT_UNIFIED_HEADER_FIELDS.map((f) => ({ ...f })),
    boxes: DEFAULT_UNIFIED_BOXES.map((b) => ({ ...b })),
    statSlots: DEFAULT_UNIFIED_STAT_SLOTS.map((s) => ({ ...s })),
    traitSlots: DEFAULT_UNIFIED_TRAIT_SLOTS.map((t) => ({ ...t })),
  };
}

/**
 * Normaliza y repara un `unifiedLayout` garantizando que existan todas las cajas y campos
 * del sistema, preservando el orden, nombres, visibilidad y bloques propios del usuario.
 */
export function normalizeUnifiedLayout(raw: unknown): UnifiedLayoutConfig {
  const def = createDefaultUnifiedLayout();
  if (!raw || typeof raw !== 'object') return def;
  const src = raw as Partial<UnifiedLayoutConfig>;

  const headerNameLabel =
    typeof src.headerNameLabel === 'string' && src.headerNameLabel.trim()
      ? src.headerNameLabel.slice(0, 60)
      : def.headerNameLabel;

  // 1. Header fields (garantiza los 4 campos base en orden, respetando etiquetas/visibilidad)
  const rawHeaderList = Array.isArray(src.headerFields) ? src.headerFields : [];
  const headerById = new Map<string, UnifiedHeaderFieldConfig>();
  for (const item of rawHeaderList) {
    if (item && typeof item.id === 'string') {
      headerById.set(item.id, item);
    }
  }
  const headerFields: UnifiedHeaderFieldConfig[] = DEFAULT_UNIFIED_HEADER_FIELDS.map((base) => {
    const saved = headerById.get(base.id);
    if (!saved) return { ...base };
    return {
      id: base.id,
      label: typeof saved.label === 'string' && saved.label.trim() ? saved.label.slice(0, 50) : base.label,
      hidden: Boolean(saved.hidden),
      ...(base.id === 'alignment' ? { freeText: Boolean(saved.freeText) } : {}),
    };
  });

  // 2. Boxes (preserva orden y columna exactos, incluyendo cajas custom + añade faltantes built-in)
  const rawBoxes = Array.isArray(src.boxes) ? src.boxes : [];
  const seenBoxIds = new Set<string>();
  const normalizedBoxes: UnifiedBoxItem[] = [];

  for (const item of rawBoxes) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || seenBoxIds.has(item.id)) continue;
    const builtinDef = BUILTIN_BOX_MAP.get(item.id);
    if (builtinDef) {
      seenBoxIds.add(item.id);
      normalizedBoxes.push({
        id: builtinDef.id,
        kind: 'builtin',
        col: clampCol(item.col, builtinDef.col),
        title: typeof item.title === 'string' && item.title.trim() ? item.title.slice(0, 70) : builtinDef.title,
        hidden: Boolean(item.hidden),
      });
    } else if (VALID_CUSTOM_KINDS.has(item.kind)) {
      seenBoxIds.add(item.id);
      const kind = item.kind as UnifiedCustomBoxKind;
      const cleanBox: UnifiedBoxItem = {
        id: item.id,
        kind,
        col: clampCol(item.col, 2),
        title: typeof item.title === 'string' && item.title.trim() ? item.title.slice(0, 70) : 'Caja personalizada',
        hidden: Boolean(item.hidden),
      };
      if (kind === 'text') {
        cleanBox.content = typeof item.content === 'string' ? item.content : '';
      } else if (kind === 'fields') {
        cleanBox.entries = Array.isArray(item.entries)
          ? item.entries
              .filter((e) => e && typeof e === 'object')
              .map((e, i) => ({
                id: typeof e.id === 'string' && e.id ? e.id : `ef_${i}`,
                label: typeof e.label === 'string' ? e.label : '',
                value: typeof e.value === 'string' ? e.value : '',
              }))
          : [];
      } else if (kind === 'tags') {
        cleanBox.tags = Array.isArray(item.tags)
          ? item.tags.map((t) => String(t || '').trim()).filter(Boolean)
          : [];
      } else if (kind === 'stats') {
        cleanBox.bars = Array.isArray(item.bars)
          ? item.bars
              .filter((b) => b && typeof b === 'object')
              .map((b, i) => {
                const max = Math.max(1, Number(b.max) || 10);
                const val = Math.max(0, Math.min(max, Number(b.value) || 0));
                return {
                  id: typeof b.id === 'string' && b.id ? b.id : `eb_${i}`,
                  label: typeof b.label === 'string' ? b.label : '',
                  value: val,
                  max,
                };
              })
          : [];
      } else if (kind === 'checklist') {
        cleanBox.checks = Array.isArray(item.checks)
          ? item.checks
              .filter((c) => c && typeof c === 'object')
              .map((c, i) => ({
                id: typeof c.id === 'string' && c.id ? c.id : `ec_${i}`,
                text: typeof c.text === 'string' ? c.text : '',
                done: Boolean(c.done),
              }))
          : [];
      } else if (kind === 'image') {
        cleanBox.imageUrl = typeof item.imageUrl === 'string' ? item.imageUrl : '';
        cleanBox.imageCaption = typeof item.imageCaption === 'string' ? item.imageCaption : '';
      }
      normalizedBoxes.push(cleanBox);
    }
  }

  for (const builtin of DEFAULT_UNIFIED_BOXES) {
    if (!seenBoxIds.has(builtin.id)) {
      normalizedBoxes.push({ ...builtin });
    }
  }

  // Normalizar orden por columnas [col0..., col1..., col2...] manteniendo orden relativo dentro de cada columna
  const cols: UnifiedBoxItem[][] = [[], [], []];
  for (const b of normalizedBoxes) {
    cols[clampCol(b.col, 0)].push(b);
  }
  const orderedBoxes = [...cols[0], ...cols[1], ...cols[2]];

  // 3. Stat slots (built-ins + custom)
  const rawStats = Array.isArray(src.statSlots) ? src.statSlots : [];
  const seenStatIds = new Set<string>();
  const builtinStatMap = new Map<string, UnifiedStatSlot>(DEFAULT_UNIFIED_STAT_SLOTS.map((s) => [s.id, s]));
  const statSlots: UnifiedStatSlot[] = [];

  for (const s of rawStats) {
    if (!s || typeof s !== 'object' || typeof s.id !== 'string' || seenStatIds.has(s.id)) continue;
    const base = builtinStatMap.get(s.id);
    if (base) {
      seenStatIds.add(s.id);
      statSlots.push({
        ...base,
        label: typeof s.label === 'string' && s.label.trim() ? s.label.slice(0, 40) : base.label,
        hidden: Boolean(s.hidden),
      });
    } else {
      seenStatIds.add(s.id);
      statSlots.push({
        id: s.id,
        label: typeof s.label === 'string' && s.label.trim() ? s.label.slice(0, 40) : 'Atributo',
        placeholder: typeof s.placeholder === 'string' ? s.placeholder : 'Valor...',
        value: typeof s.value === 'string' ? s.value : '',
        hidden: Boolean(s.hidden),
      });
    }
  }
  for (const base of DEFAULT_UNIFIED_STAT_SLOTS) {
    if (!seenStatIds.has(base.id)) statSlots.push({ ...base });
  }

  // 4. Trait slots (built-ins + custom)
  const rawTraits = Array.isArray(src.traitSlots) ? src.traitSlots : [];
  const seenTraitIds = new Set<string>();
  const builtinTraitMap = new Map<string, UnifiedTraitSlot>(DEFAULT_UNIFIED_TRAIT_SLOTS.map((t) => [t.id, t]));
  const traitSlots: UnifiedTraitSlot[] = [];

  for (const t of rawTraits) {
    if (!t || typeof t !== 'object' || typeof t.id !== 'string' || seenTraitIds.has(t.id)) continue;
    const base = builtinTraitMap.get(t.id);
    if (base) {
      seenTraitIds.add(t.id);
      traitSlots.push({
        ...base,
        label: typeof t.label === 'string' && t.label.trim() ? t.label.slice(0, 40) : base.label,
        hidden: Boolean(t.hidden),
      });
    } else {
      seenTraitIds.add(t.id);
      traitSlots.push({
        id: t.id,
        label: typeof t.label === 'string' && t.label.trim() ? t.label.slice(0, 40) : 'Rasgo',
        placeholder: typeof t.placeholder === 'string' ? t.placeholder : 'Detalle...',
        value: typeof t.value === 'string' ? t.value : '',
        hidden: Boolean(t.hidden),
      });
    }
  }
  for (const base of DEFAULT_UNIFIED_TRAIT_SLOTS) {
    if (!seenTraitIds.has(base.id)) traitSlots.push({ ...base });
  }

  return {
    version: 1,
    headerNameLabel,
    headerFields,
    boxes: orderedBoxes,
    statSlots,
    traitSlots,
  };
}

function hasLegacyPowerScalingData(char: any): boolean {
  const ps = char?.powerScaling;
  if (!ps || typeof ps !== 'object') return false;
  return Boolean(
    ps.enabled ||
    String(ps.tier || '').trim() ||
    String(ps.overallTier || '').trim() ||
    String(ps.strikingStrength || '').trim() ||
    String(ps.speed || '').trim() ||
    String(ps.durability || '').trim() ||
    String(ps.range || '').trim() ||
    String(ps.stamina || '').trim()
  );
}

/**
 * Devuelve el layout efectivo de un personaje (sin mutarlo) para lectura o exportación.
 */
export function getEffectiveUnifiedLayout(char: any): UnifiedLayoutConfig {
  if (char && char.unifiedLayout && typeof char.unifiedLayout === 'object') {
    return normalizeUnifiedLayout(char.unifiedLayout);
  }
  const def = createDefaultUnifiedLayout();
  if (hasLegacyPowerScalingData(char)) {
    const psBox = def.boxes.find((b) => b.id === 'power_stats');
    if (psBox) psBox.hidden = false;
  }
  return def;
}

/**
 * Asegura y adjunta `char.unifiedLayout` en el personaje para edición reactiva.
 */
export function ensureUnifiedLayout(char: any): UnifiedLayoutConfig | null {
  if (!char || typeof char !== 'object') return null;
  if (!char.unifiedLayout || typeof char.unifiedLayout !== 'object') {
    const def = createDefaultUnifiedLayout();
    if (hasLegacyPowerScalingData(char)) {
      const psBox = def.boxes.find((b) => b.id === 'power_stats');
      if (psBox) psBox.hidden = false;
    }
    char.unifiedLayout = def;
  } else if (!Array.isArray(char.unifiedLayout.boxes) || !Array.isArray(char.unifiedLayout.headerFields)) {
    char.unifiedLayout = normalizeUnifiedLayout(char.unifiedLayout);
  }
  return char.unifiedLayout as UnifiedLayoutConfig;
}

/**
 * Crea una nueva caja personalizada lista para insertar en cualquier columna.
 */
export function createCustomUnifiedBox(
  kind: UnifiedCustomBoxKind,
  col: UnifiedColumnIndex = 2,
): UnifiedBoxItem {
  const def = UNIFIED_CUSTOM_BOX_CATALOG.find((c) => c.kind === kind) || UNIFIED_CUSTOM_BOX_CATALOG[0];
  const base: UnifiedBoxItem = {
    id: uid(`ubox_${kind}`),
    kind: def.kind,
    col: clampCol(col, 2),
    title: def.defaultTitle,
    hidden: false,
  };
  if (def.kind === 'text') {
    base.content = '';
  } else if (def.kind === 'fields') {
    base.entries = [{ id: uid('ef'), label: 'Campo', value: '' }];
  } else if (def.kind === 'tags') {
    base.tags = [];
  } else if (def.kind === 'stats') {
    base.bars = [{ id: uid('eb'), label: 'Atributo', value: 5, max: 10 }];
  } else if (def.kind === 'checklist') {
    base.checks = [{ id: uid('ec'), text: '', done: false }];
  } else if (def.kind === 'image') {
    base.imageUrl = '';
    base.imageCaption = '';
  }
  return base;
}

/**
 * Comprueba si el personaje tiene personalizaciones en su `unifiedLayout`
 * (cajas extra, cajas ocultas, columnas reordenadas o campos propios).
 */
export function getUnifiedLayoutSummary(char: any): {
  isCustomized: boolean;
  customBoxCount: number;
  hiddenBoxCount: number;
  customSlotCount: number;
} {
  if (!char?.unifiedLayout || typeof char.unifiedLayout !== 'object') {
    return { isCustomized: false, customBoxCount: 0, hiddenBoxCount: 0, customSlotCount: 0 };
  }
  const layout = normalizeUnifiedLayout(char.unifiedLayout);
  const customBoxCount = layout.boxes.filter((b) => b.kind !== 'builtin').length;
  const hiddenBoxCount = layout.boxes.filter((b) => b.hidden).length;
  const customSlotCount =
    layout.statSlots.filter((s) => !s.builtinKey).length +
    layout.traitSlots.filter((t) => !t.builtinKey).length;

  const defaultOrder = DEFAULT_UNIFIED_BOXES.map((b) => `${b.id}:${b.col}:${b.title}`).join('|');
  const currentOrder = layout.boxes
    .filter((b) => b.kind === 'builtin')
    .map((b) => `${b.id}:${b.col}:${b.title}`)
    .join('|');
  const headerChanged =
    layout.headerNameLabel !== 'Nombre del Personaje' ||
    layout.headerFields.some((hf, idx) => {
      const d = DEFAULT_UNIFIED_HEADER_FIELDS[idx];
      return hf.label !== d.label || Boolean(hf.hidden) || Boolean(hf.freeText);
    });

  const isCustomized =
    customBoxCount > 0 ||
    hiddenBoxCount > 0 ||
    customSlotCount > 0 ||
    defaultOrder !== currentOrder ||
    headerChanged;

  return { isCustomized, customBoxCount, hiddenBoxCount, customSlotCount };
}

/**
 * Mueve una caja a la columna y posición exactas dentro de `layout.boxes`.
 */
export function moveUnifiedBoxInLayout(
  layout: UnifiedLayoutConfig,
  boxId: string,
  targetCol: UnifiedColumnIndex,
  targetIndexInCol: number | null = null,
): boolean {
  if (!layout || !Array.isArray(layout.boxes)) return false;
  const cols: UnifiedBoxItem[][] = [[], [], []];
  let moving: UnifiedBoxItem | null = null;
  let sourceCol: UnifiedColumnIndex = 0;
  let sourceIdx = -1;

  for (const box of layout.boxes) {
    const c = clampCol(box.col, 0);
    if (box.id === boxId) {
      moving = box;
      sourceCol = c;
      sourceIdx = cols[c].length;
    } else {
      cols[c].push(box);
    }
  }

  if (!moving) return false;
  const destCol = clampCol(targetCol, 0);
  const destList = cols[destCol];

  let insertAt = targetIndexInCol === null || targetIndexInCol === undefined ? destList.length : targetIndexInCol;
  if (sourceCol === destCol && targetIndexInCol !== null && sourceIdx < targetIndexInCol) {
    insertAt = Math.max(0, insertAt - 1);
  }
  insertAt = Math.max(0, Math.min(destList.length, insertAt));

  moving.col = destCol;
  destList.splice(insertAt, 0, moving);
  layout.boxes = [...cols[0], ...cols[1], ...cols[2]];
  return true;
}

/**
 * Métodos para mezclar en `Alpine.store('characters')`.
 */
export function createUnifiedLayoutMethods(): Record<string, any> {
  return {
    unifiedEditMode: false,

    getUnifiedCustomBoxCatalog() {
      return UNIFIED_CUSTOM_BOX_CATALOG;
    },

    toggleUnifiedEditMode(forceState: boolean | null = null) {
      if (!this.active) return false;
      if (this.active.isLocked && forceState !== false) {
        (window as any).Alpine?.store?.('app')?.toast?.(
          'Esta ficha está protegida contra edición. Desbloquéala primero desde el candado superior.',
          'warning',
        );
        return false;
      }
      const next = forceState === null ? !this.unifiedEditMode : Boolean(forceState);
      if (next) {
        ensureUnifiedLayout(this.active);
      }
      this.unifiedEditMode = next;
      setTimeout(() => {
        if (typeof window !== 'undefined') (window as any).lucide?.createIcons?.();
      }, 40);
      return next;
    },

    getUnifiedLayout() {
      if (!this.active) return createDefaultUnifiedLayout();
      if (this.active.unifiedLayout && typeof this.active.unifiedLayout === 'object') {
        return this.active.unifiedLayout;
      }
      return ensureUnifiedLayout(this.active) || createDefaultUnifiedLayout();
    },

    getUnifiedHeaderField(fieldId: UnifiedHeaderFieldId) {
      const layout = this.getUnifiedLayout();
      return (
        (layout.headerFields || []).find((f: UnifiedHeaderFieldConfig) => f.id === fieldId) ||
        DEFAULT_UNIFIED_HEADER_FIELDS.find((f) => f.id === fieldId)
      );
    },

    getUnifiedColumnBoxes(col: UnifiedColumnIndex, includeHidden = false): UnifiedBoxItem[] {
      const layout = this.getUnifiedLayout();
      const targetCol = clampCol(col, 0);
      return (layout.boxes || []).filter(
        (b: UnifiedBoxItem) => clampCol(b.col, 0) === targetCol && (includeHidden || !b.hidden),
      );
    },

    getUnifiedHiddenBoxes(): UnifiedBoxItem[] {
      const layout = this.getUnifiedLayout();
      return (layout.boxes || []).filter((b: UnifiedBoxItem) => Boolean(b.hidden));
    },

    getUnifiedHiddenHeaderFields(): UnifiedHeaderFieldConfig[] {
      const layout = this.getUnifiedLayout();
      return (layout.headerFields || []).filter((f: UnifiedHeaderFieldConfig) => Boolean(f.hidden));
    },

    toggleUnifiedHeaderFieldHidden(fieldId: UnifiedHeaderFieldId) {
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return;
      const target = layout.headerFields.find((f) => f.id === fieldId);
      if (!target) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Visibilidad de campo de cabecera');
      target.hidden = !target.hidden;
      this.scheduleAutoSave?.();
    },

    toggleUnifiedAlignmentFreeText() {
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return;
      const target = layout.headerFields.find((f) => f.id === 'alignment');
      if (!target) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Cambiar modo de Alineamiento');
      target.freeText = !target.freeText;
      this.scheduleAutoSave?.();
    },

    toggleUnifiedBoxHidden(boxId: string, forceHidden: boolean | null = null) {
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return;
      const box = layout.boxes.find((b) => b.id === boxId);
      if (!box) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Visibilidad de caja en Ficha A');
      box.hidden = forceHidden === null ? !box.hidden : Boolean(forceHidden);
      this.scheduleAutoSave?.();
      setTimeout(() => { if (typeof window !== 'undefined') (window as any).lucide?.createIcons?.(); }, 30);
    },

    getUnifiedHiddenTotalCount(): number {
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return 0;
      const hiddenBoxes = layout.boxes.filter((b) => Boolean(b.hidden)).length;
      const hiddenHeaders = layout.headerFields.filter((f) => Boolean(f.hidden)).length;
      const hiddenStats = layout.statSlots.filter((s) => Boolean(s.hidden)).length;
      const hiddenTraits = layout.traitSlots.filter((t) => Boolean(t.hidden)).length;
      return hiddenBoxes + hiddenHeaders + hiddenStats + hiddenTraits;
    },

    restoreAllUnifiedHiddenItems() {
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Mostrar elementos ocultos');
      layout.boxes.forEach((b) => {
        b.hidden = false;
      });
      layout.headerFields.forEach((f) => {
        f.hidden = false;
      });
      layout.statSlots.forEach((s) => {
        s.hidden = false;
      });
      layout.traitSlots.forEach((t) => {
        t.hidden = false;
      });
      this.scheduleAutoSave?.();
      setTimeout(() => { if (typeof window !== 'undefined') (window as any).lucide?.createIcons?.(); }, 30);
    },

    moveUnifiedBoxTo(boxId: string, targetCol: UnifiedColumnIndex, targetIndexInCol: number | null = null) {
      if (this.active?.isLocked) return false;
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return false;
      const existing = layout.boxes.find((b) => b.id === boxId);
      if (!existing) return false;
      if (clampCol(existing.col, 0) === clampCol(targetCol, 0) && targetIndexInCol === null) {
        return false;
      }
      (window as any).globalTextFormatter?.syncAllEditorsToTextareas?.();
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Mover caja en Ficha A');
      const moved = moveUnifiedBoxInLayout(layout, boxId, targetCol, targetIndexInCol);
      if (moved) {
        this.scheduleAutoSave?.();
        setTimeout(() => { if (typeof window !== 'undefined') (window as any).lucide?.createIcons?.(); }, 30);
      }
      return moved;
    },

    nudgeUnifiedBox(boxId: string, direction: -1 | 1) {
      if (this.active?.isLocked) return false;
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return false;
      const box = layout.boxes.find((b) => b.id === boxId);
      if (!box) return false;
      const col = clampCol(box.col, 0);
      const colBoxes = layout.boxes.filter((b) => clampCol(b.col, 0) === col);
      const curIdx = colBoxes.findIndex((b) => b.id === boxId);
      const nextIdx = curIdx + direction;
      if (curIdx === -1 || nextIdx < 0 || nextIdx >= colBoxes.length) return false;
      (window as any).globalTextFormatter?.syncAllEditorsToTextareas?.();
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Reordenar caja en Ficha A');
      const targetPos = direction > 0 ? curIdx + 2 : curIdx - 1;
      const moved = moveUnifiedBoxInLayout(layout, boxId, col, targetPos);
      if (moved) {
        this.scheduleAutoSave?.();
        setTimeout(() => { if (typeof window !== 'undefined') (window as any).lucide?.createIcons?.(); }, 30);
      }
      return moved;
    },

    addCustomUnifiedBox(kind: UnifiedCustomBoxKind, col: UnifiedColumnIndex = 2) {
      if (this.active?.isLocked) return null;
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return null;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir caja en Ficha A');
      const newBox = createCustomUnifiedBox(kind, col);
      layout.boxes.push(newBox);
      moveUnifiedBoxInLayout(layout, newBox.id, col, null);
      this.scheduleAutoSave?.();
      setTimeout(() => { if (typeof window !== 'undefined') (window as any).lucide?.createIcons?.(); }, 40);
      (window as any).Alpine?.store?.('app')?.toast?.(`Caja «${newBox.title}» añadida.`, 'success');
      return newBox;
    },

    removeCustomUnifiedBox(boxId: string) {
      if (this.active?.isLocked) return false;
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return false;
      const idx = layout.boxes.findIndex((b) => b.id === boxId && b.kind !== 'builtin');
      if (idx === -1) return false;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar caja personalizada');
      layout.boxes.splice(idx, 1);
      this.scheduleAutoSave?.();
      return true;
    },

    // ── Operaciones dentro de cajas custom ligeras ──
    addUnifiedCustomFieldEntry(boxId: string) {
      if (this.active?.isLocked) return;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'fields');
      if (!box) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir campo en Ficha A');
      if (!Array.isArray(box.entries)) box.entries = [];
      box.entries.push({ id: uid('ef'), label: '', value: '' });
      this.scheduleAutoSave?.();
    },

    removeUnifiedCustomFieldEntry(boxId: string, entryIdx: number) {
      if (this.active?.isLocked) return;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'fields');
      if (!box || !Array.isArray(box.entries)) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar campo en Ficha A');
      box.entries.splice(entryIdx, 1);
      this.scheduleAutoSave?.();
    },

    addUnifiedCustomTag(boxId: string, rawTag: string) {
      if (this.active?.isLocked) return false;
      const clean = String(rawTag || '').trim();
      if (!clean) return false;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'tags');
      if (!box) return false;
      if (!Array.isArray(box.tags)) box.tags = [];
      if (!box.tags.includes(clean)) {
        if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir etiqueta en Ficha A');
        box.tags.push(clean);
        this.scheduleAutoSave?.();
      }
      return true;
    },

    removeUnifiedCustomTag(boxId: string, tagIdx: number) {
      if (this.active?.isLocked) return;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'tags');
      if (!box || !Array.isArray(box.tags)) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar etiqueta en Ficha A');
      box.tags.splice(tagIdx, 1);
      this.scheduleAutoSave?.();
    },

    addUnifiedCustomBar(boxId: string) {
      if (this.active?.isLocked) return;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'stats');
      if (!box) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir barra en Ficha A');
      if (!Array.isArray(box.bars)) box.bars = [];
      box.bars.push({ id: uid('eb'), label: 'Atributo', value: 5, max: 10 });
      this.scheduleAutoSave?.();
    },

    removeUnifiedCustomBar(boxId: string, barIdx: number) {
      if (this.active?.isLocked) return;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'stats');
      if (!box || !Array.isArray(box.bars)) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar barra en Ficha A');
      box.bars.splice(barIdx, 1);
      this.scheduleAutoSave?.();
    },

    addUnifiedCustomCheck(boxId: string, rawText = '') {
      if (this.active?.isLocked) return;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'checklist');
      if (!box) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir tarea en Ficha A');
      if (!Array.isArray(box.checks)) box.checks = [];
      box.checks.push({ id: uid('ec'), text: String(rawText || '').trim(), done: false });
      this.scheduleAutoSave?.();
    },

    removeUnifiedCustomCheck(boxId: string, checkIdx: number) {
      if (this.active?.isLocked) return;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'checklist');
      if (!box || !Array.isArray(box.checks)) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Eliminar tarea en Ficha A');
      box.checks.splice(checkIdx, 1);
      this.scheduleAutoSave?.();
    },

    async uploadUnifiedCustomBoxImage(boxId: string, event: any) {
      if (this.active?.isLocked) return;
      const file = event?.target?.files?.[0] || event?.dataTransfer?.files?.[0];
      if (event?.target && typeof event.target.value === 'string') {
        event.target.value = '';
      }
      if (!file) return;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'image');
      if (!box) return;
      try {
        if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Imagen en caja personalizada');
        if (file.type === 'image/gif' || /\.gif$/i.test(file.name || '')) {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
          });
          box.imageUrl = dataUrl;
        } else {
          box.imageUrl = await compressImage(file, { maxSize: 1200, quality: 0.88 });
        }
        this.scheduleAutoSave?.();
      } catch (err) {
        console.error('[unifiedLayout] Error subiendo imagen en caja custom:', err);
        (window as any).Alpine?.store?.('app')?.toast?.('No se pudo cargar la imagen.', 'error');
      }
    },

    clearUnifiedCustomBoxImage(boxId: string) {
      if (this.active?.isLocked) return;
      const layout = ensureUnifiedLayout(this.active);
      const box = layout?.boxes.find((b) => b.id === boxId && b.kind === 'image');
      if (!box) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Quitar imagen de caja');
      box.imageUrl = '';
      this.scheduleAutoSave?.();
    },

    // ── Atributos (burbujas) y Rasgos Físicos editables ──
    addUnifiedStatSlot() {
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return null;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir atributo en Ficha A');
      const slot: UnifiedStatSlot = {
        id: uid('ustat'),
        label: 'Atributo',
        placeholder: 'Valor...',
        value: '',
        hidden: false,
      };
      layout.statSlots.push(slot);
      this.scheduleAutoSave?.();
      return slot;
    },

    removeOrToggleUnifiedStatSlot(slotId: string) {
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return;
      const idx = layout.statSlots.findIndex((s) => s.id === slotId);
      if (idx === -1) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Editar atributo en Ficha A');
      const slot = layout.statSlots[idx];
      if (slot.builtinKey) {
        slot.hidden = !slot.hidden;
      } else {
        layout.statSlots.splice(idx, 1);
      }
      this.scheduleAutoSave?.();
    },

    addUnifiedTraitSlot() {
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return null;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Añadir rasgo físico en Ficha A');
      const slot: UnifiedTraitSlot = {
        id: uid('utrait'),
        label: 'Rasgo',
        placeholder: 'Ej. Edad, Origen...',
        value: '',
        hidden: false,
      };
      layout.traitSlots.push(slot);
      this.scheduleAutoSave?.();
      return slot;
    },

    removeOrToggleUnifiedTraitSlot(slotId: string) {
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return;
      const idx = layout.traitSlots.findIndex((t) => t.id === slotId);
      if (idx === -1) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Editar rasgo físico en Ficha A');
      const slot = layout.traitSlots[idx];
      if (slot.builtinKey) {
        slot.hidden = !slot.hidden;
      } else {
        layout.traitSlots.splice(idx, 1);
      }
      this.scheduleAutoSave?.();
    },

    isUnifiedPowerScalingVisible() {
      const layout = this.getUnifiedLayout();
      const box = (layout.boxes || []).find((b: UnifiedBoxItem) => b.id === 'power_stats');
      return Boolean(box && !box.hidden);
    },

    toggleUnifiedPowerScaling(forceState?: boolean) {
      if (!this.active) return;
      const layout = ensureUnifiedLayout(this.active);
      if (!layout) return;
      const box = layout.boxes.find((b) => b.id === 'power_stats');
      if (!box) return;
      const nextVisible = typeof forceState === 'boolean' ? forceState : Boolean(box.hidden);
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(nextVisible ? 'Añadir Power-Scaling a Ficha A' : 'Ocultar Power-Scaling en Ficha A');
      }
      box.hidden = !nextVisible;
      if (!this.active.powerScaling) this.active.powerScaling = {};
      this.active.powerScaling.enabled = nextVisible;
      this.scheduleAutoSave?.();
      setTimeout(() => { if (typeof window !== 'undefined') (window as any).lucide?.createIcons?.(); }, 40);
      (window as any).Alpine?.store?.('app')?.toast?.(
        nextVisible ? 'Sección «Power-Scaling» añadida a la ficha.' : 'Sección «Power-Scaling» oculta.',
        nextVisible ? 'success' : 'info',
      );
    },

    resetUnifiedLayoutPositions() {
      if (!this.active) return;
      if (typeof this.pushUndoSnapshot === 'function') this.pushUndoSnapshot('Restablecer diseño de Ficha A');
      const cur = ensureUnifiedLayout(this.active);
      const customBoxes = (cur?.boxes || []).filter((b) => b.kind !== 'builtin').map((b) => ({ ...b, hidden: false }));
      const customStats = (cur?.statSlots || []).filter((s) => !s.builtinKey);
      const customTraits = (cur?.traitSlots || []).filter((t) => !t.builtinKey);

      const fresh = createDefaultUnifiedLayout();
      fresh.boxes = [...fresh.boxes, ...customBoxes];
      fresh.statSlots = [...fresh.statSlots, ...customStats];
      fresh.traitSlots = [...fresh.traitSlots, ...customTraits];
      this.active.unifiedLayout = fresh;
      this.scheduleAutoSave?.();
      setTimeout(() => { if (typeof window !== 'undefined') (window as any).lucide?.createIcons?.(); }, 40);
      (window as any).Alpine?.store?.('app')?.toast?.('Diseño base de Ficha A restablecido (tus textos y cajas extra se conservaron).', 'info');
    },
  };
}
