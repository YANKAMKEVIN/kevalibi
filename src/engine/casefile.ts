import { ADJACENCY } from '../data/hotel';
import { evaluate, movementOk, suspectsOf, timesOf } from './constraints';
import type { Problem } from './solver';
import type { CaseDef, Constraint, Evidence, Grid, RoomId, Statement, SuspectId } from './types';

/** Problème de base d'une affaire (pièces, suspects, créneaux, règle de déplacement). */
export function baseProblem(c: CaseDef, constraints: Constraint[]): Problem {
  return {
    suspects: c.suspects,
    rooms: c.rooms,
    times: c.times.length,
    constraints,
    ...(c.moveRule ? { adjacency: restrictAdjacency(c.rooms) } : {}),
  };
}

function restrictAdjacency(rooms: RoomId[]): Record<RoomId, RoomId[]> {
  const out: Record<RoomId, RoomId[]> = {};
  for (const r of rooms) out[r] = (ADJACENCY[r] ?? []).filter((x) => rooms.includes(x));
  return out;
}

export function caseAdjacency(c: CaseDef): Record<RoomId, RoomId[]> {
  return restrictAdjacency(c.rooms);
}

/** Toutes les contraintes vraies d'une affaire : faits, indices, déclarations sincères et aveux. */
export function truthfulConstraints(c: CaseDef): Constraint[] {
  return [
    ...c.facts.flatMap((f) => f.constraints),
    ...c.clues.flatMap((k) => k.constraints),
    ...c.statements.flatMap((s) => (s.lie ? s.lie.corrected : s.constraints)),
  ];
}

/** Retrouve une pièce du dossier par son identifiant. */
export function findEvidence(c: CaseDef, id: string, broken: readonly string[] = []): Evidence | undefined {
  const f = c.facts.find((x) => x.id === id);
  if (f) return { kind: 'fact', item: f };
  const k = c.clues.find((x) => x.id === id);
  if (k) return { kind: 'clue', item: k };
  const s = c.statements.find((x) => x.id === id);
  if (s) return { kind: 'statement', item: s, corrected: broken.includes(s.id) };
  return undefined;
}

/** Contraintes actuellement portées par une déclaration (corrigée si l'aveu a été obtenu). */
export function statementConstraints(s: Statement, broken: readonly string[]): Constraint[] {
  return s.lie && broken.includes(s.id) ? s.lie.corrected : s.constraints;
}

export function statementText(s: Statement, broken: readonly string[]): string {
  return s.lie && broken.includes(s.id) ? s.lie.correctedText : s.text;
}

/** Une pièce peut-elle être présentée pour démonter cette déclaration ? */
export function contestWorks(s: Statement, evidenceId: string): boolean {
  return !!s.lie && s.lie.brokenBy.includes(evidenceId);
}

/** Indices visibles dans une pièce, compte tenu des découvertes. */
export function availableClues(c: CaseDef, room: RoomId, unlocked: ReadonlySet<string>) {
  return c.clues.filter((k) => k.room === room && (!k.requires || unlocked.has(k.requires)));
}

/** Déclarations qu'un suspect a déjà faites, compte tenu des découvertes. */
export function availableStatements(c: CaseDef, who: SuspectId, unlocked: ReadonlySet<string>) {
  return c.statements.filter((s) => s.speaker === who && (!s.requires || unlocked.has(s.requires)));
}

export function availableChats(c: CaseDef, who: SuspectId, unlocked: ReadonlySet<string>) {
  return c.chats.filter((t) => t.speaker === who && (!t.requires || unlocked.has(t.requires)));
}

export interface Conflict {
  /** Cases fautives, au format `suspect|créneau`. */
  cells: string[];
  evidenceId: string;
}

/**
 * Compare la grille du joueur aux pièces sûres (faits, indices, aveux).
 * Les déclarations non vérifiées ne comptent pas : elles peuvent mentir.
 */
export function findConflicts(
  c: CaseDef,
  grid: Grid,
  discovered: readonly string[],
  broken: readonly string[],
): Conflict[] {
  const sure: { id: string; cs: Constraint[] }[] = [
    ...c.facts.map((f) => ({ id: f.id, cs: f.constraints })),
    ...c.clues.filter((k) => discovered.includes(k.id)).map((k) => ({ id: k.id, cs: k.constraints })),
    ...c.statements
      .filter((s) => s.lie && broken.includes(s.id))
      .map((s) => ({ id: s.id, cs: s.lie!.corrected })),
  ];
  const out: Conflict[] = [];
  for (const { id, cs } of sure) {
    for (const k of cs) {
      if (evaluate(k, grid, c.suspects) !== 'violated') continue;
      out.push({ evidenceId: id, cells: cellsOf(c, k) });
    }
  }
  if (c.moveRule) {
    const adj = caseAdjacency(c);
    for (const s of c.suspects) {
      if (movementOk(grid, s, adj) === 'violated') {
        out.push({ evidenceId: c.facts[c.facts.length - 1]!.id, cells: c.times.map((_, t) => `${s}|${t}`) });
      }
    }
  }
  return out;
}

function cellsOf(c: CaseDef, k: Constraint): string[] {
  const ss = k.k === 'count' ? c.suspects : suspectsOf(k);
  const ts = timesOf(k) ?? c.times.map((_, i) => i);
  return ss.flatMap((s) => ts.map((t) => `${s}|${t}`));
}

/** Lignes entièrement exactes de la grille. */
export function correctRows(c: CaseDef, grid: Grid): SuspectId[] {
  return c.suspects.filter((s) => {
    const want = c.solution[s] ?? [];
    const got = grid[s] ?? [];
    return want.every((r, i) => got[i] === r);
  });
}

/** Le seul suspect présent dans la pièce du crime à l'heure du crime, d'après une grille. */
export function presentAtMurder(c: CaseDef, grid: Grid): SuspectId[] {
  return c.suspects.filter((s) => grid[s]?.[c.murder.time] === c.murder.room);
}
