import type { Constraint, Grid, RoomId, SuspectId, TimeIndex } from './types';

export type Verdict = 'ok' | 'violated' | 'unknown';

const cell = (g: Grid, s: SuspectId, t: TimeIndex): RoomId | null => g[s]?.[t] ?? null;

/**
 * Évalue une contrainte sur une grille éventuellement incomplète.
 * `unknown` signifie que les cases nécessaires ne sont pas toutes remplies
 * et que la contrainte peut encore être satisfaite.
 */
export function evaluate(c: Constraint, g: Grid, suspects: SuspectId[]): Verdict {
  switch (c.k) {
    case 'at': {
      const v = cell(g, c.s, c.t);
      return v === null ? 'unknown' : v === c.r ? 'ok' : 'violated';
    }
    case 'notAt': {
      const v = cell(g, c.s, c.t);
      return v === null ? 'unknown' : v !== c.r ? 'ok' : 'violated';
    }
    case 'oneOf': {
      const v = cell(g, c.s, c.t);
      return v === null ? 'unknown' : c.rs.includes(v) ? 'ok' : 'violated';
    }
    case 'with': {
      const a = cell(g, c.a, c.t);
      const b = cell(g, c.b, c.t);
      if (a === null || b === null) return 'unknown';
      return a === b ? 'ok' : 'violated';
    }
    case 'apart': {
      const a = cell(g, c.a, c.t);
      const b = cell(g, c.b, c.t);
      if (a === null || b === null) return 'unknown';
      return a !== b ? 'ok' : 'violated';
    }
    case 'alone': {
      const v = cell(g, c.s, c.t);
      if (v === null) return 'unknown';
      let pending = false;
      for (const o of suspects) {
        if (o === c.s) continue;
        const w = cell(g, o, c.t);
        if (w === null) pending = true;
        else if (w === v) return 'violated';
      }
      return pending ? 'unknown' : 'ok';
    }
    case 'count': {
      let n = 0;
      let open = 0;
      for (const o of suspects) {
        const w = cell(g, o, c.t);
        if (w === null) open++;
        else if (w === c.r) n++;
      }
      if (n > c.n || n + open < c.n) return 'violated';
      return open === 0 ? 'ok' : 'unknown';
    }
    case 'never': {
      const row = g[c.s] ?? [];
      let pending = false;
      for (const w of row) {
        if (w === c.r) return 'violated';
        if (w === null) pending = true;
      }
      return pending ? 'unknown' : 'ok';
    }
    case 'visited': {
      const row = g[c.s] ?? [];
      let pending = false;
      for (const w of row) {
        if (w === c.r) return 'ok';
        if (w === null) pending = true;
      }
      return pending ? 'unknown' : 'violated';
    }
    case 'stayed': {
      const a = cell(g, c.s, c.t1);
      const b = cell(g, c.s, c.t2);
      if (a === null || b === null) return 'unknown';
      return a === b ? 'ok' : 'violated';
    }
    case 'moved': {
      const a = cell(g, c.s, c.t1);
      const b = cell(g, c.s, c.t2);
      if (a === null || b === null) return 'unknown';
      return a !== b ? 'ok' : 'violated';
    }
  }
}

/** Suspects concernés par une contrainte (pour filtrer les notes par ligne). */
export function suspectsOf(c: Constraint): SuspectId[] {
  switch (c.k) {
    case 'with':
    case 'apart':
      return [c.a, c.b];
    case 'count':
      return [];
    default:
      return [c.s];
  }
}

/** Créneaux concernés par une contrainte (null = tous). */
export function timesOf(c: Constraint): TimeIndex[] | null {
  switch (c.k) {
    case 'never':
    case 'visited':
      return null;
    case 'stayed':
    case 'moved':
      return [c.t1, c.t2];
    default:
      return [c.t];
  }
}

/** Vérifie la règle de déplacement : on reste sur place ou on passe dans une pièce voisine. */
export function movementOk(
  g: Grid,
  s: SuspectId,
  adjacency: Record<RoomId, RoomId[]>,
): Verdict {
  const row = g[s] ?? [];
  let pending = false;
  for (let t = 1; t < row.length; t++) {
    const a = row[t - 1] ?? null;
    const b = row[t] ?? null;
    if (a === null || b === null) {
      pending = true;
      continue;
    }
    if (a !== b && !(adjacency[a] ?? []).includes(b)) return 'violated';
  }
  return pending ? 'unknown' : 'ok';
}

export function emptyGrid(suspects: SuspectId[], times: number): Grid {
  const g: Grid = {};
  for (const s of suspects) g[s] = Array.from({ length: times }, () => null);
  return g;
}

export function cloneGrid(g: Grid): Grid {
  const out: Grid = {};
  for (const [k, v] of Object.entries(g)) out[k] = [...v];
  return out;
}
