import { starsFor, type ScoreInput } from './scoring';

/** Titres du verdict : ils changent d'une affaire et d'une partie à l'autre. */
export const VERDICT_TITLES = [
  'Affaire résolue',
  'Coupable démasqué',
  'Alibi brisé',
  'La vérité éclate',
  'Dossier bouclé',
  'Menteur confondu',
  'Nuit élucidée',
  'Justice est faite',
] as const;

export function verdictTitle(caseNumber: number, score: number, checks: number): string {
  const i = Math.abs(caseNumber * 5 + Math.round(score) + checks * 3) % VERDICT_TITLES.length;
  return VERDICT_TITLES[i]!;
}

const pl = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export interface Feat extends ScoreInput {
  /** Mensonges démontés. */
  lies: number;
  /** Indices réunis. */
  clues: number;
}

/** Une phrase qui nomme ce que le joueur a réellement fait dans cette affaire. */
export function performanceLine(f: Feat): string {
  const lies = pl(f.lies, 'mensonge démonté', 'mensonges démontés');
  if (f.wrongAccusations > 0) return `Le vrai coupable a fini par tomber, après ${pl(f.wrongAccusations, 'fausse accusation', 'fausses accusations')}.`;
  if (f.wrongContests > 0) return `${lies}, malgré ${pl(f.wrongContests, 'contestation ratée', 'contestations ratées')}.`;
  if (f.hints > 0) return `${lies}, avec ${pl(f.hints, 'relecture', 'relectures')} de vos notes.`;
  if (f.checks > 2) return `Chronologie établie en ${f.checks} vérifications, ${lies}.`;
  if (f.checks <= 1) return `Sans une seule erreur : ${lies} et la chronologie exacte du premier coup.`;
  return `Sans faux pas : ${lies}, ${pl(f.clues, 'indice réuni', 'indices réunis')}.`;
}

/** Ce qui attend le joueur ensuite : affiché en dernier sur le verdict. */
export function nextReward(score: number, nextTitle: string | null): string {
  const stars = starsFor(score);
  const replay = stars < 3 ? ` Encore ${85 - score} points pour la troisième étoile.` : '';
  if (nextTitle) return `Nuit suivante ouverte : ${nextTitle}.${replay}`;
  return `Les trois nuits sont élucidées : l'épilogue vous attend.${replay}`;
}
