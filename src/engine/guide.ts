import { availableClues } from './casefile';
import { unlockedSet, type CaseProgress } from './progress';
import type { CaseDef, RoomId } from './types';

/**
 * Premier geste : tant que le joueur n'a trouvé aucun indice dans la première affaire, une main
 * désigne la pièce à fouiller (le lieu du crime), puis l'indice à examiner. Le reste s'assombrit.
 */
export type GuideStep = { kind: 'piece'; room: RoomId } | { kind: 'indice'; clue: string } | null;

/** La pièce que la main désigne sur le plan : le lieu du crime s'il cache un indice, sinon la première qui en cache un. */
export function guideRoom(c: CaseDef, p: CaseProgress): RoomId | null {
  const unlocked = unlockedSet(c, p);
  const has = (r: RoomId) => availableClues(c, r, unlocked).length > 0;
  if (has(c.murder.room)) return c.murder.room;
  return c.rooms.find(has) ?? null;
}

export function guideStep(c: CaseDef, p: CaseProgress, room?: RoomId): GuideStep {
  if (c.number !== 1 || p.discovered.length > 0) return null;
  if (room) {
    const clue = availableClues(c, room, unlockedSet(c, p))[0];
    return clue ? { kind: 'indice', clue: clue.id } : null;
  }
  const target = guideRoom(c, p);
  return target ? { kind: 'piece', room: target } : null;
}
