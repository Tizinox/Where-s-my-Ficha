import { describe, it, expect, vi, beforeEach } from 'vitest';
import Alpine from 'alpinejs';
import { createFolderMethods } from '@features/characters/folders.js';
import { registerCyberColorPicker } from '@core/ui/cyberColorPicker.js';
import { renderDashboardView } from '@ui/views/dashboard';
import { renderModalFolders } from '@ui/modals/modalFolders';

function createMockFolderStore() {
  const toast = vi.fn();
  Alpine.store('app', { toast });
  Alpine.store('settings', { accentColor: '#00F0FF' });
  (window as any).Alpine = Alpine;

  const methods = createFolderMethods();
  const store: any = {
    list: [
      { id: 'c1', name: 'Anya', folderId: null, updatedAt: 100, basics: { avatarDataUrl: 'data:image/png;base64,A' } },
      { id: 'c2', name: 'Bram', folderId: null, updatedAt: 200, basics: {} },
      { id: 'c3', name: 'Ciro', folderId: 'f-paradiso', updatedAt: 300, basics: { iconDataUrl: 'data:image/png;base64,C' } },
    ],
    selectedIds: [],
    currentPage: 1,
    _persist: vi.fn(async () => {}),
    clearSelection: vi.fn(),
    deselectCharacter: vi.fn(),
    ...methods,
  };
  store.folders = [
    { id: 'f-paradiso', name: 'Paradiso', icon: 'crown', color: '#a855f7', customLogo: null, order: 0 },
    { id: 'f-abyss', name: 'Abyss', icon: 'skull', color: '#ef4444', customLogo: null, order: 1 },
  ];
  store.saveFolders = vi.fn(async () => {});
  return { store, toast };
}

describe('Dashboard folders rework — card-on-card stacking, folder deck, reordering & parity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('dropping an unassigned card onto another unassigned card opens New Folder modal and groups both on save', async () => {
    const { store, toast } = createMockFolderStore();

    store.startCharDrag(null, 'c1');
    store.handleDragOverChar(null, 'c2');
    expect(store.dragOverCharId).toBe('c2');
    expect(store.getCharStackDropLabel(store.list[1])).toBe('Crear carpeta juntas');

    await store.handleDropOnChar(null, 'c2');
    expect(store.folderModalOpen).toBe(true);
    expect(store.folderModalMode).toBe('create');
    expect(store.pendingStackCharIds).toEqual(['c1', 'c2']);
    expect(store.getPendingStackChars().map((c: any) => c.id)).toEqual(['c1', 'c2']);

    // Saving the new folder auto-assigns both c1 and c2
    store.folderForm.name = 'Escuadrón Alfa';
    await store.saveFolderForm();

    const created = store.folders.find((f: any) => f.name === 'Escuadrón Alfa');
    expect(created).toBeTruthy();
    expect(store.list[0].folderId).toBe(created.id);
    expect(store.list[1].folderId).toBe(created.id);
    expect(store.pendingStackCharIds).toEqual([]);
    expect(store.recentlyUpdatedFolderId).toBe(created.id);
    expect(toast).toHaveBeenCalledWith('Carpeta «Escuadrón Alfa» creada con 2 fichas ✓', 'success');
  });

  it('dropping a card onto a card that already has a folder moves it directly into that folder', async () => {
    const { store } = createMockFolderStore();

    store.startCharDrag(null, 'c1');
    expect(store.isDraggingAssignedChar()).toBe(false);
    expect(store.getCharStackDropLabel(store.list[2])).toBe('Añadir a «Paradiso»');

    await store.handleDropOnChar(null, 'c3');
    expect(store.folderModalOpen).toBe(false);
    expect(store.list[0].folderId).toBe('f-paradiso');
    expect(store.recentlyUpdatedFolderId).toBe('f-paradiso');

    // Dragging an already-assigned character exposes Sin Carpeta as a drop target
    store.startCharDrag(null, 'c3');
    expect(store.isDraggingAssignedChar()).toBe(true);
    store.endCharDrag();
    expect(store.isDraggingAssignedChar()).toBe(false);
  });

  it('reorders folders via drag-and-drop without interfering with character drops and prioritizes thumbs in deck preview', async () => {
    const { store } = createMockFolderStore();

    store.startFolderDrag(null, 'f-abyss');
    store.handleDragOverFolder(null, 'f-paradiso');
    expect(store.dragOverFolderOrderId).toBe('f-paradiso');
    expect(store.dragOverFolderId).toBeNull();

    await store.handleDropOnFolder(null, 'f-paradiso');
    expect(store.folders.map((f: any) => f.id)).toEqual(['f-abyss', 'f-paradiso']);
    expect(store.folders.map((f: any) => f.order)).toEqual([0, 1]);
    expect(store.saveFolders).toHaveBeenCalled();

    // Preview chars prioritizes entries with images first
    store.list[1].folderId = 'f-paradiso'; // no image
    store.list[0].folderId = 'f-paradiso'; // has avatar
    const preview = store.getFolderPreviewChars('f-paradiso', 3);
    expect(preview).toHaveLength(3);
    expect(preview[2].id).toBe('c2'); // entry without image is placed last
  });

  it('renders reworked folder subnav, folder collection deck, card-stack overlays, and banner folder parity', () => {
    const dashboardHtml = renderDashboardView();
    const modalHtml = renderModalFolders();

    // Subnav hides empty Favoritas & Sin Carpeta unless populated / active / dragging an assigned char
    expect(dashboardHtml).toContain('$store.characters.list.some(c => c.isFavorite) || $store.characters.filterFavorite');
    expect(dashboardHtml).toContain('$store.characters.unassignedCharCount > 0 || $store.characters.activeFolderId === \'unassigned\' || $store.characters.isDraggingAssignedChar()');

    // Subnav renders real custom logos & Lucide icons and supports folder drag reorder
    expect(dashboardHtml).toContain('startFolderDrag($event, folder.id)');
    expect(dashboardHtml).toContain('renderFolderIconSvg(folder.icon');
    expect(dashboardHtml).toContain('folder.customLogo');

    // Folder Collection Deck with card-fan preview and toggle
    expect(dashboardHtml).toContain('folder-deck-section');
    expect(dashboardHtml).toContain('folder-deck-fan');
    expect(dashboardHtml).toContain('folder-deck-mini-card');
    expect(dashboardHtml).toContain('toggleFolderDeck()');
    expect(dashboardHtml).not.toContain(':data-lucide=');

    // Card-on-card stack handlers & overlays present on both Banner and Grid cards (2 occurrences each)
    expect(dashboardHtml.match(/handleDropOnChar\(\$event, char\.id\)/g)?.length).toBe(2);
    expect(dashboardHtml.match(/card-stack-drop-overlay/g)?.length).toBe(2);
    expect(dashboardHtml.match(/openCreateFolderForChars\(\[char\.id\]\)/g)?.length).toBe(2);

    // Banner parity: Guardar en carpeta appears twice (once in Banner menu, once in Grid menu)
    expect(dashboardHtml.match(/Guardar en carpeta/g)?.length).toBe(2);

    // Active folder contextual bar ("Meter Fichas") sits outside .fandom-community-banner so its dropdown is never clipped
    const bannerEndIdx = dashboardHtml.indexOf('<!-- Barra Contextual de Carpeta Activa');
    const meterFichasIdx = dashboardHtml.indexOf('Meter Fichas');
    expect(bannerEndIdx).toBeGreaterThan(-1);
    expect(meterFichasIdx).toBeGreaterThan(bannerEndIdx);
    expect(dashboardHtml.slice(0, bannerEndIdx)).toContain('fandom-community-banner');

    // Folder modal displays grouped cards preview when stacking and teleports color picker to body (never clipped)
    expect(modalHtml).toContain('pendingStackCharIds');
    expect(modalHtml).toContain('getPendingStackChars()');
    expect(modalHtml).toContain('x-teleport="body"');
    expect(modalHtml).toContain('isOpen && !isPickingEyeDropper');
  });

  it('cyberColorPicker eyedropper (native & in-app pipette fallback) preserves exact sampled HEX without reverting via syncFromStore', async () => {
    const toast = vi.fn();
    let storedColor = '#00f0ff';
    Alpine.store('app', { toast });
    registerCyberColorPicker(Alpine);

    const host = document.createElement('div');
    host.innerHTML = `<div id="test-picker" x-data="cyberColorPicker({
      label: 'Color de Carpeta',
      defaultColor: '#00f0ff',
      value: () => '${storedColor}',
      onSelect: (c) => { window.__lastPicked = c; }
    })"></div>`;
    document.body.appendChild(host);

    const sampleTarget = document.createElement('div');
    sampleTarget.style.backgroundColor = 'rgb(245, 183, 0)';
    document.body.appendChild(sampleTarget);

    const origEyeDropper = (window as any).EyeDropper;
    const origElementsFromPoint = (document as any).elementsFromPoint;

    try {
      Alpine.initTree(host);
      await new Promise((r) => setTimeout(r, 15));

      const el = host.querySelector('#test-picker') as HTMLElement;
      const data = (Alpine as any).$data(el);
      data.open();
      expect(data.currentHex).toBe('#00f0ff');

      // 1. Native EyeDropper preserves exact HEX without HSV rounding drift
      (window as any).EyeDropper = class {
        async open() {
          return { sRGBHex: '#7a8208' };
        }
      };
      await data.pickWithEyeDropper();
      expect(data.currentHex).toBe('#7a8208');
      expect(data.hexInput).toBe('#7A8208');
      expect(data.isOpen).toBe(true);
      expect(data.isPickingEyeDropper).toBe(false);

      // 2. In-app pipette fallback (when EyeDropper unavailable) does NOT revert to storedColor on reopen
      delete (window as any).EyeDropper;
      (document as any).elementsFromPoint = () => [sampleTarget];
      await data.pickWithEyeDropper();
      await new Promise((r) => setTimeout(r, 15));

      expect(document.getElementById('hud-pipette-loupe')).toBeTruthy();
      expect(data.isOpen).toBe(false);

      window.dispatchEvent(new MouseEvent('click', { clientX: 10, clientY: 10, bubbles: true, cancelable: true }));
      await new Promise((r) => setTimeout(r, 15));

      expect(document.getElementById('hud-pipette-loupe')).toBeNull();
      expect(data.isOpen).toBe(true);
      expect(data.currentHex).toBe('#f5b700');
      expect(data.hexInput).toBe('#F5B700');
    } finally {
      (window as any).EyeDropper = origEyeDropper;
      (document as any).elementsFromPoint = origElementsFromPoint;
      host.remove();
      sampleTarget.remove();
      document.getElementById('hud-pipette-loupe')?.remove();
      document.getElementById('hud-pipette-style')?.remove();
    }
  });
});
