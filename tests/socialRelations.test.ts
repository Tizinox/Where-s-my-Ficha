import { describe, it, expect, vi } from 'vitest';
import { createSubmodelMethods } from '@features/characters/submodels.js';
import { createEmptyCharacter, ensureCharacterDefaults } from '@features/characters/schema.js';
import { renderTabSocial } from '@ui/tabs/tabSocial';

describe('Social Relations — mixed bond types, @ character linking, and editorial UI', () => {
  it('allows adding mixed bond categories (Aliado, Enemigo, Rival, Personalizado), reordering, and @-linking characters', () => {
    const hero: any = createEmptyCharacter();
    hero.id = 'char_hero';
    hero.basics.name = 'Yoru';

    const rivalChar: any = createEmptyCharacter();
    rivalChar.id = 'char_rival';
    rivalChar.basics.name = 'Kaelen';
    rivalChar.basics.title = 'Cazador de Sombras';

    const methods = createSubmodelMethods();
    const pushUndoSnapshot = vi.fn();
    const ctx: any = {
      ...methods,
      active: hero,
      activeId: hero.id,
      list: [hero, rivalChar],
      scheduleAutoSave: vi.fn(),
      pushUndoSnapshot,
    };

    // 1. Add multiple distinct bond types without being locked to the first choice
    const allyId = ctx.addRelation('Aliado');
    const enemyId = ctx.addRelation('Enemigo');
    const customId = ctx.addRelation('Personalizado');

    expect(hero.social.relations).toHaveLength(3);
    expect(hero.social.relations.map((r: any) => r.bondType)).toEqual(['Aliado', 'Enemigo', '']);

    // 2. Link a relation to an existing character sheet (@Kaelen)
    expect(ctx.linkRelationToCharacter(enemyId, rivalChar.id)).toBe(true);
    const linkedRel = hero.social.relations.find((r: any) => r.id === enemyId);
    expect(linkedRel.linkedCharId).toBe('char_rival');
    expect(linkedRel.name).toBe('Kaelen');

    // 3. ensureCharacterDefaults preserves linkedCharId and custom empty bondType
    const normalized = ensureCharacterDefaults(hero);
    expect(normalized.social.relations[1].linkedCharId).toBe('char_rival');
    expect(normalized.social.relations[2].bondType).toBe('');

    // 4. Reorder relations cleanly with undo snapshot
    ctx.moveRelation(1, 0);
    expect(hero.social.relations[0].id).toBe(enemyId);
    expect(hero.social.relations[1].id).toBe(allyId);
    expect(hero.social.relations[2].id).toBe(customId);
    expect(pushUndoSnapshot).toHaveBeenCalledWith('Reordenar relaciones');

    // 5. Unlinking keeps the text name intact while removing the sheet reference
    expect(ctx.unlinkRelationCharacter(enemyId)).toBe(true);
    expect(hero.social.relations[0].linkedCharId).toBe('');
    expect(hero.social.relations[0].name).toBe('Kaelen');
  });

  it('renders category picker menu, custom bond selector, always-available quick-add footer, and @ character mention UI', () => {
    const html = renderTabSocial();
    expect(html).toContain('data-add-relation-trigger="true"');
    expect(html).toContain('data-add-relation-menu="true"');
    expect(html).toContain('data-bond-type-trigger="true"');
    expect(html).toContain('data-bond-type-menu="true"');
    expect(html).toContain('data-relation-name-input="true"');
    expect(html).toContain('data-mention-trigger="true"');
    expect(html).toContain('data-mention-menu="true"');
    expect(html).toContain('data-linked-char-jump="true"');
    expect(html).toContain('data-unlink-char-btn="true"');
    expect(html).toContain('Añadir otro vínculo:');
    expect(html).not.toContain("'+ ' + (qType");
  });
});
