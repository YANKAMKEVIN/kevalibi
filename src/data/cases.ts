import type { CaseDef } from '../engine/types';
import { AFFAIRE_1 } from './cases/affaire1';
import { AFFAIRE_2 } from './cases/affaire2';
import { AFFAIRE_3 } from './cases/affaire3';

export const CASES: readonly CaseDef[] = [AFFAIRE_1, AFFAIRE_2, AFFAIRE_3];

export function getCase(id: string): CaseDef | undefined {
  return CASES.find((c) => c.id === id);
}
