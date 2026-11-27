import { emptyGrid } from './constraints';
import { contestWorks, correctRows, presentAtMurder } from './casefile';
import { computeScore } from './scoring';
import type { CaseDef, Grid, RoomId, SuspectId } from './types';

export type Phase = 'briefing' | 'enquete' | 'resolue';

/** État d'une affaire en cours. Sérialisable tel quel dans la sauvegarde. */
export interface CaseProgress {
  caseId: string;
  phase: Phase;
  discovered: string[];
  broken: string[];
  chatsRead: string[];
  visited: RoomId[];
  met: SuspectId[];
  grid: Grid;
  locked: SuspectId[];
  checks: number;
  wrongContests: number;
  hints: number;
  wrongAccusations: number;
  score: number | null;
}

export function newProgress(c: CaseDef): CaseProgress {
  return {
    caseId: c.id,
    phase: 'briefing',
    discovered: [],
    broken: [],
    chatsRead: [],
    visited: [],
    met: [],
    grid: emptyGrid(c.suspects, c.times.length),
    locked: [],
    checks: 0,
    wrongContests: 0,
    hints: 0,
    wrongAccusations: 0,
    score: null,
  };
}

/** Ensemble des identifiants « débloqués » (faits, indices trouvés, mensonges démontés). */
export function unlockedSet(c: CaseDef, p: CaseProgress): Set<string> {
  return new Set([...c.facts.map((f) => f.id), ...p.discovered, ...p.broken]);
}

const add = <T>(xs: readonly T[], x: T): T[] => (xs.includes(x) ? [...xs] : [...xs, x]);

export function startInvestigation(p: CaseProgress): CaseProgress {
  return p.phase === 'briefing' ? { ...p, phase: 'enquete' } : p;
}

export function visitRoom(p: CaseProgress, r: RoomId): CaseProgress {
  return { ...p, visited: add(p.visited, r) };
}

export function meet(p: CaseProgress, s: SuspectId): CaseProgress {
  return { ...p, met: add(p.met, s) };
}

export function discover(c: CaseDef, p: CaseProgress, clueId: string): CaseProgress {
  const k = c.clues.find((x) => x.id === clueId);
  if (!k) return p;
  if (k.requires && !unlockedSet(c, p).has(k.requires)) return p;
  return { ...p, discovered: add(p.discovered, clueId) };
}

export function readChat(p: CaseProgress, chatId: string): CaseProgress {
  return { ...p, chatsRead: add(p.chatsRead, chatId) };
}

/** Pièces que le joueur peut présenter : faits, indices trouvés, déclarations entendues. */
export function presentableEvidence(c: CaseDef, p: CaseProgress): string[] {
  const unlocked = unlockedSet(c, p);
  return [
    ...c.facts.map((f) => f.id),
    ...p.discovered,
    ...c.statements
      .filter((s) => p.met.includes(s.speaker) && (!s.requires || unlocked.has(s.requires)))
      .map((s) => s.id),
  ];
}

export type ContestResult = { ok: true; progress: CaseProgress } | { ok: false; progress: CaseProgress };

/** Confronte une déclaration à une pièce du dossier. */
export function contest(c: CaseDef, p: CaseProgress, statementId: string, evidenceId: string): ContestResult {
  const s = c.statements.find((x) => x.id === statementId);
  if (!s || p.broken.includes(statementId) || statementId === evidenceId) return { ok: false, progress: p };
  if (!presentableEvidence(c, p).includes(evidenceId)) return { ok: false, progress: p };
  if (contestWorks(s, evidenceId)) {
    return { ok: true, progress: { ...p, broken: add(p.broken, statementId) } };
  }
  return { ok: false, progress: { ...p, wrongContests: p.wrongContests + 1 } };
}

export function setCell(p: CaseProgress, s: SuspectId, t: number, r: RoomId | null): CaseProgress {
  if (p.locked.includes(s) || p.phase === 'resolue') return p;
  const row = p.grid[s];
  if (!row || t < 0 || t >= row.length) return p;
  const next = [...row];
  next[t] = r;
  return { ...p, grid: { ...p.grid, [s]: next } };
}

export function clearUnlocked(p: CaseProgress): CaseProgress {
  const grid: Grid = {};
  for (const [s, row] of Object.entries(p.grid)) grid[s] = p.locked.includes(s) ? [...row] : row.map(() => null);
  return { ...p, grid };
}

export function gridComplete(c: CaseDef, p: CaseProgress): boolean {
  return c.suspects.every((s) => (p.grid[s] ?? []).every((r) => r !== null));
}

export interface CheckResult {
  progress: CaseProgress;
  newlyLocked: SuspectId[];
  correct: number;
}

/** Soumet la chronologie : les lignes entièrement exactes sont confirmées et verrouillées. */
export function checkBoard(c: CaseDef, p: CaseProgress): CheckResult {
  const rows = correctRows(c, p.grid);
  const newlyLocked = rows.filter((s) => !p.locked.includes(s));
  return {
    progress: { ...p, checks: p.checks + 1, locked: [...p.locked, ...newlyLocked] },
    newlyLocked,
    correct: rows.length,
  };
}

export function boardSolved(c: CaseDef, p: CaseProgress): boolean {
  return c.suspects.every((s) => p.locked.includes(s));
}

export function useHint(p: CaseProgress): CaseProgress {
  return { ...p, hints: p.hints + 1 };
}

export type AccuseResult =
  | { ok: true; progress: CaseProgress }
  | { ok: false; progress: CaseProgress; reason: 'coupable' | 'mobile' | 'chronologie' };

export function accuse(c: CaseDef, p: CaseProgress, culprit: SuspectId, motive: string): AccuseResult {
  if (!boardSolved(c, p)) return { ok: false, progress: p, reason: 'chronologie' };
  if (culprit !== c.culprit || !presentAtMurder(c, p.grid).includes(culprit)) {
    return { ok: false, progress: { ...p, wrongAccusations: p.wrongAccusations + 1 }, reason: 'coupable' };
  }
  if (motive !== c.motive) {
    return { ok: false, progress: { ...p, wrongAccusations: p.wrongAccusations + 1 }, reason: 'mobile' };
  }
  const score = computeScore(p);
  return { ok: true, progress: { ...p, phase: 'resolue', score } };
}
