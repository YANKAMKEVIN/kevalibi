import { describe, expect, it } from 'vitest';
import { CASES } from '../src/data/cases';
import { newProgress, setCell } from '../src/engine/progress';
import {
  BACKUP_KEY, DEFAULT_SETTINGS, SAVE_KEY, SAVE_VERSION, defaultSave, isUnlocked, load, memoryStore, migrate,
  reset, sanitize, save,
} from '../src/save/save';

const C1 = CASES[0]!;

describe('sauvegarde', () => {
  it('démarre neuve quand rien n’est stocké', () => {
    const r = load(memoryStore());
    expect(r.source).toBe('neuve');
    expect(r.data).toEqual(defaultSave());
  });

  it('fait l’aller-retour sans perte', () => {
    const store = memoryStore();
    const d = defaultSave();
    let p = newProgress(C1);
    p = setCell(p, 'odile', 0, 'salon');
    d.progress[C1.id] = { ...p, discovered: ['v-c-cendre'] };
    d.best[C1.id] = 92;
    d.currentCase = C1.id;
    d.settings.music = 0.3;
    expect(save(store, d, 1234)).toBe(true);
    const r = load(store);
    expect(r.source).toBe('principale');
    expect(r.data.savedAt).toBe(1234);
    expect(r.data.progress[C1.id]!.grid.odile![0]).toBe('salon');
    expect(r.data.progress[C1.id]!.discovered).toEqual(['v-c-cendre']);
    expect(r.data.best[C1.id]).toBe(92);
    expect(r.data.settings.music).toBe(0.3);
  });

  it('se rabat sur la copie de secours si la principale est corrompue', () => {
    const store = memoryStore();
    const d = defaultSave();
    d.best[C1.id] = 70;
    save(store, d);
    save(store, { ...d, best: { [C1.id]: 80 } });
    expect(store.getItem(BACKUP_KEY)).toContain('70');
    store.setItem(SAVE_KEY, '{ceci n’est pas du JSON');
    const r = load(store);
    expect(r.source).toBe('secours');
    expect(r.data.best[C1.id]).toBe(70);
  });

  it('ne remplace pas la copie de secours par une principale corrompue', () => {
    const store = memoryStore();
    save(store, defaultSave());
    save(store, defaultSave());
    store.setItem(SAVE_KEY, 'corrompu');
    save(store, defaultSave());
    expect(() => JSON.parse(store.getItem(BACKUP_KEY)!)).not.toThrow();
  });

  it('migre une sauvegarde v1', () => {
    const v1 = {
      version: 1,
      settings: { music: 0.2 },
      cases: { valse: { phase: 'enquete', discovered: ['v-c-cendre'], checks: 3 } },
      best: {},
      currentCase: 'valse',
    };
    const m = migrate(v1);
    expect(m.version).toBe(SAVE_VERSION);
    const d = sanitize(v1);
    expect(d.progress.valse!.discovered).toEqual(['v-c-cendre']);
    expect(d.progress.valse!.hints).toBe(0);
    expect(d.settings.textSpeed).toBe('normale');
    expect(d.settings.music).toBe(0.2);
  });

  it('refuse une sauvegarde d’une version future', () => {
    expect(() => sanitize({ version: 99 })).toThrow();
    const store = memoryStore({ [SAVE_KEY]: JSON.stringify({ version: 99 }) });
    expect(load(store).source).toBe('neuve');
  });

  it('nettoie les valeurs absurdes', () => {
    const d = sanitize({
      version: 2,
      settings: { music: 7, sfx: 'fort', textSpeed: 'turbo', reduceMotion: 'oui' },
      progress: {
        valse: {
          phase: 'resolue',
          score: null,
          grid: { odile: ['salon', 'cave', 42], inconnu: ['bar'] },
          discovered: ['v-c-cendre', 'v-c-cendre', 'faux', 3],
          locked: ['odile', 'personne'],
          checks: -5,
        },
        fantome: { phase: 'enquete' },
      },
      best: { valse: 400, fantome: 10 },
      currentCase: 'fantome',
    });
    expect(d.settings).toEqual({ ...DEFAULT_SETTINGS, music: 1 });
    const p = d.progress.valse!;
    expect(p.grid.odile).toEqual(['salon', null, null]);
    expect(p.grid.inconnu).toBeUndefined();
    expect(p.discovered).toEqual(['v-c-cendre']);
    expect(p.locked).toEqual([]); // ligne incomplète : verrou retiré
    expect(p.checks).toBe(0);
    expect(p.phase).toBe('enquete'); // « résolue » sans score : incohérent
    expect(d.progress.fantome).toBeUndefined();
    expect(d.best).toEqual({ valse: 100 });
    expect(d.currentCase).toBeNull();
  });

  it('survit à un stockage qui refuse d’écrire', () => {
    const store = { getItem: () => null, setItem: () => { throw new Error('plein'); }, removeItem: () => {} };
    expect(save(store, defaultSave())).toBe(false);
  });

  it('efface tout', () => {
    const store = memoryStore();
    save(store, defaultSave());
    save(store, defaultSave());
    reset(store);
    expect(store.getItem(SAVE_KEY)).toBeNull();
    expect(store.getItem(BACKUP_KEY)).toBeNull();
  });

  it('débloque les affaires dans l’ordre', () => {
    const d = defaultSave();
    expect(isUnlocked(d, 'valse')).toBe(true);
    expect(isUnlocked(d, 'concierge')).toBe(false);
    d.best.valse = 80;
    expect(isUnlocked(d, 'concierge')).toBe(true);
    expect(isUnlocked(d, 'observatoire')).toBe(false);
    expect(isUnlocked(d, 'inexistante')).toBe(false);
  });
});
