import { describe, it, expect, vi, beforeEach } from 'vitest';
import Alpine from 'alpinejs';
import { registerDevConsoleStore } from '@features/dev-console/devConsole.store.js';
import { renderModalDevConsole } from '@ui/modals/modalDevConsole';

function setupConsoleStores() {
  const appStore: any = {
    activeView: 'dashboard',
    currentTab: 'skills',
    activeTabs: ['basics', 'skills', 'weapons', 'power'],
    setTab: vi.fn((id: string) => {
      appStore.currentTab = id;
    }),
    openDashboardView: vi.fn(() => { appStore.activeView = 'dashboard'; }),
    openEditorView: vi.fn(() => { appStore.activeView = 'editor'; }),
    openTierListView: vi.fn(() => { appStore.activeView = 'tierlist'; }),
    openSettingsView: vi.fn(() => { appStore.activeView = 'settings'; }),
    openExportModal: vi.fn(),
    toast: vi.fn(),
    hexToRgba: () => 'rgba(0,240,255,0.2)',
  };

  const settingsStore: any = {
    accentColor: '#00F0FF',
    applySettings: vi.fn(),
    openDesigner: vi.fn(),
    unlockFaviconEasterEgg: vi.fn(),
  };

  const char1: any = {
    id: 'c1',
    name: 'John Sun',
    sheetType: 'classic',
    folderId: 'f1',
    isLocked: false,
    isFavorite: true,
    basics: { fullName: 'John Sun', quotes: ['Hola'] },
    mind: {},
    powerScaling: { tier: '7-B' },
    skills: [{ id: 's1', title: 'Solar Flare' }],
    weapons: [{ id: 'w1', name: 'Sunblade', linkedSkillId: 'missing-skill' }],
  };
  const char2: any = {
    id: 'c2',
    name: 'Valkiria',
    sheetType: 'unified',
    folderId: null,
    isLocked: false,
    isFavorite: false,
    basics: {},
    mind: {},
    powerScaling: {},
    skills: [],
    weapons: [],
  };

  const charStore: any = {
    list: [char1, char2],
    activeId: 'c1',
    get active() {
      return this.list.find((c: any) => c.id === this.activeId) || null;
    },
    folders: [
      { id: 'f1', name: 'Paradiso' },
      { id: 'f2', name: 'Vacía' },
    ],
    getFolderName: (id: string) => (id === 'f1' ? 'Paradiso' : 'Sin Carpeta'),
    getFolderCharCount: (id: string) => (id === 'f1' ? 1 : 0),
    openCharacterSheet: vi.fn(async (id: string) => {
      charStore.activeId = id;
      appStore.activeView = 'editor';
    }),
    setActiveFolder: vi.fn(),
    moveCharacterToFolder: vi.fn(async (charId: string, folderId: string) => {
      const c = charStore.list.find((ch: any) => ch.id === charId);
      if (c) c.folderId = folderId === 'unassigned' ? null : folderId;
    }),
    openSheetConverterModal: vi.fn(),
    undo: vi.fn(async () => {}),
    toggleLocked: vi.fn(async (id: string) => {
      const c = charStore.list.find((ch: any) => ch.id === id);
      if (c) c.isLocked = !c.isLocked;
    }),
    toggleFavorite: vi.fn(async () => {}),
  };

  Alpine.store('app', appStore);
  Alpine.store('settings', settingsStore);
  Alpine.store('characters', charStore);
  registerDevConsoleStore(Alpine);
  const devConsole: any = Alpine.store('devConsole');

  return { devConsole, appStore, settingsStore, charStore };
}

describe('Dev Console overhaul — bug fixes, new commands, smart autocomplete & bare UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fixes tab, char currentTab, and theme designer commands', async () => {
    const { devConsole, appStore, settingsStore } = setupConsoleStores();

    // char reads real currentTab ('SKILLS'), not missing activeTab
    await devConsole.executeCommand('char');
    const charLog = devConsole.logs[devConsole.logs.length - 1];
    expect(charLog.message).toContain('[SKILLS]');
    expect(charLog.message).toContain('Paradiso');

    // tab combate / power calls setTab('power') and opens editor
    await devConsole.executeCommand('tab combate');
    expect(appStore.openEditorView).toHaveBeenCalled();
    expect(appStore.setTab).toHaveBeenCalledWith('power');
    expect(appStore.currentTab).toBe('power');

    // theme without args opens settingsStore.openDesigner()
    await devConsole.executeCommand('theme');
    expect(settingsStore.openDesigner).toHaveBeenCalled();

    // theme with hex updates accentColor
    await devConsole.executeCommand('theme #ff00aa');
    expect(settingsStore.accentColor).toBe('#ff00aa');
    expect(settingsStore.applySettings).toHaveBeenCalled();
  });

  it('supports go, ls, select by index, move, folder, convert, undo, audit, and keeps favicon Easter Egg', async () => {
    const { devConsole, appStore, settingsStore, charStore } = setupConsoleStores();

    await devConsole.executeCommand('go tierlist');
    expect(appStore.openTierListView).toHaveBeenCalled();

    await devConsole.executeCommand('ls');
    expect(devConsole.logs[devConsole.logs.length - 1].message).toContain('John Sun');
    expect(devConsole.logs[devConsole.logs.length - 1].message).toContain('Valkiria');

    await devConsole.executeCommand('select 2');
    expect(charStore.openCharacterSheet).toHaveBeenCalledWith('c2');

    await devConsole.executeCommand('move Paradiso');
    expect(charStore.moveCharacterToFolder).toHaveBeenCalledWith('c2', 'f1');

    await devConsole.executeCommand('folder Paradiso');
    expect(charStore.setActiveFolder).toHaveBeenCalledWith('f1');
    expect(appStore.openDashboardView).toHaveBeenCalled();

    await devConsole.executeCommand('convert');
    expect(charStore.openSheetConverterModal).toHaveBeenCalledWith('c2');

    await devConsole.executeCommand('undo');
    expect(charStore.undo).toHaveBeenCalled();

    await devConsole.executeCommand('audit');
    const auditMsg = devConsole.logs[devConsole.logs.length - 1].message;
    expect(auditMsg).toContain('Fichas analizadas: 2');
    expect(auditMsg).toContain('(1 vacías)');
    expect(auditMsg).toContain('Vínculos arma→habilidad rotos: 1');

    // Favicon Easter Egg stays intact
    await devConsole.executeCommand('Nena, ¿dónde está mi super favicon?');
    expect(settingsStore.unlockFaviconEasterEgg).toHaveBeenCalled();
  });

  it('provides live argument autocomplete for select, tab, go, folder, and move', () => {
    const { devConsole } = setupConsoleStores();

    devConsole.commandInput = 'select val';
    expect(devConsole.commandSuggestions.map((s: any) => s.cmd)).toContain('Valkiria');

    devConsole.commandInput = 'tab pow';
    expect(devConsole.commandSuggestions.map((s: any) => s.cmd)).toContain('power');

    devConsole.commandInput = 'go tier';
    expect(devConsole.commandSuggestions.map((s: any) => s.cmd)).toContain('tierlist');

    devConsole.commandInput = 'folder par';
    expect(devConsole.commandSuggestions.map((s: any) => s.cmd)).toContain('Paradiso');
  });

  it('renders bare typographic console modal without SVGs, integrated to theme accent, and closable with Escape', () => {
    const html = renderModalDevConsole();
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('backdrop-blur-2xl');
    expect(html).toContain('@keydown.escape.window');
    expect(html).toContain('@pointerdown="$store.devConsole.startDrag($event)"');
    expect(html).toContain('$store.settings.accentColor');
    expect(html).toContain("@click=\"$store.devConsole.runQuickAction('audit')\"");
    expect(html).not.toContain('Discord');
    const { devConsole } = setupConsoleStores();
    expect(devConsole.quickActions.some((a: any) => a.cmd === 'discord')).toBe(false);
  });
});
