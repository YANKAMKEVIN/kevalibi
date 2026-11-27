import { describe, expect, it } from 'vitest';
import { CASES } from '../src/data/cases';
import { CAST, ROOMS } from '../src/data/hotel';
import { baseProblem, findEvidence, truthfulConstraints } from '../src/engine/casefile';
import { evaluate } from '../src/engine/constraints';
import { satisfies, solve } from '../src/engine/solver';
import type { CaseDef, Constraint } from '../src/engine/types';

function refs(c: Constraint): { s: string[]; r: string[]; t: number[] } {
  switch (c.k) {
    case 'at':
    case 'notAt':
      return { s: [c.s], r: [c.r], t: [c.t] };
    case 'oneOf':
      return { s: [c.s], r: c.rs, t: [c.t] };
    case 'with':
    case 'apart':
      return { s: [c.a, c.b], r: [], t: [c.t] };
    case 'alone':
      return { s: [c.s], r: [], t: [c.t] };
    case 'count':
      return { s: [], r: [c.r], t: [c.t] };
    case 'never':
    case 'visited':
      return { s: [c.s], r: [c.r], t: [] };
    case 'stayed':
    case 'moved':
      return { s: [c.s], r: [], t: [c.t1, c.t2] };
  }
}

const all = (c: CaseDef): Constraint[] => [
  ...c.facts.flatMap((f) => f.constraints),
  ...c.clues.flatMap((k) => k.constraints),
  ...c.statements.flatMap((s) => [...s.constraints, ...(s.lie?.corrected ?? [])]),
];

describe.each(CASES.map((c) => [c.title, c] as const))('Affaire « %s »', (_title, c) => {
  it('ne référence que des suspects, pièces et créneaux de l’affaire', () => {
    for (const s of c.suspects) expect(CAST[s], s).toBeDefined();
    for (const r of c.rooms) expect(ROOMS[r], r).toBeDefined();
    for (const k of all(c)) {
      const { s, r, t } = refs(k);
      for (const x of s) expect(c.suspects, JSON.stringify(k)).toContain(x);
      for (const x of r) expect(c.rooms, JSON.stringify(k)).toContain(x);
      for (const x of t) expect(x).toBeLessThan(c.times.length);
    }
    for (const k of c.clues) expect(c.rooms).toContain(k.room);
  });

  it('a des identifiants uniques et des prérequis existants', () => {
    const ids = [...c.facts, ...c.clues, ...c.statements, ...c.chats].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of [...c.clues, ...c.statements, ...c.chats]) {
      if (x.requires) expect(ids, x.id).toContain(x.requires);
    }
    expect(c.motives.map((m) => m.id)).toContain(c.motive);
  });

  it('a une solution cohérente avec toutes les pièces sincères', () => {
    const p = baseProblem(c, truthfulConstraints(c));
    expect(satisfies(p, c.solution)).toBe(true);
  });

  it("n'a qu'une seule solution une fois tous les mensonges démontés", () => {
    const r = solve(baseProblem(c, truthfulConstraints(c)), 2);
    expect(r.count).toBe(1);
    expect(r.solutions[0]).toEqual(c.solution);
  });

  it('désigne le coupable : seul avec la victime à l’heure du crime', () => {
    const present = c.suspects.filter((s) => c.solution[s]?.[c.murder.time] === c.murder.room);
    expect(present).toEqual([c.culprit]);
  });

  it('contient au moins un mensonge, porté par le coupable', () => {
    const lies = c.statements.filter((s) => s.lie);
    expect(lies.length).toBeGreaterThan(0);
    expect(lies.some((s) => s.speaker === c.culprit)).toBe(true);
  });

  it('chaque mensonge est faux dans la solution et vraiment démonté par chaque preuve', () => {
    for (const s of c.statements.filter((x) => x.lie)) {
      const falseSomewhere = s.constraints.some((k) => evaluate(k, c.solution, c.suspects) === 'violated');
      expect(falseSomewhere, s.id).toBe(true);
      for (const ev of s.lie!.brokenBy) {
        const e = findEvidence(c, ev);
        expect(e, ev).toBeDefined();
        const evc = e!.kind === 'statement' ? e!.item.constraints : e!.item.constraints;
        if (e!.kind === 'statement') expect(e!.item.lie, `${ev} doit être sincère`).toBeUndefined();
        const r = solve(baseProblem(c, [...evc, ...s.constraints]), 1);
        expect(r.count, `${ev} contre ${s.id}`).toBe(0);
      }
    }
  });

  it('les déclarations sincères sont vraies dans la solution', () => {
    for (const s of c.statements.filter((x) => !x.lie)) {
      for (const k of s.constraints) expect(evaluate(k, c.solution, c.suspects), s.id).toBe('ok');
    }
  });

  it('chaque créneau horaire de la solution est une pièce de l’affaire', () => {
    for (const s of c.suspects) {
      expect(c.solution[s]).toHaveLength(c.times.length);
      for (const r of c.solution[s]!) expect(c.rooms).toContain(r);
    }
  });
});
