import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createCustomTabMethods } from '@features/characters/customTabs.js';
import { ensureCharacterDefaults, createEmptyCharacter } from '@features/characters/schema.js';
import { registerCharactersStore } from '@features/characters/characters.store.js';
import { renderModalCreateCustomTab } from '@ui/modals/modalCreateCustomTab';
import { renderCustomSectionStudio } from '@ui/views/customStudio';
import { renderSidebar } from '@ui/layout/sidebar';
import { renderTabCustom } from '@ui/tabs/tabCustom';
import { renderClassicSheet } from '@ui/views/sheetClassic';
import {
  filterStudioBlocks,
  CORE_STUDIO_BLOCKS,
  FIELD_STUDIO_BLOCKS,
  LAYOUT_STUDIO_BLOCKS,
  MEDIA_STUDIO_BLOCKS,
  RPG_STUDIO_BLOCKS,
  STUDIO_WIDTH_OPTIONS,
  STUDIO_IMAGE_ASPECTS,
  createStudioField,
  sanitizeExternalUrl,
  parseVideoEmbedUrl,
  parseAudioEmbedInfo,
  parseLinkPreview,
  ratioToStudioWidth,
  getStudioImageAspectClass,
} from '@features/characters/customStudioCatalog';

vi.mock('@core/db/dexie.ts', () => ({
  db: {
    characters: { toArray: vi.fn(async () => []), put: vi.fn(async () => {}), delete: vi.fn(async () => {}) },
    folders: { toArray: vi.fn(async () => []) },
    meta: { get: vi.fn(async () => undefined), put: vi.fn(async () => {}) },
  },
  runMigrationIfNecessary: vi.fn(async () => {}),
}));

describe('Custom Tabs (Ficha B Nueva Sección) audit & redesign', () => {
  beforeEach(() => {
    (window as any).Alpine = {
      store: (name: string) => {
        if (name === 'app') {
          return {
            activeTabs: ['basics'],
            tabsVersion: 0,
            currentTab: 'basics',
            setTab(id: string) {
              this.currentTab = id;
            },
            toast: vi.fn(),
            openCropper: vi.fn(),
          };
        }
        return null;
      },
    };
  });

  it('preserves empty accentColor (Tema Global), builds cards/attributes templates, and persists customIconUrl', () => {
    const methods = createCustomTabMethods();
    const char: any = createEmptyCharacter();
    const ctx: any = {
      ...methods,
      active: char,
      scheduleAutoSave: vi.fn(),
    };

    // 1. Tema global (accentColor === '') + cards template + customIconUrl
    ctx.openCreateCustomTabModal();
    expect(ctx.customTabForm.accentColor).toBe('');
    ctx.customTabForm.label = 'Grimorio';
    ctx.customTabForm.template = 'cards';
    ctx.customTabForm.customIconUrl = 'data:image/png;base64,ICONDATA';
    ctx.saveCustomTabModal();

    expect(char.customTabs).toHaveLength(1);
    const createdCards = char.customTabs[0];
    expect(createdCards.label).toBe('Grimorio');
    expect(createdCards.accentColor).toBe('');
    expect(createdCards.customIconUrl).toBe('data:image/png;base64,ICONDATA');
    expect(createdCards.blocks).toHaveLength(1);
    expect(createdCards.blocks[0].fields.length).toBeGreaterThanOrEqual(3);

    // 2. Attributes template actually builds 3 stat fields
    ctx.openCreateCustomTabModal();
    ctx.customTabForm.label = 'Recursos';
    ctx.customTabForm.template = 'attributes';
    ctx.saveCustomTabModal();

    expect(char.customTabs).toHaveLength(2);
    const createdStats = char.customTabs[1];
    expect(createdStats.blocks).toHaveLength(1);
    expect(createdStats.blocks[0].fields.every((f: any) => f.type === 'stat')).toBe(true);

    // 3. ensureCharacterDefaults preserves customIconUrl & empty accentColor
    const normalized = ensureCharacterDefaults(char);
    expect(normalized.customTabs[0].customIconUrl).toBe('data:image/png;base64,ICONDATA');
    expect(normalized.customTabs[0].accentColor).toBe('');
  });

  it('computes accurate getTabCompletion for modern modular fields[] custom blocks', () => {
    const stores: Record<string, any> = {};
    const AlpineMock: any = {
      store(name: string, obj?: any) {
        if (obj) stores[name] = obj;
        return stores[name];
      },
    };
    registerCharactersStore(AlpineMock);

    const char: any = createEmptyCharacter();
    char.customTabs = [
      {
        id: 'custom_test_1',
        label: 'Magia',
        icon: 'sparkles',
        description: '',
        accentColor: '',
        blocks: [
          {
            id: 'blk_1',
            title: 'Hechizos',
            fields: [
              { id: 'f1', type: 'input', value: 'Bola de Fuego' },
              { id: 'f2', type: 'textarea', value: '' },
              { id: 'f3', type: 'stat', current: 5, max: 10 },
              { id: 'f4', type: 'divider', value: '' },
              { id: 'f5', type: 'spacer', value: '' },
            ],
          },
        ],
      },
    ];
    stores.characters.list = [char];
    stores.characters.activeId = char.id;

    const comp = stores.characters.getTabCompletion('custom_test_1', char);
    expect(comp.total).toBe(3); // excludes divider & spacer
    expect(comp.filled).toBe(2); // input + stat (>0)
    expect(comp.percent).toBe(67);
  });

  it('uses system teleported CyberColorPicker, favicon easter egg icon upload, and removes scary beta boxes', () => {
    const modalHtml = renderModalCreateCustomTab();
    expect(modalHtml).toContain('openAtAnchor($el');
    expect(modalHtml).toContain('x-teleport="body"');
    expect(modalHtml).toContain('cyber-color-popover');
    expect(modalHtml).toContain('$store.settings.faviconEasterEggUnlocked');
    expect(modalHtml).toContain('uploadCustomTabIcon($event)');
    expect(modalHtml).toContain('reCropCustomTabIcon()');
    expect(modalHtml).not.toContain('Muy propensa a fallar');
    expect(modalHtml).not.toContain('AVISO: MECÁNICA EN FASE BETA');

    const sidebarHtml = renderSidebar();
    expect(sidebarHtml).toContain('tab.customIconUrl');
    expect(sidebarHtml).not.toContain('Muy propensa a fallar');

    const tabCustomHtml = renderTabCustom();
    expect(tabCustomHtml).toContain('currentTabObj.customIconUrl');
    expect(tabCustomHtml).toContain('openSectionStudio(currentTabObj.id)');
    expect(tabCustomHtml).not.toContain('category-header-icon-box');
    expect(tabCustomHtml).toContain("!(field.label || '').trim()");
    expect(tabCustomHtml).toContain('formatStudioRichText(');
    expect(tabCustomHtml).toContain('studio-bento-grid');
    expect(tabCustomHtml).toContain('studio-bento-item');
    expect(tabCustomHtml).toContain('md:col-start-1');
    expect(tabCustomHtml).toContain('getStudioLinkPreview(field)');
    expect(tabCustomHtml).toContain('getStudioImageAspectClass(field.aspectRatio)');
    expect(tabCustomHtml).toContain('data-sheet-edit-url="link"');
    expect(tabCustomHtml).toContain('data-sheet-edit-url="audio"');
    expect(tabCustomHtml).toContain('data-sheet-edit-url="video"');
    expect(tabCustomHtml).toContain("field?.type === 'matrix'");
    expect(tabCustomHtml).toContain("field?.type === 'ranking'");
    expect(tabCustomHtml).toContain("field?.type === 'scale'");
    expect(tabCustomHtml).toContain("field?.type === 'rating'");
    expect(tabCustomHtml).toContain("field?.type === 'video'");
    expect(tabCustomHtml).toContain("field?.type === 'audio'");

    const classicSheetHtml = renderClassicSheet();
    expect(classicSheetHtml).toContain('tab.customIconUrl');

    const studioHtml = renderCustomSectionStudio();
    expect(studioHtml).toContain('id="custom-section-studio"');
    expect(studioHtml).toContain('id="studio-block-sidebar"');
    expect(studioHtml).toContain('studio-bento-grid');
    expect(studioHtml).toContain('data-resize-handle="right"');
    expect(studioHtml).toContain('data-resize-badge="live"');
    expect(studioHtml).toContain('data-drop-indicator="full-row"');
    expect(studioHtml).toContain('data-studio-undo="true"');
    expect(studioHtml).toContain('data-studio-redo="true"');
    expect(studioHtml).toContain('data-studio-free-write="true"');
    expect(studioHtml).toContain('Fila propia');
    expect(studioHtml).toContain('md:col-start-1');
    expect(studioHtml).toContain('data-media-lock-toggle="link"');
    expect(studioHtml).toContain('data-media-lock-toggle="audio"');
    expect(studioHtml).toContain('data-media-lock-toggle="video"');
    expect(studioHtml).toContain('getStudioWidthOptions()');
    expect(studioHtml).toContain('getStudioImageAspects()');
    expect(studioHtml).toContain('Campos y Datos');
    expect(studioHtml).toContain('Estructura y Texto');
    expect(studioHtml).toContain('Multimedia y Enlaces');
    expect(studioHtml).toContain('RPG / Avanzados');
    expect(studioHtml).toContain('draggingCatalogBlockId');
    expect(studioHtml).toContain('data-drop-indicator="before"');
    expect(studioHtml).toContain('data-drop-indicator="after"');
    expect(studioHtml).toContain('x-ref="freeWriteInput"');
    expect(studioHtml).toContain('class="no-rich w-full');
    expect(studioHtml).toContain('class="no-multiline');
    expect(studioHtml).toContain('@dragend.window="resetDragState()"');
    expect(studioHtml).toContain('@drop.window="resetDragState()"');
    expect(studioHtml).not.toContain('x-ref="bottomSlashBar"');
    expect(studioHtml).not.toContain('ring-2 ring-[var(--wiki-accent');
    expect(studioHtml).toContain('toggleFieldMultiSelect(field)');
    expect(studioHtml).toContain('addChecklistItem(field');
  });

  it('powers Tally-style continuous Studio, left sidebar catalog, slash filtering, and expanded OC blocks', () => {
    // 1. Catalog groups cover all relevant Tally blocks & omit form-only ones (payment, signature, phone, email)
    expect(FIELD_STUDIO_BLOCKS.length).toBe(12);
    expect(LAYOUT_STUDIO_BLOCKS.length).toBe(6);
    expect(MEDIA_STUDIO_BLOCKS.length).toBe(4);
    expect(CORE_STUDIO_BLOCKS.length).toBe(22);
    expect(RPG_STUDIO_BLOCKS.map((b) => b.type)).toEqual(['time_cost', 'rarity']);

    const allIds = [...CORE_STUDIO_BLOCKS, ...RPG_STUDIO_BLOCKS].map((b) => b.id);
    expect(allIds).not.toContain('payment');
    expect(allIds).not.toContain('signature');
    expect(allIds).not.toContain('phone');
    expect(allIds).not.toContain('email');

    expect(filterStudioBlocks('', false).map((b) => b.type)).not.toContain('rarity');
    expect(filterStudioBlocks('/rar', false).map((b) => b.type)).toContain('rarity');
    expect(filterStudioBlocks('/eti', false).map((b) => b.type)).toContain('badge_select');
    expect(filterStudioBlocks('/lis', false).map((b) => b.type)).toContain('checklist');
    expect(filterStudioBlocks('/matr', false).map((b) => b.type)).toContain('matrix');
    expect(filterStudioBlocks('/rank', false).map((b) => b.type)).toContain('ranking');

    // Heading levels 1/2/3
    const h2 = createStudioField('heading2', '#C8AA6E');
    const h3 = createStudioField('heading3', '#C8AA6E');
    expect(h2.type).toBe('heading');
    expect(h2.level).toBe(2);
    expect(h3.type).toBe('heading');
    expect(h3.level).toBe(3);

    // Safe URL & embeds
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeExternalUrl('https://example.com/lore')).toBe('https://example.com/lore');
    expect(parseVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(parseVideoEmbedUrl('https://vimeo.com/123456789')).toBe('https://player.vimeo.com/video/123456789');
    expect(parseAudioEmbedInfo('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT')).toEqual({
      kind: 'spotify',
      src: 'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?theme=0',
    });
    expect(parseAudioEmbedInfo('https://cdn.example.com/theme.mp3')).toEqual({
      kind: 'direct',
      src: 'https://cdn.example.com/theme.mp3',
    });

    // 2. Continuous Studio consolidates multi-block legacy tabs without losing data
    const methods = createCustomTabMethods();
    const char: any = createEmptyCharacter();
    char.customTabs = [
      {
        id: 'custom_legacy',
        label: 'Grimorio',
        icon: 'book-open',
        description: '',
        accentColor: '',
        blocks: [
          { id: 'b1', title: 'Hechizos Base', fields: [{ id: 'f1', type: 'input', label: 'Fuego', value: 'Nivel 3' }] },
          { id: 'b2', title: 'Notas', fields: [{ id: 'f2', type: 'textarea', label: 'Lore', value: 'Antiguo' }] },
        ],
      },
    ];
    const ctx: any = {
      ...methods,
      active: char,
      scheduleAutoSave: vi.fn(),
    };

    ctx.openSectionStudio('custom_legacy');
    expect(ctx.studioOpen).toBe(true);
    expect(char.customTabs[0].blocks).toHaveLength(1);
    const fields = ctx.getStudioFields();
    expect(fields.map((f: any) => f.type)).toEqual(['heading', 'input', 'heading', 'textarea']);
    expect(fields[0].label).toBe('Hechizos Base');
    expect(fields[1].value).toBe('Nivel 3');

    // 3. Insert, duplicate, reorder, and width toggle
    const tagId = ctx.insertStudioField('badge_select', 0);
    expect(ctx.getStudioFields()[1].id).toBe(tagId);
    const tagField = ctx.getStudioFields()[1];
    ctx.addFieldTagOption(tagField, 'Arcano');
    expect(ctx.getFieldTagOptions(tagField)).toContain('Arcano');
    ctx.toggleFieldMultiSelect(tagField);
    expect(tagField.multiSelect).toBe(true);
    ctx.toggleFieldTagSelection(tagField, 'Arcano');
    expect(ctx.isFieldTagSelected(tagField, 'Arcano')).toBe(true);

    // 4. Checklist block summary sync
    const chkId = ctx.insertStudioField('checklist');
    const chkField = ctx.getStudioFields().find((f: any) => f.id === chkId);
    const itemId = ctx.addChecklistItem(chkField, 'Grimorio sellado');
    ctx.toggleChecklistItem(chkField, itemId);
    expect(chkField.value).toContain('[x] Grimorio sellado');

    // 5. Ranking, Matrix, Number & Scale interactive helpers
    const rankId = ctx.insertStudioField('ranking');
    const rankField = ctx.getStudioFields().find((f: any) => f.id === rankId);
    ctx.addRankingItem(rankField, 'Honor');
    const lastIdx = rankField.items.length - 1;
    ctx.moveRankingItem(rankField, lastIdx, -1);
    expect(rankField.value).toContain('Honor');

    const matrixId = ctx.insertStudioField('matrix');
    const matrixField = ctx.getStudioFields().find((f: any) => f.id === matrixId);
    const prevRows = matrixField.rows.length;
    const prevCols = matrixField.columns.length;
    ctx.addMatrixRow(matrixField);
    ctx.addMatrixCol(matrixField);
    expect(matrixField.rows.length).toBe(prevRows + 1);
    expect(matrixField.columns.length).toBe(prevCols + 1);
    matrixField.rows[0].cells[0] = 'Fuego';
    ctx.syncMatrixSummary(matrixField);
    expect(matrixField.value).toContain('Fuego');

    const numId = ctx.insertStudioField('number');
    const numField = ctx.getStudioFields().find((f: any) => f.id === numId);
    ctx.stepNumberField(numField, 10);
    expect(numField.value).toBe(10);

    const scaleId = ctx.insertStudioField('scale');
    const scaleField = ctx.getStudioFields().find((f: any) => f.id === scaleId);
    expect(ctx.getScaleSteps(scaleField)).toEqual([1, 2, 3, 4, 5]);

    // 6. Free-writing canvas helper, before-first insert (-1), and exact before/after relative drop
    const freeId = ctx.insertStudioFreeText('Texto escrito libremente en el lienzo');
    const freeField = ctx.getStudioFields().find((f: any) => f.id === freeId);
    expect(freeField.type).toBe('text_block');
    expect(freeField.value).toBe('Texto escrito libremente en el lienzo');

    const topDividerId = ctx.insertStudioField('divider', -1);
    expect(ctx.getStudioFields()[0].id).toBe(topDividerId);

    // Move topDivider (idx 0) right BEFORE idx 2 -> lands at idx 1
    ctx.moveStudioFieldRelative(0, 2, 'before');
    expect(ctx.getStudioFields()[1].id).toBe(topDividerId);

    // Move topDivider (idx 1) right AFTER idx 3 -> lands at idx 3
    ctx.moveStudioFieldRelative(1, 3, 'after');
    expect(ctx.getStudioFields()[3].id).toBe(topDividerId);

    // Replace text_block in-place when invoking slash command inside it
    const freeIdx = ctx.getStudioFields().findIndex((f: any) => f.id === freeId);
    const replacedId = ctx.replaceStudioField(freeIdx, 'heading2');
    expect(ctx.getStudioFields()[freeIdx].id).toBe(replacedId);
    expect(ctx.getStudioFields()[freeIdx].type).toBe('heading');
    expect(ctx.getStudioFields()[freeIdx].level).toBe(2);

    // Rich-text rendering helper converts formatted markup safely without leaking raw markdown
    const formattedHeading = ctx.formatStudioRichText('__<span style="color: #8c2222;">*Subtítulo*</span>__');
    expect(formattedHeading).toContain('<u>');
    expect(formattedHeading).toContain('<em>Subtítulo</em>');
    expect(formattedHeading).toContain('#8c2222');

    // 7. Width presets, edge drag-resize ratio snapping, image aspect ratios, and rich link previews
    expect(STUDIO_WIDTH_OPTIONS.map((w) => w.id)).toEqual([
      'quarter',
      'third',
      'half',
      'two-thirds',
      'three-quarters',
      'full',
    ]);
    expect(ratioToStudioWidth(0.24)).toBe('quarter');
    expect(ratioToStudioWidth(0.35)).toBe('third');
    expect(ratioToStudioWidth(0.51)).toBe('half');
    expect(ratioToStudioWidth(0.68)).toBe('two-thirds');
    expect(ratioToStudioWidth(0.77)).toBe('three-quarters');
    expect(ratioToStudioWidth(0.95)).toBe('full');

    expect(STUDIO_IMAGE_ASPECTS.map((a) => a.id)).toEqual(['16/9', '4/3', '1/1', '3/4']);
    expect(getStudioImageAspectClass('1/1')).toBe('aspect-square');
    expect(getStudioImageAspectClass('3/4')).toBe('aspect-[3/4]');

    const spTrack = parseLinkPreview('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT');
    expect(spTrack.kind).toBe('spotify');
    expect(spTrack.compactSpotify).toBe(true);
    expect(spTrack.embedSrc).toContain('/embed/track/4cOdK2wGLETKBW3PvgPWqT');

    const ytMusic = parseLinkPreview('https://music.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(ytMusic.kind).toBe('youtube');
    expect(ytMusic.provider).toBe('YouTube Music');
    expect(ytMusic.thumbnail).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');

    const sc = parseLinkPreview('https://soundcloud.com/artist/track-name');
    expect(sc.kind).toBe('soundcloud');
    expect(sc.embedSrc).toContain('w.soundcloud.com/player');

    const bookmark = parseLinkPreview('https://toyhou.se/12345.character', {
      url: 'https://toyhou.se/12345.character',
      title: 'Ficha en Toyhouse',
      author: 'Tizinox',
    });
    expect(bookmark.kind).toBe('bookmark');
    expect(bookmark.provider).toBe('Toyhouse');
    expect(bookmark.title).toBe('Ficha en Toyhouse');
    expect(bookmark.favicon).toContain('toyhou.se');

    // 8. Smart balanced-row preservation (moving 33% block above two 50% blocks keeps both 50% intact) & Studio undo
    const pushUndoSpy = vi.fn();
    ctx.pushUndoSnapshot = pushUndoSpy;
    char.customTabs[0].blocks[0].fields = [
      { id: 'small_1', type: 'input', width: 'third', label: 'Pequeño', value: '' },
      { id: 'callout_1', type: 'callout', width: 'full', label: 'Aviso', value: 'Lorem' },
      { id: 'vid_1', type: 'link', width: 'half', label: 'Video 1', value: '' },
      { id: 'vid_2', type: 'link', width: 'half', label: 'Video 2', value: '' },
    ];
    expect(ctx.isStudioCatalogBlockFullWidth('divider')).toBe(true);
    expect(ctx.isStudioCatalogBlockFullWidth('input')).toBe(false);

    // Move small_1 (idx 0) right before vid_1 (idx 2) -> lands at idx 1 after callout_1
    ctx.moveStudioFieldRelative(0, 2, 'before');
    const ordered = ctx.getStudioFields();
    expect(ordered.map((f: any) => f.id)).toEqual(['callout_1', 'small_1', 'vid_1', 'vid_2']);
    expect(ordered[1].breakAfter).toBe(true); // Keeps vid_1 + vid_2 side-by-side underneath!
    expect(pushUndoSpy).toHaveBeenCalledWith('Mover bloque');

    // Manual toggle & resize push undo snapshots
    ctx.toggleStudioFieldBreakAfter(1);
    expect(ordered[1].breakAfter).toBe(false);
    expect(pushUndoSpy).toHaveBeenCalledWith('Cambiar salto de fila');
    ctx.setStudioFieldWidth(1, 'half');
    expect(pushUndoSpy).toHaveBeenCalledWith('Cambiar proporción del bloque');
  });

  it('powers Power-Scaling-style Studio dropdowns with descriptions, search filtering, reordering, custom note & legacy compatibility', () => {
    const methods = createCustomTabMethods();
    const char: any = createEmptyCharacter();
    const pushUndoSpy = vi.fn();
    const ctx: any = {
      ...methods,
      active: char,
      scheduleAutoSave: vi.fn(),
      pushUndoSnapshot: pushUndoSpy,
    };

    // 1. Newly created dropdown has rich { id, label, description } options and optional custom note
    const dropField = createStudioField('dropdown', '#C8AA6E');
    expect(dropField.type).toBe('dropdown');
    expect(dropField.allowCustomNote).toBe(true);
    expect(Array.isArray(dropField.options)).toBe(true);
    expect(dropField.options[0]).toMatchObject({ label: 'Opción A' });
    expect(typeof dropField.options[0].description).toBe('string');

    // 2. Add, edit, reorder, filter by label & description, select, and remove
    expect(ctx.addDropdownOption(dropField, 'Tier 11-C', 'Punto / Hipoverso Bajo (0-D)')).toBe(true);
    expect(ctx.addDropdownOption(dropField, 'Tier 8-C', 'Nivel Edificio (0.25 a 2 toneladas)')).toBe(true);
    expect(pushUndoSpy).toHaveBeenCalledWith('Añadir opción al desplegable');

    // Search matches both label and description (accent-insensitive)
    const byDesc = ctx.filterDropdownOptions(dropField, 'hipoverso');
    expect(byDesc.map((o: any) => o.label)).toEqual(['Tier 11-C']);
    const byLabel = ctx.filterDropdownOptions(dropField, '8-c');
    expect(byLabel.map((o: any) => o.label)).toEqual(['Tier 8-C']);

    // Select option -> selected description resolves cleanly
    ctx.selectDropdownOption(dropField, 'Tier 11-C');
    expect(dropField.value).toBe('Tier 11-C');
    expect(ctx.getSelectedDropdownDescription(dropField)).toBe('Punto / Hipoverso Bajo (0-D)');

    // Renaming currently selected option keeps field.value synced
    const tierIdx = ctx.getDropdownOptions(dropField).findIndex((o: any) => o.label === 'Tier 11-C');
    ctx.updateDropdownOption(dropField, tierIdx, 'label', 'Tier 11-C (Canónico)');
    expect(dropField.value).toBe('Tier 11-C (Canónico)');
    ctx.updateDropdownOption(dropField, tierIdx, 'description', 'Entidad 0-D confirmada');
    expect(ctx.getSelectedDropdownDescription(dropField)).toBe('Entidad 0-D confirmada');

    // Move option to top
    ctx.moveDropdownOption(dropField, tierIdx, 0);
    expect(ctx.getDropdownOptions(dropField)[0].label).toBe('Tier 11-C (Canónico)');
    expect(pushUndoSpy).toHaveBeenCalledWith('Reordenar opciones del desplegable');

    // Toggle custom note
    ctx.toggleDropdownCustomNote(dropField);
    expect(dropField.allowCustomNote).toBe(false);

    // Removing selected option clears field.value
    ctx.removeDropdownOption(dropField, 0);
    expect(dropField.value).toBe('');
    expect(ctx.getSelectedDropdownDescription(dropField)).toBe('');

    // 3. 100% Backwards-compatible with legacy string[] dropdowns
    const legacyDrop: any = {
      id: 'fld_legacy_drop',
      type: 'dropdown',
      label: 'Facción',
      options: ['Imperio', 'Rebelión'],
      value: 'Imperio',
    };
    expect(ctx.getDropdownOptions(legacyDrop).map((o: any) => o.label)).toEqual(['Imperio', 'Rebelión']);
    ctx.updateDropdownOption(legacyDrop, 0, 'description', 'Gobierno galáctico central');
    expect(ctx.getSelectedDropdownDescription(legacyDrop)).toBe('Gobierno galáctico central');
    expect(legacyDrop.optionsText).toBe('Imperio, Rebelión');

    // 4. Rendered templates include custom dropdown trigger, menu, selected description & Studio manager
    const studioHtml = renderCustomSectionStudio();
    expect(studioHtml).toContain('data-studio-dropdown-trigger="true"');
    expect(studioHtml).toContain('data-studio-dropdown-menu="true"');
    expect(studioHtml).toContain('data-studio-dropdown-selected-desc="true"');
    expect(studioHtml).toContain('data-studio-dropdown-manager="true"');
    expect(studioHtml).toContain('data-dropdown-note-toggle="true"');

    const sheetHtml = renderTabCustom();
    expect(sheetHtml).toContain('data-studio-dropdown-trigger="true"');
    expect(sheetHtml).toContain('data-studio-dropdown-menu="true"');
    expect(sheetHtml).toContain('data-studio-dropdown-selected-desc="true"');
    expect(sheetHtml).not.toContain('data-studio-dropdown-manager="true"');
  });
});
