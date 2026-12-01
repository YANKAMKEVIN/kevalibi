import { describe, expect, it } from 'vitest';
import { CASES } from '../src/data/cases';
import { guideRoom, guideStep } from '../src/engine/guide';
import { nextReward, performanceLine, VERDICT_TITLES, verdictTitle } from '../src/engine/praise';
import { discover, newProgress, startInvestigation } from '../src/engine/progress';

const clean = { wrongContests: 0, checks: 1, hints: 0, wrongAccusations: 0, lies: 2, clues: 7 };

describe('verdict : titres, exploit, suite', () => {
  it('propose 8 titres distincts', () => {
    expect(VERDICT_TITLES.length).toBe(8);
    expect(new Set(VERDICT_TITLES).size).toBe(8);
  });
  it('le titre varie d’une affaire et d’une partie à l’autre, et reste stable pour une même partie', () => {
    const seen = new Set<string>();
    for (const n of [1, 2, 3]) for (const s of [100, 92, 67, 40]) for (const k of [1, 2, 4]) seen.add(verdictTitle(n, s, k));
    expect(seen.size).toBeGreaterThanOrEqual(6);
    expect(verdictTitle(2, 92, 1)).toBe(verdictTitle(2, 92, 1));
    expect(new Set([1, 2, 3].map((n) => verdictTitle(n, 100, 1))).size).toBe(3);
  });
  it('la phrase nomme la performance réelle', () => {
    expect(performanceLine(clean)).toBe('Sans une seule erreur : 2 mensonges démontés et la chronologie exacte du premier coup.');
    expect(performanceLine({ ...clean, checks: 2 })).toContain('7 indices réunis');
    expect(performanceLine({ ...clean, checks: 4 })).toContain('en 4 vérifications');
    expect(performanceLine({ ...clean, hints: 1 })).toContain('1 relecture de vos notes');
    expect(performanceLine({ ...clean, wrongContests: 2 })).toContain('2 contestations ratées');
    expect(performanceLine({ ...clean, wrongAccusations: 1, wrongContests: 2 })).toContain('1 fausse accusation.');
    expect(performanceLine({ ...clean, lies: 1 })).toContain('1 mensonge démonté ');
  });
  it('la suite annonce la nuit ouverte, l’épilogue, et les points qui manquent pour la troisième étoile', () => {
    expect(nextReward(100, 'Le Bal des masques')).toBe('Nuit suivante ouverte : Le Bal des masques.');
    expect(nextReward(67, 'Le Bal des masques')).toBe('Nuit suivante ouverte : Le Bal des masques. Encore 18 points pour la troisième étoile.');
    expect(nextReward(90, null)).toContain('épilogue');
  });
});

describe('premier geste guidé', () => {
  const c = CASES[0]!;
  const fresh = startInvestigation(newProgress(c));
  it('la main désigne le lieu du crime, qui cache bien un indice', () => {
    expect(guideRoom(c, fresh)).toBe(c.murder.room);
    expect(guideStep(c, fresh)).toEqual({ kind: 'piece', room: c.murder.room });
    expect(c.clues.some((k) => k.room === c.murder.room)).toBe(true);
  });
  it('dans la pièce, elle désigne le premier indice à examiner', () => {
    const g = guideStep(c, fresh, c.murder.room);
    expect(g?.kind).toBe('indice');
    expect(c.clues.find((k) => g?.kind === 'indice' && k.id === g.clue)?.room).toBe(c.murder.room);
  });
  it('elle disparaît dès le premier indice trouvé, et ne revient pas dans les affaires suivantes', () => {
    const g = guideStep(c, fresh, c.murder.room);
    const after = discover(c, fresh, g?.kind === 'indice' ? g.clue : '');
    expect(after.discovered.length).toBe(1);
    expect(guideStep(c, after)).toBeNull();
    expect(guideStep(c, after, c.murder.room)).toBeNull();
    expect(guideStep(CASES[1]!, startInvestigation(newProgress(CASES[1]!)))).toBeNull();
  });
});
