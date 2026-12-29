/**
 * @file src/features/tierlist/modules/types.ts
 * Tipos compartidos para los módulos desacoplados del store de Tier Lists.
 */

export interface TierRow {
  id: string;
  label: string;
  color: string;
  colorType?: 'solid' | 'gradient';
  solidColor?: string | null;
  color1?: string;
  color2?: string;
  gradientDir?: string;
  collapsed?: boolean;
  characterIds: string[];
}

export interface TierListRecord {
  id: string;
  title: string;
  subtitle?: string;
  icon: string;
  customIconUrl: string | null;
  customIconTransform?: string;
  iconFit?: string;
  iconZoom?: number;
  iconX?: number;
  iconY?: number;
  tiers: TierRow[];
  characterModifiers?: Record<string, any>;
  dividerLabels?: Record<string, string>;
  characterNotes?: Record<string, string>;
  poolCharacterIds?: string[];
  includeRegistered?: boolean;
  includeGuests?: boolean;
  templateCharacters?: Record<string, any>[];
  createdAt?: number;
  updatedAt?: number;
}

export interface DragScrollRuntime {
  rafId: number | null;
  pointerY: number | null;
  lastTs: number;
  remainder: number;
  container: HTMLElement | null;
  isEdgeScrolling: boolean;
  lastItemDragOverTs: number;
}

export interface PointerDragRuntime {
  active: boolean;
  started: boolean;
  dragKind: 'item' | 'tool';
  charId: string | null;
  toolId: string | null;
  source: any;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  offsetX: number;
  offsetY: number;
  ghostEl: HTMLElement | null;
  hoveredLaneEl: HTMLElement | null;
  suppressClickUntil: number;
  wheelHoverRaf: number | null;
  boundMove: ((e: PointerEvent) => void) | null;
  boundUp: ((e: PointerEvent) => void) | null;
  boundWheel: ((e: WheelEvent) => void) | null;
  boundKeyDown: ((e: KeyboardEvent) => void) | null;
}

/**
 * Contexto reactivo dinámico del store Alpine('tierlist') accesible vía `this` en todos los módulos.
 */
export type TierListStoreContext = Record<string, any>;
