import { describe, expect, it } from 'vitest';
import { evaluate, movementOk, emptyGrid } from '../src/engine/constraints';
import { solve } from '../src/engine/solver';
import type { Grid } from '../src/engine/types';

const S = ['a', 'b', 'c'];
const g = (rows: Record<string, (string | null)[]>): Grid => ({ ...emptyGrid(S, 2), ...rows });

describe('évaluation des contraintes', () => {
  it('at / notAt / oneOf', () => {
    const grid = g({ a: ['x', null] });
    expect(evaluate({ k: 'at', s: 'a', t: 0, r: 'x' }, grid, S)).toBe('ok');
    expect(evaluate({ k: 'at', s: 'a', t: 0, r: 'y' }, grid, S)).toBe('violated');
    expect(evaluate({ k: 'at', s: 'a', t: 1, r: 'y' }, grid, S)).toBe('unknown');
    expect(evaluate({ k: 'notAt', s: 'a', t: 0, r: 'x' }, grid, S)).toBe('violated');
    expect(evaluate({ k: 'oneOf', s: 'a', t: 0, rs: ['y', 'x'] }, grid, S)).toBe('ok');
    expect(evaluate({ k: 'oneOf', s: 'a', t: 0, rs: ['y'] }, grid, S)).toBe('violated');
  });

  it('with / apart', () => {
    const grid = g({ a: ['x', 'x'], b: ['x', 'y'] });
    expect(evaluate({ k: 'with', a: 'a', b: 'b', t: 0 }, grid, S)).toBe('ok');
    expect(evaluate({ k: 'with', a: 'a', b: 'b', t: 1 }, grid, S)).toBe('violated');
    expect(evaluate({ k: 'apart', a: 'a', b: 'b', t: 1 }, grid, S)).toBe('ok');
    expect(evaluate({ k: 'with', a: 'a', b: 'c', t: 1 }, grid, S)).toBe('unknown');
  });

  it('alone : violé dès qu’un autre partage la pièce, inconnu tant que des cases sont vides', () => {
    expect(evaluate({ k: 'alone', s: 'a', t: 0 }, g({ a: ['x', null], b: ['x', null] }), S)).toBe('violated');
    expect(evaluate({ k: 'alone', s: 'a', t: 0 }, g({ a: ['x', null], b: ['y', null] }), S)).toBe('unknown');
    expect(evaluate({ k: 'alone', s: 'a', t: 0 }, g({ a: ['x', null], b: ['y', null], c: ['z', null] }), S)).toBe('ok');
  });

  it('count : trop de monde ou plus assez de cases libres', () => {
    expect(evaluate({ k: 'count', r: 'x', t: 0, n: 1 }, g({ a: ['x', null], b: ['x', null] }), S)).toBe('violated');
    expect(evaluate({ k: 'count', r: 'x', t: 0, n: 2 }, g({ a: ['y', null], b: ['y', null] }), S)).toBe('violated');
    expect(evaluate({ k: 'count', r: 'x', t: 0, n: 0 }, g({ a: ['y', null], b: ['y', null], c: ['z', null] }), S)).toBe('ok');
    expect(evaluate({ k: 'count', r: 'x', t: 0, n: 1 }, g({ a: ['x', null] }), S)).toBe('unknown');
  });

  it('never / visited / stayed / moved', () => {
    const grid = g({ a: ['x', 'y'] });
    expect(evaluate({ k: 'never', s: 'a', r: 'x' }, grid, S)).toBe('violated');
    expect(evaluate({ k: 'never', s: 'a', r: 'z' }, grid, S)).toBe('ok');
    expect(evaluate({ k: 'visited', s: 'a', r: 'y' }, grid, S)).toBe('ok');
    expect(evaluate({ k: 'visited', s: 'a', r: 'z' }, grid, S)).toBe('violated');
    expect(evaluate({ k: 'visited', s: 'b', r: 'z' }, grid, S)).toBe('unknown');
    expect(evaluate({ k: 'stayed', s: 'a', t1: 0, t2: 1 }, grid, S)).toBe('violated');
    expect(evaluate({ k: 'moved', s: 'a', t1: 0, t2: 1 }, grid, S)).toBe('ok');
  });

  it('règle de déplacement entre pièces voisines', () => {
    const adj = { x: ['y'], y: ['x', 'z'], z: ['y'] };
    expect(movementOk({ a: ['x', 'y', 'z'] }, 'a', adj)).toBe('ok');
    expect(movementOk({ a: ['x', 'z'] }, 'a', adj)).toBe('violated');
    expect(movementOk({ a: ['x', 'x'] }, 'a', adj)).toBe('ok');
    expect(movementOk({ a: ['x', null] }, 'a', adj)).toBe('unknown');
  });
});

describe('solveur', () => {
  const base = { suspects: ['a', 'b'], rooms: ['x', 'y'], times: 1 };

  it('compte toutes les solutions sans contrainte', () => {
    expect(solve({ ...base, constraints: [] }, 10).count).toBe(4);
  });

  it('prouve l’unicité', () => {
    const r = solve({ ...base, constraints: [{ k: 'at', s: 'a', t: 0, r: 'x' }, { k: 'apart', a: 'a', b: 'b', t: 0 }] });
    expect(r.count).toBe(1);
    expect(r.solutions[0]).toEqual({ a: ['x'], b: ['y'] });
  });

  it('détecte une contradiction', () => {
    const r = solve({ ...base, constraints: [{ k: 'alone', s: 'a', t: 0 }, { k: 'with', a: 'a', b: 'b', t: 0 }] });
    expect(r.count).toBe(0);
  });

  it('respecte la règle de déplacement', () => {
    const r = solve(
      {
        suspects: ['a'],
        rooms: ['x', 'y', 'z'],
        times: 2,
        constraints: [{ k: 'at', s: 'a', t: 0, r: 'x' }, { k: 'moved', s: 'a', t1: 0, t2: 1 }],
        adjacency: { x: ['y'], y: ['x', 'z'], z: ['y'] },
      },
      5,
    );
    expect(r.count).toBe(1);
    expect(r.solutions[0]).toEqual({ a: ['x', 'y'] });
  });
});
