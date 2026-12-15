import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Alpine from 'alpinejs';
import collapse from '@alpinejs/collapse';
import { registerTierListStore } from '@features/tierlist/tierlist.store.js';
import { renderModalTierlistGuest } from '@ui/views/tierlist/modalTierlistGuest';
import { renderModalTierlistLists } from '@ui/views/tierlist/modalTierlistLists';
import { renderTierlistPool } from '@ui/views/tierlist/tierlistPool';
import { createNavigationMethods } from '@app/navigation.js';
import { createModalMethods } from '@app/modals.js';
import { renderTierlistHeader } from '@ui/views/tierlist/tierlistHeader';
import { renderTierlistView } from '@ui/views/tierlist/index';
import { renderTierlistBoard } from '@ui/views/tierlist/tierlistBoard';
import { renderTierlistMultiselectBar } from '@ui/views/tierlist/tierlistMultiselectBar';
import { renderModalCropper } from '@ui/modals/modalCropper';
import { renderModalTierlistAppearance } from '@ui/modals/modalTierlistAppearance';
import { renderSettingsExtras } from '@ui/views/settings/settingsExtras';
import { appIcons, createIcons } from '@core/icons/icons.js';

type TierlistStore = Record<string, any>;

function setupTierlistStore(): { store: TierlistStore; openCropperMock: ReturnType<typeof vi.fn> } {
  const openCropperMock = vi.fn();
  Alpine.store('app', {
    toast: vi.fn(),
    openCropper: openCropperMock,
    hexToRgba: () => 'rgba(0,240,255,0.35)',
  });
  Alpine.store('settings', {
    accentColor: '#00f0ff',
    persistGuestCharacters: false,
    hideGuestBadge: false,
    hideTemplateBadge: false,
  });
  Alpine.store('characters', {
    list: [
      { id: 'c1', name: 'Alpha', basics: { avatarDataUrl: 'data:image/png;base64,A' } },
      { id: 'c2', name: 'Beta', basics: { avatarDataUrl: 'data:image/png;base64,B' } },
      { id: 'c3', name: 'Gamma', basics: { avatarDataUrl: '' } },
    ],
    getCharAccentColor: () => '#00f0ff',
  });

  (window as any).Alpine = Alpine;
  registerTierListStore(Alpine);
  const store = Alpine.store('tierlist') as TierlistStore;
  store.saveState = vi.fn();
  store.refreshIcons = vi.fn();
  return { store, openCropperMock };
}

describe('Tier List UX improvements', () => {
  beforeEach(() => {
    localStorage.clear();
    if (!URL.createObjectURL) {
      (URL as any).createObjectURL = vi.fn(() => 'blob:mock-preview');
    } else {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-preview');
    }
    if (!URL.revokeObjectURL) {
      (URL as any).revokeObjectURL = vi.fn();
    } else {
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    }
  });

  it('uses single-select on normal click and reserves multi-select for Ctrl/Meta/Shift or explicit mode', () => {
    const { store } = setupTierlistStore();
    const mkEvt = (mods: Partial<MouseEvent> = {}) =>
      ({
        shiftKey: false,
        ctrlKey: false,
        metaKey: false,
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
        ...mods,
      }) as unknown as MouseEvent;

    // Normal click on c1 selects ONLY c1
    store.handleTokenClick(mkEvt(), 'c1', null, 'pool');
    expect(store.selectedCharacterIds).toEqual(['c1']);

    // Normal click on c2 replaces selection with ONLY c2 (not [c1, c2])
    store.handleTokenClick(mkEvt(), 'c2', null, 'pool');
    expect(store.selectedCharacterIds).toEqual(['c2']);

    // Normal click on already sole-selected c2 deselects cleanly
    store.handleTokenClick(mkEvt(), 'c2', null, 'pool');
    expect(store.selectedCharacterIds).toEqual([]);

    // Ctrl+Click accumulates multiple selections
    store.handleTokenClick(mkEvt(), 'c1', null, 'pool');
    store.handleTokenClick(mkEvt({ ctrlKey: true }), 'c3', null, 'pool');
    expect(store.selectedCharacterIds).toEqual(['c1', 'c3']);

    // Shift+Click selects range in pool
    store.clearSelectedCharacters();
    store.handleTokenClick(mkEvt(), 'c1', null, 'pool');
    store.handleTokenClick(mkEvt({ shiftKey: true }), 'c3', null, 'pool');
    expect(store.selectedCharacterIds).toEqual(['c1', 'c2', 'c3']);

    // Normal click on c2 collapses multi-selection back to single [c2]
    store.handleTokenClick(mkEvt(), 'c2', null, 'pool');
    expect(store.selectedCharacterIds).toEqual(['c2']);
  });

  it('unifies single and batch guest upload into one modal with centered preview and auto-switching', async () => {
    const { store, openCropperMock } = setupTierlistStore();

    // Template checks: centered preview (no invalid p-4.5 / py-4.5), unified pool button
    const guestModalHtml = renderModalTierlistGuest();
    expect(guestModalHtml).not.toContain('p-4.5');
    expect(guestModalHtml).not.toContain('py-4.5');
    expect(guestModalHtml).toContain(':multiple="!$store.tierlist.editingGuestId"');
    expect(guestModalHtml).toContain('min-w-[136px]');

    const poolHtml = renderTierlistPool();
    expect(poolHtml).toContain('Añadir Invitado(s)');
    expect(poolHtml).not.toContain('Importar en Lote');

    store.openAddGuestModal();
    expect(store.showAddGuestModal).toBe(true);
    expect(store.guestModalMode).toBe('single');

    // Uploading 1 image stays in single mode, auto-fills name, and opens cropper
    const f1 = new File(['a'], 'gato_basico.png', { type: 'image/png' });
    await store.handleGuestImageUpload({ target: { files: [f1], value: 'fakepath' } });
    expect(store.guestModalMode).toBe('single');
    expect(store.guestForm.name).toBe('gato basico');
    expect(openCropperMock).toHaveBeenCalledWith(f1, 'tierlist_guest');

    // Uploading 2+ images switches automatically into batch mode and inherits role
    store.guestForm.role = 'Battle Cats';
    const f2 = new File(['b'], 'tank_cat.png', { type: 'image/png' });
    const f3 = new File(['c'], 'axe_cat.png', { type: 'image/png' });
    await store.handleGuestImageUpload({ target: { files: [f2, f3], value: 'fakepath' } });
    expect(store.guestModalMode).toBe('batch');
    expect(store.showAddGuestModal).toBe(true);
    expect(store.batchGuestsQueue).toHaveLength(2);
    expect(store.batchGuestsQueue.map((i: any) => i.name)).toEqual(['tank cat', 'axe cat']);
    expect(store.batchGuestsQueue.every((i: any) => i.role === 'Battle Cats')).toBe(true);

    // Adding another file while already in batch mode appends to the queue
    const f4 = new File(['d'], 'gross_cat.png', { type: 'image/png' });
    await store.handleGuestImageUpload({ target: { files: [f4], value: 'fakepath' } });
    expect(store.batchGuestsQueue).toHaveLength(3);

    // Removing all batch items gracefully returns to single mode without closing the modal
    for (const item of [...store.batchGuestsQueue]) {
      store.removeBatchGuestItem(item.id);
    }
    expect(store.showAddGuestModal).toBe(true);
    expect(store.guestModalMode).toBe('single');
  });

  it('supports square, rectangular (4:3, 3:4, 16:9), and auto aspect ratios per Tier List without cropping', () => {
    const { store } = setupTierlistStore();
    store.setTokenSize(72);

    const charWithImg = { id: 'c1', name: 'Battle Cat', basics: { avatarDataUrl: 'data:image/png;base64,CAT' } };
    const charCroppedWide = {
      id: 'c_wide',
      name: 'Gato Recortado',
      basics: { avatarDataUrl: 'data:image/png;base64,WIDE', imageRatio: 1.55 },
    };
    const charNoImg = { id: 'c3', name: 'Sin Foto', basics: { avatarDataUrl: '' } };

    // Default is Auto (respects each image's cropped or natural ratio immediately)
    expect(store.tokenAspectRatio).toBe('auto');
    expect(store.getTokenWrapperStyle(charCroppedWide)).toBe('width: 112px; height: 72px;');
    expect(store.getTokenImageClass(charCroppedWide)).toContain('w-full h-full object-cover');
    expect(store.getTokenWrapperStyle(charNoImg)).toBe('width: 72px; height: 72px;');
    expect(store.getTokenAvatarBoxSizeClass(charNoImg)).toBe('w-full h-full');

    // Capturing natural ratio on <img> load resolves exact pixel dimensions for uncropped images
    store.captureImageRatio(charWithImg, { naturalWidth: 110, naturalHeight: 85 });
    expect(store.getTokenWrapperStyle(charWithImg)).toBe('width: 93px; height: 72px;');

    // Explicit 1:1 square override
    store.setTokenAspectRatio('square');
    expect(store.getTokenWrapperStyle(charCroppedWide)).toBe('width: 72px; height: 72px;');
    expect(store.getTokenImageClass(charCroppedWide)).toContain('object-cover');

    // Cropping a non-square guest (e.g. 1.55:1 wide crop) while list was on 'square' auto-switches list to 'auto'
    // and preserves the exact crop ratio in preview and in the created guest character
    store.openAddGuestModal();
    store.guestForm.name = 'Gato Básico';
    store.processCroppedGuestGif('data:image/gif;base64,CAT', '', 1.55);
    expect(store.tokenAspectRatio).toBe('auto');
    expect(store.guestForm.imageRatio).toBe(1.55);
    expect(store.getTokenPreviewBoxStyle()).toBe('width: 130px; height: 84px;');
    store.createGuestCharacter();
    const createdGuest = store.guestCharacters[store.guestCharacters.length - 1];
    expect(createdGuest.basics.imageRatio).toBe(1.55);
    expect(store.getTokenWrapperStyle(createdGuest)).toBe('width: 112px; height: 72px;');
    expect(store.getTokenNameplateBelowStyle(createdGuest)).toBe('max-width: 118px; width: 118px;');

    // Landscape 4:3 (Battle Cats uniform)
    store.setTokenAspectRatio('landscape');
    expect(store.getTokenWrapperStyle(charWithImg)).toBe('width: 96px; height: 72px;');
    store.setTokenImageFit('contain');
    expect(store.getTokenImageClass(charWithImg)).toContain('object-contain');

    // Portrait 3:4 (Clash Royale uniform)
    store.setTokenAspectRatio('portrait');
    expect(store.getTokenWrapperStyle(charWithImg)).toBe('width: 72px; height: 96px;');

    // Wide 16:9
    store.setTokenAspectRatio('wide');
    expect(store.getTokenWrapperStyle(charWithImg)).toBe('width: 128px; height: 72px;');

    // Universal persistence: chosen aspect ratio applies across ALL Tier Lists when switching
    store.setTokenAspectRatio('auto');
    const firstListId = store.activeListId;
    store.createTierList('Stands', 'swords');
    expect(store.tokenAspectRatio).toBe('auto');
    store.setTokenAspectRatio('landscape');
    store.switchTierList(firstListId);
    expect(store.tokenAspectRatio).toBe('landscape');
    expect(store.getTokenWrapperStyle(charWithImg)).toBe('width: 96px; height: 72px;');

    // GIF emblem crop (customIconTransform) persists across save/reload and duplication
    const gifTransform = 'position:absolute; width:130.00%; height:130.00%; left:-15.00%; top:-22.00%;';
    store.processCroppedCustomIconGif('data:image/gif;base64,CATGIF', gifTransform);
    expect(store.currentList.customIconTransform).toBe(gifTransform);
    expect(store.getCustomIconStyle()).toBe(gifTransform);

    // Simulate reload via _applyParsedState with serialized list payload
    const snapshot = {
      activeListId: store.activeListId,
      tokenAspectRatio: store.tokenAspectRatio,
      tokenImageFit: store.tokenImageFit,
      lists: store.lists.map((l: any) => ({
        ...l,
        customIconTransform: l.customIconTransform || '',
      })),
    };
    store._applyParsedState(snapshot, true);
    expect(store.tokenAspectRatio).toBe('landscape');
    expect(store.currentList.customIconTransform).toBe(gifTransform);
    expect(store.getCustomIconStyle()).toBe(gifTransform);

    // Duplicating a list also keeps its GIF emblem crop transform
    store.duplicateTierList(store.activeListId);
    expect(store.currentList.customIconTransform).toBe(gifTransform);

    // Templates wire up the streamlined quick popover + full live-preview Appearance Studio
    const headerHtml = renderTierlistHeader();
    expect(headerHtml).toContain("setTokenAspectRatio('landscape')");
    expect(headerHtml).toContain("setTokenAspectRatio('portrait')");
    expect(headerHtml).toContain("setTokenAspectRatio('auto')");
    expect(headerHtml).toContain("setTokenImageFit('contain')");
    expect(headerHtml).toContain('openTierlistAppearanceStudio()');

    const studioHtml = renderModalTierlistAppearance();
    expect(studioHtml).toContain('toggleTierlistShowFrameRegistered()');
    expect(studioHtml).toContain('toggleTierlistShowFrameGuest()');
    expect(studioHtml).toContain('toggleTierlistShowFrameTemplate()');

    const boardHtml = renderTierlistBoard();
    expect(boardHtml).toContain('getTokenWrapperStyle(item.char)');
    expect(boardHtml).toContain('getTokenImageClass(item.char)');
    expect(boardHtml).toContain('captureImageRatio(item.char, $el)');

    const cropperHtml = renderModalCropper();
    expect(cropperHtml).toContain("cropperTargetType === 'tierlist_guest'");
    expect(cropperHtml).toContain("setCropperAspectRatio('standard')");
  });

  it('allows scoping single and batch guests to either the active Tier List or all Tier Lists', async () => {
    const { store } = setupTierlistStore();

    // Template renders scope selector for both single and batch modes
    const guestModalHtml = renderModalTierlistGuest();
    expect(guestModalHtml).toContain('Solo esta Tier List');
    expect(guestModalHtml).toContain('Todas las Tier Lists');
    expect(guestModalHtml).toContain("$store.tierlist.guestForm.scope = 'list'");
    expect(guestModalHtml).toContain("$store.tierlist.guestForm.scope = 'global'");

    // Create two lists: Battle Cats (includeGuests: false) and Stands (includeGuests: true)
    const catsList = store.createTierList('The Battle Cats', 'trophy');
    expect(catsList.includeGuests).toBe(false);

    // 1. Add a single guest scoped ONLY to Battle Cats (default scope = 'list')
    store.openAddGuestModal();
    expect(store.guestForm.scope).toBe('list');
    store.guestForm.name = 'Gato Básico';
    store.createGuestCharacter();
    const catGuest = store.guestCharacters.find((g: any) => g.name === 'Gato Básico');
    expect(catGuest).toBeDefined();
    expect(catGuest.scopedListId).toBe(catsList.id);
    // Visible in Battle Cats even though includeGuests === false
    expect(store.currentManualGuestCharacters.map((g: any) => g.id)).toContain(catGuest.id);
    expect(store.manualGuestUnassignedCount).toBe(1);

    // 2. Add a global guest while on Battle Cats -> should be visible on both lists
    store.openAddGuestModal();
    store.guestForm.scope = 'global';
    store.guestForm.name = 'Invitado Global';
    store.createGuestCharacter();
    const globalGuest = store.guestCharacters.find((g: any) => g.name === 'Invitado Global');
    expect(globalGuest).toBeDefined();
    expect(globalGuest.scopedListId).toBeUndefined();
    expect(catsList.includeGuests).toBe(true);

    // 3. Switch to a second list (Stands, includeGuests: true): sees globalGuest, NEVER catGuest
    store.newListForm.includeGuests = true;
    const standsList = store.createTierList('Stands', 'swords');
    expect(standsList.includeGuests).toBe(true);
    expect(store.currentManualGuestCharacters.map((g: any) => g.name)).toEqual(['Invitado Global']);
    expect(store.unassignedCharacters.map((c: any) => c.name)).not.toContain('Gato Básico');

    // 4. Batch import scoped to Stands only
    store.openAddGuestModal();
    expect(store.guestForm.scope).toBe('list');
    const f1 = new File(['s1'], 'star_platinum.gif', { type: 'image/gif' });
    const f2 = new File(['s2'], 'the_world.gif', { type: 'image/gif' });
    store.addFilesToGuestBatch([f1, f2]);
    expect(store.guestModalMode).toBe('batch');
    expect(store.guestForm.scope).toBe('list');
    await store.confirmBatchGuestsImport();

    const standsGuests = store.currentManualGuestCharacters.map((g: any) => g.name);
    expect(standsGuests).toContain('star platinum');
    expect(standsGuests).toContain('the world');
    expect(standsGuests).not.toContain('Gato Básico');

    // Switching back to Battle Cats does NOT show Stands batch guests
    store.switchTierList(catsList.id);
    const catsGuests = store.currentManualGuestCharacters.map((g: any) => g.name);
    expect(catsGuests).toContain('Gato Básico');
    expect(catsGuests).toContain('Invitado Global');
    expect(catsGuests).not.toContain('star platinum');
    expect(catsGuests).not.toContain('the world');

    // 5. Editing a scoped guest to global makes it appear across lists
    store.editGuestCharacter(catGuest.id);
    expect(store.guestForm.scope).toBe('list');
    store.guestForm.scope = 'global';
    store.createGuestCharacter();
    store.switchTierList(standsList.id);
    expect(store.currentManualGuestCharacters.map((g: any) => g.name)).toContain('Gato Básico');

    // 6. Reload via _applyParsedState preserves scopedListId without migrating to templateCharacters
    const parsedSnapshot = {
      activeListId: standsList.id,
      guestCharacters: JSON.parse(JSON.stringify(store.guestCharacters)),
      lists: JSON.parse(JSON.stringify(store.lists)),
    };
    store._applyParsedState(parsedSnapshot, true);
    const spAfterReload = store.guestCharacters.find((g: any) => g.name === 'star platinum');
    expect(spAfterReload).toBeDefined();
    expect(spAfterReload.scopedListId).toBe(standsList.id);
    expect(spAfterReload.isTemplate).toBe(false);
    expect(store.currentList.templateCharacters).toHaveLength(0);

    // 7. Duplicating Stands clones its scoped guests with fresh IDs bound to the copy
    store.duplicateTierList(standsList.id);
    const standsCopy = store.currentList;
    expect(standsCopy.id).not.toBe(standsList.id);
    const copiedStarPlatinum = store.currentManualGuestCharacters.find((g: any) => g.name === 'star platinum');
    expect(copiedStarPlatinum).toBeDefined();
    expect(copiedStarPlatinum.id).not.toBe(spAfterReload.id);
    expect(copiedStarPlatinum.scopedListId).toBe(standsCopy.id);
  });

  it('scopes direct pack & JSON imports properly and supports bulk scope switching from selection bar', async () => {
    const { store } = setupTierlistStore();

    // Multiselect bar wires up bulk scope controls
    const multiBarHtml = renderTierlistMultiselectBar();
    expect(multiBarHtml).toContain('selectedManualGuestCount > 0');
    expect(multiBarHtml).toContain("setSelectedGuestsScope('list')");
    expect(multiBarHtml).toContain("setSelectedGuestsScope('global')");

    // Create two lists with includeGuests: true to prove isolation works even when global guests are enabled
    store.newListForm.includeGuests = true;
    const listA = store.createTierList('Lista A', 'trophy');
    store.newListForm.includeGuests = true;
    const listB = store.createTierList('Lista B', 'swords');
    store.switchTierList(listA.id);

    // 1. Importing a legacy .guestpack.json opens the batch modal with scope='list' by default
    const packPayload = {
      schema: 'superficha_guest_pack',
      guests: [
        {
          id: 'old_g1',
          name: 'Pack Cat 1',
          role: 'Cat',
          basics: { avatarDataUrl: 'data:image/png;base64,CAT1', avatarTransform: 'scale(1.1)' },
        },
        {
          id: 'old_g2',
          name: 'Pack Cat 2',
          role: 'Cat',
          basics: { avatarDataUrl: 'data:image/png;base64,CAT2' },
        },
      ],
    };
    const packFile = {
      name: 'cats.guestpack.json',
      text: async () => JSON.stringify(packPayload),
    };
    await store.importGuestsPack(packFile);
    expect(store.showAddGuestModal).toBe(true);
    expect(store.guestModalMode).toBe('batch');
    expect(store.guestForm.scope).toBe('list');
    expect(store.batchGuestsQueue).toHaveLength(2);
    expect(store.batchGuestsQueue[0].isPackItem).toBe(true);

    // Confirming keeps both pack guests strictly inside Lista A
    await store.confirmBatchGuestsImport();
    const listAGuests = store.currentManualGuestCharacters;
    expect(listAGuests.map((g: any) => g.name)).toEqual(['Pack Cat 1', 'Pack Cat 2']);
    expect(listAGuests[0].basics.avatarDataUrl).toBe('data:image/png;base64,CAT1');
    expect(listAGuests[0].basics.avatarTransform).toBe('scale(1.1)');
    expect(listAGuests.every((g: any) => g.scopedListId === listA.id)).toBe(true);

    // Lista B does NOT see Pack Cat 1 or Pack Cat 2
    store.switchTierList(listB.id);
    expect(store.currentManualGuestCharacters).toHaveLength(0);

    // 2. Bulk scope switching from selection bar (Solo aquí <-> Global)
    store.switchTierList(listA.id);
    store.selectedCharacterIds = listAGuests.map((g: any) => g.id);
    expect(store.selectedManualGuestCount).toBe(2);
    expect(store.selectedManualGuestScopeSummary).toBe('list');

    // Switch both to global in 1 click
    store.setSelectedGuestsScope('global');
    expect(store.selectedManualGuestScopeSummary).toBe('global');
    store.switchTierList(listB.id);
    expect(store.currentManualGuestCharacters.map((g: any) => g.name)).toEqual(['Pack Cat 1', 'Pack Cat 2']);

    // Switch both back to Lista B only in 1 click -> Lista A no longer sees them
    store.selectedCharacterIds = store.currentManualGuestCharacters.map((g: any) => g.id);
    store.setSelectedGuestsScope('list');
    expect(store.selectedManualGuestScopeSummary).toBe('list');
    store.switchTierList(listA.id);
    expect(store.currentManualGuestCharacters).toHaveLength(0);

    // 3. Importing a legacy Tier List JSON isolates its guests to the imported list (not global)
    const legacyJsonPayload = {
      version: 'wimsf_tierlist_export_v2',
      list: {
        id: 'list_legacy_1',
        title: 'Legacy List',
        includeGuests: true,
        tiers: [{ id: 't_s', label: 'S', color: '#ef4444', characterIds: ['legacy_g1'] }],
        poolCharacterIds: ['legacy_g2'],
      },
      guestCharacters: [
        { id: 'legacy_g1', name: 'Legacy Ranked', isGuest: true, isTemplate: false, basics: { avatarDataUrl: '' } },
        { id: 'legacy_g2', name: 'Legacy Pool', isGuest: true, isTemplate: false, basics: { avatarDataUrl: '' } },
      ],
    };
    const jsonFile = new File([JSON.stringify(legacyJsonPayload)], 'legacy.json', { type: 'application/json' });
    await new Promise<void>((resolve) => {
      const origSave = store.saveState;
      store.saveState = vi.fn((...args: any[]) => {
        origSave?.(...args);
        resolve();
      });
      store.importTierListFromJson({ target: { files: [jsonFile], value: 'legacy.json' } });
    });

    const importedList = store.currentList;
    expect(importedList.title).toBe('Legacy List');
    const lg1 = store.guestCharacters.find((g: any) => g.name === 'Legacy Ranked');
    const lg2 = store.guestCharacters.find((g: any) => g.name === 'Legacy Pool');
    expect(lg1.scopedListId).toBe(importedList.id);
    expect(lg2.scopedListId).toBe(importedList.id);

    // Switching to Lista A proves Legacy Pool did NOT leak globally
    store.switchTierList(listA.id);
    expect(store.currentManualGuestCharacters.map((g: any) => g.name)).not.toContain('Legacy Pool');
  });

  it('provides smooth edge auto-scroll during drag and a docked scrollable pool mode with static Lucide pin icons', () => {
    const { store } = setupTierlistStore();

    // 1. Edge auto-scroll velocity curve: top < 0, middle === 0, bottom > 0, accelerates closer to edge
    expect(store._computeDragAutoScrollVelocity(400, 800)).toBe(0);
    const slowUp = store._computeDragAutoScrollVelocity(95, 800);
    const fastUp = store._computeDragAutoScrollVelocity(5, 800);
    expect(slowUp).toBeLessThan(0);
    expect(fastUp).toBeLessThan(slowUp);

    const slowDown = store._computeDragAutoScrollVelocity(705, 800);
    const fastDown = store._computeDragAutoScrollVelocity(795, 800);
    expect(slowDown).toBeGreaterThan(0);
    expect(fastDown).toBeGreaterThan(slowDown);

    // 2. Dragging adds/removes body.is-tier-dragging cleanly without any floating dock state
    const mkDragEvt = () =>
      ({
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
        dataTransfer: {
          setData: vi.fn(),
          getData: vi.fn(() => ''),
          effectAllowed: 'move',
        },
      }) as unknown as DragEvent;

    store.startDrag(mkDragEvt(), 'c1', { type: 'pool' });
    expect(document.body.classList.contains('is-tier-dragging')).toBe(true);
    expect((store as any).dragDockPosition).toBeUndefined();
    store.endDrag();
    expect(document.body.classList.contains('is-tier-dragging')).toBe(false);

    // 3. Docked scrollable pool toggle persists to localStorage
    expect(store.isPoolDocked).toBe(false);
    store.togglePoolDocked();
    expect(store.isPoolDocked).toBe(true);
    expect(localStorage.getItem('superficha_tierlist_pool_docked')).toBe('true');
    store.togglePoolDocked();
    expect(store.isPoolDocked).toBe(false);

    // 4. Pool template uses two static Lucide icons (pin / pin-off) inside x-show wrappers AND both exist in appIcons
    const poolHtml = renderTierlistPool();
    expect(poolHtml).toContain('togglePoolDocked()');
    expect(poolHtml).toContain('max-h-[34vh]');
    expect(poolHtml).toContain('data-lucide="pin"');
    expect(poolHtml).toContain('data-lucide="pin-off"');
    expect(poolHtml).not.toContain(':data-lucide="$store.tierlist.isPoolDocked');
    expect(poolHtml).toContain('beginPointerDrag($event, char.id');
    expect(appIcons.Pin).toBeDefined();
    expect(appIcons.PinOff).toBeDefined();

    // Verify Lucide actually renders real SVGs for pin and pin-off
    const iconHost = document.createElement('div');
    iconHost.innerHTML = '<i data-lucide="pin"></i><i data-lucide="pin-off"></i>';
    document.body.appendChild(iconHost);
    try {
      createIcons({ root: iconHost });
      expect(iconHost.querySelectorAll('svg')).toHaveLength(2);
    } finally {
      iconHost.remove();
    }

    // 5. Pointer drag + mouse wheel scrolling: holding LMB and spinning wheel lifts the icon and scrolls at full wheel speed
    const scrollContainer = document.createElement('div');
    scrollContainer.id = 'main-tierlist-view';
    scrollContainer.style.overflowY = 'auto';
    Object.defineProperty(scrollContainer, 'scrollHeight', { value: 3000, configurable: true });
    Object.defineProperty(scrollContainer, 'clientHeight', { value: 800, configurable: true });
    scrollContainer.scrollTop = 1200;

    const targetTierId = store.tiers[0].id;
    const targetLane = document.createElement('div');
    targetLane.className = 'tierlist-row-lane';
    targetLane.dataset.tierId = targetTierId;
    scrollContainer.appendChild(targetLane);
    document.body.appendChild(scrollContainer);

    const origElementFromPoint = document.elementFromPoint;
    (document as any).elementFromPoint = vi.fn(() => targetLane);

    try {
      store.beginPointerDrag(
        { button: 0, clientX: 200, clientY: 500, target: document.body } as unknown as PointerEvent,
        'c1',
        { type: 'pool' },
      );
      expect(store.draggingCharId).toBeNull(); // not dragged yet until 6px move or wheel

      // Spin wheel up while still holding left-click -> activates drag AND scrolls container by deltaY
      const wheelEvt = new WheelEvent('wheel', { deltaY: -450, cancelable: true });
      window.dispatchEvent(wheelEvt);
      expect(wheelEvt.defaultPrevented).toBe(true);
      expect(store.draggingCharId).toBe('c1');
      expect(scrollContainer.scrollTop).toBe(750);
      expect(document.getElementById('tierlist-pointer-drag-ghost')).not.toBeNull();

      // Release pointer over Tier S -> classifies c1 into Tier S and cleans up ghost
      window.dispatchEvent(new MouseEvent('pointerup', { clientX: 220, clientY: 120 }));
      expect(store.tiers[0].characterIds).toContain('c1');
      expect(store.draggingCharId).toBeNull();
      expect(document.getElementById('tierlist-pointer-drag-ghost')).toBeNull();
    } finally {
      (document as any).elementFromPoint = origElementFromPoint;
      scrollContainer.remove();
    }
  });

  it('supports uniform tier label width resizing via drag handle and Apariencia -> Tablero slider', () => {
    localStorage.clear();
    const nav: any = createNavigationMethods();
    expect(nav.tierLabelWidth).toBeNull();

    nav.setTierLabelWidth(76);
    expect(nav.tierLabelWidth).toBe(76);
    expect(localStorage.getItem('superficha_tierlist_label_width')).toBe('76');

    // Clamps to safe range 60..240
    nav.setTierLabelWidth(20);
    expect(nav.tierLabelWidth).toBe(60);
    nav.setTierLabelWidth(500);
    expect(nav.tierLabelWidth).toBe(240);

    nav.resetTierLabelWidth();
    expect(nav.tierLabelWidth).toBeNull();
    expect(localStorage.getItem('superficha_tierlist_label_width')).toBeNull();

    // Row min height clamping, persistence, and reset
    expect(nav.tierRowMinHeight).toBeNull();
    nav.setTierRowMinHeight(64);
    expect(nav.tierRowMinHeight).toBe(64);
    expect(localStorage.getItem('superficha_tierlist_row_height')).toBe('64');
    nav.setTierRowMinHeight(10);
    expect(nav.tierRowMinHeight).toBe(48);
    nav.setTierRowMinHeight(999);
    expect(nav.tierRowMinHeight).toBe(320);
    nav.resetTierRowMinHeight();
    expect(nav.tierRowMinHeight).toBeNull();
    expect(localStorage.getItem('superficha_tierlist_row_height')).toBeNull();

    const boardHtml = renderTierlistBoard();
    expect(boardHtml).toContain('tier-monument-resizer');
    expect(boardHtml).toContain('tier-monument-height-resizer');
    expect(boardHtml).toContain('tier-dock-4col');
    expect(boardHtml).not.toContain('tier-dock-2col');
    expect(boardHtml).toContain('left-0 right-2.5 bottom-0 h-4');
    expect(boardHtml).toContain('top-1.5 right-2.5 w-6 h-6');
    expect(boardHtml).not.toContain('title="Haz clic para personalizar color, degradado o nombre de este rango"');
    expect(boardHtml).toContain('x-teleport="body"');
    expect(boardHtml).toContain('z-index: 999950');
    expect(boardHtml).toContain('$store.app.startTierLabelResize($event)');

    const poolHtml = renderTierlistPool();
    expect(poolHtml).toContain('x-teleport="body"');
    expect(poolHtml).toContain('z-index: 999950');
    expect(boardHtml).toContain('$store.app.startTierRowHeightResize($event)');
    expect(boardHtml).toContain('$store.app.resetTierLabelWidth()');
    expect(boardHtml).toContain('$store.app.resetTierRowMinHeight()');

    const headerHtml = renderTierlistHeader();
    expect(headerHtml).toContain('data-open-tierlist-appearance-studio="true"');
    expect(headerHtml).toContain('$store.app.resetTierLabelWidth()');
    expect(headerHtml).toContain('$store.app.resetTierRowMinHeight()');

    const studioHtml = renderModalTierlistAppearance();
    expect(studioHtml).toContain('Ancho de bloque de rango');
    expect(studioHtml).toContain('Alto mínimo de fila');
    expect(studioHtml).toContain('$store.app.setTierLabelWidth(');
    expect(studioHtml).toContain('$store.app.setTierRowMinHeight(');
    expect(studioHtml).toContain('$store.app.resetTierLabelWidth()');
    expect(studioHtml).toContain('$store.app.resetTierRowMinHeight()');

    const viewHtml = renderTierlistView();
    expect(viewHtml).toContain('$store.tierlist.clearSelectedCharacters()');
    expect(viewHtml).toContain('.tier-operative-token');
    expect(viewHtml).toContain('#tierlist-multiselect-floating-bar');
    // Lazy <template x-if> wrapper must stay full-width & centered at 100% zoom on wide monitors
    expect(viewHtml).toContain('<div class="w-full flex flex-col items-center">');
    expect(viewHtml).toContain('w-full mx-auto flex flex-col relative z-10');
  });

  it('opens and closes #tierlist-appearance-studio-modal inside #modals-root (no ancestor x-data) via Alpine runtime', async () => {
    const { store } = setupTierlistStore();
    const modalMethods = createModalMethods();
    const navMethods = createNavigationMethods();

    const appStoreObj: Record<string, any> = {
      getOptimizedImageUrl: (url: string) => url || '',
      hexToRgba: () => 'rgba(0,240,255,0.35)',
    };
    Object.defineProperties(appStoreObj, Object.getOwnPropertyDescriptors(navMethods));
    Object.defineProperties(appStoreObj, Object.getOwnPropertyDescriptors(modalMethods));
    Alpine.store('app', appStoreObj);

    // Give c1 a 3:4 portrait ratio to test auto-aspect fidelity in the preview
    (Alpine.store('characters') as any).list[0].basics.imageRatio = 0.75;

    const settingsMock: Record<string, any> = {
      accentColor: '#C8AA6E',
      tierlistBgMode: 'default',
      tierlistBgUrl: '',
      tierlistBgOpacity: 65,
      getTierlistBgStyle: () => '',
      hideTierCharacterCount: false,
      hideTierlistRowGuides: false,
      hideGuestBadge: false,
      hideTemplateBadge: false,
      enableTierlistToolbox: false,
      tierlistShowFrameRegistered: true,
      tierlistShowFrameGuest: true,
      tierlistShowFrameTemplate: true,
      tierlistBorderRadiusSync: false,
      getTierlistBorderRadius: () => 8,
      setTierlistBorderRadius: vi.fn(),
      toggleTierlistBorderRadiusSync: vi.fn(),
      toggleTierlistShowFrameRegistered: vi.fn(),
      toggleTierlistShowFrameGuest: vi.fn(),
      toggleTierlistShowFrameTemplate: vi.fn(),
      toggleHideTierlistRowGuides() {
        this.hideTierlistRowGuides = !this.hideTierlistRowGuides;
      },
      saveGlobalSettings: vi.fn(),
      openModal: vi.fn(),
      // Fields read by renderSettingsExtras()
      getFaviconPreviewUrl: () => '',
      getFaviconPreviewName: () => 'Por defecto',
      customHeadResults: [],
      isLoadingHeads: false,
      faviconSecretUnlocked: false,
    };
    Alpine.store('settings', settingsMock);

    // Exact index.html topology: #app has x-data, #modals-root is a sibling WITHOUT x-data
    document.body.innerHTML = `
      <div id="app" x-data>${renderTierlistHeader()}${renderSettingsExtras()}</div>
      <div id="modals-root" class="contents">${renderModalTierlistAppearance()}</div>
    `;

    const appRoot = document.getElementById('app')!;
    const modalsRoot = document.getElementById('modals-root')!;
    const modalEl = document.getElementById('tierlist-appearance-studio-modal')!;

    // Root modal must declare its own x-data so Alpine initializes it outside #app
    expect(modalEl.hasAttribute('x-data')).toBe(true);

    Alpine.initTree(appRoot);
    Alpine.initTree(modalsRoot);
    await new Promise((r) => setTimeout(r, 20));

    // Initially hidden & x-cloak removed by Alpine
    expect(modalEl.hasAttribute('x-cloak')).toBe(false);
    expect((Alpine.store('app') as any).showTierlistAppearanceStudio).toBe(false);
    expect(modalEl.querySelector('[data-tierlist-appearance-studio="true"]')).toBeNull();

    // Click the button in Tier List → Apariencia
    const tierlistStudioBtn = appRoot.querySelector<HTMLButtonElement>('[data-open-tierlist-appearance-studio="true"]');
    const settingsStudioBtn = appRoot.querySelector<HTMLButtonElement>('[data-settings-open-tierlist-studio="true"]');
    expect(tierlistStudioBtn).not.toBeNull();
    expect(settingsStudioBtn).not.toBeNull();

    tierlistStudioBtn!.click();
    await new Promise((r) => setTimeout(r, 20));

    expect((Alpine.store('app') as any).showTierlistAppearanceStudio).toBe(true);
    const studioPanel = modalEl.querySelector('[data-tierlist-appearance-studio="true"]');
    expect(studioPanel).not.toBeNull();
    expect(store.tokenSize).toBe(72);

    // 1. Registered character with 3:4 imageRatio renders as 3:4 portrait (54px x 72px) in Auto mode, NOT 72x72 square
    const regBox = modalEl.querySelector<HTMLElement>('[data-preview-token="registered"]')!;
    const guestBox = modalEl.querySelector<HTMLElement>('[data-preview-token="guest"]')!;
    const templateBox = modalEl.querySelector<HTMLElement>('[data-preview-token="template"]')!;
    expect(regBox.style.width).toBe('54px');
    expect(regBox.style.height).toBe('72px');

    // 2. Guest (IN) and Template (PL) placeholders have IDENTICAL dimensions
    expect(guestBox.style.width).toBe('72px');
    expect(guestBox.style.height).toBe('72px');
    expect(templateBox.style.width).toBe(guestBox.style.width);
    expect(templateBox.style.height).toBe(guestBox.style.height);

    // 3. Explicit 3:4 portrait mode applies 3:4 (72x96) uniformly to ALL preview tokens
    store.setTokenAspectRatio('portrait');
    await new Promise((r) => setTimeout(r, 20));
    expect(regBox.style.width).toBe('72px');
    expect(regBox.style.height).toBe('96px');
    expect(guestBox.style.width).toBe('72px');
    expect(guestBox.style.height).toBe('96px');
    expect(templateBox.style.width).toBe('72px');
    expect(templateBox.style.height).toBe('96px');

    // 4. Empty preview row B obeys min-height down to 48px
    (Alpine.store('app') as any).setTierRowMinHeight(48);
    await new Promise((r) => setTimeout(r, 20));
    const emptyRow = modalEl.querySelector<HTMLElement>('[data-preview-empty-row="true"]')!;
    expect(emptyRow.style.minHeight).toBe('48px');

    // 5. Toggle "Ocultar textos de guía en filas" updates store & board template respects it
    const guideToggle = modalEl.querySelector<HTMLButtonElement>('[data-toggle-hide-row-guides="true"]')!;
    expect(guideToggle).not.toBeNull();
    guideToggle.click();
    await new Promise((r) => setTimeout(r, 20));
    expect((Alpine.store('settings') as any).hideTierlistRowGuides).toBe(true);

    const boardHtml = renderTierlistBoard();
    expect(boardHtml).toContain('!$store.settings.hideTierlistRowGuides');
    // Collapsed avatars do not use -space-x-2 (which clipped the first avatar due to <template x-for>)
    expect(boardHtml).not.toContain('flex items-center -space-x-2 shrink-0 py-1');

    // Close via "Listo" button inside the modal
    const closeBtn = Array.from(modalEl.querySelectorAll('button')).find((b) => b.textContent?.includes('Listo'));
    expect(closeBtn).toBeDefined();
    closeBtn!.click();
    await new Promise((r) => setTimeout(r, 20));

    expect((Alpine.store('app') as any).showTierlistAppearanceStudio).toBe(false);

    // Also verify opening from Configuración → Tier List y Sistema button
    settingsStudioBtn!.click();
    await new Promise((r) => setTimeout(r, 20));
    expect((Alpine.store('app') as any).showTierlistAppearanceStudio).toBe(true);
    expect(modalEl.querySelector('[data-tierlist-appearance-studio="true"]')).not.toBeNull();

    // Cleanup: wait for transition to settle and destroy Alpine trees so reactive effects don't leak to subsequent tests
    (Alpine.store('app') as any).closeTierlistAppearanceStudio();
    await new Promise((r) => setTimeout(r, 20));
    Alpine.destroyTree(appRoot);
    Alpine.destroyTree(modalsRoot);
    document.body.innerHTML = '';
  });

  it('closes #tierlist-lists-modal cleanly after interacting with create bar (no x-collapse deadlock) and preserves image transparency', async () => {
    Alpine.plugin(collapse);
    const { store } = setupTierlistStore();

    document.body.innerHTML = `<div id="app" x-data>${renderModalTierlistLists()}</div>`;
    const appRoot = document.getElementById('app')!;
    const modal = document.getElementById('tierlist-lists-modal')!;
    const flushUi = async () => {
      await Alpine.nextTick();
      await new Promise((r) => setTimeout(r, 60));
    };

    Alpine.initTree(appRoot);
    await flushUi();

    // Open modal and expand create bar
    store.openListsModal();
    await flushUi();
    expect(modal.style.display).not.toBe('none');

    const newListBtn = Array.from(modal.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Nueva lista'),
    )!;
    newListBtn.click();
    await flushUi();

    // Interact with input, select, and checkboxes inside the create bar
    const titleInput = modal.querySelector<HTMLInputElement>('input[type="text"]')!;
    titleInput.value = 'Arco Final';
    titleInput.dispatchEvent(new Event('input', { bubbles: true }));
    const checkboxes = modal.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    checkboxes[1].click();
    await flushUi();

    // Clicking "Crear" must both create the list AND visually hide the modal (display: none)
    const crearBtn = Array.from(modal.querySelectorAll('button')).find((b) =>
      b.textContent?.trim() === 'Crear',
    )!;
    crearBtn.click();
    await flushUi();

    expect(store.lists.length).toBe(2);
    expect(store.showListsModal).toBe(false);
    expect(modal.style.display).toBe('none');

    // Re-open, expand create bar, toggle checkbox, and close via "Cerrar" button -> must also hide cleanly
    store.openListsModal();
    await flushUi();
    expect(modal.style.display).not.toBe('none');
    newListBtn.click();
    await flushUi();
    checkboxes[0].click();
    await flushUi();

    const cerrarBtn = Array.from(modal.querySelectorAll('button')).find((b) =>
      b.textContent?.trim() === 'Cerrar',
    )!;
    cerrarBtn.click();
    await flushUi();
    expect(store.showListsModal).toBe(false);
    expect(modal.style.display).toBe('none');

    // Verify transparency preservation in CSS & media pipeline
    const tierlistCss = readFileSync(resolve(process.cwd(), 'src/ui/styles/tierlist.css'), 'utf8');
    expect(tierlistCss).toMatch(/\.tier-token-avatar-box\s*\{[\s\S]*background:\s*transparent;/);
    const cropperSrc = readFileSync(resolve(process.cwd(), 'src/app/mediaCropper.js'), 'utf8');
    expect(cropperSrc).toContain("fillColor: 'transparent'");
    const compressorSrc = readFileSync(resolve(process.cwd(), 'src/core/media/imageCompressor.js'), 'utf8');
    expect(compressorSrc).toContain('ctx.clearRect(0, 0, width, height)');
    expect(compressorSrc).toContain("canvas.toDataURL('image/png')");

    Alpine.destroyTree(appRoot);
    document.body.innerHTML = '';
  });
});
