/**
 * @file src/features/characters/customTabs/containers.ts
 * Contenedores reales del Estudio: Columnas con divisor ajustable, Sub-pestañas/Fases (tabs),
 * Tarjetas, Acordeones, Barras de acento, Vínculos @ficha y escalas/etiquetas semánticas.
 */

import { compressImageWithStats } from '@core/media/imageCompressor.js';
import { formatRichText } from '@core/rich-text/textFormatterEngine.js';
import {
  STUDIO_BLOCK_CATALOG,
  STUDIO_CARD_ICONS,
  createStudioField,
  createStudioColumnPane,
  createStudioTabPane,
  getEqualColumnWidths,
  normalizeColumnWidths,
  snapColumnWidthPair,
  isStudioContainerType,
  flattenStudioFields,
  STUDIO_CARD_ACCENTS
} from '../customStudioCatalog.ts';

export function createCustomTabContainerMethods(): Record<string, any> & ThisType<Record<string, any>> {
  return {


    _findContainerRecursive(list: any, containerId: any) {
      if (!Array.isArray(list)) return null;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item) continue;
        if (item.id === containerId && (isStudioContainerType(item.type) || item.type === 'collection')) {
          return { parentList: list, idx: i, container: item };
        }
        if ((item.type === 'card' || item.type === 'toggle') && Array.isArray(item.fields)) {
          const found = this._findContainerRecursive(item.fields, containerId);
          if (found) return found;
        }
        if (item.type === 'columns' && Array.isArray(item.columns)) {
          for (const pane of item.columns) {
            if (Array.isArray(pane?.fields)) {
              const found = this._findContainerRecursive(pane.fields, containerId);
              if (found) return found;
            }
          }
        }
        if (item.type === 'tabs' && Array.isArray(item.tabs)) {
          for (const pane of item.tabs) {
            if (Array.isArray(pane?.fields)) {
              const found = this._findContainerRecursive(pane.fields, containerId);
              if (found) return found;
            }
          }
        }
      }
      return null;
    },


    _resolveStudioContainerList(containerId: any, colIdx: any = null) {
      const rootFields = this.getStudioFields();
      const found = this._findContainerRecursive(rootFields, containerId);
      if (!found) return null;
      const { parentList, idx, container } = found;
      if (container.type === 'columns') {
        if (!Array.isArray(container.columns)) {
          container.columns = [createStudioColumnPane(50, []), createStudioColumnPane(50, [])];
        }
        const pane = container.columns[colIdx];
        if (!pane) return null;
        if (!Array.isArray(pane.fields)) pane.fields = [];
        return { fields: rootFields, parentList, idx, container, list: pane.fields, isColumns: true, isTabs: false };
      }
      if (container.type === 'tabs') {
        this.ensureStudioTabsPanes(container);
        const paneIdx = (typeof colIdx === 'number' && colIdx >= 0 && colIdx < container.tabs.length)
          ? colIdx
          : this.getStudioTabsActiveIndex(container);
        const pane = container.tabs[paneIdx];
        if (!pane) return null;
        if (!Array.isArray(pane.fields)) pane.fields = [];
        return { fields: rootFields, parentList, idx, container, list: pane.fields, isColumns: false, isTabs: true, paneIdx };
      }
      if (container.type === 'collection') {
        this.ensureCollectionTemplateFields(container);
        return { fields: rootFields, parentList, idx, container, list: container.templateFields, isColumns: false, isTabs: false, isCollectionTemplate: true };
      }
      if (!Array.isArray(container.fields)) container.fields = [];
      return { fields: rootFields, parentList, idx, container, list: container.fields, isColumns: false, isTabs: false };
    },


    _findStudioColumnsBlock(colBlockId: any) {
      const rootFields = this.getStudioFields();
      const found = this._findContainerRecursive(rootFields, colBlockId);
      if (!found || found.container.type !== 'columns') return null;
      const colBlock = found.container;
      if (!Array.isArray(colBlock.columns)) {
        colBlock.columns = [createStudioColumnPane(50, []), createStudioColumnPane(50, [])];
      }
      return { fields: found.parentList, idx: found.idx, colBlock };
    },


    _cleanupEmptyColumnAfterDragOut(fields: any, colBlockId: any, emptiedColIdx: any) {
      const found = this._findContainerRecursive(fields, colBlockId);
      if (!found || found.container.type !== 'columns') return { unwrapped: false };
      const parentList = found.parentList;
      const colBlockIdx = found.idx;
      const colBlock = found.container;
      if (!Array.isArray(colBlock.columns) || !colBlock.columns[emptiedColIdx]) return { unwrapped: false };
      if (Array.isArray(colBlock.columns[emptiedColIdx].fields) && colBlock.columns[emptiedColIdx].fields.length > 0) {
        return { unwrapped: false };
      }

      colBlock.columns.splice(emptiedColIdx, 1);

      if (colBlock.columns.length === 0) {
        parentList.splice(colBlockIdx, 1);
        return { unwrapped: true };
      }

      if (colBlock.columns.length === 1) {
        const remaining = (colBlock.columns[0].fields || []).filter(Boolean).map((f: any) => {
          f.breakAfter = false;
          if (!f.width) f.width = 'full';
          return f;
        });
        parentList.splice(colBlockIdx, 1, ...remaining);
        return { unwrapped: true };
      }

      const nextWidths = normalizeColumnWidths(colBlock.columns.map((c: any) => c.width));
      colBlock.columns.forEach((c: any, i: any) => {
        c.width = nextWidths[i];
      });
      return { unwrapped: false };
    },


    isStudioCatalogBlockFullWidth(blockId: any) {
      const def =
        STUDIO_BLOCK_CATALOG.find((b: any) => b.id === blockId) ||
        STUDIO_BLOCK_CATALOG.find((b: any) => b.type === blockId);
      if (!def) return true;
      return !def.supportsWidth || def.defaultWidth === 'full';
    },


    _startsBalancedRow(fields: any, startIdx: any) {
      if (!Array.isArray(fields) || startIdx < 0 || startIdx >= fields.length) return false;
      let sum = 0;
      let count = 0;
      for (let i = startIdx; i < fields.length; i++) {
        const f = fields[i];
        if (!f) break;
        const cols = this.getStudioFieldCols(f);
        if (cols >= 12) return false;
        sum += cols;
        count += 1;
        if (sum === 12) return count >= 2;
        if (sum > 12 || f.breakAfter) return false;
      }
      return false;
    },


    _applySmartRowBreak(fields: any, placedIdx: any, dropIntent: 'before' | 'after' | 'bottom' | null = null) {
      if (!Array.isArray(fields) || placedIdx < 0 || placedIdx >= fields.length) return;
      const placed = fields[placedIdx];
      if (!placed) return;
      const placedCols = this.getStudioFieldCols(placed);
      if (placedCols >= 12) {
        placed.breakAfter = false;
        return;
      }

      const prev = placedIdx > 0 ? fields[placedIdx - 1] : null;
      const prevCols = prev ? this.getStudioFieldCols(prev) : 12;
      const next = placedIdx < fields.length - 1 ? fields[placedIdx + 1] : null;
      const nextCols = next ? this.getStudioFieldCols(next) : 12;

      // Si el usuario soltó explícitamente en una línea HORIZONTAL (arriba / abajo / final),
      // respetar siempre su intención de fila nueva en lugar de emparejar el bloque al costado.
      if (dropIntent === 'after' || dropIntent === 'bottom' || dropIntent === 'before') {
        if (prev && prevCols < 12) {
          prev.breakAfter = true;
        }
        placed.breakAfter = Boolean(next && nextCols < 12);
        return;
      }

      // Si el bloque anterior era una fila parcial aislada y ambos caben juntos, emparejarlos limpiamente
      if (prev && prevCols < 12 && prev.breakAfter && prevCols + placedCols <= 12) {
        prev.breakAfter = false;
      }

      const startsFreshRow = placedIdx === 0 || prevCols >= 12 || Boolean(prev?.breakAfter);
      if (startsFreshRow && this._startsBalancedRow(fields, placedIdx + 1)) {
        placed.breakAfter = true;
      } else if (placed.breakAfter && !this._startsBalancedRow(fields, placedIdx + 1)) {
        placed.breakAfter = false;
      }
    },


    pushStudioUndoSnapshot(label = 'Editar sección') {
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(label);
      }
    },


    insertStudioField(type = 'textarea', afterIndex: any = null, dropIntent: 'before' | 'after' | 'bottom' | null = null) {
      const tab = this.getStudioTab();
      if (!tab) return null;
      const root = this.ensureStudioPageRoot(tab);
      if (!root) return null;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir bloque');
      }

      const field = createStudioField(type as any, tab.accentColor || '');
      let insertedIdx = root.fields.length;
      if (afterIndex === -1) {
        root.fields.splice(0, 0, field);
        insertedIdx = 0;
      } else if (afterIndex !== null && afterIndex >= 0 && afterIndex < root.fields.length) {
        root.fields.splice(afterIndex + 1, 0, field);
        insertedIdx = afterIndex + 1;
      } else {
        root.fields.push(field);
        insertedIdx = root.fields.length - 1;
      }
      this._applySmartRowBreak(root.fields, insertedIdx, dropIntent);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },


    insertStudioFreeText(text = '', afterIndex: any = null) {
      const tab = this.getStudioTab();
      if (!tab) return null;
      const root = this.ensureStudioPageRoot(tab);
      if (!root) return null;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir texto libre');
      }

      const field = createStudioField('text_block', tab.accentColor || '');
      field.value = String(text ?? '');
      if (afterIndex === -1) {
        root.fields.splice(0, 0, field);
      } else if (afterIndex !== null && afterIndex >= 0 && afterIndex < root.fields.length) {
        root.fields.splice(afterIndex + 1, 0, field);
      } else {
        root.fields.push(field);
      }
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },


    replaceStudioField(index: any, blockId = 'textarea') {
      const tab = this.getStudioTab();
      if (!tab) return null;
      const root = this.ensureStudioPageRoot(tab);
      if (!root || index < 0 || index >= root.fields.length) return this.insertStudioField(blockId, null);

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar tipo de bloque');
      }

      const field = createStudioField(blockId as any, tab.accentColor || '');
      root.fields.splice(index, 1, field);
      this._applySmartRowBreak(root.fields, index);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },


    removeStudioFieldSilent(index: any) {
      const fields = this.getStudioFields();
      if (index < 0 || index >= fields.length) return;
      fields.splice(index, 1);
      this.scheduleAutoSave();
    },


    moveStudioFieldRelative(fromIndex: any, targetIndex: any, position = 'after') {
      const fields = this.getStudioFields();
      if (fromIndex < 0 || fromIndex >= fields.length) return;
      if (targetIndex < 0 || targetIndex >= fields.length) return;

      const rawInsertIdx = position === 'before' ? targetIndex : targetIndex + 1;
      const destIdx = rawInsertIdx > fromIndex ? rawInsertIdx - 1 : rawInsertIdx;
      if (destIdx === fromIndex) return;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Mover bloque');
      }

      const [moved] = fields.splice(fromIndex, 1);
      moved.breakAfter = false;
      fields.splice(destIdx, 0, moved);
      this._applySmartRowBreak(fields, destIdx, position === 'before' ? 'before' : 'after');
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
    },


    duplicateStudioField(index: any) {
      const fields = this.getStudioFields();
      if (index < 0 || index >= fields.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Duplicar bloque');
      }
      const clone = this._cloneStudioFieldDeep(fields[index], true);
      fields.splice(index + 1, 0, clone);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },


    removeStudioField(index: any) {
      const fields = this.getStudioFields();
      if (index < 0 || index >= fields.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar bloque');
      }
      fields.splice(index, 1);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast?.('Bloque eliminado.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 5000,
      });
    },


    moveStudioField(fromIndex: any, toIndex: any) {
      const fields = this.getStudioFields();
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      if (fromIndex >= fields.length || toIndex >= fields.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Mover bloque');
      }
      const [moved] = fields.splice(fromIndex, 1);
      fields.splice(toIndex, 0, moved);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },


    setStudioFieldWidth(index: any, width: any, skipUndo = false) {
      const fields = this.getStudioFields();
      if (!fields[index]) return;
      if (!skipUndo && typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar proporción del bloque');
      }
      fields[index].width = width;
      if (width === 'full') fields[index].breakAfter = false;
      this.scheduleAutoSave();
    },


    toggleStudioFieldBreakAfter(index: any) {
      const fields = this.getStudioFields();
      if (!fields[index]) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar salto de fila');
      }
      fields[index].breakAfter = !fields[index].breakAfter;
      this.scheduleAutoSave();
    },


    // ── COLUMNAS REALES (CONTENEDOR MULTI-COLUMNA + DRAG-TO-SIDE + DIVISOR) ──
    wrapStudioFieldsInColumns(targetIdx: any, source: any, side = 'right') {
      const tab = this.getStudioTab();
      if (!tab || !source) return null;
      const root = this.ensureStudioPageRoot(tab);
      if (!root || !Array.isArray(root.fields)) return null;
      const fields = root.fields;
      if (targetIdx < 0 || targetIdx >= fields.length) return null;

      const targetField = fields[targetIdx];
      if (!targetField) return null;

      // Impedir anidar contenedores dentro de columnas o superar el máximo de 3 columnas
      if (source.kind === 'catalog' && isStudioContainerType(source.blockId)) return null;
      if (source.kind === 'root') {
        if (source.index === targetIdx || source.index < 0 || source.index >= fields.length) return null;
        if (isStudioContainerType(fields[source.index]?.type)) return null;
      }
      if (source.kind === 'column') {
        const srcPreview = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        if (!srcPreview || source.fieldIdx < 0 || source.fieldIdx >= srcPreview.list.length) return null;
        if (isStudioContainerType(srcPreview.list[source.fieldIdx]?.type)) return null;
      }
      if (targetField.type === 'toggle' || targetField.type === 'card' || targetField.type === 'tabs') return null;
      if (targetField.type === 'columns') {
        const colCount = Array.isArray(targetField.columns) ? targetField.columns.length : 0;
        if (colCount >= 3) return null;
        if (source.kind === 'column' && source.colBlockId === targetField.id) {
          const srcPane = targetField.columns[source.colIdx];
          if (!srcPane || (srcPane.fields || []).length <= 1) return null;
        }
      }

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(targetField.type === 'columns' ? 'Añadir columna' : 'Crear columnas');
      }

      const targetId = targetField.id;
      let incoming = null;

      if (source.kind === 'catalog') {
        incoming = createStudioField(source.blockId, tab.accentColor || '');
      } else if (source.kind === 'root') {
        [incoming] = fields.splice(source.index, 1);
      } else if (source.kind === 'column') {
        const srcResolved = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        if (!srcResolved || source.fieldIdx < 0 || source.fieldIdx >= srcResolved.list.length) {
          return null;
        }
        [incoming] = srcResolved.list.splice(source.fieldIdx, 1);
        if (srcResolved.isColumns && source.colBlockId !== targetId) {
          this._cleanupEmptyColumnAfterDragOut(fields, source.colBlockId, source.colIdx);
        }
      }

      if (!incoming) return null;
      incoming.breakAfter = false;

      const resolvedIdx = fields.findIndex((f: any) => f && f.id === targetId);
      if (resolvedIdx === -1) return null;
      const resolvedTarget = fields[resolvedIdx];

      if (resolvedTarget.type === 'columns') {
        if (!Array.isArray(resolvedTarget.columns)) {
          resolvedTarget.columns = [createStudioColumnPane(50, []), createStudioColumnPane(50, [])];
        }
        const newPane = createStudioColumnPane(33, [incoming]);
        if (side === 'left') {
          resolvedTarget.columns.unshift(newPane);
        } else {
          resolvedTarget.columns.push(newPane);
        }
        const eqWidths = getEqualColumnWidths(resolvedTarget.columns.length);
        resolvedTarget.columns.forEach((p: any, i: any) => {
          p.width = eqWidths[i];
        });
      } else {
        resolvedTarget.breakAfter = false;
        const colBlock = createStudioField('columns', tab.accentColor || '');
        colBlock.columns[0].fields = side === 'left' ? [incoming] : [resolvedTarget];
        colBlock.columns[1].fields = side === 'left' ? [resolvedTarget] : [incoming];
        fields.splice(resolvedIdx, 1, colBlock);
      }

      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      return incoming.id;
    },


    insertStudioColumnField(colBlockId: any, colIdx: any, blockId = 'textarea', afterFieldIdx: any = null) {
      const tab = this.getStudioTab();
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!tab || !resolved) return null;
      if (!this._canContainerAcceptBlock(resolved.container.type, blockId)) return null;

      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(resolved.isColumns ? 'Añadir bloque en columna' : 'Añadir bloque en contenedor');
      }

      if (resolved.container.type === 'toggle' && resolved.container.collapsed) {
        resolved.container.collapsed = false;
      }

      const field = createStudioField(blockId as any, tab.accentColor || '');
      field.breakAfter = false;
      if (afterFieldIdx === -1) {
        resolved.list.splice(0, 0, field);
      } else if (afterFieldIdx !== null && afterFieldIdx >= 0 && afterFieldIdx < resolved.list.length) {
        resolved.list.splice(afterFieldIdx + 1, 0, field);
      } else {
        resolved.list.push(field);
      }
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },


    setStudioContainerChildWidth(colBlockId: any, colIdx: any, fieldIdx: any, width: any) {
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!resolved || !resolved.list[fieldIdx]) return;
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar proporción del bloque');
      }
      resolved.list[fieldIdx].width = width;
      this.scheduleAutoSave();
    },


    replaceStudioColumnField(colBlockId: any, colIdx: any, fieldIdx: any, blockId = 'textarea') {
      const tab = this.getStudioTab();
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!tab || !resolved) return null;
      if (!this._canContainerAcceptBlock(resolved.container.type, blockId)) return null;
      if (fieldIdx < 0 || fieldIdx >= resolved.list.length) {
        return this.insertStudioColumnField(colBlockId, colIdx, blockId, null);
      }

      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar tipo de bloque');
      }

      const field = createStudioField(blockId as any, tab.accentColor || '');
      field.breakAfter = false;
      resolved.list.splice(fieldIdx, 1, field);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return field.id;
    },


    duplicateStudioColumnField(colBlockId: any, colIdx: any, fieldIdx: any) {
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!resolved || fieldIdx < 0 || fieldIdx >= resolved.list.length) return;

      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Duplicar bloque');
      }

      const clone = this._cloneStudioFieldDeep(resolved.list[fieldIdx], true);
      resolved.list.splice(fieldIdx + 1, 0, clone);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },


    removeStudioColumnField(colBlockId: any, colIdx: any, fieldIdx: any, silent = false) {
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!resolved || fieldIdx < 0 || fieldIdx >= resolved.list.length) return;

      if (!silent) {
        if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
        if (typeof this.pushUndoSnapshot === 'function') {
          this.pushUndoSnapshot('Eliminar bloque');
        }
      }

      resolved.list.splice(fieldIdx, 1);
      this.scheduleAutoSave();
      if (!silent) {
        window.Alpine?.store('app')?.toast?.('Bloque eliminado.', 'info', {
          label: 'DESHACER (Ctrl+Z)',
          onClick: () => this.undo(),
          duration: 5000,
        });
      }
    },


    moveStudioBlockToColumn(source: any, targetColBlockId: any, targetColIdx: any, targetFieldIdx: any = null, pos = 'end') {
      const tab = this.getStudioTab();
      if (!tab || !source) return null;
      const targetResolved = this._resolveStudioContainerList(targetColBlockId, targetColIdx);
      if (!targetResolved) return null;

      if (source.kind === 'catalog' && !this._canContainerAcceptBlock(targetResolved.container.type, source.blockId)) return null;
      if (source.kind === 'root') {
        if (source.index < 0 || source.index >= targetResolved.fields.length) return null;
        const srcRootField = targetResolved.fields[source.index];
        if (!srcRootField || srcRootField.id === targetResolved.container.id) return null;
        if (!this._canContainerAcceptBlock(targetResolved.container.type, srcRootField.type)) return null;
      }
      if (source.kind === 'column') {
        const srcCheck = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        const srcChild = srcCheck?.list?.[source.fieldIdx];
        if (!srcChild || srcChild.id === targetResolved.container.id) return null;
        if (!this._canContainerAcceptBlock(targetResolved.container.type, srcChild.type)) return null;
      }

      const normTargetCol = targetResolved.isTabs
        ? targetResolved.paneIdx
        : (targetResolved.isColumns ? targetColIdx : null);
      const normSrcCol = source.kind === 'column' ? (source.colIdx ?? null) : null;

      // Reordenado dentro del mismo contenedor/columna
      if (source.kind === 'column' && source.colBlockId === targetColBlockId && normSrcCol === normTargetCol) {
        const list = targetResolved.list;
        if (source.fieldIdx < 0 || source.fieldIdx >= list.length) return null;
        const rawInsert = targetFieldIdx === null || pos === 'end'
          ? list.length
          : (pos === 'before' ? targetFieldIdx : targetFieldIdx + 1);
        const destIdx = rawInsert > source.fieldIdx ? rawInsert - 1 : rawInsert;
        if (destIdx === source.fieldIdx) return list[source.fieldIdx]?.id || null;

        if (typeof this.pushUndoSnapshot === 'function') {
          this.pushUndoSnapshot('Mover bloque');
        }
        const [moved] = list.splice(source.fieldIdx, 1);
        list.splice(destIdx, 0, moved);
        this.scheduleAutoSave();
        setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
        return moved?.id || null;
      }

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot(source.kind === 'catalog' ? 'Añadir bloque en contenedor' : 'Mover bloque');
      }

      const targetListWasEmpty = targetResolved.list.length === 0;
      const sameColBlock = source.kind === 'column' && source.colBlockId === targetColBlockId && targetResolved.isColumns;
      let movingField = null;
      let srcWasColumns = false;

      if (source.kind === 'catalog') {
        movingField = createStudioField(source.blockId, tab.accentColor || '');
      } else if (source.kind === 'root') {
        [movingField] = targetResolved.fields.splice(source.index, 1);
      } else if (source.kind === 'column') {
        const srcResolved = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        if (!srcResolved || source.fieldIdx < 0 || source.fieldIdx >= srcResolved.list.length) {
          return null;
        }
        srcWasColumns = srcResolved.isColumns;
        [movingField] = srcResolved.list.splice(source.fieldIdx, 1);
      }

      if (!movingField) return null;
      movingField.breakAfter = false;

      if (targetResolved.container.type === 'toggle' && targetResolved.container.collapsed) {
        targetResolved.container.collapsed = false;
      }
      if (targetResolved.isTabs && targetResolved.container.tabs?.[targetResolved.paneIdx]) {
        targetResolved.container.activeTabId = targetResolved.container.tabs[targetResolved.paneIdx].id;
      }

      if (targetFieldIdx === null || pos === 'end' || targetFieldIdx < 0 || targetFieldIdx >= targetResolved.list.length) {
        targetResolved.list.push(movingField);
      } else {
        const insertAt = pos === 'before' ? targetFieldIdx : targetFieldIdx + 1;
        targetResolved.list.splice(insertAt, 0, movingField);
      }

      // Al sacar el último bloque de una columna, disolver la columna vacía salvo si se movió a una columna vacía hermana
      if (source.kind === 'column' && srcWasColumns) {
        const shouldCleanup = !(sameColBlock && targetListWasEmpty);
        if (shouldCleanup) {
          this._cleanupEmptyColumnAfterDragOut(targetResolved.fields, source.colBlockId, source.colIdx);
        }
      }

      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      return movingField.id;
    },


    moveStudioColumnBlockToRoot(colBlockId: any, colIdx: any, fieldIdx: any, targetRootIdx: any = null, pos = 'after') {
      const resolved = this._resolveStudioContainerList(colBlockId, colIdx);
      if (!resolved || fieldIdx < 0 || fieldIdx >= resolved.list.length) return null;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Mover bloque');
      }

      const fields = resolved.fields;
      const targetId = targetRootIdx !== null && targetRootIdx >= 0 && targetRootIdx < fields.length
        ? fields[targetRootIdx]?.id
        : null;
      const wasTargetingOwnColumns = resolved.isColumns && targetId === colBlockId;
      const ownColumnsIdxBefore = resolved.idx;

      const [moved] = resolved.list.splice(fieldIdx, 1);
      moved.breakAfter = false;

      // Limpiar la columna de origen si quedó vacía tras arrastrar fuera su último bloque
      if (resolved.isColumns) {
        this._cleanupEmptyColumnAfterDragOut(fields, colBlockId, colIdx);
      }

      let insertIdx = fields.length;
      if (targetId) {
        const resolvedIdx = fields.findIndex((f: any) => f && f.id === targetId);
        if (resolvedIdx !== -1) {
          insertIdx = pos === 'before' ? resolvedIdx : resolvedIdx + 1;
        } else if (wasTargetingOwnColumns) {
          insertIdx = pos === 'before'
            ? Math.min(ownColumnsIdxBefore, fields.length)
            : Math.min(ownColumnsIdxBefore + 1, fields.length);
        }
      }

      fields.splice(insertIdx, 0, moved);
      this._applySmartRowBreak(fields, insertIdx, targetRootIdx === null ? 'bottom' : (pos === 'before' ? 'before' : 'after'));
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 60);
      return moved.id;
    },


    addColumnToColumnsBlock(colBlockId: any) {
      const found = this._findStudioColumnsBlock(colBlockId);
      if (!found || found.colBlock.columns.length >= 3) return false;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir columna');
      }

      found.colBlock.columns.push(createStudioColumnPane(33, []));
      const eq = getEqualColumnWidths(found.colBlock.columns.length);
      found.colBlock.columns.forEach((p: any, i: any) => {
        p.width = eq[i];
      });
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return true;
    },


    removeColumnFromColumnsBlock(colBlockId: any, colIdx: any) {
      const found = this._findStudioColumnsBlock(colBlockId);
      if (!found) return false;
      const cols = found.colBlock.columns;
      if (colIdx < 0 || colIdx >= cols.length) return false;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Quitar columna');
      }

      const [removed] = cols.splice(colIdx, 1);
      const rescued = Array.isArray(removed?.fields) ? removed.fields.filter(Boolean) : [];
      if (rescued.length > 0 && cols.length > 0) {
        const neighborIdx = Math.min(colIdx, cols.length - 1);
        if (!Array.isArray(cols[neighborIdx].fields)) cols[neighborIdx].fields = [];
        cols[neighborIdx].fields.push(...rescued);
      }

      if (cols.length <= 1) {
        const promoted = cols[0] && Array.isArray(cols[0].fields) ? cols[0].fields.filter(Boolean) : [];
        promoted.forEach((f: any) => {
          f.breakAfter = false;
        });
        found.fields.splice(found.idx, 1, ...promoted);
      } else {
        const nextWidths = normalizeColumnWidths(cols.map((c: any) => c.width));
        cols.forEach((c: any, i: any) => {
          c.width = nextWidths[i];
        });
      }

      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      return true;
    },


    setColumnsBlockWidths(colBlockId: any, widths: any, skipUndo = false) {
      const found = this._findStudioColumnsBlock(colBlockId);
      if (!found || !Array.isArray(widths) || widths.length !== found.colBlock.columns.length) return;

      if (!skipUndo && typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Ajustar ancho de columnas');
      }

      const normalized = normalizeColumnWidths(widths);
      found.colBlock.columns.forEach((c: any, i: any) => {
        c.width = normalized[i];
      });
      this.scheduleAutoSave();
    },


    resetColumnsBlockWidths(colBlockId: any) {
      const found = this._findStudioColumnsBlock(colBlockId);
      if (!found) return;
      this.setColumnsBlockWidths(colBlockId, getEqualColumnWidths(found.colBlock.columns.length), false);
    },


    unwrapStudioContainer(containerId: any) {
      const rootFields = this.getStudioFields();
      const found = this._findContainerRecursive(rootFields, containerId);
      if (!found || !isStudioContainerType(found.container?.type)) return;
      const { parentList: fields, idx, container } = found;

      if (typeof this.pushUndoSnapshot === 'function') {
        const msg = container.type === 'columns'
          ? 'Desagrupar columnas'
          : container.type === 'toggle'
            ? 'Desagrupar acordeón'
            : container.type === 'tabs'
              ? 'Desagrupar pestañas'
              : 'Desagrupar tarjeta';
        this.pushUndoSnapshot(msg);
      }

      const flattened = [];
      if (container.type === 'columns' && Array.isArray(container.columns)) {
        for (const pane of container.columns) {
          if (pane && Array.isArray(pane.fields)) {
            for (const child of pane.fields) {
              if (!child) continue;
              child.breakAfter = false;
              flattened.push(child);
            }
          }
        }
      } else if (container.type === 'tabs' && Array.isArray(container.tabs)) {
        for (const pane of container.tabs) {
          if (pane && Array.isArray(pane.fields)) {
            for (const child of pane.fields) {
              if (!child) continue;
              child.breakAfter = false;
              flattened.push(child);
            }
          }
        }
      } else if (Array.isArray(container.fields)) {
        for (const child of container.fields) {
          if (!child) continue;
          child.breakAfter = false;
          flattened.push(child);
        }
      }

      fields.splice(idx, 1, ...flattened);
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
    },


    unwrapColumnsBlock(colBlockId: any) {
      return this.unwrapStudioContainer(colBlockId);
    },


    toggleStudioAccordion(field: any) {
      if (!field || field.type !== 'toggle') return;
      field.collapsed = !field.collapsed;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },


    setStudioCardColor(field: any, color = '') {
      if (!field || field.type !== 'card') return;
      const next = String(color || '');
      if ((field.cardColor || '') === next) return;
      const now = Date.now();
      const isBurst = this._lastCardColorUndoId === field.id && (now - (this._lastCardColorUndoTs || 0)) < 800;
      if (!isBurst && typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar color de tarjeta');
      }
      this._lastCardColorUndoId = field.id;
      this._lastCardColorUndoTs = now;
      field.cardColor = next;
      this.scheduleAutoSave();
    },


    // ── CONTENEDOR DE SUB-PESTAÑAS / FASES INTERNAS (TABS) ──────────
    ensureStudioTabsPanes(field: any) {
      if (!field || field.type !== 'tabs') return [];
      if (!Array.isArray(field.tabs) || field.tabs.length === 0) {
        const first = createStudioTabPane('Base', []);
        const second = createStudioTabPane('Fase 2', []);
        field.tabs = [first, second];
        field.activeTabId = first.id;
      }
      for (let i = 0; i < field.tabs.length; i++) {
        const pane = field.tabs[i];
        if (!pane || typeof pane !== 'object') {
          field.tabs[i] = createStudioTabPane(`Fase ${i + 1}`, []);
        } else {
          if (!pane.id) pane.id = `tpane_${crypto.randomUUID().slice(0, 6)}`;
          if (!Array.isArray(pane.fields)) pane.fields = [];
        }
      }
      if (!field.activeTabId || !field.tabs.some((p: any) => p && p.id === field.activeTabId)) {
        field.activeTabId = field.tabs[0].id;
      }
      return field.tabs;
    },


    getStudioTabsActiveIndex(field: any) {
      const panes = this.ensureStudioTabsPanes(field);
      if (panes.length === 0) return 0;
      const idx = panes.findIndex((p: any) => p && p.id === field.activeTabId);
      return idx >= 0 ? idx : 0;
    },


    getStudioTabsActivePane(field: any) {
      const panes = this.ensureStudioTabsPanes(field);
      if (panes.length === 0) return null;
      return panes[this.getStudioTabsActiveIndex(field)] || panes[0];
    },


    selectStudioTabPane(field: any, paneId: any) {
      const panes = this.ensureStudioTabsPanes(field);
      if (!panes.some((p: any) => p && p.id === paneId)) return;
      if (field.activeTabId === paneId) return;
      field.activeTabId = paneId;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },


    addStudioTabPane(field: any, label = '') {
      const panes = this.ensureStudioTabsPanes(field);
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir sub-pestaña');
      }
      const nextLabel = String(label || '').trim() || `Fase ${panes.length + 1}`;
      const newPane = createStudioTabPane(nextLabel, []);
      panes.push(newPane);
      field.activeTabId = newPane.id;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return newPane.id;
    },


    duplicateStudioTabPane(field: any, paneIdx: any) {
      const panes = this.ensureStudioTabsPanes(field);
      if (paneIdx < 0 || paneIdx >= panes.length) return null;
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Duplicar sub-pestaña');
      }
      const src = panes[paneIdx];
      const clonedFields = Array.isArray(src.fields)
        ? src.fields.filter(Boolean).map((child: any) => this._cloneStudioFieldDeep(child, false, false))
        : [];
      const newPane = createStudioTabPane(`${src.label || 'Fase'} (copia)`, clonedFields);
      panes.splice(paneIdx + 1, 0, newPane);
      field.activeTabId = newPane.id;
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return newPane.id;
    },


    moveStudioTabPane(field: any, paneIdx: any, delta = 0) {
      const panes = this.ensureStudioTabsPanes(field);
      const targetIdx = paneIdx + delta;
      if (paneIdx < 0 || paneIdx >= panes.length || targetIdx < 0 || targetIdx >= panes.length || paneIdx === targetIdx) {
        return false;
      }
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Reordenar sub-pestañas');
      }
      const [moved] = panes.splice(paneIdx, 1);
      panes.splice(targetIdx, 0, moved);
      this.scheduleAutoSave();
      return true;
    },


    removeStudioTabPane(field: any, paneIdx: any) {
      const panes = this.ensureStudioTabsPanes(field);
      if (panes.length <= 1 || paneIdx < 0 || paneIdx >= panes.length) return false;
      if (typeof window !== 'undefined') window._wimsfStudioInputDirty = false;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar sub-pestaña');
      }
      const [removed] = panes.splice(paneIdx, 1);
      if (field.activeTabId === removed?.id) {
        const nextIdx = Math.min(paneIdx, panes.length - 1);
        field.activeTabId = panes[nextIdx]?.id || panes[0]?.id || '';
      }
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast?.('Pestaña eliminada.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 5000,
      });
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return true;
    },


    setStudioTabsStyle(field: any, style = 'underline') {
      if (!field || field.type !== 'tabs') return;
      const next = style === 'pills' ? 'pills' : 'underline';
      if ((field.tabsStyle || 'underline') === next) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar estilo de pestañas');
      }
      field.tabsStyle = next;
      this.scheduleAutoSave();
    },


    setStudioTabsColor(field: any, color = '') {
      if (!field || field.type !== 'tabs') return;
      const next = String(color || '');
      if ((field.tabsColor || '') === next) return;
      const now = Date.now();
      const isBurst = this._lastTabsColorUndoId === field.id && (now - (this._lastTabsColorUndoTs || 0)) < 800;
      if (!isBurst && typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar color de pestañas');
      }
      this._lastTabsColorUndoId = field.id;
      this._lastTabsColorUndoTs = now;
      field.tabsColor = next;
      this.scheduleAutoSave();
    },


    setStudioTabsIcon(field: any, iconId = 'folder-kanban') {
      if (!field || field.type !== 'tabs') return;
      this.pushStudioUndoSnapshot('Cambiar ícono de pestañas');
      field.tabsIcon = String(iconId || 'folder-kanban');
      field.tabsCustomIconUrl = '';
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },


    async uploadStudioTabsIcon(event: any, field: any) {
      const file = event?.target?.files?.[0];
      if (!file || !field || field.type !== 'tabs') return;
      if (!file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast?.('Selecciona una imagen o GIF válido.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      try {
        this.pushStudioUndoSnapshot('Cambiar ícono propio de pestañas');
        if (file.type === 'image/gif') {
          const dataUrl = await new Promise((resolve: any, reject: any) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ''));
            r.onerror = reject;
            r.readAsDataURL(file);
          });
          field.tabsCustomIconUrl = dataUrl;
        } else {
          const { dataUrl } = await (compressImageWithStats as any)(file, 160, 160);
          field.tabsCustomIconUrl = dataUrl;
        }
        this.scheduleAutoSave();
      } catch (e) {
        console.error('[customTabs] Error cargando ícono de pestañas:', e);
        window.Alpine?.store('app')?.toast?.('No se pudo cargar el ícono.', 'error');
      } finally {
        if (event?.target) event.target.value = '';
      }
    },


    clearStudioTabsCustomIcon(field: any) {
      if (!field || field.type !== 'tabs') return;
      this.pushStudioUndoSnapshot('Quitar ícono propio de pestañas');
      field.tabsCustomIconUrl = '';
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },


    getStudioCardIcons() {
      return STUDIO_CARD_ICONS;
    },


    setStudioCardIcon(field: any, iconId = 'box') {
      if (!field || field.type !== 'card') return;
      this.pushStudioUndoSnapshot('Cambiar ícono de tarjeta');
      field.cardIcon = String(iconId || 'box');
      field.cardCustomIconUrl = '';
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },


    async uploadStudioCardIcon(event: any, field: any) {
      const file = event?.target?.files?.[0];
      if (!file || !field || field.type !== 'card') return;
      if (!file.type.startsWith('image/')) {
        window.Alpine?.store('app')?.toast?.('Selecciona una imagen o GIF válido.', 'warning');
        if (event?.target) event.target.value = '';
        return;
      }
      try {
        this.pushStudioUndoSnapshot('Cambiar ícono propio de tarjeta');
        if (file.type === 'image/gif') {
          const dataUrl = await new Promise((resolve: any, reject: any) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ''));
            r.onerror = reject;
            r.readAsDataURL(file);
          });
          field.cardCustomIconUrl = dataUrl;
        } else {
          const { dataUrl } = await (compressImageWithStats as any)(file, 160, 160);
          field.cardCustomIconUrl = dataUrl;
        }
        this.scheduleAutoSave();
      } catch (e) {
        console.error('[customTabs] Error cargando ícono de tarjeta:', e);
        window.Alpine?.store('app')?.toast?.('No se pudo cargar el ícono.', 'error');
      } finally {
        if (event?.target) event.target.value = '';
      }
    },


    clearStudioCardCustomIcon(field: any) {
      if (!field || field.type !== 'card') return;
      this.pushStudioUndoSnapshot('Quitar ícono propio');
      field.cardCustomIconUrl = '';
      if (!field.cardIcon) field.cardIcon = 'box';
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
    },


    setStudioCardStyle(field: any, style = 'framed') {
      if (!field || field.type !== 'card') return;
      this.pushStudioUndoSnapshot('Cambiar estilo de tarjeta');
      field.cardStyle = ['framed', 'transparent', 'section'].includes(style) ? style : 'framed';
      this.scheduleAutoSave();
    },


    setStudioCardBarSide(field: any, side = 'left') {
      if (!field || field.type !== 'card') return;
      this.pushStudioUndoSnapshot('Cambiar barra de acento de tarjeta');
      field.cardBarSide = ['left', 'top', 'none'].includes(side) ? side : 'left';
      this.scheduleAutoSave();
    },


    // ── BARRAS DE ACENTO Y SEPARADORES DE COLOR ──────────────────────
    setStudioBarColor(field: any, color = '') {
      if (!field) return;
      const next = String(color || '');
      if ((field.barColor || '') === next) return;
      const now = Date.now();
      const isBurst = this._lastBarColorUndoId === field.id && (now - (this._lastBarColorUndoTs || 0)) < 800;
      if (!isBurst) {
        this.pushStudioUndoSnapshot('Cambiar color de barra');
      }
      this._lastBarColorUndoId = field.id;
      this._lastBarColorUndoTs = now;
      field.barColor = next;
      this.scheduleAutoSave();
    },


    setStudioBarThickness(field: any, px = 2) {
      if (!field) return;
      this.pushStudioUndoSnapshot('Cambiar grosor de barra');
      field.barThickness = Math.max(1, Math.min(8, Number(px) || 2));
      this.scheduleAutoSave();
    },


    setStudioBarStyle(field: any, style = 'solid') {
      if (!field) return;
      this.pushStudioUndoSnapshot('Cambiar estilo de barra');
      field.barStyle = ['solid', 'gradient', 'dashed'].includes(style) ? style : 'solid';
      this.scheduleAutoSave();
    },


    toggleStudioBarOrientation(field: any) {
      if (!field) return;
      this.pushStudioUndoSnapshot('Cambiar orientación de barra');
      field.barOrientation = (field.barOrientation || 'horizontal') === 'horizontal' ? 'vertical' : 'horizontal';
      this.scheduleAutoSave();
    },


    // ── VÍNCULOS @FICHA COMPOSABLES SOBRE BLOQUES DE TEXTO ───────────
    supportsCharLinksAttachment(field: any) {
      return Boolean(field && ['input', 'textarea', 'callout'].includes(field.type));
    },


    enableFieldCharLinks(field: any, enabled = true) {
      if (!this.supportsCharLinksAttachment(field)) return false;
      this.pushStudioUndoSnapshot(enabled ? 'Activar vínculos @ficha' : 'Desactivar vínculos @ficha');
      field.enableCharLinks = Boolean(enabled);
      if (!Array.isArray(field.links)) field.links = [];
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return true;
    },


    attachCharLinkToField(targetField: any, source: any = null) {
      if (!this.supportsCharLinksAttachment(targetField)) return false;
      this.pushStudioUndoSnapshot('Añadir vínculos @ficha al bloque');
      targetField.enableCharLinks = true;
      if (!Array.isArray(targetField.links)) targetField.links = [];

      // Si se arrastró un bloque char_link existente desde el lienzo, fusionar sus vínculos y quitar el bloque origen
      if (source && source.kind === 'root') {
        const fields = this.getStudioFields();
        const src = fields[source.index];
        if (src && src.type === 'char_link' && src.id !== targetField.id) {
          if (Array.isArray(src.links)) {
            for (const l of src.links) {
              if (l && l.charId && !targetField.links.some((ex: any) => ex.charId === l.charId)) {
                targetField.links.push({ ...l });
              }
            }
          }
          fields.splice(source.index, 1);
        }
      } else if (source && source.kind === 'column') {
        const srcRes = this._resolveStudioContainerList(source.colBlockId, source.colIdx);
        const src = srcRes?.list?.[source.fieldIdx];
        if (src && src.type === 'char_link' && src.id !== targetField.id) {
          if (Array.isArray(src.links)) {
            for (const l of src.links) {
              if (l && l.charId && !targetField.links.some((ex: any) => ex.charId === l.charId)) {
                targetField.links.push({ ...l });
              }
            }
          }
          srcRes.list.splice(source.fieldIdx, 1);
          if (srcRes.isColumns) {
            this._cleanupEmptyColumnAfterDragOut(srcRes.fields, source.colBlockId, source.colIdx);
          }
        }
      }

      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast?.('Vínculos @ficha activados en este bloque.', 'success', 2200);
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return true;
    },


    insertCharMentionInFieldText(field: any, charId: any, replaceTrailingQuery = false) {
      if (!field || !charId) return false;
      const target = this.resolveStudioLinkedChar(charId);
      if (!target) return false;
      const displayName = target.basics?.fullName || target.name || 'Personaje';
      if (!Array.isArray(field.links)) field.links = [];
      if (!field.links.some((l: any) => l && l.charId === charId)) {
        field.links.push({
          id: `clnk_${crypto.randomUUID().slice(0, 6)}`,
          charId,
          fallbackName: displayName,
          note: '',
        });
      }
      if (replaceTrailingQuery) {
        const cur = String(field.value || '');
        if (/(^|\s)@[^\s@]*$/.test(cur)) {
          field.value = cur.replace(/(^|\s)@[^\s@]*$/, `$1@${displayName} `);
        } else {
          field.value = cur ? `${cur} @${displayName}` : `@${displayName}`;
        }
        // Sincronizar también si el foco sigue dentro de un .rich-text-editor (evita que blur borre la mención)
        if (typeof document !== 'undefined' && document.activeElement?.classList?.contains('rich-text-editor')) {
          const activeRich = document.activeElement as any;
          const compTa = activeRich._companionTextarea;
          if (compTa) {
            compTa.value = field.value;
            activeRich.innerHTML = formatRichText(field.value);
            activeRich.classList.toggle('is-empty', !field.value.trim());
            try {
              const r = document.createRange();
              r.selectNodeContents(activeRich);
              r.collapse(false);
              const sel = window.getSelection();
              sel?.removeAllRanges();
              sel?.addRange(r);
            } catch { /* ignorar */ }
          }
        }
      }
      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 40);
      return true;
    },


    toggleStudioCardHeader(field: any) {
      if (!field || field.type !== 'card') return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Alternar cabecera de tarjeta');
      }
      field.showHeader = field.showHeader === false;
      this.scheduleAutoSave();
    },


    toggleStudioCardProgress(field: any) {
      if (!field || field.type !== 'card') return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Alternar contador de progreso');
      }
      field.showProgress = !field.showProgress;
      this.scheduleAutoSave();
    },


    getStudioCardProgress(cardField: any) {
      if (!cardField || !Array.isArray(cardField.fields)) return { filled: 0, total: 0, percent: 0 };
      const isVal = (v: any) => v !== null && v !== undefined && String(v).trim() !== '';
      let total = 0;
      let filled = 0;
      for (const f of flattenStudioFields(cardField.fields)) {
        if (!f || ['divider', 'spacer', 'heading'].includes(f.type) || (f.type === 'accent_bar' && (f.barOrientation || 'horizontal') !== 'vertical')) continue;
        total++;
        if (f.type === 'stat') {
          if (Number(f.current) > 0) filled++;
        } else if (f.type === 'number' || f.type === 'scale' || f.type === 'rating') {
          if (f.value !== '' && f.value !== null && f.value !== undefined && Number(f.value) !== 0) filled++;
        } else if (f.type === 'time_cost') {
          if (isVal(f.td) || isVal(f.cd) || isVal(f.cost)) filled++;
        } else if (f.type === 'checklist' || f.type === 'ranking') {
          if ((f.items || []).some((it: any) => isVal(it?.text))) filled++;
        } else if (f.type === 'collection' || f.type === 'gallery') {
          if ((f.items || []).length > 0) filled++;
        } else if (f.type === 'color_palette') {
          if ((f.swatches || []).length > 0) filled++;
        } else if (f.type === 'char_link') {
          if ((f.links || []).length > 0) filled++;
        } else if (isVal(f.value) || (Array.isArray(f.links) && f.links.length > 0)) {
          filled++;
        }
      }
      const percent = total > 0 ? Math.round((filled / total) * 100) : 0;
      return { filled, total, percent };
    },


    // ── Acciones en Lote (Multi-selección con Shift + Clic) ──────────
    getStudioMoveTargets(excludeIds: string[] = []) {
      const fields = this.getStudioFields();
      if (!Array.isArray(fields)) return [];
      const blocked = new Set(Array.isArray(excludeIds) ? excludeIds : []);
      const targets: Array<{ id: string; colIdx: number | null; label: string; kind: string }> = [];

      const collect = (list: any[], prefix = '') => {
        if (!Array.isArray(list)) return;
        for (const f of list) {
          if (!f || !f.id || blocked.has(f.id)) continue;
          if (f.type === 'card') {
            const name = String(f.label || 'Tarjeta de grupo').trim();
            targets.push({ id: f.id, colIdx: null, label: prefix ? `${prefix} › ${name}` : name, kind: 'card' });
            if (Array.isArray(f.fields)) collect(f.fields, name);
          } else if (f.type === 'toggle') {
            const name = String(f.label || 'Desplegable').trim();
            targets.push({ id: f.id, colIdx: null, label: prefix ? `${prefix} › ${name}` : name, kind: 'toggle' });
            if (Array.isArray(f.fields)) collect(f.fields, name);
          } else if (f.type === 'tabs' && Array.isArray(f.tabs)) {
            const groupName = String(f.label || 'Fases').trim();
            f.tabs.forEach((pane: any, pIdx: number) => {
              const pName = String(pane?.label || `Fase ${pIdx + 1}`).trim();
              targets.push({ id: f.id, colIdx: pIdx, label: `${groupName} · ${pName}`, kind: 'tabs' });
            });
          } else if (f.type === 'columns' && Array.isArray(f.columns)) {
            const colLabel = prefix ? `${prefix} · Columna` : 'Columna';
            f.columns.forEach((_: any, cIdx: number) => {
              targets.push({ id: f.id, colIdx: cIdx, label: `${colLabel} ${cIdx + 1}`, kind: 'columns' });
            });
          }
        }
      };

      collect(fields);
      return targets;
    },

    _extractStudioFieldsByIds(fieldIds: string[], skipContainerId: string | null = null) {
      const rootFields = this.getStudioFields();
      if (!Array.isArray(rootFields) || !Array.isArray(fieldIds) || fieldIds.length === 0) return [];
      const wanted = new Set(fieldIds.filter(Boolean));
      const extracted: any[] = [];

      const walk = (list: any[]) => {
        if (!Array.isArray(list)) return;
        for (let i = 0; i < list.length; ) {
          const item = list[i];
          if (!item) {
            i++;
            continue;
          }
          if (wanted.has(item.id) && item.id !== skipContainerId) {
            const [removed] = list.splice(i, 1);
            if (removed) {
              removed.breakAfter = false;
              extracted.push(removed);
            }
            continue;
          }
          if (item.type === 'columns' && Array.isArray(item.columns)) {
            for (const col of item.columns) {
              if (Array.isArray(col?.fields)) walk(col.fields);
            }
          } else if ((item.type === 'card' || item.type === 'toggle') && Array.isArray(item.fields)) {
            walk(item.fields);
          } else if (item.type === 'tabs' && Array.isArray(item.tabs)) {
            for (const pane of item.tabs) {
              if (Array.isArray(pane?.fields)) walk(pane.fields);
            }
          }
          i++;
        }
      };

      walk(rootFields);
      return extracted;
    },

    moveStudioFieldsBulkToContainer(fieldIds: string[], targetContainerId: string, targetColIdx: number | null = null) {
      if (!Array.isArray(fieldIds) || fieldIds.length === 0 || !targetContainerId) return 0;
      const resolved = this._resolveStudioContainerList(targetContainerId, targetColIdx);
      if (!resolved) return 0;

      const rootFields = this.getStudioFields();
      const canAccept = (f: any) =>
        Boolean(f && f.id !== resolved.container.id && this._canContainerAcceptBlock(resolved.container.type, f.type));

      const eligibleIds: string[] = [];
      const scanEligible = (list: any[]) => {
        if (!Array.isArray(list)) return;
        for (const f of list) {
          if (!f) continue;
          if (fieldIds.includes(f.id) && canAccept(f)) {
            eligibleIds.push(f.id);
            continue;
          }
          if (f.type === 'columns' && Array.isArray(f.columns)) {
            f.columns.forEach((c: any) => scanEligible(c?.fields));
          } else if ((f.type === 'card' || f.type === 'toggle') && Array.isArray(f.fields)) {
            scanEligible(f.fields);
          } else if (f.type === 'tabs' && Array.isArray(f.tabs)) {
            f.tabs.forEach((p: any) => scanEligible(p?.fields));
          }
        }
      };
      scanEligible(rootFields);

      if (eligibleIds.length === 0) {
        window.Alpine?.store('app')?.toast?.('Ninguno de los bloques seleccionados es compatible con ese contenedor.', 'warning');
        return 0;
      }

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Mover bloques en grupo');
      }

      const extracted = this._extractStudioFieldsByIds(eligibleIds, resolved.container.id);
      if (extracted.length === 0) return 0;

      if (resolved.container.type === 'toggle' && resolved.container.collapsed) {
        resolved.container.collapsed = false;
      }
      if (resolved.isTabs && resolved.container.tabs?.[resolved.paneIdx]) {
        resolved.container.activeTabId = resolved.container.tabs[resolved.paneIdx].id;
      }

      for (const item of extracted) {
        resolved.list.push(item);
      }

      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      window.Alpine?.store('app')?.toast?.(
        `${extracted.length} ${extracted.length === 1 ? 'bloque movido' : 'bloques movidos'} al contenedor.`,
        'success'
      );
      return extracted.length;
    },

    wrapStudioFieldsInNewCard(fieldIds: string[], cardTitle = '') {
      const tab = this.getStudioTab();
      const rootFields = this.getStudioFields();
      if (!tab || !Array.isArray(rootFields) || !Array.isArray(fieldIds) || fieldIds.length === 0) return null;

      const eligibleIds: string[] = [];
      let firstRootIdx = -1;
      const scan = (list: any[], isRoot = false) => {
        if (!Array.isArray(list)) return;
        list.forEach((f: any, idx: number) => {
          if (!f) return;
          if (fieldIds.includes(f.id) && this._canContainerAcceptBlock('card', f.type)) {
            eligibleIds.push(f.id);
            if (isRoot && firstRootIdx === -1) firstRootIdx = idx;
            return;
          }
          if (f.type === 'columns' && Array.isArray(f.columns)) {
            f.columns.forEach((c: any) => scan(c?.fields, false));
          } else if ((f.type === 'card' || f.type === 'toggle') && Array.isArray(f.fields)) {
            scan(f.fields, false);
          } else if (f.type === 'tabs' && Array.isArray(f.tabs)) {
            f.tabs.forEach((p: any) => scan(p?.fields, false));
          }
        });
      };
      scan(rootFields, true);

      if (eligibleIds.length === 0) {
        window.Alpine?.store('app')?.toast?.('Los bloques seleccionados no se pueden agrupar dentro de una tarjeta.', 'warning');
        return null;
      }

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Agrupar bloques en tarjeta');
      }

      const extracted = this._extractStudioFieldsByIds(eligibleIds);
      if (extracted.length === 0) return null;

      const newCard = createStudioField('card', tab.accentColor || '');
      if (cardTitle && cardTitle.trim()) newCard.label = cardTitle.trim();
      newCard.fields = extracted;

      const insertAt = firstRootIdx >= 0 ? Math.min(firstRootIdx, rootFields.length) : rootFields.length;
      rootFields.splice(insertAt, 0, newCard);

      this.scheduleAutoSave();
      setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      window.Alpine?.store('app')?.toast?.(
        `${extracted.length} ${extracted.length === 1 ? 'bloque agrupado' : 'bloques agrupados'} en una nueva Tarjeta de Grupo.`,
        'success'
      );
      return newCard.id;
    },

    duplicateStudioFieldsBulk(fieldIds: string[]) {
      const rootFields = this.getStudioFields();
      if (!Array.isArray(rootFields) || !Array.isArray(fieldIds) || fieldIds.length === 0) return [];
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Duplicar bloques en grupo');
      }

      const wanted = new Set(fieldIds);
      const newIds: string[] = [];

      const cloneWithFreshIds = (node: any): any => {
        const copy = JSON.parse(JSON.stringify(node));
        const refresh = (n: any) => {
          if (!n || typeof n !== 'object') return;
          if (n.id) n.id = `f_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
          if (Array.isArray(n.fields)) n.fields.forEach(refresh);
          if (Array.isArray(n.columns)) n.columns.forEach((c: any) => { if (Array.isArray(c?.fields)) c.fields.forEach(refresh); });
          if (Array.isArray(n.tabs)) n.tabs.forEach((p: any) => { if (Array.isArray(p?.fields)) p.fields.forEach(refresh); });
        };
        refresh(copy);
        return copy;
      };

      const walk = (list: any[]) => {
        if (!Array.isArray(list)) return;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (!item) continue;
          if (wanted.has(item.id)) {
            const dup = cloneWithFreshIds(item);
            list.splice(i + 1, 0, dup);
            if (dup.id) newIds.push(dup.id);
            i++;
            continue;
          }
          if (item.type === 'columns' && Array.isArray(item.columns)) {
            item.columns.forEach((c: any) => walk(c?.fields));
          } else if ((item.type === 'card' || item.type === 'toggle') && Array.isArray(item.fields)) {
            walk(item.fields);
          } else if (item.type === 'tabs' && Array.isArray(item.tabs)) {
            item.tabs.forEach((p: any) => walk(p?.fields));
          }
        }
      };

      walk(rootFields);
      if (newIds.length > 0) {
        this.scheduleAutoSave();
        setTimeout(() => { if (typeof window !== 'undefined') window.lucide?.createIcons?.(); }, 50);
      }
      return newIds;
    },

    removeStudioFieldsBulk(fieldIds: string[]) {
      if (!Array.isArray(fieldIds) || fieldIds.length === 0) return 0;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar bloques seleccionados');
      }
      const removed = this._extractStudioFieldsByIds(fieldIds);
      if (removed.length > 0) {
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast?.(
          `${removed.length} ${removed.length === 1 ? 'bloque eliminado' : 'bloques eliminados'}.`,
          'info'
        );
      }
      return removed.length;
    },

    // Agrupa los bloques raíz de Ficha B para que cada Tarjeta de grupo (card)
    // se renderice como una .form-card independiente con separación real de fondo (igual a las secciones del sistema).
    getSheetRenderGroups(block: any) {
      const list = Array.isArray(block?.fields) ? block.fields.filter(Boolean) : [];
      if (list.length === 0) return [];
      const groups: any[] = [];
      let looseBuf: any[] = [];
      let cardsBuf: any[] = [];

      const flushLoose = () => {
        if (looseBuf.length > 0) {
          groups.push({ id: `grp_loose_${looseBuf[0].id || groups.length}`, kind: 'loose', fields: looseBuf });
          looseBuf = [];
        }
      };
      const flushCards = () => {
        if (cardsBuf.length > 0) {
          groups.push({ id: `grp_cards_${cardsBuf[0].id || groups.length}`, kind: 'cards', fields: cardsBuf });
          cardsBuf = [];
        }
      };

      for (const f of list) {
        if (f.type === 'card' || f.type === 'tabs') {
          flushLoose();
          cardsBuf.push(f);
        } else if (
          f.type === 'columns' &&
          Array.isArray(f.columns) &&
          f.columns.some((col: any) => Array.isArray(col?.fields) && col.fields.some((cf: any) => cf?.type === 'card'))
        ) {
          flushLoose();
          flushCards();
          groups.push({ id: `grp_colcards_${f.id || groups.length}`, kind: 'columns_cards', field: f });
        } else {
          flushCards();
          looseBuf.push(f);
        }
      }
      flushLoose();
      flushCards();
      return groups;
    },


    // ── COLORES SEMÁNTICOS POR OPCIÓN EN ETIQUETAS (badge_select) ────
    getFieldTagColor(field: any, option: any) {
      if (!field || !option || !field.optionColors || typeof field.optionColors !== 'object') return '';
      return String(field.optionColors[option] || '');
    },


    cycleFieldTagColor(field: any, option: any) {
      if (!field || !option) return;
      const palette = ['', '#10b981', '#38bdf8', '#f59e0b', '#f97316', '#f43f5e', '#a855f7'];
      if (!field.optionColors || typeof field.optionColors !== 'object') field.optionColors = {};
      const cur = String(field.optionColors[option] || '');
      const idx = palette.indexOf(cur);
      const next = palette[(idx + 1) % palette.length];
      if (next) field.optionColors[option] = next;
      else delete field.optionColors[option];
      this.scheduleAutoSave();
    },


    // ── ESCALA DISCRETA (1-5) VS EJE CONTINUO (0-100%) ───────────────
    toggleScaleMode(field: any) {
      if (!field || field.type !== 'scale') return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Cambiar modo de escala');
      }
      if ((field.mode || 'discrete') === 'continuous') {
        field.mode = 'discrete';
        field.min = 1;
        field.max = 5;
        field.value = Math.max(1, Math.min(5, Math.round((Number(field.value) || 50) / 25) + 1));
      } else {
        field.mode = 'continuous';
        field.min = 0;
        field.max = 100;
        const cur = Number(field.value) || 3;
        field.value = cur <= 5 ? Math.round(((cur - 1) / 4) * 100) : Math.max(0, Math.min(100, cur));
      }
      this.scheduleAutoSave();
    },
  };
}
