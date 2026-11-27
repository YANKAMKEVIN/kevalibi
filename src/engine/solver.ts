import { evaluate, movementOk, emptyGrid, cloneGrid, suspectsOf, timesOf } from './constraints';
import type { Constraint, Grid, RoomId, SuspectId } from './types';

export interface Problem {
  suspects: SuspectId[];
  rooms: RoomId[];
  times: number;
  constraints: Constraint[];
  /** Adjacence des pièces quand la règle de déplacement s'applique. */
  adjacency?: Record<RoomId, RoomId[]>;
}

export interface SolveResult {
  count: number;
  solutions: Grid[];
}

/**
 * Solveur par retour arrière avec propagation simple (domaines unaires).
 * Il compte les solutions jusqu'à `limit` : suffisant pour prouver l'unicité.
 */
export function solve(p: Problem, limit = 2): SolveResult {
  const { suspects, rooms, times, constraints, adjacency } = p;

  // Domaines initiaux réduits par les contraintes unaires.
  const domains: Record<string, RoomId[]> = {};
  for (const s of suspects) {
    for (let t = 0; t < times; t++) {
      domains[`${s}|${t}`] = rooms.filter((r) =>
        constraints.every((c) => {
          if (c.k === 'at' && c.s === s && c.t === t) return c.r === r;
          if (c.k === 'notAt' && c.s === s && c.t === t) return c.r !== r;
          if (c.k === 'oneOf' && c.s === s && c.t === t) return c.rs.includes(r);
          if (c.k === 'never' && c.s === s) return c.r !== r;
          return true;
        }),
      );
    }
  }

  // Ordre des cases : les plus contraintes d'abord, par créneau pour que 'alone'/'count' se ferment vite.
  const cells: [SuspectId, number][] = [];
  for (let t = 0; t < times; t++) for (const s of suspects) cells.push([s, t]);
  // Degré : nombre de contraintes qui touchent la case (heuristique pour élaguer tôt).
  const degree: Record<string, number> = {};
  for (const c of constraints) {
    const ss = c.k === 'count' ? suspects : c.k === 'alone' ? suspects : suspectsOf(c);
    const ts = timesOf(c) ?? Array.from({ length: times }, (_, i) => i);
    for (const s of ss) for (const t of ts) degree[`${s}|${t}`] = (degree[`${s}|${t}`] ?? 0) + 1;
  }
  const key = (c: [SuspectId, number]) => `${c[0]}|${c[1]}`;
  cells.sort(
    (a, b) =>
      (domains[key(a)]?.length ?? 0) - (domains[key(b)]?.length ?? 0) ||
      (degree[key(b)] ?? 0) - (degree[key(a)] ?? 0) ||
      a[1] - b[1],
  );

  const grid = emptyGrid(suspects, times);
  const solutions: Grid[] = [];
  let count = 0;

  const consistent = (): boolean => {
    for (const c of constraints) if (evaluate(c, grid, suspects) === 'violated') return false;
    if (adjacency) for (const s of suspects) if (movementOk(grid, s, adjacency) === 'violated') return false;
    return true;
  };

  const rec = (i: number): boolean => {
    if (i === cells.length) {
      count++;
      if (solutions.length < limit) solutions.push(cloneGrid(grid));
      return count >= limit;
    }
    const [s, t] = cells[i]!;
    const row = grid[s]!;
    for (const r of domains[`${s}|${t}`] ?? []) {
      row[t] = r;
      if (consistent() && rec(i + 1)) return true;
    }
    row[t] = null;
    return false;
  };

  if (consistent()) rec(0);
  return { count, solutions };
}

/** Vrai si toutes les contraintes sont satisfaites par une grille complète. */
export function satisfies(p: Problem, g: Grid): boolean {
  for (const c of p.constraints) if (evaluate(c, g, p.suspects) !== 'ok') return false;
  if (p.adjacency) for (const s of p.suspects) if (movementOk(g, s, p.adjacency) !== 'ok') return false;
  return true;
}
