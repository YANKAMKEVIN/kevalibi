import { describe, expect, it } from 'vitest';
import { CASES } from '../src/data/cases';
import { availableClues, findConflicts, presentAtMurder } from '../src/engine/casefile';
import {
  accuse, boardSolved, checkBoard, clearUnlocked, contest, discover, gridComplete, meet, newProgress,
  presentableEvidence, setCell, startInvestigation, unlockedSet, type CaseProgress,
} from '../src/engine/progress';
import { computeScore, rankFor, starsFor } from '../src/engine/scoring';
import type { CaseDef } from '../src/engine/types';

const [C1, C2, C3] = CASES as [CaseDef, CaseDef, CaseDef];

function fillSolution(c: CaseDef, p: CaseProgress): CaseProgress {
  let q = p;
  for (const s of c.suspects) c.solution[s]!.forEach((r, t) => (q = setCell(q, s, t, r)));
  return q;
}

/** Joue une affaire parfaitement : tous les indices, tous les mensonges démontés. */
function playPerfect(c: CaseDef): CaseProgress {
  let p = startInvestigation(newProgress(c));
  for (const s of c.suspects) p = meet(p, s);
  for (let i = 0; i < 3; i++) for (const k of c.clues) p = discover(c, p, k.id);
  for (const s of c.statements.filter((x) => x.lie)) {
    const r = contest(c, p, s.id, s.lie!.brokenBy[0]!);
    expect(r.ok, s.id).toBe(true);
    p = r.progress;
  }
  p = fillSolution(c, p);
  p = checkBoard(c, p).progress;
  return p;
}

describe('progression d’une affaire', () => {
  it('démarre en briefing avec une grille vide', () => {
    const p = newProgress(C1);
    expect(p.phase).toBe('briefing');
    expect(gridComplete(C1, p)).toBe(false);
    expect(startInvestigation(p).phase).toBe('enquete');
  });

  it('découvre un indice une seule fois et ignore les identifiants inconnus', () => {
    let p = newProgress(C1);
    p = discover(C1, p, 'v-c-cendre');
    p = discover(C1, p, 'v-c-cendre');
    p = discover(C1, p, 'inexistant');
    expect(p.discovered).toEqual(['v-c-cendre']);
  });

  it('n’autorise à présenter que des pièces connues', () => {
    let p = newProgress(C1);
    expect(presentableEvidence(C1, p)).not.toContain('v-c-cendre');
    p = discover(C1, p, 'v-c-cendre');
    p = meet(p, 'lucien');
    const ev = presentableEvidence(C1, p);
    expect(ev).toContain('v-c-cendre');
    expect(ev).toContain('v-s-lucien-22');
    expect(ev).not.toContain('v-s-odile-22');
  });

  it('une mauvaise contestation coûte, une bonne démonte le mensonge', () => {
    let p = meet(newProgress(C1), 'brassac');
    p = discover(C1, p, 'v-c-programme');
    const bad = contest(C1, p, 'v-s-brassac', 'v-c-programme');
    expect(bad.ok).toBe(false);
    expect(bad.progress.wrongContests).toBe(1);
    p = discover(C1, bad.progress, 'v-c-cendre');
    const good = contest(C1, p, 'v-s-brassac', 'v-c-cendre');
    expect(good.ok).toBe(true);
    expect(good.progress.broken).toContain('v-s-brassac');
    expect(unlockedSet(C1, good.progress).has('v-s-brassac')).toBe(true);
    // Contester à nouveau n'a plus d'effet.
    expect(contest(C1, good.progress, 'v-s-brassac', 'v-c-cendre').ok).toBe(false);
  });

  it('contester une déclaration sincère est une erreur', () => {
    let p = meet(newProgress(C1), 'odile');
    p = discover(C1, p, 'v-c-cendre');
    const r = contest(C1, p, 'v-s-odile-22', 'v-c-cendre');
    expect(r.ok).toBe(false);
    expect(r.progress.wrongContests).toBe(1);
  });

  it('refuse une pièce non découverte sans pénalité', () => {
    const p = meet(newProgress(C1), 'brassac');
    const r = contest(C1, p, 'v-s-brassac', 'v-c-cendre');
    expect(r.ok).toBe(false);
    expect(r.progress.wrongContests).toBe(0);
  });

  it('vérifie la chronologie ligne par ligne et verrouille les lignes justes', () => {
    let p = startInvestigation(newProgress(C1));
    p = setCell(p, 'odile', 0, 'salon');
    p = setCell(p, 'odile', 1, 'salon');
    p = setCell(p, 'odile', 2, 'hall');
    p = setCell(p, 'lucien', 0, 'bar');
    const r = checkBoard(C1, p);
    expect(r.newlyLocked).toEqual(['odile']);
    expect(r.progress.checks).toBe(1);
    // Une ligne verrouillée ne bouge plus.
    const q = setCell(r.progress, 'odile', 0, 'bar');
    expect(q.grid.odile![0]).toBe('salon');
    const cleared = clearUnlocked(q);
    expect(cleared.grid.odile).toEqual(['salon', 'salon', 'hall']);
    expect(cleared.grid.lucien).toEqual([null, null, null]);
  });

  it('ignore les cases hors grille', () => {
    const p = newProgress(C1);
    expect(setCell(p, 'odile', 9, 'salon')).toBe(p);
    expect(setCell(p, 'personne', 0, 'salon')).toBe(p);
  });

  it('repère les contradictions avec les pièces sûres, pas avec les témoignages', () => {
    let p = newProgress(C1);
    p = discover(C1, p, 'v-c-ardoise');
    p = setCell(p, 'brassac', 0, 'salon');
    const conf = findConflicts(C1, p.grid, p.discovered, p.broken);
    expect(conf.some((x) => x.evidenceId === 'v-c-ardoise' && x.cells.includes('brassac|0'))).toBe(true);
    // Brassac au bar à 22 h (son mensonge) n'est pas signalé tant qu'on ne l'a pas démonté.
    p = setCell(p, 'brassac', 1, 'bar');
    expect(findConflicts(C1, p.grid, p.discovered, p.broken).some((x) => x.cells.includes('brassac|1'))).toBe(false);
  });

  it('signale les déplacements impossibles quand les couloirs sont dans le noir', () => {
    let p = newProgress(C3);
    p = setCell(p, 'rosa', 0, 'serre');
    p = setCell(p, 'rosa', 1, 'biblio');
    const conf = findConflicts(C3, p.grid, [], []);
    expect(conf.some((x) => x.cells.includes('rosa|1'))).toBe(true);
  });

  it('un indice à prérequis reste caché tant que le prérequis manque', () => {
    const c: CaseDef = { ...C1, clues: [...C1.clues, { id: 'z', room: 'bar', title: 'z', text: 'z', icon: 'cle', constraints: [], requires: 'v-s-brassac' }] };
    let p = newProgress(c);
    expect(availableClues(c, 'bar', unlockedSet(c, p)).map((k) => k.id)).not.toContain('z');
    expect(discover(c, p, 'z').discovered).not.toContain('z');
    p = { ...p, broken: ['v-s-brassac'] };
    expect(availableClues(c, 'bar', unlockedSet(c, p)).map((k) => k.id)).toContain('z');
  });

  it('refuse l’accusation tant que la chronologie n’est pas confirmée', () => {
    const p = startInvestigation(newProgress(C1));
    const r = accuse(C1, p, 'brassac', 'dette');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('chronologie');
  });
});

describe.each([C1, C2, C3].map((c) => [c.title, c] as const))('partie parfaite : %s', (_t, c) => {
  it('se résout avec le score maximal', () => {
    const p = playPerfect(c);
    expect(boardSolved(c, p)).toBe(true);
    expect(presentAtMurder(c, p.grid)).toEqual([c.culprit]);
    const r = accuse(c, p, c.culprit, c.motive);
    expect(r.ok).toBe(true);
    expect(r.progress.phase).toBe('resolue');
    expect(r.progress.score).toBe(100);
  });

  it('pénalise une fausse accusation puis accepte la bonne', () => {
    const p = playPerfect(c);
    const innocent = c.suspects.find((s) => s !== c.culprit)!;
    const wrong = accuse(c, p, innocent, c.motive);
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) expect(wrong.reason).toBe('coupable');
    const badMotive = c.motives.find((m) => m.id !== c.motive)!;
    const wrong2 = accuse(c, wrong.progress, c.culprit, badMotive.id);
    expect(wrong2.ok).toBe(false);
    if (!wrong2.ok) expect(wrong2.reason).toBe('mobile');
    const ok = accuse(c, wrong2.progress, c.culprit, c.motive);
    expect(ok.ok).toBe(true);
    expect(ok.progress.score).toBe(50);
  });
});

describe('score', () => {
  it('applique les pénalités et reste borné', () => {
    expect(computeScore({ wrongContests: 0, checks: 2, hints: 0, wrongAccusations: 0 })).toBe(100);
    expect(computeScore({ wrongContests: 1, checks: 3, hints: 1, wrongAccusations: 0 })).toBe(82);
    expect(computeScore({ wrongContests: 50, checks: 50, hints: 50, wrongAccusations: 9 })).toBe(10);
  });

  it('attribue étoiles et rangs', () => {
    expect(starsFor(100)).toBe(3);
    expect(starsFor(70)).toBe(2);
    expect(starsFor(20)).toBe(1);
    expect(rankFor(100)).toBe('Limier légendaire');
    expect(rankFor(10)).toBe('Détective du dimanche');
  });
});
