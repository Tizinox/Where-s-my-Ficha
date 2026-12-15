import { describe, it, expect, vi, beforeEach } from 'vitest';
import Alpine from 'alpinejs';
import { createSubmodelMethods } from '@features/characters/submodels.js';
import { ensureCharacterDefaults } from '@features/characters/schema.js';
import { createNavigationMethods } from '@app/navigation.js';
import { registerCyberColorPicker } from '@core/ui/cyberColorPicker.js';
import { renderTabSkills } from '@ui/tabs/tabSkills';
import { renderTabWeapons } from '@ui/tabs/tabWeapons';
import { isValidImageFile, isAnimatedWebpFile, isAnimatedImageFile, inferImageMime } from '@core/media/imageCompressor.js';

function createMockCharStore() {
  const toast = vi.fn();
  Alpine.store('app', { toast });
  (window as any).Alpine = Alpine;

  const methods = createSubmodelMethods();
  const store: any = {
    active: {
      id: 'char-1',
      isLocked: false,
      skills: [],
      weapons: [],
    },
    scheduleAutoSave: vi.fn(),
    pushUndoSnapshot: vi.fn(),
    undo: vi.fn(),
    ...methods,
  };
  return { store, toast };
}

describe('Skills & Arsenal audit fixes and UX parity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reorders skills and weapons accurately by ID (immune to filtered indices) and cleans orphan linkedSkillId', () => {
    const { store } = createMockCharStore();

    const s1 = store.addSkill('active');
    const s2 = store.addSkill('passive');
    const s3 = store.addSkill('active');

    // Reorder by ID: move s3 before s1
    store.reorderSkillsById(s3, s1);
    expect(store.active.skills.map((s: any) => s.id)).toEqual([s3, s1, s2]);

    // Move s2 up by 1 using real index
    store.moveSkillById(s2, -1);
    expect(store.active.skills.map((s: any) => s.id)).toEqual([s3, s2, s1]);

    // Link a weapon to s2, then delete s2 -> weapon.linkedSkillId must be cleared
    const w1 = store.addWeapon();
    const w2 = store.addWeapon();
    const w3 = store.addWeapon();
    store.active.weapons[0].linkedSkillId = s2;

    store.removeSkill(s2);
    expect(store.active.skills.map((s: any) => s.id)).toEqual([s3, s1]);
    expect(store.active.weapons[0].linkedSkillId).toBe('');

    // Reorder weapons by ID & moveWeaponById
    store.reorderWeaponsById(w3, w1);
    expect(store.active.weapons.map((w: any) => w.id)).toEqual([w3, w1, w2]);
    store.moveWeaponById(w2, -1);
    expect(store.active.weapons.map((w: any) => w.id)).toEqual([w3, w2, w1]);
  });

  it('blocks skill and weapon mutations when active character isLocked', () => {
    const { store, toast } = createMockCharStore();
    const s1 = store.addSkill('active');
    const w1 = store.addWeapon();

    store.active.isLocked = true;

    expect(store.addSkill('passive')).toBeUndefined();
    expect(store.duplicateSkill(s1)).toBeUndefined();
    store.removeSkill(s1);
    expect(store.active.skills).toHaveLength(1);

    expect(store.addWeapon()).toBeUndefined();
    expect(store.duplicateWeapon(w1)).toBeUndefined();
    store.removeWeapon(w1);
    expect(store.active.weapons).toHaveLength(1);

    expect(toast).toHaveBeenCalledWith('Ficha protegida contra edición.', 'warning');
  });

  it('templates clean duplicate center buttons, remove extra +, fix dynamic lucide icons, and align parity', () => {
    const skillsHtml = renderTabSkills();
    const weaponsHtml = renderTabWeapons();

    // No duplicate class="space-y-6" on skills root
    expect(skillsHtml.match(/class="space-y-6"/g)?.length).toBe(1);
    // Counter pill & arrows parity on Skills
    expect(skillsHtml).toContain("habilidad' : 'habilidades'");
    expect(skillsHtml).toContain('moveSkillById(skill.id, -1)');
    expect(skillsHtml).toContain('reorderSkillsById(this.draggedId, targetId)');
    // Strips leading # on Skill tags
    expect(skillsHtml).toContain(".replace(/^#+/, '')");
    // Multiline textareas for condicion & drawback
    expect(skillsHtml).toContain('x-model="skill.condicion"');
    expect(skillsHtml).toMatch(/<textarea[^>]*x-model="skill\.condicion"/);
    expect(skillsHtml).toMatch(/<textarea[^>]*x-model="skill\.drawback"/);
    // Static Lucide icons (no dynamic :data-lucide) & compact image controls
    expect(skillsHtml).not.toContain(':data-lucide=');
    expect(skillsHtml).toContain('data-lucide="minimize-2"');
    expect(skillsHtml).toContain('data-lucide="maximize-2"');
    // Only top + Pasiva / + Activa buttons (no duplicate center buttons)
    expect(skillsHtml.match(/onAddSkill\('passive'\)/g)?.length).toBe(1);
    expect(skillsHtml.match(/onAddSkill\('active'\)/g)?.length).toBe(1);

    // Weapons: no double "+ + Añadir Arma / Artefacto", only 1 top button
    expect(weaponsHtml).not.toContain('+ Añadir Arma / Artefacto');
    expect(weaponsHtml).toContain('<span>Añadir Arma / Artefacto</span>');
    expect(weaponsHtml.match(/@click="onAddWeapon\(\)"/g)?.length).toBe(1);
    // Custom rarities supported in filter & ID-based reorder
    expect(weaponsHtml).toContain('availableRarities');
    expect(weaponsHtml).toContain('reorderWeaponsById(this.draggedId, targetId)');
    expect(weaponsHtml).toContain('moveWeaponById(weapon.id, -1)');
    // Multiline textarea for properties & static Lucide icons
    expect(weaponsHtml).toMatch(/<textarea[^>]*x-model="weapon\.properties"/);
    expect(weaponsHtml).not.toContain(':data-lucide=');
    // Name & Type placed above the 2-column grid (identity first)
    const nameIdx = weaponsHtml.indexOf('x-model="weapon.name"');
    const mediaIdx = weaponsHtml.indexOf('Demostración Visual');
    expect(nameIdx).toBeGreaterThan(-1);
    expect(mediaIdx).toBeGreaterThan(nameIdx);

    // Weapon aura color uses CyberColorPicker modal (no native <input type="color">) and CSS custom vars
    expect(weaponsHtml).not.toContain('type="color"');
    expect(weaponsHtml).toContain('id="weapon-color-picker-modal"');
    expect(weaponsHtml).toContain('openWeaponColorPicker(weapon.id)');
    expect(weaponsHtml).toContain('--weapon-accent-color:');
    expect(weaponsHtml).toContain('--weapon-border-hover-color:');
  });

  it('persists weapon rarityColor via setWeaponRarityColor and respects isLocked', () => {
    const { store } = createMockCharStore();
    const wId = store.addWeapon();

    expect(store.setWeaponRarityColor(wId, '#ff00aa')).toBe(true);
    expect(store.active.weapons[0].rarityColor).toBe('#ff00aa');
    expect(store.scheduleAutoSave).toHaveBeenCalled();

    // Reset back to Auto ('')
    expect(store.setWeaponRarityColor(wId, '')).toBe(true);
    expect(store.active.weapons[0].rarityColor).toBe('');

    // Blocked when locked
    store.active.isLocked = true;
    expect(store.setWeaponRarityColor(wId, '#00ff00')).toBe(false);
    expect(store.active.weapons[0].rarityColor).toBe('');
  });

  it('interactive weapon CyberColorPicker modal updates color without snapping back and applies to weapon', async () => {
    const { store } = createMockCharStore();
    const wId = store.addWeapon();
    store.active.weapons[0].name = 'Excalibur';
    store.active.weapons[0].rarityColor = '#ffffff';

    Alpine.store('characters', store);
    Alpine.store('app', {
      currentTab: 'weapons',
      toast: vi.fn(),
      rarityColors: { Común: '#9ca3af' },
      getWeaponRarityColor: (w: any) => (w?.rarityColor?.trim() ? w.rarityColor.trim() : '#9ca3af'),
      hexToRgba: (hex: string, a = 0.2) => `rgba(0,0,0,${a})`,
    });
    Alpine.store('settings', { accentColor: '#00f0ff' });
    registerCyberColorPicker(Alpine);

    const host = document.createElement('div');
    host.innerHTML = renderTabWeapons();
    document.body.appendChild(host);

    try {
      Alpine.initTree(host);
      await new Promise((r) => setTimeout(r, 20));

      const rootEl = host.querySelector('[data-tab-section="weapons"]') as HTMLElement;
      const rootData = (Alpine as any).$data(rootEl);
      rootData.openWeaponColorPicker(wId);
      await new Promise((r) => setTimeout(r, 20));

      const pickerEl = host.querySelector('#weapon-color-picker-modal .cyber-color-popover') as HTMLElement;
      const pickerData = (Alpine as any).$data(pickerEl);

      // Initially synced to weapon's current #ffffff
      expect(pickerData.currentHex).toBe('#ffffff');
      expect(pickerData.isOpen).toBe(true);

      // Selecting a new color via swatch / HSV MUST stay changed (regression for x-effect snap-back bug)
      pickerData.setFromHex('#ff0000', true);
      await new Promise((r) => setTimeout(r, 20));
      expect(pickerData.currentHex).toBe('#ff0000');
      expect(pickerData.hexInput).toBe('#FF0000');

      // Dragging HSV also stays changed
      pickerData.updateFromHsv(200, 80, 90, 'sv');
      await new Promise((r) => setTimeout(r, 20));
      expect(pickerData.currentHex).not.toBe('#ffffff');
      const chosenHex = pickerData.currentHex;

      // Clicking Apply saves color to weapon and closes modal
      pickerData.applyColor();
      await new Promise((r) => setTimeout(r, 20));
      expect(store.active.weapons[0].rarityColor).toBe(chosenHex);
      expect(rootData.colorPickerWeaponId).toBeNull();
      expect(pickerData.isOpen).toBe(false);
    } finally {
      host.remove();
    }
  });

  it('normalizes 5 skill types and weapon equipState / quantity in schema', () => {
    const normalized = ensureCharacterDefaults({
      name: 'Tester',
      skills: [
        { id: 's1', type: 'active', title: 'Slash' },
        { id: 's2', type: 'passive', title: 'Iron Skin' },
        { id: 's3', type: 'ultimate', title: 'Nova' },
        { id: 's4', type: 'reaction', title: 'Parry' },
        { id: 's5', type: 'transformation', title: 'Awaken' },
        { id: 's6', type: 'invalid-type', title: 'Fallback' },
      ],
      weapons: [
        { id: 'w1', name: 'Katana', equipState: 'equipped', quantity: 1 },
        { id: 'w2', name: 'Kunai', equipState: 'secondary', quantity: 12.8 },
        { id: 'w3', name: 'Relic', equipState: 'stored', quantity: 0 },
        { id: 'w4', name: 'Bad', equipState: 'unknown', quantity: -4 },
      ],
    });

    expect(normalized.skills.map((s: any) => s.type)).toEqual([
      'active',
      'passive',
      'ultimate',
      'reaction',
      'transformation',
      'active',
    ]);

    expect(normalized.weapons.map((w: any) => ({ equipState: w.equipState, quantity: w.quantity }))).toEqual([
      { equipState: 'equipped', quantity: 1 },
      { equipState: 'secondary', quantity: 12 },
      { equipState: 'stored', quantity: null },
      { equipState: '', quantity: null },
    ]);
  });

  it('supports high-value Skills & Arsenal features: 5 types, collapsed stats, equipState, quantity, and bidirectional jump-to-card', async () => {
    const skillsHtml = renderTabSkills();
    const weaponsHtml = renderTabWeapons();

    // 5 skill types in select without adding extra top buttons
    expect(skillsHtml).toContain('<option value="ultimate">Definitiva</option>');
    expect(skillsHtml).toContain('<option value="reaction">Reacción</option>');
    expect(skillsHtml).toContain('<option value="transformation">Transformación</option>');
    expect(skillsHtml.match(/@click="onAddSkill\(/g)?.length).toBe(2);
    // Collapsed micro-stats & linked weapon jump
    expect(skillsHtml).toContain('Coste:');
    expect(skillsHtml).toContain('getLinkedWeapons(skill.id)');
    expect(skillsHtml).toContain('$store.app.focusWeaponById(lw.id)');
    expect(skillsHtml).toContain(":id=\"'skill-card-' + skill.id\"");

    // Arsenal equipState, quantity, Equipadas filter & direct jump to skill
    expect(weaponsHtml).toContain('x-model="weapon.equipState"');
    expect(weaponsHtml).toContain('updateWeaponQuantity(weapon');
    expect(weaponsHtml).toContain('Equipadas');
    expect(weaponsHtml).toContain('$store.app.focusSkillById(weapon.linkedSkillId)');
    expect(weaponsHtml).toContain(":id=\"'weapon-card-' + weapon.id\"");

    // Interactive bidirectional focus jump test
    const { store } = createMockCharStore();
    const sId = store.addSkill('ultimate');
    store.active.skills[0].title = 'Final Flash';
    store.active.skills[0].cost = '50 MP';
    const wId = store.addWeapon();
    store.active.weapons[0].name = 'Plasma Gauntlet';
    store.active.weapons[0].equipState = 'equipped';
    store.active.weapons[0].quantity = 2;
    store.active.weapons[0].linkedSkillId = sId;

    const nav = createNavigationMethods();
    const appStore: any = {
      ...nav,
      currentTab: 'weapons',
      toast: vi.fn(),
    };
    expect(appStore.getSkillTypeLabel('ultimate')).toBe('Definitiva');
    expect(appStore.getSkillTypeLabel('reaction')).toBe('Reacción');
    expect(appStore.getSkillTypeLabel('transformation')).toBe('Transformación');

    Alpine.store('characters', store);
    Alpine.store('app', appStore);
    Alpine.store('settings', { accentColor: '#00f0ff', secondaryColor: '#ff0077' });
    registerCyberColorPicker(Alpine);

    const host = document.createElement('div');
    host.innerHTML = skillsHtml + weaponsHtml;
    document.body.appendChild(host);

    try {
      Alpine.initTree(host);
      await new Promise((r) => setTimeout(r, 20));

      const skillsRoot = host.querySelector('[data-tab-section="skills"]') as HTMLElement;
      const weaponsRoot = host.querySelector('[data-tab-section="weapons"]') as HTMLElement;
      const skillsData = (Alpine as any).$data(skillsRoot);
      const weaponsData = (Alpine as any).$data(weaponsRoot);

      // Skills shows linked weapon
      expect(skillsData.getLinkedWeapons(sId)).toHaveLength(1);
      expect(skillsData.getLinkedWeapons(sId)[0].id).toBe(wId);

      // Collapse skill and set a blocking filter, then jump from Arsenal -> Skill
      skillsData.collapsedMap = { [sId]: true };
      skillsData.typeFilter = 'passive';
      Alpine.store('app').focusSkillById(sId);
      await new Promise((r) => setTimeout(r, 20));

      expect((Alpine.store('app') as any).currentTab).toBe('skills');
      expect(skillsData.typeFilter).toBe('all');
      expect(skillsData.isSkillCollapsed(store.active.skills[0])).toBe(false);
      expect(skillsData.highlightedSkillId).toBe(sId);

      // Collapse weapon and set blocking filter, then jump from Skill -> Weapon
      weaponsData.collapsedWeapons = { [wId]: true };
      weaponsData.searchQuery = 'zzzz-no-match';
      Alpine.store('app').focusWeaponById(wId);
      await new Promise((r) => setTimeout(r, 20));

      expect((Alpine.store('app') as any).currentTab).toBe('weapons');
      expect(weaponsData.searchQuery).toBe('');
      expect(weaponsData.isWeaponCollapsed(store.active.weapons[0])).toBe(false);
      expect(weaponsData.highlightedWeaponId).toBe(wId);

      // Equipadas filter & quantity helper
      expect(weaponsData.equippedCount).toBe(1);
      weaponsData.equipFilter = 'equipped';
      expect(weaponsData.filteredWeapons).toHaveLength(1);
      weaponsData.updateWeaponQuantity(store.active.weapons[0], '5');
      expect(store.active.weapons[0].quantity).toBe(5);
      weaponsData.updateWeaponQuantity(store.active.weapons[0], '');
      expect(store.active.weapons[0].quantity).toBeNull();
    } finally {
      host.remove();
    }
  });

  it('supports GIF and static/animated WebP files (even with empty Windows MIME) without collapsing Skills/Weapons media frames', async () => {
    // 1. Windows empty-MIME fallback for .webp and .gif
    const webpEmptyMime = new File([new Uint8Array([0x52, 0x49, 0x46, 0x46])], 'anim.webp', { type: '' });
    const gifEmptyMime = new File([new Uint8Array([0x47, 0x49, 0x46, 0x38])], 'attack.gif', { type: '' });
    expect(isValidImageFile(webpEmptyMime)).toBe(true);
    expect(isValidImageFile(gifEmptyMime)).toBe(true);
    expect(inferImageMime(webpEmptyMime)).toBe('image/webp');
    expect(inferImageMime(gifEmptyMime)).toBe('image/gif');

    // 2. Animated WebP detection via RIFF/WEBP VP8X animation flag (0x02 at byte 20)
    const animWebpHeader = new Uint8Array(24);
    // "RIFF" .... "WEBP" "VP8X"
    animWebpHeader.set([0x52, 0x49, 0x46, 0x46, 0x20, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x58], 0);
    animWebpHeader[20] = 0x02; // Animation bit ON
    const animatedWebp = new File([animWebpHeader], 'slash.webp', { type: 'image/webp' });
    expect(await isAnimatedWebpFile(animatedWebp)).toBe(true);
    expect(await isAnimatedImageFile(animatedWebp)).toBe(true);

    // Static WebP (VP8X without animation bit) must remain static
    const staticWebpHeader = new Uint8Array(animWebpHeader);
    staticWebpHeader[20] = 0x10; // Alpha only, no animation
    const staticWebp = new File([staticWebpHeader], 'sword.webp', { type: 'image/webp' });
    expect(await isAnimatedWebpFile(staticWebp)).toBe(false);
    expect(await isAnimatedImageFile(staticWebp)).toBe(false);

    // 3. Skills & Weapons templates wrap loaded media in `absolute inset-0` (prevents 0px collapse on GIFs) & accept .webp/.gif
    const skillsHtml = renderTabSkills();
    const weaponsHtml = renderTabWeapons();
    expect(skillsHtml).toContain('accept="image/*,image/webp,image/gif,.webp,.gif"');
    expect(weaponsHtml).toContain('accept="image/*,image/webp,image/gif,.webp,.gif"');
    expect(skillsHtml).toContain('x-show="skill.imageDataUrl" class="absolute inset-0 w-full h-full overflow-hidden"');
    expect(weaponsHtml).toContain('x-show="weapon.imageDataUrl" class="absolute inset-0 w-full h-full overflow-hidden"');
  });
});
