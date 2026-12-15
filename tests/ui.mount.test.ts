import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Alpine from 'alpinejs';
import collapse from '@alpinejs/collapse';
import {
  renderAppShellHtml,
  renderModalsRootHtml,
  mountAppUi,
} from '@ui/mountAppUi';
import { renderHeader } from '@ui/layout/header';
import { renderModalTierlistLists } from '@ui/views/tierlist/modalTierlistLists';
import { registerUiControllers } from '@ui/controllers/uiControllers';
import { createNavigationMethods } from '@app/navigation.js';

const EXPECTED_UI_IDS = [
  'add-tab-menu',
  'app-content',
  'app-header',
  'app-sidebar',
  'batch-emoji-uploader',
  'brand-logo',
  'btn-add-tab',
  'btn-back-to-dashboard',
  'btn-create-sheet-classic',
  'btn-create-sheet-unified',
  'btn-delete-batch-confirm',
  'btn-delete-confirm',
  'btn-dev-console',
  'btn-rename-confirm',
  'btn-reset-confirm',
  'btn-settings',
  'char-bg-upload',
  'character-sheet-skeleton',
  'character-view-container',
  'create-sheet-modal',
  'cropper-image',
  'cropper-modal',
  'cropper-title',
  'custom-bg-layer',
  'dashboard-bg-upload',
  'delete-batch-dialog',
  'delete-dialog',
  'delete-folder-modal',
  'delete-folder-title',
  'dev-cli-input',
  'dev-console-logs-container',
  'dev-console-modal',
  'dev-console-title',
  'divider-title-input',
  'dynamic-bg-container',
  'dynamic-bg-layer',
  'emoji-category-datalist',
  'emoji-editor-form-card',
  'emoji-file-uploader',
  'emoji-picker-modal',
  'emoji-picker-search-input',
  'export-modal',
  'factory-reset-modal',
  'factory-reset-title',
  'folder-config-modal',
  'folder-modal-title',
  'folder-name-input',
  'gallery-upload',
  'gif-size-error-modal',
  'gif-size-error-title',
  'hotkeys-modal-title',
  'import-emojis-json-input',
  'json-preview-modal',
  'json-preview-modal-title',
  'lightbox-modal',
  'main-dashboard-view',
  'main-nav-tabs',
  'main-settings-view',
  'main-tierlist-view',
  'modal-create-custom-tab',
  'modal-create-sheet-title',
  'modal-custom-block',
  'modal-multi-image-picker',
  'modal-tierlist-custom-tool',
  'modal-tierlist-divider-title',
  'multi-picker-title',
  'rename-dialog',
  'rename-input',
  'reset-modal',
  'reset-modal-title',
  'steam-avatar-confirm-modal',
  'steam-avatars-modal',
  'steam-avatars-search-input',
  'steam-emojis-modal',
  'steam-frames-modal',
  'steam-frames-search-input',
  'tab-content',
  'tab-custom',
  'tactical-hotkeys-modal',
  'tactical-toast-container',
  'theme-designer-modal',
  'theme-export-modal',
  'theme-import-modal',
  'theme-kits-grid',
  'tierlist-batch-guests-modal',
  'tierlist-bg-upload',
  'tierlist-board-header-icon',
  'tierlist-confirm-modal',
  'tierlist-edit-tier-modal',
  'tierlist-guest-modal',
  'tierlist-icon-picker-modal',
  'tierlist-lists-modal',
  'tierlist-multiselect-floating-bar',
  'tierlist-render-board',
  'tierlist-tiermaker-modal',
  'unified-character-sheet',
];

describe('Modular TS UI mounting and parity', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div><div id="modals-root"></div>';
  });

  it('preserves every DOM element ID and expands all nested partials without include tags', () => {
    const combinedHtml = `${renderAppShellHtml()}\n${renderModalsRootHtml()}`;

    expect(combinedHtml).not.toMatch(/<include\s+src=/i);

    for (const id of EXPECTED_UI_IDS) {
      expect(combinedHtml, `Missing UI element id="${id}"`).toContain(`id="${id}"`);
    }

    // Todos los 12 tabs clásicos deben estar montados dentro del árbol clásico
    for (const tabKey of [
      'basics',
      'body',
      'mind',
      'social',
      'beliefs',
      'priorities',
      'skills',
      'weapons',
      'power',
      'extras',
      'steam',
    ]) {
      expect(combinedHtml).toContain(`data-tab-section="${tabKey}"`);
    }
    expect(combinedHtml).toContain('id="tab-custom"');
    expect(combinedHtml).toContain('id="btn-unified-convert-sheet"');
    expect(combinedHtml).toContain('id="btn-classic-convert-sheet"');
    expect(combinedHtml).toContain('id="sheet-converter-modal"');

    // cyber-color-popover debe expandirse en Diseñador de Temas, Tier List, Arsenal y Creador de Sección Personalizada
    const popoverMatches = combinedHtml.match(/class="cyber-color-popover/g) || [];
    expect(popoverMatches.length).toBe(4);
  });

  it('mounts #app and #modals-root synchronously into the DOM', () => {
    mountAppUi(Alpine, document);

    const appRoot = document.getElementById('app');
    const modalsRoot = document.getElementById('modals-root');

    expect(appRoot?.querySelector('#app-header')).not.toBeNull();
    expect(appRoot?.querySelector('#main-dashboard-view')).not.toBeNull();
    expect(appRoot?.querySelector('#main-settings-view')).not.toBeNull();
    expect(appRoot?.querySelector('#main-tierlist-view')).not.toBeNull();
    expect(appRoot?.querySelector('#app-sidebar')).not.toBeNull();
    expect(appRoot?.querySelector('#app-content')).not.toBeNull();
    const templates = Array.from(appRoot?.querySelectorAll('template') || []);
    expect(templates.some((t) => t.content.querySelector('#btn-unified-convert-sheet') !== null)).toBe(true);
    expect(templates.some((t) => t.content.querySelector('#btn-classic-convert-sheet') !== null)).toBe(true);

    expect(modalsRoot?.querySelector('#create-sheet-modal')).not.toBeNull();
    expect(modalsRoot?.querySelector('#sheet-converter-modal')).not.toBeNull();
    expect(modalsRoot?.querySelector('#btn-convert-sheet-copy')).not.toBeNull();
    expect(modalsRoot?.querySelector('#btn-convert-sheet-confirm')).not.toBeNull();
    expect(modalsRoot?.querySelector('#cropper-modal')).not.toBeNull();
    expect(modalsRoot?.querySelector('#folder-config-modal')).not.toBeNull();
    expect(modalsRoot?.querySelector('#tactical-toast-container')).not.toBeNull();
  });

  it('registers sheetVisualMedia controller and computes activeData / quick mutations', () => {
    const registered: Record<string, (...args: any[]) => any> = {};
    const mockChar: any = {
      id: 'char-1',
      basics: {
        avatarDataUrl: 'data:image/png;base64,AVATAR',
        bannerDataUrl: 'data:image/png;base64,BANNER',
        iconDataUrl: 'data:image/png;base64,ICON',
        quotes: [],
      },
      skills: [],
      weapons: [],
    };
    let saveCalls = 0;
    const mockStores: Record<string, any> = {
      characters: {
        activeId: 'char-1',
        active: mockChar,
        scheduleAutoSave: () => {
          saveCalls += 1;
        },
        addQuote: (q: string) => mockChar.basics.quotes.push(q),
      },
      app: {
        toast: () => {},
        openCropper: () => {},
      },
    };

    const mockAlpine = {
      data(name: string, fn: (...args: any[]) => Record<string, any>) {
        registered[name] = fn;
      },
      store(name: string) {
        return mockStores[name];
      },
    };

    registerUiControllers(mockAlpine);
    expect(typeof registered.sheetVisualMedia).toBe('function');

    const ctrl = registered.sheetVisualMedia('unified');
    expect(ctrl.activeData.type).toBe('avatar');
    expect(ctrl.activeData.dataUrl).toBe('data:image/png;base64,AVATAR');

    ctrl.visualTab = 'banner';
    expect(ctrl.activeData.type).toBe('banner');
    expect(ctrl.activeData.shortLabel).toBe('Báner');

    ctrl.newSkillName = 'Corte Astral';
    ctrl.addQuickSkill();
    expect(mockChar.skills).toHaveLength(1);
    expect(mockChar.skills[0].title).toBe('Corte Astral');
    expect(mockChar.skills[0].type).toBe('active');
    expect(mockChar.skills[0]).toHaveProperty('effect', '');

    ctrl.newWeaponName = 'Alabarda de Ceniza';
    ctrl.addQuickWeapon();
    expect(mockChar.weapons).toHaveLength(1);
    expect(mockChar.weapons[0].name).toBe('Alabarda de Ceniza');
    expect(mockChar.weapons[0].rarity).toBe('Común');
    expect(mockChar.weapons[0]).toHaveProperty('tags');

    ctrl.newQuoteText = 'Que la llama guíe tu senda.';
    ctrl.addQuickQuote();
    expect(mockChar.basics.quotes).toEqual(['Que la llama guíe tu senda.']);
    expect(saveCalls).toBe(2);

    // Clicking '+' with empty inputs still adds editable skill/weapon/quote items
    ctrl.newSkillName = '';
    ctrl.addQuickSkill();
    expect(mockChar.skills).toHaveLength(2);
    expect(mockChar.skills[1].title).toBe('');

    ctrl.newWeaponName = '';
    ctrl.addQuickWeapon();
    expect(mockChar.weapons).toHaveLength(2);
    expect(mockChar.weapons[1].name).toBe('');

    ctrl.newQuoteText = '';
    ctrl.addQuickQuote();
    expect(mockChar.basics.quotes).toEqual(['Que la llama guíe tu senda.', '']);
  });

  it('prevents topbar navigation and editor buttons from overflowing or overlapping in character creation/editor', () => {
    const headerHtml = renderHeader();
    document.body.innerHTML = headerHtml;

    const header = document.getElementById('app-header');
    expect(header).not.toBeNull();

    const navTabs = document.getElementById('main-nav-tabs');
    expect(navTabs).not.toBeNull();
    expect(navTabs?.querySelectorAll('button').length).toBe(3);

    // Every button inside main navigation tabs stays single-line and non-shrinking
    navTabs?.querySelectorAll('button').forEach((btn) => {
      expect(btn.className).toContain('whitespace-nowrap');
      expect(btn.className).toContain('shrink-0');
    });

    // Left bar constrains overflow so editor context & nav tabs never collide onto right action bar
    expect(headerHtml).toContain('min-w-0 flex-1 overflow-hidden');
    expect(headerHtml).toContain("$store.app.activeView === 'editor' ? 'hidden 2xl:flex' : 'flex'");
    expect(headerHtml).toContain('truncate min-w-0 flex-1 max-w-[180px]');
    expect(headerHtml).toContain('id="btn-export-sheet"');
    expect(headerHtml).not.toContain('id="btn-new-character"');

    const css = readFileSync(resolve(process.cwd(), 'src/ui/styles/wiki-souls.css'), 'utf8');
    expect(css).toContain('#app-header .souls-btn');
    expect(css).toContain('white-space: nowrap;');
    expect(css).toContain('#app-header #main-nav-tabs .souls-btn');
  });

  it('positions the Tier List "Mis Listas" 3-dots menu outside overflow/clip containers without clipping or squashing', async () => {
    Alpine.plugin(collapse);
    const lists = [
      { id: 'list-1', title: 'Primera Lista', icon: 'trophy', includeRegistered: true, includeGuests: false, tiers: [] },
      { id: 'list-2', title: 'Última Lista', icon: 'swords', includeRegistered: true, includeGuests: true, tiers: [] },
    ];

    Alpine.store('tierlist', {
      showListsModal: true,
      activeListId: 'list-1',
      editingListId: null,
      editingListTitleInput: '',
      lists,
      availableIcons: [{ id: 'trophy', label: 'Trofeo' }],
      newListForm: { title: '', icon: 'trophy', includeRegistered: true, includeGuests: false },
      closeListsModal() {
        this.showListsModal = false;
      },
      switchTierList(id: string) {
        this.activeListId = id;
      },
      toggleListIncludeRegistered(id: string) {
        const target = this.lists.find((l: { id: string }) => l.id === id);
        if (target) target.includeRegistered = target.includeRegistered === false;
      },
      toggleListIncludeGuests(id: string) {
        const target = this.lists.find((l: { id: string }) => l.id === id);
        if (target) target.includeGuests = target.includeGuests === false;
      },
      duplicateTierList() {},
      exportTierListAsJson() {},
      deleteTierList() {},
      startRenameList() {},
      refreshIcons() {},
      getCustomIconStyle() {
        return '';
      },
    });

    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 720, configurable: true });

    document.body.innerHTML = renderModalTierlistLists();
    const modal = document.getElementById('tierlist-lists-modal') as HTMLElement;
    expect(modal).not.toBeNull();

    Alpine.initTree(modal);
    await new Promise((r) => setTimeout(r, 0));

    const modalCard = modal.querySelector(':scope > div') as HTMLElement;
    const floatingMenu = modal.querySelector(':scope > menu[role="menu"]') as HTMLElement;
    expect(floatingMenu).not.toBeNull();
    // Must NOT sit inside the overflow-hidden / chamfer clip-path modal card
    expect(modalCard.contains(floatingMenu)).toBe(false);
    // Must stay hidden before any 3-dots button is clicked (ensures :style does not wipe x-show display:none)
    expect(floatingMenu.style.display).toBe('none');

    Object.defineProperty(floatingMenu, 'offsetWidth', { value: 208, configurable: true });
    Object.defineProperty(floatingMenu, 'offsetHeight', { value: 200, configurable: true });

    const menuButtons = Array.from(modal.querySelectorAll('button[aria-label="Más opciones de lista"]')) as HTMLElement[];
    expect(menuButtons).toHaveLength(2);

    // 1. First item near top-right of modal -> opens downwards, right-aligned to trigger (never cut off on right)
    menuButtons[0].getBoundingClientRect = () =>
      ({ top: 180, bottom: 208, left: 900, right: 928, width: 28, height: 28, x: 900, y: 180, toJSON() {} }) as DOMRect;
    menuButtons[0].click();
    await new Promise((r) => setTimeout(r, 0));

    expect(floatingMenu.style.position).toBe('fixed');
    expect(floatingMenu.style.right).toBe('auto');
    expect(floatingMenu.style.bottom).toBe('auto');
    expect(parseInt(floatingMenu.style.left, 10)).toBe(720); // 928 - 208
    expect(parseInt(floatingMenu.style.top, 10)).toBe(214); // 208 + 6

    // Toggling an option inside the floating menu updates state without closing the modal
    const toggleRegBtn = floatingMenu.querySelectorAll('button[role="menuitem"]')[0] as HTMLButtonElement;
    toggleRegBtn.click();
    await new Promise((r) => setTimeout(r, 0));
    expect((Alpine.store('tierlist') as { showListsModal: boolean; lists: typeof lists }).showListsModal).toBe(true);
    expect(lists[0].includeRegistered).toBe(false);

    // 2. Last item near bottom of viewport -> flips upwards cleanly without top+bottom squashing
    menuButtons[1].getBoundingClientRect = () =>
      ({ top: 610, bottom: 638, left: 900, right: 928, width: 28, height: 28, x: 900, y: 610, toJSON() {} }) as DOMRect;
    menuButtons[1].click();
    await new Promise((r) => setTimeout(r, 0));

    expect(floatingMenu.style.position).toBe('fixed');
    expect(floatingMenu.style.right).toBe('auto');
    expect(floatingMenu.style.bottom).toBe('auto');
    expect(parseInt(floatingMenu.style.left, 10)).toBe(720); // 928 - 208
    expect(parseInt(floatingMenu.style.top, 10)).toBe(404); // 610 - 200 - 6

    // Clicking backdrop closes menu first, then second backdrop click closes the modal
    modal.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    expect(floatingMenu.style.display).toBe('none');
    expect((Alpine.store('tierlist') as { showListsModal: boolean }).showListsModal).toBe(true);

    modal.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    expect((Alpine.store('tierlist') as { showListsModal: boolean }).showListsModal).toBe(false);
  });

  it('removes image-from-URL controls across the app while keeping TierMaker / TierBuddy importers intact', () => {
    const shellHtml = renderAppShellHtml();

    // Image-from-URL inputs & handlers are removed everywhere (sheets, settings, emblem, guest)
    expect(shellHtml).not.toContain('DESDE URL');
    expect(shellHtml).not.toContain('Desde URL');
    expect(shellHtml).not.toContain('submitUrl(');
    expect(shellHtml).not.toContain('loadSkillImageFromUrl');
    expect(shellHtml).not.toContain('loadWeaponImageFromUrl');
    expect(shellHtml).not.toContain('setCustomFieldImageUrl');
    expect(shellHtml).not.toContain('handleUrlInput');
    expect(shellHtml).not.toContain('equipCustomBadge');
    expect(shellHtml).not.toContain('setCustomIconFromUrl');
    expect(shellHtml).not.toContain('openCropperForGuestUrl');
    expect(shellHtml).not.toContain('Pegar URL / GIF Web');
    expect(shellHtml).not.toContain('openMediaUrl(');

    // TierMaker / TierBuddy URL importers remain intact
    expect(shellHtml).toContain('TierMaker / TierBuddy');
    expect(shellHtml).toContain('tierlist-tiermaker-modal');
    expect(shellHtml).toContain('tierMakerUrlInput');
  });

  it('provides Phase 1 mobile UX: bottom nav bar, clean header, Ficha B slide-over drawer, and responsive CSS', () => {
    const shellHtml = renderAppShellHtml();

    // 1. Mobile bottom nav bar with direct access to Fichas, Tier List, and Ajustes
    expect(shellHtml).toContain('id="mobile-bottom-nav"');
    expect(shellHtml).toContain('data-mobile-nav="dashboard"');
    expect(shellHtml).toContain('data-mobile-nav="tierlist"');
    expect(shellHtml).toContain('data-mobile-nav="settings"');
    expect(shellHtml).toContain('md:hidden fixed inset-x-0 bottom-0');

    // 2. Header hides Dev Console on mobile, uses flat borderless actions, and toggles Ficha B sidebar on desktop & mobile
    expect(shellHtml).toContain('id="btn-mobile-sidebar-toggle"');
    expect(shellHtml).toContain('$store.app.toggleSidebar()');
    const headerHtml = renderHeader();
    expect(headerHtml).toMatch(/id="btn-back-to-dashboard"[\s\S]*wiki-header-action/);
    expect(headerHtml).toMatch(/id="btn-mobile-sidebar-toggle"[\s\S]*wiki-header-action/);
    expect(headerHtml).toMatch(/id="btn-export-sheet"[\s\S]*wiki-header-action/);
    expect(headerHtml).toMatch(/id="btn-dev-console"[\s\S]*wiki-header-action hidden md:inline-flex/);
    expect(headerHtml).toMatch(/id="btn-hotkeys-guide"[\s\S]*wiki-header-action hidden xl:inline-flex/);

    // 3. Ficha B sidebar drawer + desktop collapse + mobile-only section trigger
    expect(shellHtml).toContain('id="mobile-sidebar-backdrop"');
    expect(shellHtml).toContain("'is-mobile-open': $store.app.mobileSidebarOpen, 'is-desktop-collapsed': $store.app.desktopSidebarCollapsed");
    expect(shellHtml).toContain('data-mobile-open-sections="true"');
    expect(shellHtml).toMatch(/data-mobile-open-sections="true"[\s\S]*md:!hidden/);

    // 4. Responsive CSS rules collapse Ficha B grid on desktop toggle and convert sidebar to fixed drawer on <768px
    const wikiCss = readFileSync(resolve(process.cwd(), 'src/ui/styles/wiki-souls.css'), 'utf8');
    expect(wikiCss).toContain('#app-header .wiki-header-action');
    expect(wikiCss).toContain('#app[data-active-view="editor"][data-sheet-type="classic"] #app-sidebar.is-desktop-collapsed');
    expect(wikiCss).toContain('@media (max-width: 767px)');
    expect(wikiCss).toContain('#app[data-active-view="editor"][data-sheet-type="classic"] #app-sidebar.is-mobile-open');

    // 5. Navigation drawer state opens, toggles (mobile & desktop), and auto-closes mobile drawer on tab/view changes
    const nav = createNavigationMethods() as Record<string, any>;
    nav.scheduleSaveNavigationState = () => {};
    nav.saveNavigationState = () => {};
    nav._animateTabChange = () => {};
    nav.warmupTabs = () => {};

    expect(nav.desktopSidebarCollapsed).toBe(false);
    nav.toggleDesktopSidebar();
    expect(nav.desktopSidebarCollapsed).toBe(true);
    expect(localStorage.getItem('superficha_sidebar_collapsed')).toBe('1');
    nav.toggleDesktopSidebar();
    expect(nav.desktopSidebarCollapsed).toBe(false);
    expect(localStorage.getItem('superficha_sidebar_collapsed')).toBe('0');

    expect(nav.mobileSidebarOpen).toBe(false);
    nav.toggleMobileSidebar();
    expect(nav.mobileSidebarOpen).toBe(true);

    nav.setTab('mind');
    expect(nav.mobileSidebarOpen).toBe(false);

    nav.openMobileSidebar();
    expect(nav.mobileSidebarOpen).toBe(true);
    nav.openTierListView();
    expect(nav.mobileSidebarOpen).toBe(false);

    nav.openMobileSidebar();
    nav.openDashboardView();
    expect(nav.mobileSidebarOpen).toBe(false);

    nav.openMobileSidebar();
    nav.openSettingsView();
    expect(nav.mobileSidebarOpen).toBe(false);
  });

  it('provides Phase 2 mobile UX: touch-friendly Tier List sheets, lifted selection bar, and vertical modal layouts', () => {
    const shellHtml = renderAppShellHtml();
    const modalsHtml = renderModalsRootHtml();

    // 1. Tier List dropdowns act as mobile bottom sheets (<640px) and anchored popovers on desktop
    expect(shellHtml).toContain('fixed inset-x-3 bottom-[4.5rem] sm:bottom-auto sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-[280px]');
    expect(shellHtml).toContain('fixed inset-x-3 bottom-[4.5rem] sm:bottom-auto sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-64');

    // 2. Tier List multiselect bar sits above mobile bottom nav and wraps tier chips
    expect(shellHtml).toContain("bottom-[4.25rem] md:bottom-5");
    expect(shellHtml).toContain('flex flex-wrap items-center justify-center gap-1 shrink-0 max-w-full');

    // 3. Tier List board uses compact mobile monument width, touch-visible edit button, and hides drag resizers on <640px
    expect(shellHtml).toContain("'w-24 sm:w-44 md:w-52' : 'w-20 sm:w-36 md:w-40'");
    expect(shellHtml).toContain('opacity-75 sm:opacity-0 sm:group-hover:opacity-100');
    expect(shellHtml).toContain('tier-monument-resizer hidden sm:flex');
    expect(shellHtml).toContain('tier-monument-height-resizer hidden sm:flex');

    // 4. Appearance Studio caps preview height on mobile so controls scroll comfortably below
    expect(modalsHtml).toContain('flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden');
    expect(modalsHtml).toContain('max-h-[38vh] lg:max-h-none shrink-0 lg:shrink lg:col-span-7');

    // 5. Cropper, Theme Designer, and Custom Studio use mobile-safe viewport heights and widths
    expect(modalsHtml).toContain('h-[92dvh] md:h-[80vh]');
    expect(modalsHtml).toContain('max-h-[92dvh]');
    expect(shellHtml).toContain('w-72 max-w-[85vw]');
  });
});

