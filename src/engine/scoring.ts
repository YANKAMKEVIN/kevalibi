export interface ScoreInput {
  wrongContests: number;
  checks: number;
  hints: number;
  wrongAccusations: number;
}

export const SCORE_RULES = {
  base: 100,
  wrongContest: 8,
  freeChecks: 2,
  extraCheck: 6,
  hint: 4,
  wrongAccusation: 25,
} as const;

export function computeScore(i: ScoreInput): number {
  const r = SCORE_RULES;
  const raw =
    r.base -
    i.wrongContests * r.wrongContest -
    Math.max(0, i.checks - r.freeChecks) * r.extraCheck -
    i.hints * r.hint -
    i.wrongAccusations * r.wrongAccusation;
  return Math.max(10, Math.min(100, raw));
}

export function starsFor(score: number): 1 | 2 | 3 {
  if (score >= 85) return 3;
  if (score >= 60) return 2;
  return 1;
}

export function rankFor(score: number): string {
  if (score >= 95) return 'Limier légendaire';
  if (score >= 85) return 'Fin limier';
  if (score >= 60) return 'Inspecteur sagace';
  if (score >= 35) return 'Enquêteur obstiné';
  return 'Détective du dimanche';
}
